// Classifies every camera for the content-quality recovery and writes three files:
//   docs/cameras/inventory-classification.csv  one row per camera: class, every separate state, reasons
//   docs/cameras/permissions-audit.csv         operator, embedding, owner terms, attribution, open questions
//   docs/cameras/moderation-queue.json         streams no person has watched yet, highest priority first
//   node scripts/classify-inventory.mjs   (npm run classify:inventory)
// Uses the same criteria as the ad rules and build checks (src/lib/quality.ts). Classes (project standards, not
// Google thresholds):
//   removed             listed: false (no page; a redirectTo camera answers 301)
//   unavailable         offline at the last check
//   needs-verification  not verified, or embedding not allowed
//   human-review        named in docs/cameras/human-review.json (research could not be completed honestly)
//   repetitive-text     a distinct view whose text largely repeats a sibling page from the same channel
//   verified-useful     verified and live, and no content issue (content-ready; ads still need a person's review)
//   needs-content       verified and live, with the content issues listed in the "issues" column
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { contentIssues, repetitiveText, sourceEvidence, specificObservations, cameraStates, usageTerms } from '../src/lib/quality.ts';
import { cameraSearchEligible } from '../src/lib/indexing.ts';

const root = new URL('../', import.meta.url);
const today = new Date().toISOString().slice(0, 10);
const cams = JSON.parse(readFileSync(new URL('src/data/cameras.json', root), 'utf8'));
const reviewFile = new URL('docs/cameras/human-review.json', root);
const human = existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile, 'utf8')).cameras ?? {} : {};
const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = (head, rows) => [head.join(','), ...rows.map((r) => head.map((h) => esc(r[h])).join(','))].join('\n') + '\n';

const classify = (c, issues) => {
  if (!c.listed) return ['removed', c.redirectTo ? `unlisted; 301 to ${c.redirectTo}` : 'unlisted; page returns 404'];
  if (c.availabilityStatus === 'offline') return ['unavailable', 'offline at the last check'];
  if (c.verificationStatus !== 'verified' || c.embeddingPermission !== 'allowed') return ['needs-verification', c.embeddingPermission !== 'allowed' ? 'embedding not allowed' : 'publisher or view not verified'];
  if (human[c.id]) return ['human-review', human[c.id]];
  if (ctx.repetitive.has(c.id)) return ['repetitive-text', `distinct stream, but its text largely repeats ${ctx.repetitive.get(c.id)}`];
  if (!issues.length) return ['verified-useful', `content-ready; sources: ${sourceEvidence(c)}`];
  return ['needs-content', issues.join('; ')];
};

// Visual moderation: no stream has been watched by a person for this purpose. Priority says where a look matters most:
// views where people are the main subject (streets, nightlife, beaches, pools, venues) before empty landscapes.
const PEOPLE = /kabukicho|susukino|dotonbori|nightlife|night-?life|bar\b|club|pub\b|pool|spa\b|sauna|onsen|beach|playa|praia|plage|spiaggia|street|soi-|crossing|square|plaza|market|boardwalk|promenade|shibuya|times-square|bourbon/i;
const LOW = new Set(['wildlife', 'nature', 'mountains', 'weather-views', 'volcanoes', 'space']);
const moderation = (c) => {
  const text = `${c.id} ${c.name} ${c.category}`;
  if (/kabukicho|susukino|red-light/i.test(text)) return ['high', 'entertainment district described as a red-light area; check that no individual is singled out or filmed in a private setting'];
  if (PEOPLE.test(text) || ['beaches', 'city-views', 'tourist-attractions'].includes(c.category)) return ['high', 'people are a main subject of the view'];
  if (LOW.has(c.category)) return ['low', 'landscape or animal view; people incidental'];
  return ['medium', 'public infrastructure view (traffic, rail, harbour, airport, resort); people incidental'];
};

