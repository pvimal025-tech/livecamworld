// Stale-check alert: are the camera check dates that visitors see recent enough? Reads the production camera list (or
// a local cameras.json) and exits 1 with ::error:: annotations when the daily check has stopped reaching the site.
//   node scripts/check-freshness.mjs [--url https://globelivecams.com/cameras/all.json | --file src/data/cameras.json] [--today YYYY-MM-DD]
// Stale when the newest check is more than NEWEST_MAX_DAYS old (no daily run merged and deployed), or more than
// OLD_SHARE_MAX of cameras were last checked more than OLD_DAYS ago (checks failing for part of the directory). Cameras
// turn "Availability unknown" after 7 days (src/lib/freshness.mjs), so these limits leave days to act.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const NEWEST_MAX_DAYS = 2, OLD_DAYS = 3, OLD_SHARE_MAX = 0.1;
const days = (today, d) => (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d.slice(0, 10)}T00:00:00Z`)) / 864e5;

/** dates: one check date (or null) per listed camera. */
export function freshness(dates, today) {
  const real = dates.filter(Boolean).map((d) => d.slice(0, 10)).sort();
  const newest = real.at(-1) ?? null, oldest = real[0] ?? null;
  const old = dates.filter((d) => !d || days(today, d) > OLD_DAYS).length;
  const problems = [];
  if (!newest) problems.push('no camera has a check date');
  else if (days(today, newest) > NEWEST_MAX_DAYS) problems.push(`the newest camera check is ${newest} (${days(today, newest)} days ago): the daily check has not reached the site`);
  if (dates.length && old / dates.length > OLD_SHARE_MAX) problems.push(`${old} of ${dates.length} cameras were last checked more than ${OLD_DAYS} days ago`);
  return { ok: problems.length === 0, problems, newest, oldest, cameras: dates.length, olderThanLimit: old };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
  const today = opt('--today') ?? new Date().toISOString().slice(0, 10);
  let dates;
  if (opt('--file')) dates = JSON.parse(readFileSync(opt('--file'), 'utf8')).filter((c) => c.listed !== false).map((c) => c.lastChecked ?? null);
  else {
    const url = opt('--url') ?? 'https://globelivecams.com/cameras/all.json';
    const r = await fetch(url, { headers: { 'User-Agent': 'globelivecams-freshness/1.0', 'Cache-Control': 'no-cache' } }).catch((e) => ({ ok: false, status: e.message }));
    if (!r.ok) { console.log(`::error::Could not read ${url} (${r.status}).`); process.exit(1); }
    dates = (await r.json()).map((c) => c.c ?? null);
  }
  const f = freshness(dates, today);
  console.log(`Camera freshness ${today}: ${f.cameras} cameras, checks ${f.oldest} to ${f.newest}, ${f.olderThanLimit} older than ${OLD_DAYS} days.`);
  for (const p of f.problems) console.log(`::error::${p}`);
  process.exit(f.ok ? 0 : 1);
}
