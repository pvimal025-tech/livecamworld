// Daylight accuracy test for src/lib/sun.ts: well-known sunrise/sunset references (±4 min), time zones with and
// without daylight saving, the southern hemisphere, and polar night / midnight sun. Run: node scripts/test-sun.mjs
import { sunDay } from '../src/lib/sun.ts';

const problems = [];
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const near = (got, want, label) => { if (got === null || Math.abs(mins(got) - mins(want)) > 4) problems.push(`${label}: got ${got}, expected about ${want}`); };

// Reference times (local clock, DST applied) as published by national almanac services for the June solstice.
const refs = [
  ['London', 51.5074, -0.1278, 'Europe/London', 2027, 6, 21, '04:43', '21:21'],
  ['New York', 40.7128, -74.006, 'America/New_York', 2027, 6, 21, '05:25', '20:31'],
  ['Rome', 41.9028, 12.4964, 'Europe/Rome', 2027, 6, 21, '05:35', '20:49'],
];
for (const [name, lat, lon, tz, y, m, d, rise, set] of refs) {
  const s = sunDay(lat, lon, tz, y, m, d, name);
  near(s.sunrise, rise, `${name} sunrise`);
  near(s.sunset, set, `${name} sunset`);
}

// Equinox: roughly 12 h 10 min of daylight anywhere away from the poles (refraction adds a few minutes).
for (const [name, lat, lon, tz] of [['Quito', -0.18, -78.47, 'America/Guayaquil'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney']]) {
  const s = sunDay(lat, lon, tz, 2027, 3, 20, name);
  const [h, mm] = s.daylight.match(/\d+/g).map(Number);
  if (Math.abs(h * 60 + mm - 730) > 15) problems.push(`${name} equinox daylight ${s.daylight}`);
}

// Southern hemisphere: Sydney's December day is longer than its June day, and its December sunset is after 19:30 (DST).
{
  const dec = sunDay(-33.87, 151.21, 'Australia/Sydney', 2027, 12, 21, 'dec');
  const jun = sunDay(-33.87, 151.21, 'Australia/Sydney', 2027, 6, 21, 'jun');
  if (!(parseInt(dec.daylight) > parseInt(jun.daylight))) problems.push('Sydney: December day should be longer than June');
  if (mins(dec.sunset) < mins('19:30')) problems.push(`Sydney December sunset ${dec.sunset} ignores daylight saving`);
}

// Polar cases: Tromsø (69.6° N) has polar night in December and midnight sun in June; no sunrise/sunset is shown then.
{
  const dec = sunDay(69.65, 18.96, 'Europe/Oslo', 2027, 12, 21, 'dec');
  const jun = sunDay(69.65, 18.96, 'Europe/Oslo', 2027, 6, 21, 'jun');
  if (dec.note !== 'polar-night' || dec.sunrise !== null) problems.push(`Tromsø December: ${JSON.stringify(dec)}`);
  if (jun.note !== 'midnight-sun' || jun.sunset !== null) problems.push(`Tromsø June: ${JSON.stringify(jun)}`);
  const ny = sunDay(40.7128, -74.006, 'America/New_York', 2027, 12, 21, 'ny');
  if (ny.note) problems.push('New York should have no polar note');
}

if (problems.length) { console.error('Sun test failed:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('Sun test passed: 3 almanac references, 3 equinoxes, southern-hemisphere DST, polar night and midnight sun.');
