# 37. Search Console analysis, competitor gap analysis and content batch 1 (2026-12-31)

Branch: `feature/seo-indexing-video-2026-12-31`, continuing docs 34–36. Not merged, pushed or deployed.

This report does not repeat:
- the technical, video and multilingual audits of docs 35 and 36, which found no unintended indexing blockers and
  showed video discovery without a click;
- the URL-level content audit of doc 34.

**Legend:**
- **Confirmed**: read from the exports or measured.
- **Hypothesis**: plausible but unproven.

Nothing here guarantees indexing, rankings, AdSense approval or a traffic level. 50,000 monthly visitors is a
direction, not a forecast.

## 1. Search Console exports (read 2026-12-31)

**Files** (from `Downloads`; the crawl-stats file is named without "(1)"):
- `globelivecams.com-Performance-on-Search-2026-12-31.xlsx`: last 3 months, web search;
- `globelivecams.com-Coverage-2026-12-31.xlsx`: all known pages;
- `globelivecams.com-Crawl-stats-2026-12-31.xlsx`.

### 1.1 The baseline figures, checked independently

| Figure | Brief | Export | Check |
|---|---|---|---|
| Clicks | 77 | 7 + 19 + 36 + 15 = **77** | ✔ |
| Impressions | 5,924 | 176 + 897 + 2,707 + 2,144 = **5,924** | ✔ |
| CTR | 1.3 % | 77 / 5,924 = **1.30 %** | ✔ |
| Average position | 47.7 | Weekly values 35.8 / 48.9 / 52.8. The export gives no single total; 47.7 matches the impression-weighted average. | ✔ (derived) |
| Indexed / not indexed | 627 / 797 | Last chart row (30 Dec): **627 / 797** | ✔ |
| Discovered – not indexed | 677 | **677**, "Google systems", validation Not Started | ✔ |
| Crawled – not indexed | 4 | **4**, validation Failed | ✔ |
| Excluded by noindex | 36 | **36**, validation Failed | ✔ |
| Page with redirect | 80 | **80**, validation Started | ✔ |
| Crawl requests | 2,915 | apex 2,387 + www 528 = **2,915** | ✔ |
| Average response time | ≈96 ms | Daily values 41–149 ms; the request-weighted mean is about 96 ms | ✔ |
| 200 responses | 95.3 % | **95.3 %**; 301 3.98 %; 404 0.69 %; 304 0.03 % | ✔ |
| Host problems | none | "No problems" for both hosts | ✔ |
| Mobile | 51 clicks, CTR 3.87 %, position 15.99 | **51, 3.87 %, 15.99** on 1,317 impressions | ✔ |
| Desktop | 19 clicks, 0.42 %, 57.34 | **19, 0.42 %, 57.34** on 4,522 impressions | ✔ |
| Tablet | — | 7 clicks, 85 impressions, position 23.42 | added |
| Video appearance | 7 impressions | **7 impressions, 0 clicks, position 36.1** | ✔ |

**Trend.** The last weekly row covers only 27–29 December (3 days). At about 715 impressions a day it is *above* the
previous full week (about 387 a day), so it is not a decline. Clicks per day are lower (5 against 5.1), because the
new impressions arrive at worse positions. Daily impressions in the coverage chart rose from 20 on 10 Dec to 767 on
30 Dec.

### 1.2 What the exports show

**Indexing is limited by discovery, not by errors.**
- 677 of the 797 non-indexed URLs are "Discovered – currently not indexed": Google knows them but has not crawled
  them yet.
- Crawl volume is small and uneven: 10 to 771 requests a day, mostly 30–130.
- Hosts are healthy and 95 % of responses are 200.
- **Hypothesis:** this is the normal crawl ramp of a new domain. Google's interest is spread over about 1,400 URLs,
  and many of them are template-heavy city pages (doc 34). Fewer, stronger URLs, plus accurate `lastmod`, should
  focus that crawling. This cannot be proven from the exports.

