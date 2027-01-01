// Daily camera maintenance: check every stream, validate the result, rebuild and test the site, and (only when the
// owner has switched it on) publish. Safe to run unattended; it never deploys unless asked.
//
//   npm run maintain                       check + validate + build (no deploy)
//   npm run maintain -- --publish          also update the Vercel emergency backup (NOT production, which is Cloudflare via a push to main), only if GLC_PUBLISH=vercel is set and the Vercel CLI is logged in
//   --accept-safe-replacements             pass through to verify-youtube (strict same-view rules; off by default)
//   --no-build                             skip the build (tests only)
//   --only JP,some-id                      check only these countries or camera ids (spot checks)
//
// Safety:
// - One run at a time (lock file; a lock older than 3 hours is treated as stale).
// - cameras.json and the review queue are backed up first and restored if the check fails, looks suspicious or the
//   build/tests fail, so the last good data and the live site stay as they are.
// - Guards: same camera ids and count, no change to listing/verification fields, video ids change only for accepted
//   replacements, and at most MAX_FLIP_SHARE of live cameras may turn offline in one run.
// - Publishing is needed only when something meaningful changed or the last publish is PUBLISH_EVERY_DAYS old (pages
//   fall back to "Availability unknown" 7 days after a check, so 3 days keeps a margin).
//
// Env: CAMERAS_FILE, REVIEW_QUEUE_FILE, MAINTAIN_STATE_DIR (default .cache/maintenance), VERIFY_CMD (test override),
// MAX_FLIP_SHARE (0.2), PUBLISH_EVERY_DAYS (3), GLC_PUBLISH (set to "vercel" to allow --publish), YOUTUBE_API_KEY (optional).
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, rmSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const FILE = process.env.CAMERAS_FILE ?? join(ROOT, 'src/data/cameras.json');
const QUEUE = process.env.REVIEW_QUEUE_FILE ?? join(ROOT, 'docs/cameras/review-queue.json');
const STATE = process.env.MAINTAIN_STATE_DIR ?? join(ROOT, '.cache/maintenance');
const VERIFY = process.env.VERIFY_CMD ?? join(ROOT, 'scripts/verify-youtube.mjs');
const MAX_FLIP = Number(process.env.MAX_FLIP_SHARE ?? 0.2);
const EVERY = Number(process.env.PUBLISH_EVERY_DAYS ?? 3);
const LOCK = join(STATE, 'maintain.lock'), STATEFILE = join(STATE, 'state.json'), LOG = join(STATE, 'log.jsonl');
const now = new Date();
mkdirSync(STATE, { recursive: true });

// npm and npx are started through Node itself (npm_execpath is set by `npm run`), never through a shell: a shell child
// failed to start (0xC0000142) under the hidden scheduled-task console on 2026-12-24.
const NPM_CLI = process.env.npm_execpath && /npm-cli\.js$/.test(process.env.npm_execpath) ? process.env.npm_execpath : join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const NPX_CLI = join(dirname(NPM_CLI), 'npx-cli.js');
// Output is passed through unchanged and its error lines are kept, so a failed build can name the failing check in a
// public run annotation (the full log needs a GitHub login; annotations do not). See doc 40.
let errorLines = [];
const run = (cmd, argv, env = {}) => new Promise((resolve) => {
  if (cmd === 'npm' || cmd === 'npx') { argv = [cmd === 'npm' ? NPM_CLI : NPX_CLI, ...argv]; cmd = process.execPath; }
  errorLines = [];
  const p = spawn(cmd, argv, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['inherit', 'pipe', 'pipe'], windowsHide: true });
  const keep = (chunk, out) => {
    out.write(chunk);
    for (const line of String(chunk).split(/\r?\n/)) if (/\berror\b|failed|✗/i.test(line) && !/^\s*warn/.test(line) && errorLines.length < 5) errorLines.push(line.trim().slice(0, 300));
  };
  p.stdout.on('data', (c) => keep(c, process.stdout));
  p.stderr.on('data', (c) => keep(c, process.stderr));
  p.on('close', (code) => resolve(code ?? 1));
  p.on('error', () => resolve(1));
});
const report = { startedAt: now.toISOString(), outcome: 'running' };
const finish = (outcome, code, extra = {}) => {
  Object.assign(report, { outcome, finishedAt: new Date().toISOString(), ...extra });
  appendFileSync(LOG, JSON.stringify(report) + '\n');
  console.log(`Maintenance ${outcome}.`);
  if (existsSync(LOCK) && JSON.parse(readFileSync(LOCK, 'utf8')).pid === process.pid) rmSync(LOCK);
  process.exit(code);
};

