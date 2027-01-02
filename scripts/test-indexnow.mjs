// Regression tests for scripts/indexnow.mjs --changed, in a clean temporary directory. A local HTTP server stands in for
// the live site (same paths as https://globelivecams.com) and for the IndexNow API, so nothing is sent anywhere.
// Covers: Actions cache miss on a fresh runner (no .cache/indexnow folder; the ENOENT failure of 2 January 2027), cache
// hit with nothing changed, a changed page that is live, a changed page not live yet, a failed submission (the stored
// baseline must stay as it was) and an unreadable cached manifest.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = join(ROOT, 'scripts/indexnow.mjs');
const config = readFileSync(join(ROOT, 'src/config.ts'), 'utf8');
const SITE = config.match(/url: '([^']+)'/)[1];
const KEY = config.match(/indexNowKey: '([^']*)'/)[1];

const tmp = mkdtempSync(join(tmpdir(), 'indexnow-test-'));
const dist = join(tmp, 'dist');
const page = (title, body) => `<!doctype html><html><head><title>${title}</title><meta name="description" content="${title}"><link rel="canonical" href="x"></head><body><main>${body}</main><script>var v=${Math.random()}</script></body></html>`;
const paths = ['/a/', '/b/', '/c/', '/d/'];
const built = { '/a/': page('A', 'alpha'), '/b/': page('B', 'beta'), '/c/': page('C', 'gamma'), '/d/': page('D', '<span>Live: Live at our last check, 2 January 2027</span> Most recent check: 2 January 2027. Checks between 29 December 2026 and 2 January 2027. Broadcast started 12 February 2026.') };
const live = { ...built };
const writeDist = () => {
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'sitemap.xml'), `<sitemapindex><sitemap><loc>${SITE}/sitemap-pages.xml</loc></sitemap></sitemapindex>`);
  writeFileSync(join(dist, 'sitemap-pages.xml'), `<urlset>${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`);
  for (const p of paths) { mkdirSync(join(dist, p), { recursive: true }); writeFileSync(join(dist, p, 'index.html'), built[p]); }
};

let apiStatus = 200;
const submissions = [];
const server = createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/indexnow') {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => { submissions.push(JSON.parse(body)); res.writeHead(apiStatus); res.end(apiStatus >= 400 ? 'test rejection' : ''); });
    return;
  }
  if (req.url === `/${KEY}.txt`) { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end(KEY); }
  if (live[req.url]) { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(live[req.url]); }
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const run = (args) => new Promise((resolve) => {
  const env = { ...process.env, INDEXNOW_DIST: dist, INDEXNOW_ENDPOINT: `${origin}/indexnow`, INDEXNOW_FETCH_ORIGIN: origin };
  delete env.GITHUB_STEP_SUMMARY;
  const child = spawn(process.execPath, [SCRIPT, '--changed', ...args, '--wait', '0'], { env });
  let out = '';
  child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d));
  child.on('close', (code) => resolve({ code, out }));
});

const fails = [];
const check = (cond, msg) => { if (!cond) fails.push(msg); };
const cacheDir = join(tmp, 'runner', '.cache', 'indexnow'); // does not exist: a fresh runner after a cache miss
const prev = join(cacheDir, 'previous.json');
const next = join(cacheDir, 'next.json');
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const promote = () => writeFileSync(prev, readFileSync(next)); // what the workflow's "Keep this manifest" step does

