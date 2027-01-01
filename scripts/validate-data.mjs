// Checks the JSON database before every build. Fails the build on errors so bad data never ships.
import { readFileSync } from 'node:fs';
import { hasEditorialReview } from '../src/lib/indexing.ts';
const load = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const cameras = load('cameras.json');
const countries = load('countries.json');
const cities = load('cities.json');
const categories = load('categories.json');
const continents = load('continents.json');

const errors = [];
const stale = [];
const warnings = [];
const err = (id, m) => errors.push(`${id}: ${m}`);
const warn = (id, m) => warnings.push(`${id}: ${m}`);

const contSlugs = new Set(continents.map((c) => c.slug));
const countryCodes = new Set();
const countrySlugs = new Set();
for (const c of countries) {
  for (const k of ['code', 'isoNumeric', 'slug', 'name', 'continent', 'flag', 'intro']) if (!c[k]) err(c.code ?? '?', `country missing ${k}`);
  if (!contSlugs.has(c.continent)) err(c.code, `unknown continent ${c.continent}`);
  if (countryCodes.has(c.code)) err(c.code, 'duplicate country code');
  if (countrySlugs.has(c.slug)) err(c.code, 'duplicate country slug');
  countryCodes.add(c.code); countrySlugs.add(c.slug);
}
for (const c of cities) {
  if (!countryCodes.has(c.countryCode)) err(c.slug, `city country ${c.countryCode} not in countries.json`);
  if (typeof c.latitude !== 'number' || typeof c.longitude !== 'number') err(c.slug, 'city needs numeric latitude/longitude');
  if (!c.description) err(c.slug, 'city needs a description');
  // Researched viewing guide: dated, sourced over https, and no paragraph copied from another city or the description.
  if (c.guide) {
    const g = c.guide;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.researched ?? '')) err(c.slug, 'guide.researched must be a YYYY-MM-DD date');
    if (!Array.isArray(g.paragraphs) || !g.paragraphs.length || g.paragraphs.some((p) => typeof p !== 'string' || p.length < 60)) err(c.slug, 'guide needs paragraphs of at least 60 characters');
    if (!Array.isArray(g.sources) || !g.sources.length || g.sources.some((s) => !s.name || !/^https:\/\//.test(s.url ?? ''))) err(c.slug, 'guide needs at least one named https source');
    if (g.paragraphs?.includes(c.description)) err(c.slug, 'guide repeats the city description');
  }
}
{
  const seen = new Map();
  for (const c of cities) for (const p of c.guide?.paragraphs ?? []) {
    if (seen.has(p)) err(c.slug, `guide paragraph also used for ${seen.get(p)}`);
    seen.set(p, c.slug);
  }
}
const catSlugs = new Set(categories.map((c) => c.slug));
const ids = new Set();
const videoIds = new Map();
const STALE_DAYS = 14;
const km = (a, b) => {
  const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
  return 12742 * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2));
};
const ENUM = {
  embeddingPermission: ['allowed', 'not-allowed', 'unverified'],
  verificationStatus: ['verified', 'unverified', 'failed'],
  availabilityStatus: ['live', 'offline', 'unknown'],
};
for (const c of cameras) {
  const id = c.id ?? '(no id)';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id ?? '')) err(id, 'id must be lowercase letters, numbers and hyphens');
  if (ids.has(c.id)) err(id, 'duplicate id');
  ids.add(c.id);
  for (const k of ['name', 'countryCode', 'category', 'youtubeVideoId', 'description', 'sourceName', 'sourceUrl', 'addedDate']) if (!c[k]) err(id, `missing ${k}`);
  if (!/^[A-Za-z0-9_-]{11}$/.test(c.youtubeVideoId ?? '')) err(id, 'youtubeVideoId must be the 11-character YouTube ID');
  if (!countryCodes.has(c.countryCode)) err(id, `countryCode ${c.countryCode} not in countries.json`);
  if (c.citySlug && !cities.some((x) => x.slug === c.citySlug && x.countryCode === c.countryCode)) err(id, `citySlug ${c.citySlug} not in cities.json for ${c.countryCode}`);
  if (!catSlugs.has(c.category)) err(id, `unknown category ${c.category}`);
  for (const [k, vals] of Object.entries(ENUM)) if (!vals.includes(c[k])) err(id, `${k} must be one of ${vals.join(', ')}`);
  if (typeof c.locationVerified !== 'boolean') err(id, 'locationVerified must be true or false');
  if (typeof c.listed !== 'boolean') err(id, 'listed must be true or false');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.addedDate ?? '')) err(id, 'addedDate must be YYYY-MM-DD');
  if (c.locationVerified && (typeof c.latitude !== 'number' || typeof c.longitude !== 'number')) err(id, 'locationVerified is true but latitude/longitude are missing');
  if (typeof c.latitude === 'number' && (c.latitude < -90 || c.latitude > 90)) err(id, 'latitude out of range');
  if (typeof c.longitude === 'number' && (c.longitude < -180 || c.longitude > 180)) err(id, 'longitude out of range');
  if (videoIds.has(c.youtubeVideoId)) err(id, `same YouTube video as ${videoIds.get(c.youtubeVideoId)}`);
  videoIds.set(c.youtubeVideoId, id);
  if (!/^https:\/\//.test(c.sourceUrl ?? '')) err(id, 'sourceUrl must be an https link to the owner\'s stream or channel');
  const home = cities.find((x) => x.slug === c.citySlug && x.countryCode === c.countryCode);
  if (home && typeof c.latitude === 'number' && typeof c.longitude === 'number') {
    const d = Math.round(km(c, home));
    if (d > 100) err(id, `coordinates are ${d} km from ${home.name}`);
    else if (d > 40) warn(id, `coordinates are ${d} km from ${home.name}`);
  }
  if (c.lastChecked && c.lastChecked > new Date().toISOString().slice(0, 10)) err(id, 'lastChecked is in the future');
  for (const k of ['contentUpdatedAt', 'statusChangedAt', 'editorialReviewedAt']) {
    if (c[k] == null) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c[k])) err(id, `${k} must be YYYY-MM-DD`);
    else if (c[k] > new Date().toISOString().slice(0, 10)) err(id, `${k} is in the future`);
    else if (c[k] < c.addedDate) err(id, `${k} is before addedDate`);
  }
  // A human review is a person's recorded decision: it needs a real date (not before the AI research it reviews) and a reviewer.
  if (c.humanReview != null) {
    const h = c.humanReview;
    if (!['approved', 'rejected', 'corrections'].includes(h.decision)) err(id, 'humanReview.decision must be approved, rejected or corrections');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(h.date ?? '') || h.date > new Date().toISOString().slice(0, 10)) err(id, 'humanReview.date must be a past YYYY-MM-DD');
    else if (c.editorialReviewedAt && h.date < c.editorialReviewedAt) err(id, 'humanReview.date is before the text it reviews (editorialReviewedAt)');
    if (!String(h.reviewer ?? '').trim()) err(id, 'humanReview needs the reviewer');
    if (!['cleared', 'concern', 'not-checked'].includes(h.moderation)) err(id, 'humanReview.moderation must be cleared, concern or not-checked');
  }
  if (c.redirectTo != null && c.listed) err(id, 'a camera with redirectTo must be listed: false');
  if (c.searchExcluded != null && !/^\d{4}-\d{2}-\d{2}: .{20,}/.test(c.searchExcluded)) err(id, 'searchExcluded must start with the date (YYYY-MM-DD: ) and give the reason');
  if (c.embedHold != null && !/^\d{4}-\d{2}-\d{2}: .{20,}/.test(c.embedHold)) err(id, 'embedHold must start with the date (YYYY-MM-DD: ) and give the reason');
  // From 17 Dec 2026, a camera is published only with embedding confirmed as allowed (not just "not refused").
  // The rule is about the listing decision. When a later stream check records that the owner has since turned embedding
  // off (statusChangedAt after addedDate), that is a true fact to publish, not a listing error: the page then plays on
  // YouTube only and offers embeddable alternatives. Rejecting it failed every API check from 29 Dec 2026 (doc 40).
  const changedByCheck = c.embeddingPermission === 'not-allowed' && c.statusChangedAt && c.statusChangedAt > c.addedDate;
  if (c.listed && c.addedDate >= '2026-12-17' && c.embeddingPermission !== 'allowed' && !changedByCheck) err(id, 'new listed cameras need embeddingPermission: allowed');
  if (changedByCheck && c.addedDate >= '2026-12-17') warnings.push(`${id}: owner turned embedding off after listing (recorded ${c.statusChangedAt}); plays on YouTube only`);
  if (c.listed && c.lastChecked && (Date.now() - Date.parse(c.lastChecked)) / 864e5 > STALE_DAYS) stale.push(id);
  if (c.editorialReviewedAt && c.verificationStatus === 'unverified' && !hasEditorialReview(c)) err(id, 'editorial review requires source attribution, valid stream link, last check, allowed embedding and useful description');
  // Honesty rules: claims need evidence.
  if (c.verificationStatus === 'verified') {
    if (!c.lastChecked) err(id, 'verified cameras need lastChecked');
    if (c.embeddingPermission === 'unverified') err(id, 'verified cameras need a confirmed embeddingPermission');
    if (!c.locationVerified) err(id, 'verified cameras need locationVerified: true');
    if (!c.whatYouCanSee?.length) warn(id, 'verified camera has no whatYouCanSee items');
    if (!c.uploadDate) warn(id, 'no uploadDate, so VideoObject structured data will be skipped');
  }
  if (c.availabilityStatus !== 'unknown' && !c.lastChecked) err(id, 'availabilityStatus is set but lastChecked is empty');
  // Camera-specific advice must be traceable: tips need listed sources, sources need a title and an https link.
  if (c.viewingTips != null) {
    if (!Array.isArray(c.viewingTips) || c.viewingTips.some((t) => typeof t !== 'string' || t.trim().length < 20)) err(id, 'viewingTips must be a list of full sentences');
    if (!c.sources?.length) err(id, 'viewingTips need at least one entry in sources');
  }
  if (c.sources != null) {
    if (!Array.isArray(c.sources) || c.sources.some((s) => !s?.title?.trim() || !/^https:\/\//.test(s?.url ?? ''))) err(id, 'each source needs a title and an https url');
    if (new Set((c.sources ?? []).map((s) => s.url)).size !== (c.sources ?? []).length) err(id, 'duplicate source url');
    if (!c.editorialReviewedAt) err(id, 'cameras with sources need editorialReviewedAt (date the text was reviewed)');
  }
}

if (stale.length) warnings.push(`${stale.length} cameras were last checked more than ${STALE_DAYS} days ago. Run: npm run verify:youtube -- --write`);
const off = cameras.filter((c) => c.listed && c.availabilityStatus === 'offline').map((c) => c.id);
if (off.length) warnings.push(`offline at the last check: ${off.join(', ')}`);
warnings.forEach((w) => console.warn(`  warn  ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`  error ${e}`));
  console.error(`\nData validation failed with ${errors.length} error(s).`);
  process.exit(1);
}
const v = cameras.filter((c) => c.verificationStatus === 'verified').length;
console.log(`Data OK: ${cameras.length} cameras (${v} verified), ${countries.length} countries, ${cities.length} cities.`);
