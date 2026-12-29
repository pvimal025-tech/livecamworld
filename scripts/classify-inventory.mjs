// Classifies every camera for the content-quality recovery and writes
// docs/cameras/inventory-classification.csv plus a summary on stdout.
//   node scripts/classify-inventory.mjs
// Classes (project standards, not Google thresholds):
//   removed             listed: false (page returns 404)
//   unavailable         offline at the last check
//   needs-verification  not verified, or embedding not allowed
//   human-review        named in docs/cameras/human-review.json (research could not be completed honestly)
//   repetitive-text     same channel, city and category, within 150 m and with similar text: a distinct view whose page
//                       repeats another's wording (true duplicates, the same video or name, are rejected by validate-data)
//   verified-useful     verified, live, editorially reviewed with at least one independent source
//   needs-content       verified and live, but not yet reviewed against independent sources
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const cams = JSON.parse(readFileSync(new URL('src/data/cameras.json', root), 'utf8'));
const reviewFile = new URL('docs/cameras/human-review.json', root);
const human = existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile, 'utf8')).cameras ?? {} : {};
const words = (c) => `${c.description} ${(c.whatYouCanSee ?? []).join(' ')} ${(c.viewingTips ?? []).join(' ')}`.split(/\s+/).filter(Boolean).length;
const dist = (a, b) => {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const dupOf = new Map();
const listed = cams.filter((c) => c.listed);
for (const a of listed) for (const b of listed) {
  if (a.id >= b.id || a.channelId !== b.channelId || a.citySlug !== b.citySlug || a.category !== b.category) continue;
  if (a.latitude == null || b.latitude == null || dist(a, b) > 150) continue;
  // Many operators run several real angles from one resort with shared approximate coordinates: flag a pair only when
  // the texts are also alike (word-set Jaccard >= 0.5), i.e. the pages may not tell the visitor how the views differ.
  const set = (s) => new Set(s.toLowerCase().match(/[a-z\u00c0-\u024f]{3,}/g) ?? []);
  const A = set(`${a.description} ${(a.whatYouCanSee ?? []).join(' ')}`), B = set(`${b.description} ${(b.whatYouCanSee ?? []).join(' ')}`);
  const inter = [...A].filter((w) => B.has(w)).length;
  if (inter / (A.size + B.size - inter || 1) < 0.5) continue;
  dupOf.set(b.id, a.id);
}
const classify = (c) => {
  if (!c.listed) return ['removed', 'unlisted; page returns 404'];
  if (c.availabilityStatus === 'offline') return ['unavailable', 'offline at the last check'];
  if (c.verificationStatus !== 'verified' || c.embeddingPermission !== 'allowed') return ['needs-verification', c.embeddingPermission !== 'allowed' ? 'embedding not allowed' : 'publisher or view not verified'];
  if (human[c.id]) return ['human-review', human[c.id]];
  if (dupOf.has(c.id)) return ['repetitive-text', `distinct stream, but its text largely repeats ${dupOf.get(c.id)}`];
  if (c.editorialReviewedAt && (c.sources?.length ?? 0) >= 2) return ['verified-useful', `reviewed ${c.editorialReviewedAt}, ${c.sources.length} sources`];
  return ['needs-content', `${words(c)} words, not yet reviewed against independent sources`];
};
const rows = cams.map((c) => { const [k, why] = classify(c); return { id: c.id, class: k, words: words(c), sources: c.sources?.length ?? 0, reviewed: c.editorialReviewedAt ?? '', status: c.availabilityStatus, why }; });
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
writeFileSync(new URL('docs/cameras/inventory-classification.csv', root),
  ['id,class,words,sources,editorialReviewedAt,availability,reason', ...rows.map((r) => [r.id, r.class, r.words, r.sources, r.reviewed, r.status, r.why].map(esc).join(','))].join('\n') + '\n');
const count = {}; for (const r of rows) count[r.class] = (count[r.class] ?? 0) + 1;
console.log(`Classified ${rows.length} cameras:`, JSON.stringify(count));
const thin = rows.filter((r) => r.class === 'needs-content' && r.words < 60).length;
console.log(`needs-content under 60 words: ${thin}`);
