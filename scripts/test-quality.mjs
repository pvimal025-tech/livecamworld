// Behavioural tests of the quality states (src/lib/quality.ts): each state must follow from its own evidence only.
import assert from 'node:assert/strict';
import { cameraStates, contentIssues, sourceEvidence, usageTerms, repetitiveText } from '../src/lib/quality.ts';

const ctx = { humanReview: new Set(), repetitive: new Map() };
const today = '2027-01-05';
const base = {
  id: 'x', listed: true, category: 'beach', citySlug: 'c', latitude: 1, longitude: 1, channelId: 'UC1',
  description: Array(60).fill('word').join(' '), whatYouCanSee: ['The lighthouse at the harbour mouth'],
  sources: [{ title: 'Owner', url: 'https://www.youtube.com/watch?v=a' }, { title: 'Gov', url: 'https://www.nps.gov/x' }],
  editorialReviewedAt: '2026-12-28', locationVerified: true, availabilityStatus: 'live', embeddingPermission: 'allowed',
  verificationStatus: 'verified', lastChecked: '2027-01-04', notes: 'Owner description checked: no reuse ban.', humanReview: null,
};
const approved = { decision: 'approved', date: '2027-01-03', reviewer: 'Owner', moderation: 'cleared' };
const s = (c, o = {}) => cameraStates({ ...base, ...c }, ctx, { indexable: true, today, ...o });

// AI research alone never counts as human review, and never makes a page ad-eligible.
assert.equal(s({}).aiResearched, true);
assert.equal(s({}).humanReviewed, false);
assert.equal(s({}).contentReady, true);
assert.equal(s({}).adEligible, false, 'content-ready but not human-reviewed must not be ad-eligible');
assert.equal(s({ humanReview: approved }).adEligible, true);

// A human review must be an approval, dated, not in the future, with a reviewer.
for (const bad of [{ ...approved, decision: 'corrections' }, { ...approved, decision: 'rejected' }, { ...approved, date: '2027-02-01' },
  { ...approved, reviewer: '' }, { ...approved, date: 'soon' }]) assert.equal(s({ humanReview: bad }).humanReviewed, false, JSON.stringify(bad));

// Moderation needs a person to have watched the stream.
assert.equal(s({ humanReview: { ...approved, moderation: 'not-checked' } }).moderationCleared, false);
assert.equal(s({ humanReview: { ...approved, moderation: 'concern' } }).adEligible, false);

// Each technical, permission and indexing condition independently blocks ads.
for (const [c, o] of [[{ availabilityStatus: 'offline' }], [{ lastChecked: '2026-12-20' }], [{ embeddingPermission: 'unknown' }],
  [{ verificationStatus: 'unverified' }], [{ listed: false }], [{}, { indexable: false }], [{ notes: 'Owner: reproduction prohibited without permission.' }],
  [{ notes: '' }], [{ locationVerified: false }]]) assert.equal(s({ ...c, humanReview: approved }, o).adEligible, false, JSON.stringify([c, o]));

// Operator consent is never assumed.
assert.equal(s({ humanReview: approved }).operatorConsent, false);

// Usage terms.
assert.equal(usageTerms({ notes: 'Asks TV producers to apply for footage.' }), 'broadcast-only');
assert.equal(usageTerms({ notes: 'Owner allows reuse if the copyright holder is named.' }), 'conditions-met');
assert.equal(usageTerms({ notes: 'Duplication and distribution prohibited without permission.' }), 'restriction-noted');
// Terms that only concern broadcasters or require a credit we give do not block; a restriction or an embed hold does.
assert.equal(s({ humanReview: approved, notes: 'Asks TV producers to apply for footage.' }).adEligible, true);
assert.equal(s({ humanReview: approved, embedHold: 'owner terms unresolved' }).adEligible, false);
assert.equal(s({ humanReview: approved, embedHold: 'owner terms unresolved' }).usageTermsClear, false);
assert.equal(usageTerms({ notes: 'no reuse ban' }), 'none-found');
assert.equal(usageTerms({}), 'not-scanned');

// Source evidence: YouTube does not count; one ordinary site is not enough; government or listed operator is.
assert.equal(sourceEvidence({ sources: [{ url: 'https://youtube.com/watch?v=1' }] }), 'none');
assert.equal(sourceEvidence({ sources: [{ url: 'https://example.com/a' }] }), 'single');
assert.equal(sourceEvidence({ sources: [{ url: 'https://www.towerbridge.org.uk/' }] }), 'authoritative-primary');
assert.equal(sourceEvidence({ sources: [{ url: 'https://a.com/' }, { url: 'https://b.org/' }] }), 'independent');
assert.equal(sourceEvidence({ sources: [{ url: 'https://a.com/1' }, { url: 'https://www.a.com/2' }] }), 'single', 'two pages of one site are one source');

// Content issues: stock phrases only, near-empty text, repeated text.
assert.ok(contentIssues({ ...base, whatYouCanSee: ['Weather', 'Boats'] }, ctx).includes('names nothing specific to see'));
assert.ok(contentIssues({ ...base, description: 'Short text.' }, ctx).some((i) => i.startsWith('near-empty')));
const twin = { ...base, id: 'y' };
const rep = repetitiveText([base, twin]);
assert.equal(rep.get('y'), 'x');
assert.ok(contentIssues(twin, { ...ctx, repetitive: rep }).some((i) => i.startsWith('text largely repeats')));
assert.equal(repetitiveText([base, { ...twin, latitude: 1.01 }]).size, 0, 'views over 150 m apart are not repetitive');

console.log('quality states: all behavioural tests passed');
