import { useMemo } from 'react';
import type { WidgetViewProps } from '../../types';
import { PRAYER_NAMES, WIDGET_DIMENSIONS } from '../../lib/constants';
import { prayerStatus } from '../../lib/prayer-display';
import { around } from '../../lib/strip';
import { sunHeight } from '../../lib/sun';
import ClockText from '../sky/ClockText';
import { Now, Tick } from '../sky/Mark';
import Sky from '../sky/Sky';
import Controls from './Controls';
import NextPrayer from './NextPrayer';

const { width: WIDTH } = WIDGET_DIMENSIONS.compact;
const PICTURE = 152;
// Where the last time and the next one stand. The sky goes on a little past both.
const LAST = 20;
const NEXT = 200;

// Floating: the piece of sky between the last time and the next, and the day's times under it.
export default function Compact({ onSettingsOpen, ...props }: WidgetViewProps) {
  const { schedule, prayers, currentPrayer, nextPrayer, nextPrayerTime, arrived, now, day, latitude, longitude } = props.view;
  const { last, start, end } = around([...schedule.lastEvening, ...schedule.prayers], nextPrayerTime, day, now);

  const sunAt = useMemo(() => {
    return (share: number) => sunHeight(start + ((share * WIDTH - LAST) / (NEXT - LAST)) * (end - start), latitude, longitude);
  }, [start, end, latitude, longitude]);

  return (
    <>
      <div className="relative overflow-hidden" style={{ height: PICTURE }}>
        <Sky width={WIDTH} height={PICTURE} sunAt={sunAt} />
        <div aria-hidden="true" className="text-[11px] leading-[13px] text-white">
          {last && (
            <>
              <Tick at={LAST} />
              <span className={`place absolute start-2 top-0 rounded-b-[4px] px-1.5 pb-1 pt-2.5 ${last.name === arrived ? 'is-lit' : ''}`}>{last.displayName}</span>
            </>
          )}
          {nextPrayer && (
            <>
              <Tick at={NEXT} />
              <span className="absolute top-2.5" style={{ insetInlineEnd: WIDTH - NEXT - 6 }}>{PRAYER_NAMES[nextPrayer].english}</span>
            </>
          )}
        </div>
        <Now at={LAST + ((now - start) / (end - start)) * (NEXT - LAST)} onLight={arrived !== null} />
        <NextPrayer {...props} className="start-3.5 top-9 text-[11px]" small="text-[17px] leading-[22px]" large="text-[38px] leading-[42px]" />
        <Controls onSettingsOpen={onSettingsOpen} className="end-1.5 top-8 flex-col" />
      </div>
      <ol className="flex flex-col px-3.5 pt-[7px] text-[13px]">
        {prayers.map((prayer) => {
          const status = prayerStatus(prayers, prayer.name, currentPrayer);
          const behind = status === 'passed' || status === 'unavailable';
          const weight = prayer.name === nextPrayer && status === 'upcoming' ? 'font-bold' : 'font-normal';
          return (
            <li
              key={prayer.name}
              aria-current={status === 'current' ? 'time' : undefined}
              className={`flex h-[19px] items-baseline gap-1.5 leading-[19px] whitespace-nowrap ${behind ? 'text-soft' : 'text-ink'} ${weight}`}
            >
              <span>{prayer.displayName}</span>
              <span lang="ar" dir="rtl" className="text-[14px]">{prayer.arabicName}</span>
              <span className="ms-auto">
                <ClockText date={prayer.time} format={props.timeFormat} timeZone={props.city?.timeZone} />
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
