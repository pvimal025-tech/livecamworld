// Classifies every camera for the content-quality recovery and writes
// docs/cameras/inventory-classification.csv plus a summary on stdout.
//   node scripts/classify-inventory.mjs
// Uses the same criteria as the ad rules and build checks (src/lib/quality.ts). Classes (project standards, not
// Google thresholds):
//   removed             listed: false (no page; a redirectTo camera answers 301)
//   unavailable         offline at the last check
//   needs-verification  not verified, or embedding not allowed
//   human-review        named in docs/cameras/human-review.json (research could not be completed honestly)
//   repetitive-text     a distinct view whose text largely repeats a sibling page from the same channel
//   verified-useful     verified and live, and no content issue in src/lib/quality.ts
//   needs-content       verified and live, with the content issues listed in the "issues" column
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { contentIssues, repetitiveText, sourceEvidence, specificObservations } from '../src/lib/quality.ts';

const root = new URL('../', import.meta.url);
const cams = JSON.parse(readFileSync(new URL('src/data/cameras.json', root), 'utf8'));
const reviewFile = new URL('docs/cameras/human-review.json', root);
const human = existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile, 'utf8')).cameras ?? {} : {};
const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };
const words = (s) => s.split(/\s+/).filter(Boolean).length;

const classify = (c, issues) => {
  if (!c.listed) return ['removed', c.redirectTo ? `unlisted; 301 to ${c.redirectTo}` : 'unlisted; page returns 404'];
  if (c.availabilityStatus === 'offline') return ['unavailable', 'offline at the last check'];
  if (c.verificationStatus !== 'verified' || c.embeddingPermission !== 'allowed') return ['needs-verification', c.embeddingPermission !== 'allowed' ? 'embedding not allowed' : 'publisher or view not verified'];
  if (human[c.id]) return ['human-review', human[c.id]];
  if (ctx.repetitive.has(c.id)) return ['repetitive-text', `distinct stream, but its text largely repeats ${ctx.repetitive.get(c.id)}`];
  if (!issues.length) return ['verified-useful', `reviewed ${c.editorialReviewedAt}; sources: ${sourceEvidence(c)}`];
  return ['needs-content', issues.join('; ')];
};
const rows = cams.map((c) => {
  const issues = contentIssues(c, ctx);
  const [k, why] = classify(c, issues);
  return { id: c.id, class: k, words: words(c.description), sources: sourceEvidence(c), specific: specificObservations(c).length, tips: (c.viewingTips ?? []).length, located: !!c.locationVerified, reviewed: c.editorialReviewedAt ?? '', status: c.availabilityStatus, why };
});
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
writeFileSync(new URL('docs/cameras/inventory-classification.csv', root),
  ['id,class,descriptionWords,sourceEvidence,specificObservations,viewingTips,positionVerified,editorialReviewedAt,availability,reason',
    ...rows.map((r) => [r.id, r.class, r.words, r.sources, r.specific, r.tips, r.located, r.reviewed, r.status, r.why].map(esc).join(','))].join('\n') + '\n');
const count = {}; for (const r of rows) count[r.class] = (count[r.class] ?? 0) + 1;
console.log(`Classified ${rows.length} cameras:`, JSON.stringify(count));
const nc = rows.filter((r) => r.class === 'needs-content');
const tally = {}; for (const r of nc) for (const i of r.why.split('; ')) { const k = i.replace(/\s*\(.*\)$/, ''); tally[k] = (tally[k] ?? 0) + 1; }
console.log('needs-content issues:', JSON.stringify(tally));
console.log(`needs-content with descriptions under 60 words: ${nc.filter((r) => r.words < 60).length}`);
