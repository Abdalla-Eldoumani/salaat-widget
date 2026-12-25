// How many seconds the published adhan library puts Asr from the patched copy this app uses, on
// every day of a year. Prints the worst of it and draws docs/asr-error.svg.
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import PatchedSolarTime from '../node_modules/adhan/lib/esm/SolarTime.js';

const YEAR = 2026;
const DAYS = 365;
// Each name sits by its line in a month where the four lines are well apart.
const CITIES = [
  { name: 'Calgary', lat: 51.0447, lon: -114.0719, color: '#8F6400', label: { month: 9, dy: 26 } },
  { name: 'London', lat: 51.5074, lon: -0.1278, color: '#2457AE', label: { month: 11, dy: 18 } },
  { name: 'Honolulu', lat: 21.3069, lon: -157.8583, color: '#C04A3C', label: { month: 10, dy: -9 } },
  { name: 'Sydney', lat: -33.8688, lon: 151.2093, color: '#168A74', label: { month: 11, dy: -9 } },
];

async function publishedSolarTime(version) {
  const dir = mkdtempSync(join(tmpdir(), 'adhan-'));
  try {
    execSync(`npm pack adhan@${version} --silent`, { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
    execSync(`tar -xzf adhan-${version}.tgz`, { cwd: dir });
    return (await import(pathToFileURL(join(dir, 'package/lib/esm/SolarTime.js')))).default;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// The method the patch changes. It gives hours, for a shadow as long as the object (Shafi).
const asrSeconds = (SolarTime, { lat, lon }, day) =>
  new SolarTime(day, { latitude: lat, longitude: lon }).afternoon(1) * 3600;

const [W, H] = [760, 340];
const PLOT = { left: 90, right: W - 20, top: 66, bottom: H - 34 };
const x = (day) => PLOT.left + ((PLOT.right - PLOT.left) * day) / (DAYS - 1);
const y = (seconds) => (PLOT.top + PLOT.bottom) / 2 - (seconds * (PLOT.bottom - PLOT.top)) / 230;
const dayOf = (month, date = 1) => Math.round((Date.UTC(YEAR, month - 1, date) - Date.UTC(YEAR, 0, 1)) / 86_400_000);
const text = (tx, ty, body, attrs = '') => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" ${attrs}>${body}</text>`;

function draw(version, rows) {
  const grid = [100, 50, 0, -50, -100].map((s) => {
    const side = { 100: ' s late', '-100': ' s early' }[s] ?? '';
    return `<path d="M${PLOT.left} ${y(s).toFixed(1)}H${PLOT.right}" stroke="${s === 0 ? '#A79C80' : '#DDD3BA'}"/>`
      + text(PLOT.left - 8, y(s) + 4, `${Math.abs(s)}${side}`, 'text-anchor="end" fill="#44506A"');
  });
  const months = ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].map((name, i) =>
    text(x(dayOf(i * 2 + 1)), H - 12, name, 'fill="#44506A"'));
  const lines = rows.map(({ color, seconds }) =>
    `<path d="M${seconds.map((s, day) => `${x(day).toFixed(1)} ${y(s).toFixed(1)}`).join('L')}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`);
  const names = rows.map(({ name, seconds, label }) => {
    const day = dayOf(label.month);
    return text(x(day), y(seconds[day]) + label.dy, name, 'text-anchor="middle" font-weight="600"');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t" font-family="system-ui, 'Segoe UI', sans-serif" font-size="13" fill="#1B2540">
<title id="t">Seconds between Asr in the published library and in the patched copy, for four cities over ${YEAR}</title>
<rect width="${W}" height="${H}" rx="6" fill="#F5EFDF"/>
${text(20, 28, `How many seconds off Asr is in adhan ${version}`, 'font-size="16" font-weight="600"')}
${text(20, 47, `Every day of ${YEAR}, against the patched copy`, 'fill="#44506A"')}
${[...grid, ...months, ...lines, ...names].join('\n')}
${text(x(dayOf(6)), y(32), 'the Sun is north of Honolulu', 'font-size="12" fill="#44506A"')}
</svg>
`;
}

const { version } = JSON.parse(readFileSync(new URL('../node_modules/adhan/package.json', import.meta.url)));
const PublishedSolarTime = await publishedSolarTime(version);
const rows = CITIES.map((city) => ({
  ...city,
  seconds: Array.from({ length: DAYS }, (_, i) => {
    const day = new Date(YEAR, 0, 1 + i);
    return asrSeconds(PublishedSolarTime, city, day) - asrSeconds(PatchedSolarTime, city, day);
  }),
}));

console.log(`Asr in adhan ${version} from npm against the patched copy, every day of ${YEAR}\n`);
for (const { name, seconds } of rows) {
  const [late, early] = [Math.max(...seconds), -Math.min(...seconds)].map(Math.round);
  const days = seconds.filter((s) => Math.abs(s) >= 60).length;
  console.log(`${name.padEnd(9)} up to ${late} s late and ${early} s early, a minute or more on ${days} days`);
}
writeFileSync(new URL('../docs/asr-error.svg', import.meta.url), draw(version, rows));
console.log('\nDrew docs/asr-error.svg');
