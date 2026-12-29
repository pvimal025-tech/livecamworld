// Turns a Search Console "Pages" export into a prioritised editorial queue for camera pages. Local only: no API, no
// account credentials; it reads the CSV you download from Search Console → Performance → Search results → Pages →
// Export → "Download CSV" (the zip contains Pages.csv).
//   node scripts/gsc-priority.mjs <Pages.csv> [--out docs/cameras/gsc-priority-queue.csv]
// Columns are found by header name (English export: "Top pages", "Clicks", "Impressions", "CTR", "Position"; also
// "Page"/"URL"). URLs on www or http are matched to the canonical camera page. Rows that are not camera pages are
// counted and listed separately at the end.
// Content status comes from src/lib/quality.ts (the same criteria as the ad rules), availability from cameras.json.
//
// Priority (higher = sooner), meant for ordering work, not as a quality score:
//   demand    = impressions (log scale), so pages people already see come first;
//   gap       = 3 if the page has content issues, 2 if its stream is offline, 1 if it is fine but its CTR is low for its
//               position (top-20 position with CTR under 2%), 0 otherwise;
//   priority  = demand * gap; pages with no gap are listed last for monitoring.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentIssues, repetitiveText, sourceEvidence } from '../src/lib/quality.ts';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const outIdx = args.indexOf('--out');
const out = resolve(fileURLToPath(new URL('../', import.meta.url)), outIdx >= 0 ? args[outIdx + 1] : 'docs/cameras/gsc-priority-queue.csv');
if (!file || !existsSync(file)) { console.error('Usage: node scripts/gsc-priority.mjs <Pages.csv> [--out path]'); process.exit(1); }

// Minimal CSV parser (quoted fields, commas and newlines inside quotes).
const parse = (text) => {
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
const rows = parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const head = rows.shift().map((h) => h.trim().toLowerCase());
const col = (...names) => head.findIndex((h) => names.includes(h));
const iUrl = col('top pages', 'page', 'pages', 'url', 'landing page');
const iClicks = col('clicks'), iImpr = col('impressions'), iCtr = col('ctr'), iPos = col('position', 'average position');
if (iUrl < 0 || iImpr < 0) { console.error(`Could not find the page and impressions columns in: ${head.join(', ')}`); process.exit(1); }
const num = (s) => Number(String(s ?? '').replace(/[%\s,]/g, '')) || 0;

const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8'));
const byId = new Map(cams.map((c) => [c.id, c]));
const human = JSON.parse(readFileSync(new URL('../docs/cameras/human-review.json', import.meta.url), 'utf8')).cameras ?? {};
const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };

const queue = [], other = [];
for (const r of rows) {
  const url = r[iUrl]?.trim(); if (!url) continue;
  let path; try { path = new URL(url).pathname; } catch { continue; }
  const m = path.match(/^\/camera\/([^/]+)\/?$/);
  const clicks = num(r[iClicks]), impressions = num(r[iImpr]), position = num(r[iPos]);
  const ctr = iCtr >= 0 ? num(r[iCtr]) : impressions ? (clicks / impressions) * 100 : 0;
  if (!m) { other.push({ url, clicks, impressions }); continue; }
  const c = byId.get(m[1]);
  if (!c) { queue.push({ id: m[1], url, clicks, impressions, ctr, position, status: 'not in inventory', issues: 'URL not in cameras.json: check it 404s or redirects', gap: 3 }); continue; }
  if (!c.listed) { queue.push({ id: c.id, url, clicks, impressions, ctr, position, status: c.redirectTo ? `removed (301 to ${c.redirectTo})` : 'removed (404)', issues: 'confirm Search Console shows the redirect or removal', gap: 0 }); continue; }
  const issues = contentIssues(c, ctx);
  const offline = c.availabilityStatus !== 'live';
  const lowCtr = position > 0 && position <= 20 && ctr < 2;
  const gap = issues.length ? 3 : offline ? 2 : lowCtr ? 1 : 0;
  queue.push({ id: c.id, url, clicks, impressions, ctr, position, status: `${c.availabilityStatus}; sources: ${sourceEvidence(c)}`,
    issues: [...issues, ...(offline ? ['stream not live'] : []), ...(lowCtr && !issues.length ? ['low CTR for position: check title and description'] : [])].join('; ') || 'none', gap });
}
for (const q of queue) q.priority = Math.round(Math.log10(1 + q.impressions) * q.gap * 100) / 100;
queue.sort((a, b) => b.priority - a.priority || b.impressions - a.impressions);
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
writeFileSync(out, ['priority,id,clicks,impressions,ctr,position,status,issues,url',
  ...queue.map((q) => [q.priority, q.id, q.clicks, q.impressions, q.ctr.toFixed(2), q.position.toFixed(1), q.status, q.issues, q.url].map(esc).join(','))].join('\n') + '\n');
console.log(`${rows.length} rows: ${queue.length} camera pages, ${other.length} other pages. Queue written to ${out}`);
for (const q of queue.slice(0, 15)) console.log(`  ${String(q.priority).padStart(5)}  ${q.id}  ${q.impressions} impr, ${q.clicks} clicks, pos ${q.position.toFixed(1)}  [${q.issues}]`);
if (other.length) console.log(`Top non-camera pages: ${other.sort((a, b) => b.impressions - a.impressions).slice(0, 5).map((o) => `${o.url} (${o.impressions})`).join(', ')}`);
