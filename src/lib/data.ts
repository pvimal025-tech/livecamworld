import camerasRaw from '../data/cameras.json';
import countriesRaw from '../data/countries.json';
import citiesRaw from '../data/cities.json';
import categoriesRaw from '../data/categories.json';
import continentsRaw from '../data/continents.json';
import { cameraSearchEligible } from './indexing';
import { LIVE_FRESH_DAYS, checkedWithinAt, shownStatusAt } from './freshness.mjs';

export type Verification = 'verified' | 'unverified' | 'failed';
export type Availability = 'live' | 'offline' | 'unknown';
export type Embedding = 'allowed' | 'not-allowed' | 'unverified';

export interface Camera {
  id: string;
  name: string;
  countryCode: string;
  citySlug: string | null;
  category: string;
  youtubeVideoId: string;
  thumbnail: string | null;
  description: string;
  whatYouCanSee: string[];
  /**
   * Camera-specific viewing advice written from the sources below (operator's stream text, official site, schedules).
   * Shown instead of the category's generic advice. Never invented: each tip must be supported by a listed source.
   */
  viewingTips?: string[];
  /** References used for this camera's editorial text, shown on the page under "Sources". */
  sources?: { title: string; url: string }[];
  sourceName: string;
  sourceUrl: string;
  /** YouTube channel of the owner, saved by the stream check so that a restarted stream can be found again. */
  channelId?: string;
  embeddingPermission: Embedding;
  verificationStatus: Verification;
  locationVerified: boolean;
  availabilityStatus: Availability;
  lastChecked: string | null;
  uploadDate: string | null;
  /** ISO date-time the current live broadcast started. Required for BroadcastEvent markup. */
  liveStartDate?: string | null;
  latitude: number | null;
  longitude: number | null;
  addedDate: string;
  /** Last edit to the camera's text, location or video (YYYY-MM-DD). Optional. */
  contentUpdatedAt?: string | null;
  /** Editorial review of an existing source-attributed listing; NOT location verification. */
  editorialReviewedAt?: string | null;
  /** A person's decision on this page (scripts/apply-human-review.mjs). AI-assisted batches never set it. */
  humanReview?: import('./quality').HumanReview | null;
  /** Removed camera: the id of the camera its URL 301-redirects to. */
  redirectTo?: string;
  /** Why the embed is on hold (link to YouTube only) although the owner allows embedding. */
  embedHold?: string;
  /** Withdrawn from search after an individual assessment ("YYYY-MM-DD: reason"); the page stays for visitors. */
  searchExcluded?: string;
  /** Last time the stream check changed availability or embedding (YYYY-MM-DD). Set by verify-youtube. Optional. */
  statusChangedAt?: string | null;
  /** The owner's stream title at the last live check (set by verify-youtube); evidence for matching a restarted stream. */
  streamTitle?: string;
  // ---- Naming (all optional; see cameraDisplayName, cameraH1 and cameraTitle). `name` stays the listing name. ----
  /** Short label for cards, lists, breadcrumbs and search: the landmark or subject only (location is shown beside it). */
  displayName?: string;
  /** Detail-page H1 when the rule "<displayName> Live Webcam" does not read naturally (e.g. "Fremont Street Live Cam 2"). */
  h1?: string;
  /** SEO <title> override. Set only where the generated title had a demonstrated problem. */
  seoTitle?: string;
  /** Official or local-language name of the place, shown on the camera page and searchable (e.g. Polish name). */
  originalName?: string;
  /** Other verified names and spellings visitors may search for. Search only; never shown as the name. */
  aliases?: string[];
  featured: boolean;
  listed: boolean;
  notes?: string;
}

export interface Country {
  code: string;
  isoNumeric: string;
  slug: string;
  name: string;
  continent: string;
  flag: string;
  capital: string;
  languages: string;
  timeZone: string;
  currency: string;
  intro: string;
  highlights: string[];
  image?: string | null;
}