const rows = [], perms = [], queue = [];
for (const c of cams) {
  const issues = contentIssues(c, ctx);
  const [k, why] = classify(c, issues);
  const s = cameraStates(c, ctx, { indexable: cameraSearchEligible(c), today });
  rows.push({ id: c.id, class: k, published: s.published, indexable: s.indexable, functional: s.functional, factsSourced: s.factsSourced,
    aiResearched: s.aiResearched, humanReviewed: s.humanReviewed, moderationCleared: s.moderationCleared, usageTermsClear: s.usageTermsClear,
    operatorConsent: s.operatorConsent, contentReady: s.contentReady, adEligible: s.adEligible,
    descriptionWords: words(c.description), sourceEvidence: sourceEvidence(c), specificObservations: specificObservations(c).length,
    viewingTips: (c.viewingTips ?? []).length, positionVerified: !!c.locationVerified, editorialReviewedAt: c.editorialReviewedAt ?? '',
    humanReviewDate: c.humanReview?.date ?? '', availability: c.availabilityStatus, lastChecked: c.lastChecked ?? '', reason: why });
  if (!c.listed) continue;
  const terms = usageTerms(c);
  const open = [
    'operator consent not requested (embedding relies on the owner\'s YouTube embed setting)',
    ...(terms === 'restriction-noted' ? ['owner states usage terms: a person should read them against this use'] : []),
    ...(terms === 'not-scanned' ? ['owner description not yet scanned for usage terms'] : []),
    ...(c.embeddingPermission !== 'allowed' ? ['embedding disabled by the owner: page links to YouTube only'] : []),
    ...(c.embedHold ? ['embed on hold by us: page links to YouTube only until the owner confirms'] : []),
  ];
  const [prio, mwhy] = moderation(c);
  const mod = c.humanReview?.moderation ?? 'not-checked';
  perms.push({ id: c.id, operator: c.sourceName, channelId: c.channelId ?? '', source: c.sourceUrl, embedding: c.embedHold ? 'on hold (link only)' : c.embeddingPermission,
    usageTerms: terms, attribution: `operator named on page and linked to its stream (${c.sourceName})`, operatorConsent: 'not requested',
    moderation: mod, openQuestions: open.join('; ') });
  if (mod !== 'cleared') queue.push({ id: c.id, url: `https://globelivecams.com/camera/${c.id}/`, stream: c.sourceUrl, operator: c.sourceName,
    category: c.category, priority: prio, reason: mwhy, status: mod === 'concern' ? 'concern raised' : 'not visually inspected' });
}
writeFileSync(new URL('docs/cameras/inventory-classification.csv', root), csv(Object.keys(rows[0]), rows));
writeFileSync(new URL('docs/cameras/permissions-audit.csv', root), csv(Object.keys(perms[0]), perms));
const order = { high: 0, medium: 1, low: 2 };
queue.sort((a, b) => order[a.priority] - order[b.priority] || a.id.localeCompare(b.id));
writeFileSync(new URL('docs/cameras/moderation-queue.json', root), JSON.stringify({
  generated: today,
  note: 'Streams that no person has watched to confirm they are appropriate (no private spaces, no individual singled out, nothing adult or distressing). Automated checks read only titles, descriptions and categories, which cannot establish this. A person clears a stream through the review tool (moderation: cleared).',
  counts: Object.fromEntries(['high', 'medium', 'low'].map((p) => [p, queue.filter((q) => q.priority === p).length])),
  cameras: queue,
}, null, 2) + '\n');

const count = {}; for (const r of rows) count[r.class] = (count[r.class] ?? 0) + 1;
console.log(`Classified ${rows.length} cameras:`, JSON.stringify(count));
const pub = rows.filter((r) => r.published === true);
const st = Object.fromEntries(['indexable', 'functional', 'factsSourced', 'aiResearched', 'humanReviewed', 'moderationCleared', 'usageTermsClear', 'operatorConsent', 'contentReady', 'adEligible'].map((k) => [k, pub.filter((r) => r[k] === true).length]));
console.log(`States of ${pub.length} published cameras:`, JSON.stringify(st));
const nc = rows.filter((r) => r.class === 'needs-content');
const tally = {}; for (const r of nc) for (const i of r.reason.split('; ')) { const k = i.replace(/\s*\(.*\)$/, ''); tally[k] = (tally[k] ?? 0) + 1; }
console.log('needs-content issues:', JSON.stringify(tally));
const terms = {}; for (const p of perms) terms[p.usageTerms] = (terms[p.usageTerms] ?? 0) + 1;
console.log('usage terms:', JSON.stringify(terms), '| moderation queue:', JSON.stringify(Object.fromEntries(['high', 'medium', 'low'].map((p) => [p, queue.filter((q) => q.priority === p).length]))));
