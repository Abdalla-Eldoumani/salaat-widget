// Red, green and blue from 0 to 255, with fractions.
export type Colour = [red: number, green: number, blue: number];

// A clear sky. Each row is a height of the Sun, and its colours run from the horizon to straight
// overhead, at the degrees in LOOK. docs/architecture.md says where they come from.
const LOOK = [0, 4, 10, 20, 40, 90];
const SKY: [sun: number, ...colours: string[]][] = [
  [-20, '#0e1014', '#0e1014', '#0e1014', '#0e1014', '#0e1014', '#0e1014'],
  [-18, '#1a140f', '#161412', '#0f1115', '#0d1016', '#0d1016', '#0d1016'],
  [-16, '#382416', '#2c221a', '#17181b', '#0e121b', '#0c111b', '#0b111b'],
  [-14, '#603b1f', '#4d3c2b', '#27292d', '#111824', '#0b1322', '#0a1220'],
  [-12, '#8d5a32', '#796146', '#3f4248', '#1a2336', '#0e192d', '#0b1629'],
  [-10, '#b17749', '#a08461', '#595c65', '#293651', '#16233d', '#0f1d34'],
  [-8, '#c98c5a', '#b79b77', '#6d727c', '#374a6b', '#203353', '#142642'],
  [-6, '#d79a67', '#c0a480', '#7a808b', '#42587f', '#2c446b', '#1b3253'],
  [-4, '#dda471', '#c3aa86', '#7f8691', '#47628d', '#35517c', '#233f65'],
  [-2, '#deaa79', '#c2ac8a', '#828994', '#4a6796', '#385888', '#294872'],
  [0, '#dbb083', '#beae93', '#828a97', '#486a9a', '#385d8f', '#2a4d7b'],
  [2, '#d6b68f', '#b8b09e', '#7e8c9e', '#466c9f', '#365e94', '#2b5080'],
  [5, '#cdbca2', '#a9b3ba', '#768da7', '#406da4', '#336098', '#285184'],
  [10, '#c4c0b2', '#a0b5c6', '#6a8fb4', '#386fa9', '#2d619b', '#255287'],
  [25, '#b4c4d0', '#97b6d3', '#5f90bf', '#316fae', '#27629e', '#215389'],
  [60, '#b3c5d3', '#93b7d7', '#5c90c3', '#2f70b0', '#2662a1', '#20538b'],
];

const OVERHEAD = 90;

const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const fromLinear = (light: number) => (light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);

// Blending happens in OKLab, where equal steps look equal. In plain RGB the way from amber to
// blue goes through mud.
function toLab(hex: string): number[] {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromLab([lightness, a, b]: number[]): Colour {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const byte = (light: number) => 255 * fromLinear(Math.min(Math.max(light, 0), 1));
  return [
    byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

// A smooth curve through uneven points that never swings past them (a monotone cubic), so no band
// shows where two rows meet.
function curve(xs: number[], ys: number[], x: number): number {
  const last = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[last]) return ys[last];

  const i = xs.findIndex((edge) => x <= edge) - 1;
  const slope = (k: number) => (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
  const tangent = (k: number) => {
    const [before, after] = [slope(Math.max(k - 1, 0)), slope(Math.min(k, last - 1))];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const width = xs[i + 1] - xs[i];
  const t = (x - xs[i]) / width;
  return ys[i] + (ys[i + 1] - ys[i]) * t * t * (3 - 2 * t) + width * t * (1 - t) * (tangent(i) * (1 - t) - tangent(i + 1) * t);
}

// The table blended once into fine steps: every half degree of the Sun by every degree of the look.
const FIRST_SUN = SKY[0][0];
const SUN_STEPS = (SKY[SKY.length - 1][0] - FIRST_SUN) * 2;
let blended: Colour[][] | undefined;

function blend(): Colour[][] {
  const suns = SKY.map(([sun]) => sun);
  const rows = SKY.map(([, ...colours]) => colours.map(toLab));
  return Array.from({ length: SUN_STEPS + 1 }, (_, step) => {
    const column = LOOK.map((_, k) => [0, 1, 2].map((c) => curve(suns, rows.map((row) => row[k][c]), FIRST_SUN + step / 2)));
    return Array.from({ length: OVERHEAD + 1 }, (_, look) => fromLab([0, 1, 2].map((c) => curve(LOOK, column.map((lab) => lab[c]), look))));
  });
}

// The colour of the sky `look` degrees above the horizon while the Sun is at `sun` degrees.
export function skyColour(sun: number, look: number): Colour {
  blended ??= blend();
  const x = Math.min(Math.max((sun - FIRST_SUN) * 2, 0), SUN_STEPS - 0.001);
  const y = Math.min(Math.max(look, 0), OVERHEAD - 0.001);
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const mix = (c: number) =>
    (blended![i][j][c] * (1 - a) + blended![i + 1][j][c] * a) * (1 - b) + (blended![i][j + 1][c] * (1 - a) + blended![i + 1][j + 1][c] * a) * b;
  return [mix(0), mix(1), mix(2)];
}

// Fills a canvas with a slice of sky. Time runs along it and `sunAt` gives the Sun's height at a
// share of the way. The horizon is the bottom edge, or the right edge when the slice is upright,
// and the opposite edge is straight overhead.
export function paintSky(canvas: HTMLCanvasElement, sunAt: (share: number) => number, upright: boolean): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const image = context.createImageData(width, height);
  const [length, depth] = upright ? [height, width] : [width, height];

  let seed = 1;
  for (let along = 0; along < length; along += 1) {
    const sun = sunAt((along + 0.5) / length);
    for (let across = 0; across < depth; across += 1) {
      const colour = skyColour(sun, OVERHEAD * (1 - (across + 0.5) / depth));
      // A grain of one step in 255. Without it the dark parts show stripes on a good screen.
      seed = (seed * 16807) % 2147483647;
      const grain = seed / 2147483647 - 0.5;
      const at = 4 * (upright ? along * width + across : across * width + along);
      image.data[at] = colour[0] + grain;
      image.data[at + 1] = colour[1] + grain;
      image.data[at + 2] = colour[2] + grain;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

export function luminance([red, green, blue]: Colour): number {
  return 0.2126 * toLinear(red / 255) + 0.7152 * toLinear(green / 255) + 0.0722 * toLinear(blue / 255);
}

const READABLE = 4.6;

// How solid white words have to be on a colour to stay readable, for the prayers that have passed.
export function quietWhite(ground: Colour): number {
  for (let solid = 0.6; solid < 1; solid += 0.02) {
    const words = ground.map((value) => value + (255 - value) * solid) as Colour;
    if ((luminance(words) + 0.05) / (luminance(ground) + 0.05) >= READABLE) return solid;
  }
  return 1;
}
