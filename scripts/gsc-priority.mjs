// Turns a Search Console "Pages" export into a prioritised editorial queue for camera pages. Local only: no API, no
// account credentials; it reads the CSV you download from Search Console > Performance > Search results > Pages >
// Export > "Download CSV" (the zip contains Pages.csv).
//   npm run gsc:priority -- <Pages.csv> [--out docs/cameras/gsc-priority-queue.csv]
// Columns are found by header name (English export: "Top pages", "Clicks", "Impressions", "CTR", "Position"; also
// "Page"/"URL"/"Landing page"). URL variants (http, www, missing trailing slash, query strings, fragments, relative paths)
// are normalised to the canonical camera page, and duplicate rows for the same page are merged: clicks and impressions
// summed, position weighted by impressions. A metric that is missing or unreadable stays empty: it is never filled in.
// Content status and classification come from src/lib/quality.ts (the same criteria as the ad rules).
//
// Priority (higher = sooner), meant for ordering work, not as a quality score:
//   demand    = impressions (log scale), so pages people already see come first (0 when impressions are missing);
//   gap       = 3 if the page has content issues, 2 if its stream is offline, 1 if it is fine but its CTR is low for its
//               position (top-20 position with CTR under 2%), 0 otherwise;
//   priority  = demand * gap; pages with no gap are listed last for monitoring.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contentIssues, repetitiveText, sourceEvidence } from '../src/lib/quality.ts';

// Minimal CSV parser (quoted fields, commas and newlines inside quotes).
export const parseCsv = (text) => {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
};

/** A metric as a number, or null when the cell is empty or not a number ("", "-", "n/a"). "1.5%" -> 1.5. */
export const metric = (s) => {
  const t = String(s ?? '').replace(/[%\s,]/g, '');
  if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
};

/** Camera id from any URL form of a camera page, or null. */
export const cameraIdOf = (url) => {
  let path;
  try { path = new URL(url, 'https://globelivecams.com').pathname; } catch { return null; }
  const m = decodeURIComponent(path).match(/^\/camera\/([^/]+)\/?$/);
  return m ? m[1].toLowerCase() : null;
};

