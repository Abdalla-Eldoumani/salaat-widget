import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CalculationMethodName } from '../types';
import { CITIES } from './cities';
import { watchClock } from './clock';
import { CALCULATION_METHODS } from './constants';
import { suggestMethod } from './location';
import { calculateDaySchedule, isInvalidTime } from './prayer-calculator';

const SECOND = 1000;
const HOUR = 3600 * SECOND;

// The clock listens to the page, and there is no page here.
let page: EventTarget;

beforeEach(() => {
  page = new EventTarget();
  vi.stubGlobal('document', page);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// Every time the clock speaks after `time`. With `seconds` it also lets that many go by.
function watchFrom(time: number, seconds = 0): number[] {
  vi.setSystemTime(time);
  const seen: number[] = [];
  watchClock(new Date(), (now) => seen.push(now.getTime()));
  vi.advanceTimersByTime(seconds * SECOND);
  return seen;
}

describe('the clock', () => {
  const morning = Date.UTC(2026, 5, 21, 11, 40, 10);

  it('says when the minute changes and is quiet in between', () => {
    const seen = watchFrom(morning);
    vi.advanceTimersByTime(50 * SECOND);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(SECOND);
    expect(seen).toEqual([morning + 51 * SECOND]);
  });

  it('notices a prayer within two seconds of its time, and never before it', () => {
    const { prayers } = calculateDaySchedule(21.4225, 39.8262, new Date(2026, 9, 9), 'ISNA', 'Shafi');
    const asr = prayers.find((p) => p.name === 'asr')!.time.getTime();
    for (const early of [10, 10.3, 10.6, 10.9]) {
      const [first] = watchFrom(asr - early * SECOND, 13);
      expect(first).toBeGreaterThanOrEqual(asr);
      expect(first).toBeLessThanOrEqual(asr + 2 * SECOND);
    }
  });

  it('is right within a second of a computer waking up', () => {
    const seen = watchFrom(morning);
    vi.setSystemTime(morning + 9 * HOUR); // the time asleep, in which no timer ran
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(SECOND);
    expect(seen).toEqual([morning + 9 * HOUR + SECOND]);
  });

  it('is right at once when the page comes back into view', () => {
    const seen = watchFrom(morning);
    vi.setSystemTime(morning + 9 * HOUR);
    page.dispatchEvent(new Event('visibilitychange'));
    expect(seen).toEqual([morning + 9 * HOUR]);
  });

  it('notices that the computer moved to another time zone', () => {
    vi.stubEnv('TZ', 'America/Edmonton');
    const seen = watchFrom(morning);
    vi.stubEnv('TZ', 'America/Toronto');
    vi.advanceTimersByTime(SECOND);
    expect(seen).toEqual([morning + SECOND]);
  });

  it('stops when it is told to', () => {
    vi.setSystemTime(morning);
    const onChange = vi.fn();
    const stop = watchClock(new Date(), onChange);
    stop();
    vi.advanceTimersByTime(HOUR);
    page.dispatchEvent(new Event('visibilitychange'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('can go by the minute, because every time falls in the first second of one', () => {
    const days = Array.from({ length: 12 }, (_, month) => new Date(2026, month, 21));
    const places: [number, number, CalculationMethodName][] = [
      ...CITIES.map(({ lat, lon, countryCode }) => [lat, lon, suggestMethod(countryCode) ?? 'MuslimWorldLeague'] as [number, number, CalculationMethodName]),
      ...(Object.keys(CALCULATION_METHODS) as CalculationMethodName[]).map((method) => [51.0447, -114.0719, method] as [number, number, CalculationMethodName]),
    ];
    const between = places.flatMap(([lat, lon, method]) =>
      days.flatMap((day) => {
        const { prayers, nextFajr } = calculateDaySchedule(lat, lon, day, method, 'Shafi');
        return [...prayers.map((p) => p.time), nextFajr].filter((time) => !isInvalidTime(time) && time.getTime() % (60 * SECOND) >= SECOND);
      }),
    );
    expect(between).toEqual([]);
  });
});
