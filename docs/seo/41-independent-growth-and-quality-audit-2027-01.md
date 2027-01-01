# 41 — Independent growth and quality audit (January 2027)

Date: 2027-01-01. Branch: `feature/video-international-growth` (not pushed, not deployed).
Nothing in this document guarantees rankings, indexing, AdSense approval, impressions, clicks or revenue. The $2,000–$3,000/month figure is an objective, not a forecast.

## 1. State of the project (verified, not assumed)

| Place | Commit | Contents |
|---|---|---|
| Production (globelivecams.com) and GitHub `main` | `336ee86` | last release |
| Local `main` | `3184f52` | + doc 39, not pushed |
| `feature/video-international-growth` | `c6c08df` + this batch | doc 40 work + doc 41, not pushed |
| Uploaded `globelivecams.zip` | = `c6c08df` | identical source; extra files are only caches and private xlsx exports (now ignored by `.gitignore`) |

Consequence: **none of the doc 39/40/41 fixes are live**, and the Sydney camera-check fix has never run in GitHub Actions. The Check cameras runs of 28, 29, 30 and 31 December all failed on `main`'s old code.

### Check dates
770 cameras were last checked on 2026-12-30 and 18 on 2026-12-29, because no scheduled run has passed since. That is why every date is 29 or 30 December. Under the seven-day rule, these cameras stop being shown as live on about 5–7 January 2027 unless a Check cameras run succeeds.

## 2. Baseline recalculated (`npm run metrics`)

| Metric | Brief | Measured | Note |
|---|---|---|---|
| Records | 790 | 790 | |
| Published | 788 | 788 | |
| Indexable camera pages | 785 | 785 | |
| Verified (published) | 766 | 766 (validator counts 767 over all records) | |
| Countries | 45 | 45 with published cameras (validator lists 47 in `countries.json`) | |
| Live / offline at last check | 763 / 25 | 763 / 25 | all checks within 7 days today |
| Single-camera cities | 273 | 277 raw grouping; build groups 389 cities | difference comes from city-slug grouping; to be reconciled against `cities.json` in the P3 batch |
| Cities whose only camera is offline | 11 | 11 | |
| AI-researched | 261 | 261 | |
| Facts sourced | 112 | 112 | |
| Content-ready | 111 | 111 | |
| No source beyond the owner | 563 | 563 | |
| Not editorially researched | 527 | 527 | |
| Human-approved / ad-eligible | 0 / 0 | 0 / 0 | |

Search Console figures (581 indexed, 823 not indexed, 2,047 discovered, 6,630 impressions, 86 clicks, CTR ~1.30%) come from the owner's screenshot and were not re-measured; the latest export available here is 31 December (data 8–29 December, web search only).

## 3. P0 fixes completed in this batch (do not repeat)

### 3.1 One freshness model for every live claim
- **Issue:** `isVideoIndexable` used the stored status (`availabilityStatus === 'live'`), while badges used `shownStatus` (seven-day rule). A build made 8+ days after the last check would still emit VideoObject/BroadcastEvent, video-sitemap entries, "live" alternatives and auto-start for cameras no longer shown as live. The browser script removed badges, but that is not proof: crawlers read the static HTML and XML.
- **Root cause:** two separate definitions of "live" (`isAvailable` in `data.ts` versus `shownStatus`).
- **Fix:** new `isFreshLive(c)` = `shownStatus(c) === 'live'` in `src/lib/data.ts`. It is now used by `isVideoIndexable` (which feeds VideoObject, BroadcastEvent and the video sitemap), by the live alternatives on `src/pages/camera/[id].astro`, and by player auto-start in `src/components/YouTubePlayer.astro`. Badges, homepage collections, search filters (`cams.ts`) and descriptions already used the same seven-day rule.
- **Test:** `scripts/test-stale-build.mjs` (`npm run test:stale`) builds the real site with `GLC_BUILD_NOW` set to the newest check + N days. It then scans every camera page for live badges, BroadcastEvent, VideoObject, auto-start and "live alternatives", and also checks the video sitemap, the homepage and `cameras/list.json`. Results: **passed at 8, 14 and 30 days**: 788 camera pages, 0 videos, 1,308 sitemap URLs, no live claims. Added to CI (`.github/workflows/ci.yml`) at 8 and 30 days.

