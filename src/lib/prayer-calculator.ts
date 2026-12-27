import {
  Coordinates,
  CalculationMethod,
  PrayerTimes,
  Madhab,
  HighLatitudeRule,
} from 'adhan';
import type {
  PrayerName,
  PrayerTime,
  PrayerTimeEntry,
  PrayerState,
  DaySchedule,
  CalculationMethodName,
  MadhabName,
  HighLatitudeRuleName,
} from '../types';
import { ARRIVAL_MS, HIGH_LATITUDE, PRAYER_NAMES } from './constants';

// Maps our string identifiers to adhan-js constructor calls.
const METHOD_MAP: Record<CalculationMethodName, () => ReturnType<typeof CalculationMethod.MuslimWorldLeague>> = {
  MuslimWorldLeague: () => CalculationMethod.MuslimWorldLeague(),
  Egyptian: () => CalculationMethod.Egyptian(),
  Karachi: () => CalculationMethod.Karachi(),
  UmmAlQura: () => CalculationMethod.UmmAlQura(),
  Dubai: () => CalculationMethod.Dubai(),
  MoonsightingCommittee: () => CalculationMethod.MoonsightingCommittee(),
  ISNA: () => CalculationMethod.NorthAmerica(),
  Kuwait: () => CalculationMethod.Kuwait(),
  Qatar: () => CalculationMethod.Qatar(),
  Singapore: () => CalculationMethod.Singapore(),
  Tehran: () => CalculationMethod.Tehran(),
  Turkey: () => CalculationMethod.Turkey(),
};

const MADHAB_MAP: Record<MadhabName, (typeof Madhab)[keyof typeof Madhab]> = {
  Shafi: Madhab.Shafi,
  Hanafi: Madhab.Hanafi,
};

type ChosenRule = Exclude<HighLatitudeRuleName, 'Automatic'>;

const HIGH_LAT_MAP: Record<ChosenRule, (typeof HighLatitudeRule)[keyof typeof HighLatitudeRule]> = {
  MiddleOfTheNight: HighLatitudeRule.MiddleOfTheNight,
  SeventhOfTheNight: HighLatitudeRule.SeventhOfTheNight,
  TwilightAngle: HighLatitudeRule.TwilightAngle,
};

// adhan's own recommended() looks at the northern hemisphere only.
function resolveHighLatitudeRule(rule: HighLatitudeRuleName, latitude: number): ChosenRule {
  if (rule !== 'Automatic') return rule;
  return Math.abs(latitude) > HIGH_LATITUDE ? 'SeventhOfTheNight' : 'MiddleOfTheNight';
}

function isRamadan(date: Date): boolean {
  return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(date) === '9';
}

function buildParams(latitude: number, date: Date, method: CalculationMethodName, madhab: MadhabName, highLatRule: HighLatitudeRuleName) {
  const params = METHOD_MAP[method]();
  params.madhab = MADHAB_MAP[madhab];
  params.highLatitudeRule = HIGH_LAT_MAP[resolveHighLatitudeRule(highLatRule, latitude)];
  // Umm al-Qura puts Isha 120 minutes after Maghrib in Ramadan and 90 the rest of the year. adhan
  // applies the 90 and leaves the rest to its caller.
  if (method === 'UmmAlQura' && isRamadan(date)) params.adjustments.isha = 30;
  return params;
}

// Riyadh can already be on tomorrow while Calgary is still on today, so a picked city brings its own
// calendar day. adhan reads the day off a local date, so that is what this returns.
export function calendarDay(now: Date, timeZone?: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(part('year'), part('month') - 1, part('day'));
}

