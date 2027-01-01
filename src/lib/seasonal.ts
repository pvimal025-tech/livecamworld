// Seasonal guide links: an editorial guide with a "promote" block is linked from the city and camera pages it covers,
// and from the homepage, only between its dates. After "until" the links disappear at the next build, so a past event
// is never advertised as upcoming. Dates are compared with the build date (UTC).
import guides from '../data/editorial-guides.json';

export interface SeasonalLink { href: string; label: string; teaser: string }
interface Promote { from: string; until: string; cities: string[]; label: string; teaser: string }
const today = () => new Date().toISOString().slice(0, 10);
const active = () => (guides as { slug: string; promote?: Promote }[])
  .filter((g) => g.promote && g.promote.from <= today() && today() <= g.promote.until)
  .map((g) => ({ slug: g.slug, p: g.promote! }));

/** Guides to link from a city page or a camera page in that city. */
export const seasonalFor = (countryCode: string, citySlug?: string): SeasonalLink[] =>
  !citySlug ? [] : active().filter(({ p }) => p.cities.includes(`${countryCode}/${citySlug}`))
    .map(({ slug, p }) => ({ href: `/guides/${slug}/`, label: p.label, teaser: p.teaser }));

/** Every guide in season, for the homepage. */
export const seasonalNow = (): SeasonalLink[] => active().map(({ slug, p }) => ({ href: `/guides/${slug}/`, label: p.label, teaser: p.teaser }));
