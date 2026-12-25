/**
 * Central map of translated pages. Every localized page and its English equivalent form one cluster; BaseLayout prints
 * reciprocal hreflang links for the whole cluster (including itself and x-default = English) on every page in it.
 * Only pages that exist, are indexable and are fully translated are registered here.
 */
import { LOCALES, LOCALE_CODES, COUNTRY_MIN_VERIFIED } from './locales';
import type { LocaleCode } from './locales';
import { countryByCode, countryIndexable, countryUrl, camerasInCountry, verifiedCount } from '../lib/data';
import type { Country } from '../lib/data';

export const localeHome = (loc: LocaleCode) => `/${loc}/`;
export const localeCountryUrl = (loc: LocaleCode, c: Country) => `/${loc}${countryUrl(c)}`;

/** Home-market countries that get a translated page in this language. */
export const localeCountries = (loc: LocaleCode) =>
  LOCALES[loc].countries
    .map((code) => countryByCode(code))
    .filter((c): c is Country => !!c && countryIndexable(c.code) && verifiedCount(camerasInCountry(c.code)) >= COUNTRY_MIN_VERIFIED);

export type Cluster = Partial<Record<'en' | LocaleCode, string>>;
const clusters: Cluster[] = [{ en: '/', ...Object.fromEntries(LOCALE_CODES.map((l) => [l, localeHome(l)])) }];
const byCountry = new Map<string, Cluster>();
for (const loc of LOCALE_CODES) {
  for (const c of localeCountries(loc)) {
    const cl = byCountry.get(c.code) ?? { en: countryUrl(c) };
    cl[loc] = localeCountryUrl(loc, c);
    byCountry.set(c.code, cl);
  }
}
clusters.push(...byCountry.values());

const index = new Map<string, Cluster>();
for (const cl of clusters) for (const p of Object.values(cl)) index.set(p!, cl);

/** Every localized path, for the sitemap and tests. */
export const localizedPaths = (loc: LocaleCode) => clusters.map((cl) => cl[loc]).filter((p): p is string => !!p);

/** hreflang alternates for a page (English or localized), or [] when it has no translation. */
export function alternatesFor(path: string) {
  const cl = index.get(path);
  if (!cl) return [];
  return (Object.entries(cl) as ['en' | LocaleCode, string][]).map(([k, href]) => ({
    key: k, hreflang: k === 'en' ? 'en' : LOCALES[k].hreflang, name: k === 'en' ? 'English' : LOCALES[k].name, href,
  }));
}
