import type { ReactNode } from 'react';

interface IconProps {
  className?: string;
}

// One set, drawn on a 16 pixel grid because that is the size they are shown at.
function Icon({ className = 'size-4', children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 5h6.25M12 5h2M2 11h2M7.75 11H14" />
      <circle cx="10.1" cy="5" r="1.85" />
      <circle cx="5.9" cy="11" r="1.85" />
    </Icon>
  );
}

export function SpeakerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7.5 3.25 4.5 6H2v4h2.5l3 2.75zM10 6a2.8 2.8 0 0 1 0 4M12.1 4.1a5.5 5.5 0 0 1 0 7.8" />
    </Icon>
  );
}

export function SpeakerMutedIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7.5 3.25 4.5 6H2v4h2.5l3 2.75zM10.5 6.25l3.5 3.5M14 6.25l-3.5 3.5" />
    </Icon>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 8h9" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m4 4 8 8M12 4l-8 8" />
    </Icon>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m4 6.25 4 4 4-4" />
    </Icon>
  );
}
