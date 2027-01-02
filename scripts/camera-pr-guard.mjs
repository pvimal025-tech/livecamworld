// Decides whether a daily camera-check PR may be merged without a person. Exit 0 = safe to merge automatically,
// exit 1 = leave the PR open for review (the reasons are printed; a PR comment repeats them).
//   node scripts/camera-pr-guard.mjs <before cameras.json> <after cameras.json> --files "<changed files>" [--today YYYY-MM-DD]
//
// Automatic only for routine status updates written by scripts/verify-youtube.mjs:
// - only src/data/cameras.json (and docs/cameras/review-queue.json) changed; no code, workflow or other data;
// - the same cameras in the same order; no camera added, removed, listed, re-sourced or re-verified;
// - per camera only status fields change: availabilityStatus, lastChecked, statusChangedAt, liveStartDate, streamTitle,
//   embeddingPermission only towards "not-allowed" (a new permission is a person's decision), uploadDate and channelId
//   only where they were empty; never youtubeVideoId, sourceUrl, sources, text, location, listing or verification;
// - check dates are real: never in the future and never earlier than the recorded one;
// - a full-directory run: at least MIN_COVERAGE of listed cameras were checked today;
// - no anomaly: at most max(MAX_FLIPS_ABS, MAX_FLIP_SHARE of live cameras) turned offline, and at most
//   max(MAX_CHANGES_ABS, MAX_CHANGE_SHARE of listed cameras) changed status or embedding in either direction.
// Thresholds, strictest first: here (a person reviews) more than 5 % or 5 cameras turning offline, more than 5 % or
// 10 cameras changing in any direction; scripts/maintain-cameras.mjs (data restored, no PR) more than 20 % of live
// cameras turning offline, or under 50 % of cameras checked; verify-youtube.mjs (nothing written) a suspicious mass
// offline result.
// The maintenance runner already rejects worse cases (20 % flips, id changes); this is the stricter bar for no review.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const AUTO_FILES = new Set(['src/data/cameras.json', 'docs/cameras/review-queue.json']);
export const STATUS_FIELDS = new Set(['availabilityStatus', 'lastChecked', 'statusChangedAt', 'liveStartDate', 'streamTitle']);
export const MIN_COVERAGE = 0.9, MAX_FLIP_SHARE = 0.05, MAX_FLIPS_ABS = 5, MAX_CHANGE_SHARE = 0.05, MAX_CHANGES_ABS = 10;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function guardCameraChange(before, after, files, today) {
  const reasons = [];
  const changed = files.filter(Boolean);
  if (!changed.includes('src/data/cameras.json')) reasons.push('cameras.json did not change');
  for (const f of changed) if (!AUTO_FILES.has(f)) reasons.push(`unexpected file changed: ${f}`);
  if (!Array.isArray(before) || !Array.isArray(after)) return { ok: false, reasons: [...reasons, 'camera data is not a list'], stats: {} };
  if (before.length !== after.length) reasons.push(`camera count changed ${before.length} -> ${after.length}`);
  let flips = 0, statusChanges = 0, checkedToday = 0, liveBefore = 0, listed = 0;
  before.forEach((b, i) => {
    const a = after[i];
    if (!a || a.id !== b.id) { reasons.push(`camera id or order changed at ${i}: ${b.id} -> ${a?.id}`); return; }
    for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) {
      if (JSON.stringify(a[k]) === JSON.stringify(b[k]) || STATUS_FIELDS.has(k)) continue;
      if (k === 'embeddingPermission' && a[k] === 'not-allowed') continue;
      if ((k === 'uploadDate' || k === 'channelId') && (b[k] === undefined || b[k] === null || b[k] === '')) continue;
      reasons.push(`${b.id}: ${k} changed (needs review)`);
    }
    if (a.lastChecked !== b.lastChecked) {
      if (!DATE.test(a.lastChecked ?? '')) reasons.push(`${b.id}: check date "${a.lastChecked}" is not a date`);
      else if (a.lastChecked > today) reasons.push(`${b.id}: check date ${a.lastChecked} is in the future`);
      else if (b.lastChecked && a.lastChecked < b.lastChecked) reasons.push(`${b.id}: check date went back ${b.lastChecked} -> ${a.lastChecked}`);
    }
    if (b.listed !== false) {
      listed++;
      if (b.availabilityStatus === 'live') liveBefore++;
      if (b.availabilityStatus === 'live' && a.availabilityStatus !== 'live') flips++;
      if (a.lastChecked === today) checkedToday++;
      if (a.availabilityStatus !== b.availabilityStatus || a.embeddingPermission !== b.embeddingPermission) statusChanges++;
    }
  });
  const coverage = listed ? checkedToday / listed : 0;
  if (coverage < MIN_COVERAGE) reasons.push(`only ${checkedToday} of ${listed} listed cameras were checked today (${Math.round(coverage * 100)} %, need ${MIN_COVERAGE * 100} %)`);
  const maxFlips = Math.max(MAX_FLIPS_ABS, Math.floor(liveBefore * MAX_FLIP_SHARE));
  if (flips > maxFlips) reasons.push(`${flips} live cameras turned offline (more than ${maxFlips}): check for an outage before merging`);
  const maxChanges = Math.max(MAX_CHANGES_ABS, Math.floor(listed * MAX_CHANGE_SHARE));
  if (statusChanges > maxChanges) reasons.push(`${statusChanges} cameras changed status or embedding (more than ${maxChanges}): unusual for one day, check before merging`);
  return { ok: reasons.length === 0, reasons, stats: { listed, checkedToday, coverage: Math.round(coverage * 1000) / 10, liveBefore, newlyOffline: flips, statusChanges } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
  const [bf, af] = args;
  const today = opt('--today') ?? new Date().toISOString().slice(0, 10);
  const files = (opt('--files') ?? '').split(/\s+/);
  let res;
  const load = (f) => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  try { res = guardCameraChange(load(bf), load(af), files, today); }
  catch (e) { res = { ok: false, reasons: [`could not read the data: ${e.message}`], stats: {} }; }
  console.log(`Camera PR guard: ${res.ok ? 'safe to merge automatically' : 'needs review'} ${JSON.stringify(res.stats)}`);
  for (const r of res.reasons.slice(0, 20)) console.log(`  - ${r}`);
  if (res.reasons.length > 20) console.log(`  - … and ${res.reasons.length - 20} more`);
  process.exit(res.ok ? 0 : 1);
}
