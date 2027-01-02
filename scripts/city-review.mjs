// Single-camera city review: one row per city page that the build generates with exactly one published camera, with
// that camera's state and the Search Console history of both URLs. Read-only; it proposes, it never changes data.
//   node scripts/city-review.mjs <Pages.csv or extracted-xlsx Pages TSV> <out.csv> [--today YYYY-MM-DD]
// Pages export: Search Console > Performance > Pages, "Top pages,Clicks,Impressions,CTR,Position" (www and apex merged).
// Rules (never a mass change: every "review" row needs a person and the 28-day history before any noindex/redirect):
//   traffic        city or camera URL had clicks, or 20+ impressions -> keep; improve the page that earns them
//   replace        only camera offline at its last check -> look for a replacement from the same operator and place
//   research       no source beyond the owner -> research the camera (doc 41 P2), keep indexed meanwhile
//   keep           otherwise -> keep and measure
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { cameraStates, repetitiveText, sourceEvidence } from '../src/lib/quality.ts';
import { cameraSearchEligible } from '../src/lib/indexing.ts';

const root = new URL('../', import.meta.url);
const [pagesFile, out] = process.argv.slice(2);
if (!pagesFile || !out) { console.error('usage: node scripts/city-review.mjs <Pages.csv> <out.csv> [--today YYYY-MM-DD]'); process.exit(2); }
const args = process.argv.slice(2);
const today = args.includes('--today') ? args[args.indexOf('--today') + 1] : new Date().toISOString().slice(0, 10);
const load = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const cams = load('src/data/cameras.json');
const cities = load('src/data/cities.json');
const countries = new Map(load('src/data/countries.json').map((c) => [c.code, c]));
const hr = new URL('docs/cameras/human-review.json', root);
const ctx = { humanReview: new Set(Object.keys(existsSync(hr) ? load('docs/cameras/human-review.json').cameras ?? {} : {})), repetitive: repetitiveText(cams) };

// Search Console rows, keyed by path so www and apex add up.
const gsc = new Map();
const text = readFileSync(pagesFile, 'utf8').replace(/^\uFEFF/, '');
const sep = text.split(/\r?\n/)[0].includes('\t') ? '\t' : ',';
for (const line of text.split(/\r?\n/).slice(1)) {
  const [url, clicks, imp, , pos] = line.split(sep);
  if (!/^https?:\/\//.test(url ?? '')) continue;
  const p = new URL(url).pathname;
  const g = gsc.get(p) ?? { clicks: 0, imp: 0, posW: 0 };
  g.clicks += +clicks; g.imp += +imp; g.posW += +pos * +imp;
  gsc.set(p, g);
}
const stat = (p) => { const g = gsc.get(p); return g ? { clicks: g.clicks, imp: g.imp, pos: g.imp ? +(g.posW / g.imp).toFixed(1) : '' } : { clicks: 0, imp: 0, pos: '' }; };

const pub = cams.filter((c) => c.listed !== false);
const byCity = new Map();
for (const c of pub) { const k = `${c.countryCode}/${c.citySlug}`; byCity.set(k, [...(byCity.get(k) ?? []), c]); }
const rows = [];
for (const [k, list] of byCity) {
  if (list.length !== 1) continue;
  const c = list[0];
  if (!c.citySlug) continue; // no city set: the camera is listed on its country page only, there is no city page to review
  const country = countries.get(c.countryCode);
  const city = cities.find((x) => x.slug === c.citySlug && x.countryCode === c.countryCode);
  const cityPath = `/${country.slug}/${c.citySlug}/`;
  const pageBuilt = existsSync(new URL(`dist${cityPath}index.html`, root));
  const s = cameraStates(c, ctx, { indexable: cameraSearchEligible(c), today });
  const cs = stat(cityPath), ms = stat(`/camera/${c.id}/`);
  const ev = sourceEvidence(c);
  const action = cs.clicks + ms.clicks > 0 || cs.imp + ms.imp >= 20 ? 'traffic: keep, improve the page that earns it'
    : c.availabilityStatus === 'offline' ? 'replace: find a same-operator, same-place stream; keep until a person decides'
    : ev === 'none' ? 'research: add sourced facts (doc 41 P2); keep indexed'
    : 'keep: measure at 28 days';
  rows.push({ city: city?.name ?? c.citySlug, country: country.name, cityUrl: cityPath, pageBuilt, guide: !!city?.guide, camera: c.id, status: c.availabilityStatus, lastChecked: c.lastChecked ?? '', verified: c.verificationStatus, sourceEvidence: ev, contentReady: s.contentReady, cityClicks: cs.clicks, cityImpr: cs.imp, cityPos: cs.pos, camClicks: ms.clicks, camImpr: ms.imp, camPos: ms.pos, action });
}
rows.sort((a, b) => (b.cityImpr + b.camImpr) - (a.cityImpr + a.camImpr) || a.cityUrl.localeCompare(b.cityUrl));
const cols = Object.keys(rows[0]);
const q = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
writeFileSync(out, [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n') + '\n');
const tally = rows.reduce((o, r) => ((o[r.action.split(':')[0]] = (o[r.action.split(':')[0]] ?? 0) + 1), o), {});
console.log(`${rows.length} single-camera cities (${rows.filter((r) => r.pageBuilt).length} with a built city page), actions: ${JSON.stringify(tally)}`);
console.log(`With any Search Console impressions: ${rows.filter((r) => r.cityImpr + r.camImpr > 0).length}; offline: ${rows.filter((r) => r.status === 'offline').length}`);
