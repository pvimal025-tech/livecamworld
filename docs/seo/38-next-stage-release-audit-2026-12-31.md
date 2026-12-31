# 38 — Next-stage release audit, Batch 2, video, technical and coverage index (31 Dec 2026)

Branch: `feature/seo-indexing-video-2026-12-31`. Nothing is merged, pushed or deployed. Every figure below was measured on 31 Dec 2026, or calculated from the site's own data; where something could not be checked, this document says so.

## Step 1 — Preview release safety and audit

### Preview cannot replace production
- Production branch in Cloudflare Workers Builds: `main`. Deploy command `npx wrangler deploy`.
- Non-production branches use Cloudflare's default command, `npx wrangler preview`, which "creates or updates a Preview without promoting it to production". **Owner check needed:** in Workers & Pages → livecamworld → Settings → Build, confirm that the non-production branch deploy command is `npx wrangler preview` and not `wrangler deploy`. A custom `wrangler deploy` there would overwrite production.
- Vercel: the Git integration stays disconnected and is used only as a manual backup. Nothing in the branch changes `vercel.json`, `wrangler.jsonc`, DNS, routes or SSL.

### Preview addresses kept out of Google
- Cloudflare adds `X-Robots-Tag: noindex` to workers.dev Preview URLs itself.
- Belt and braces: `public/_headers` now sends `X-Robots-Tag: noindex` for `https://:version.:subdomain.workers.dev/*`. That pattern matches only `*.workers.dev` hosts, never `globelivecams.com`. It also covers the workers.dev copy of production.
- `scripts/test-dist.mjs` fails the build if X-Robots-Tag appears under any other `_headers` pattern, or in `vercel.json`, so the real domain cannot be noindexed by accident.

### Audit results on the branch build
| Check | Result |
|---|---|
| `npm run build` (validate-data, indexing, quality, GSC priority, camera-check, **new sun test**, astro, test-dist, routes, sitemaps, editorial) | pass, 1,316 pages, 1,307 sitemap URLs, 9 noindex pages (intentional) |
| TypeScript `npx tsc --noEmit -p .` | clean |
| Sitemaps | 11 sitemaps, 1,307 unique URLs, all 200, indexable and self-canonical, no duplicates |
| Canonical / robots / hreflang | checked by test-dist and test-routes (19 indexable route types, 7 languages) |
| Daylight accuracy (`scripts/test-sun.mjs`, new, in build) | London, New York and Rome solstice sunrise/sunset within 4 min of almanac values; Quito, Tokyo and Sydney equinox about 12 h; Sydney DST; Tromsø polar night and midnight sun |
| Playback and navigation (puppeteer, 23 checks) | all pass: compare, collections, recent, favourites, sun, camera facts, offline alternatives, held embeds, search, map, consent (Europe: 0 GTM requests before choice) |
| Video in rendered DOM (Googlebot UA, no clicks) | US time zone: YouTube iframe present on Times Square and Tokyo Tower; Europe/Paris: not present until consent (by design) |
| `ads.txt`, layouts, AdSense, verification meta, `wrangler.jsonc`, `vercel.json` | no diff against `origin/main` |
| URL changes | none; the build's internal-link and route checks found no broken links |

Lighthouse, lab, local static server, 2 runs each (scores move several points between runs):

| Page | Mobile perf | Mobile LCP | Mobile CLS | Desktop perf | Desktop CLS |
|---|---|---|---|---|---|
| Home | 68–70 | 2.4–2.5 s | 0 | 75–76 | 0.008 |
| Camera (Times Square Crossroads) | 77–79 | 2.2–2.3 s | 0 | 95–97 | 0 |
| Japan country page | 79–82 | 2.7 s | 0 | 97 | — |

Home page Total Blocking Time on mobile (1.4–1.9 s) remains the main performance item; it existed before this branch.

## Step 2 — Content quality decisions

### Single-camera city pages: evaluated one by one, none hidden
`scripts/evaluate-city-pages.mjs` scores each of the 272 indexable single-camera city pages, using Search Console impressions and clicks, the city guide, the camera's status, location verification, editorial review and own-words counts. Output: `docs/seo/single-camera-cities-2026-12-31.csv`. **No indexing setting was changed.**

