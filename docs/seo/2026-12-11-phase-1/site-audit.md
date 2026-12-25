# Phase 1 SEO audit: GlobeLiveCams

> **Superseded on 14 December 2026:** the main address is now `https://globelivecams.com` (no www). Ignore any advice below to redirect to www; it would cause a redirect loop. See [05-google-bing-setup.md](../05-google-bing-setup.md).

**Status:** completed (audit only, no code changed)
**Date:** 11 December 2026
**Scope:** source in `src/`, `scripts/`, `public/` and config files; all 111 pages of a fresh local build (`dist/`); live HTTP checks on `globelivecams.com` and `www.globelivecams.com`.
**Builds on:** [01-audit-report.md](../01-audit-report.md) and [07-optimization-package.md](../07-optimization-package.md) (9 Dec 2026). This audit re-checks those findings and does not repeat what still holds.

## 1. What the site is

| Item | Finding | Evidence |
|---|---|---|
| Framework | Astro 7, fully static (`output: 'static'`), Tailwind 4, TypeScript | `astro.config.mjs`, `package.json` |
| Routing | File routes: `/` · `/{country}-live-cams/` · `/{country}-live-cams/{city}/` · `/live-cams/{category}/` · `/camera/{id}/` · hubs `/cameras/`, `/countries/`, `/cities/`, `/live-cams/`, `/world-map/` | `src/pages/` |
| Data source | JSON files, no database: `src/data/cameras.json` (38), `countries.json` (26), `cities.json` (31), `categories.json` (7) | `npm run validate:data` |
| Publishing rules | Page is built when it has ≥1 listed camera; indexed when it has ≥1 verified camera (category pages need ≥3) | `src/lib/data.ts`, build output |
| Hosting | **Vercel** (`Server: Vercel`, region `bom1`). `README.md` and `public/web.config` still describe SmarterASP.NET/IIS | live response headers |
| Live deploy | Last deploy 10 Dec 2026 04:12 GMT. The Google Tag Manager tag added on 10 Dec is in the local build but **not live** | `Last-Modified` header; tag absent from live HTML |
| Rendering | All text, links and schema are in the static HTML. JS only adds search, filters, map zoom, local-time clocks and click-to-play | `dist/` HTML; 66 KB of JS+CSS in total |
| Language | `lang="en"` on every page; no hreflang (correct for one language) | all 111 pages |

## 2. Cameras: total vs working

| Count | Number |
|---|---|
| Cameras in the database | 38 (all listed) |
| Verified (owner, location and embedding confirmed) | 27 |
| Unverified (noindex) | 11 |
| Live at last check | 36 (27 verified + 9 unverified) |
| Offline at last check | 2 (both unverified: Warsaw skyline, Sydney Harbour VisionTV) |
| Last check date | **9 Dec 2026 for all 38**, done by hand with `npm run verify:youtube` |
| Indexable URLs in sitemap | 81 (27 cameras, 18 countries, 20 cities, 3 categories, 13 other) |

"Working" here means *live when last checked two days ago*. Nothing re-checks streams automatically, so the status gets less reliable with each day. Phase 2 re-checks every stream.

## 3. Template measurements (all 111 built pages)

"Unique words" = words in `<main>` not shared, as 8-word runs, with any other page of the same type. It measures how much text is specific to each page.

| Template | Built / indexable | Title length (min/median/max), >60 chars | Description length | H1 | Words in main (median) | Unique words, indexable (median / min) |
|---|---|---|---|---|---|---|
| Home | 1 / 1 | 67, 1 over | 153 | 1 | 1,682 | n/a |
| Country | 23 / 18 | 56 / 58 / 65, 7 over | 79–143 | 1 | 346 | 239 / 205 |
| City | 28 / 20 | 59 / 67 / 77, **24 over** | 111–155 | 1 | 336 | 226 / 177 |
| Category | 7 / 3 | 66 / 69 / 80, **7 over** | 103–154 | 1 | 357 | 261 / 192 |
| Camera | 38 / 27 | 38 / 55 / 77, 9 over | 121–159 | 1 | 529 | 259 / **146** |

Checks that passed on every page: one H1; no duplicate titles or H1s; self-referencing absolute `https://www.` canonical; robots meta present; Open Graph and Twitter tags; viewport meta; all JSON-LD parses; every `<img>` has `alt`, `width` and `height` (empty `alt` only on decorative country outlines); `npm run test:dist` reports 0 broken links across 6,611 internal links.

## 4. Live host, redirect and crawl checks (11 Dec 2026)

