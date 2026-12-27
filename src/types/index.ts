import type { City } from '../lib/cities';
import type { Stretch } from '../lib/strip';

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTime {
  name: PrayerName;
  displayName: string;
  arabicName: string;
  time: Date;
  hasAdhan: boolean; // false for sunrise
}

// Times are Invalid Date when the sun or twilight geometry gives no answer
// for the latitude and date (midnight sun, polar night).
export interface DaySchedule {
  prayers: PrayerTime[];
  // Fajr of the following day, for the countdown after Isha.
  nextFajr: Date;
  // Maghrib and Isha of the day before. In a northern summer Isha can come after midnight, and near
  // the polar circle Maghrib can too.
  lastEvening: PrayerTime[];
}

export interface PrayerState {
  currentPrayer: PrayerName | null;
  nextPrayer: PrayerName | null;
  nextPrayerTime: Date | null;
}

// Everything a drawing of the day needs: its times, where they are, and when now is.
export interface DayView extends PrayerState {
  schedule: DaySchedule;
  // The six times to go by now, which are not always the schedule's own six (prayersAt).
  prayers: PrayerTime[];
  latitude: number;
  longitude: number;
  day: Stretch;
  // The clock was read once for all of this.
  now: number;
  // The prayer whose time has just come in, for as long as its place stays lit.
  arrived: PrayerName | null;
}

export type DockEdge = 'top' | 'bottom' | 'left' | 'right' | 'floating';
export type WidgetLayout = 'horizontal' | 'vertical' | 'compact';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MonitorBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  scaleFactor: number;
}

export type CalculationMethodName =
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'ISNA'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey';

export type MadhabName = 'Shafi' | 'Hanafi';

export type HighLatitudeRuleName =
  | 'Automatic'
  | 'MiddleOfTheNight'
  | 'SeventhOfTheNight'
  | 'TwilightAngle';

export interface SalaatSettings {
  latitude: number;
  longitude: number;
  locationName: string;
  autoDetectLocation: boolean;

  calculationMethod: CalculationMethodName;
  madhab: MadhabName;
  highLatitudeRule: HighLatitudeRuleName;

  notificationsEnabled: boolean;
  adhanEnabled: boolean;
  // The name of the sound file the user chose. The app plays its own copy of it.
  adhanSound: string | null;
  mutedPrayers: PrayerName[];

  dockEdge: DockEdge;
  alwaysOnTop: boolean;
  autostart: boolean;

  timeFormat: '12h' | '24h';
  showCountdown: boolean;

  onboardingComplete: boolean;
  onboardingStep: number;
}

export type UpdateSetting = <K extends keyof SalaatSettings>(key: K, value: SalaatSettings[K]) => Promise<void>;

// What every dock layout draws from.
export interface WidgetViewProps {
  view: DayView;
  showCountdown: boolean;
  timeFormat: '12h' | '24h';
  // A city picked by hand. Times are on its clock, or on this computer's when there is none.
  city?: City;
  onSettingsOpen: () => void;
}

export interface LocationResult {
  latitude: number;
  longitude: number;
  city: string;
  country: string;
  countryCode: string;
}

// Sent from the frontend to the Rust scheduler
export interface PrayerTimeEntry {
  name: PrayerName;
  // ISO 8601 string because Date objects don't serialize across IPC
  time: string;
  hasAdhan: boolean;
  sendNotification: boolean;
}
