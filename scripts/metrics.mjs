// Project metrics from the data, with the same criteria as the build (src/lib/quality.ts, src/lib/indexing.ts) and the
// same 7-day freshness rule (src/lib/freshness.mjs). Read-only. node scripts/metrics.mjs [--json] [--today YYYY-MM-DD]
import { readFileSync, existsSync } from 'node:fs';
import { cameraStates, contentIssues, repetitiveText, sourceEvidence } from '../src/lib/quality.ts';
import { cameraSearchEligible } from '../src/lib/indexing.ts';
import { shownStatusAt } from '../src/lib/freshness.mjs';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const today = args.includes('--today') ? args[args.indexOf('--today') + 1] : new Date().toISOString().slice(0, 10);
const now = Date.parse(`${today}T12:00:00Z`);
const load = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const cams = load('src/data/cameras.json');
const cities = load('src/data/cities.json');
const hrFile = new URL('docs/cameras/human-review.json', root);
const human = existsSync(hrFile) ? load('docs/cameras/human-review.json').cameras ?? {} : {};
const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };

const pub = cams.filter((c) => c.listed !== false);
const st = pub.map((c) => ({ c, s: cameraStates(c, ctx, { indexable: cameraSearchEligible(c), today }) }));
const count = (f) => st.filter(f).length;
const byCity = new Map();
for (const c of pub) { const k = `${c.countryCode}/${c.citySlug}`; byCity.set(k, [...(byCity.get(k) ?? []), c]); }
const single = [...byCity.values()].filter((l) => l.length === 1);
const checkDates = {};
for (const c of pub) checkDates[c.lastChecked ?? 'never'] = (checkDates[c.lastChecked ?? 'never'] ?? 0) + 1;

const m = {
  today,
  cameraRecords: cams.length,
  published: pub.length,
  indexableCameraPages: count((x) => x.s.indexable),
  verifiedPublished: pub.filter((c) => c.verificationStatus === 'verified').length,
  countries: new Set(pub.map((c) => c.countryCode)).size,
  citiesWithCameras: byCity.size,
  liveAtLastCheck: pub.filter((c) => c.availabilityStatus === 'live').length,
  offlineAtLastCheck: pub.filter((c) => c.availabilityStatus === 'offline').length,
  liveAndFreshToday: pub.filter((c) => shownStatusAt(c, now) === 'live').length,
  checkDates,
  singleCameraCities: single.length,
  citiesWhoseOnlyCameraIsOffline: single.filter((l) => l[0].availabilityStatus === 'offline').length,
  aiResearched: count((x) => x.s.aiResearched),
  factsSourced: count((x) => x.s.factsSourced),
  sourceEvidence: pub.reduce((o, c) => { const e = sourceEvidence(c); o[e] = (o[e] ?? 0) + 1; return o; }, {}),
  contentReady: count((x) => x.s.contentReady),
  noSourceBeyondOwner: pub.filter((c) => sourceEvidence(c) === 'none').length,
  notEditoriallyResearched: pub.filter((c) => !c.editorialReviewedAt).length,
  humanApproved: count((x) => x.s.humanReviewed),
  moderationCleared: count((x) => x.s.moderationCleared),
  adEligible: count((x) => x.s.adEligible),
  openHumanReviewBlockers: Object.keys(human).length,
  topContentIssues: Object.entries(pub.flatMap((c) => contentIssues(c, ctx).map((i) => i.replace(/\(.*\)|repeats .*/, '').trim())).reduce((o, i) => ((o[i] = (o[i] ?? 0) + 1), o), {})).sort((a, b) => b[1] - a[1]),
};
if (args.includes('--json')) console.log(JSON.stringify(m, null, 2));
else for (const [k, v] of Object.entries(m)) console.log(`${k.padEnd(32)} ${typeof v === 'object' ? JSON.stringify(v) : v}`);
