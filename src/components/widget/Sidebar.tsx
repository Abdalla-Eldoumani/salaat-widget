import { useMemo } from 'react';
import type { WidgetViewProps } from '../../types';
import { WIDGET_DIMENSIONS } from '../../lib/constants';
import { isInvalidTime } from '../../lib/prayer-calculator';
import { prayerStatus } from '../../lib/prayer-display';
import { quietWhite, skyColour } from '../../lib/sky';
import { shareOf, shareOfPrayer, spread, weights } from '../../lib/strip';
import { sunHeight } from '../../lib/sun';
import ClockText from '../sky/ClockText';
import { Now, Tick } from '../sky/Mark';
import Sky from '../sky/Sky';
import Controls from './Controls';
import NextPrayer from './NextPrayer';

const { width: WIDTH, height: HEIGHT } = WIDGET_DIMENSIONS.vertical;
// The countdown stands above the first midnight and the buttons below the last.
const LEAD = 71;
const LENGTH = 313;
const ROW = 18;
// The times end 38 pixels before the horizon, which is the right edge.
const WORDS_END = 38 / WIDTH;

// Down the left or right side: today's sky standing up, with the horizon at its right edge.
export default function Sidebar({ onSettingsOpen, ...props }: WidgetViewProps) {
  const { prayers, currentPrayer, arrived, now, day, latitude, longitude } = props.view;
  const { start, end } = day;

  const sunAt = useMemo(() => {
    return (share: number) => {
      const along = Math.min(Math.max((share * HEIGHT - LEAD) / LENGTH, 0), 1);
      return sunHeight(start + along * (end - start), latitude, longitude);
    };
  }, [start, end, latitude, longitude]);

  const middles = spread(prayers.map((p) => shareOfPrayer(p, day) * LENGTH), prayers.map(() => ROW), 0, 0, LENGTH, weights(prayers));

  return (
    <>
      <Sky width={WIDTH} height={HEIGHT} sunAt={sunAt} upright />
      <ol className="absolute inset-0 text-[13px] text-white">
        {prayers.map((prayer, i) => {
          const status = prayerStatus(prayers, prayer.name, currentPrayer);
          const behind = status === 'passed' || status === 'unavailable';
          const strong = !behind && prayer.hasAdhan;
          const middle = LEAD + middles[i];
          const sun = Math.max(...[-9, 0, 9].map((dy) => sunAt((middle + dy) / HEIGHT)));
          return (
            <li key={prayer.name} aria-current={status === 'current' ? 'time' : undefined}>
              {!isInvalidTime(prayer.time) && <Tick upright at={LEAD + shareOf(prayer.time.getTime(), day) * LENGTH} faint={behind} />}
              <div
                className={`place absolute start-0 top-0 flex h-[18px] w-[166px] items-baseline gap-1.5 rounded-e-[4px] pe-1 ps-3 leading-[21px] whitespace-nowrap ${prayer.name === arrived ? 'is-lit' : ''}`}
                style={{ transform: `translateY(${middle - ROW / 2}px)`, opacity: behind ? quietWhite(skyColour(sun, WORDS_END * 90)) : 1 }}
              >
                <span className={strong ? 'font-medium' : ''}>{prayer.displayName}</span>
                <span lang="ar" dir="rtl" className="text-[14px]">{prayer.arabicName}</span>
                <span className={`ms-auto ${strong ? 'font-semibold' : ''}`}>
                  <ClockText date={prayer.time} format={props.timeFormat} timeZone={props.city?.timeZone} />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <Now upright at={LEAD + shareOf(now, day) * LENGTH} onLight={arrived !== null} />
      <NextPrayer {...props} className="start-3 top-2.5 text-[11px]" small="text-sm leading-[18px]" large="text-[26px] leading-[30px]" />
      <Controls onSettingsOpen={onSettingsOpen} className="bottom-1.5 start-1.5 gap-1" />
    </>
  );
}
