import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WidgetLayout } from '../../types';
import { usePrayerTimes } from '../../hooks/usePrayerTimes';
import { calculateDaySchedule } from '../../lib/prayer-calculator';
import Widget from './Widget';

// The painting needs a browser, and it has no words on it.
vi.mock('../sky/Sky', () => ({ default: () => null }));

const PLACE = { latitude: 51.0447, longitude: -114.0719, method: 'ISNA', madhab: 'Shafi' } as const;
const { prayers } = calculateDaySchedule(PLACE.latitude, PLACE.longitude, new Date(2026, 5, 21), PLACE.method, PLACE.madhab);
const timeOf = (name: string) => prayers.find((p) => p.displayName === name)!.time.getTime();

const MINUTE = 60_000;
const morning = Date.parse('2026-06-21T05:40:30-06:00');
const afternoon = Date.parse('2026-06-21T14:30:30-06:00');

// The real hook and the real shapes, as they are at the moment they are drawn.
function Shown({ layout }: { layout: WidgetLayout }) {
  return <Widget layout={layout} view={usePrayerTimes(PLACE)} showCountdown timeFormat="12h" onSettingsOpen={() => {}} />;
}

// Reads back what a shape says the time is, in three ways that have nothing to do with each other:
// the next prayer by name, the time left, and where the mark stands between two prayers' ticks.
function read(layout: WidgetLayout, from: string, to: string) {
  const html = renderToStaticMarkup(<Shown layout={layout} />);
  const along = layout === 'vertical' ? /translate(?:Y\(|\(-1\.5px, )(-?[\d.]+)px\)/ : /translateX\((-?[\d.]+)px\)/;
  const places = (element: RegExp, half: number) => [...html.matchAll(element)].map(([tag]) => Number(tag.match(along)![1]) + half);
  const [mark] = places(/<svg[^>]*viewBox="0 0 10 7"[^>]*>/g, layout === 'vertical' ? 3.5 : 5);
  const ticks = places(/<span aria-hidden="true" class="[^"]*bg-white[^"]*" style="[^"]*">/g, 0.5);
  // The small window has only the two prayers around now, the others have all six in order.
  const [first, second] = layout === 'compact' ? ticks : [from, to].map((name) => ticks[prayers.findIndex((p) => p.displayName === name)]);
  return {
    next: html.match(/aria-label="(\w+) in ([^"]+)"/)?.slice(1),
    current: html.match(/aria-current="time".*?<span[^>]*>(\w+)<\/span>/)?.[1],
    mark: timeOf(from) + ((mark - first) / (second - first)) * (timeOf(to) - timeOf(from)),
    html,
  };
}

const LAYOUTS: WidgetLayout[] = ['horizontal', 'vertical', 'compact'];

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe.each(LAYOUTS)('the %s shape', (layout) => {
  const at = (time: number) => vi.useFakeTimers({ now: time });

  it('says one time with its word, its countdown and its mark', () => {
    at(afternoon);
    const { next, current, mark } = read(layout, 'Dhuhr', 'Asr');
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
    const seen = read(layout, from, to);
    expect(seen.next).toEqual(next);
    expect(seen.current).toBe(current);
    expect(Math.abs(seen.mark - first)).toBeLessThan(MINUTE);
    expect(looks).toBe(1);
  });

  it('moves the whole day together when the computer changes its time zone', () => {
    at(afternoon);
    vi.stubEnv('TZ', 'America/Edmonton');
    const before = read(layout, 'Dhuhr', 'Asr');
    vi.stubEnv('TZ', 'America/Toronto');
    const after = read(layout, 'Dhuhr', 'Asr');
    expect(after.next).toEqual(before.next);
    expect(Math.abs(after.mark - afternoon)).toBeLessThan(MINUTE);
    expect(before.html).toContain('>6:00</time>');
    expect(after.html).toContain('>8:00</time>');
  });

  it('lights a prayer in its own minute and in no other', () => {
    const says = (time: number) => {
      at(time);
      const { html } = read(layout, 'Dhuhr', 'Asr');
      return [html.includes('It&#x27;s time for'), html.includes('is-lit')];
    };
    const asr = timeOf('Asr');
    expect(says(asr - MINUTE)).toEqual([false, false]);
    expect(says(asr + 1500)).toEqual([true, true]);
    expect(says(asr + 59_000)).toEqual([true, true]);
    expect(says(asr + 61_000)).toEqual([false, false]);
    expect(says(timeOf('Sunrise') + 1500)).toEqual([false, false]);
  });
});
