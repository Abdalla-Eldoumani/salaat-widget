const RAD = Math.PI / 180;

// How high the Sun stands above the horizon, in degrees. These are the short formulas of the
// Astronomical Almanac, good to about 0.01 degrees. adhan keeps its own version private.
export function sunHeight(time: number, latitude: number, longitude: number): number {
  const days = time / 86_400_000 - 10_957.5; // from noon on January 1, 2000
  const anomaly = (357.528 + 0.9856003 * days) * RAD;
  const onEcliptic = (280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const tilt = (23.439 - 0.0000004 * days) * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(onEcliptic));
  const rightAscension = Math.atan2(Math.cos(tilt) * Math.sin(onEcliptic), Math.cos(onEcliptic));
  const hourAngle = (280.46062 + 360.98564737 * days + longitude) * RAD - rightAscension;
  const lat = latitude * RAD;

  return Math.asin(Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle)) / RAD;
}
