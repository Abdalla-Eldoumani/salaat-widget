import type { LocationResult, SalaatSettings, UpdateSetting } from '../../types';
import { cityLabel, findCity } from '../../lib/cities';
import { formatLocationName } from '../../lib/location';
import Button from '../ui/Button';
import CityPicker from '../ui/CityPicker';
import Section from '../ui/Section';
import Switch from '../ui/Switch';

interface LocationSectionProps {
  settings: SalaatSettings;
  onUpdate: UpdateSetting;
  geoLocation: LocationResult | null;
  geoDetecting: boolean;
  geoError: string | null;
  onGeoDetect: () => Promise<void>;
}

export default function LocationSection({ settings, onUpdate, geoLocation, geoDetecting, geoError, onGeoDetect }: LocationSectionProps) {
  const chosen = findCity(settings.locationName);

  return (
    <Section title="Location">
      <Switch
        label="Detect location automatically"
        hint="Looks up an approximate location from your IP address through ipapi.co each time the app starts."
        checked={settings.autoDetectLocation}
        onChange={(next) => onUpdate('autoDetectLocation', next)}
      />
      {settings.autoDetectLocation ? (
        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm" aria-live="polite">
              {geoDetecting ? 'Looking up your location' : geoLocation ? formatLocationName(geoLocation) : settings.locationName}
            </p>
            <Button variant="quiet" onClick={onGeoDetect} disabled={geoDetecting}>Look again</Button>
          </div>
          {geoError && !geoDetecting && (
            <p role="status" className="mt-1 text-[13px] leading-[18px]">
              Could not look up your location ({geoError}). Prayer times use the saved location, {settings.locationName}.
            </p>
          )}
        </div>
      ) : (
        <CityPicker
          value={settings.locationName}
          onSelect={async (city) => {
            await onUpdate('latitude', city.lat);
            await onUpdate('longitude', city.lon);
            await onUpdate('locationName', cityLabel(city));
          }}
          hint={`Prayer times are shown ${chosen ? `in ${chosen.name} time` : "on this computer's clock"}.`}
        />
      )}
    </Section>
  );
}