try {
  writeDist();

  // 1. Cache miss on a fresh runner: no previous manifest and no .cache/indexnow folder.
  let r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0, `cache miss: exit ${r.code}\n${r.out}`);
  check(existsSync(next) && Object.keys(read(next).pages).length === 4 && read(next).hashVersion === 2, 'cache miss: baseline not written with 4 URLs and hash version 2');
  check(submissions.length === 0, 'cache miss: something was submitted');
  promote();

  // 2. Cache hit, nothing changed (scripts may differ: not a content change).
  built['/a/'] = built['/a/'].replace(/var v=[\d.]+/, 'var v=1'); writeDist();
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && /0 changed or new/.test(r.out), `unchanged: expected "0 changed"\n${r.out}`);
  check(submissions.length === 0, 'unchanged: something was submitted');
  promote();

  // 3. Changed page that production already serves: submitted once, new hash kept.
  built['/b/'] = page('B', 'beta two'); live['/b/'] = built['/b/']; writeDist();
  const before = read(prev).pages[`${SITE}/b/`];
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0, `changed+live: exit ${r.code}\n${r.out}`);
  check(submissions.length === 1 && JSON.stringify(submissions[0].urlList) === JSON.stringify([`${SITE}/b/`]), `changed+live: submitted ${JSON.stringify(submissions.map((s) => s.urlList))}`);
  check(submissions[0]?.host === new URL(SITE).host && submissions[0]?.key === KEY && submissions[0]?.keyLocation === `${SITE}/${KEY}.txt`, 'changed+live: host, key or keyLocation wrong in the request');
  check(read(next).pages[`${SITE}/b/`] !== before, 'changed+live: new hash not recorded');
  promote();

  // 4. Changed page not live yet: not submitted, old hash kept so the next run retries it.
  built['/c/'] = page('C', 'gamma two'); writeDist();
  const oldC = read(prev).pages[`${SITE}/c/`];
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && /not live yet/.test(r.out), `changed, not live: expected "not live yet"\n${r.out}`);
  check(submissions.length === 1, 'changed, not live: it was submitted');
  check(read(next).pages[`${SITE}/c/`] === oldC, 'changed, not live: old hash not kept for a retry');
  promote();

  // 5. Failed submission: exit 1 with the reason, and neither the stored baseline nor the output manifest replaced.
  live['/c/'] = built['/c/']; apiStatus = 403;
  const prevBefore = readFileSync(prev, 'utf8');
  writeFileSync(next, 'SENTINEL');
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 1 && /answered 403/.test(r.out), `failed submission: expected exit 1 and "answered 403", got ${r.code}\n${r.out}`);
  check(readFileSync(prev, 'utf8') === prevBefore, 'failed submission: previous manifest changed');
  check(readFileSync(next, 'utf8') === 'SENTINEL', 'failed submission: a new manifest was written, so the failed URL would never be retried');
  check(submissions.length === 2, 'failed submission: the API was not called exactly once');

  // 5b. The next run, after the API recovers, submits the same URL again.
  apiStatus = 200;
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && JSON.stringify(submissions.at(-1)?.urlList) === JSON.stringify([`${SITE}/c/`]), `retry after failure: expected /c/ again\n${r.out}`);
  promote();

  // 5c. Daily check dates alone are not new content: no submission (else ~1,300 URLs a day after each camera merge).
  let n0 = submissions.length;
  built['/d/'] = built['/d/'].replaceAll('2 January 2027', '3 January 2027').replace('29 December 2026', '30 December 2026'); live['/d/'] = built['/d/']; writeDist();
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && /0 changed or new/.test(r.out) && submissions.length === n0, `check dates only: expected nothing to submit\n${r.out}`);
  promote();

  // 5d. A real status change on the same page (live -> offline) is submitted; a non-check date change counts too.
  built['/d/'] = built['/d/'].replace('<span>Live: Live at our last check, 3 January 2027</span>', '<span>Last check: offline, 3 January 2027</span>'); live['/d/'] = built['/d/']; writeDist();
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && JSON.stringify(submissions.at(-1)?.urlList) === JSON.stringify([`${SITE}/d/`]) && submissions.length === n0 + 1, `status change: expected /d/ submitted\n${r.out}`);
  promote();
  built['/d/'] = built['/d/'].replace('Broadcast started 12 February 2026', 'Broadcast started 13 February 2026'); live['/d/'] = built['/d/']; writeDist();
  r = await run(['--previous', prev, '--write', next]);
  check(submissions.length === n0 + 2, `a date that is not a check date must still count as a change\n${r.out}`);
  promote();

  // 5e. A manifest from the old hash version: new baseline, nothing submitted (no mass resubmission after the upgrade).
  const old = read(prev); delete old.hashVersion; for (const k of Object.keys(old.pages)) old.pages[k] = 'old-hash'; writeFileSync(prev, JSON.stringify(old));
  n0 = submissions.length;
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && /hash version/.test(r.out) && submissions.length === n0 && read(next).hashVersion === 2, `old manifest version: expected a new baseline\n${r.out}`);
  promote();

  // 6. Unreadable cached manifest: a warning and a new baseline, nothing submitted, no crash.
  writeFileSync(prev, '{not json');
  const n = submissions.length;
  r = await run(['--previous', prev, '--write', next]);
  check(r.code === 0 && /::warning::/.test(r.out) && /baseline/.test(r.out), `corrupt manifest: expected a warning and a baseline\n${r.out}`);
  check(submissions.length === n, 'corrupt manifest: something was submitted');
} finally {
  server.close();
  rmSync(tmp, { recursive: true, force: true });
}

if (fails.length) { console.error(`IndexNow tests failed: ${fails.length}`); fails.forEach((f) => console.error(`  ✗ ${f}`)); process.exit(1); }
console.log('IndexNow tests passed: cache miss on a fresh runner, unchanged, changed+live, changed not live, failed submission keeps the baseline and retries, check dates alone ignored, status change submitted, old hash version rebaselined, unreadable manifest.');
