import { isInvalidTime } from '../../lib/prayer-calculator';
import { formatClock } from '../../lib/prayer-display';

interface ClockTextProps {
  date: Date;
  format: '12h' | '24h';
  timeZone?: string;
  // On the strip the sky already says morning or evening, and there is no room for the letters.
  // Screen readers get them either way.
  period?: 'shown' | 'spoken';
}

// Where the Sun gives no time for the day, dashes are shown and screen readers are told why.
export default function ClockText({ date, format, timeZone, period: periodStyle = 'shown' }: ClockTextProps) {
  const { clock, period } = formatClock(date, format, timeZone);

  if (isInvalidTime(date)) {
    return (
      <>
        <span aria-hidden="true">{clock}</span>
        <span className="sr-only">not available today</span>
      </>
    );
  }

  return (
    <>
      <time dateTime={date.toISOString()}>{clock}</time>
      {period && <span className={periodStyle === 'spoken' ? 'sr-only' : 'text-[10px] font-normal'}> {period}</span>}
    </>
  );
}
