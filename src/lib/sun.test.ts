import { describe, expect, it } from 'vitest';
import type { DaySchedule, PrayerName } from '../types';
import { CITIES } from './cities';
import { calculateDaySchedule } from './prayer-calculator';
import { sunHeight } from './sun';

// Two solstices, an equinox and a day in between.
const DAYS = [new Date(2026, 2, 20), new Date(2026, 5, 21), new Date(2026, 9, 9), new Date(2026, 11, 21)];
// The library rounds to the minute, and the Sun climbs at most a quarter of a degree in one.
const ROUNDING = 0.14;

const timeOf = (schedule: DaySchedule, name: PrayerName) => schedule.prayers.find((p) => p.name === name)!.time.getTime();

describe('the height of the Sun', () => {
  // Karachi adds no minutes to any of these four, and the middle of the night never moves them
  // in the cities below 48 degrees.
  it('is what the prayer times say it is, in every listed city', () => {
    let checked = 0;
    for (const { name, lat, lon } of CITIES.filter((city) => Math.abs(city.lat) < 48)) {
      for (const day of DAYS) {
        const schedule = calculateDaySchedule(lat, lon, day, 'Karachi', 'Shafi');
        for (const [prayer, height] of [['fajr', -18], ['sunrise', -0.833], ['maghrib', -0.833], ['isha', -18]] as const) {
          const found = sunHeight(timeOf(schedule, prayer), lat, lon);
          expect(Math.abs(found - height), `${name} ${day.toDateString()} ${prayer}`).toBeLessThan(ROUNDING);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(1500);
  });

  it('is greatest at Dhuhr', () => {
    const at = timeOf(calculateDaySchedule(51.04, -114.07, DAYS[3], 'ISNA', 'Shafi'), 'dhuhr');
    const noon = sunHeight(at, 51.04, -114.07);
    expect(noon).toBeCloseTo(90 - 51.04 - 23.44, 1);
    expect(sunHeight(at - 1_200_000, 51.04, -114.07)).toBeLessThan(noon);
    expect(sunHeight(at + 1_200_000, 51.04, -114.07)).toBeLessThan(noon);
  });

  it('stays above the horizon in a Tromso June and below it in December', () => {
    const heights = (day: number) => Array.from({ length: 48 }, (_, i) => sunHeight(day + i * 1_800_000, 69.65, 18.96));
    expect(Math.min(...heights(Date.UTC(2026, 5, 21)))).toBeGreaterThan(2);
    expect(Math.max(...heights(Date.UTC(2026, 11, 21)))).toBeLessThan(-2);
  });
});