// After a manual deploy: `npm run maintain -- --mark-published` records it, so the 3-day publish reminder is right.
if (args.includes('--mark-published')) {
  const s = existsSync(STATEFILE) ? JSON.parse(readFileSync(STATEFILE, 'utf8')) : {};
  writeFileSync(STATEFILE, JSON.stringify({ ...s, lastPublishedAt: now.toISOString() }, null, 2));
  console.log(`Recorded a publish at ${now.toISOString()}.`);
  process.exit(0);
}

// 1. One run at a time. A lock whose process no longer exists (an interrupted run) is stale at once.
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
if (existsSync(LOCK)) {
  let holder = null;
  try { holder = JSON.parse(readFileSync(LOCK, 'utf8')).pid; } catch { /* unreadable lock: fall back to its age */ }
  const age = Date.now() - statSync(LOCK).mtimeMs;
  if (age < 3 * 3600e3 && (!Number.isInteger(holder) || alive(holder))) { console.error(`Another maintenance run holds ${LOCK} (${Math.round(age / 60e3)} min old). Not starting.`); appendFileSync(LOG, JSON.stringify({ ...report, outcome: 'skipped: already running' }) + '\n'); process.exit(3); }
  console.warn(`Removing a stale lock (${age >= 3 * 3600e3 ? 'older than 3 hours' : `process ${holder} is gone`}).`);
}
writeFileSync(LOCK, JSON.stringify({ pid: process.pid, startedAt: now.toISOString() }));

// 2. Back up.
const beforeText = readFileSync(FILE, 'utf8');
const queueText = existsSync(QUEUE) ? readFileSync(QUEUE, 'utf8') : null;
const restore = (why) => {
  writeFileSync(FILE, beforeText);
  if (queueText !== null) writeFileSync(QUEUE, queueText);
  console.error(`Restored the previous camera data: ${why}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::error::Camera check stopped, data restored: ${String(why).replace(/[\r\n]+/g, ' ')}`);
};
// Interrupted (window closed, Ctrl+C, task stopped): put the last good data back, release the lock, log it.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) {
  process.on(sig, () => { restore(`interrupted (${sig})`); finish(`interrupted (${sig})`, 130); });
}

// 3. Check the streams.
const summaryFile = join(STATE, 'last-check.json');
if (existsSync(summaryFile)) rmSync(summaryFile);
const onlyArg = args.includes('--only') ? ['--only', args[args.indexOf('--only') + 1] ?? ''] : [];
const verifyArgs = [VERIFY, '--write', ...onlyArg, ...(args.includes('--accept-safe-replacements') ? ['--accept-safe-replacements'] : [])];
const vcode = await run(process.execPath, verifyArgs, { CAMERAS_FILE: FILE, REVIEW_QUEUE_FILE: QUEUE, CHECK_SUMMARY_FILE: summaryFile });
const summary = existsSync(summaryFile) ? JSON.parse(readFileSync(summaryFile, 'utf8')) : null;
report.check = summary;
if (vcode !== 0 || !summary) { restore(`the stream check failed (exit ${vcode})${summary?.suspicious ? ': suspicious mass change' : ''}`); finish('failed: check', 1); }

