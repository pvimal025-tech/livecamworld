/**
 * Build-time geography helpers. Everything here runs during `astro build`
 * and outputs plain SVG, so the browser downloads no mapping library.
 */
import { geoNaturalEarth1, geoMercator, geoPath, geoCentroid, geoArea, geoGraticule } from 'd3-geo';
import { feature } from 'topojson-client';
import world110 from 'world-atlas/countries-110m.json';
import world50 from 'world-atlas/countries-50m.json';
import world10 from 'world-atlas/countries-10m.json';

type Feat = { id: string; properties: { name: string }; geometry: any; type: 'Feature' };

const fc110 = feature(world110 as any, (world110 as any).objects.countries) as unknown as { features: Feat[] };
const fc50 = feature(world50 as any, (world50 as any).objects.countries) as unknown as { features: Feat[] };

// Small islands need the 1:10m data. The atlas files the Caribbean Netherlands under the Netherlands,
// so those islands are split off: Bonaire is the outline for code 535, and 528 keeps the European part.
const ISLANDS = new Set(['531', '533', '534']);
const fc10 = (feature(world10 as any, (world10 as any).objects.countries) as unknown as { features: Feat[] }).features;
const islandFeatures: Feat[] = fc10.filter((f) => ISLANDS.has(f.id));
const bonaire = fc10.find((f) => f.id === '528')!.geometry.coordinates.filter((p: any) => p[0][0][0] < -67);
islandFeatures.push({ type: 'Feature', id: '535', properties: { name: 'Caribbean Netherlands' }, geometry: { type: 'MultiPolygon', coordinates: bonaire } });
const nl = fc50.features.find((f) => f.id === '528')!;
nl.geometry = { ...nl.geometry, coordinates: nl.geometry.coordinates.filter((p: any) => p[0][0][0] > -30) };

const worldFeatures = fc110.features.filter((f) => f.id !== '010'); // drop Antarctica

export const MAP_W = 1000;
export const MAP_H = 520;

const projection = geoNaturalEarth1().fitExtent(
  [[8, 8], [MAP_W - 8, MAP_H - 8]],
  { type: 'FeatureCollection', features: worldFeatures } as any,
);
const pathGen = geoPath(projection);

const round = (d: string | null) => (d ?? '').replace(/(\d+\.\d)\d+/g, '$1');

export function worldPaths() {
  return worldFeatures.map((f) => ({ id: f.id, name: f.properties.name, d: (pathGen(f) ?? '').replace(/(\d+)\.(\d)\d*/g, (_: string, a: string, b: string) => String(Number(b) >= 5 ? Number(a) + 1 : a)) }));
}

/**
 * Shorter path data with the same shape: absolute points rounded to 0.1 unit first (so nothing drifts), then written
 * as relative moves, which are mostly 1-3 characters. d3 paths use only M, L and Z.
 */
export function compactPath(d: string | null, step = 0.1) {
  let out = '', px = 0, py = 0, sx = 0, sy = 0;
  const t = (n: number) => { const s = (Math.round(n * 10) / 10).toString(); return s.replace(/^(-?)0\./, '$1.'); };
  const q = (n: number) => Math.round(Math.round(n / step) * step * 10) / 10;
  for (const m of (d ?? '').matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (m[1] === 'Z') { out += 'z'; px = sx; py = sy; continue; }
    const [x, y] = m[2].split(',').map((v) => q(Number(v)));
    if (m[1] === 'M') { out += `M${t(x)} ${t(y)}`; sx = x; sy = y; }
    else { const dx = x - px, dy = y - py; if (!dx && !dy) continue; const a = t(dx), b = t(dy); out += `l${a}${b.startsWith('-') ? '' : ' '}${b}`; }
    px = x; py = y;
  }
  return out;
}

/**
 * Country outlines in compact path data. step 0.1 is smooth at deep zoom (full map page); step 1 is lighter and is
 * used where the map only zooms to continent level (the homepage, which has a page-size budget).
 */
export function worldPathsFine(step = 0.1) {
  return worldFeatures.map((f) => ({ id: f.id, name: f.properties.name, d: compactPath(pathGen(f), step) }));
}

/** Faint latitude/longitude lines every 20 degrees, for the nautical look. */
export function graticulePath() {
  return round(pathGen(geoGraticule().step([20, 20])()));
}

