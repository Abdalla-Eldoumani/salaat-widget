import { useCallback, useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { Window } from '@tauri-apps/api/window';
import { useAnnouncements, usePrayerTimes } from './hooks/usePrayerTimes';
import { useWindowDock, type Overlay } from './hooks/useWindowDock';
import { useGeolocation } from './hooks/useGeolocation';
import { useSettings } from './hooks/useSettings';
import { findCity } from './lib/cities';
import { PRAYER_NAMES } from './lib/constants';
import { startDrag } from './lib/drag';
import { locationUpdates } from './lib/location';
import type { PrayerName, PrayerTimeEventPayload } from './types';
import Frame from './components/Frame';
import Widget from './components/widget/Widget';
import SettingsPanel from './components/settings/SettingsPanel';
import Onboarding from './components/onboarding/Onboarding';

// How long a prayer's place stays lit after its time comes in.
const ARRIVAL_MS = 60_000;

function App() {
  const { settings, loading, updateSetting } = useSettings();
  // Onboarding shows a detected location even before the setting is saved.
  const geo = useGeolocation(!loading && (settings.autoDetectLocation || !settings.onboardingComplete));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const overlay: Overlay | null = !settings.onboardingComplete ? 'onboarding' : settingsOpen ? 'settings' : null;
  const { layout } = useWindowDock({
    enabled: !loading,
    savedEdge: settings.dockEdge,
    overlay,
    onEdgeChange: (edge) => {
      updateSetting('dockEdge', edge).catch((err) => console.error('could not save dock edge', err));
    },
  });
  const [arrived, setArrived] = useState<PrayerName | null>(null);

  // The saved location is used until a real detection succeeds, and again if detection fails.
  const detected = settings.autoDetectLocation ? geo.location : null;
  const latitude = detected?.latitude ?? settings.latitude;
  const longitude = detected?.longitude ?? settings.longitude;
  const city = settings.autoDetectLocation ? undefined : findCity(settings.locationName);

  const view = usePrayerTimes({
    latitude,
    longitude,
    timeZone: city?.timeZone,
    method: settings.calculationMethod,
    madhab: settings.madhab,
    highLatitudeRule: settings.highLatitudeRule,
  });
  useAnnouncements(view, settings);

  // Keep the last real detection for the next launch. Onboarding saves the first value itself.
  const { onboardingComplete, latitude: savedLatitude, longitude: savedLongitude, locationName: savedName } = settings;
  useEffect(() => {
    if (!onboardingComplete) return;
    const changes = locationUpdates(detected, { latitude: savedLatitude, longitude: savedLongitude, locationName: savedName });
    const saves: Promise<void>[] = [];
    if (changes.latitude !== undefined) saves.push(updateSetting('latitude', changes.latitude));
    if (changes.longitude !== undefined) saves.push(updateSetting('longitude', changes.longitude));
    if (changes.locationName !== undefined) saves.push(updateSetting('locationName', changes.locationName));
    Promise.all(saves).catch((err) => console.error('could not save the detected location', err));
  }, [detected, onboardingComplete, savedLatitude, savedLongitude, savedName, updateSetting]);

  // Restore alwaysOnTop preference (config defaults to true, but user may have turned it off)
  useEffect(() => {
    if (!loading) {
      Window.getCurrent().setAlwaysOnTop(settings.alwaysOnTop).catch(() => {});
    }
  }, [loading, settings.alwaysOnTop]);

  // Show the widget and light the prayer's place when its time comes in. The window does not take
  // focus: the time can come while the user is typing somewhere else.
  useEffect(() => {
    const unlisten = listen<PrayerTimeEventPayload>('prayer-time', (event) => {
      Window.getCurrent().show().catch(() => {});
      setArrived(event.payload.prayer);
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  useEffect(() => {
    if (arrived === null) return;
    const timer = setTimeout(() => setArrived(null), ARRIVAL_MS);
    return () => clearTimeout(timer);
  }, [arrived]);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => {
    if (!settingsOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeSettings();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, closeSettings]);

  // Closing settings puts keyboard focus back on the button that opened them.
  const settingsWasOpen = useRef(false);
  useEffect(() => {
    if (settingsOpen) {
      settingsWasOpen.current = true;
    } else if (settingsWasOpen.current) {
      settingsWasOpen.current = false;
      document.querySelector<HTMLElement>('[data-settings-trigger]')?.focus();
    }
  }, [settingsOpen]);

  if (loading) return null;

  let screen;
  if (!settings.onboardingComplete) {
    screen = (
      <Frame>
        <Onboarding
          settings={settings}
          onUpdate={updateSetting}
          geoLocation={geo.location}
          geoDetecting={geo.detecting}
          geoError={geo.error}
          onGeoDetect={geo.detect}
        />
      </Frame>
    );
  } else if (settingsOpen) {
    screen = (
      <Frame>
        <SettingsPanel
          settings={settings}
          view={view}
          onUpdate={updateSetting}
          onClose={closeSettings}
          geoLocation={detected}
          geoDetecting={geo.detecting}
          geoError={geo.error}
          onGeoDetect={geo.detect}
        />
      </Frame>
    );
  } else {
    screen = (
      <Frame edge={settings.dockEdge} onMouseDown={startDrag}>
        <h1 className="sr-only">Prayer times</h1>
        <Widget
          layout={layout}
          view={view}
          arrived={arrived}
          showCountdown={settings.showCountdown}
          timeFormat={settings.timeFormat}
          city={city}
          onSettingsOpen={() => setSettingsOpen(true)}
        />
      </Frame>
    );
  }

  return (
    <>
      <div role="status" className="sr-only">{arrived ? `Time for ${PRAYER_NAMES[arrived].english}` : ''}</div>
      {screen}
    </>
  );
}

export default App;
