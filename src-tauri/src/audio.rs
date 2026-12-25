use std::fs::{self, File};
use std::io::BufReader;
use std::path::{Path, PathBuf};
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

use rodio::{Decoder, OutputStream, OutputStreamHandle, Sink};
use tauri::{AppHandle, Manager};

use crate::state::{AppState, TrayState};
use crate::tray::update_tray_icon;

/// The app's own copy of the sound the user picked, so it still plays after they move the original.
/// It has no extension because rodio goes by the content.
const SOUND_FILE: &str = "adhan-sound";

/// The picked sound, or none before there is one.
pub fn chosen_sound(app: &AppHandle) -> Option<PathBuf> {
    let path = app.path().app_data_dir().ok()?.join(SOUND_FILE);
    path.is_file().then_some(path)
}

/// Replaces the picked sound. A file that does not decode is refused here, while the user is
/// looking, and the earlier sound stays.
pub fn save_sound(dir: &Path, bytes: &[u8]) -> Result<(), String> {
    let unsaved = |e: std::io::Error| format!("Could not save the sound: {e}");
    let part = dir.join("adhan-sound.part");
    fs::create_dir_all(dir).map_err(unsaved)?;
    fs::write(&part, bytes).map_err(unsaved)?;
    if open_sound(&part).is_err() {
        let _ = fs::remove_file(&part);
        return Err("That file can't be played. Choose an MP3, WAV, OGG or FLAC file.".into());
    }
    fs::rename(&part, dir.join(SOUND_FILE)).map_err(unsaved)
}

fn open_sound(path: &Path) -> Result<Decoder<BufReader<File>>, String> {
    let file = File::open(path).map_err(|e| e.to_string())?;
    Decoder::new(BufReader::new(file)).map_err(|e| e.to_string())
}

/// How often the audio thread checks whether the adhan has finished.
const POLL: Duration = Duration::from_millis(500);

enum AudioCommand {
    Play(PathBuf),
    Stop,
}

/// Handle to a dedicated audio thread. OutputStream is !Send so it must
/// live on its own thread. We talk to it through an mpsc channel.
pub struct AudioHandle {
    tx: mpsc::Sender<AudioCommand>,
}

impl AudioHandle {
    /// The output device is opened on the first `Play`, and again after a failure, so a
    /// machine that starts with no audio device (autostart at login) still plays later.
    pub fn spawn(app: AppHandle) -> Self {
        let (tx, rx) = mpsc::channel::<AudioCommand>();

        thread::spawn(move || {
            let mut output: Option<(OutputStream, OutputStreamHandle)> = None;
            let mut sink: Option<Sink> = None;

            loop {
                match rx.recv_timeout(POLL) {
                    Ok(AudioCommand::Play(path)) => {
                        if let Some(s) = sink.take() {
                            s.stop();
                        }
                        sink = start_playback(&mut output, &path);
                        if sink.is_none() {
                            report_finished(&app);
                        }
                    }
                    Ok(AudioCommand::Stop) => {
                        if let Some(s) = sink.take() {
                            s.stop();
                        }
                    }
                    Err(mpsc::RecvTimeoutError::Timeout) => {
                        if sink.as_ref().is_some_and(Sink::empty) {
                            sink = None;
                            report_finished(&app);
                        }
                    }
                    Err(mpsc::RecvTimeoutError::Disconnected) => return,
                }
            }
        });

        Self { tx }
    }

    pub fn play(&self, path: &Path) -> Result<(), String> {
        self.tx
            .send(AudioCommand::Play(path.to_path_buf()))
            .map_err(|e| format!("audio thread disconnected: {e}"))
    }

    pub fn stop(&self) -> Result<(), String> {
        self.tx
            .send(AudioCommand::Stop)
            .map_err(|e| format!("audio thread disconnected: {e}"))
    }
}

/// A stale device handle (headphones unplugged, default device changed) fails at `Sink::try_new`,
/// so one retry reopens the default device before giving up.
fn start_playback(output: &mut Option<(OutputStream, OutputStreamHandle)>, path: &Path) -> Option<Sink> {
    let source = open_sound(path).map_err(|e| eprintln!("adhan sound: {e}")).ok()?;

    for attempt in 0..2 {
        if output.is_none() {
            match OutputStream::try_default() {
                Ok(pair) => *output = Some(pair),
                Err(e) => {
                    eprintln!("no audio output device: {e}");
                    return None;
                }
            }
        }
        let handle = &output.as_ref()?.1;
        match Sink::try_new(handle) {
            Ok(sink) => {
                sink.append(source);
                return Some(sink);
            }
            Err(e) => {
                eprintln!("audio sink (attempt {}): {e}", attempt + 1);
                *output = None;
            }
        }
    }
    None
}

/// Return the tray icon to its resting state once playback ends or fails to start.
fn report_finished(app: &AppHandle) {
    let state = app.state::<AppState>();
    let muted = *state.muted.lock().unwrap();
    let mut tray = state.tray_state.lock().unwrap();
    if *tray == TrayState::Playing {
        *tray = TrayState::resting(muted);
        update_tray_icon(app, *tray);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A tenth of a second of silence as a 16-bit mono WAV.
    fn wav() -> Vec<u8> {
        let (rate, data) = (8000u32, vec![0u8; 1600]);
        let mut bytes = b"RIFF".to_vec();
        bytes.extend((36 + data.len() as u32).to_le_bytes());
        bytes.extend(b"WAVEfmt ");
        bytes.extend(16u32.to_le_bytes());
        bytes.extend([1, 0, 1, 0]);
        bytes.extend(rate.to_le_bytes());
        bytes.extend((rate * 2).to_le_bytes());
        bytes.extend([2, 0, 16, 0]);
        bytes.extend(b"data");
        bytes.extend((data.len() as u32).to_le_bytes());
        bytes.extend(data);
        bytes
    }

    #[test]
    fn a_file_that_is_not_sound_is_refused_and_the_earlier_one_stays() {
        let dir = std::env::temp_dir().join(format!("salaat-sound-{}", std::process::id()));
        save_sound(&dir, &wav()).unwrap();
        assert!(save_sound(&dir, b"not a recording").unwrap_err().contains("can't be played"));

        let kept: Vec<_> = fs::read_dir(&dir).unwrap().map(|e| e.unwrap().file_name()).collect();
        assert_eq!(kept, [SOUND_FILE]);
        assert_eq!(fs::read(dir.join(SOUND_FILE)).unwrap(), wav());
        fs::remove_dir_all(&dir).unwrap();
    }
}