### 3.2 Check cameras workflow
- The PR step runs only on `main` (`if: success() && github.ref == 'refs/heads/main'`). That means a manual run on a feature branch tests the fix without opening a data PR.
- Opt-in auto-merge through the repository variable `CAMERA_AUTOMERGE=true` (off by default). It merges only when the changed files are exactly `src/data/cameras.json` (and optionally `docs/cameras/review-queue.json`); otherwise it prints a warning and leaves the PR open.
- The history comment records the 28–31 December failures. **A passing real run is the only proof; the simulation is not.**

### 3.3 Tooling
- `scripts/metrics.mjs` (`npm run metrics`): read-only baseline using the same quality and indexing rules as the build.
- `scripts/gsc-opportunities.mjs` and `docs/seo/gsc-opportunities-2027-01.csv`: see section 5.
- `.gitignore`: `*.zip` (the uploaded zip contains private Search Console exports).

### Files modified
`src/lib/data.ts`, `src/pages/camera/[id].astro`, `src/components/YouTubePlayer.astro`, `scripts/test-stale-build.mjs` (new), `scripts/metrics.mjs` (new), `scripts/gsc-opportunities.mjs` (new), `package.json`, `.github/workflows/ci.yml`, `.github/workflows/check-cameras.yml`, `.gitignore`, `docs/seo/gsc-opportunities-2027-01.csv` (new), this document.

### Test results (this batch)
- `npx tsc --noEmit -p .`: clean.
- `npm run build`: exit 0. It includes validate-data ("Data OK: 790 cameras (767 verified), 47 countries, 389 cities"), the quality, GSC-priority, camera-check, sun and consent tests, `test-dist` ("All checks passed"), `test-routes` (19 route types, 7 languages), `check-sitemaps` (11 sitemaps, 1,308 unique URLs, all 200, self-canonical, no duplicates) and `test-seo-editorial` (788 unique titles and descriptions).
- `node scripts/audit-video-pages.mjs`: 20 of 20 priority video pages pass.
- `npm run test:stale` at 8, 14 and 30 days: passed.

Before and after: previously, a build 8 days stale would still have emitted VideoObject for every camera with stored status "live" (up to 763). The evidence is the old `isAvailable` rule in `data.ts`; the "before" build could not be reproduced because the override did not exist. The same build now emits 0.

## 4. Security review (P12)
- The browser key `SITE.youtubeBrowserKey` (in `src/config.ts`) is public by design and appears on every camera page for viewer counts. Restriction test, without printing the value:
  - no referrer → 403;
  - foreign referrer → 403;
  - globelivecams.com referrer → 200;
  - another Google API → REQUEST_DENIED.

  The referrer and API restrictions work. The remaining risk is quota abuse by clients that fake the referrer; a daily quota cap in Google Cloud limits it (owner action).
- `YOUTUBE_API_KEY` exists only as a repository secret; it was not found in tracked files or in history.
- `dist/` contains no review tool, docs, `.cache`, human-review or moderation records, `cameras.json` or `.env`.
- Preview noindex, as checked in earlier docs, was not changed.

## 5. Search Console opportunities (P4)
`docs/seo/gsc-opportunities-2027-01.csv`, 137 rows from the 31 December export:

| Group | Rows |
|---|---|
| Do not target (competitor brand names, adult or unrelated queries) | 45 |
| Positions 6–20 | 43 |
| High impressions, poor ranking (position > 40, 50+ impressions) | 19 |
| Local-language (non-Latin script) | 18 |
| Positions 21–40 | 12 |

Each row has the URL (only when the query names a listed city; otherwise it is marked as not in this export), query, impressions, clicks, CTR, position, proposed action and measurement dates (data end + 16 and + 30 days).

**The nine priority pages** (/countries/asia/, Mount Fuji, Uvdal, Ahmedabad, Mumbai, Kintamani, Floresta, New Orleans city and Bourbon Street camera) all changed on 31 Dec–1 Jan (docs 37 and 40) and are marked **hold**. Editing them again before measurement would make the results unreadable.

Cannibalization: the export has no query+page pairs, so cannibalization cannot be proven or ruled out. A Query+Page export is needed (owner action).

## 6. Prioritised plan for the remaining phases

