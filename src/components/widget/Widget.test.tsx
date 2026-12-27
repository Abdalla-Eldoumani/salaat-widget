import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WidgetLayout } from '../../types';
import { usePrayerTimes } from '../../hooks/usePrayerTimes';
import { calculateDaySchedule } from '../../lib/prayer-calculator';
import Widget from './Widget';

// The painting needs a browser, and it has no words on it.
vi.mock('../sky/Sky', () => ({ default: () => null }));

const CALGARY = { latitude: 51.0447, longitude: -114.0719, timeZone: 'America/Edmonton', method: 'ISNA', madhab: 'Shafi' } as const;
type Options = Parameters<typeof usePrayerTimes>[0];

const { prayers } = calculateDaySchedule(CALGARY.latitude, CALGARY.longitude, new Date(2026, 5, 21), CALGARY.method, CALGARY.madhab);
const timeOf = (name: string) => prayers.find((p) => p.displayName === name)!.time.getTime();
const at = (local: string) => Date.parse(`${local}-06:00`);

const MINUTE = 60_000;
const morning = at('2026-06-21T05:40:30');
const afternoon = at('2026-06-21T14:30:30');

// The real hook and the real shapes, as they are at the moment they are drawn.
function Shown({ layout, options }: { layout: WidgetLayout; options: Options }) {
  return <Widget layout={layout} view={usePrayerTimes(options)} showCountdown timeFormat="12h" onSettingsOpen={() => {}} />;
}

type Tick = [place: number, time: number];

// Reads back what a shape says the time is, in three ways that have nothing to do with each other:
// the next prayer by name, the time left, and where the mark stands. The last one is read off against
// two ticks, each given by its place in the order they are drawn in and by its time.
function read(layout: WidgetLayout, [[i, first], [j, second]]: [Tick, Tick], options: Options = CALGARY) {
  const html = renderToStaticMarkup(<Shown layout={layout} options={options} />);
  const along = layout === 'vertical' ? /translate(?:Y\(|\(-1\.5px, )(-?[\d.]+)px\)/ : /translateX\((-?[\d.]+)px\)/;
  const places = (element: RegExp, half: number) => [...html.matchAll(element)].map(([tag]) => Number(tag.match(along)![1]) + half);
  const [mark] = places(/<svg[^>]*viewBox="0 0 10 7"[^>]*>/g, layout === 'vertical' ? 3.5 : 5);
  const ticks = places(/<span aria-hidden="true" class="[^"]*bg-white[^"]*" style="[^"]*">/g, 0.5);
  return {
    next: html.match(/aria-label="(\w+) in ([^"]+)"/)?.slice(1),
    current: html.match(/aria-current="time".*?<span[^>]*>(\w+)<\/span>/)?.[1],
    mark: first + ((mark - ticks[i]) / (ticks[j] - ticks[i])) * (second - first),
    html,
  };
}

// The bar and the panel draw the six times in order, the small window only the two around now.
function between(layout: WidgetLayout, from: string, to: string): [Tick, Tick] {
  const place = (name: string) => prayers.findIndex((p) => p.displayName === name);
  return layout === 'compact' ? [[0, timeOf(from)], [1, timeOf(to)]] : [[place(from), timeOf(from)], [place(to), timeOf(to)]];
}