export interface City {
  slug: string;
  name: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  description: string;
  image?: string | null;
  /** State, province or region, used only to group cities on large country pages. */
  region?: string | null;
  /**
   * Researched viewing guide (docs/seo/37): what the listed cameras show and how they differ, plus seasonal context.
   * Every sentence comes from the cameras' own research or from the listed sources; nothing is observed or invented.
   */
  guide?: { researched: string; paragraphs: string[]; sources: { name: string; url: string }[] };
}

export interface Category { slug: string; name: string; title: string; icon: string; description: string; intro: string }
export interface Continent { slug: string; name: string; description: string; intro: string; bounds: [[number, number], [number, number]] }

export const countries = countriesRaw as Country[];
export const cities = citiesRaw as City[];
export const categories = categoriesRaw as Category[];
export const continents = continentsRaw as Continent[];

/** Every camera that is listed on the site, newest first. */
export const cameras: Camera[] = (camerasRaw as Camera[])
  .filter((c) => c.listed)
  .sort((a, b) => b.addedDate.localeCompare(a.addedDate));

/** Cycles through the countries so that a long list does not open with dozens of cameras from one place. */
export function mixedByCountry(list: Camera[], key: (c: Camera) => string = (c) => c.countryCode) {
  const seen = new Map<string, number>();
  return list
    .map((camera) => { const k = key(camera); const n = seen.get(k) ?? 0; seen.set(k, n + 1); return { camera, n }; })
    .sort((a, b) => a.n - b.n)
    .map((x) => x.camera);
}

export const isVerified = (c: Camera) => c.verificationStatus === 'verified';
/** A camera can show a map marker only if its own coordinates have been verified. */
export const hasVerifiedLocation = (c: Camera) =>
  c.locationVerified && typeof c.latitude === 'number' && typeof c.longitude === 'number';
/**
 * Playable on this site: the owner allows embedding on YouTube, and we have not put the embed on hold. embedHold records why
 * we show only a link to YouTube although embedding is technically allowed (owner terms whose meaning for embedding is
 * unresolved; see docs/cameras/permissions-review.md). It is our decision, never presented as the owner's.
 */
export const canEmbed = (c: Camera) => c.embeddingPermission === 'allowed' && !c.embedHold;
/** Live at the last stream check (see shownStatus for the date-aware status shown on pages). */
export const isAvailable = (c: Camera) => c.availabilityStatus === 'live';
/** Index useful, reviewed listings without inventing a precise camera location. */
export const isPageIndexable = cameraSearchEligible;
/** A camera can be submitted as a video only when its page is indexable, it embeds, is live and has an upload date. */
// Fresh live, not merely stored live: a build made long after the last check must not describe the stream as a playable
// video (VideoObject, video sitemap). Same 7-day rule as the LIVE badge and BroadcastEvent (doc 41).
export const isVideoIndexable = (c: Camera) => isPageIndexable(c) && isVerified(c) && canEmbed(c) && isFreshLive(c) && !!c.uploadDate;
/**
 * Date of the last meaningful change to a camera page: added, content edited, stream replaced or status changed.
 * A routine check that changes nothing does not move it, so sitemap lastmod stays honest.
 */
export const contentDate = (c: Camera) =>
  [c.addedDate, c.contentUpdatedAt, c.statusChangedAt].filter((d): d is string => !!d).map((d) => d.slice(0, 10)).sort().at(-1)!;
/** Latest content change among a page's indexable cameras. */
export const lastChanged = (list: Camera[]) => list.filter(isPageIndexable).map(contentDate).sort().at(-1) ?? null;

export const countryByCode = (code: string) => countries.find((c) => c.code === code);
export const cityBySlug = (countryCode: string, slug: string | null) =>
  slug ? cities.find((c) => c.slug === slug && c.countryCode === countryCode) : undefined;
export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);
export const continentBySlug = (slug: string) => continents.find((c) => c.slug === slug);

export const camerasInCountry = (code: string) => cameras.filter((c) => c.countryCode === code);
export const camerasInCity = (code: string, slug: string) =>
  cameras.filter((c) => c.countryCode === code && c.citySlug === slug);

