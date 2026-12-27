import type { ReactNode } from 'react';
import type { WidgetViewProps } from '../../types';
import { useCountdown } from '../../hooks/useCountdown';
import { PRAYER_NAMES } from '../../lib/constants';
import { LESS_THAN_A_MINUTE, formatClock } from '../../lib/prayer-display';
import ClockText from '../sky/ClockText';

type NextPrayerProps = Pick<WidgetViewProps, 'view' | 'arrived' | 'showCountdown' | 'timeFormat' | 'city'> & {
  className: string;
  // The sizes of the two lines, which differ between the shapes.
  small: string;
  large: string;
};

// The largest words in the widget: which prayer comes next and how long until it.
export default function NextPrayer({ view, arrived, showCountdown, timeFormat, city, className, small, large }: NextPrayerProps) {
  const { nextPrayer, nextPrayerTime } = view;
  const countdown = useCountdown(nextPrayerTime);
  const now = new Date();
  const elsewhere = city && formatClock(now, '24h', city.timeZone).clock !== formatClock(now, '24h').clock;

  const lines = (first: string, second: ReactNode) => (
    <>
      <span className={`block font-medium ${small}`}>{first}</span>
      <span className={`countdown block ${large}`}>{second}</span>
    </>
  );

  let words: ReactNode;
  if (arrived) {
    // The status line in App has already said this to a screen reader.
    words = <div aria-hidden="true">{lines("It's time for", PRAYER_NAMES[arrived].english)}</div>;
  } else if (!nextPrayer || !nextPrayerTime) {
    words = <p className={`font-medium ${small}`}>No more times today</p>;
  } else if (showCountdown) {
    const { english } = PRAYER_NAMES[nextPrayer];
    const spoken = countdown === LESS_THAN_A_MINUTE ? 'less than a minute' : countdown;
    words = <div role="timer" aria-label={`${english} in ${spoken}`}>{lines(`${english} in`, countdown)}</div>;
  } else {
    words = lines(`${PRAYER_NAMES[nextPrayer].english} at`, <ClockText date={nextPrayerTime} format={timeFormat} timeZone={city?.timeZone} />);
  }

  return (
    <div className={`absolute text-white ${className}`}>
      {words}
      {elsewhere && <p className="text-[11px] leading-[13px]">{city.name} time</p>}
    </div>
  );
}
