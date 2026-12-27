import { describe, expect, it } from 'vitest';
import { CITIES } from './cities';
import { suggestMethod } from './location';
import { calculateDaySchedule, isInvalidTime, resolvePrayerState } from './prayer-calculator';
import { BAR, around, labelWidth, placeLabels, shareOf, shareOfPrayer, spread, wholeDay } from './strip';

const HOUR = 3_600_000;

describe('midnight to midnight', () => {
  it('follows the clock of the city', () => {
    const day = wholeDay(new Date(2026, 9, 10), 'Asia/Riyadh');
    expect(new Date(day.start).toISOString()).toBe('2026-10-09T21:00:00.000Z');
    expect(new Date(day.end).toISOString()).toBe('2026-10-10T21:00:00.000Z');
  });

  it('is an hour short or long when the clocks change', () => {
    const hours = (month: number, date: number) => {
      const { start, end } = wholeDay(new Date(2026, month, date), 'Europe/London');
      return (end - start) / HOUR;
    };
    expect([hours(2, 28), hours(2, 29), hours(9, 25), hours(9, 26)]).toEqual([24, 23, 25, 24]);
  });

  it('is this computer\'s own day without a city', () => {
    expect(wholeDay(new Date(2026, 5, 21)).start).toBe(new Date(2026, 5, 21).getTime());
  });

  it('holds a time that falls outside it at the nearer end', () => {
    const day = { start: 0, end: 24 * HOUR };
    expect(shareOf(6 * HOUR, day)).toBe(0.25);
    expect(shareOf(-HOUR, day)).toBe(0);
    expect(shareOf(25 * HOUR, day)).toBe(1);
  });
});

describe('making room for labels', () => {
  it('leaves them where they are when they fit', () => {
    expect(spread([50, 200, 400], [40, 40, 40], 5, 0, 500)).toEqual([50, 200, 400]);
  });

  it('moves two that collide by the same amount', () => {
    expect(spread([100, 110], [40, 40], 0, 0, 500)).toEqual([85, 125]);
  });

  it('keeps them inside the ends', () => {
    expect(spread([2, 6], [40, 40], 0, 0, 500)).toEqual([20, 60]);
    expect(spread([490, 498], [40, 40], 0, 0, 500)).toEqual([440, 480]);
  });

  it('moves the one that weighs less', () => {
    const [first, second] = spread([100, 110], [40, 40], 0, 0, 500, [1, 0.01]);
    expect(first).toBeCloseTo(100, 0);
    expect(second).toBeCloseTo(140, 0);
  });

  // A label is 34 pixels or wider, so a mark this close to the middle stands over its own label or
  // just beside it. Further away it would need a line between them.
  it('keeps every label at its mark in the bar, in every listed city, all year', () => {
    const { length, leanLeft, leanRight } = BAR;
    for (const city of CITIES) {
      for (let date = 1; date <= 365; date += 7) {
        const today = new Date(2026, 0, date);
        const day = wholeDay(today, city.timeZone);
        const { prayers } = calculateDaySchedule(city.lat, city.lon, today, suggestMethod(city.countryCode)!, 'Shafi');
        const widths = prayers.map((p) => labelWidth(p.name, '12:58'));
        placeLabels(prayers, widths, day, length, leanLeft, leanRight).forEach(({ middle }, i) => {
          if (isInvalidTime(prayers[i].time)) return;
          const mark = shareOfPrayer(prayers[i], day) * length;
          expect(Math.abs(mark - middle), `${city.name}, ${today.toDateString()}, ${prayers[i].name}`).toBeLessThan(31);
        });
      }
    }
  }, 60_000);
});

describe('the piece of sky around now', () => {
  const today = new Date(2026, 11, 27);
  const day = wholeDay(today, 'America/Edmonton');
  const schedule = calculateDaySchedule(51.04, -114.07, today, 'ISNA', 'Shafi');
  const at = (hour: number) => {
    const now = day.start + hour * HOUR;
    return { now, ...around([...schedule.lastEvening, ...schedule.prayers], resolvePrayerState(schedule, new Date(now)).nextPrayerTime, day, now) };
  };

  it('runs from the last time that came in to the next', () => {
    expect(at(14).last?.name).toBe('dhuhr');
    expect(at(14).end).toBe(schedule.prayers.find((p) => p.name === 'asr')!.time.getTime());
  });

  it('holds the whole night, before midnight and after it', () => {
    const [evening, morning] = [at(23), at(3)];
    expect([evening.last?.name, morning.last?.name]).toEqual(['isha', 'isha']);
    expect(evening.end).toBe(schedule.nextFajr.getTime());
    expect(morning.start).toBe(schedule.lastEvening[1].time.getTime());
    expect(morning.start).toBeLessThan(day.start);
    for (const { now, start, end } of [evening, morning]) expect(start < now && now < end).toBe(true);
  });

  it('still has two ends where the Sun gives almost no times', () => {
    const june = new Date(2026, 5, 21);
    const tromso = calculateDaySchedule(69.65, 18.96, june, 'MuslimWorldLeague', 'Shafi');
    const light = wholeDay(june, 'Europe/Oslo');
    expect(tromso.prayers.filter((p) => isInvalidTime(p.time)).length).toBe(4);
    for (let hour = 0; hour < 24; hour += 1) {
      const now = light.start + hour * HOUR;
      const { start, end } = around([...tromso.lastEvening, ...tromso.prayers], resolvePrayerState(tromso, new Date(now)).nextPrayerTime, light, now);
      expect(start <= now && now <= end && start < end, `${hour}:00`).toBe(true);
    }
  });
});
