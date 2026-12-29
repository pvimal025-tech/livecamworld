// Behavioural tests of the Search Console queue (scripts/gsc-priority.mjs) against a fixture export.
import assert from 'node:assert/strict';
import { buildQueue, metric, cameraIdOf } from './gsc-priority.mjs';

const good = { id: 'good', listed: true, category: 'beach', citySlug: 'c', latitude: 1, longitude: 1, channelId: 'A', availabilityStatus: 'live',
  description: Array(60).fill('w').join(' '), whatYouCanSee: ['The pier head'], sources: [{ title: 't', url: 'https://www.nps.gov/x' }],
  editorialReviewedAt: '2026-12-28', locationVerified: true };
const thin = { ...good, id: 'thin', latitude: 5, editorialReviewedAt: null, sources: [] };
const off = { ...good, id: 'off', latitude: 9, availabilityStatus: 'offline' };
const gone = { ...good, id: 'gone', listed: false, redirectTo: 'good' };
const ctx = { humanReview: new Set(), repetitive: new Map() };
const csv = '\uFEFFTop pages,Clicks,Impressions,CTR,Position\r\n'
  + 'https://globelivecams.com/camera/good/,10,1000,1%,5.0\r\n'
  + 'http://www.globelivecams.com/camera/good,5,1000,0.5%,7\r\n'          // variant of the same page: merged
  + 'https://globelivecams.com/camera/thin/?utm=x#top,1,100,1%,30\r\n'
  + 'https://globelivecams.com/camera/off/,0,,,\r\n'                        // metrics missing
  + 'https://globelivecams.com/camera/gone/,2,50,4%,12\r\n'
  + '/camera/unknown-cam/,"1,000","2,000",50%,3\r\n'
  + 'https://globelivecams.com/cities/tokyo/,3,300,1%,8\r\n';
const { queue, other } = buildQueue(csv, [good, thin, off, gone], ctx);
const q = Object.fromEntries(queue.map((x) => [x.id, x]));

assert.equal(metric('1.5%'), 1.5); assert.equal(metric(''), null); assert.equal(metric('-'), null); assert.equal(metric('1,234'), 1234);
assert.equal(cameraIdOf('http://www.globelivecams.com/camera/Abc'), 'abc');
assert.equal(cameraIdOf('https://globelivecams.com/cities/x/'), null);

// Duplicate rows merged: sums, impression-weighted position, CTR recomputed from the sums.
assert.equal(q.good.rows, 2); assert.equal(q.good.clicks, 15); assert.equal(q.good.impressions, 2000);
assert.equal(q.good.position, 6); assert.equal(q.good.ctr, 0.75);
assert.equal(q.good.classification, 'content-ready'); assert.equal(q.good.gap, 1, 'top-20 position with CTR under 2% is a title/description gap');

// Missing metrics are not invented.
assert.equal(q.off.impressions, null); assert.equal(q.off.clicks, 0); assert.equal(q.off.position, null); assert.equal(q.off.priority, 0);
assert.equal(q.off.classification, 'unavailable');

assert.equal(q.thin.classification, 'needs-content'); assert.equal(q.thin.gap, 3);
assert.equal(q.gone.classification, 'redirected'); assert.equal(q.gone.gap, 0);
assert.equal(q['unknown-cam'].classification, 'unmatched'); assert.equal(q['unknown-cam'].impressions, 2000);
assert.deepEqual(other.map((o) => o.url), ['https://globelivecams.com/cities/tokyo/']);

// Ranking: demand times gap; the unmatched high-impression URL and the thin page come before monitored pages.
assert.deepEqual(queue.map((x) => x.id).slice(0, 2), ['unknown-cam', 'thin']);
assert.ok(q.thin.priority > q.good.priority);

assert.ok(buildQueue('Foo,Bar\n1,2\n', [], ctx).headerError, 'unknown header is reported, not guessed');
console.log('gsc priority: all behavioural tests passed');
