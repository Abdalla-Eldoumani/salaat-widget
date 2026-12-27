# Architecture

How the frontend and backend work together, and where to look when you want to change something.

## Two halves

The app has a React frontend (renders the UI, calculates prayer times) and a Rust backend (plays audio, sends notifications, manages the system tray). They talk over Tauri's IPC bridge.

```
Frontend (React, runs in webview)        Backend (Rust, runs natively)
────────────────────────────────         ────────────────────────────

adhan-js calculates prayer times  ──►    set_prayer_times command
                                         Stores times in SchedulerState
                                         5-second timer loop checks them

                                         When a time hits it shows the widget,
                                         sends the notification (if enabled) and
                                         plays the adhan via rodio (if not muted)

Window frame (JS Window API)      ──►    set_position / set_size
Settings UI                       ──►    tauri-plugin-store (JSON file)
```

Prayer math lives in the frontend because `adhan` is a JavaScript library. The backend handles everything that needs to work when the webview is out of focus: audio playback, scheduled checks, and system notifications.

## Frontend structure

```
src/
├── App.tsx                  Picks the screen: onboarding, settings, or the widget
├── main.tsx                 Mounts App inside the error boundary
├── hooks/
│   ├── usePrayerTimes.ts    Calculates the day, tracks the clock, pushes times to the backend
│   ├── useGlide.ts          Eases the preview from one city's sky to the next
│   ├── useWindowDock.ts     Snap-to-edge logic, layout switching, window placement
│   ├── useSettings.ts       LazyStore wrapper, loads/saves settings
│   └── useGeolocation.ts    IP-based location via ipapi.co
├── components/
│   ├── Frame.tsx            Ground, corners and edge shared by every screen
│   ├── ErrorBoundary.tsx    Message and reload button after a render error
│   ├── DesktopOnly.tsx      Notice shown when the page is opened outside Tauri
│   ├── sky/                 The sky, its marks, and the strip with a day of prayers on it
│   ├── widget/              Bar, Sidebar, Compact layouts and their parts
│   ├── onboarding/          Three-step first-launch flow
│   ├── settings/            Settings panel, one file per section
│   └── ui/                  Buttons, switch, select, radio and checkbox, city picker, icons
├── lib/
│   ├── prayer-calculator.ts Maps settings to adhan-js; picks the current and next prayer
│   ├── prayer-display.ts    Status, clock text and remaining-time formatting
│   ├── clock.ts             Looks at the clock every second and says when the minute changes
│   ├── sun.ts               The Sun's height at a moment
│   ├── sky.ts               The colour of the sky for a height of the Sun; paints it on a canvas
│   ├── strip.ts             Where a day's times and their labels stand on the strip
│   ├── dock-engine.ts       Pure math: edge detection, snap positions, frames
│   ├── drag.ts              Starts a window drag from anything that is not a control
│   ├── monitor.ts           Monitor and window geometry through the Tauri API
│   ├── location.ts          Parses ipapi.co responses; decides when to save a location
│   ├── constants.ts         Defaults, method metadata, prayer names, sizes
│   └── cities.ts            131 cities with coordinates and time zones
└── types/
    └── index.ts             Shared TypeScript types
```

### Layout system

The widget has three visual layouts, picked by dock position:

| Dock edge | Layout | Size | Component |
|-----------|--------|------|-----------|
| top, bottom | horizontal | 640x60 | `widget/Bar.tsx` |
| left, right | vertical | 200x420 | `widget/Sidebar.tsx` |
| floating | compact | 240x280 | `widget/Compact.tsx` |

`useWindowDock` listens for the window's native `onMoved` events. When the window stops moving for 200ms, it runs edge detection: if the window is within 40 logical pixels of any edge, or past it, it snaps and switches layout, otherwise it falls back to the floating compact size. While settings or onboarding is open the hook enlarges the window for that screen and stops watching moves, and when the overlay closes it puts the widget back at its dock frame instead of running snap detection from the inflated size. A window left on a monitor that no longer exists is moved to the primary monitor at startup. Window resizing is deferred to a `useEffect` so React re-renders the correct layout component before the window changes size (prevents a flash of the wrong layout during transitions).

On Linux a hidden window forgets its place, and the window manager puts it somewhere else when it's shown again. That move would look like a drag to `useWindowDock`. So the backend shows the widget only through `show_in_place()` in `window.rs`, which gives the window its last place first.

