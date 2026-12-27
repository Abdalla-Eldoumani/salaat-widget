import { useState, useEffect, useMemo } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { CalculationMethodName, DaySchedule, DayView, HighLatitudeRuleName, MadhabName, PrayerName } from '../types';
import { watchClock } from '../lib/clock';
import { calculateDaySchedule, calendarDay, prayersAt, resolvePrayerState, toSchedulerEntries } from '../lib/prayer-calculator';
import { arrivedPrayer } from '../lib/prayer-display';
import { wholeDay } from '../lib/strip';

interface UsePrayerTimesOptions {
  latitude: number;
  longitude: number;
  timeZone?: string;
  method: CalculationMethodName;
  madhab: MadhabName;
  highLatitudeRule?: HighLatitudeRuleName;
}

export function usePrayerTimes({ latitude, longitude, timeZone, method, madhab, highLatitudeRule }: UsePrayerTimesOptions): DayView {
  // The one time that everything on the screen is worked out from. Nothing that draws reads the clock
  // itself, so the next prayer, the countdown and the mark can never disagree.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => watchClock(now, setNow), [now]);

  const today = calendarDay(now, timeZone).getTime();

  // Keyed on the calendar day, not on `now`, so crossing a prayer does not recompute the day.
  const schedule = useMemo(
    () => calculateDaySchedule(latitude, longitude, new Date(today), method, madhab, highLatitudeRule),
    [latitude, longitude, today, method, madhab, highLatitudeRule],
  );
  const day = useMemo(() => wholeDay(new Date(today), timeZone), [today, timeZone]);

  return useMemo(() => {
    const prayers = prayersAt(schedule, now);
    return {
      schedule,
      prayers,
      ...resolvePrayerState(schedule, now),
      arrived: arrivedPrayer(prayers, now),
      latitude,
      longitude,
      day,
      now: now.getTime(),
    };
  }, [schedule, latitude, longitude, day, now]);
}

interface AnnounceOptions {
  adhanEnabled: boolean;
  mutedPrayers: PrayerName[];
  notificationsEnabled: boolean;
}

// Hands the day to the Rust side, which waits for each prayer even while the widget is hidden.
export function useAnnouncements(schedule: DaySchedule, { adhanEnabled, mutedPrayers, notificationsEnabled }: AnnounceOptions): void {
  useEffect(() => {
    const times = toSchedulerEntries(schedule, { adhanEnabled, mutedPrayers, notificationsEnabled });
    invoke('set_prayer_times', { times }).catch((err) => console.error('set_prayer_times failed', err));
  }, [schedule, adhanEnabled, mutedPrayers, notificationsEnabled]);
}
