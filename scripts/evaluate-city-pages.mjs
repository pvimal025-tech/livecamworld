// Per-page evaluation of single-camera city pages (doc 38). Read-only: writes a CSV with the evidence for each page and
// a recommendation for the owner to review. It never changes indexing.
//   node scripts/evaluate-city-pages.mjs <Performance Pages.csv> [--out docs/seo/single-camera-cities-2026-12-31.csv]
// Run after `npm run build` and `node scripts/audit-content.mjs --out docs/seo/content-audit-2026-12-31-after.csv`.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const args = process.argv.slice(2);
const pagesCsv = args[0];
const OUT = resolve(ROOT, args.includes('--out') ? args[args.indexOf('--out') + 1] : 'docs/seo/single-camera-cities-2026-12-31.csv');
const parse = (t) => {
  const [head, ...lines] = t.trim().split(/\r?\n/);
  const split = (l) => { const v = []; let c = '', q = false; for (const ch of l) { if (ch === '"') { q = !q; continue; } if (ch === ',' && !q) { v.push(c); c = ''; continue; } c += ch; } v.push(c); return v; };
  const H = split(head);
  return lines.map((l) => Object.fromEntries(split(l).map((v, i) => [H[i], v])));
};
const gsc = new Map();
for (const r of parse(readFileSync(pagesCsv, 'utf8'))) {
  const p = new URL(r['Top pages']).pathname;
  const g = gsc.get(p) ?? { imp: 0, clicks: 0, pos: [] };
  g.imp += +r.Impressions; g.clicks += +r.Clicks; g.pos.push(+r.Position);
  gsc.set(p, g);
}
const audit = new Map(parse(readFileSync(resolve(ROOT, 'docs/seo/content-audit-2026-12-31-after.csv'), 'utf8')).map((r) => [new URL(r.url).pathname, r]));
const cams = JSON.parse(readFileSync(resolve(ROOT, 'src/data/cameras.json'), 'utf8')).filter((c) => c.listed);
const cities = JSON.parse(readFileSync(resolve(ROOT, 'src/data/cities.json'), 'utf8'));
const countries = JSON.parse(readFileSync(resolve(ROOT, 'src/data/countries.json'), 'utf8'));

const rows = [];
for (const city of cities) {
  const list = cams.filter((c) => c.citySlug === city.slug && c.countryCode === city.countryCode);
  if (list.length !== 1) continue;
  const country = countries.find((c) => c.code === city.countryCode);
  const path = `/${country.slug}/${city.slug}/`;
  const a = audit.get(path);
  if (!a) continue; // not indexable today
  const cam = list[0];
  const camAudit = audit.get(`/camera/${cam.id}/`);
  const g = gsc.get(path);
  const reasons = [];
  let rec;
  if (g) { rec = 'keep'; reasons.push(`Search Console: ${g.imp} impressions, ${g.clicks} clicks`); }
  else if (city.guide) { rec = 'keep'; reasons.push('researched city guide'); }
  else if (cam.availabilityStatus !== 'live') { rec = 'review: consider noindex'; reasons.push(`only camera is ${cam.availabilityStatus}`); }
  else if (!cam.locationVerified) { rec = 'review: consider noindex'; reasons.push('only camera has an unconfirmed position'); }
  else { rec = 'keep, enrich later'; reasons.push('live, verified camera; page adds city intro, local time and calculated daylight, but little else'); }
  rows.push({
    url: path, city: city.name, country: country.name, camera: cam.id, camera_status: cam.availabilityStatus,
    location_verified: !!cam.locationVerified, camera_reviewed: cam.editorialReviewedAt ?? '', city_guide: !!city.guide,
    gsc_impressions: g?.imp ?? 0, gsc_clicks: g?.clicks ?? 0, city_own_words: a.own_words, camera_own_words: camAudit?.own_words ?? '',
    recommendation: rec, reason: reasons.join('; '),
  });
}
const cols = Object.keys(rows[0]);
writeFileSync(OUT, [cols.join(','), ...rows.map((r) => cols.map((k) => { const v = String(r[k]); return /[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(','))].join('\n') + '\n');
const tally = {};
for (const r of rows) tally[r.recommendation] = (tally[r.recommendation] ?? 0) + 1;
console.log(`${rows.length} indexable single-camera city pages evaluated ->`, OUT);
console.log(tally);