| Request | Result | Verdict |
|---|---|---|
| `http://www.globelivecams.com/` | 308 → `https://www…/` → 200 | OK |
| `http://globelivecams.com/` | 308 → `https://globelivecams.com/` → **200** | **Fail: bare host serves the site** |
| `https://globelivecams.com/japan-live-cams/tokyo` | 308 → `/japan-live-cams/tokyo/` on the **bare host** → 200 | **Fail** |
| `https://globelivecams.com/sitemap.xml` | 200 | Fail (same cause) |
| `https://www…/japan-live-cams/tokyo` | 308 → trailing slash → 200 | OK |
| `https://www…/no-such-page/` | 404 with custom page | OK |
| `https://www…/index.html` | 200 (canonical points to `/`) | Low |
| `https://www…/cameras/?category=beaches` | 200, canonical `/cameras/` | OK |
| robots.txt | Allow all, `Disallow: /search/`, sitemap declared | OK |
| sitemap.xml | 81 URLs, identical to local build, real `lastmod` (78 of 81) | OK |
| Compression / HTTPS | Brotli on www; HSTS 2 years; nosniff, frame, referrer, permissions headers | OK |
| Asset caching | `/_astro/*` cached 1 year immutable; HTML `max-age=0, must-revalidate` | OK |

The 9 Dec report recorded `globelivecams.com` → 308 → `www`. That redirect is **no longer in place**: the bare host now returns the same content (same ETag) with status 200. Canonicals still point to `www`, which limits the damage, but Google and Bing can crawl two copies of every URL.

## 5. Prioritised problem list

Effort is a rough guide: **S** under an hour, **M** under a day, **L** several days or ongoing.

### Critical

| # | Problem | Evidence | Fix (owner) | Effort |
|---|---|---|---|---|
| C1 | **Bare domain serves a full duplicate of the site** instead of redirecting to www | §4: `https://globelivecams.com/` returns 200, same ETag as www | Vercel → Project → Settings → Domains → `globelivecams.com` → **Redirect to `www.globelivecams.com`** (301 or 308). Then re-run the §4 checks. No code change. (site owner) | S |
| C2 | **Too little content for the traffic goal.** 27 indexable cameras and 81 indexable URLs cannot reach 100k monthly visits; 4 of 7 category pages and 5 countries are noindex for lack of verified cameras | §2, §3 | Phase 2: re-check streams, verify the 11 unverified cameras where the facts can be confirmed, and set up a steady pipeline of new verified cameras | L |

### High

| # | Problem | Evidence | Fix | Effort |
|---|---|---|---|---|
| H1 | **No automatic stream re-check.** All 38 `lastChecked` dates are 9 Dec. "Live at last check" badges and `BroadcastEvent isLiveBroadcast: true` schema go stale when a stream ends | `cameras.json`; `scripts/verify-youtube.mjs` runs only by hand | Scheduled check (for example GitHub Actions or Vercel Cron running `verify:youtube --write`, then rebuild); drop `isLiveBroadcast` when a check finds a stream offline | M |
| H2 | **Thin camera-specific text.** Camera pages have 146–309 unique words out of 500–640; the rest is the city and country intro shared with sibling pages. The 6 thinnest are the 3 New York EarthCam pages, 2 Tokyo pages and 2 St Petersburg pages | §3, script output | The "Viewing guide" section designed in [07 §2.3](../07-optimization-package.md), filled only with checked facts per camera | M per batch |
| H3 | **Unsupported popularity claims.** The homepage headings say "Explore popular countries" and "Popular cities to watch… the cities people most often look for", but they are sorted by listing order, not traffic. This breaks the brief's no-fabricated-stats rule | `src/pages/index.astro:25-26, 142, 152` | Rename to factual headings ("Countries with live cams", "Cities with live cams") until real view data exists | S |
| H4 | **No search performance data available to this audit.** No Search Console, Bing Webmaster or analytics access; GA4 not set; GTM tag not yet deployed | `src/config.ts`; live HTML | Deploy the GTM build; set up GA4 inside GTM; verify Search Console and Bing (guide: [05](../05-google-bing-setup.md)). Indexing and traffic claims must wait for this data | S (owner) |

### Medium

