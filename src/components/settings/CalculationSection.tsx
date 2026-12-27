import type { SalaatSettings, UpdateSetting } from '../../types';
import CalculationFields from '../ui/CalculationFields';
import Section from '../ui/Section';

interface CalculationSectionProps {
  settings: SalaatSettings;
  onUpdate: UpdateSetting;
}

export default function CalculationSection({ settings, onUpdate }: CalculationSectionProps) {
  return (
    <Section title="Calculation">
      <CalculationFields
        method={settings.calculationMethod}
        onMethod={(method) => onUpdate('calculationMethod', method)}
        madhab={settings.madhab}
        onMadhab={(madhab) => onUpdate('madhab', madhab)}
        rule={settings.highLatitudeRule}
        onRule={(rule) => onUpdate('highLatitudeRule', rule)}
        ruleHint="Places Fajr and Isha where twilight is very long or never ends. Automatic uses the seventh of the night above 48° latitude and the middle of the night elsewhere. Compare it with your mosque's timetable."
      />
    </Section>
  );
}
