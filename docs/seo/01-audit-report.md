# 1. SEO audit report: GlobeLiveCams

> **Superseded on 14 December 2026:** the main address is now `https://globelivecams.com` (no www). Ignore any advice below to redirect to www; it would cause a redirect loop. See [05-google-bing-setup.md](05-google-bing-setup.md).

Date: 9 December 2026. Scope: the full Astro source (`src/`, `scripts/`, `public/`, config files), the production build (`dist/`, 111 pages) and the live site at https://www.globelivecams.com.
Evidence beats documentation: where older notes disagreed with the code or the build, the code and build were trusted. `docs/seo-plan-2026-12.md` is superseded by this folder.

## Status legend
- **Fixed**: changed in code and verified in the build.
- **Owner action**: needs an account, a setting or a decision outside the code.
- **Open**: known, not yet done, with the reason.

## Technical SEO

| Finding | Evidence | Status |
|---|---|---|
| Canonical URLs pointed to `globelivecams.com` while the live site serves `www.globelivecams.com` | Live check before the fix: canonical `https://globelivecams.com/`, which 308-redirects to www | Fixed: all canonicals, sitemap, schema and llms.txt use `https://www.globelivecams.com`; live site confirmed 9 Dec |
| `http://globelivecams.com` takes two hops (http → https bare → https www) | `curl` on 9 Dec: `http://globelivecams.com/` → 308 `https://globelivecams.com/` → 308 `https://www.globelivecams.com/` | Owner action: in Vercel → Domains, set `globelivecams.com` to redirect to `www.globelivecams.com` (Vercel then sends one redirect) |
| Trailing-slash consistency | Astro `trailingSlash: 'always'`, Vercel `trailingSlash: true`; `/about` → 308 `/about/` live | OK |
| robots.txt | Allows all, disallows `/search/`, lists the www sitemap | OK |
| XML sitemap | 81 URLs, only indexable pages; `test:dist` fails if a noindex page is listed | OK |
| Sitemap `lastmod` was the build date | Previous build: every URL had the build date | Fixed: dates come from the latest camera check per page; pages without a reliable date have none |
| 404 handling | Live `/this-page-does-not-exist/` returns HTTP 404 with the custom page (noindex) | OK |
| HTTPS and security headers | Live: HSTS (Vercel), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | OK |
| Broken internal links | `test:dist` checks every `href`/`src`: 6,609 internal links, 0 broken | OK |
| Duplicate titles and descriptions | `test:dist` checks all 111 pages: none | OK |
| Meta keywords tag on country, city and camera pages | Long keyword lists in `<meta name="keywords">` | Fixed: removed; `test:dist` now fails if it returns |
| Hard-coded bare domain in Explore page schema | `src/pages/cameras/index.astro` | Fixed: uses `SITE.url`; `test:dist` fails on any bare-domain URL |
| Pagination | Largest list is 38 cameras on `/cameras/` | Not needed yet; revisit above ~150 cameras |
| JavaScript and rendering | All content is static HTML; JS only for search, filters, map zoom, local time and click-to-play | OK: crawlers see everything without JS |

## Indexing rules (unchanged safeguards)

| Page type | Built when | Indexed when | Pages now (indexed / built) |
|---|---|---|---|
| Camera | Camera is listed | Camera is verified | 27 / 38 |
| Country | ≥1 listed camera | ≥1 verified camera | 18 / 23 |
| City | ≥1 listed camera | ≥1 verified camera | 20 / 28 |
| Category | ≥1 listed camera | ≥3 verified cameras | 3 / 7 |
| Search | always | never | 0 / 1 |

Accidental noindex check: `test:dist` fails if `/`, `/cameras/`, `/countries/`, `/cities/`, `/live-cams/`, `/world-map/`, `/about/` or `/faq/` is noindex.

## Keyword targeting and on-page

| Finding | Status |
|---|---|
| Camera H1 was the bare name ("Herald Square") | Fixed: "Herald Square Live Cam, New York" (place added, "Live Cam" not doubled for names that already say cam) |
| Camera descriptions claimed "24/7" without evidence | Fixed: "live" only when the last check found the stream live; offline and unverified wording differ |
| Country and city titles repeated the place name | Fixed: "United States Live Cams: Watch Free Live Webcams", "New York Live Cams: Free Live Webcams in the United States" |
| Homepage did not explain what the site is | Fixed: "What is GlobeLiveCams?" section with counts from the data and a 3-step how-it-works list |
| No landing pages for type-of-view searches | Fixed: `/live-cams/` hub and 7 category pages |
| "Other cities" on city pages were arbitrary | Fixed: nearest cities by great-circle distance, with km |

## Thin and duplicate content

- Pages with only unverified cameras are noindex (11 cameras, 5 countries, 8 cities, 4 categories). This is deliberate: their facts are unconfirmed.
- Single-camera city pages are indexed when the camera is verified. They carry a city description, country facts, local time, an answer paragraph and an FAQ, so they are not empty, but they are the thinnest indexed pages. The fix is more verified cameras, not more text.
- No duplicate routes: categories live only at `/live-cams/{slug}/`; the old `/cameras/?category=` filter still works but is canonicalised to `/cameras/`.

## Structured data

| Type | Where | Status |
|---|---|---|
| Organization (logo ImageObject, email, contactPoint, foundingDate) | Homepage | Improved |
| WebSite + SearchAction | Homepage | OK |
| BreadcrumbList | All inner pages | OK |
| VideoObject + BroadcastEvent | Verified, embeddable camera pages | Name now "… Live Cam"; BroadcastEvent only when live at last check |
| CollectionPage + ItemList | Explore, countries' and cities' pages, category hub and category pages | OK |
| FAQPage | Only where the FAQ is visible on the page, and only on indexable pages | OK (Google limits FAQ rich results to authoritative government and health sites; kept for Bing and AI readers) |
| AboutPage | About | OK |

No ratings, reviews, view counts, partnerships or social profiles are claimed anywhere.

## Performance

| Item | Before | After |
|---|---|---|
| Homepage HTML | 378 KB | 262 KB (including the new explainer section) |
| Cities page HTML | 100 KB | 62 KB |
| Country outlines on cards | Repeated inline on every card | Cached SVG files, lazy-loaded |
| World map | ~180 separate country elements with tooltips | Non-clickable countries merged into one shape; clickable countries, zoom, markers and lists unchanged |
| Below-the-fold homepage sections | Rendered immediately | `content-visibility: auto` on 7 sections |
| Fonts | System fonts (no web fonts) | unchanged |
| Video | Click-to-play (no YouTube iframe until pressed) | unchanged |

Not measured: real-user Core Web Vitals. Run PageSpeed Insights on the live URLs (see 05-google-bing-setup.md).

## International SEO

- The site is English only. No hreflang is needed or emitted, which is correct for a single language.
- A multilingual launch is **not** implemented: see 06-international-and-content-roadmap.md for the reasoning and a pilot plan.

## GEO and AEO

- Brand facts are generated from one source (`SITE` in `src/config.ts` and the camera data) on the homepage, About ("at a glance" block), footer, Organization schema and llms.txt, so they cannot drift apart.
- Every camera, city, country and category page opens with one direct, factual answer sentence built from the database (owner, place, what it shows, last-check status and date).
- llms.txt lists category pages and every verified camera with place, category, owner and last-check status.
