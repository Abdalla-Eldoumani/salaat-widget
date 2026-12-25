import type { City } from '../../lib/cities';
import { useCountdown } from '../../hooks/useCountdown';
import { LESS_THAN_A_MINUTE, formatClock } from '../../lib/prayer-display';

interface NextPrayerProps {
  name: string | null;
  target: Date | null;
  showCountdown: boolean;
  city?: City;
  className?: string;
}

export default function NextPrayer({ name, target, showCountdown, city, className = '' }: NextPrayerProps) {
  const countdown = useCountdown(target);
  const now = new Date();
  const elsewhere = city && formatClock(now, '24h', city.timeZone).clock !== formatClock(now, '24h').clock;

  if (!showCountdown && !elsewhere) return null;

  const spoken = countdown === LESS_THAN_A_MINUTE ? 'less than a minute' : countdown;

  return (
    <div className={className}>
      {showCountdown && (name && countdown ? (
        <div role="timer" aria-label={`${name} in ${spoken}`}>
          <span className="block text-xs leading-4 text-muted">{name} in</span>
          <span className="block text-sm font-semibold leading-5 tabular-nums text-gold-hi">{countdown}</span>
        </div>
      ) : (
        <p className="text-xs text-faint">No more times today</p>
      ))}
      {elsewhere && <p className="text-[10px] leading-3 text-faint">{city.name} time</p>}
    </div>
  );
}
