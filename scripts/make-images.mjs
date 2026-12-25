// Generates PNG icons and the default social sharing image from SVG. Run: node scripts/make-images.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
const world = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-110m.json', import.meta.url)));
const fav = readFileSync(new URL('../public/favicon.svg', import.meta.url));
const out = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url));
await sharp(fav, { density: 600 }).resize(32, 32).png().toFile(out('favicon-32.png'));
await sharp(fav, { density: 1200 }).resize(180, 180).flatten({ background: '#0a1c3a' }).png().toFile(out('apple-touch-icon.png'));
await sharp(fav, { density: 1200 }).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(fav, { density: 1200 }).resize(512, 512).png().toFile(out('logo-512.png'));

const fc = feature(world, world.objects.countries);
fc.features = fc.features.filter((f) => f.id !== '010');
const proj = geoNaturalEarth1().fitExtent([[40, 60], [1160, 600]], fc);
const path = geoPath(proj);
const d = fc.features.map((f) => path(f)).join('');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><pattern id="p" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.5" fill="#5b98ff"/></pattern>
<radialGradient id="g" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#2f7bff" stop-opacity=".45"/><stop offset="1" stop-color="#2f7bff" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="#0a1c3a"/><rect width="1200" height="630" fill="url(#g)"/>
<path d="${d}" fill="url(#p)" opacity=".45"/>
<g transform="translate(600 250)" text-anchor="middle" font-family="Segoe UI, Helvetica, Arial, sans-serif">
<text font-size="92" font-weight="800" fill="#fff">Globe<tspan fill="#5b98ff">LiveCams</tspan></text>
<text y="70" font-size="36" fill="#dbe6ff">Explore the World Through Live Cameras.</text>
<text y="150" font-size="26" fill="#8fb4ff">globelivecams.com</text></g></svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(out('og-image.png'));
const proj2 = geoNaturalEarth1().fitExtent([[8, 8], [992, 512]], fc);
const d2 = fc.features.map((f) => geoPath(proj2)(f)).join('').replace(/(\d+\.\d)\d+/g, '$1');
const { writeFileSync, mkdirSync } = await import('node:fs');
mkdirSync(out('images'), { recursive: true });
writeFileSync(out('images/world-dots.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 520"><defs><pattern id="d" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" fill="#8fb4ff"/></pattern></defs><path d="${d2}" fill="url(#d)"/></svg>`);
console.log('images written');
