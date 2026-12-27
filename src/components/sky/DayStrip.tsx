import { useMemo } from 'react';
import type { DayView, PrayerName } from '../../types';
import { useGlide } from '../../hooks/useGlide';
import { isInvalidTime } from '../../lib/prayer-calculator';
import { formatClock, prayerStatus } from '../../lib/prayer-display';
import { quietWhite, skyColour } from '../../lib/sky';
import { labelWidth, placeLabels, shareOf } from '../../lib/strip';
import { sunHeight } from '../../lib/sun';
import ClockText from './ClockText';
import { Now, Tick } from './Mark';
import Sky from './Sky';

interface DayStripProps {
  view: DayView;
  width: number;
  height: number;
  // Pixels before the first midnight and after the last. They keep the colour midnight has.
  lead: number;
  tail: number;
  leanLeft: number;
  leanRight: number;
  timeFormat: '12h' | '24h';
  timeZone?: string;
  // Leave the Arabic names out where the strip only shows what a setting does.
  latinOnly?: boolean;
  // The prayer whose time has just come in.
  lit?: PrayerName | null;
  // How long the sky takes to turn into another place's, in milliseconds.
  glide?: number;
}

// Where the lowest line of words ends, as a share of the strip's height from the horizon up.
const WORDS_END = 0.175;

// Today's sky lying down, midnight to midnight, with every prayer at its place.
export default function DayStrip({ view, width, height, lead, tail, leanLeft, leanRight, timeFormat, timeZone, latinOnly = false, lit = null, glide = 0 }: DayStripProps) {
  const { prayers, currentPrayer, now, day } = view;
  const length = width - lead - tail;
  const [latitude, longitude, start, end] = useGlide([view.latitude, view.longitude, day.start, day.end], glide);

  const sunAt = useMemo(() => {
    return (share: number) => {
      const along = Math.min(Math.max((share * width - lead) / length, 0), 1);
      return sunHeight(start + along * (end - start), latitude, longitude);
    };
  }, [width, lead, length, start, end, latitude, longitude]);

  const widths = prayers.map(({ name, time }) => labelWidth(name, formatClock(time, timeFormat, timeZone).clock, latinOnly));
  const places = placeLabels(prayers, widths, day, length, leanLeft, leanRight);

  return (
    <>
      <Sky width={width} height={height} sunAt={sunAt} />
      <ol className="absolute inset-0 text-white">
        {prayers.map((prayer, i) => {
          const status = prayerStatus(prayers, prayer.name, currentPrayer);
          const behind = status === 'passed' || status === 'unavailable';
          const strong = !behind && prayer.hasAdhan;
          const room = places[i].width;
          const middle = lead + places[i].middle;
          const sun = Math.max(...[-room / 2, 0, room / 2].map((dx) => sunAt((middle + dx) / width)));
          return (
            <li key={prayer.name} aria-current={status === 'current' ? 'time' : undefined}>
              {!isInvalidTime(prayer.time) && <Tick at={lead + shareOf(prayer.time.getTime(), day) * length} faint={behind} />}
              <div
                className={`place absolute start-0 top-0 flex flex-col items-center rounded-b-[4px] pb-[5px] pt-[7px] whitespace-nowrap ${prayer.name === lit ? 'is-lit' : ''}`}
                style={{ width: room, transform: `translateX(${middle - room / 2}px)`, opacity: behind ? quietWhite(skyColour(sun, WORDS_END * 90)) : 1 }}
              >
                <span className={`text-[11px] leading-[13px] ${strong ? 'font-medium' : ''}`}>{prayer.displayName}</span>
                {!latinOnly && <span lang="ar" dir="rtl" className="text-sm leading-4">{prayer.arabicName}</span>}
                <span className={`text-[13px] leading-[14px] ${strong ? 'font-semibold' : ''}`}>
                  <ClockText date={prayer.time} format={timeFormat} timeZone={timeZone} period="spoken" />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <Now at={lead + shareOf(now, day) * length} onLight={lit !== null} />
    </>
  );
}
