# GlobeLiveCams — Top-10 brief v2: implementation report (2026-12-18)

Brief: `GlobeLiveCams-SEO-Top10-Claude-Prompt-v2.md` (latest master instruction). Scope here is code-level work on the static Astro site. Nothing was deployed, and no external submissions or outreach were made.

## 1. Baseline

- The live site (https://globelivecams.com/) serves the 2026-12-17 release. Live and local HTML for `/` were byte-identical (337,369 bytes), so live and local measurements are comparable.
- Static data: 753 cameras (all YouTube), 362 cities. Country counts: US 181, JP 217, IT 72, GB 46, FR 30, TH 12, ES 12, CH 11, AU 5.
- Search Console: no access in this session, so there is no fresh query, indexing or field (CrUX) baseline. Every number below is **lab data** from headless Chrome 159.
- Lab conditions:
  - "Mobile" means a 390×844 viewport, touch emulation and a 4× CPU slowdown.
  - The page-speed runs also add slow 4G (150 ms latency, 1.6 Mbps).
  - Interaction figures are the median of 3 runs.
  - Each interaction is measured as the longest Event Timing entry, which is the same measure INP is based on.

## 2. Screenshot findings: reproduction matrix

| Finding (third-party tool) | Status | Evidence | Action |
|---|---|---|---|
| INP 887 ms | **Reproduced** (lab) | Homepage on mobile: opening search 696 ms, map "Europe" 616 ms, typing in the hero search 600 ms. On /cameras/, typing 472 ms. | Fixed (section 3). |
| Mobile friendliness 0/3 | **Partly reproduced** | No horizontal overflow at 320, 375, 390, 414 or 768 px on 10 page types. Viewport meta is present. Real problem: breadcrumb, footer and map-list links were 19–20 px tall. 11 px labels on /cameras/ and /search/. | Tap areas enlarged to 24 px or more; labels raised to 12 px. |
| DOM 2,079 elements | Reproduced (2,128) | The map section alone had 941 elements, including about 44 SMIL-animated halo circles. | Now 1,811 with no links removed (section 3). |
| HTML 65 KB | Consistent | 337 KB raw (~65 KB gzip). | Now 311 KB raw. |
| 1 H1, 11 H2, 66 H3 | Reproduced, **invalid heuristic** | The H3s are card titles inside H2 sections: correct nesting. | Kept. Fixed one real skip on /cities/ (H1 → H3) with an H2. |
| 27 images missing alt | **Not reproduced** | 0 `<img>` without an alt attribute. 28 have `alt=""`: the decorative world-dots background and country-shape images inside links that already carry the country name. | None needed. Empty alt is correct for these. |
| Title 61 chars | Reproduced | `Live Cams Around the World: Free Live Webcams \| GlobeLiveCams` | Changed to the brief's recommended title (section 4). |
| Description 144 chars | Reproduced | — | Changed to the brief's recommended text (127 chars). |
| Text/code ratio 7.5% | Invalid heuristic | Not a Google ranking signal. | None. |
| Render-blocking CSS/JS | Inconclusive | One 11 KB CSS file is needed for first paint. Page scripts are modules (deferred). GTM was the largest script on the main thread. | GTM load deferred until after the page has loaded (section 3). |
| Dynamic parameters in internal links | Reproduced (2 links) | `/cameras/?sort=newest` (home, statistics). "Newest" is already the default, so these were duplicate URLs. | Linked to `/cameras/`. Filter variants already canonicalise to `/cameras/`. `/search/` is `noindex, follow`. |
| Missing social links | Not a defect | No real social profiles exist. | None. Real ones can be added to `SITE.social` when you supply them. The share bar already exists on camera pages. |
| Backlinks 1 / N/A | Inconclusive | Needs Search Console → Links. | Manual action. |

## 3. P0 responsiveness, mobile and DOM fixes

Root causes, from Event Timing breakdowns of input delay, processing time and presentation delay:

1. **Presentation delay of 640 ms when opening search.** Caused by `backdrop-filter: blur` on the sticky header, the dialog backdrop, the consent bar and the globe "live" pill. The pill sits over a canvas redrawn 20 times a second, so its blur was recomputed on every frame.
2. **Input delays of 200–400 ms.** The main thread was busy with:
   - 44 SMIL `<animate>` halos, which repaint the whole map SVG continuously;
   - the hero globe canvas at 20 fps;
   - map zoom animations that redraw the full SVG on every frame.
3. **Search typing.** Every keystroke re-normalised the whole search index.
4. **/cameras/ typing.** Every keystroke re-sorted 753 items, read `dataset` from the DOM, and replaced the grid. All 705 extra cards were also built at load.
5. **GTM.** It runs tags synchronously inside `dataLayer.push` and in its own click listeners. With GTM blocked, closing the dialog took 136 ms instead of 472 ms.

Changes:
- `Header.astro`, `BaseLayout.astro` (consent bar), `index.astro` (globe pill): blur replaced by near-opaque backgrounds. Same colours.
- `WorldMap.astro`:
  - static halo drawn as one `drop-shadow` on the badge group;
  - badges are 2 nodes instead of 4;
  - marker tooltips dropped on the compact homepage map only (names stay in `aria-label`);
  - zoom animation jumps to the end when a frame takes over 50 ms.
- `HeroGlobe.astro`: drawing pauses for 1.5 s after any pointerdown, keydown or touchstart. Touch devices draw at 10 fps.
- `search.ts`:
  - normalised text is cached per entry;
  - the index is prepared in 300-entry slices when the box gets focus.
- `cameras/index.astro`:
  - plain-data records;
  - sorting happens only when the sort key or the list changes;
  - cards are built only when first shown;
  - the grid is replaced only when the visible set changes;
  - typing waits for a 150 ms pause.
  - Checked: `?q=tokyo` → 45, `?country=JP` → 217 (data: 217), `?category=beaches&sort=name` → 109 (data: 109).
- `track.ts`: dataLayer pushes run in the next task, after the interaction is handled.
- `BaseLayout.astro`:
  - the GTM tag stays first in `<head>`, with consent defaults and `gtm.start` set immediately;
  - only the `gtm.js` request waits for `load` plus idle time (timeout 2 s);
  - `<meta charset>` is still at byte 961.
- Tap targets: breadcrumbs, footer columns, the language list and map-panel links now reach 24 px or more. Visual spacing is unchanged.
- `Header.astro`: the menu button's accessible label no longer switches to English on translated pages.

### Interaction results (mobile lab, median of 3, ms)

| Interaction | Before (live) | After (local build) |
|---|---|---|
| Open mobile menu | 304 | 64 |
| Open search dialog | 696 | 112 |
| Type in search dialog | 312 | 48 |
| Close search dialog | 368 | 112 |
| Map: Europe | 616 | 64 |
| Map: All | 360 | 64 |
| Type in hero search | 600 | 24 |
| /cameras/ type "beach" | 472 | 104 |
| /cameras/ Show more | 192 | 104 |

All measured interactions are now under the 200 ms "good" threshold in the lab. Field INP can only be confirmed with CrUX or Search Console data about 28 days after deployment.

### Page load (mobile lab, slow 4G and 4× CPU)

| Page | LCP before → after | Load event before → after | DOM before → after |
|---|---|---|---|
| / | 2.1 s → 0.9 s | 6.5 s → 1.6 s | 2,128 → 1,811 |
| /japan-live-cams/ | 2.2 s → 1.24 s | 3.8 s → 1.2 s | 1,419 |
| /camera/sydney-harbour-mcmahons-point/ | 3.6 s → 1.36 s | 5.3 s → 1.3 s | 482 |

The load event is earlier partly because GTM now loads after it. LCP is the like-for-like figure. CLS is 0 on all pages.

## 4. Homepage metadata (before → after)

| Field | Before | After |
|---|---|---|
| Title | Live Cams Around the World: Free Live Webcams \| GlobeLiveCams | Live Webcams Worldwide – Free Live Cams \| GlobeLiveCams |
| Description | Explore free live webcams around the world. Watch cities, beaches, wildlife, famous landmarks, streets and harbours, each credited to its owner. | Watch free public live cameras around the world. Explore cities, beaches, landmarks, mountains and wildlife by country or map. |
| H1 | Watch Live Cams Around the World | Live Webcams Around the World |
| Intro | Explore incredible places, … | GlobeLiveCams helps you explore public live webcams around the world. … Each listing identifies its source and available verification information. |

The claims were checked against the data:
- every stream is free to watch;
- categories include mountains (38) and wildlife (68).

## 5. Index, sitemap, robots, canonical: live checks

| Check | Result |
|---|---|
| `http://` → `https://` | 308 to apex |
| `https://www.` | 301 to apex |
| `http://www.` | 2 hops (308 → https www → 301 apex). Minor; this is a Vercel domain setting. |
| No trailing slash | 308 to the slash version |
| Unknown URL | Real 404 with `noindex` |
| `/cameras/?country=JP` | 200, canonical `/cameras/` |
| `/search/?q=` | `noindex, follow` |
| robots.txt | Allows search, keeps the AI-training opt-out, declares the sitemap |
| Sitemap index | Pages, places, categories, cameras, videos and 6 locale groups |
| Build checks | 1,204 pages, 97,544 internal links, 1,174 sitemap URLs, 30 noindex pages: "All checks passed" |

## 6. Video SEO

- Camera pages carry VideoObject. The player starts muted once the page has loaded:
  - in regions without consent rules, straight away;
  - in Europe, only after "Accept".
- `sitemap-videos.xml` is published.
- **Owner decision (conflict).** Brief v2 asks for "no autoplay on load". Your direct instruction on 2026-12-17 was to auto-start cameras everywhere. I kept your direct instruction. To switch to click-to-play, set `autoStartPlayer: false` in `src/config.ts`. That also drops the video sitemap, because Google needs the player on the page.

## 7. New non-YouTube cameras: research outcome

Requirement: documented **free third-party embedding with commercial use allowed**. No API key, proxy or stream extraction.

| Source | Finding | Status |
|---|---|---|
| Panomax | Embed code is a feature for the camera owner. Third-party distribution goes through approved partners, with Panomax handling keys and rate limits. | PERMISSION_PENDING |
| Roundshot | Livecam service conditions let each operator enable or block "Sharing Partners". | PERMISSION_PENDING (per operator) |
| feratel | Commercial panorama licensing. | PERMISSION_PENDING |
| myswitzerland.com | Uses operator cameras (Roundshot, feratel and others). | PERMISSION_PENDING (per operator) |
| explore.org | Forbids re-streaming. Its cams are YouTube streams anyway, which this brief excludes. | REJECTED |
| SkylineWebcams | Proprietary; embedding needs permission. | REJECTED unless licensed |
| EarthCam | FAQ: no rebroadcast without permission. | REJECTED unless licensed |
| Windy webcams | Needs an API key. | REJECTED (API key) |

Result: **0 cameras added.** No candidate had documented free commercial embedding permission, and unknown means not published. The next step is owner-approved permission requests to individual operators, such as tourism boards, ski resorts and hotels, for the priority gaps: Australia (5 cameras), Switzerland (11), Spain (12), Thailand (12) and France (30).

Draft request, for your approval before anything is sent:

> Subject: Permission to embed your public webcam on GlobeLiveCams
>
> Hello, GlobeLiveCams (https://globelivecams.com/) is a free directory of public live webcams. Each listing credits its owner and links to its source. We would like to embed your [camera name] webcam, using your official embed code and without rehosting, on a page about [place]. Could you confirm that third-party embedding is permitted on a website that may show advertising? We will remove it at once on request. Thank you.

## 8. Keyword-to-page map

Search Console was not available, so this map has no impressions, positions or volumes. None were invented.

| Intent cluster | Canonical page | Current title | Note |
|---|---|---|---|
| live camera / live cam / live webcams / worldwide | `/` | Live Webcams Worldwide – Free Live Cams | One page for all synonyms. No near-duplicate pages. |
| Browse directory | `/cameras/` | All Live Cameras by Country, City and Type | — |
| Map | `/world-map/` | Interactive World Map of Live Webcams | — |
| By country / by city | `/countries/`, `/cities/` | Live Webcams by Country / by City | — |
| Category | `/live-cams/beaches/` etc. | Beach Live Cams: Free Live Webcams Worldwide | 14 categories |
| Country | `/japan-live-cams/` (217), `/usa-live-cams/` (181), `/italy-live-cams/` (72) | Japan Live Cams: Watch Free Live Webcams | Thin coverage: AU, CH, ES, TH (section 7) |
| City | `/japan-live-cams/tokyo/` (45), `/italy-live-cams/venice/` (15), `/usa-live-cams/new-york/` (8) | Tokyo Live Cams: Free Webcams in Japan | Rome, Sydney and Bangkok have 3 each |
| Watch page | `/camera/tokyo-shibuya-scramble-crossing-ann/`, `…/fujikawaguchiko-station-mount-fuji/`, `…/venice-rialto-bridge-palazzo-bembo/`, `…/mount-etna-volcano-sicily/`, `…/new-york-times-square-north-4k-earthcam/` | e.g. Shibuya Scramble Crossing Live Cam, Tokyo | No verified camera yet for Lake Como, Zermatt/Matterhorn or Patong. These are not targeted until real cameras exist. |

Titles and H1s on these pages already match their intent, so they were left unchanged: without query data, retitling would only add churn. Once Search Console data is available, revisit pages ranking around positions 4–20 with meaningful impressions.

## 9. Accessibility checks (browser probe, 14 pages)

Checks:
- img without alt;
- links and buttons without an accessible name;
- unlabelled form fields;
- duplicate ids;
- heading-level skips;
- `lang`;
- single H1.

All 14 pages pass after the /cities/ fix. The live 404 page has `lang="en"` and one H1. Colour contrast was not machine-tested in this pass.

## 10. Not done, and why

- **Search Console baseline, indexing report and field CWV:** no access. After deployment:
  - check the Pages, Video indexing and Core Web Vitals reports;
  - inspect `/`, `/japan-live-cams/`, `/usa-live-cams/` and `/camera/tokyo-shibuya-scramble-crossing-ann/`;
  - request indexing for those few URLs only.
- **Additional locales (hi, ko, zh, ar, th, nl):** not started. The 6 existing locales still await native review, and adding more unreviewed translations would multiply that risk.
- **20 personalised outreach prospects:** not compiled. Only the provider-level research and the draft above were done. Nothing has been sent.
- **Real-device testing:** lab emulation only.

## 11. Files changed

`src/components/{Header,WorldMap,HeroGlobe,Breadcrumbs,Footer}.astro`, `src/layouts/BaseLayout.astro`, `src/pages/{index,statistics}.astro`, `src/pages/cities/index.astro`, `src/pages/cameras/index.astro`, `src/pages/search.astro`, `src/scripts/{search,track}.ts`.

Rollback: restore these files from the previous deployment on Vercel. That is an instant rollback in the Vercel dashboard.
