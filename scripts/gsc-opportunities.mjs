// Search Console opportunity groups (doc 41) from a Performance export (Queries.csv and Pages.csv, as Search Console's
// "Export > CSV" writes them). Figures are copied, never estimated. Query-to-page pairs are not in that export, so a query
// row names a page only when the query contains a place we have a page for; otherwise the page column says so.
//   node scripts/gsc-opportunities.mjs <export-folder-with-Queries.csv-and-Pages.csv> <out.csv> <data-end-date>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [dir, out, dataEnd] = process.argv.slice(2);
if (!dir || !out || !dataEnd) { console.error('usage: <export dir> <out.csv> <data end YYYY-MM-DD>'); process.exit(2); }
const file = (re) => join(dir, readdirSync(dir).find((f) => re.test(f)));
const rows = (f) => readFileSync(f, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map((l) => {
  const m = l.match(/^"?(.*?)"?,([\d.]+),([\d.]+),([\d.]+),([\d.]+)$/);
  return m && { key: m[1], clicks: +m[2], imp: +m[3], ctr: +m[4], pos: +m[5] };
}).filter(Boolean);
const queries = rows(file(/Queries\.csv$/)), pages = rows(file(/Pages\.csv$/));
const cities = JSON.parse(readFileSync('src/data/cities.json', 'utf8'));
const countries = JSON.parse(readFileSync('src/data/countries.json', 'utf8'));
const cams = JSON.parse(readFileSync('src/data/cameras.json', 'utf8')).filter((c) => c.listed);
const slugOf = (cc) => countries.find((c) => c.code === cc)?.slug;
const citiesWithCams = cities.filter((c) => cams.some((x) => x.countryCode === c.countryCode && x.citySlug === c.slug) && slugOf(c.countryCode));
// Other sites' brands and queries whose intent we cannot serve honestly: never targeted.
const avoid = /earthcam|skyline ?webcams|webcamtaxi|windy|cannesenlive|worldcam|webcamera24|camscape|explore\.org|\basian (live )?(web)?cams?\b|free ?cams?\b|livecamgratis|\bsex|\bxxx|porn|nude|adult/i;
const nonLatin = /[^\u0000-\u024f\s\d.,'’-]/;
const measure = (days) => new Date(Date.parse(dataEnd) + days * 864e5).toISOString().slice(0, 10);
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const out_ = [];
const group = (r) => r.pos <= 5 && r.imp >= 10 && r.ctr < 0.05 ? 'P1-5 low CTR'
  : r.pos > 5 && r.pos <= 20 && r.imp >= 5 ? 'P6-20 ranking potential'
  : r.pos > 20 && r.pos <= 40 && r.imp >= 20 ? 'P21-40 meaningful impressions'
  : r.pos > 40 && r.imp >= 50 ? 'High impressions, poor ranking' : null;
for (const q of queries) {
  const g = avoid.test(q.key) ? 'Do not target' : nonLatin.test(q.key) ? 'Local-language' : group(q);
  if (!g) continue;
  const city = citiesWithCams.find((c) => q.key.toLowerCase().includes(c.name.toLowerCase()) && c.name.length > 3);
  const url = city ? `https://globelivecams.com/${slugOf(city.countryCode)}/${city.slug}/` : '(query-page pair not in this export)';
  const action = g === 'Do not target' ? 'None: another site\u2019s brand or an intent we do not serve'
    : g === 'P1-5 low CTR' ? 'Check the snippet for this query in Search Console (Query + Page); adjust title only if it misrepresents the page'
    : g === 'P6-20 ranking potential' ? (city ? 'Existing page; add internal links from related pages if missing; re-measure before editing text' : 'Find the landing page (Search Console: filter query, Pages tab) before any change')
    : g === 'Local-language' ? 'Check the landing page language; only act if we have cameras there and a reviewed translation'
    : 'Measure only; too far from page 1 to justify edits without links';
  out_.push({ type: 'query', key: q.key, url, group: g, ...q, action });
}
for (const p of pages) {
  const g = group(p);
  if (!g) continue;
  const held = /\/(countries\/asia|japan-live-cams\/mount-fuji|norway-live-cams\/uvdal|india-live-cams\/(ahmedabad|mumbai)|indonesia-live-cams\/kintamani|italy-live-cams\/floresta|usa-live-cams\/new-orleans|camera\/new-orleans-bourbon-street-earthcam)\/$/.test(p.key);
  const action = /\/\/www\./.test(p.key) ? 'www URL: 301 is correct; no action (Google shows the old host until recrawl)'
    : held ? 'Changed 31 Dec-1 Jan (docs 37, 40): hold; compare at the measurement date'
    : g === 'P1-5 low CTR' ? 'Review title/description against the queries it ranks for'
    : g === 'P6-20 ranking potential' ? 'Internal links from related pages; editorial research batch candidate'
    : 'Measure; links needed more than text';
  out_.push({ type: 'page', key: p.key, url: p.key, group: g, ...p, action });
}
const head = ['type', 'query or page', 'url', 'country', 'impressions', 'clicks', 'ctr', 'position', 'group', 'proposed action', 'data through', 'measure on (14 d)', 'measure on (28 d)'];
writeFileSync(out, '\uFEFF' + [head.join(','), ...out_.sort((a, b) => a.group.localeCompare(b.group) || b.imp - a.imp).map((r) => [r.type, r.key, r.url, 'all (export is not split by country)', r.imp, r.clicks, r.ctr, r.pos, r.group, r.action, dataEnd, measure(16), measure(30)].map(esc).join(','))].join('\n') + '\n');
const by = out_.reduce((o, r) => ((o[r.group] = (o[r.group] ?? 0) + 1), o), {});
console.log(`${out_.length} rows:`, JSON.stringify(by));
