# Technical SEO audit and fixes — 2026-12-24

Scope: the owner's 17-part brief (indexing, domains, sitemaps, keywords, camera pages, hubs, video SEO, structured data,
languages, internal links, Core Web Vitals, engagement, regression tests). Checked against the local build and the live
site https://globelivecams.com/ on 2026-12-24. Nothing here is a ranking promise.

## 1. Architecture (as found)

| Item | Finding |
|---|---|
| Framework | Astro 7, fully static output (`dist/`), Tailwind 4, TypeScript. No server rendering, no middleware, no database. |
| Data | `src/data/*.json` (764 cameras, 46 countries, 369 cities). Validated by `scripts/validate-data.mjs` before every build. |
| Hosting | Vercel, `vercel.json`: `trailingSlash: true`, www → apex 301, security headers, text/plain for robots/ads/llms. No X-Robots-Tag anywhere. |
| Indexing policy | Central: `src/lib/indexing.ts` (`cameraSearchEligible`) → `isPageIndexable` in `src/lib/data.ts`; country/city/category rules in `data.ts`. Unlisted cameras get no page (404). |
| Metadata | `src/layouts/BaseLayout.astro` (title, description, canonical, robots, hreflang, Open Graph, JSON-LD); `src/lib/seo.ts`. |
| Sitemaps | `/sitemap.xml` index → pages, places, categories, cameras, videos, ja, es, it, fr, de, pt-br (`src/lib/sitemap.ts`). Only indexable pages. |
| Languages | en (root), ja, es, it, fr, de, pt-BR under `/xx/`; registry `src/i18n/`. |

## 2. Root causes of the Search Console report

| Report item | Root cause | Status on 2026-12-24 |
|---|---|---|
| 34 "Excluded by noindex" | Earlier builds deliberately set noindex on pages whose camera was unverified or not working (rule of 2026-12-18: 30 noindex pages). On 2026-12-21 the policy changed (`src/lib/indexing.ts`): editorially reviewed cameras became indexable. | **Fixed live.** All 11 listed examples answer 200, `index, follow`, self-canonical, in the sitemap, no X-Robots-Tag. Only `/search/` (and the 404 page) remain noindex, intentionally. |
| www URLs in the report | Before 2026-12-14 the live site used www as canonical. | **Fixed live.** Every www URL answers 301 to the same path on https://globelivecams.com/ (query string kept). |
| Noindex validation started 2026-12-21 | Matches the policy change. | Let the validation finish; see the checklist below. |
| Video appearance: 6 impressions | Not a markup fault: VideoObject, `BroadcastEvent`, embed in initial HTML (`<noscript><iframe>`), video sitemap and indexable watch pages were all in place. Likely causes: pages are new to Google, and the streams are third-party YouTube embeds that also exist on YouTube itself. | Monitor the Video indexing report; nothing to fabricate. |

## 3. Changes made today

| File | Change |
|---|---|
| `src/pages/index.astro` | Homepage title "Live Webcams Worldwide – Free Public Cameras" → **"Live Webcams Worldwide & Free Live Cams"** (+ "\| GlobeLiveCams"); description → the owner's suggested text. Keeps the "Live Webcams Worldwide" opening that ranks today and adds the "Live Cams" wording of the best query (*livecams*, position 8.3). |
| `src/data/cameras.json` | Two verified cameras renamed to the landmark their own data confirms (IDs and URLs unchanged): "New Orleans Street View" → **"Bourbon Street, New Orleans"**; "Niagara Falls Live Webcam" → **"Horseshoe Falls, Niagara Falls"**. |
| `scripts/test-routes.mjs` (new) | Route-level tests: 19 indexable route types, 7 languages (lang, canonical, reciprocal hreflang, x-default), watch page (embed in initial HTML, VideoObject values equal source data, no invented duration/view count, video sitemap), offline camera (indexable, dated notice, live alternatives), excluded pages (noindex, not in sitemap), removed/unlisted cameras (no page). |
| `scripts/check-sitemaps.mjs` (new) | Sitemap validator for `dist/` or, with `--live`, production: XML well-formedness, host/https/trailing slash, duplicates, lastmod, video fields, status/redirects, noindex (meta and header), canonical match. |
| `package.json` | Both run inside `npm run build`; new scripts `test:routes`, `check:sitemaps`, `check:sitemaps:live`. |

