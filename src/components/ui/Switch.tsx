import { useId } from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}

// The whole row is the click target, so the switch itself can stay small.
export default function Switch({ checked, onChange, label, hint }: SwitchProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;

  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 text-sm leading-5">
      <span className="min-w-0">
        <span id={labelId} className="block font-medium">{label}</span>
        {hint && <span id={hintId} className="block text-[13px] leading-[18px] text-soft">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors duration-150 ${
          checked ? 'border-ink bg-ink' : 'border-line bg-ground hover:border-ink'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute start-[3px] top-[3px] size-3 rounded-full transition-transform duration-150 ${
            checked ? 'translate-x-4 bg-ground rtl:-translate-x-4' : 'bg-line'
          }`}
        />
      </button>
    </label>
  );
}
