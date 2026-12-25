import { useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import Button from '../ui/Button';

interface AdhanSoundProps {
  // The chosen file's name, or null before there is one.
  name: string | null;
  onChosen: (name: string) => Promise<void>;
  notificationsEnabled: boolean;
}

// Room for a long adhan as an uncompressed WAV, and small enough to read into memory.
const MAX_MB = 100;

export default function AdhanSound({ name, onChosen, notificationsEnabled }: AdhanSoundProps) {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function save(file: File) {
    setProblem(null);
    if (file.size > MAX_MB * 1024 * 1024) {
      setProblem(`${file.name} is over ${MAX_MB} MB. Choose a smaller file.`);
      return;
    }
    try {
      await invoke('set_adhan_sound', await file.arrayBuffer());
      await onChosen(file.name);
    } catch (err) {
      setProblem(String(err));
    }
  }

  const until = notificationsEnabled ? "the notification plays your system's sound" : 'nothing plays';
  const hint = name
    ? 'The app keeps its own copy of this file.'
    : `The app comes without a recording. Choose an MP3, WAV, OGG or FLAC file. Until then ${until}.`;

  return (
    <div className="space-y-1">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-ink">Adhan sound</p>
          <p className="truncate text-xs text-muted" title={name ?? undefined}>{name ?? 'No file chosen'}</p>
        </div>
        <Button
          variant="quiet"
          className="shrink-0"
          aria-label="Choose a file for the adhan"
          onClick={() => input.current?.click()}
        >
          Choose a file
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept="audio/mpeg,audio/wav,audio/ogg,audio/flac,.mp3,.wav,.ogg,.flac"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Cleared so that choosing the same file again still counts as a change.
          e.target.value = '';
          if (file) save(file);
        }}
      />
      {problem && <p role="alert" className="text-xs text-gold-hi">{problem}</p>}
      <p className="text-xs text-faint">{hint}</p>
    </div>
  );
}
