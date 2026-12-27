import type { PrayerName, SalaatSettings, UpdateSetting } from '../../types';
import { PRAYER_NAMES } from '../../lib/constants';
import MuteButton from '../widget/MuteButton';
import Option from '../ui/Option';
import Section from '../ui/Section';
import Switch from '../ui/Switch';
import AdhanSound from './AdhanSound';

interface NotificationsSectionProps {
  settings: SalaatSettings;
  onUpdate: UpdateSetting;
}

const ADHAN_PRAYERS = (Object.keys(PRAYER_NAMES) as PrayerName[]).filter((name) => PRAYER_NAMES[name].hasAdhan);

export default function NotificationsSection({ settings, onUpdate }: NotificationsSectionProps) {
  function toggleAdhan(prayer: PrayerName, on: boolean) {
    const muted = on ? settings.mutedPrayers.filter((p) => p !== prayer) : [...settings.mutedPrayers, prayer];
    return onUpdate('mutedPrayers', muted);
  }

  return (
    <Section title="Notifications">
      <Switch
        label="Desktop notifications"
        checked={settings.notificationsEnabled}
        onChange={(next) => onUpdate('notificationsEnabled', next)}
      />
      <Switch
        label="Play the adhan"
        checked={settings.adhanEnabled}
        onChange={(next) => onUpdate('adhanEnabled', next)}
      />
      {settings.adhanEnabled && (
        <>
          <fieldset>
            <legend className="mb-0.5 text-sm font-medium">Adhan for each prayer</legend>
            <div className="flex flex-wrap justify-between gap-x-2">
              {ADHAN_PRAYERS.map((prayer) => (
                <Option
                  key={prayer}
                  type="checkbox"
                  checked={!settings.mutedPrayers.includes(prayer)}
                  onChange={(on) => toggleAdhan(prayer, on)}
                  label={PRAYER_NAMES[prayer].english}
                />
              ))}
            </div>
          </fieldset>
          <AdhanSound
            name={settings.adhanSound}
            onChosen={(name) => onUpdate('adhanSound', name)}
            notificationsEnabled={settings.notificationsEnabled}
          />
        </>
      )}
      <div className="flex items-start justify-between gap-6 text-sm leading-5">
        <div>
          <p className="font-medium">Mute now</p>
          <p className="text-[13px] leading-[18px] text-soft">Silences the adhan until you unmute. The tray icon shows the state.</p>
        </div>
        <MuteButton className="-me-[9px] -mt-1 size-8" />
      </div>
    </Section>
  );
}
