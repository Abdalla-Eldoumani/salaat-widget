import { CITIES, cityLabel, findCity, type City } from '../../lib/cities';
import SelectField from './SelectField';

const BY_COUNTRY = CITIES.reduce<Map<string, City[]>>((groups, city) => {
  groups.set(city.country, [...(groups.get(city.country) ?? []), city]);
  return groups;
}, new Map());

interface CityPickerProps {
  // "Name, CC" of the chosen city, or '' before a choice. A value outside the list (a place
  // found by detection) is kept as its own entry so the box never shows a different city.
  value: string;
  onSelect: (city: City) => void;
  hint?: string;
  // What the box says before a choice.
  prompt?: string;
}

export default function CityPicker({ value, onSelect, hint, prompt = 'Choose a city' }: CityPickerProps) {
  const chosen = findCity(value);

  return (
    <SelectField
      label="City"
      value={value}
      onChange={(next) => {
        const city = findCity(next);
        if (city) onSelect(city);
      }}
      hint={hint}
    >
      {value === '' && <option value="" disabled>{prompt}</option>}
      {value !== '' && !chosen && <option value={value}>{value}</option>}
      {[...BY_COUNTRY].map(([country, cities]) => (
        <optgroup key={country} label={country}>
          {cities.map((city) => (
            <option key={cityLabel(city)} value={cityLabel(city)}>{city.name}</option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  );
}
