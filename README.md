# GlobeLiveCams

**Explore the World Through Live Cameras.** A fast, fully static directory of publicly available live webcams for https://globelivecams.com, built with Astro, TypeScript and Tailwind CSS. It builds to plain HTML files, so it needs no Node.js server. It is hosted on Cloudflare (Workers static assets, Free plan), which builds and deploys every push to `main`. Vercel holds an older copy as a manually maintained emergency backup; see [docs/hosting-cloudflare.md](docs/hosting-cloudflare.md).

## Quick start

```bash
npm install          # Node.js 20 or newer (22 recommended)
npm run dev          # local dev server at http://localhost:4321
npm run build        # checks the data, builds to dist/, then checks every page
npm run seo:health   # writes docs/seo/health-report.md from the last build
npm run check:live   # after a deploy: checks redirects, status codes and canonicals on the live site
npm run preview      # serves dist/ locally
```

Deployment (FTP, GitHub Actions, DNS, HTTPS) is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## What is in the box

| Feature | Where |
| --- | --- |
| Homepage: hero search, world map, featured, categories, countries, cities, continents, recently added, destinations, trust section, FAQ | `src/pages/index.astro` |
| Camera explorer with filters (keyword, continent, country, city, category, status), sorting, shareable URLs, empty state | `src/pages/cameras/index.astro` |
| Camera pages: breadcrumbs, click-to-load YouTube player, source, verification panel, description, what you can see, location, destination background, related cameras, same-country cameras, FAQ, share and copy link | `src/pages/camera/[id].astro` |
| Country pages `/<country>-live-cams/` and city pages `/<country>-live-cams/<city>/` | `src/pages/[country]/` |
| Interactive world map (pre-rendered SVG, continent zoom, clickable countries, verified-location markers) | `src/components/WorldMap.astro` |
| Working search with suggestions (keyboard accessible) and a results page | `src/scripts/search.ts`, `src/pages/search.astro`, `/search-index.json` |
| Continent pages (`/countries/<continent>/`) and "Where is it daytime now?" | `src/pages/countries/[continent].astro`, `src/pages/daylight-now.astro` |
| Visitor events for Tag Manager | `src/scripts/track.ts` ([docs](docs/seo/08-measurement.md)) |
| About, Contact, Privacy, Terms, Copyright and Removal, FAQ, HTML sitemap, custom 404 | `src/pages/*.astro` |
| SEO: unique titles and descriptions, canonicals, Open Graph, Twitter cards, `sitemap.xml`, `robots.txt`, `llms.txt`, JSON-LD (Organization, WebSite + SearchAction, BreadcrumbList, CollectionPage/ItemList, FAQPage, VideoObject, BroadcastEvent) | `src/layouts/BaseLayout.astro`, `src/pages/*.ts` |
| AdSense-ready slots (off by default, never over players) | `src/components/AdSlot.astro`, `src/config.ts` |
| IIS config: HTTPS and www redirects, trailing slash, 404 page, MIME types, caching, security headers | `public/web.config` |

JavaScript is small and only where needed (menu, search, filters, map zoom, player, share). No video loads until the visitor presses play, and the player uses `youtube-nocookie.com`.

## The camera database

All content lives in `src/data/`:

- `cameras.json`: the cameras (one object each, see below)
- `countries.json`: country facts and intro text (45 countries)
- `cities.json`: city descriptions and city-centre coordinates (250 cities)
- `categories.json`, `continents.json`, `faq-home.json`

### Adding a camera

Add an object to `src/data/cameras.json`:

```json
{
  "id": "paris-eiffel-tower-view",
  "name": "Eiffel Tower View",
  "countryCode": "FR",
  "citySlug": "paris",
  "category": "tourist-attractions",
  "youtubeVideoId": "XXXXXXXXXXX",
  "thumbnail": null,
  "description": "Unique description of this camera, written by you.",
  "whatYouCanSee": ["The Eiffel Tower", "The Seine"],
  "sourceName": "Official channel name",
  "sourceUrl": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "embeddingPermission": "allowed",
  "verificationStatus": "verified",
  "locationVerified": true,
  "availabilityStatus": "live",
  "lastChecked": "2026-12-07",
  "uploadDate": "2025-05-01",
  "liveStartDate": null,
  "latitude": 48.8584,
  "longitude": 2.2945,
  "addedDate": "2026-12-07",
  "featured": false,
  "listed": true
}
```

Field rules (enforced by `npm run validate:data`, which runs before every build):

