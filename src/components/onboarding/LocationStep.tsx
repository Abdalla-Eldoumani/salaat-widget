import type { LocationResult } from '../../types';
import { cityLabel, findCity } from '../../lib/cities';
import { formatLocationName } from '../../lib/location';
import Button from '../ui/Button';
import CityPicker from '../ui/CityPicker';

interface LocationStepProps {
  geoLocation: LocationResult | null;
  geoDetecting: boolean;
  geoError: string | null;
  onGeoDetect: () => Promise<void>;
  manual: boolean;
  setManual: (manual: boolean) => void;
  city: string;
  setCity: (label: string) => void;
}

const degrees = (value: number, positive: string, negative: string) => `${Math.abs(value).toFixed(2)}° ${value >= 0 ? positive : negative}`;

export default function LocationStep({
  geoLocation,
  geoDetecting,
  geoError,
  onGeoDetect,
  manual,
  setManual,
  city,
  setCity,
}: LocationStepProps) {
  const found = manual || geoDetecting ? null : geoLocation;

  let hint: string | undefined;
  if (manual && city) hint = `Prayer times are shown in ${findCity(city)?.name} time. Your location isn't looked up after setup.`;
  else if (found) hint = `${degrees(found.latitude, 'N', 'S')}, ${degrees(found.longitude, 'E', 'W')}. Looked up from your IP address through ipapi.co, and shown on this computer's clock.`;

  function detect() {
    setManual(false);
    return onGeoDetect();
  }

  return (
    <div aria-live="polite" className="space-y-3">
      <CityPicker
        value={manual ? city : found ? formatLocationName(found) : ''}
        onSelect={(chosen) => {
          setManual(true);
          setCity(cityLabel(chosen));
        }}
        hint={hint}
        prompt={geoDetecting ? 'Looking up your location' : 'Choose a city'}
      />
      {!manual && geoError && !geoDetecting && (
        <p className="text-sm leading-5">Could not look up your location ({geoError}). Choose a city, or try again.</p>
      )}
      <Button variant="quiet" onClick={detect} disabled={geoDetecting}>
        {manual ? 'Use my location instead' : geoError ? 'Try again' : 'Look again'}
      </Button>
    </div>
  );
}
