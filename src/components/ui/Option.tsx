interface OptionProps {
  type: 'radio' | 'checkbox';
  // Radios with the same name are one question.
  name?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}

// A native radio or checkbox with its words, so grouping and arrow keys come from the browser.
export default function Option({ type, name, checked, onChange, label, hint }: OptionProps) {
  return (
    <label className="flex cursor-pointer gap-2.5 py-1 text-sm leading-5">
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className={`option ${type === 'radio' ? 'rounded-full' : 'rounded-[4px]'}`}
      />
      <span>
        {label}
        {hint && <span className="block text-[13px] leading-[18px] text-soft">{hint}</span>}
      </span>
    </label>
  );
}