**The 36 noindex and 80 redirect URLs are expected.**
- The site deliberately serves 9 noindex pages in the build: search, favourites and similar. The rest are pages
  that were noindex earlier in December. The export has no URL list, so a drilldown export is needed to confirm.
- The 80 redirects are www, http and removed-camera URLs. The live check (doc 36) confirmed each still 301s
  correctly.
- **Do not** remove intentional exclusions to lower the count.

**404s (0.69 % of crawl requests).** The URLs aren't in the export. Crawl stats → "Not found (404)" lists them.
Unknown URLs correctly return the 404 page.

**Ranking, not indexing, limits clicks.**
- Desktop has 77 % of impressions at position 57, where hardly anyone clicks (CTR 0.42 %).
- Mobile reaches position 16 with CTR 3.9 %.

**Countries:**

| Country | Clicks | Impressions | Average position |
|---|---:|---:|---:|
| India | 12 | 376 | 12.4 |
| Germany | 7 | 187 | 43.2 |
| Indonesia | 7 | 40 | 11.9 |
| United States | 6 | 2,129 | 60 |
| United Kingdom | 4 | 774 | 54.5 |
| Brazil | 4 | 144 | 34.0 |

- The US and UK hold most impressions at deep positions.
- India and Indonesia already rank on page 1–2 for local camera queries.

**The www homepage.** `https://www.globelivecams.com/` still shows 374 impressions and 18 clicks, from before the
301 to the apex (doc 22). Google is consolidating it into the apex homepage (567 impressions). Nothing to change.

### 1.3 Opportunity list, ranked by evidence

The Pages and Queries exports are separate, so **a query is linked to a page only where that is the only plausible
page**. For anything ambiguous, use Performance → filter Query → Pages tab, and export those query-to-page views.

| Rank | Page | Evidence (page export) | Matching queries (query export) | Action taken in batch 1 |
|---|---|---|---|---|
| 1 | `/usa-live-cams/new-orleans/` and `/camera/new-orleans-bourbon-street-earthcam/` | 251 and 357 impressions, positions 60 and 63, 1 click each | ≈400 impressions over 10 "new orleans webcam" variants at about 61–65; "bourbon st new orleans webcam" 24 at 58.8 | City guide added. Carnival runs 6 Jan – 9 Feb 2027, so demand peaks now. |
| 2 | `/` | 567 + 374 (www) impressions; position 43.8 (apex) | "livecams" 78 at 8.95 (2 clicks); "free live cams" 30 at 24.2; "free webcams" 14 at 16.2; "global camera" 13 at 6.8 | Title, H1 and description changed (doc 35) |
| 3 | `/countries/asia/` | 167 impressions at 11.9, 0 clicks | "asian live webcams" 17 at 16.4; "asia live cam" 5 at 19 | Not changed. Already has 460 own words (doc 34). Next: review the title and description for CTR. |
| 4 | `/italy-live-cams/rome/` | 144 impressions at 43.7 | "camera rome" 12 at 19.8; "webcam rome" 12 at 42.8 | City guide added |
| 5 | `/france-live-cams/cannes/` | 94 impressions at **9.5** | "cannesenlive.com" 91 at 8.2: a navigational query for another site | City guide added. No attempt to capture that brand. |
| 6 | `/norway-live-cams/uvdal/` | 55 impressions at **7.6**, 1 click | "uvdal live cam" 6 at 7.3 | City guide added |
| 7 | `/france-live-cams/gourette/` | 46 impressions at 22.7 | "webcam gourette" 25 at 18.9 | City guide added |
| 8 | `/finland-live-cams/levi/` | 64 impressions at 57.8 | "levi webcams" 16 at 67.9 | City guide added (polar night, 9 views) |
| 9 | `/usa-live-cams/galveston/` | 95 impressions at 78.7 | — | City guide added |
| 10 | `/israel-live-cams/jerusalem/` | 74 impressions at 65.3 | — | City guide added |
| 11 | `/canada-live-cams/toronto/` | 50 impressions at 62.5 | "toronto webcams" 13 at 75.2 | City guide added |
| 12 | Ahmedabad, Mumbai, Kintamani | India and Indonesia already rank on page 1–2 | "live camera ahmedabad" 5 at 7.2 (1 click) | City guides added (Mumbai and Kintamani are honest about offline streams) |
| 13 | Floresta | — | "webcam floresta" 8 at 7.0; "floresta webcam" 5 at 5.0 | City guide added. **Hypothesis:** some of these searches are for Floresta in Brazil, not the Sicilian town. Check the country filter before doing more. |
| 14 | Mount Fuji hub `/japan-live-cams/mount-fuji/` | — | "mount fuji live cam" 6 at 8.7 | Not changed (an existing editorial hub) |
| 15 | `/de/`, `/pt-br/` | 53 impressions at 46.5 (3 clicks); 42 at 19.6 (1 click) | — | Not changed (doc 35 §7). Translated pages already have localized main content. |
| 16 | `/camera/niagara-falls-horseshoe-falls-earthcam/`, `/camera/whistler-golf-club-9th-hole/`, `/camera/new-york-times-square-north-4k-earthcam/` | 91 at 70, 87 at 88, 68 at 27.6 | — | Next batch |