| # | Problem | Evidence | Fix | Effort |
|---|---|---|---|---|
| M1 | **Fixes from 9 Dec still not applied:** VideoObject `keywords` repeats the place name 8 times on all 27 indexable camera pages; `/faq/` description mentions "verification labels" the site no longer shows; the shorter titles proposed in 07 §1.1 | `dist/camera/*/index.html`; `dist/faq/index.html` | Apply items 1–3 of the 07 pending list | S |
| M2 | **Titles over 60 characters** on 24/28 city, 7/7 category, 9/38 camera pages and the homepage (67). Google usually shortens them, which cuts off the brand | §3 | Shorter patterns in Phase 3. The titles in the brief are also over 60 for most places (e.g. "Live Webcams in United Kingdom – Watch Live Cameras \| GlobeLiveCams" = 67), so choose between the brief's wording and the length limit | S |
| M3 | **Links to noindex pages from strong pages.** The homepage links to 20 noindex URLs (including the offline Sydney VisionTV camera and 4 thin categories); the sitewide footer links `/france-live-cams/` and `/spain-live-cams/`, both noindex, from all 111 pages | link scan of `dist/` | Link only indexable pages from the homepage, menus and footer (rule 5 in 07 §1.3); keep noindex pages reachable from `/cameras/` and `/sitemap/` | S |
| M4 | **Core Web Vitals not measured.** No real-user data; the PageSpeed Insights API refused the request (daily quota). Possible risks seen in code: the homepage is 260 KB of HTML (1,682 words, 108 links); the camera-page LCP image is `maxresdefault.jpg` from `i.ytimg.com` with a JavaScript fallback to `hqdefault` when the large image is missing | `dist/index.html`; camera page `<img>` | Run https://pagespeed.web.dev on mobile for `/`, `/japan-live-cams/tokyo/`, `/live-cams/city-views/` and one camera page; decide on fixes from the measured LCP element | S to test |
| M5 | **City descriptions read as templates.** Country descriptions use one formula ("Watch {country} live cams for free, including {cities}. {n} live webcams with local time and background."); the comma lists ("including Sydney, Melbourne.") read awkwardly | `dist/*-live-cams/index.html` | Rewrite in Phase 3 from data plus a short hand-written hook per country | S |

### Low

| # | Problem | Fix |
|---|---|---|
| L1 | `/index.html` answers 200 alongside `/` (canonical prevents a duplicate) | Optional Vercel redirect `/index.html` → `/` |
| L2 | `/search/` is blocked in robots.txt *and* noindex, so crawlers never see the noindex | Harmless; keep, or remove the Disallow so the noindex is read |
| L3 | Footer headings ("Explore", "GlobeLiveCams", "Legal") are `<h2>`, adding three non-content H2s to every page outline | Make them styled `<p>` or `<h3>` |
| L4 | README and `public/web.config` describe IIS hosting; the site runs on Vercel | Update README; keep web.config only if IIS is a real fallback |
| L5 | 3 sitemap URLs have no `lastmod` (by design: no reliable date) | None needed |
| L6 | Two wildlife cameras have no city (`citySlug: null`) | By design; they link to their country |

### Checked and fine (no action)

URL structure (`/{country}-live-cams/{city}/`, `/live-cams/{category}/`, `/camera/{id}/`) is already clean and keyword-descriptive. Moving to `/country/japan/`-style URLs would only add 301s and risk, with no clear benefit, so the recommendation is **keep current URLs**. Also fine: single H1s; canonicals; noindex rules for unverified content; robots.txt; sitemap contents; structured data types (Organization, WebSite+SearchAction, BreadcrumbList, CollectionPage+ItemList, VideoObject+BroadcastEvent only on verified cameras); click-to-play YouTube (`youtube-nocookie.com`); static rendering; HTTPS and security headers; IndexNow script; no hreflang.

## 6. Not yet built (Phase 4–5 features, not defects)

Event/seasonal pages, embeddable camera widget, owner camera-submission form, view-based "popular" lists, keyword → URL map file (the start is [keyword-research.csv](../keyword-research.csv)), competitor study of SkylineWebcams and webcamtaxi (only EarthCam is covered, in [03](../03-competitor-gap-earthcam.md)).

## 7. Limitations

- No Search Console, Bing or analytics data: nothing here says whether any page is indexed or ranking.
- Core Web Vitals and mobile rendering were not measured (PSI quota error; no browser available). Mobile layout was checked only as far as the viewport meta and responsive Tailwind classes go.
- Stream status is taken from the data file (9 Dec). Streams were not re-checked in this phase.
- "Unique words" is a text-overlap measure, not a judgement of quality or usefulness.

## 8. Recommended order for Phase 2 onward

1. **C1** domain redirect (owner, minutes) and deploy the current build (GTM).
2. **Phase 2:** re-check all 38 streams, update status and dates, work through the 11 unverified cameras, and plan the camera pipeline (C2, H1).
3. **Phase 3 quick fixes:** H3, M1, M2, M3, M5.
4. **Phase 4:** viewing guides (H2), measured against the real data added in Phase 2.
