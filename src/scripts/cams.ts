// Shared browser helpers for the camera tools: the compact camera list, likes saved on this device, local clocks,
// the sun's position and the standard YouTube embed.
import { LIVE_FRESH_DAYS, checkedWithinAt } from '../lib/freshness.mjs';
/** One camera in /cameras/all.json (built by src/pages/cameras/all.json.ts). */
export interface CamRow {
  id: string; n: string; p: string; f: string; co: string; cc: string; t: string; y: string; ca: string;
  a: string; c: string | null; v: 0 | 1; e: 0 | 1; z: string | null; la?: number; lo?: number;
  /** Other names to search by (source name, original name, aliases), when they differ from n. */
  s?: string;
  /** The date the stream's status last changed at a check (our own check history), when recorded. */
  sc?: string;
}

// Recently viewed camera pages, newest first. Kept in this browser only.
export const RECENT_KEY = 'glc-recent';
export const readRecent = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
};
export const noteRecent = (id: string) => {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 12))); } catch { /* private mode */ }
};
export const clearRecent = () => { try { localStorage.removeItem(RECENT_KEY); } catch { /* private mode */ } };

/** Next time the calculated sun crosses the horizon (-0.833 degrees) within 36 hours, scanning in 2-minute steps. */
export function nextSunEvent(lat: number, lon: number, now = new Date()): { kind: 'sunrise' | 'sunset'; at: Date } | null {
  const step = 120_000; let prev = sunHeight(lat, lon, now) + 0.833;
  for (let t = now.getTime() + step; t < now.getTime() + 36 * 3600_000; t += step) {
    const h = sunHeight(lat, lon, new Date(t)) + 0.833;
    if (prev <= 0 && h > 0) return { kind: 'sunrise', at: new Date(t) };
    if (prev > 0 && h <= 0) return { kind: 'sunset', at: new Date(t) };
    prev = h;
  }
  return null; // polar day or night
}
/** Great-circle distance in km. */
export const distanceKm = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

let pending: Promise<CamRow[]> | null = null;
/** All listed cameras, fetched once per page. */
export const loadCams = () => (pending ??= fetch('/cameras/all.json').then((r) => {
  if (!r.ok) throw new Error(`camera list ${r.status}`);
  return r.json() as Promise<CamRow[]>;
}).catch((e) => { pending = null; throw e; }));

/** Live at a check that is still recent (the same rule the build uses for its badges). */
export const liveNow = (c: CamRow) => c.a === 'live' && checkedWithinAt(c.c, LIVE_FRESH_DAYS, Date.now());
/** Verified, playable here and live at a recent check: safe to send a visitor straight to. */
export const playable = (c: CamRow) => c.v === 1 && c.e === 1 && liveNow(c);
export const cameraUrl = (id: string) => `/camera/${id}/`;

// Likes: the same list the Like button on camera pages keeps. Nothing leaves the device.
export const LIKES_KEY = 'glc-likes';
export const readLikes = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(LIKES_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
};
export const writeLikes = (ids: string[]) => {
  try { localStorage.setItem(LIKES_KEY, JSON.stringify(ids.slice(-500))); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent('glc-likes'));
};

/** Local time at the camera, e.g. "7:42 AM", or '' when the time zone is unknown. */
export const localTime = (tz: string | null | undefined, now = new Date()) => {
  if (!tz) return '';
  try { return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(now); } catch { return ''; }
};
/** Fills every [data-tz] element with its local time and keeps it current. */
export const runClocks = (root: ParentNode = document) => {
  const paint = () => root.querySelectorAll<HTMLElement>('[data-tz]').forEach((el) => {
    const t = localTime(el.dataset.tz);
    const out = el.querySelector<HTMLElement>('[data-time]') ?? el;
    out.textContent = t ? `${el.dataset.prefix ?? ''}${t}` : '';
    if (t) el.hidden = false;
  });
  paint();
  return setInterval(paint, 20_000);
};

/** Height of the sun above the horizon in degrees (low-precision solar position, good to a fraction of a degree). */
export function sunHeight(lat: number, lon: number, date: Date) {
  const r = Math.PI / 180;
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * r;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
  const e = (23.439 - 0.00000036 * d) * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ha = (280.46061837 + 360.98564736629 * d + lon) * r - ra;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
}
/**
 * 'sunrise' or 'sunset' when the calculated sun is within a few degrees of the horizon (from civil twilight to a low
 * sun), otherwise null. Rising or setting is decided by where the sun will be ten minutes later.
 */
export function horizonPhase(lat: number, lon: number, now = new Date()): 'sunrise' | 'sunset' | null {
  const h = sunHeight(lat, lon, now);
  if (h < -6 || h > 6) return null;
  return sunHeight(lat, lon, new Date(now.getTime() + 600_000)) > h ? 'sunrise' : 'sunset';
}

export const EMBED_ALLOW = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
/** The standard privacy-enhanced YouTube embed, with the JS API on so the page's own buttons can mute and pause it. */
export const embedUrl = (videoId: string, { mute = false } = {}) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${mute ? '&mute=1' : ''}&origin=${encodeURIComponent(location.origin)}`;
export const makeIframe = (src: string, title: string) => {
  const f = document.createElement('iframe');
  f.src = src; f.title = title; f.allow = EMBED_ALLOW; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.className = 'absolute inset-0 h-full w-full';
  return f;
};
/** Sends a command (playVideo, pauseVideo, mute, unMute) to a YouTube embed loaded with enablejsapi=1. */
export const ytCommand = (f: HTMLIFrameElement | null | undefined, func: string) =>
  f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*');

/** The LIVE badge (same markup as src/components/LiveBadge.astro) for lists built in the browser. */
export const liveBadgeHtml = (checked: string | null | undefined) => {
  const d = checked ? new Date(`${checked.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
  return `<span class="live-badge"${checked ? ` data-live-checked="${esc(checked)}"` : ''}>Live<span class="sr-only">: Live at our last check${d ? `, ${d}` : ''}</span></span>`;
};

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
