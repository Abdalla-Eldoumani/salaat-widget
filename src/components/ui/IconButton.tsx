import type { ButtonHTMLAttributes } from 'react';

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'type'> {
  label: string;
}

// Takes its colour from where it stands: white on the sky, ink in the settings. The label is the
// accessible name, and the tooltip unless a longer title is given.
export default function IconButton({ label, title, className = 'size-7', children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      className={`flex shrink-0 items-center justify-center rounded-md opacity-80 transition-[opacity,background-color] duration-100 hover:bg-current/15 hover:opacity-100 focus-visible:opacity-100 active:bg-current/25 aria-pressed:opacity-100 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
