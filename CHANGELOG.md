# Changelog

Earlier versions are on the [Releases](../../releases) page.

## 0.5.0

The widget is a strip of today's sky now. It runs from midnight to midnight where you are, with each prayer at its time and a small triangle at now. Setup and settings are plain windows with the same strip across the top, and it changes while you choose a city or a method.

**An Isha after midnight was never announced, and this version fixes it.** In summer Isha can fall after midnight. It happens with "Middle of the night" in cities like Calgary, London and Oslo, and with every rule in places like Reykjavik, where Maghrib can be after midnight too. The widget moved on to the new day at midnight and forgot the prayer, so there was no adhan and no notification. Now it stays the next prayer until it has come in.

Also fixed:

- After a computer woke up, the widget could count down to a prayer that had already passed, for up to a minute. It's right within a second now.
- A city on another clock could start its new day up to a minute late.
- On Linux, hiding the widget and showing it again could move it off its edge and turn it into the small window. It comes back where it was.
- On Linux, a widget dropped past the edge of the screen floated. It stays on that edge.
