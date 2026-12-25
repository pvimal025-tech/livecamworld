import type { APIRoute } from 'astro';
import {
  cameras, countries, cities, categories, continents, countryByCode, cityBySlug, categoryBySlug, cameraUrl, countryUrl, cityUrl,
  camerasInCountry, camerasInCity, isVerified, categoryUrl, continentUrl, stateHubs, stateUrl, regionKind, cameraDisplayName,
} from '../lib/data';

/**
 * Search index, fetched by the browser on first focus of a search box (src/scripts/search.ts).
 * Fields: t type, n name, s subtitle, u URL (null = nothing listed yet), p place words (city, state/region, country,
 * continent), c category, k other keywords (what the camera shows, its source), m number of cameras, v verified.
 * Kept compact: the camera keywords are de-duplicated words, not full sentences.
 */
const ALIASES: Record<string, string> = {
  US: 'usa america united states', GB: 'uk britain great britain england scotland wales', AE: 'uae emirates',
  NL: 'holland', CZ: 'czechia', KR: 'korea south korea', TW: 'formosa', VG: 'bvi', ZA: 'rsa',
};
const STOP = new Set('the and with from for its their this that over into onto across along near view views live camera cameras webcam stream streams some most many other more less when what where which while each every there here are was were has have had not but you your can see seen just also very than then them they around between behind below above under through during after before about'.split(' '));
const words = (...parts: (string | null | undefined)[]) => {
  const out = new Set<string>();
  for (const p of parts) for (const w of String(p ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[\p{L}\p{N}]{3,}/gu) ?? []) if (!STOP.has(w)) out.add(w);
  return [...out].join(' ');
};
/** Codes and aliases are kept even when short ("uk", "us", "gb"). */
const codes = (code?: string) => (code ? `${code.toLowerCase()} ${ALIASES[code] ?? ''}`.trim() : '');
/** "Florida" after "Hollywood, Florida" would repeat itself. */
const regionOf = (city?: { name: string; region?: string | null }) =>
  city?.region && !city.name.toLowerCase().includes(city.region.toLowerCase()) ? city.region : null;
const continentName = (slug: string) => continents.find((x) => x.slug === slug)?.name ?? '';

export const GET: APIRoute = () => {
  const entries = [
    ...cameras.map((c) => {
      const country = countryByCode(c.countryCode);
      const city = cityBySlug(c.countryCode, c.citySlug);
      const category = categoryBySlug(c.category);
      // The short display name is the label; the listing name, the original (local-language) name and verified aliases
      // are searchable as names too, so "Jasna Góra Klasztor" and "Jasna Gora Monastery" both find the same camera.
      const display = cameraDisplayName(c);
      const alt = [c.name, c.originalName, ...(c.aliases ?? [])].filter((x): x is string => !!x && x !== display);
      return {
        t: 'camera', n: display, ...(alt.length ? { a: words(...alt) } : {}),
        s: [city?.name, regionOf(city), country?.name].filter(Boolean).join(', '),
        u: cameraUrl(c),
        p: `${words(city?.name, city?.region, country?.name, continentName(country?.continent ?? ''))} ${codes(c.countryCode)}`,
        c: category?.name ?? '',
        k: words(c.whatYouCanSee.join(' '), c.sourceName, category?.slug.replace(/-/g, ' ')),
        v: isVerified(c), i: c.youtubeVideoId, cc: c.countryCode, co: country?.name ?? '',
      };
    }),
    ...stateHubs().map((h) => ({
      t: 'state', n: h.name, s: `${h.kind[0].toUpperCase()}${h.kind.slice(1)} in ${h.country.name}`, u: stateUrl(h),
      p: `${words(h.country.name)} ${codes(h.country.code)}`, c: '', k: words(h.cities.map((x) => x.name).join(' ')), m: h.cameras.length,
    })),
    ...cities.filter((c) => countryByCode(c.countryCode)).map((c) => {
      const country = countryByCode(c.countryCode)!;
      const n = camerasInCity(c.countryCode, c.slug).length;
      return {
        t: 'city', n: c.name, s: [regionOf(c), country.name].filter(Boolean).join(', '),
        u: n ? cityUrl(c) : null, p: `${words(c.region, country.name, continentName(country.continent))} ${codes(c.countryCode)}`,
        c: '', k: c.region ? `${regionKind(c.countryCode)}` : '', m: n,
      };
    }),
    ...countries.map((c) => {
      const n = camerasInCountry(c.code).length;
      return { t: 'country', n: c.name, s: continentName(c.continent), u: n ? countryUrl(c) : null, p: words(continentName(c.continent)), c: '', k: words(c.capital), a: codes(c.code), m: n };
    }),
    ...categories.map((c) => {
      const n = cameras.filter((x) => x.category === c.slug).length;
      return { t: 'category', n: c.title, s: c.description, u: n ? categoryUrl(c) : null, p: '', c: c.name, k: words(c.name, c.slug.replace(/-/g, ' ')), m: n };
    }),
    ...continents.map((c) => ({ t: 'continent', n: c.name, s: c.description, u: continentUrl(c.slug), p: '', c: '', k: '', m: cameras.filter((x) => countryByCode(x.countryCode)?.continent === c.slug).length })),
  ];
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};
