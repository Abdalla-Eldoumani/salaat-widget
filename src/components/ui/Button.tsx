import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  variant?: 'solid' | 'quiet';
}

const VARIANTS = {
  solid: 'bg-ink px-5 font-semibold text-ground hover:bg-ink/85 active:bg-ink/75',
  quiet: '-mx-2 px-2 font-medium text-ink underline decoration-line underline-offset-4 hover:bg-raised hover:decoration-ink active:bg-hairline',
} as const;

export default function Button({ variant = 'solid', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-md pt-0.5 text-sm transition-colors duration-100 disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