/** Countries and cities get their own page only when at least one camera is listed there. */
export const countriesWithCameras = () => countries.filter((c) => camerasInCountry(c.code).length > 0);
/**
 * Mount Fuji hub (/japan-live-cams/mount-fuji/): Japanese cameras whose own data says Mount Fuji is in view, in the
 * name, the "What you can see" list or the description. "Fuji" alone is not enough (Fuji TV, Fuji City streets).
 * A camera counts as a distant view when Fuji is only visible on clear days or is mentioned only in the description.
 */
const FUJI_RE = /\bMount Fuji\b|\bMt\.? Fuji\b/;
export const FUJI_HUB_SLUG = 'mount-fuji';
export const fujiViewCameras = () => cameras.filter((c) => c.countryCode === 'JP' && isPageIndexable(c) &&
  (FUJI_RE.test(c.name) || c.whatYouCanSee.some((s) => FUJI_RE.test(s)) || FUJI_RE.test(c.description)));
export const isFujiDistantView = (c: Camera) => !FUJI_RE.test(c.name) &&
  (!c.whatYouCanSee.some((s) => FUJI_RE.test(s)) || c.whatYouCanSee.some((s) => FUJI_RE.test(s) && /clear (days|mornings)/i.test(s)));
export const fujiHubUrl = () => `${countryUrl(countryByCode('JP')!)}${FUJI_HUB_SLUG}/`;
export const isFujiView = (c: Camera) => fujiViewCameras().includes(c);

export const citiesWithCameras = () =>
  cities.filter((c) => countryByCode(c.countryCode) && camerasInCity(c.countryCode, c.slug).length > 0);

/** A place page may be indexed when it contains a useful, indexable listing. */
export const countryIndexable = (code: string) => camerasInCountry(code).some(isPageIndexable);
export const cityIndexable = (code: string, slug: string) => camerasInCity(code, slug).some(isPageIndexable);

export const verifiedCount = (list: Camera[]) => list.filter(isVerified).length;

/** Counts the recorded check results; not a real-time count or a claim of location verification. */
export const listingStatusSummary = (list: Camera[]) => {
  const latest = list.map(c => c.lastChecked).filter((d): d is string => !!d).sort().at(-1);
  const live = list.filter(c => c.availabilityStatus === 'live' && c.lastChecked).length;
  const offline = list.filter(c => c.availabilityStatus === 'offline' && c.lastChecked).length;
  const unknown = list.length - live - offline;
  return `${live} live at their last check, ${offline} offline, ${unknown} unknown. ${latest ? `Most recent check: ${formatDate(latest)}. ` : ''}Availability can change at any time.`;
};

/**
 * A continent gets a page only when it adds something its country pages do not: at least three verified cameras in
 * at least two countries. Otherwise links go to that continent on the world map.
 */
export const camerasInContinent = (slug: string) => cameras.filter((c) => countryByCode(c.countryCode)?.continent === slug);
export const continentHasPage = (slug: string) => {
  const verified = camerasInContinent(slug).filter(isVerified);
  return verified.length >= 3 && new Set(verified.map((c) => c.countryCode)).size >= 2;
};
export const continentsWithPages = () => continents.filter((c) => continentHasPage(c.slug));
export const continentUrl = (slug: string) => (continentHasPage(slug) ? `/countries/${slug}/` : `/world-map/#${slug}`);

/** Category pages exist when listed, and require multiple useful indexable listings. */
export const CATEGORY_MIN_INDEXABLE = 3;
export const camerasInCategory = (slug: string) => cameras.filter((c) => c.category === slug);
export const categoriesWithCameras = () => categories.filter((c) => camerasInCategory(c.slug).length > 0);
export const categoryIndexable = (slug: string) => camerasInCategory(slug).filter(isPageIndexable).length >= CATEGORY_MIN_INDEXABLE;
export const categoryUrl = (c: Category) => `/live-cams/${c.slug}/`;

/** Most recent stream check among indexable listings, distinct from content lastmod. */
export const lastUpdated = (list: Camera[]) =>
  list.filter(isPageIndexable).map((c) => c.lastChecked ?? c.addedDate).sort().at(-1) ?? null;