### The sky

Every shape shows a strip of sky. Its length is time. Its depth is how far up you look, from the horizon at the bottom edge to straight overhead at the top. In the tall panel the day runs down and the horizon is the right edge. The bar and the panel hold the whole day from midnight to midnight, and the small window holds the part from the last prayer to the next.

`sunHeight()` in `sun.ts` gives the Sun's height for a moment and a place. `skyColour()` in `sky.ts` turns that height and a height in the sky into a colour, and `paintSky()` fills a canvas with it. It adds a grain of one step to every pixel, because the dark parts show stripes without it.

The colours are a table of 16 heights of the Sun by 6 heights in the sky, blended in OKLab. They come from three places:

- A simulation of sunlight scattering in clear air, a thin haze and ozone, with the constants of [Eric Bruneton's atmosphere model](https://ebruneton.github.io/precomputed_atmospheric_scattering/).
- Photographs of real twilight to check it against, among them [a keogram](https://doi.org/10.5281/zenodo.5828349) by Cees Bassa that shows the sky over a Dutch village on every day of 2021.
- Changes by hand. The horizon is more amber than the simulation made it and the day is a fresher blue. A real noon sky is tens of millions of times brighter than a dark night, so the table keeps the order of the brightness and not the amounts.

`sky.test.ts` holds the table to two rules. No part of the sky gets darker while the Sun climbs, and white words where the strip has them keep a contrast of at least 4.5 to 1. Prayers that have passed are drawn in `quietWhite()`, the faintest white that still reads there.

`strip.ts` puts each prayer's tick at its exact time. The words under the ticks have to fit beside each other, so `placeLabels()` moves them as little as it can. In the bar a tick can stand up to 10 pixels outside its own words, and that happens in Helsinki and Oslo from the end of May to the middle of July. After midnight, while last night's Isha is still to come, it can share the first pixels of the bar with Fajr, and Fajr's words then stand up to 34 pixels beside their tick.

Tonight's Isha can fall after midnight in summer. The strip ends at midnight, so its tick stands at the end. When the new day begins, last night's Isha moves to its real place near the start of the strip and stays there until its minute is over. Then the label goes back to the end for tonight's. Maghrib does the same where the Sun sets after midnight.

The ticks follow the calculated times and not the light. Where the high latitude rule moves Isha earlier than the method's angle, the tick stands in a sky that still has light in it.

For a minute after a prayer comes in, its words stand on white. Nothing else in the widget moves except the triangle at now. Setup and settings show the same strip across the top, and `useGlide` turns it into the new city's sky in half a second, or at once when the system asks for less motion.

### Prayer time flow

1. `usePrayerTimes` calls `calculateDaySchedule()` from `prayer-calculator.ts` for the current calendar day. For a city picked by hand that is the day on the city's clock, which can be a day away from this computer's
2. This creates an `adhan.PrayerTimes` object with coordinates, date, and calculation parameters, one more for tomorrow's Fajr, and one for last evening's Maghrib and Isha
3. The schedule holds the six times (five prayers and sunrise). `prayersAt()` puts last evening's Maghrib and Isha in the place of tonight's while they're still to come after midnight. `resolvePrayerState()` picks the current and next prayer from the clock, falls back to tomorrow's Fajr once Isha has passed, and skips times that are undefined near the polar circle
4. `toSchedulerEntries()` builds a `PrayerTimeEntry` for each prayer that has a valid time, plus tomorrow's Fajr and last evening's Maghrib and Isha, applying user preferences:
   - `hasAdhan` is `false` if adhan is globally disabled or this prayer is in the muted list
   - `sendNotification` follows the notification preference
   - sunrise is left out, so it never notifies or plays
5. `useAnnouncements` pushes these entries to the Rust backend via `invoke('set_prayer_times', { times })`
6. `watchClock()` looks at the clock every second, and at once when the window becomes visible. When the minute or the computer's time zone has changed, `usePrayerTimes` takes the new time and the widget is drawn again. That one time gives the next prayer, the countdown, the mark, and whether a prayer has just come in. Nothing else in the frontend reads the clock, so they always agree, and a laptop that wakes up is right within a second

### Settings flow

Settings load from `tauri-plugin-store` on mount (single `entries()` call). Each change writes to the store with a 100ms debounce and updates React state. The store file lives in the OS app data directory.

Settings that affect backend behavior (adhan, notifications, muting) are applied at the frontend level before sending data to the backend. The backend doesn't read the store directly - it uses whatever the frontend pushes.

## Backend structure

```
src-tauri/src/
├── lib.rs          Plugin registration, setup (tray + shortcut + scheduler), window events
├── main.rs         Entry point, calls lib::run()
├── state.rs        AppState: audio handle, mute flag, scheduler state, tray state
├── tray.rs         System tray icon (3 states), context menu, click handler
├── window.rs       Shows the widget where it was when it was hidden
├── audio.rs        AudioHandle: dedicated thread with rodio, mpsc channel
├── scheduler.rs    5-second timer loop, notification + adhan triggering
└── commands/
    ├── mod.rs      Re-exports
    ├── audio.rs    set_mute, get_mute, set_adhan_sound
    └── prayer.rs   set_prayer_times
```

### Audio architecture

rodio's `OutputStream` is `!Send`, so it can't live in Tauri's managed state. Instead, `AudioHandle` spawns a dedicated OS thread that owns the output stream and sink. The main app talks to it through an `mpsc::Sender<AudioCommand>` channel, which is `Send`. The output device is opened on the first play and again after a failure, so a machine that had no audio device at login still plays once one appears. A failed open is skipped and the tray returns to its default icon.

The sound is a file the user picks. The page reads it through an ordinary file input and sends the bytes to `set_adhan_sound`, so the app needs no permission to read the user's folders. The command decodes the start of the file before it replaces the earlier one, and keeps it as `adhan-sound` in the app data directory.

### Tray icon states

The tray icon has three variants, embedded at compile time:

| State | Icon | When |
|-------|------|------|
| Default | The Sun just under the horizon | Normal operation |
| Playing | The same with the ground lit white | Adhan is playing; reverts when playback ends |
| Muted | The same without colour, struck through | User muted via button or tray menu |

### Scheduler

A tokio background task ticks every 5 seconds. On each tick, it:

1. Locks the scheduler state and reads the prayer times
2. Looks for a prayer whose time fell within the last 0-59 seconds
3. If one is due and has not already fired for that instant, marks it fired and:
   - Shows the widget again if it's hidden, without taking the focus
   - Sends a native OS notification (if `sendNotification` is `true` for that prayer)
   - Plays the chosen adhan (if `hasAdhan` is `true` and the global mute is off). With no file chosen, the notification carries the system's sound instead

The frontend re-pushes times whenever they change (settings update, date change, wake from sleep). Fired prayers are remembered by name and instant for a day, so a re-push inside the trigger window cannot play the adhan twice, and neither can an Isha that both sides of midnight have in their list.

## Adding a new calculation method

1. Add the key to `CalculationMethodName` in `src/types/index.ts`
2. Add metadata (display name, angles, region) to `CALCULATION_METHODS` in `src/lib/constants.ts`
3. Add the constructor mapping to `METHOD_MAP` in `src/lib/prayer-calculator.ts`
4. Add expected times from an independent source to `src/lib/prayer-calculator.test.ts`
5. Optionally add country-code mappings to `COUNTRY_TO_METHOD` in `src/lib/constants.ts`

## Adding a city

Add an entry to the `CITIES` array in `src/lib/cities.ts`:

```typescript
{ name: 'Auckland', country: 'New Zealand', countryCode: 'NZ', lat: -36.8485, lon: 174.7633, timeZone: 'Pacific/Auckland' },
```

## The patch to adhan

`patches/adhan@4.4.6.patch` changes how the library derives Asr, and pnpm applies it on install. `pnpm asr` compares the patched copy with the version on npm and redraws `docs/asr-error.svg`. When a release of adhan includes [pull request 243](https://github.com/batoulapps/adhan-js/pull/243), update the library and delete the patch, `scripts/asr-error.mjs`, and the chart. The Asr tests in `prayer-calculator.test.ts` stay, since they check the times and not the patch.

## Platform notes

- **Windows**: Requires WebView2 runtime (Tauri's NSIS installer handles this automatically). Uses `.ico` format for icons.
- **macOS**: First notification triggers the OS permission dialog. Uses `.icns` for icons. Autostart via LaunchAgent.
- **Linux**: Needs webkit2gtk 4.1, libappindicator3, and libasound2 at build time. PulseAudio and PipeWire work fine (they sit on top of ALSA).
