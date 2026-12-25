// Regression tests for the distinction between editorial eligibility and precise location verification.
// Node 24 runs the pure TypeScript policy directly, without Astro or network access.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cameraSearchEligible, hasEditorialReview } from '../src/lib/indexing.ts';
const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url)));
const sample = cams.find(c => hasEditorialReview(c));
assert(sample, 'expected an existing editorially reviewed listing');
assert(cameraSearchEligible(sample));
assert(!sample.locationVerified, 'editorial review must not invent a verified position');
for (const patch of [
  { listed: false }, { verificationStatus: 'failed' }, { editorialReviewedAt: null },
  { sourceUrl: 'https://example.com/' }, { channelId: '' }, { description: '' },
  { embeddingPermission: 'not-allowed' }, { availabilityStatus: 'unknown' }, { lastChecked: null },
]) assert(!cameraSearchEligible({...sample, ...patch}), JSON.stringify(patch));
assert(cameraSearchEligible({...sample, availabilityStatus: 'offline'}), 'offline directory pages remain useful');
for (const c of cams) {
  if (c.editorialReviewedAt && c.verificationStatus === 'unverified') {
    assert(hasEditorialReview(c), `invalid editorial review: ${c.id}`);
    assert(c.editorialReviewedAt >= c.addedDate, `review before listing: ${c.id}`);
    assert(c.editorialReviewedAt <= new Date().toISOString().slice(0, 10), `review in future: ${c.id}`);
    assert(!c.locationVerified && c.latitude === null && c.longitude === null, `reviewed location certainty changed: ${c.id}`);
  }
}
console.log('Editorial indexing policy tests passed.');