/**
 * What the recorded checks really say about a list. Cameras are not all checked on the same day (a partial check, a
 * failed daily run or a manual recheck leaves different dates), so a single "check on <date>" must never be implied:
 * `from`/`to` are the oldest and newest check dates, and `live` counts cameras live at a check that is still inside the
 * freshness window (the same rule as the badges). `sameDay` is true only when every checked camera shares one date.
 */
export const checkSummary = (list: Camera[]) => {
  const dates = list.map((c) => c.lastChecked).filter((d): d is string => !!d).sort();
  const from = dates[0] ?? null, to = dates.at(-1) ?? null;
  return { total: list.length, checked: dates.length, live: list.filter(isFreshLive).length, from, to, sameDay: !!from && from.slice(0, 10) === to!.slice(0, 10) };
};
/** "on 2 January 2027" or "between 29 December 2026 and 2 January 2027"; null when nothing was checked. */
export const checkDates = (s: ReturnType<typeof checkSummary>) =>
  !s.from ? null : s.sameDay ? `on ${formatDate(s.from)}` : `between ${formatDate(s.from)} and ${formatDate(s.to!)}`;

/** Camera name as a heading: adds "Live Webcam" unless the name already says cam, camera or webcam. */
export const cameraHeading = (c: Camera) => {
  const name = c.name.replace(/\bLive (?:Cam|Camera|Webcam)s?\b/gi, 'Live Webcam').replace(/\bCam\b/g, 'Camera');
  return /\bLive Webcam\b/i.test(name) ? name : name + ' Live Webcam';
};

/** The short name shown on cards, lists, breadcrumbs, search, map and the Multi-Cam Wall. */
export const cameraDisplayName = (c: Camera) => c.displayName ?? c.name;
/**
 * The detail-page H1: "<display name> Live Webcam", or the explicit h1. It never repeats the city and country:
 * the line under the H1 shows them with the flag.
 */
export const cameraH1 = (c: Camera) => {
  if (c.h1) return c.h1;
  if (!c.displayName) return cameraHeading(c);
  return /\bLive (?:Webcam|Cam|Camera)\b/i.test(c.displayName) ? c.displayName : `${c.displayName} Live Webcam`;
};

export const cameraUrl = (c: Camera) => `/camera/${c.id}/`;
export const countryUrl = (c: Country) => `/${c.slug}/`;
export const cityUrl = (city: City) => {
  const country = countryByCode(city.countryCode)!;
  return `/${country.slug}/${city.slug}/`;
};

/**
 * State, prefecture, province or region pages. A hub exists only when its cities hold at least STATE_MIN_CAMERAS
 * verified cameras in at least STATE_MIN_CITIES different cities, so no thin state pages are published. City URLs are
 * unchanged: a hub is an extra page at /{country}/{kind}/{slug}/ that links to them.
 */
export const STATE_MIN_CAMERAS = 3;
export const STATE_MIN_CITIES = 2;
export const regionKind = (code: string) => ({ US: 'state', JP: 'prefecture', CA: 'province' } as Record<string, string>)[code] ?? 'region';
export const regionSlug = (name: string) =>
  name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export interface StateHub { country: Country; name: string; slug: string; kind: string; cities: City[]; cameras: Camera[] }
let hubCache: StateHub[] | null = null;
export const stateHubs = (): StateHub[] => (hubCache ??= (() => {
  const groups = new Map<string, City[]>();
  for (const city of cities) {
    if (!city.region || !countryByCode(city.countryCode)) continue;
    const k = `${city.countryCode}|${city.region}`;
    groups.set(k, [...(groups.get(k) ?? []), city]);
  }
  const out: StateHub[] = [];
  for (const [k, list] of groups) {
    const [code, name] = k.split('|');
    const withVerified = list.filter((c) => camerasInCity(code, c.slug).some(isVerified));
    const cams = list.flatMap((c) => camerasInCity(code, c.slug));
    if (withVerified.length < STATE_MIN_CITIES || verifiedCount(cams) < STATE_MIN_CAMERAS) continue;
    const country = countryByCode(code)!;
    out.push({
      country, name, slug: regionSlug(name), kind: regionKind(code),
      cities: list.filter((c) => camerasInCity(code, c.slug).length > 0).sort((a, b) => camerasInCity(code, b.slug).length - camerasInCity(code, a.slug).length || a.name.localeCompare(b.name)),
      cameras: cams.sort((a, b) => b.addedDate.localeCompare(a.addedDate)),
    });
  }
  return out.sort((a, b) => a.country.name.localeCompare(b.country.name) || b.cameras.length - a.cameras.length);
})());
export const stateUrl = (h: StateHub) => `/${h.country.slug}/${h.kind}/${h.slug}/`;
export const stateHubFor = (code: string, region: string | null | undefined) =>
  region ? stateHubs().find((h) => h.country.code === code && h.name === region) : undefined;

