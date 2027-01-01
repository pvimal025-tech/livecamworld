// Stale-build test (doc 41): if no fresh camera data is deployed for 8, 14 or 30 days, the static HTML and XML built then
// must not claim any stream is live now. Client-side badge removal is not enough: this checks what the build writes.
//   node scripts/test-stale-build.mjs [8,14,30]
// Builds into .cache/stale-build/<days> with GLC_BUILD_NOW set (src/lib/data.ts); dist/ is not touched.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const cams = JSON.parse(readFileSync(join(ROOT, 'src/data/cameras.json'), 'utf8')).filter((c) => c.listed);
const newest = cams.map((c) => c.lastChecked).filter(Boolean).sort().at(-1);
const daysList = (process.argv[2] ?? '8,14,30').split(',').map(Number);
const problems = [];
for (const days of daysList) {
  const now = new Date(Date.parse(`${newest}T12:00:00Z`) + days * 864e5).toISOString();
  const out = join(ROOT, '.cache/stale-build', String(days));
  rmSync(out, { recursive: true, force: true });
  const r = spawnSync(process.execPath, [join(ROOT, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', out, '--silent'], { cwd: ROOT, env: { ...process.env, GLC_BUILD_NOW: now }, stdio: ['ignore', 'ignore', 'pipe'] });
  if (r.status !== 0) { problems.push(`${days} days: build failed: ${String(r.stderr).slice(-400)}`); continue; }
  const p = (m) => problems.push(`${days} days after the last check: ${m}`);
  let pages = 0;
  for (const id of readdirSync(join(out, 'camera'))) {
    const f = join(out, 'camera', id, 'index.html');
    if (!existsSync(f)) continue;
    const h = readFileSync(f, 'utf8'); pages++;
    if (/class="live-badge/.test(h)) p(`camera/${id}: LIVE badge`);
    if (/"BroadcastEvent"/.test(h)) p(`camera/${id}: BroadcastEvent`);
    if (/"VideoObject"/.test(h)) p(`camera/${id}: VideoObject for an unchecked stream`);
    if (/data-auto-src=/.test(h)) p(`camera/${id}: player set to start by itself`);
    if (/Live at our last check:/.test(h) || /Nearby cameras that play on this page:/.test(h)) p(`camera/${id}: offers "live" alternatives`);
  }
  // With no video eligible the build writes no video sitemap and the index does not name one.
  const vsFile = join(out, 'sitemap-videos.xml');
  const videos = existsSync(vsFile) ? (readFileSync(vsFile, 'utf8').match(/<video:video>/g) ?? []).length : 0;
  if (videos) p(`video sitemap still lists ${videos} videos`);
  if (!existsSync(vsFile) && readFileSync(join(out, 'sitemap.xml'), 'utf8').includes('sitemap-videos.xml')) p('sitemap index names a video sitemap that does not exist');
  const home = readFileSync(join(out, 'index.html'), 'utf8');
  if (/class="live-badge/.test(home)) p('homepage: LIVE badge');
  const list = JSON.parse(readFileSync(join(out, 'cameras/list.json'), 'utf8'));
  const rows = Array.isArray(list) ? list : list.c ?? list.cameras ?? [];
  if (rows.some((x) => x.a === 'live')) p('cameras/list.json: a camera marked live');
  // Pages stay published and indexable: staleness removes live claims, not the pages.
  const sm = readdirSync(out).filter((f) => /^sitemap-.*\.xml$/.test(f) && f !== 'sitemap-videos.xml').map((f) => readFileSync(join(out, f), 'utf8')).join('');
  const urls = (sm.match(/<loc>/g) ?? []).length;
  console.log(`${days} days: ${pages} camera pages, ${videos} videos in the video sitemap, ${urls} sitemap URLs`);
  rmSync(out, { recursive: true, force: true });
}
if (problems.length) { console.error(problems.slice(0, 25).join('\n') + (problems.length > 25 ? `\n... ${problems.length - 25} more` : '')); process.exit(1); }
console.log(`Stale-build test passed (${daysList.join(', ')} days after the newest check, ${newest}): no live claims in static HTML or XML.`);
