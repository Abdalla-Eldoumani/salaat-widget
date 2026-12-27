import { describe, expect, it } from 'vitest';
import { luminance, quietWhite, skyColour, type Colour } from './sky';

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

const SUNS = range(-90, 90, 0.5);
const LOOKS = range(0, 90, 2);
const white: Colour = [255, 255, 255];
const contrast = (a: Colour, b: Colour) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
};
// How warm a colour is: more red than blue is a dawn, less is a day.
const warmth = ([red, , blue]: Colour) => red - blue;

describe('the colour of the sky', () => {
  it('is one even dark all through the night', () => {
    const night = skyColour(-20, 0);
    for (const look of LOOKS) expect(skyColour(-55, look)).toEqual(night);
  });

  // Fajr and Isha stand at 15 to 20 degrees, depending on the method.
  it('has its first light along the horizon at Fajr and none overhead', () => {
    expect(luminance(skyColour(-15, 1)) / luminance(skyColour(-20, 1))).toBeGreaterThan(4);
    expect(warmth(skyColour(-15, 1))).toBeGreaterThan(20);
    expect(luminance(skyColour(-15, 80)) / luminance(skyColour(-20, 80))).toBeLessThan(1.3);
    expect(luminance(skyColour(-18, 1))).toBeGreaterThan(luminance(skyColour(-20, 1)));
  });

  it('is amber at the horizon and blue above it when the Sun goes down', () => {
    expect(warmth(skyColour(-1, 1))).toBeGreaterThan(80);
    expect(warmth(skyColour(-1, 60))).toBeLessThan(-60);
  });

  it('never darkens anywhere while the Sun climbs', () => {
    for (const look of LOOKS) {
      for (const sun of range(-30, 89, 1)) {
        const gain = luminance(skyColour(sun + 1, look)) - luminance(skyColour(sun, look));
        expect(gain, `Sun ${sun}, look ${look}`).toBeGreaterThan(-0.0005);
      }
    }
  });

  it('has no step a person could see between two neighbouring half degrees', () => {
    for (const sun of range(-22, 62, 0.5)) {
      for (const look of LOOKS) {
        const [now, next] = [skyColour(sun, look), skyColour(sun + 0.5, look)];
        expect(Math.max(...now.map((value, c) => Math.abs(value - next[c])))).toBeLessThan(13);
      }
    }
  });
});

describe('white words on the sky', () => {
  // The lowest line of words in any shape ends 17 degrees above the horizon.
  it('read at 4.5 to 1 or better wherever words stand, at every hour', () => {
    for (const sun of SUNS) {
      for (const look of range(17, 90, 1)) {
        expect(contrast(white, skyColour(sun, look)), `Sun ${sun}, look ${look}`).toBeGreaterThan(4.5);
      }
    }
  });

  it('can step back at night more than by day, and stay readable', () => {
    for (const sun of SUNS) {
      const ground = skyColour(sun, 17);
      const solid = quietWhite(ground);
      const words = ground.map((value) => value + (255 - value) * solid) as Colour;
      expect(contrast(words, ground)).toBeGreaterThan(4.5);
    }
    expect(quietWhite(skyColour(-30, 40))).toBeLessThan(quietWhite(skyColour(30, 40)));
  });
});