/** "the United States", "the Netherlands", otherwise the plain name, for use inside sentences. */
export const countryInSentence = (c: Country) => (/^(United |Netherlands|Philippines|Czech)/.test(c.name) ? `the ${c.name}` : c.name);

/** Countries with a single time zone, used when a camera has no city (e.g. a safari waterhole). */
const COUNTRY_TIME_ZONE: Record<string, string> = {
  ZA: 'Africa/Johannesburg', NA: 'Africa/Windhoek', VG: 'America/Tortola', KE: 'Africa/Nairobi', TZ: 'Africa/Dar_es_Salaam',
  BW: 'Africa/Gaborone', ZW: 'Africa/Harare', PH: 'Asia/Manila', PA: 'America/Panama',
};
/** IANA time zone of the camera: its city's zone, otherwise its country's single zone. */
export const cameraTimeZone = (c: Camera) => cityBySlug(c.countryCode, c.citySlug)?.timeZone ?? COUNTRY_TIME_ZONE[c.countryCode] ?? null;

export const thumbnailFor = (c: Camera) =>
  c.thumbnail ?? `https://i.ytimg.com/vi/${encodeURIComponent(c.youtubeVideoId)}/hqdefault.jpg`;
/**
 * Card image: YouTube's 16:9 320x180 preview (about half the bytes of the 480x360 one, and no black bars), with the
 * 480 px version offered to high-density screens. Custom thumbnails are used as they are.
 */
export const cardImage = (c: Camera) => {
  if (c.thumbnail) return { src: c.thumbnail, srcset: undefined };
  const base = `https://i.ytimg.com/vi/${encodeURIComponent(c.youtubeVideoId)}`;
  return { src: `${base}/mqdefault.jpg`, srcset: `${base}/mqdefault.jpg 320w, ${base}/hqdefault.jpg 480w` };
};
export const CARD_SIZES = '(min-width: 1280px) 300px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw';

/**
 * Large preview image (camera page player, homepage hero), in YouTube's real sizes:
 *  - phones (viewport under 768 px): sddefault, 640 px wide, whatever the screen density. The image is shown at about
 *    360-430 CSS px, so 640 px stays sharp at up to 1.5-1.8x, and replaces a 1280 px file of up to ~430 KB;
 *  - wider screens: `srcset`, so tablets, desktops and high-density screens still get maxresdefault (1280 px);
 *  - `src` is hqdefault (480 px), which YouTube makes for every video: browsers without srcset, and the fallback.
 * The 4:3 sizes (hqdefault, sddefault) carry letterbox bars that object-cover crops away in the 16:9 frame.
 * About 6% of the videos have no maxresdefault and 3% no sddefault: YouTube then answers 404 with a 120x90 grey
 * placeholder. PREVIEW_ONLOAD / PREVIEW_ONERROR switch to hqdefault in both cases, and hide the image if that fails too.
 */
export const PREVIEW_MOBILE_MEDIA = '(max-width: 767px)';
/**
 * Phones in portrait (viewport up to 480 px, i.e. nearly all of them) get hqdefault.jpg instead: 480 px wide, made by
 * YouTube for every video, and 13-45 KB against 36-77 KB for sddefault.webp (4 cameras sampled 2026-12-28; hqdefault's
 * WebP was larger than its JPEG in 3 of 4). Shown at ~360-430 CSS px behind the play button, side-by-side screenshots
 * at 2.6x density showed no visible difference worth the extra bytes. The LCP image on a camera page, so this is the
 * single biggest saving for mobile LCP (doc 27/28). Same rule for every phone: no device or test-specific branch.
 */
