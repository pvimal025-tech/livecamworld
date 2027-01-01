// Search helpers: page titles, geo meta and structured data built from the camera database.
import { SITE } from '../config';
import { cameraUrl, cityUrl, countryByCode, countryUrl, cameraHeading, cameraDisplayName } from './data';
import type { Camera, City, Country } from './data';

import overrides from '../data/search-overrides.json';

export const hasCamWord = (name: string) => /\b(web)?cam(era)?s?\b/i.test(name);

interface Override { title?: string; description?: string; until?: string }
const active = (o?: Override) => (o && (!o.until || new Date().toISOString().slice(0, 10) <= o.until) ? o : undefined);
/** Reviewed title and description for a page with demonstrated search demand (src/data/search-overrides.json). */
export const cameraOverride = (id: string) => active((overrides.camera as Record<string, Override>)[id]);
export const cityOverride = (countryCode: string, slug: string, count: number) => {
  const o = active((overrides.city as Record<string, Override>)[`${countryCode}/${slug}`]);
  return o && { title: o.title, description: o.description?.replaceAll('{count}', String(count)) };
};

/** Page title for a camera: "<name> Live Webcam, <city>" without repeating words already in the name. */
export function cameraTitle(camera: Camera, city?: City, country?: Country) {
  const shortNames: Record<string, string> = {
    'deerfield-beach-surf-cam': 'Deerfield Beach Surf Live Webcam',
    // 2026-12-24: the generated titles repeated a word ("Beach Beach", "Live Live").
    'deerfield-beach-beach-cam': 'Deerfield Beach Main Beach Live Webcam',
    'sydney-harbour-visiontvaustralia': 'Sydney Harbour Ferries & Boats Live Webcam', // 'Sydney Harbour Live Webcam' is the WebcamSydney camera
    'south-fork-snake-river-palisades-creek': 'South Fork Snake River Live Webcam',
    'uw-quad-cherry-blossom-cam': 'UW Quad Cherry Blossom Live Webcam',
    'fujiyoshida-arakurayama-sengen-park-chureito': 'Chureito Pagoda & Mount Fuji Live Webcam',
    'tokyo-shinjuku-5-chome-crossing-teikei': 'Shinjuku 5-chome Crossing Live Webcam',
  };
  if (camera.seoTitle) return camera.seoTitle;
  const reviewed = cameraOverride(camera.id)?.title;
  if (reviewed) return reviewed;
  if (shortNames[camera.id]) return shortNames[camera.id];
  const base = cameraHeading(camera);
  const placeName = city?.name ?? country?.name;
  const full = placeName && !camera.name.toLowerCase().includes(placeName.toLowerCase()) ? base + ', ' + placeName : base;
  return full.length <= 60 ? full : base;
}

/** The first wording that still fits in a search result once " | GlobeLiveCams" is added (about 60 characters), else the last. */
export const fitTitle = (options: string[]) =>
  options.find((t) => `${t} | ${SITE.name}`.length <= 60) ?? options[options.length - 1];

export interface Geo { lat: number; lon: number; placename: string; region: string }

// ---- Structured data. Each thing has one @id, used on every page that mentions it. ----
export const abs = (path: string) => new URL(path, SITE.url).href;
/** The site itself, named in full because search engines do not look up an @id from another page. */
export const websiteRef = { '@type': 'WebSite', '@id': `${SITE.url}/#website`, name: SITE.name, url: `${SITE.url}/` };

export const countryLd = (c: Country) => ({ '@type': 'Country', '@id': `${abs(countryUrl(c))}#country`, name: c.name, url: abs(countryUrl(c)) });
export const cityLd = (c: City) => ({
  '@type': 'City', '@id': `${abs(cityUrl(c))}#city`, name: c.name, url: abs(cityUrl(c)),
  geo: { '@type': 'GeoCoordinates', latitude: c.latitude, longitude: c.longitude },
  containedInPlace: countryLd(countryByCode(c.countryCode)!),
});

/** A page that lists cameras or other pages. `items` must be the same list, in the same order, that the page shows. */
export const collectionLd = (o: { path: string; name: string; description?: string; about?: object; inLanguage?: string; items: { name: string; path: string }[] }) => ({
  '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': `${abs(o.path)}#webpage`, url: abs(o.path), name: o.name,
  ...(o.description ? { description: o.description } : {}),
  inLanguage: o.inLanguage ?? SITE.locale, isPartOf: websiteRef,
  ...(o.about ? { about: o.about } : {}),
  mainEntity: {
    '@type': 'ItemList', numberOfItems: o.items.length,
    itemListElement: o.items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(x.path), name: x.name })),
  },
});
export const cameraItems = (list: Camera[]) => list.map((c) => ({ name: cameraDisplayName(c), path: cameraUrl(c) }));