Earlier the same week (already in the build): Camera details panel trimmed; Like/Share bar; YouTube's real "watching now" count
(browser key restricted to this site); flag font so flags show on Windows; image alt text; meta descriptions built from
"What you can see"; related cameras ranked by country and distance; mobile overflow fix; robots.txt allow-all.

## 4. Before and after

| Behaviour | Before | After |
|---|---|---|
| Homepage title | Live Webcams Worldwide – Free Public Cameras | Live Webcams Worldwide & Free Live Cams |
| Bourbon Street camera title | New Orleans Street View Live Webcam | Bourbon Street, New Orleans Live Webcam |
| Niagara camera title | Niagara Falls Live Webcam | Horseshoe Falls, Niagara Falls Live Webcam |
| Route/sitemap regressions | Partly covered by `test-dist.mjs` | Every build fails on noindex, canonical, hreflang, sitemap or video-markup regressions |

## 5. Test results (2026-12-24)

| Test | Where | Result |
|---|---|---|
| `npx tsc --noEmit -p .` | local | pass |
| `npm run build` (validate-data, test-indexing, astro build, test-dist, test-routes, check-sitemaps, test-seo-editorial) | local | pass: 1,264 pages, 105,458 internal links, 1,262 sitemap URLs, 2 noindex (search, 404) |
| Negative tests: planted noindex, wrong canonical, broken hreflang | local | all three caught by the new tests, which then pass again once the pages are restored |
| `npm run check:live` | production | pass: www 301, http 308, trailing slash 308, 404s, 1,262 URLs 200/self-canonical/indexable |
| `node scripts/check-sitemaps.mjs --live` | production | pass: 11 sitemaps, 1,262 unique URLs |
| Lab Core Web Vitals (390 px, 4× CPU, ~1.6 Mbit/s) | production | home LCP 1.9 s; camera 2.4 s; Tokyo 1.6 s; USA 1.3 s; Japan 1.0 s (warm; 3.7–4.0 s as the first page of a fresh browser); CLS 0 everywhere |
| Linting | — | the project has no linter configured |

Not testable from here: Rich Results Test and URL Inspection (need the owner's Google login), real-user Core Web Vitals.

## 6. Remaining issues and limitations

- `http://www.globelivecams.com/` takes two hops (Vercel's own HTTPS upgrade, then our www → apex 301). The project cannot
  remove Vercel's first hop; it is harmless.
- The latest local changes (homepage title, renames, real viewer count, flags, tests) are **not live** until the owner deploys.
- The "new orleans skycam" query refers to a camera we do not list (most likely a TV station's SkyCam); no page targets it.
- No Search Console query-to-page export was available, so ranking pages were not retargeted beyond the homepage title.
- FAQ markup stays (it matches visible questions) but will not produce FAQ rich results; Google limits those to authoritative government and health sites.

## 7. Post-deployment Search Console checklist

1. Deploy, then run `npm run check:live` and `node scripts/check-sitemaps.mjs --live`.
2. Sitemaps → resubmit `https://globelivecams.com/sitemap.xml`.
3. Pages → "Excluded by 'noindex' tag" → if the validation started 2026-12-21 failed or stalled, click **Validate fix** again.
4. URL Inspection → **Test live URL** on: `/`, `/camera/new-orleans-bourbon-street-earthcam/`, `/camera/niagara-falls-horseshoe-falls-earthcam/`, `/china-live-cams/hong-kong/`; then **Request indexing**.
5. Rich Results Test (search.google.com/test/rich-results) on a camera page: expect a valid **Video** item.
6. Video pages report: note the counts of "Video indexed" and the reasons for "No video indexed".
7. Bing Webmaster Tools: import from Search Console; after a deploy run `npm run indexnow`.

## 8. 30 / 60 / 90-day monitoring

- **Day 30:** noindex validation passed; indexed pages rising towards the 1,262 sitemap URLs; *livecams* position and CTR
  after the title change (compare 28 days before and after the deploy date); Video indexing reasons.
- **Day 60:** Performance report by page type (camera vs city vs country); queries at positions 8–20 → improve those
  pages' descriptions and internal links; Core Web Vitals report (real users) for any "Needs improvement" group.
- **Day 90:** keep or revert the homepage title on evidence; review languages that earn impressions; decide on more
  cameras in the countries and cities that earn clicks. Comparisons are observational, not proof of cause.
