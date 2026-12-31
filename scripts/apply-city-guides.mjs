// Apply a reviewed batch of city viewing guides to src/data/cities.json.
//   node scripts/apply-city-guides.mjs docs/seo/editorial/cities-batch-01-2026-12-31.json
// Each entry sets `guide` ({ researched, paragraphs, sources }) on one city, matched by countryCode and slug.
// The batch file keeps the research method and date; validate-data checks the result.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/apply-city-guides.mjs <batch.json>'); process.exit(1); }
const batch = JSON.parse(readFileSync(file, 'utf8'));
const path = fileURLToPath(new URL('../src/data/cities.json', import.meta.url));
const cities = JSON.parse(readFileSync(path, 'utf8'));
let n = 0;
for (const e of batch.cities) {
  const city = cities.find((c) => c.slug === e.slug && c.countryCode === e.countryCode);
  if (!city) { console.error(`No city ${e.countryCode}/${e.slug}`); process.exit(1); }
  city.guide = { researched: batch.researched, paragraphs: e.paragraphs, sources: e.sources };
  n++;
}
writeFileSync(path, JSON.stringify(cities, null, 2) + '\n');
console.log(`Applied ${n} city guides from ${batch.batch} to src/data/cities.json.`);