export const PREVIEW_SMALL_MEDIA = '(max-width: 480px)';
/**
 * The same two large sizes are also offered as WebP (i.ytimg.com/vi_webp/…), which YouTube publishes alongside the JPEG:
 * same pixels, about 41% fewer bytes (sample of 41 cameras, 2026-12-28: 2.63 MB JPEG vs 1.54 MB WebP; WebP was present
 * for every video that had the JPEG). Browsers without WebP use the JPEG <source>/<img>. hqdefault stays JPEG: its WebP
 * is often larger.
 */
export const previewImage = (c: Camera) => {
  if (c.thumbnail) return { src: c.thumbnail, srcset: undefined, small: undefined, mobile: undefined, webpSrcset: undefined, webpMobile: undefined };
  const id = encodeURIComponent(c.youtubeVideoId);
  const base = `https://i.ytimg.com/vi/${id}`;
  const webp = `https://i.ytimg.com/vi_webp/${id}`;
  return {
    src: `${base}/hqdefault.jpg`, srcset: `${base}/sddefault.jpg 640w, ${base}/maxresdefault.jpg 1280w`, small: `${base}/hqdefault.jpg`, mobile: `${base}/sddefault.jpg`,
    webpSrcset: `${webp}/sddefault.webp 640w, ${webp}/maxresdefault.webp 1280w`, webpMobile: `${webp}/sddefault.webp`,
  };
};
// Steps down one size at a time: maxresdefault → sddefault → hqdefault → hidden (the dark frame shows), always as JPEG
// once a step is taken. The <source> elements and srcset are dropped at the first step so the browser cannot pick the
// missing size again.
const PREVIEW_FALLBACK = "function(i){var s=i.currentSrc||i.src,n=/maxresdefault/.test(s)?'sddefault':/sddefault/.test(s)?'hqdefault':'';if(!n){i.style.display='none';return}if(i.parentNode.tagName==='PICTURE')i.parentNode.querySelectorAll('source').forEach(function(e){e.remove()});i.removeAttribute('srcset');i.src=s.replace('/vi_webp/','/vi/').replace(/\\/[a-z0-9]+default\\.(jpg|webp)$/,'/'+n+'.jpg')}";
/** Inline handlers for a previewImage() <img>: a missing size (error, or YouTube's 120 px placeholder) → hqdefault. */
export const PREVIEW_ONERROR = `(${PREVIEW_FALLBACK})(this)`;
// YouTube answers a missing size with HTTP 404 *and* a valid 120x90 grey image, so browsers fire load, not error. The
// img's own naturalWidth cannot tell (with srcset it is scaled by the chosen density: 81 px, 68 px...), so the file is
// measured again in a plain Image (already cached, no new download). No < or > in these handlers: simple HTML scanners,
// such as scripts/test-dist.mjs, read the first > as the end of the tag.
export const PREVIEW_ONLOAD = `(function(i){var t=new Image();t.onload=function(){if(t.naturalWidth===120)(${PREVIEW_FALLBACK})(i)};t.src=i.currentSrc||i.src})(this)`;

/** Great-circle distance in km. */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Where a camera is: its confirmed position, otherwise the centre of the city it is listed under. */
const positionOf = (c: Camera) =>
  hasVerifiedLocation(c) ? { latitude: c.latitude!, longitude: c.longitude! } : cityBySlug(c.countryCode, c.citySlug) ?? null;
/** Other cameras within `maxKm`, nearest first. */
export function nearbyCameras(cam: Camera, maxKm = 600) {
  const from = positionOf(cam);
  if (!from) return [];
  return cameras
    .filter((o) => o.id !== cam.id)
    .map((o) => ({ camera: o, to: positionOf(o) }))
    .filter((x) => x.to)
    .map((x) => ({ camera: x.camera, km: distanceKm(from, x.to!) }))
    .filter((x) => x.km <= maxKm)
    .sort((a, b) => a.km - b.km);
}