| Priority | Phase | Task | Blocker / evidence needed |
|---|---|---|---|
| P0 | P1 | Push branch; run Check cameras on it; merge after it passes | owner push and approval |
| P0 | P1 | Stop the 5–7 January "unknown" cliff: the scheduled run on `main` must pass | merge |
| P1 | P2 | Research the first 30–50 unsourced cameras, chosen from the opportunity CSV's 6–20 and high-impression rows: view, landmarks, operator, local names, sources, nearby cameras. AI research stays separate from human approval | time; real sources only |
| P1 | P2 | Human-review checklist for the existing review tool: confirm the view, check each source link, confirm the operator, approve or reject. No review is recorded on the owner's behalf | owner |
| P1 | P3 | 11 cities with only an offline camera: look for a replacement from the same operator and place; otherwise keep the city unchanged; never swap in an unrelated place | real checks |
| P1 | P10 | Reconcile 2,047 discovered URLs with the 1,308 sitemap URLs plus the video sitemap, using real examples of each exclusion reason | Search Console indexing examples export |
| P2 | P3 | Review the 277/273 single-camera cities one by one using each page's Search Console history; no mass noindex or redirects | Pages export per URL |
| P2 | P5 | Validate hreflang, canonicals and language identifiers in the 7 languages; request human review for ja, de, it, pt-BR, id, hi | native reviewers |
| P2 | P9 | Seasonal: ski, northern lights, cherry blossom, beach and airports, through `seasonal.ts`; only cameras that can really show the event | per-camera evidence |
| P2 | P13 | Measure the camera, country, city, international and map pages as was done for the homepage (mobile home 95–97, desktop 98 after doc 40) | none |
| P3 | P6 | Competitor notes (EarthCam, SkylineWebcams, Webcamtaxi, Windy): features and coverage only; no invented traffic or volumes | public pages |
| P3 | P7 | Shortlisted features (top 3 of 10): (1) "live now by local time and daylight" (uses the existing sun data), (2) a camera reliability history from the check log, (3) nearby-camera comparison per city. Others considered: weather overlay (paid API, rejected), user uploads (backend, rejected), alerts (backend, rejected), timelapse (rights issue, rejected), maps per route, embeds for partners, a cam-of-the-day page | free static constraint |
| P3 | P11 | Outreach CSV (42 rows) and templates improved; the owner sends manually | owner |

### AdSense readiness (P8): **not ready, do not resubmit**
- Ads stay off; `ads.ts` and `quality.ts` are unchanged and no rule was weakened. 0 pages are ad-eligible today because 0 are human-approved.
- Rights: an embeddable YouTube video does not grant commercial usage rights. Before ads can run beside any camera, the owner must confirm that the YouTube terms allow monetised embedding of that channel's content, and that any operator whose terms forbid commercial use is excluded.
- Facts only the owner can confirm: the legal name and contact on the contact page; permission records from camera operators; that the privacy page matches the real consent and analytics setup; the copyright-removal response process and time.
- Measurable checklist before any resubmission:
  1. at least 100 cameras human-approved through the review tool;
  2. 0 open human-review blockers (currently 4);
  3. all priority pages content-ready;
  4. Check cameras passing daily for 14 days;
  5. a Search Console "not indexed" share that has fallen for 28 days;
  6. the owner has confirmed the facts above.

## 7. Plans and measurement

- **30 days:** merge P0; daily checks passing; the first 30–50 researched cameras in the review queue; exclusion examples analysed.
- **60 days:** the human-reviewed batch published; offline and thin city decisions made; seasonal pages for ski and cherry blossom.
- **90 days:** international review done; the top-3 features built if their evidence holds up; AdSense checklist re-scored.

**Measurement** (compare equal-length periods, web and video search separately):
- 14 days after deploy: indexed/not-indexed counts, video-indexed pages, impressions and CTR for the nine hold pages and for the CSV rows.
- 28 days after deploy: the same, plus the positions of the 6–20 group.

Movement is observational; it is not proof that a given change caused it.

## 8. Owner actions
1. Push `feature/video-international-growth` from GitHub Desktop.
2. Actions → Check cameras → Run workflow → pick that branch. A green run is the real proof of the Sydney fix (it will not open a PR off `main`).
3. Check the Cloudflare preview for the branch, then approve the merge to `main`.
4. Optionally set the repository variable `CAMERA_AUTOMERGE=true`.
5. Set a daily quota cap on the browser key in Google Cloud.
6. New Search Console exports:
   - Search type **Video**;
   - **Query + Page**;
   - **Countries**;
   - indexing **examples** for each exclusion reason.
7. URL Inspection for the www homepage; add the site to Bing Webmaster Tools.
