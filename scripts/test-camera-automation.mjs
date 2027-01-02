// Tests for the daily camera automation decisions: scripts/camera-pr-guard.mjs (may a check PR merge without a person?)
// and scripts/check-freshness.mjs (has the daily check stopped reaching the site?). Pure functions, no network.
import { guardCameraChange } from './camera-pr-guard.mjs';
import { freshness } from './check-freshness.mjs';

const fails = [];
const check = (cond, msg) => { if (!cond) fails.push(msg); };
const TODAY = '2027-01-03';
const FILES = ['src/data/cameras.json', 'docs/cameras/review-queue.json'];
const base = Array.from({ length: 100 }, (_, i) => ({
  id: `cam-${i}`, name: `Cam ${i}`, listed: true, verificationStatus: 'verified', youtubeVideoId: `vid${String(i).padStart(8, '0')}`,
  sourceUrl: `https://www.youtube.com/watch?v=vid${i}`, embeddingPermission: 'allowed', availabilityStatus: 'live', lastChecked: '2027-01-02',
  statusChangedAt: '2026-12-30', uploadDate: '2026-12-01T00:00:00Z', channelId: 'UCx', description: 'text',
}));
const clone = () => base.map((c) => ({ ...c }));
const checkedAll = (list) => list.map((c) => ({ ...c, lastChecked: TODAY }));
const guard = (after, files = FILES, before = base) => guardCameraChange(before, after, files, TODAY);

// Routine run: every camera checked today, three went offline, one came back.
let a = checkedAll(clone());
a[1].availabilityStatus = 'offline'; a[1].statusChangedAt = TODAY; a[2].availabilityStatus = 'offline'; a[3].availabilityStatus = 'offline';
a[4].streamTitle = 'new title'; a[5].liveStartDate = '2027-01-03T01:00:00Z';
let r = guard(a);
check(r.ok, `routine run should merge: ${r.reasons.join('; ')}`);
check(r.stats.coverage === 100 && r.stats.newlyOffline === 3, `routine stats wrong: ${JSON.stringify(r.stats)}`);

// Embedding withdrawn: allowed automatically (it removes a video); embedding newly allowed: a person decides.
a = checkedAll(clone()); a[7].embeddingPermission = 'not-allowed';
check(guard(a).ok, 'embedding withdrawn should merge');
const b2 = clone(); b2[8].embeddingPermission = 'not-allowed';
a = checkedAll(b2.map((c) => ({ ...c }))); a[8].embeddingPermission = 'allowed';
check(!guardCameraChange(b2, a, FILES, TODAY).ok, 'newly allowed embedding must need review');

// Missing upload date / channel filled in: fine. Existing ones changed: review.
const b3 = clone(); b3[9].uploadDate = null; delete b3[10].channelId;
a = checkedAll(b3.map((c) => ({ ...c }))); a[9].uploadDate = '2027-01-01T00:00:00Z'; a[10].channelId = 'UCy';
check(guardCameraChange(b3, a, FILES, TODAY).ok, 'filling an empty uploadDate/channelId should merge');
a = checkedAll(clone()); a[11].channelId = 'UCother';
check(!guard(a).ok, 'a changed channel must need review');

// New sources, content, listing and verification changes: never automatic.
for (const [k, v] of [['youtubeVideoId', 'newvideo123'], ['sourceUrl', 'https://example.com'], ['listed', false], ['verificationStatus', 'unverified'], ['description', 'new text'], ['name', 'Other']]) {
  a = checkedAll(clone()); a[12][k] = v;
  check(!guard(a).ok, `${k} change must need review`);
}
a = checkedAll(clone()); a.push({ ...base[0], id: 'new-cam' });
check(!guard(a).ok, 'an added camera must need review');
a = checkedAll(clone()); [a[0], a[1]] = [a[1], a[0]];
check(!guard(a).ok, 'reordered cameras must need review');

// Other files: never automatic.
a = checkedAll(clone());
check(!guard(a, [...FILES, 'src/lib/data.ts']).ok, 'a code change in the PR must need review');
check(!guard(a, ['.github/workflows/check-cameras.yml', 'src/data/cameras.json']).ok, 'a workflow change must need review');
check(!guard(clone(), ['docs/cameras/review-queue.json']).ok, 'a PR without a cameras.json change must not merge');

