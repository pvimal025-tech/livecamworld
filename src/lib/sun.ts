/**
 * Build-time solar calculations for place pages: sunrise, sunset and day length on chosen dates, in the place's own
 * time zone. Same low-precision solar position as the browser code (src/scripts/cams.ts), good to about a minute for
 * sunrise and sunset at a flat horizon. These are calculations, not observations: mountains, buildings and weather
 * change what a camera actually shows.
 */
const r = Math.PI / 180;
export function sunHeight(lat: number, lon: number, date: Date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * r;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
  const e = (23.439 - 0.00000036 * d) * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ha = (280.46061837 + 360.98564736629 * d + lon) * r - ra;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
}

/** Midnight (00:00) of a calendar date in a time zone, as a UTC instant. */
function zoneMidnight(y: number, m: number, d: number, tz: string) {
  const guess = Date.UTC(y, m - 1, d);
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess));
  const get = (t: string) => +parts.find((p) => p.type === t)!.value;
  const shown = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return guess - (shown - guess);
}

export interface SunDay { label: string; sunrise: string | null; sunset: string | null; daylight: string; note?: 'polar-night' | 'midnight-sun' }

const HORIZON = -0.833; // sunrise and sunset: upper limb on the horizon, with refraction
const fmt = (t: number, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
const dur = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min`;

/** Sunrise, sunset and day length for one local calendar date (minute steps). */
export function sunDay(lat: number, lon: number, tz: string, y: number, m: number, d: number, label: string): SunDay {
  const start = zoneMidnight(y, m, d, tz);
  let up = 0, rise: number | null = null, set: number | null = null;
  let prev = sunHeight(lat, lon, new Date(start)) > HORIZON;
  for (let i = 1; i <= 1440; i++) {
    const t = start + i * 60000;
    const now = sunHeight(lat, lon, new Date(t)) > HORIZON;
    if (now) up++;
    if (now && !prev && rise === null) rise = t;
    if (!now && prev) set = t;
    prev = now;
  }
  return {
    label,
    sunrise: rise === null ? null : fmt(rise, tz),
    sunset: set === null ? null : fmt(set, tz),
    daylight: dur(up),
    note: up === 0 ? 'polar-night' : up === 1440 ? 'midnight-sun' : undefined,
  };
}

/** Four reference days of the coming year: around the March equinox, June solstice, September equinox, December solstice. */
export function sunYear(lat: number, lon: number, tz: string, year = 2027): SunDay[] {
  return [
    sunDay(lat, lon, tz, year, 3, 20, `20 March ${year}`),
    sunDay(lat, lon, tz, year, 6, 21, `21 June ${year}`),
    sunDay(lat, lon, tz, year, 9, 23, `23 September ${year}`),
    sunDay(lat, lon, tz, year, 12, 21, `21 December ${year}`),
  ];
}
