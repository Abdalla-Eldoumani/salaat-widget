import type { CalculationMethodName, HighLatitudeRuleName, MadhabName } from '../../types';
import { CALCULATION_METHODS, HIGH_LATITUDE_RULES } from '../../lib/constants';
import Option from './Option';
import SelectField from './SelectField';

const MADHABS: { value: MadhabName; label: string; hint: string }[] = [
  { value: 'Shafi', label: "Shafi'i", hint: 'One length of shadow, also Maliki and Hanbali' },
  { value: 'Hanafi', label: 'Hanafi', hint: 'Two lengths of shadow' },
];

interface CalculationFieldsProps {
  method: CalculationMethodName;
  onMethod: (method: CalculationMethodName) => void;
  madhab: MadhabName;
  onMadhab: (madhab: MadhabName) => void;
  rule: HighLatitudeRuleName;
  onRule: (rule: HighLatitudeRuleName) => void;
  // Leave it out where the rule makes no difference, and the question is not asked.
  ruleHint?: string;
}

// The same questions in setup and in settings.
export default function CalculationFields({ method, onMethod, madhab, onMadhab, rule, onRule, ruleHint }: CalculationFieldsProps) {
  const { angles, region } = CALCULATION_METHODS[method];

  return (
    <>
      <SelectField label="Method" value={method} onChange={(next) => onMethod(next as CalculationMethodName)} hint={`${angles}. ${region}.`}>
        {Object.entries(CALCULATION_METHODS).map(([key, { displayName }]) => (
          <option key={key} value={key}>{displayName}</option>
        ))}
      </SelectField>

      <fieldset>
        <legend className="mb-0.5 text-sm font-medium">Madhab, which sets the time of Asr</legend>
        {MADHABS.map(({ value, label, hint }) => (
          <Option key={value} type="radio" name="madhab" checked={madhab === value} onChange={() => onMadhab(value)} label={label} hint={hint} />
        ))}
      </fieldset>

      {ruleHint && (
        <SelectField label="High latitude rule" value={rule} onChange={(next) => onRule(next as HighLatitudeRuleName)} hint={ruleHint}>
          {HIGH_LATITUDE_RULES.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>
      )}
    </>
  );
}