- `id`: lowercase words joined by hyphens; becomes `/camera/<id>/`.
- `countryCode` must exist in `countries.json`; `citySlug` must exist in `cities.json` for that country (or be `null`).
- `category`: one of the slugs in `categories.json`.
- `embeddingPermission`: `allowed` | `not-allowed` | `unverified`. With `not-allowed` the page links to the source instead of embedding.
- `verificationStatus`: `verified` | `unverified` | `failed`. **Verified** requires `lastChecked`, a confirmed `embeddingPermission` and `locationVerified: true` with coordinates.
- `availabilityStatus`: `live` | `offline` | `unknown`. Anything other than `unknown` requires `lastChecked`. The "Live at last check" badge only shows on verified cameras.
- `latitude`/`longitude`: the camera's own position. Only used for a map marker when `locationVerified` is true.
- `thumbnail`: `null` uses YouTube's own preview image.
- `uploadDate`: needed for VideoObject structured data. `liveStartDate` (ISO date-time of the current broadcast) is needed for BroadcastEvent.
- `channelId` (optional): the owner's YouTube channel id. It lets the checker suggest a replacement when a channel restarts its stream under a new id.
- `listed: false` hides a camera without deleting it.

### How pages appear automatically

- A **country page** is generated when at least one listed camera is in that country. A **city page** likewise.
- Country, city and camera pages are **indexable** (in `sitemap.xml`, `index, follow`) when they contain a verified camera or a source-attributed listing that passes the separate editorial review policy in `src/lib/indexing.ts`. An editorial review never changes verification or coordinates. Unreviewed/failed listings, internal search and 404 stay noindex. Category pages require three indexable listings.
- To add a new country or city, add it to `countries.json` / `cities.json` with genuine, unique text. `isoNumeric` is the ISO 3166-1 numeric code (used for the map shape).

### Checking YouTube streams

From your own computer (YouTube must be reachable):

```bash
npm run verify:youtube              # report: embeddable?, channel name, live now?
npm run verify:youtube -- --write   # also updates embeddingPermission, availabilityStatus, lastChecked, uploadDate
```

It finds removed videos, disabled embedding, offline or scheduled streams, region blocks, duplicates, invalid ids and streams that restarted under a new id. Problems go to `docs/cameras/review-queue.json`. How to run it every day is in [docs/cameras/MAINTENANCE.md](docs/cameras/MAINTENANCE.md); streams we looked at but did not publish are in `docs/cameras/pending-review.json`.

The script never marks a camera as verified and never sets its location. A person must confirm the channel is the genuine owner and where the camera is (from the owner's description, landmarks or an official page), then set `sourceName`, `verificationStatus`, `locationVerified`, `latitude`, `longitude` and `whatYouCanSee`.

### Current data

430 cameras on 14 December 2026, 412 of them verified. Run `npm run seo:health` for current numbers. The build rejects a stream that is already listed, and warns when checks are more than 14 days old.

## Settings

`src/config.ts`:

- `SITE.loadPlayerOnClick`, `SITE.allowAiTraining`: video indexing and AI training choices, explained in [the master report](docs/seo/09-master-report.md#14-limitations-and-open-decisions).
- `SITE.contactEmail`: create this mailbox before launch (or change it / leave empty to hide).
- `SITE.social`, `SITE.twitterHandle`: only add genuine profiles.
- `ADS.enabled`, `ADS.client`, `ADS.slots`: turn on after AdSense approval. Slots exist on the homepage (2), camera listing, country/city pages and camera pages (below the player and in the sidebar). When enabled, add the AdSense loader script to `BaseLayout.astro` `<head>`, update the privacy policy (an Advertising section appears automatically) and add a consent banner where required (for example a Google-certified CMP for EEA/UK visitors).
- `ADS.showPlaceholders`: dashed outlines for layout review only.

## Images

The design uses generated map art (country silhouettes, a dotted world map) so no stock photos are needed. To add your own destination photography, put licensed images in `public/images/destinations/` (WebP, about 1200 px wide) and set `"image": "/images/destinations/japan.webp"` on the country in `countries.json`. Only use photos you own or that are licensed for this use.

Regenerate icons and the social image with `node scripts/make-images.mjs`.

## Project structure

```
src/
  config.ts            site + ads settings
  data/*.json          the database
  lib/data.ts          types, lookups, publishing rules
  lib/geo.ts           build-time map geometry (no map library is shipped to browsers)
  components/          Header, Footer, Logo, SearchBox, WorldMap, CameraCard, CountryCard, CityCard,
                       YouTubePlayer, ShareBar, StatusBadges, Breadcrumbs, FAQ, AdSlot, ...
  layouts/             BaseLayout (SEO head), PageLayout (text pages)
  pages/               routes, plus sitemap.xml / robots.txt / llms.txt / search-index.json endpoints
  scripts/search.ts    client search
  styles/global.css    Tailwind theme (navy + blue)
public/                web.config, icons, og-image.png, manifest, images/
scripts/               validate-data, verify-youtube, test-dist, make-images
docs/DEPLOYMENT.md
```

## SEO notes

No site can promise rankings. What this build does is make every page technically sound and genuinely useful: one clear H1, unique titles and descriptions, honest structured data that matches visible content, fast pages, internal links between cameras, cities, countries and continents, and no indexable thin pages. The biggest lever from here is adding verified cameras with well-written, specific descriptions.

### December 2026 Search Console noindex fix

See [the URL-level remediation report and deployment checklist](docs/seo/20-gsc-noindex-resolution-2026-12-21.md). Run `npm run check:gsc` after deploying and `npm run test:indexing` before changing editorial eligibility. Node 24 is recommended for the build.
