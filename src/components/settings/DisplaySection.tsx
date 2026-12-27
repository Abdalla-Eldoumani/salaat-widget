import type { SalaatSettings, UpdateSetting } from '../../types';
import Option from '../ui/Option';
import Section from '../ui/Section';
import Switch from '../ui/Switch';

interface DisplaySectionProps {
  settings: SalaatSettings;
  onUpdate: UpdateSetting;
}

const FORMATS = [
  { value: '12h', label: '12-hour' },
  { value: '24h', label: '24-hour' },
] as const;

export default function DisplaySection({ settings, onUpdate }: DisplaySectionProps) {
  return (
    <Section title="Display">
      <fieldset>
        <legend className="mb-0.5 text-sm font-medium">Time format</legend>
        <div className="flex gap-8">
          {FORMATS.map(({ value, label }) => (
            <Option
              key={value}
              type="radio"
              name="time-format"
              checked={settings.timeFormat === value}
              onChange={() => onUpdate('timeFormat', value)}
              label={label}
            />
          ))}
        </div>
      </fieldset>
      <Switch
        label="Show time to the next prayer"
        hint="When it's off, the widget shows when the next prayer is."
        checked={settings.showCountdown}
        onChange={(next) => onUpdate('showCountdown', next)}
      />
    </Section>
  );
}
