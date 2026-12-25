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
  label?: string;
}

export default function CityPicker({ value, onSelect, label = 'City' }: CityPickerProps) {
  const chosen = findCity(value);
  const clock = chosen ? `in ${chosen.name} time` : "on this computer's clock";

  return (
    <SelectField
      label={label}
      value={value}
      onChange={(next) => {
        const city = findCity(next);
        if (city) onSelect(city);
      }}
      hint={value === '' ? undefined : `Prayer times are shown ${clock}.`}
    >
      {value === '' && <option value="" disabled>Choose a city</option>}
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