// Dates: no future date, no date going back, nothing that is not a date.
for (const d of ['2027-01-04', '2026-12-01', 'yesterday']) {
  a = checkedAll(clone()); a[13].lastChecked = d;
  check(!guard(a).ok, `check date "${d}" must need review`);
}

// Partial run (like 2 January, when 2 cameras were rechecked): not a full-directory check, so review.
a = clone(); a[0].lastChecked = TODAY; a[1].lastChecked = TODAY;
r = guard(a);
check(!r.ok && r.reasons.some((x) => /were checked today/.test(x)), `partial run must need review: ${r.reasons.join('; ')}`);
a = checkedAll(clone()); for (let i = 0; i < 11; i++) a[i].lastChecked = '2027-01-02';
check(!guard(a).ok, '89 % coverage must need review');
a = checkedAll(clone()); for (let i = 0; i < 10; i++) a[i].lastChecked = '2027-01-02';
check(guard(a).ok, '90 % coverage should merge');

// Anomaly: more than max(5, 5 %) of live cameras going offline at once.
a = checkedAll(clone()); for (let i = 0; i < 6; i++) a[i].availabilityStatus = 'offline';
r = guard(a);
check(!r.ok && r.reasons.some((x) => /turned offline/.test(x)), 'six of 100 going offline must need review');
a = checkedAll(clone()); for (let i = 0; i < 5; i++) a[i].availabilityStatus = 'offline';
check(guard(a).ok, 'five of 100 going offline should merge');

// Mass change in the other direction (offline -> live) or of embedding: more than max(10, 5 %) needs review.
const b5 = clone(); for (let i = 0; i < 20; i++) b5[i].availabilityStatus = 'offline';
a = b5.map((c) => ({ ...c, lastChecked: TODAY })); for (let i = 0; i < 11; i++) a[i].availabilityStatus = 'live';
r = guardCameraChange(b5, a, FILES, TODAY);
check(!r.ok && r.reasons.some((x) => /changed status or embedding/.test(x)), `eleven cameras coming back at once must need review: ${r.reasons.join('; ')}`);
a = b5.map((c) => ({ ...c, lastChecked: TODAY })); for (let i = 0; i < 10; i++) a[i].availabilityStatus = 'live';
check(guardCameraChange(b5, a, FILES, TODAY).ok, 'ten cameras coming back should merge');
a = checkedAll(clone()); for (let i = 0; i < 11; i++) a[i].embeddingPermission = 'not-allowed';
check(!guard(a).ok, 'eleven embedding withdrawals at once must need review');

// Unlisted cameras do not count towards coverage.
const b4 = clone(); for (let i = 90; i < 100; i++) b4[i].listed = false;
a = b4.map((c) => ({ ...c, lastChecked: c.listed ? TODAY : c.lastChecked }));
check(guardCameraChange(b4, a, FILES, TODAY).ok, 'unchecked unlisted cameras should not block');

// Freshness alert.
const many = (d, n) => Array.from({ length: n }, () => d);
let f = freshness([...many('2027-01-03', 95), ...many('2026-12-29', 5)], TODAY);
check(f.ok, `fresh site flagged: ${f.problems.join('; ')}`);
f = freshness(many('2027-01-01', 100), TODAY);
check(f.ok, 'a full check 2 days ago is not stale yet (one failed day is tolerated)');
f = freshness(many('2026-12-31', 100), TODAY);
check(!f.ok && f.problems.some((x) => /newest camera check/.test(x)), 'newest check 3 days old must alert');
// The production state of 2 January, seen on 5 January: 2 fresh, 786 from 29-30 December.
f = freshness([...many('2027-01-02', 2), ...many('2026-12-30', 770), ...many('2026-12-29', 16)], '2027-01-05');
check(!f.ok && f.problems.some((x) => /more than 3 days ago/.test(x)), `a partial recheck must not hide a stale directory: ${JSON.stringify(f)}`);
f = freshness([...many('2027-01-03', 80), ...many(null, 20)], TODAY);
check(!f.ok, 'a fifth of cameras never checked must alert');

if (fails.length) { console.error(`Camera automation tests failed: ${fails.length}`); fails.forEach((x) => console.error(`  ✗ ${x}`)); process.exit(1); }
console.log('Camera automation tests passed: auto-merge guard (routine, sources, listing, files, dates, partial run, anomaly) and stale-check alert.');
