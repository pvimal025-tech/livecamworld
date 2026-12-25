// Fixture tests for the camera checker rules and the maintenance runner. No network; the real data is never touched.
//   node scripts/test-camera-check.mjs   (also runs inside npm run build)
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classifyWatchPage, decideReplacement, fetchWithRetry, reuseBan, recordedTitle, looksSuspicious } from './lib/youtube-check.mjs';

const fails = [];
const eq = (got, want, msg) => { if (JSON.stringify(got) !== JSON.stringify(want)) fails.push(`${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const ok = (cond, msg) => { if (!cond) fails.push(msg); };

// ---- 1. Watch-page classification ----
const page = (s) => `var ytInitialPlayerResponse = {"playabilityStatus":{"status":"${s.status ?? 'OK'}"${s.reason ? `,"reason":"${s.reason}"` : ''},"playableInEmbed":${s.embed ?? true}},"videoDetails":{"channelId":"UCaaaaaaaaaaaaaaaaaaaaaa","shortDescription":"${s.desc ?? 'A live view.'}"},"microformat":{"availableCountries":["${Array.from({ length: s.countries ?? 249 }, (_, i) => i).join('","')}"],"uploadDate":"2026-12-20T00:00:00-08:00","liveBroadcastDetails":{"isLiveNow":${s.live ?? false}${s.upcoming ? ',"isUpcoming":true' : ''},"startTimestamp":"2026-12-20T08:00:00+00:00"}}};`;
eq(classifyWatchPage({ oembedStatus: 200, oembedTitle: 'Cam', watchStatus: 200, page: page({ live: true }) }).state, 'live', 'live stream');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ live: true }) }).liveStart, '2026-12-20T08:00:00+00:00', 'live start kept');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ live: false }) }).state, 'offline', 'ended stream / recording is offline, never live');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ live: false }) }).liveStart, undefined, 'no live start for an ended stream');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ status: 'LIVE_STREAM_OFFLINE', upcoming: true }) }).state, 'scheduled', 'upcoming stream');
eq(classifyWatchPage({ oembedStatus: 403, watchStatus: 200, page: page({ status: 'LOGIN_REQUIRED', reason: 'Private video' }) }).state, 'removed', 'private video detected');
eq(classifyWatchPage({ oembedStatus: 404 }).state, 'removed', 'deleted video (oEmbed 404)');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ status: 'ERROR', reason: 'Video unavailable' }) }).state, 'removed', 'unavailable video');
const bot = classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ status: 'LOGIN_REQUIRED', reason: 'Sign in to confirm you’re not a bot' }) });
ok(bot.state === 'unknown' && bot.blocked, 'bot check must be unknown/blocked, not offline');
const rl = classifyWatchPage({ oembedStatus: 429 });
ok(rl.state === 'unknown' && rl.rateLimited, 'oEmbed 429 must be unknown + rateLimited');
ok(classifyWatchPage({ oembedStatus: 200, watchStatus: 429, page: '' }).rateLimited, 'watch page 429 must be rateLimited');
ok(classifyWatchPage({ oembedStatus: 503 }).state === 'unknown', 'provider 5xx must be unknown');
ok(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: 'no player here' }).state === 'unknown', 'missing player data must be unknown');
eq(classifyWatchPage({ oembedStatus: 401, watchStatus: 200, page: page({ live: true, embed: false }) }).embeddable, false, 'embedding disabled detected');
eq(classifyWatchPage({ oembedStatus: 200, watchStatus: 200, page: page({ live: true, countries: 30 }) }).geo, 'only in 30 countries', 'geo restriction detected');

// ---- 2. Retries, timeouts and rate limits ----
const fakeFetch = (statuses) => { let i = 0; return async () => { const s = statuses[Math.min(i++, statuses.length - 1)]; if (s === 'ERR') throw Object.assign(new Error('net'), { cause: { code: 'ECONNRESET' } }); return { status: s, headers: { get: () => null } }; }; };
const nosleep = async () => {};
eq((await fetchWithRetry('x', { fetchFn: fakeFetch([429, 200]), sleep: nosleep })).ok, true, 'retry after 429 succeeds');
eq((await fetchWithRetry('x', { fetchFn: fakeFetch(['ERR', 503, 200]), sleep: nosleep })).ok, true, 'retry after network error and 503 succeeds');
const always = await fetchWithRetry('x', { fetchFn: fakeFetch([429]), sleep: nosleep });
ok(!always.ok && always.rateLimited, 'persistent 429 reported as rate limited');
const net = await fetchWithRetry('x', { fetchFn: fakeFetch(['ERR']), sleep: nosleep });
ok(!net.ok && net.why === 'ECONNRESET', 'persistent network error reported');
eq((await fetchWithRetry('x', { fetchFn: fakeFetch([404]), sleep: nosleep })).res.status, 404, '404 is an answer, not retried');
ok(looksSuspicious(100, 40) && !looksSuspicious(100, 10) && !looksSuspicious(10, 9), 'mass-change guard');

// ---- 3. Replacement decisions ----
const cam = { id: 'cam', channelId: 'UCaaaaaaaaaaaaaaaaaaaaaa', youtubeVideoId: 'OLDOLDOLD01', notes: 'Owner\'s title: "Harbour Cam - Live 24/7". Checked.' };
const good = { youtubeVideoId: 'NEWNEWNEW01', channelId: cam.channelId, state: 'live', embeddable: true, title: 'Harbour  Cam - live 24/7', description: 'Our harbour.', geo: null };
eq(recordedTitle(cam), 'Harbour Cam - Live 24/7', 'recorded title from notes');
eq(recordedTitle({ ...cam, streamTitle: 'X' }), 'X', 'streamTitle preferred');
const at = { place: ['Port aux Basques'], otherPlaces: ['Halifax', 'St. John\'s', 'Nara'] };
const goodHere = { ...good, description: 'Our harbour in Port aux Basques, Newfoundland.' };
eq(decideReplacement(cam, goodHere, at).decision, 'accept', 'same channel + identical title + names the same place + live + embeddable = accept');
eq(decideReplacement(cam, good, at).decision, 'review', 'identical title and channel but no location evidence = review');
eq(decideReplacement(cam, { ...good, description: 'Live from the harbour in Halifax, Nova Scotia.' }, at).decision, 'review', 'identical title and channel but description names another place = review');
eq(decideReplacement(cam, { ...goodHere, title: 'Harbour  Cam - live 24/7 Halifax' }, { ...at, }, ).decision, 'review', 'other place in the title = review');
ok(decideReplacement(cam, { ...good, description: 'Harbour in Halifax.' }, at).reasons.some((r) => /conflicting location: .*Halifax/.test(r)), 'conflict reason names the other place');
ok(!decideReplacement(cam, { ...goodHere, description: goodHere.description + ' Flights to Narita.' }, at).reasons.some((r) => /Nara/.test(r)), 'place names match whole words only (Nara is not Narita)');
eq(decideReplacement({ ...cam, notes: 'Owner\'s title: "Sapporo in Winter, lofi radio 24 hours"' }, { ...good, title: 'Sapporo in Winter, lofi radio 24 hours', description: 'Intersection in Sapporo near Odori Park.' }, { place: ['Sapporo'], otherPlaces: ['Hakodate', 'Otaru'] }).decision, 'accept', 'Sapporo-style restart (same title, same place) = accept');
eq(decideReplacement(cam, { ...goodHere, title: 'Beach Cam - Live 24/7' }, at).decision, 'review', 'same channel but different title = review, never accept');
eq(decideReplacement({ ...cam, notes: '' }, goodHere, at).decision, 'review', 'no recorded title = review');
eq(decideReplacement(cam, { ...good, channelId: 'UCbbbbbbbbbbbbbbbbbbbbbb' }).decision, 'reject', 'different channel = reject');
eq(decideReplacement(cam, { ...good, state: 'offline' }).decision, 'reject', 'recording (not live) = reject');
eq(decideReplacement(cam, { ...good, state: 'removed' }).decision, 'reject', 'private/removed = reject');
eq(decideReplacement(cam, { ...good, embeddable: false }).decision, 'reject', 'embedding disabled = reject');
eq(decideReplacement(cam, { ...good, description: 'Re-streaming is prohibited.' }).decision, 'reject', 'reuse ban = reject');
eq(decideReplacement(cam, { ...good, geo: 'only in 3 countries' }).decision, 'review', 'geo restriction = review');
eq(decideReplacement(cam, goodHere, { ...at, usedIds: new Set(['NEWNEWNEW01']) }).decision, 'reject', 'video used by another camera = reject');
ok(reuseBan('無断転載禁止') && reuseBan('Do not re-upload') && !reuseBan('Please subscribe'), 'reuse ban detection');

// ---- 4. Maintenance runner: failure handling on temporary copies ----
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'glc-maint-'));
const mk = (n, live) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, name: `C${i}`, listed: true, verificationStatus: 'verified', locationVerified: true, countryCode: 'JP', citySlug: 'x', category: 'mountains', latitude: 1, longitude: 1, youtubeVideoId: `VID${String(i).padStart(8, '0')}`, availabilityStatus: live, embeddingPermission: 'allowed', lastChecked: '2026-12-01' }));
const fake = (name, body) => { const f = join(dir, name); writeFileSync(f, `import { readFileSync, writeFileSync } from 'node:fs';\nconst F = process.env.CAMERAS_FILE; const all = JSON.parse(readFileSync(F, 'utf8'));\n${body}\nif (process.env.CHECK_SUMMARY_FILE) writeFileSync(process.env.CHECK_SUMMARY_FILE, JSON.stringify({ cameras: all.length, checked: all.length, replacementsAccepted: [] }));\n`); return f; };
const runMaint = (verify, extraEnv = {}, extraArgs = []) => {
  const data = join(dir, 'cameras.json'), queue = join(dir, 'queue.json'), state = join(dir, 'state');
  return spawnSync(process.execPath, [join(ROOT, 'scripts/maintain-cameras.mjs'), '--no-build', ...extraArgs], { env: { ...process.env, CAMERAS_FILE: data, REVIEW_QUEUE_FILE: queue, MAINTAIN_STATE_DIR: state, VERIFY_CMD: verify, ...extraEnv }, encoding: 'utf8' });
};
const reset = (list) => { writeFileSync(join(dir, 'cameras.json'), JSON.stringify(list, null, 2)); writeFileSync(join(dir, 'queue.json'), '[]'); rmSync(join(dir, 'state'), { recursive: true, force: true }); };
const data = () => JSON.parse(readFileSync(join(dir, 'cameras.json'), 'utf8'));
try {
  // a) normal run: timestamps refreshed, nothing else changed -> success, no meaningful change
  reset(mk(30, 'live'));
  let r = runMaint(fake('ok.mjs', `for (const c of all) c.lastChecked = '2026-12-24'; writeFileSync(F, JSON.stringify(all));`));
  eq(r.status, 0, 'runner: normal run exits 0');
  ok(data().every((c) => c.lastChecked === '2026-12-24'), 'runner: fresh check dates kept');
  ok(/no meaningful change|ready to deploy/.test(r.stdout), 'runner: reports publish need');
  // b) checker fails -> data restored, exit 1
  reset(mk(30, 'live'));
  r = runMaint(fake('fail.mjs', `for (const c of all) c.availabilityStatus = 'offline'; writeFileSync(F, JSON.stringify(all)); process.exit(1);`));
  eq(r.status, 1, 'runner: failed check exits 1');
  ok(data().every((c) => c.availabilityStatus === 'live' && c.lastChecked === '2026-12-01'), 'runner: data restored after a failed check');
  // c) mass flip beyond the guard -> restored
  reset(mk(30, 'live'));
  r = runMaint(fake('flip.mjs', `all.slice(0, 12).forEach((c) => (c.availabilityStatus = 'offline')); writeFileSync(F, JSON.stringify(all));`));
  eq(r.status, 1, 'runner: mass offline flip exits 1');
  ok(data().every((c) => c.availabilityStatus === 'live'), 'runner: data restored after a mass flip');
  // d) checker changes a forbidden field or a video id -> restored
  reset(mk(30, 'live'));
  r = runMaint(fake('ids.mjs', `all[0].youtubeVideoId = 'XXXXXXXXXXX'; all[1].verificationStatus = 'unverified'; writeFileSync(F, JSON.stringify(all));`));
  eq(r.status, 1, 'runner: unexpected id/field change exits 1');
  ok(data()[0].youtubeVideoId === 'VID00000000' && data()[1].verificationStatus === 'verified', 'runner: data restored after a forbidden change');
  // e) invalid JSON written -> restored
  reset(mk(30, 'live'));
  r = runMaint(fake('bad.mjs', `writeFileSync(F, '{ not json');`));
  eq(r.status, 1, 'runner: invalid JSON exits 1');
  ok(Array.isArray(data()), 'runner: data restored after invalid JSON');
  // f) overlapping run refused while the lock holder is alive (this test process); a dead holder's lock is cleared
  const lockAt = (pid) => { reset(mk(30, 'live')); mkdirSync(join(dir, 'state'), { recursive: true }); writeFileSync(join(dir, 'state', 'maintain.lock'), JSON.stringify({ pid })); };
  lockAt(process.pid);
  r = runMaint(fake('ok2.mjs', `writeFileSync(F, JSON.stringify(all));`));
  eq(r.status, 3, 'runner: second run refused while locked');
  const dead = spawnSync(process.execPath, ['-e', 'console.log(process.pid)'], { encoding: 'utf8' }).stdout.trim();
  lockAt(Number(dead));
  r = runMaint(fake('ok4.mjs', `writeFileSync(F, JSON.stringify(all));`));
  ok(r.status === 0 && /stale lock/.test(r.stderr + r.stdout), 'runner: lock left by an interrupted (dead) run is cleared');
  ok(!existsSync(join(dir, 'state', 'maintain.lock')), 'runner: lock released after a run');
  // g) publish requested but not enabled -> no deploy
  reset(mk(30, 'live'));
  r = runMaint(fake('ok3.mjs', `all[0].availabilityStatus = 'offline'; writeFileSync(F, JSON.stringify(all));`), { GLC_PUBLISH: '' }, ['--publish']);
  ok(r.status === 0 && /publish skipped/.test(r.stdout), 'runner: --publish without GLC_PUBLISH=vercel never deploys');
  ok(existsSync(join(dir, 'state', 'log.jsonl')), 'runner: run log written');
} finally { rmSync(dir, { recursive: true, force: true }); }

// ---- 5. Freshness rule used by the site build (src/lib/freshness.mjs) ----
const { shownStatusAt, LIVE_FRESH_DAYS } = await import('../src/lib/freshness.mjs');
const NOW = Date.parse('2026-12-24T00:00:00Z'); // a check date counts from 00:00 UTC that day
eq(LIVE_FRESH_DAYS, 7, 'freshness window is 7 days');
eq(shownStatusAt({ availabilityStatus: 'live', lastChecked: '2026-12-24' }, NOW), 'live', 'fresh live result shown as live');
eq(shownStatusAt({ availabilityStatus: 'live', lastChecked: '2026-12-17' }, NOW), 'live', 'live result exactly 7 days old still shown');
eq(shownStatusAt({ availabilityStatus: 'live', lastChecked: '2026-12-16' }, NOW), 'unknown', 'stale live result (8 days) shown as unknown, never live');
eq(shownStatusAt({ availabilityStatus: 'live', lastChecked: null }, NOW), 'unknown', 'never-checked camera is never shown live');
eq(shownStatusAt({ availabilityStatus: 'offline', lastChecked: '2026-11-01' }, NOW), 'offline', 'old offline result keeps its dated status');

// ---- 6. Real data: freshness is visible, never invented ----
const real = JSON.parse(readFileSync(join(ROOT, 'src/data/cameras.json'), 'utf8')).filter((c) => c.listed);
ok(real.every((c) => !c.lastChecked || /^\d{4}-\d{2}-\d{2}$/.test(c.lastChecked)), 'every lastChecked is a date');
ok(real.every((c) => !c.lastChecked || c.lastChecked <= new Date().toISOString().slice(0, 10)), 'no lastChecked in the future');
ok(real.filter((c) => c.embeddingPermission !== 'allowed').every((c) => c.availabilityStatus !== 'live' || c.sourceUrl), 'non-embeddable cameras keep a source link');

if (fails.length) { console.error(fails.map((f) => `  ✗ ${f}`).join('\n')); console.error(`\nCamera check tests failed: ${fails.length}`); process.exit(1); }
console.log('Camera check tests passed: classification (live, ended, scheduled, private, deleted, bot check, 429, 5xx), retries, replacement rules, runner failure handling (check failure, mass flip, forbidden change, bad JSON, overlap, publish switch).');