/** A great-circle arc between two points (decorative ocean lines on the map). */
export function arcPath(from: [number, number], to: [number, number]) {
  return round(pathGen({ type: 'LineString', coordinates: [from, to] } as any));
}

/**
 * Where to put a country's count badge: the centroid of its largest landmass, so territories far away (Alaska, French
 * Guiana, Svalbard) do not pull the badge off the mainland. Falls back to the 50m and 10m data for small countries.
 */
export function countryLabelPoint(isoNumeric: string): [number, number] | null {
  const f = fc110.features.find((x) => x.id === isoNumeric) ?? islandFeatures.find((x) => x.id === isoNumeric) ?? fc50.features.find((x) => x.id === isoNumeric);
  if (!f) return null;
  let target: any = f;
  if (f.geometry?.type === 'MultiPolygon') {
    const polys = f.geometry.coordinates.map((c: any) => ({ type: 'Polygon', coordinates: c }));
    target = polys.reduce((a: any, b: any) => (geoArea(b) > geoArea(a) ? b : a));
  }
  const [lon, lat] = geoCentroid(target);
  return project(lon, lat);
}

export function project(lon: number, lat: number): [number, number] {
  const p = projection([lon, lat])!;
  return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
}

/** Country centroid as map coordinates. Falls back to the 50m dataset for small countries. */
export function countryPoint(isoNumeric: string): [number, number] | null {
  const f = fc110.features.find((x) => x.id === isoNumeric) ?? islandFeatures.find((x) => x.id === isoNumeric) ?? fc50.features.find((x) => x.id === isoNumeric);
  if (!f) return null;
  const [lon, lat] = geoCentroid(f as any);
  return project(lon, lat);
}

export const inSmallWorld = (isoNumeric: string) => fc110.features.some((x) => x.id === isoNumeric);

export function viewBoxFor(bounds: [[number, number], [number, number]]) {
  const [[w, s], [e, n]] = bounds;
  const pts = [project(w, n), project(e, n), project(w, s), project(e, s), project((w + e) / 2, n), project((w + e) / 2, s)];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.min(...xs) - 10);
  const y0 = Math.max(0, Math.min(...ys) - 10);
  const x1 = Math.min(MAP_W, Math.max(...xs) + 10);
  const y1 = Math.min(MAP_H, Math.max(...ys) + 10);
  return `${Math.round(x0)} ${Math.round(y0)} ${Math.round(x1 - x0)} ${Math.round(y1 - y0)}`;
}

/** A standalone silhouette of one country, used as artwork on country and city cards. */
// Small countries look crude at 1:110m, so their silhouettes use the 1:50m data.
const DETAILED = new Set(['528', '756', '702', '784', '410', '376', '056', '208', '040', '826']);
export function countrySilhouette(isoNumeric: string, size = 200, pin?: { lon: number; lat: number }) {
  const f = islandFeatures.find((x) => x.id === isoNumeric) ?? (DETAILED.has(isoNumeric) ? fc50.features.find((x) => x.id === isoNumeric) : undefined)
    ?? fc110.features.find((x) => x.id === isoNumeric) ?? fc50.features.find((x) => x.id === isoNumeric);
  if (!f) return null;
  // Mainland-focused framing for countries with far-flung territories.
  let target: any = f;
  if (isoNumeric === '840') target = { type: 'MultiPoint', coordinates: [[-125, 24], [-66, 24], [-66, 50], [-125, 50]] };
  if (isoNumeric === '250') target = { type: 'MultiPoint', coordinates: [[-5, 42], [8.5, 42], [8.5, 51.2], [-5, 51.2]] };
  if (isoNumeric === '554') target = { type: 'MultiPoint', coordinates: [[166, -47.5], [179, -47.5], [179, -34], [166, -34]] };
  if (isoNumeric === '578') target = { type: 'MultiPoint', coordinates: [[4.5, 57.9], [31.2, 57.9], [31.2, 71.3], [4.5, 71.3]] };
  const proj = geoMercator().fitExtent([[12, 12], [size - 12, size - 12]], target);
  if (['840', '250', '554', '578'].includes(isoNumeric)) proj.clipExtent([[0, 0], [size, size]]);
  const d = round(geoPath(proj)(f as any));
  const p = pin ? proj([pin.lon, pin.lat]) : null;
  return { d, pin: p ? [Math.round(p[0]), Math.round(p[1])] : null, size };
}
