/**
 * Sitemap content. /sitemap.xml is an index of these files, so Search Console can report indexing per page type.
 * Only indexable pages are listed: pages marked noindex (unreviewed or failed listings, search) are left out.
 * lastmod is the last meaningful content change (camera added, edited, replaced or status changed), never the build date\n * and never a routine check that changed nothing.
 * Policy pages carry the "updated" date printed on them; pages with no reliable date get no lastmod.
 */
import { SITE } from '../config';
import guides from '../data/editorial-guides.json';
import {
  cameras, isPageIndexable, isVideoIndexable, contentDate, countriesWithCameras, citiesWithCameras, countryIndexable, cityIndexable, countryUrl, cityUrl, stateHubs, stateUrl,
  cameraUrl, camerasInCountry, camerasInCity, categoriesWithCameras, categoryIndexable, categoryUrl, camerasInCategory,
  continentsWithPages, continentUrl, camerasInContinent, lastChanged, thumbnailFor, cameraH1, fujiViewCameras, fujiHubUrl,
} from './data';
import type { Camera } from './data';
import { LOCALE_CODES } from '../i18n/locales';
import { localeCountries, localeCountryUrl, localeHome } from '../i18n/routes';

const POLICY_UPDATED = '2026-12-07';
export const PRIVACY_UPDATED = '2026-12-28';

export interface Entry { loc: string; lastmod?: string | null; video?: Camera }

const all = lastChanged(cameras);
const groups: Record<string, Entry[]> = {
  pages: [
    { loc: '/', lastmod: all }, { loc: '/cameras/', lastmod: all }, { loc: '/countries/', lastmod: all }, { loc: '/cities/', lastmod: all },
    { loc: '/live-cams/', lastmod: all }, { loc: '/world-map/', lastmod: all }, { loc: '/daylight-now/', lastmod: all }, { loc: '/statistics/', lastmod: all },
    { loc: '/about/' }, { loc: '/contact/' }, { loc: '/faq/' },
    { loc: '/privacy-policy/', lastmod: PRIVACY_UPDATED }, { loc: '/terms/', lastmod: POLICY_UPDATED }, { loc: '/copyright-removal/', lastmod: POLICY_UPDATED }, { loc: '/editorial-policy/', lastmod: '2026-12-29' },
    { loc: '/sitemap/', lastmod: all },
    { loc: '/guides/', lastmod: '2026-12-21' }, ...guides.map(g => ({loc: '/guides/' + g.slug + '/', lastmod: g.updated})),
  ],
  places: [
    ...continentsWithPages().map((c) => ({ loc: continentUrl(c.slug), lastmod: lastChanged(camerasInContinent(c.slug)) })),
    ...countriesWithCameras().filter((c) => countryIndexable(c.code)).map((c) => ({ loc: countryUrl(c), lastmod: lastChanged(camerasInCountry(c.code)) })),
    ...stateHubs().map((h) => ({ loc: stateUrl(h), lastmod: lastChanged(h.cameras) })),
    ...(fujiViewCameras().length ? [{ loc: fujiHubUrl(), lastmod: lastChanged(fujiViewCameras()) }] : []),
    ...citiesWithCameras().filter((c) => cityIndexable(c.countryCode, c.slug)).map((c) => ({ loc: cityUrl(c), lastmod: lastChanged(camerasInCity(c.countryCode, c.slug)) })),
  ],
  categories: categoriesWithCameras().filter((c) => categoryIndexable(c.slug)).map((c) => ({ loc: categoryUrl(c), lastmod: lastChanged(camerasInCategory(c.slug)) })),
  cameras: cameras.filter(isPageIndexable).map((c) => ({ loc: cameraUrl(c), lastmod: contentDate(c) })),
  // Google only counts a video that is in the rendered page without a click, so this file exists only when the player is
  // (in the HTML, or started automatically by the page script).
  ...(SITE.loadPlayerOnClick && !SITE.autoStartPlayer ? {} : {
    videos: cameras.filter(isVideoIndexable)
      .map((c) => ({ loc: cameraUrl(c), lastmod: contentDate(c), video: c })),
  }),
  // One file per language (sitemap-ja.xml ...), listing only translated, indexable pages.
  ...Object.fromEntries(LOCALE_CODES.map((l) => [l, [
    { loc: localeHome(l), lastmod: all },
    ...localeCountries(l).map((c) => ({ loc: localeCountryUrl(l, c), lastmod: lastChanged(camerasInCountry(c.code)) })),
  ]])),
};

export const sitemapGroups = Object.keys(groups).filter((g) => groups[g].length);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const abs = (path: string) => new URL(path, SITE.url).href;
const lastmodTag = (d?: string | null) => (d ? `<lastmod>${d.slice(0, 10)}</lastmod>` : '');
const videoTag = (c: Camera) =>
  `<video:video><video:thumbnail_loc>${esc(thumbnailFor(c))}</video:thumbnail_loc><video:title>${esc(cameraH1(c))}</video:title>` +
  `<video:description>${esc(c.description.slice(0, 2048))}</video:description>` +
  `<video:player_loc>https://www.youtube.com/embed/${encodeURIComponent(c.youtubeVideoId)}</video:player_loc>` +
  `<video:publication_date>${esc(c.uploadDate!)}</video:publication_date><video:live>yes</video:live></video:video>`;

export function sitemapFile(group: string) {
  const video = groups[group].some((e) => e.video);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${video ? ' xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"' : ''}>
${groups[group].map((e) => `  <url><loc>${abs(e.loc)}</loc>${lastmodTag(e.lastmod)}${e.video ? videoTag(e.video) : ''}</url>`).join('\n')}
</urlset>
`;
}

export function sitemapIndex() {
  const latest = (g: string) => groups[g].map((e) => e.lastmod).filter(Boolean).sort().at(-1);
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapGroups.map((g) => `  <sitemap><loc>${abs(`/sitemap-${g}.xml`)}</loc>${lastmodTag(latest(g))}</sitemap>`).join('\n')}
</sitemapindex>
`;
}
export const xmlHeaders = { 'Content-Type': 'application/xml; charset=utf-8' };
