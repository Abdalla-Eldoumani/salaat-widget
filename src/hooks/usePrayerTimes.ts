import { useState, useEffect, useMemo } from 'react';
import { invoke } from '@tauri-apps/api/core';
import type { CalculationMethodName, DaySchedule, DayView, HighLatitudeRuleName, MadhabName, PrayerName } from '../types';
import { calculateDaySchedule, calendarDay, msUntilRefresh, resolvePrayerState, toSchedulerEntries } from '../lib/prayer-calculator';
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
  const [now, setNow] = useState(() => new Date());
  const today = calendarDay(now, timeZone).getTime();

  // Keyed on the calendar day, not on `now`, so crossing a prayer does not recompute the day.
  const schedule = useMemo(
    () => calculateDaySchedule(latitude, longitude, new Date(today), method, madhab, highLatitudeRule),
    [latitude, longitude, today, method, madhab, highLatitudeRule],
  );
  const day = useMemo(() => wholeDay(new Date(today), timeZone), [today, timeZone]);

  // One timer, re-armed after every tick: it fires at the next prayer or midnight, and at
  // least once a minute so a wake from sleep is corrected within that minute.
  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), msUntilRefresh(schedule, now));
    return () => clearTimeout(timer);
  }, [schedule, now]);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible') setNow(new Date());
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  return useMemo(
    () => ({ ...schedule, ...resolvePrayerState(schedule, now), latitude, longitude, day, now: now.getTime() }),
    [schedule, latitude, longitude, day, now],
  );
}

interface AnnounceOptions {
  adhanEnabled: boolean;
  mutedPrayers: PrayerName[];
  notificationsEnabled: boolean;
}

// Hands the day to the Rust side, which waits for each prayer even while the widget is hidden.
export function useAnnouncements({ prayers, nextFajr }: DaySchedule, { adhanEnabled, mutedPrayers, notificationsEnabled }: AnnounceOptions): void {
  useEffect(() => {
    const times = toSchedulerEntries({ prayers, nextFajr }, { adhanEnabled, mutedPrayers, notificationsEnabled });
    invoke('set_prayer_times', { times }).catch((err) => console.error('set_prayer_times failed', err));
  }, [prayers, nextFajr, adhanEnabled, mutedPrayers, notificationsEnabled]);
}