| Recommendation | Pages |
|---|---|
| keep (has Search Console impressions, or a city guide) | 95 |
| keep, enrich later | 165 |
| review | 12 |

The 12 pages to review, each with its reason:
- **Only camera's position not confirmed:** Paris, Madrid, Melbourne, Gaylord, Madison (Indiana), Roswell, Scottsville.
  - Recommendation: **keep Paris, Madrid and Melbourne**. Searchers look for these cities, so add more cameras rather than hide the pages.
  - For the four small US towns, confirm the camera position. Owner decision.
- **Only camera offline at the last check:** Drniš, Brodarica, Hartford (Tennessee), Laramie, Oarai.
  - Recommendation: re-check after the camera-check workflow is fixed (Step 5). Noindex only if a camera is still offline after two weekly checks and there is no alternative. Owner decision.

### Repetitive generic FAQs removed, specific ones kept
- **City pages:** the 4-question FAQ (identical wording on every city) was removed, with its FAQPage markup.
- **Country pages:** kept "Which live webcams can I watch in {country}?" (it lists that country's own cameras). Removed the count, time-zone and suggestion questions.
- **Continent pages:** removed "Are the {continent} webcams free?".
- **Category pages:** removed "live right now?", "who runs these cameras?" and "can I suggest a camera?". Kept the questions answered with category data.
- **Kept untouched:** camera page FAQs (camera-specific status and operator), region pages, the Mount Fuji hub, daylight-now, home and `/faq/`.

## Step 3 — Batch 2 content

Method: the same as batch 1. Camera facts come only from each camera's existing listing; dates and figures come from official or reference pages read on 31 Dec 2026, with sources on the page. Daylight is calculated, not observed.

- **City guides (`docs/seo/editorial/cities-batch-02-2026-12-31.json`)**
  - **Niagara Falls:** Horseshoe Falls height and width (Wikipedia); nightly illumination; Winter Festival of Lights 14 Nov 2026 – 10 Jan 2027; winter fireworks, including two shows on 31 Dec (Niagara Falls Tourism); advice on mist.
  - **Whistler:** what each of the three Tourism Whistler cameras shows; Whistler Blackcomb's published 2026–27 lift dates (subject to conditions); Pacific Time offsets.
  - **New York (Times Square):** the two Times Square cameras; Ball drop history and timing (Wikipedia), converted to GMT and IST; calmer alternative New York cameras.
- **Carnival 2027 collection:** `/guides/carnival-2027-webcams/`, covering Venice, New Orleans and Rio.
  - **Venice:** official dates 23 Jan – 9 Feb 2027 and the Festa delle Marie 2027 schedule, from carnevale.venezia.it. The page states plainly that no listed camera looks into Piazza San Marco.
  - **New Orleans:** the season runs from 6 January to Mardi Gras Day, 9 Feb 2027. The page notes that major parades follow St. Charles Avenue and Canal Street, not Bourbon Street.
  - **Rio:** Riotur's official period, 2 Jan – 12 Feb 2027, and Sapucaí rehearsal dates. Main parade nights of 7–9 Feb come from Rio press. The page notes that the Copacabana camera does not show the Sambadrome.
  - **Local time and sunset:** compared for all three cities on 9 Feb.
  - Only verified, listed cameras are recommended. The New Orleans Balcony View camera is mentioned with its unconfirmed position, not recommended.
  - The guide template now shows a sourced "Sources" list with a nofollow link to each source.
- **Deliberately left out, with reasons:**
  - The Venice page lists one Festa delle Marie date as "February 30th, 2027", which does not exist, so it is omitted.
  - Volo dell'Angelo 2027 has no published date.
  - Mount Fuji already has a hub page.
  - European ski resorts and northern lights need more verified cameras before a page would add value. Current northern-lights coverage is one Tromsø camera and one Northumberland camera; the Dürnten camera is not an aurora camera. These are planned for batch 3.

## Step 4 — Video indexing (playback ≠ indexing)
- **Playback:** works. Verified by rendering the page without clicks (see the Step 1 table).
- **Indexing:**
  - Search Console showed 7 video impressions in the 31 Dec export.
  - Google indexes a video only when it is the main content of a watch page, the player is in the rendered HTML, and the thumbnail and VideoObject markup are valid.
  - Camera pages meet this for non-European renders: VideoObject only on verified cameras, a youtube-nocookie iframe, and a thumbnail from the YouTube image host.
  - Googlebot renders with a US-like setup, so the click-to-play consent rule for Europe does not hide the player from it.
- **Owner check needed:**
  - Search Console → Video pages: export the "Video isn't on a watch page" and "No thumbnail" rows, if any.
  - Run URL Inspection → View crawled page on one camera, to confirm the iframe is in Google's own render.
- No changes were made to YouTube embedding, privacy (nocookie, consent) or loading.

## Step 5 — Technical
- **Camera-check workflow:**
  - Scheduled runs on 26–30 Dec all failed at "Check streams, validate and build" (exit 1).
  - The run logs need a GitHub login, so the exact YouTube API error could not be read; **it is not guessed here**.
  - The one key the owner shared earlier is the site's public browser key. Called directly, it returns 403 "Permission denied on the service" for youtube.googleapis.com.
  - If the `YOUTUBE_API_KEY` repository secret holds that same key, that would explain the failures. To confirm, open the failed run's log, or create a server key restricted to YouTube Data API v3 (application restriction: none) and save it as the secret.
  - LIVE badges expire around 5 Jan 2027 without fresh checks.
- **36 noindex URLs (28 Dec drilldown), each checked live:**
  - 4 are intentional and stay: `/search/`, www `/search/`, `/favorites/`, `/multi-cam/`.
  - The other 32 are now 200, index, self-canonical and in the sitemap; the www variants 301. They were noindex from 21 to 26 Dec, before editorial review.
  - After deploy, click "Validate fix" in Search Console.
- **Crawled-not-indexed:**
  - All 36 URLs from the 28 Dec list are now indexable and in the sitemap.
  - The current 4 cannot be identified from the exports; a fresh drilldown export is needed.
- **404s:** the crawl-stats 404 URL list is not in the exports provided. Export Crawl stats → By response → Not found (404) for a per-URL review. Redirects and intentional exclusions were not touched.

## Step 6 — Verified Global Webcam Coverage Index and backlinks
See the section added to `/statistics/` (URL unchanged). It is calculated at build time from the camera data only. It covers:
- verification coverage;
- latitude bands;
- for every UTC hour of 20 March, 21 June and 21 December 2027, how many live verified cameras are in daylight at their listed coordinates.

It is a citable, regularly rebuilt asset with a methodology and a quoting note.

Backlink research (no outreach sent; every contact needs owner approval):
| Type | Example found | Why it fits | Suggested approach |
|---|---|---|---|
| Classroom time-zone lessons that use webcams | Oak National Academy KS2 "Longitude and time zones"; Digimap for Schools "Exploring time zones"; TeachersFirst | lessons tell pupils to find webcams in other time zones; the daylight-now page and the Coverage Index's daylight-by-hour table match that need | suggest the daylight pages as a resource via each site's feedback route |
| Curated webcam resource lists | Curlie "Webcams/Directories"; Undiscovered Scotland webcam links | human-edited directories that list webcam directories | submit through their published process |
| Camera operators | EarthCam, Tourism Whistler, I Love You Venice, Arctic Campers | we credit and link each operator; some keep "featured on" or press pages | ask politely whether they list sites that embed their streams |
| Destination and event pages | Niagara Falls Tourism, Carnevale di Venezia | only if they publish resource lists; none were found to do so | low priority |

No traffic, authority or backlink figures for these sites are given, because none were measured. Never buy links.

## Release checklist (owner)
1. In the Cloudflare dashboard, confirm the non-production deploy command is `npx wrangler preview`.
2. Push `feature/seo-indexing-video-2026-12-31` from GitHub Desktop, then open the preview URL from Cloudflare's build log. Check that its response has `X-Robots-Tag: noindex`.
3. Review the preview: home, a camera page, a city with a guide (New Orleans, Niagara Falls), `/guides/carnival-2027-webcams/`, `/statistics/`.
4. Approve the merge into `main`. Cloudflare then builds production.
5. After deploy: Search Console → validate the noindex fix; resubmit the sitemap; fix the `YOUTUBE_API_KEY` secret.