// Words that appear in lowercase somewhere in our camera descriptions are ordinary words, not names.
let commonWords: Set<string> | undefined;
/**
 * A "What you can see" item ("Streets of the Temple Bar quarter") placed mid-sentence: the first letter is
 * lowercased only when the first word is an ordinary word, so names such as "Capital Tower" or "Tokyo" keep it.
 */
export function inSentence(item: string) {
  commonWords ??= new Set(cameras.flatMap((c) => c.description.match(/\b[a-z][a-z'-]+\b/g) ?? []));
  const first = item.split(/\s+/)[0];
  const next = item.split(/\s+/)[1] ?? '';
  const ordinary = /^(The|A|An)$/.test(first) || (commonWords.has(first.toLowerCase()) && !/^[A-Z]/.test(next));
  return ordinary ? first[0].toLowerCase() + item.slice(1) : item;
}

export function relatedCameras(cam: Camera, limit = 6) {
  const score = (o: Camera) =>
    (o.citySlug && o.citySlug === cam.citySlug && o.countryCode === cam.countryCode ? 3 : 0) +
    (o.countryCode === cam.countryCode ? 2 : 0) +
    (o.category === cam.category ? 2 : 0) +
    (countryByCode(o.countryCode)?.continent === countryByCode(cam.countryCode)?.continent ? 1 : 0) +
    (isVerified(o) ? 1 : 0) -
    (o.availabilityStatus === 'offline' ? 3 : 0);
  const from = positionOf(cam);
  return cameras
    .filter((o) => o.id !== cam.id)
    .map((o) => ({ o, s: score(o), to: positionOf(o) }))
    .filter((x) => x.s > 0)
    // Equal scores: the closer camera first, so a Dublin page suggests Irish and British views before Spanish ones.
    .sort((a, b) => b.s - a.s || (from && a.to && b.to ? distanceKm(from, a.to) - distanceKm(from, b.to) : a.to ? -1 : b.to ? 1 : 0))
    .slice(0, limit)
    .map((x) => x.o);
}

export const verificationLabel = (c: Camera) =>
  c.verificationStatus === 'verified' ? 'Verified' : c.verificationStatus === 'failed' ? 'Failed check' : 'Unverified';
/**
 * The status a page may show without a date. A "live" result older than LIVE_FRESH_DAYS at build time is shown as unknown,
 * so a site rebuilt without new checks never keeps calling a stopped stream live. Dated sentences keep the real result.
 */
export { LIVE_FRESH_DAYS };
// GLC_BUILD_NOW (ISO date) exists only for the stale-build test (scripts/test-stale-build.mjs): it builds the site as if
// it were 8, 14 or 30 days after the last check. Production builds never set it.
const BUILD_NOW_OVERRIDE = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.GLC_BUILD_NOW;
const BUILT_AT = BUILD_NOW_OVERRIDE ? Date.parse(BUILD_NOW_OVERRIDE) : Date.now();
/** The build day (UTC), YYYY-MM-DD, for date comparisons in src/lib/quality.ts. */
export const BUILD_DAY = new Date(BUILT_AT).toISOString().slice(0, 10);
export const checkedWithin = (c: Camera, days: number) => checkedWithinAt(c.lastChecked, days, BUILT_AT);
export const shownStatus = (c: Camera): Camera['availabilityStatus'] => shownStatusAt(c, BUILT_AT) as Camera['availabilityStatus'];
/** Live at a check no older than LIVE_FRESH_DAYS at build time. Use this, not isAvailable, for anything undated. */
export const isFreshLive = (c: Camera) => shownStatus(c) === 'live';
export const availabilityLabel = (c: Camera) =>
  c.availabilityStatus === 'live' ? 'Live' : c.availabilityStatus === 'offline' ? 'Offline' : 'Availability unknown';

export function formatDate(iso: string | null) {
  if (!iso) return 'Not yet checked';
  return new Date(iso + (iso.length === 10 ? 'T00:00:00Z' : '')).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}
