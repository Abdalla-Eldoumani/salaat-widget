import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import Button from '../ui/Button';

interface StepFrameProps {
  step: number;
  total: number;
  title: string;
  intro: string;
  children: ReactNode;
  onBack?: () => void;
  onContinue: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
}

export default function StepFrame({
  step,
  total,
  title,
  intro,
  children,
  onBack,
  onContinue,
  continueLabel = 'Continue',
  continueDisabled = false,
}: StepFrameProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Each step is a new screen to a screen reader, so it starts at the title.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-7 pb-3 pt-5">
        <h1 ref={titleRef} tabIndex={-1} className="text-[22px] font-semibold leading-7">{title}</h1>
        <p className="mt-1 text-sm leading-5 text-soft">{intro}</p>
        <div className="mt-4 space-y-4">{children}</div>
      </div>

      <footer className="flex shrink-0 items-center gap-4 border-t border-hairline px-7 py-3">
        <span className="pt-0.5 text-sm text-soft">{step} of {total}</span>
        <div className="ms-auto flex items-center gap-5">
          {onBack && <Button variant="quiet" onClick={onBack}>Back</Button>}
          <Button onClick={onContinue} disabled={continueDisabled}>{continueLabel}</Button>
        </div>
      </footer>
    </div>
  );
}