## 2. Competitor gap analysis (homepages read 2026-12-31)

Sources:
- [EarthCam](https://www.earthcam.com/)
- [SkylineWebcams](https://www.skylinewebcams.com/)
- [Webcam Galore](https://www.webcamgalore.com/)
- [Explore.org](https://explore.org/)
- [Camscape](https://www.camscape.com/)
- [WorldCam](https://worldcam.eu/)
- [Webcamera24](https://webcamera24.com/)
- [WebcamCollections](https://www.webcamcollections.com/)
- [Webcamtaxi](https://www.webcamtaxi.com/en/): returned 403 to the reader, not assessed.
- CamSphere: camsphere.org is an expired, parked domain and camsphere.net does not resolve, so no such site exists
  to compare.

No traffic, ranking or backlink figures are claimed for any of them.

| What the pages show | Seen on | GlobeLiveCams |
|---|---|---|
| Country, city or region navigation with a map | 7 of 8 | Has it (countries, cities, continents, states, world map) |
| "New" and "popular/trending" lists | 6 of 8 | Has "Recently added"; no popularity list. There is no visitor-count backend, so a popularity list would need an honest proxy or should be left out. |
| Seasonal collections: New Year 2027, Christmas, ski/snow, northern lights, "golden hour" | EarthCam, SkylineWebcams, WorldCam, Camscape, WebcamCollections | **Gap.** Ski-resort and mountain type pages exist, but there are no seasonal or event collections. |
| Owned or partner cameras | EarthCam, SkylineWebcams, Explore.org (philanthropic network) | Not applicable: GlobeLiveCams curates public third-party streams |
| Statement of where streams come from | Camscape ("Every webcam belongs to its owner…"), Webcamera24, Explore.org | **Strength:** a source credit and link on every camera |
| Per-camera status and last check | Not seen on any homepage | **Strength:** last-checked date and status on every camera |
| Local time and sun information | Camscape (local time, "Golden hour"), WorldCam (sunlight map) | Has local time, "Where it is daytime now", the sunrise/sunset list, and now a calculated daylight table on every city page |
| Editorial, news, films | EarthCam (news, time-lapses), Explore.org (films), WorldCam (dated news) | Guides (4), plus researched city and camera text |

**Useful gaps, worth doing (no copying):**
1. Seasonal collections built from verified, live cameras:
   - Carnival 2027 in New Orleans (now);
   - European ski resorts (January–March);
   - Lapland polar night and northern lights (January);
   - Mount Fuji in winter.

   One page each, only when there are enough checked cameras. Each needs a dated note and has to be updated or
   retired after the season.
2. A short, plain "how we check streams" methodology linked from each status line, if the About page doesn't already
   cover it. A transparent coverage index can be built from `/statistics/`, which already gives counts by continent,
   country and type.
3. Popularity: leave it out rather than invent one.

## 3. Changes in this batch (tested)

| File | Change |
|---|---|
| `src/lib/sun.ts` (new) | Build-time sunrise, sunset and day length in the place's own time zone. Same solar formula as the browser code. Handles polar night and midnight sun. Checked against published tables: Rome 21 June 05:35/20:49, Sydney 21 December sunset 20:06, New Orleans 21 June 06:00/20:05. |
| `src/pages/[country]/[city].astro` | Every city page gains "Daylight in *city* through the year": calculated, labelled as such, 4 reference days in 2027. City pages with a researched guide gain "Watching *city*: what the cameras show", with the research date and linked sources. |
| `src/lib/data.ts` | `City.guide` type (researched date, paragraphs, sources) |
| `src/data/cities.json` | Guides for 13 cities, applied with the script below |
| `scripts/apply-city-guides.mjs` (new) | Applies a reviewed guide batch to `cities.json` |
| `scripts/validate-data.mjs` | A guide must have a date, paragraphs of 60+ characters, named https sources, no repeat of the description, and no paragraph shared with another city |
| `docs/seo/editorial/cities-batch-01-2026-12-31.json` (new) | The batch, with its research method |
| `docs/seo/content-audit-2026-12-31-after.csv` (new) | Re-measured content audit |

**Research rules applied:**
- Camera facts come only from each camera's existing research (`whatYouCanSee`, `viewingTips`, `sources`).
- New facts come from official or reference sources:
  - Mardi Gras dates: New Orleans & Company (neworleans.com);
  - the hurricane season: NOAA NHC;
  - Etna bulletins: INGV;
  - polar night: levi.fi;
  - Kalupur temple history: Wikipedia, checked against the article ("first Temple of the Swaminarayan Sampraday",
    inaugurated 24 February 1822).
- **Self-review removed:** an invented channel URL, an invented "iron balconies", an invented "from above", and an
  unsourced traffic claim. The Kalupur wording was corrected to the article's.
- Sentences that repeated a camera page's tips word for word (Cannes, Toronto, Jerusalem) were rewritten, so the
  city page adds to the camera page instead of duplicating it.
- Gourette's opening dates are only forecasts from ski portals, so they were not stated.
- The research is AI-assisted, not human editorial review; the batch file says so.

**Own words measured with the doc 34 method:**

| City page | Own words before → after | Words before → after |
|---|---|---|
| New Orleans | 67 → 214 | 501 → 753 |
| Levi | 44 → 192 | 538 → 804 |
| Ahmedabad | 39 → 134 | 409 → 598 |
| Rome | 37 → 135 | 473 → 709 |
| Gourette | 36 → 126 | 435 → 620 |
| Floresta | 30 → 118 | 447 → 640 |
| Uvdal | 27 → 103 | 414 → 595 |
| Mumbai | 39 → 102 | 408 → 588 |
| Kintamani | 30 → 95 | 354 → 524 |
| Galveston | 29 → 91 | 434 → 614 |
| Cannes | 38 → 110 | 403 → 613 |
| Toronto | 35 → 102 | 415 → 589 |
| Jerusalem | 42 → 90 | 347 → 527 |

Across all 415 city pages, "mostly template" fell from 377 to 360. The calculated daylight table differs for every
city, but it is a table, not prose. It was added for its use in planning when to watch, not for its word count.

## 4. Tests

- `npm run validate` (data) passed, including the new guide rules.
- The full `npm run build` passed after the final rewording: 1,316 pages, 1,307 sitemap URLs, 9 noindex, 0 ad-eligible; test-dist, test-routes, check-sitemaps and test-seo-editorial all passed.
- Lighthouse lab before and after: see doc 36 §2. City pages were not re-measured in this batch. The added section
  is static HTML (about 1–2 KB) with no script.

## 5. Video, AdSense and the camera-check workflow

- **Video.** Doc 36 §6 holds. The rendered DOM contains the YouTube iframe with no interaction outside the consent
  region, and VideoObject and the video sitemap match exactly. Search Console shows 7 video impressions.
  **Required manual action:** URL Inspection on 2–3 camera pages (View crawled page → HTML), and the Video indexing
  report's reasons.
- **Player rules.**
  - One automatic player per page, muted.
  - Never over 50 % hidden: it starts only while more than half is visible.
  - Never autoplayed while offline.
  - Never covered by other elements.
  - Held or non-embeddable streams show a YouTube link instead.
- **AdSense: not ready** (doc 36 §9). No change; ads stay off; no review requested.
- **Camera-check workflow** (`test-camera-check`, passes):
  - 429, 5xx, bot checks and API failures are classified as "could not be checked" and never mark a camera offline;
  - the run stops on a mass flip, a forbidden change or bad JSON;
  - the key is read only from the `YOUTUBE_API_KEY` secret and never written out.

## 6. Outstanding and next batch

1. **The YouTube key secret.** Unconfirmed. LIVE badges expire around 5 January without it.
2. **Exports needed:**
   - Performance filtered by query → Pages tab for "new orleans webcam", "free live cams", "asian live webcams",
     "webcam floresta" (with countries) and "camera rome";
   - the Coverage drilldowns for "Excluded by noindex" (36) and "Crawled – not indexed" (4);
   - Crawl stats → 404 URLs;
   - URL Inspection on the homepage and one camera page.
3. **Batch 2:** camera pages with impressions (Bourbon Street 357, Niagara Horseshoe Falls 91, Whistler 87, Times
   Square North 68, Porthcawl 44, Munich Marienplatz 43, Etna 41). Then the Asia continent title and description, and
   a Carnival 2027 collection if enough live New Orleans and Mardi Gras cameras exist.
4. **Owner decisions from doc 34:** noindex the single-camera city pages without Google history, and remove the
   repeated FAQ blocks.

## 7. 30-day plan with weekly objectives (directional, not guaranteed)

| Week | Work | Measurable objective (Search Console, 7-day vs previous 7-day) |
|---|---|---|
| 1 (1–7 Jan) | Approve and deploy this branch. Fix the YouTube key. URL-inspect the homepage, the New Orleans city page and Bourbon Street, and request indexing. Export the drilldowns in §6. | Indexed pages ≥ 627 (no loss). Homepage position for *livecams* ≤ 10. New Orleans pages crawled after the deploy (URL Inspection "last crawl"). |
| 2 (8–14 Jan) | Batch 2: camera pages. Asia continent CTR review. Carnival collection if justified. | Impressions above the week-1 level. CTR of the 13 guided city pages compared with their pre-deploy CTR. "Discovered – not indexed" below 677. |
| 3 (15–21 Jan) | Act on the doc 34 decisions (city noindex, FAQ). Seasonal: polar night (Levi), European ski resorts. First 3–5 publisher outreach drafts for approval (doc 36 §10). | Position of "new orleans webcam" variants better than 60. Mobile CTR ≥ 3.5 %. |
| 4 (22–31 Jan) | Batch 3, by the query-to-page exports. Homepage map deferral (performance). Remeasure Lighthouse. Review Core Web Vitals field data. | Clicks above the December weekly average (19/week). Engaged sessions in GA4 (owner) compared with December. Referral visits from any earned links. |

## 8. Deployment and rollback

- **Deploy (after approval):**
  1. Push `feature/seo-indexing-video-2026-12-31` from GitHub Desktop. Cloudflare builds a preview for the branch.
  2. Check it.
  3. Merge into `main` and push. Cloudflare Workers Builds deploys.
  4. Run `npm run check:live`.
- **Rollback:**
  - Cloudflare → Workers & Pages → `livecamworld` → Deployments → the previous deployment → Rollback; or
  - `git revert -m 1 <merge>` on `main` and push.
- No DNS, Vercel, secret or AdSense setting is touched.
