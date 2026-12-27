import type { PrayerName, PrayerTime } from '../types';
import { isInvalidTime } from './prayer-calculator';

// A stretch of time drawn on the strip, as two instants in milliseconds.
export interface Stretch {
  start: number;
  end: number;
}

// How far a zone's clock is ahead of UTC at an instant, in milliseconds.
function offsetOf(time: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(time);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second')) - Math.floor(time / 1000) * 1000;
}

// The instant a calendar day begins, on a city's clock or on this computer's. The offset is read
// twice because it can change between the first guess and the answer.
function dayStart(year: number, month: number, date: number, timeZone?: string): number {
  if (!timeZone) return new Date(year, month, date).getTime();
  const wall = Date.UTC(year, month, date);
  const guess = wall - offsetOf(wall, timeZone);
  return wall - offsetOf(guess, timeZone);
}

// Midnight to midnight. That's 23 or 25 hours on the days the clocks change.
export function wholeDay(day: Date, timeZone?: string): Stretch {
  const [year, month, date] = [day.getFullYear(), day.getMonth(), day.getDate()];
  return { start: dayStart(year, month, date, timeZone), end: dayStart(year, month, date + 1, timeZone) };
}

// How far along a stretch a time falls, from 0 to 1. A time outside it stands at the nearer end:
// Isha can come after midnight in a northern summer.
export function shareOf(time: number, { start, end }: Stretch): number {
  return Math.min(Math.max((time - start) / (end - start), 0), 1);
}

// Puts labels as close to their places as they can go without touching: the least squares answer,
// found by pooling neighbours that collide. `places` are where the middles want to be, and a label
// with little weight gives way to its neighbours. The answer is the middles, all between `min` and
// `max`.
export function spread(places: number[], sizes: number[], gap: number, min: number, max: number, weights = places.map(() => 1)): number[] {
  let taken = 0;
  const offsets = sizes.map((size) => {
    const middle = taken + size / 2;
    taken += size + gap;
    return middle;
  });

  const pools: { shift: number; weight: number; count: number }[] = [];
  places.forEach((place, i) => {
    pools.push({ shift: place - offsets[i], weight: weights[i], count: 1 });
    while (pools.length > 1 && pools[pools.length - 2].shift > pools[pools.length - 1].shift) {
      const [before, after] = pools.splice(-2);
      const weight = before.weight + after.weight;
      pools.push({ shift: (before.shift * before.weight + after.shift * after.weight) / weight, weight, count: before.count + after.count });
    }
  });

  const latest = Math.max(min, max - (taken - gap));
  return pools
    .flatMap(({ shift, count }) => Array<number>(count).fill(Math.min(Math.max(shift, min), latest)))
    .map((shift, i) => shift + offsets[i]);
}

// The bar in pixels: the countdown stands before midnight, then comes the day, then the buttons. A
// label may lean over either midnight, because in a Helsinki June the last two times crowd against it.
export const BAR = { lead: 96, length: 456, leanLeft: 4, leanRight: 10 };

// The lines of a label in pixels: its name, its Arabic name, and a time of four or five characters.
const NAME_WIDTHS: Record<PrayerName, [latin: number, arabic: number]> = {
  fajr: [19, 30],
  sunrise: [38, 41],
  dhuhr: [30, 30],
  asr: [17, 33],
  maghrib: [41, 40],
  isha: [21, 37],
};

export function labelWidth(name: PrayerName, clock: string, latinOnly = false): number {
  const [latin, arabic] = NAME_WIDTHS[name];
  return Math.max(latin, latinOnly ? 0 : arabic, clock.length > 4 ? 34 : 27);
}

const LABEL_GAP = 5;

// Where a time stands on an ordinary day. A prayer the Sun gives no time for keeps its label there.
const USUAL: Record<PrayerName, number> = { fajr: 0.22, sunrise: 0.29, dhuhr: 0.52, asr: 0.66, maghrib: 0.78, isha: 0.85 };

export function shareOfPrayer({ name, time }: PrayerTime, day: Stretch): number {
  return isInvalidTime(time) ? USUAL[name] : shareOf(time.getTime(), day);
}

// The room every label gets on a strip `length` pixels long: its middle, counted from midnight, and
// its width up to its neighbours.
export function placeLabels(prayers: PrayerTime[], widths: number[], day: Stretch, length: number, leanLeft: number, leanRight: number) {
  const marks = prayers.map((prayer) => shareOfPrayer(prayer, day) * length);
  const middles = spread(marks, widths, LABEL_GAP, -leanLeft, length + leanRight, weights(prayers));
  return middles.map((middle, i) => ({ middle, width: widths[i] + LABEL_GAP }));
}

// A prayer without a time today has no mark to stand at, so its label is the one that moves.
export const weights = (prayers: PrayerTime[]) => prayers.map(({ time }) => (isInvalidTime(time) ? 0.01 : 1));

const DAY_MS = 24 * 60 * 60 * 1000;

// The piece of the day around now: from the last time that came in to the next one. Before Fajr it
// starts at last night's Isha, which is within minutes of tonight's a day earlier.
export function around(prayers: PrayerTime[], next: Date | null, day: Stretch, now: number): Stretch & { last: PrayerTime | null } {
  const isha = prayers.find((p) => p.name === 'isha');
  const lastNight = isha ? [{ ...isha, time: new Date(isha.time.getTime() - DAY_MS) }] : [];
  const last = [...lastNight, ...prayers]
    .filter((p) => p.time.getTime() <= now)
    .reduce<PrayerTime | null>((latest, p) => (latest && latest.time > p.time ? latest : p), null);
  return { last, start: last?.time.getTime() ?? day.start, end: next?.getTime() ?? Math.max(day.end, now) };
}
