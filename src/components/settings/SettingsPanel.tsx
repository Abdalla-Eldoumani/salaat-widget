import { useEffect, useRef } from 'react';
import type { DayView, LocationResult, SalaatSettings, UpdateSetting } from '../../types';
import { findCity } from '../../lib/cities';
import Preview from '../sky/Preview';
import IconButton from '../ui/IconButton';
import { CloseIcon } from '../ui/icons';
import CalculationSection from './CalculationSection';
import DisplaySection from './DisplaySection';
import LocationSection from './LocationSection';
import NotificationsSection from './NotificationsSection';
import SystemSection from './SystemSection';

interface SettingsPanelProps {
  settings: SalaatSettings;
  view: DayView;
  onUpdate: UpdateSetting;
  onClose: () => void;
  geoLocation: LocationResult | null;
  geoDetecting: boolean;
  geoError: string | null;
  onGeoDetect: () => Promise<void>;
}

export default function SettingsPanel({ settings, view, onUpdate, onClose, geoLocation, geoDetecting, geoError, onGeoDetect }: SettingsPanelProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Opening settings replaces the widget, so a screen reader starts at the title.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <div className="flex h-full flex-col">
      <Preview
        view={view}
        place={settings.locationName}
        timeFormat={settings.timeFormat}
        timeZone={settings.autoDetectLocation ? undefined : findCity(settings.locationName)?.timeZone}
      />
      <header className="flex shrink-0 items-center justify-between border-b border-hairline py-2.5 pe-[17px] ps-7">
        <h1 ref={titleRef} tabIndex={-1} className="pt-0.5 text-lg font-semibold leading-7">Settings</h1>
        <IconButton label="Close settings" className="size-8" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </header>

      <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-7">
        <LocationSection
          settings={settings}
          onUpdate={onUpdate}
          geoLocation={geoLocation}
          geoDetecting={geoDetecting}
          geoError={geoError}
          onGeoDetect={onGeoDetect}
        />
        <CalculationSection settings={settings} onUpdate={onUpdate} />
        <NotificationsSection settings={settings} onUpdate={onUpdate} />
        <DisplaySection settings={settings} onUpdate={onUpdate} />
        <SystemSection settings={settings} onUpdate={onUpdate} />
      </div>
    </div>
  );
}