// 4. Validate what the check wrote.
const before = JSON.parse(beforeText);
let after;
try { after = JSON.parse(readFileSync(FILE, 'utf8')); } catch { restore('cameras.json is not valid JSON'); finish('failed: invalid JSON', 1); }
const problems = [];
if (after.length !== before.length) problems.push(`camera count changed ${before.length} -> ${after.length}`);
const accepted = new Set((summary.replacementsAccepted ?? []).map((r) => r.id));
let flips = 0, meaningful = 0;
const liveBefore = before.filter((c) => c.listed && c.availabilityStatus === 'live').length;
before.forEach((b, i) => {
  const a = after[i];
  if (!a || a.id !== b.id) { problems.push(`camera id or order changed at ${i}: ${b.id} -> ${a?.id}`); return; }
  for (const k of ['listed', 'verificationStatus', 'locationVerified', 'countryCode', 'citySlug', 'name', 'category', 'latitude', 'longitude'])
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) problems.push(`${b.id}: ${k} changed (the checker must never change it)`);
  if (a.youtubeVideoId !== b.youtubeVideoId && !accepted.has(b.id)) problems.push(`${b.id}: video id changed without an accepted replacement`);
  if (b.availabilityStatus === 'live' && a.availabilityStatus !== 'live') flips++;
  if (a.availabilityStatus !== b.availabilityStatus || a.embeddingPermission !== b.embeddingPermission || a.youtubeVideoId !== b.youtubeVideoId) meaningful++;
});
if (liveBefore >= 20 && flips > liveBefore * MAX_FLIP) problems.push(`${flips} of ${liveBefore} live cameras turned offline in one run (limit ${Math.round(MAX_FLIP * 100)} %)`);
if (problems.length) { restore(problems.slice(0, 5).join('; ')); finish('failed: validation', 1, { problems }); }
const coverage = summary.cameras ? summary.checked / summary.cameras : 0;
Object.assign(report, { meaningfulChanges: meaningful, newlyOffline: flips, coverage: Math.round(coverage * 1000) / 10 });
if (coverage < 0.5) console.warn(`Only ${summary.checked} of ${summary.cameras} cameras could be checked (YouTube refused or rate-limited the rest). Their last results and dates are kept.`);

// 5. Does production need a new build?
const state = existsSync(STATEFILE) ? JSON.parse(readFileSync(STATEFILE, 'utf8')) : {};
const daysSince = state.lastPublishedAt ? (now - Date.parse(state.lastPublishedAt)) / 864e5 : Infinity;
const needsPublish = meaningful > 0 || daysSince >= EVERY;
report.needsPublish = needsPublish;

// 6. Build and run every test (validate-data, indexing, astro build, dist, routes, sitemaps, editorial, maintenance).
if (!args.includes('--no-build')) {
  const bcode = await run('npm', ['run', 'build']);
  if (bcode !== 0) { restore(`the build or a test failed (exit ${bcode})${errorLines.length ? `: ${errorLines.join(' | ')}` : ''}`); finish('failed: build', 1); }
}

// 7. Publish only when switched on by the owner.
if (needsPublish && args.includes('--publish')) {
  if (process.env.GLC_PUBLISH !== 'vercel') finish('built; publish skipped (GLC_PUBLISH is not "vercel")', coverage < 0.5 ? 4 : 0);
  const pcode = await run('npx', ['vercel', 'deploy', '--prod', '--yes']);
  if (pcode !== 0) finish('built; publish FAILED (production unchanged)', 1);
  writeFileSync(STATEFILE, JSON.stringify({ ...state, lastPublishedAt: new Date().toISOString() }, null, 2));
  finish('published', 0);
}
const done = args.includes('--no-build') ? 'checked (build skipped)' : 'built';
finish(needsPublish ? `${done}; ready to deploy` : `${done}; no meaningful change (deploy not needed yet)`, coverage < 0.5 ? 4 : 0);
