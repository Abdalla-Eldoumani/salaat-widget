import { describe, expect, it } from 'vitest';
import { CITIES, cityLabel, findCity } from './cities';

describe('cities', () => {
  it('finds every city again by its label', () => {
    for (const city of CITIES) expect(findCity(cityLabel(city))).toBe(city);
    expect(findCity('Reykjavik, IS')).toBeUndefined();
  });

  // Every 15 degrees of longitude is an hour, and no listed city keeps a clock two hours off that.
  it('gives every city a clock that fits its longitude', () => {
    const noon = new Date('2026-01-15T12:00:00Z');
    for (const { name, lon, timeZone } of CITIES) {
      const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(noon));
      const apart = Math.abs(hour - (12 + lon / 15));
      expect(Math.min(apart, 24 - apart), name).toBeLessThan(2);
    }
  });
});
