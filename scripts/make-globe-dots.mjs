// Generates public/images/globe-land.json: land dots for the homepage globe.
// Run once (npm run make:globe); the result is a static file, so dev and build do no map work.
import { geoContains, geoBounds } from 'd3-geo';
import { feature } from 'topojson-client';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const topo = JSON.parse(readFileSync(root + 'node_modules/world-atlas/land-110m.json', 'utf8'));
const land = feature(topo, topo.objects.land);
const polys = land.features
  .flatMap((f) => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((c) => ({ type: 'Polygon', coordinates: c })) : [f.geometry]))
  .map((g) => ({ g, b: geoBounds(g) }));
const inBox = ([[w, s], [e, n]], lon, lat) => lat >= s && lat <= n && (w <= e ? lon >= w && lon <= e : lon >= w || lon <= e);

const out = [];
const step = 1.15;
for (let lat = -56; lat <= 80; lat += step) {
  const lonStep = step / Math.max(Math.cos((lat * Math.PI) / 180), 0.2);
  for (let lon = -180; lon < 180; lon += lonStep) {
    if (polys.some(({ g, b }) => inBox(b, lon, lat) && geoContains(g, [lon, lat]))) out.push(Math.round(lat * 10) / 10, Math.round(lon * 10) / 10);
  }
}
writeFileSync(root + 'public/images/globe-land.json', JSON.stringify(out));
console.log(`Wrote ${out.length / 2} land dots to public/images/globe-land.json`);
