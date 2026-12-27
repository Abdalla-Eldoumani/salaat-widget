# Salaat Widget

The five daily prayer times on the edge of your screen, with a countdown to the next one and the adhan when it comes in. It runs on Windows, macOS and Linux, and it [corrects Asr](#the-asr-fix), which the library it uses can put up to 100 seconds off.

![The widget's three shapes on a December evening in Calgary. A bar along the top of the screen, a tall panel down the right side, and a small floating window. Behind the times is the sky, black at night, blue by day and amber where the sun comes up and goes down.](docs/widget.png)

The background is today's sky where you are, from midnight to midnight, with a small triangle at now. The bottom of the bar is the horizon. Fajr stands around where the first light comes up, and Isha around where the last of it goes. In Calgary the blue part is short in December and more than twice as long in June.

You drag it to any edge and it changes shape to fit. The top and bottom make it a bar, the sides make it a tall panel, and anywhere else it becomes a small window that shows the sky from the last prayer to the next. Setup and settings follow your computer's light or dark setting. The sky doesn't.

Built as sadaqah jariyah.

## Download

The installers are on the [Releases](../../releases) page. On Windows take the `x64-setup.exe`, on a Mac with Apple Silicon take the `.dmg`, and on Linux take the `.deb`, the `.rpm` or the `.AppImage`. The AppImage is about 80 MB because it brings its own web engine. The others are under 10.

None of them are signed, so Windows and macOS will warn you the first time. [Getting started](docs/getting-started.md) has the way past that on each system.

Each release also lists the SHA-256 of every installer in `SHA256SUMS.txt`. The sums catch a corrupted or altered download, but they come from the same release page as the installers, so they do not replace a signature.

## The Asr fix

Prayer times come from the [adhan](https://github.com/batoulapps/adhan-js) library, with one fix of mine. The library works out Asr from where the Sun was at midnight UTC, and by the time it's afternoon in Calgary, that was nearly a day ago. It can be 100 seconds off there.

I [patched my copy](patches/adhan@4.4.6.patch) on October 10, 2026, and [the tests](src/lib/prayer-calculator.test.ts) check it against times from two astronomy libraries, PyEphem and astropy. Somebody else reported the problem to the library on October 24, and its maintainers merged their own fix on November 15 in [pull request 243](https://github.com/batoulapps/adhan-js/pull/243). It isn't in a release yet, so my patch stays until it is.

![Line chart of how many seconds off Asr is in adhan 4.4.6 through 2026. Calgary swings from 100 seconds late in late January to 98 early in early November, London from 68 to 65, Honolulu from 45 to 44, and Sydney stays within 11.](docs/asr-error.svg)

`pnpm asr` draws that chart. It downloads the library as it is on npm, compares it with the patched copy on every day of the year, and prints this.

```
Calgary   up to 100 s late and 98 s early, a minute or more on 184 days
London    up to 68 s late and 65 s early, a minute or more on 75 days
Honolulu  up to 45 s late and 44 s early, a minute or more on 0 days
Sydney    up to 11 s late and 11 s early, a minute or more on 0 days
```

## How it works

The part you see is React, and it does the calculating. You can use any of 12 methods, and setup suggests the one for your country. With Umm al-Qura, Isha moves from 90 minutes after Maghrib to 120 in Ramadan, which is that calendar's own rule. The tests compare ten of the twelve with the [AlAdhan](https://aladhan.com) timetable, to the minute.

The part that waits for a prayer is Rust, inside [Tauri](https://tauri.app), so it keeps going while the widget is hidden. Every five seconds it checks whether a prayer has come in, then sends the notification and plays the sound. It remembers what it has already announced, so waking the computer or changing a setting can't play the adhan twice.

The sky is drawn from how high the Sun is at each minute of your day. [Architecture](docs/architecture.md#the-sky) says where its colours come from.

Your approximate location comes from your IP address, through ipapi.co, or you can pick one of 131 cities. A city you pick is shown in its own time, and the widget says so when that isn't your computer's time. Looking up your location is the only request it makes to the internet, and picking a city stops it.

## What it doesn't do yet

It doesn't come with a recording of the adhan, because I don't have one with a licence I can show. You choose your own MP3, WAV, OGG or FLAC file in settings. Until you do, the notification plays your system's sound.

There's no build for Intel Macs.

Ramadan follows the Umm al-Qura calendar, which is worked out ahead of time. If the month is announced a day earlier or later, Isha is 30 minutes off on that one day.

Above 48° latitude it doesn't follow the twilight all summer. By default it keeps Isha within the first seventh of the night and Fajr within the last, which is what the library recommends there. In Calgary that puts Isha up to two hours before ISNA's own angle and Fajr up to two hours after it, from April to early September. You can see it on the strip, where Isha then stands in a sky that still has light in it. Scholars differ on this, so compare it with your mosque's timetable, above all before you fast. [Configuration](docs/configuration.md#high-latitude-rules) has the other rules and what the Islamic Fiqh Council decided.

## Building it

You need [Node.js](https://nodejs.org/) 22 or newer, [pnpm](https://pnpm.io/) 10 and [Rust](https://rustup.rs/), and on Linux the few packages listed in [Getting started](docs/getting-started.md).

```bash
pnpm install
pnpm tauri dev      # opens the widget, reloading as you edit
pnpm tauri build    # writes installers to src-tauri/target/release/bundle/
pnpm test
```

[Configuration](docs/configuration.md) explains every setting, the shortcuts and where things are stored. [Architecture](docs/architecture.md) explains how the two halves talk and where to change what.

## License

MIT. The words are set in [Vazirmatn](https://github.com/rastikerdar/vazirmatn), which is under the SIL Open Font License.