export function calculateDaySchedule(
  latitude: number,
  longitude: number,
  date: Date,
  method: CalculationMethodName,
  madhab: MadhabName,
  highLatRule: HighLatitudeRuleName = 'Automatic',
): DaySchedule {
  const coordinates = new Coordinates(latitude, longitude);
  const params = buildParams(latitude, date, method, madhab, highLatRule);
  const pt = new PrayerTimes(coordinates, date, params);
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  const yesterday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  const last = new PrayerTimes(coordinates, yesterday, buildParams(latitude, yesterday, method, madhab, highLatRule));

  return {
    prayers: [
      makePrayerTime('fajr', pt.fajr),
      makePrayerTime('sunrise', pt.sunrise),
      makePrayerTime('dhuhr', pt.dhuhr),
      makePrayerTime('asr', pt.asr),
      makePrayerTime('maghrib', pt.maghrib),
      makePrayerTime('isha', pt.isha),
    ],
    nextFajr: new PrayerTimes(coordinates, tomorrow, params).fajr,
    lastEvening: [makePrayerTime('maghrib', last.maghrib), makePrayerTime('isha', last.isha)],
  };
}

// What last evening still has to come. A prayer counts until its minute is over.
function leftOfEvening({ lastEvening }: DaySchedule, now: Date): PrayerTime[] {
  return lastEvening.filter((p) => now.getTime() < p.time.getTime() + ARRIVAL_MS);
}

// The six times to go by at a moment. A Maghrib or an Isha of last evening that falls after midnight
// stands in for tonight's, so that midnight never takes a prayer away.
export function prayersAt(schedule: DaySchedule, now: Date): PrayerTime[] {
  const left = leftOfEvening(schedule, now);
  if (left.length === 0) return schedule.prayers;
  return [...left, ...schedule.prayers.filter((p) => !left.some(({ name }) => name === p.name))];
}

// Today is sorted because near the polar circle twilight times can fall on the far side of the day, and
// tomorrow's Fajr can then precede tonight's Isha, so a stale one is never offered as upcoming. Last
// evening comes before all of it. Where the twilight never ends, the middle of the night can put its
// Isha a minute or two after Fajr, and Isha is still the one to wait for.
export function resolvePrayerState(schedule: DaySchedule, now: Date): PrayerState {
  const { nextFajr } = schedule;
  const t = now.getTime();
  const left = leftOfEvening(schedule, now);
  const today = prayersAt(schedule, now)
    .filter((p) => !left.includes(p) && !isInvalidTime(p.time))
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  const timeline = [...left, ...today];

  const passed = timeline.filter((p) => p.time.getTime() <= t);
  const currentPrayer = passed.length > 0 ? passed[passed.length - 1].name : null;

  const upcoming = timeline.find((p) => p.time.getTime() > t);
  if (upcoming) return { currentPrayer, nextPrayer: upcoming.name, nextPrayerTime: upcoming.time };
  if (nextFajr.getTime() > t) return { currentPrayer, nextPrayer: 'fajr', nextPrayerTime: nextFajr };
  return { currentPrayer, nextPrayer: null, nextPrayerTime: null };
}

function makePrayerTime(name: PrayerName, time: Date): PrayerTime {
  const meta = PRAYER_NAMES[name];
  return {
    name,
    displayName: meta.english,
    arabicName: meta.arabic,
    time,
    hasAdhan: meta.hasAdhan,
  };
}

interface SchedulerPreferences {
  adhanEnabled: boolean;
  mutedPrayers: PrayerName[];
  notificationsEnabled: boolean;
}

// Sunrise is a landmark, not a prayer, so it never reaches the scheduler. Tomorrow's Fajr
// is included so it still fires if the app misses the midnight rollover, and last evening is because
// it can reach past midnight. The scheduler passes over what is long gone and never fires twice.
export function toSchedulerEntries({ prayers, nextFajr, lastEvening }: DaySchedule, prefs: SchedulerPreferences): PrayerTimeEntry[] {
  const fajr = prayers.find((p) => p.name === 'fajr');
  const candidates = [...lastEvening, ...prayers].filter((p) => p.hasAdhan);
  if (fajr) candidates.push({ ...fajr, time: nextFajr });

  return candidates
    .filter((p) => !isInvalidTime(p.time))
    .map((p) => ({
      name: p.name,
      time: p.time.toISOString(),
      hasAdhan: prefs.adhanEnabled && !prefs.mutedPrayers.includes(p.name),
      sendNotification: prefs.notificationsEnabled,
    }));
}

// Returns true if the time is NaN (happens at extreme latitudes when fajr/isha are undefined).
export function isInvalidTime(date: Date): boolean {
  return isNaN(date.getTime());
}