/** Builds the queue from CSV text. Returns { queue, other, headerError }. */
export function buildQueue(text, cams, ctx) {
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const iUrl = col('top pages', 'page', 'pages', 'url', 'landing page');
  const iClicks = col('clicks'), iImpr = col('impressions'), iCtr = col('ctr'), iPos = col('position', 'average position');
  if (iUrl < 0) return { headerError: `Could not find the page column in: ${head.join(', ')}` };
  const byId = new Map(cams.map((c) => [c.id, c]));

  // Merge duplicate rows per page.
  const pages = new Map(); const other = new Map();
  const add = (map, key, url, r) => {
    const clicks = iClicks >= 0 ? metric(r[iClicks]) : null, impressions = iImpr >= 0 ? metric(r[iImpr]) : null;
    const position = iPos >= 0 ? metric(r[iPos]) : null, ctr = iCtr >= 0 ? metric(r[iCtr]) : null;
    const p = map.get(key) ?? { urls: new Set(), clicks: null, impressions: null, posWeighted: 0, posWeight: 0, ctr: null, rows: 0 };
    p.urls.add(url); p.rows++;
    if (clicks != null) p.clicks = (p.clicks ?? 0) + clicks;
    if (impressions != null) p.impressions = (p.impressions ?? 0) + impressions;
    if (position != null) { const w = impressions || 1; p.posWeighted += position * w; p.posWeight += w; }
    if (ctr != null && p.rows === 1) p.ctr = ctr;
    map.set(key, p);
  };
  for (const r of rows) {
    const url = r[iUrl]?.trim(); if (!url) continue;
    const id = cameraIdOf(url);
    if (id) add(pages, id, url, r); else add(other, url, url, r);
  }

  const queue = [];
  for (const [id, p] of pages) {
    const position = p.posWeight ? p.posWeighted / p.posWeight : null;
    // After merging, CTR is recomputed from the sums when both are known; a single row keeps the exported CTR.
    const ctr = p.rows > 1 && p.clicks != null && p.impressions ? (p.clicks / p.impressions) * 100 : p.ctr ?? (p.clicks != null && p.impressions ? (p.clicks / p.impressions) * 100 : null);
    const e = { id, url: [...p.urls].join(' | '), rows: p.rows, clicks: p.clicks, impressions: p.impressions, ctr, position };
    const c = byId.get(id);
    if (!c) { queue.push({ ...e, classification: 'unmatched', status: 'not in inventory', issues: 'URL not in cameras.json: check it 404s or redirects', gap: 3 }); continue; }
    if (!c.listed) {
      queue.push({ ...e, classification: c.redirectTo ? 'redirected' : 'removed', status: c.redirectTo ? `removed (301 to ${c.redirectTo})` : 'removed (404)',
        issues: c.redirectTo ? `monitor: Search Console should move the impressions to ${c.redirectTo}` : 'confirm Search Console shows the removal', gap: 0 });
      continue;
    }
    const issues = contentIssues(c, ctx);
    const offline = c.availabilityStatus !== 'live';
    const lowCtr = position != null && position <= 20 && ctr != null && ctr < 2;
    const gap = issues.length ? 3 : offline ? 2 : lowCtr ? 1 : 0;
    queue.push({ ...e, classification: issues.length ? 'needs-content' : offline ? 'unavailable' : 'content-ready', status: `${c.availabilityStatus}; sources: ${sourceEvidence(c)}`,
      issues: [...issues, ...(offline ? ['stream not live'] : []), ...(lowCtr && !issues.length ? ['low CTR for position: check title and description'] : [])].join('; ') || 'none', gap });
  }
  for (const q of queue) q.priority = Math.round(Math.log10(1 + (q.impressions ?? 0)) * q.gap * 100) / 100;
  queue.sort((a, b) => b.priority - a.priority || (b.impressions ?? -1) - (a.impressions ?? -1) || a.id.localeCompare(b.id));
  return { queue, other: [...other.entries()].map(([url, p]) => ({ url, clicks: p.clicks, impressions: p.impressions })) };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2);
  const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
  const outIdx = args.indexOf('--out');
  const out = resolve(fileURLToPath(new URL('../', import.meta.url)), outIdx >= 0 ? args[outIdx + 1] : 'docs/cameras/gsc-priority-queue.csv');
  if (!file || !existsSync(file)) { console.error('Usage: npm run gsc:priority -- <Pages.csv> [--out path]'); process.exit(1); }
  const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8'));
  const human = JSON.parse(readFileSync(new URL('../docs/cameras/human-review.json', import.meta.url), 'utf8')).cameras ?? {};
  const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };
  const { queue, other, headerError } = buildQueue(readFileSync(file, 'utf8'), cams, ctx);
  if (headerError) { console.error(headerError); process.exit(1); }
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const fx = (v, d) => (v == null ? '' : v.toFixed(d));
  writeFileSync(out, ['priority,id,classification,clicks,impressions,ctr,position,rowsMerged,status,issues,url',
    ...queue.map((q) => [q.priority, q.id, q.classification, q.clicks ?? '', q.impressions ?? '', fx(q.ctr, 2), fx(q.position, 1), q.rows, q.status, q.issues, q.url].map(esc).join(','))].join('\n') + '\n');
  const missing = queue.filter((q) => q.impressions == null).length;
  console.log(`${queue.length} camera pages, ${other.length} other pages${missing ? `, ${missing} with no impressions figure (left empty)` : ''}. Queue written to ${out}`);
  for (const q of queue.slice(0, 15)) console.log(`  ${String(q.priority).padStart(5)}  ${q.id}  ${q.impressions ?? '?'} impr, ${q.clicks ?? '?'} clicks, pos ${fx(q.position, 1) || '?'}  [${q.issues}]`);
  if (other.length) console.log(`Top non-camera pages: ${other.sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0)).slice(0, 5).map((o) => `${o.url} (${o.impressions ?? '?'})`).join(', ')}`);
}
