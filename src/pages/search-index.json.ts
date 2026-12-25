import type { APIRoute } from 'astro';
import { cameras, countries, cities, categories, continents, countryByCode, cityBySlug, categoryBySlug, cameraUrl, countryUrl, cityUrl, camerasInCountry, camerasInCity, isVerified, categoryUrl, continentUrl } from '../lib/data';

export const GET: APIRoute = () => {
  const entries = [
    ...cameras.map((c) => {
      const country = countryByCode(c.countryCode);
      const city = cityBySlug(c.countryCode, c.citySlug);
      return { t: 'camera', n: c.name, s: [city?.name, country?.name, categoryBySlug(c.category)?.name].filter(Boolean).join(' · '), u: cameraUrl(c), k: `${country?.continent ?? ''} ${c.sourceName}`, v: isVerified(c) };
    }),
    ...cities.filter((c) => countryByCode(c.countryCode)).map((c) => {
      const n = camerasInCity(c.countryCode, c.slug).length;
      return { t: 'city', n: c.name, s: `${countryByCode(c.countryCode)!.name}${n ? ` · ${n} camera${n === 1 ? '' : 's'}` : ''}`, u: n ? cityUrl(c) : null, k: '' };
    }),
    ...countries.map((c) => {
      const n = camerasInCountry(c.code).length;
      return { t: 'country', n: c.name, s: `${continents.find((x) => x.slug === c.continent)?.name}${n ? ` · ${n} camera${n === 1 ? '' : 's'}` : ''}`, u: n ? countryUrl(c) : null, k: `${c.code} ${c.capital}` };
    }),
    ...categories.map((c) => {
      const n = cameras.filter((x) => x.category === c.slug).length;
      return { t: 'category', n: c.name, s: c.description, u: n ? categoryUrl(c) : null, k: c.slug };
    }),
    ...continents.map((c) => ({ t: 'continent', n: c.name, s: c.description, u: continentUrl(c.slug), k: '' })),
  ];
  return new Response(JSON.stringify(entries), { headers: { 'Content-Type': 'application/json' } });
};