const LAYOUTS: WidgetLayout[] = ['horizontal', 'vertical', 'compact'];

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe.each(LAYOUTS)('the %s shape', (layout) => {
  const setClock = (time: number) => vi.useFakeTimers({ now: time });

  it('says one time with its word, its countdown and its mark', () => {
    setClock(afternoon);
    const { next, current, mark } = read(layout, between(layout, 'Dhuhr', 'Asr'));
    expect(next).toEqual(['Asr', '3h 29m']);
    expect(current).toBe('Dhuhr');
    expect(Math.abs(mark - afternoon)).toBeLessThan(MINUTE);
  });

  // A computer can fall asleep in the middle of drawing the widget and wake up nine hours later, so
  // this clock jumps after it has been read once. Whoever reads it again gives itself away.
  it.each([
    ['morning', morning, afternoon, ['Dhuhr', '7h 58m'], undefined, ['Sunrise', 'Dhuhr']],
    ['afternoon', afternoon, morning, ['Asr', '3h 29m'], 'Dhuhr', ['Dhuhr', 'Asr']],
  ] as const)('goes by the first look at the clock when it jumps from the %s by nine hours', (_, first, then, next, current, [from, to]) => {
    const RealDate = Date;
    let looks = 0;
    const look = () => (looks++ === 0 ? first : then);
    vi.stubGlobal('Date', class extends RealDate {
      constructor(...given: unknown[]) {
        super(...((given.length > 0 ? given : [look()]) as [number]));
      }
      static now = look;
    });
    const seen = read(layout, between(layout, from, to));
    expect(seen.next).toEqual(next);
    expect(seen.current).toBe(current);
    expect(Math.abs(seen.mark - first)).toBeLessThan(MINUTE);
    expect(looks).toBe(1);
  });

  it('moves the whole day together when the computer changes its time zone', () => {
    const here = { ...CALGARY, timeZone: undefined };
    setClock(afternoon);
    vi.stubEnv('TZ', 'America/Edmonton');
    const before = read(layout, between(layout, 'Dhuhr', 'Asr'), here);
    vi.stubEnv('TZ', 'America/Toronto');
    const after = read(layout, between(layout, 'Dhuhr', 'Asr'), here);
    expect(after.next).toEqual(before.next);
    expect(Math.abs(after.mark - afternoon)).toBeLessThan(MINUTE);
    expect(before.html).toContain('>6:00</time>');
    expect(after.html).toContain('>8:00</time>');
  });

  it('lights a prayer in its own minute and in no other', () => {
    const says = (time: number) => {
      setClock(time);
      const { html } = read(layout, between(layout, 'Dhuhr', 'Asr'));
      return [html.includes('It&#x27;s time for'), html.includes('is-lit')];
    };
    const asr = timeOf('Asr');
    expect(says(asr - MINUTE)).toEqual([false, false]);
    expect(says(asr + 1500)).toEqual([true, true]);
    expect(says(asr + 59_000)).toEqual([true, true]);
    expect(says(asr + 61_000)).toEqual([false, false]);
    expect(says(timeOf('Sunrise') + 1500)).toEqual([false, false]);
  });

  // With this rule Isha is at 00:58 on the longest nights in Calgary. A computer that wakes up between
  // midnight and that Isha begins right here too.
  it('waits for last night\'s Isha after midnight, shows it at its place and lights it', () => {
    const late = { ...CALGARY, highLatitudeRule: 'MiddleOfTheNight' } as const;
    const ticks: [Tick, Tick] =
      layout === 'compact'
        ? [[0, at('2026-06-21T21:55')], [1, at('2026-06-22T00:58')]]
        : [[0, at('2026-06-22T00:58')], [1, at('2026-06-22T02:18')]];

    setClock(at('2026-06-22T00:30:30'));
    const waiting = read(layout, ticks, late);
    expect(waiting.next).toEqual(['Isha', '27m']);
    expect(Math.abs(waiting.mark - at('2026-06-22T00:30:30'))).toBeLessThan(1.5 * MINUTE);
    expect(waiting.html.match(/>Isha<\/span>/g)).toHaveLength(layout === 'compact' ? 2 : 1);

    setClock(at('2026-06-22T00:58:20'));
    const { html } = read(layout, ticks, late);
    expect(html).toContain('It&#x27;s time for');
    expect(html).toMatch(/is-lit"[^>]*>(<span[^>]*>)?Isha</);

    setClock(at('2026-06-22T00:59:20'));
    expect(read(layout, ticks, late).next).toEqual(['Fajr', '1h 18m']);
  });
});
