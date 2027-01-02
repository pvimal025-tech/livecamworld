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

## 7a. Session 2 — 2 January 2027 (commits 79e43a1, 2b50342, 601b088 and this update)

### P0 camera check — root cause of every failed run (public run annotations, GitHub API)
| Runs | Cause | State |
|---|---|---|
| 26, 27, 28 Dec | `Add the YOUTUBE_API_KEY secret first.` (secret missing) | fixed by the owner on 28/29 Dec |
| 29, 30 Dec | failed inside maintain-cameras without a public reason | annotations added (doc 40) |
| 31 Dec, 1 Jan | "Camera check stopped, data restored: the build or a test failed" | Sydney validation fix is only on this branch; `main` keeps failing until it is merged |

- Retry, quota and invalid-response handling was reviewed (`scripts/verify-youtube.mjs`, `scripts/lib/youtube-check.mjs`). In API mode a check costs about 16 of the 10,000 free daily units. A refused, rate-limited or unclear result (429, 403, 5xx, bot check, bad JSON) keeps the camera's last result and date; it is never marked live. The camera-check test suite covers these cases and passes.
- **Alerts (new):** on failure on `main`, the workflow opens one "Camera check failing" issue (or comments on the open one) with the run link; the next passing run closes it. File: `.github/workflows/check-cameras.yml` (+`issues: write`). It is verified by parsing the YAML only; it is proven only by a real failing and passing run.
- The branch is still not pushed, so **no real GitHub Actions run has exercised the Sydney fix yet**.

### P0 offline cameras — a real check today (keyless, report mode), then two rule-approved replacements
| Camera | Result | Decision |
|---|---|---|
| cheddar-reservoir-watersports | same channel, identical owner title, live, embeddable, worldwide | **applied** (`--accept-safe-replacements`) |
| stornoway-harbour-ferry-port | same as above | **applied** |
| mumbai-siddhivinayak-temple | candidate "Shree Siddhivinayak Ganapati Temple Trust Live Stream" never names Mumbai | **human review**: confirm it is the temple trust's own channel |
| great-lakes-bald-eagle-nest | candidate "…Stream 2… Traverse City, MI" (same nest, second stream) | **human review** |
| natal-ponta-negra-beach | candidate "LIVE DA PRAIA DE PONTA NEGRA - NATAL-RN" (title differs) | **human review** |
| bali-kintamani-mount-batur-arkaluna | offline, no candidate | **owner**: priority page (position ~7, 5 clicks); look for a stream from the same operator |
| drnis-town-view | offline, no candidate | keep, recheck |
| brodarica-sibenik | candidate shows Drniš | rejected (different place) |
| pigeon-river-hartford-tennessee | candidate is Times Square | rejected (different place) |
| oarai-aqua-world-shark-tank | candidate is a news stream | rejected |
| downtown-laramie | video private | keep offline; owner decides |

Cameras whose only city camera is offline went from 11 to 9. No timestamp was set by hand; `lastChecked` 2027-01-02 comes from the real check.

### P1 indexing — coverage exports (data to about 28 Dec; 627 indexed, 797 not indexed)
| Reason | Pages | Finding from real examples | Action |
|---|---|---|---|
| Discovered – currently not indexed | 677 | not crawled yet; crawl volume was 14–230 requests a day at the end of December | internal links, fresh sitemap `lastmod`, IndexNow for changed URLs (doc 40); no bulk fix exists |
| Page with redirect | 80 | www, http and no-slash variants: single 301 to the apex canonical URL, checked live | intentional; none to fix |
| Excluded by noindex | 36 | 3 intentional (/favorites/, /multi-cam/, /search/); the 33 camera and city examples are **indexable on production now** (checked live) | owner: "Validate fix" in Search Console |
| Crawled – currently not indexed | 4 (the drilldown lists 36) | all indexable, self-canonical, 260–800 words; most cameras have no source beyond the owner | content research (P2 batch), not noindex |

- The www host still earns impressions (www homepage: 18 clicks, 386 impressions, against apex 9 clicks, 611 impressions). The site has no www links (dist checked), so this is Google's consolidation lag: owner runs URL Inspection on the apex homepage.
- Video: the "Videos" search appearance had 7 impressions in 8–30 Dec. The 20 priority video pages pass the audit. Why discovered videos are not indexed cannot be known without the **Video pages** report export (owner).

### P1 single-camera cities, reviewed one by one: `docs/seo/single-camera-city-review-2027-01.csv`
273 city pages (this matches the brief; the 4 other single-camera groups have no city and appear only on country pages). Generated by `scripts/city-review.mjs` from the 8–30 Dec Pages export, with www and apex merged.

| Proposed action | Cities |
|---|---|
| traffic: keep, improve the page that earns clicks or 20+ impressions | 35 |
| research: no source beyond the owner; keep indexed | 175 |
| keep: measure at 28 days | 58 |
| replace: only camera offline | 5 |

**No city is proposed for noindex or redirect.** 135 of the 273 have Search Console impressions, so removing them would lose measured visibility.

### P2 demand and competitors (no volumes invented)
The only demand data is our own Search Console top-1,000 queries (8–30 Dec). Head terms rank at positions 40–80.

| Topic | Impressions | Avg pos | Cameras | Who leads (one US web search, 2 Jan) |
|---|---|---|---|---|
| Landmarks (Fuji, Times Square) | 86 | 32 | 66 attractions | EarthCam brand queries (do not target) |
| Volcanoes | 73 | 42 | 17 | USGS and NPS official observatory pages (mostly still images, not embeddable) |
| Beaches | 69 | 66 | 111 | — |
| Ski | 9 queries; category page 56 impr, pos 49 | 58 | 82 | OnTheSnow: a page per resort with snow reports and cameras |
| Airports | 45 | 73 | 32 | the airports' own streams (Prague), Flightradar24 and RadarBox lists |
| Wildlife | 25 | 52 | 75 | — |
| Cruise port / harbour | ~73 once airport queries are removed | 61 | 81 | — |
| Traffic | 10 | 51 | 17 | — |
| Snow and weather | 19 | 69 | 22 | — |
| Sunrise and sunset | 0 | — | (daylight-now page) | — |

**Opportunity (evidence-based):**
1. **Ski resort pages now**: 82 cameras, in season. OnTheSnow wins with a page per resort, so the gain is in each camera and city page naming the resort and its lifts, with sourced facts. That is research, not new pages.
2. **Volcanoes**: Fuji already ranks at positions 4–11 and Etna around 63–71. Verified embeddable volcano streams are rare, so each one added is differentiated.
3. **Wildlife nests** (eagles): the current cameras need research and the Traverse City stream decision above.

**30–50 new cameras: not done in this session.** Each one needs a real channel, embedding, location and reliability check and a person's approval; none was invented. This is the next batch, starting with ski and volcano.

### P3 features
These already exist and were not rebuilt: local time, sunrise and sunset, daylight now (/daylight-now/), favorites without login, multi-camera (/multi-cam/), compare (/compare/), nearby live alternatives (now freshness-correct).
- **Added:** "Recently checked live" sort on /cameras/ (`src/pages/cameras/index.astro`). Its "Live first" ordering now follows the seven-day rule for every card, including cards loaded later from list.json; before, those used the stored status.
  - Browser test (puppeteer on the built site): today the 2 January checks come first, and the order is by check date, newest first. With the clock 30 days ahead, 0 cameras are sorted or badged as live.
- **Rejected:** weather-based discovery. The free weather APIs without a key either forbid commercial use (Open-Meteo's free tier is non-commercial) or need identification a static browser page can't give. This conflicts with an ad-supported site.

### Measurement milestones (from the deploy date D; compare equal periods; web and video separately)
| Day | Organic clicks / impressions / CTR | Indexed pages | Indexed video pages | Working cameras | Engagement / returning | Countries |
|---|---|---|---|---|---|---|
| D+7 | baseline: 86 / 6,630 / 1.3% (8–30 Dec) | 627 | Video pages report export | share live and fresh; daily check green 7/7 | analytics baseline (owner) | India, US, UK, Germany, Brazil, Indonesia rows |
| D+14 | the nine hold pages and the CSV rows | change in noindex validation | first comparison | 14/14 green | — | same |
| D+30 | 6–20 group positions | "Discovered" trend | trend | — | returning-visitor share | same |
| D+60 | the reviewed camera batch | — | — | — | — | — |
| D+90 | re-score the AdSense checklist | — | — | — | — | — |

No target number is set; movement is observational, not proof of cause.

### AdSense readiness: unchanged, **not ready, ads off, no review request**
See section 6. In this session the open human-review blockers stayed at 4, human-approved cameras at 0 and ad-eligible pages at 0.

## 7b. Production findings, 2 January 2027, after deploying 5a673fe (commits a6b1c9e, 3972050)

1. **Ticker "2 of 788 streams were live at our check on 2 January 2027": confirmed bug.**
   - Cause: the ticker, header badge and homepage counted only cameras whose `lastChecked` equalled the newest check date. Two cameras were rechecked manually on 2 January, so a two-camera recheck read as a check of the whole directory.
   - Fix: `checkSummary` and `checkDates` in `src/lib/data.ts`. They count every camera live at its own check inside the seven-day window (the badge rule) and give the real range of dates. The homepage, ticker and header now say "765 of 788 streams were live at their latest checks, between 29 December 2026 and 2 January 2027", which matches the statistics page's 765.
   - The About page and the category and region "Checked" fields use the same range. No date was changed or invented.
   - Test: `test-routes` 4c fails on the old build (checked) and passes on the new one. The old "dated statement" test was updated to the new wording and is not weaker: it still requires a date or date range.
2. **Video sitemap (741) against VideoObject on Cheddar and Times Square North 4K: not a bug.**
   - Production HTML and the rendered DOM (headless Chrome, mobile viewport) both contain VideoObject and BroadcastEvent on both pages. The player iframe names the same video id and sits near the top of the page.
   - VideoObject is nested as `WebPage.mainEntity`, which Google supports. A tool that reads only top-level `@type` will miss it.
   - `test-routes` 4b already required VideoObject exactly when a page is in the video sitemap. It now also requires the sitemap `player_loc`, `VideoObject.embedUrl`, the thumbnail and the static player iframe to name the camera's current video id, so a replaced stream can't leave an old id behind.
   - Result: 741 sitemap videos, 741 pages with VideoObject, all consistent. Whether Google indexes them is shown only in the Video pages report.
3. **Camera checker: no successful full-directory run yet.**
   - The last run (2 January, 04:54 UTC) used the old commit `336ee86` and failed ("build or test failed"). It started 17 minutes before the push.
   - No run has used the deployed code. The next scheduled run is 04:17 UTC daily, or start one manually (Actions → Check cameras → Run workflow, `main`).
   - Proof needs a green run plus its data PR. The two cameras rechecked on 2 January are not proof.
4. **IndexNow workflow failed after the deploy (exit 1, no public reason).**
   - From a local machine, the key file answers 200, and a one-URL submission (/cameras/) got 200.
   - The script now prints the key-file status, the API status and body, and unexpected errors as annotations, so the next failure shows its cause. Google does not use IndexNow; this affects Bing and others only.

## 7c. Camera automation audit, 2 January 2027 (commits 9b2c7e7, e1a2a54; branch feature/camera-freshness-alert 666ad14)

- **Production:** 788 cameras, 765 live, 23 offline. Check dates served by /cameras/all.json: 768 on 2026-12-30, 18 on 2026-12-29, 2 on 2027-01-02 (the two manual rechecks), 788 in all. Corrected on 2 January: an earlier version said 770 on 30 December, which was the count before those two rechecks. cameras.json has 790 records: the other 2 (los-angeles-skid-row-cam-1 and weston-super-mare-revo-kitchen) are unlisted on purpose, not on the site, and were last checked on 2026-12-24.
- **Check cameras:** no run on the deployed code yet. The last run, 53250830831 (2 January, old commit 336ee86), failed. The next scheduled run is 04:17 UTC.
- **IndexNow:** fixed and green in a real run, 53321404317 on 9b2c7e7. It was failing before: 53252668137 and 53319164604.
- **Auto-merge (`scripts/camera-pr-guard.mjs`):** it merges only routine status updates.
  - Only `cameras.json` (and the review queue) may change, for the same cameras in the same order.
  - Only status fields may change: availabilityStatus, lastChecked, statusChangedAt, liveStartDate and streamTitle. embeddingPermission may change only to not-allowed; uploadDate and channelId only where they were empty.
  - At least 90% of listed cameras must have been checked today, check dates must be real (not in the future, never going back), and at most max(5, 5% of live cameras) may turn offline.
  - Anything else stays open, with the reasons posted as a PR comment.
  - The 2 January replacement commit is correctly refused: new video IDs, and 0.3% coverage.
  - The merge happens only if `main` has not moved since the checkout. Auto-merge stays **off** until the owner sets `CAMERA_AUTOMERGE=true`.
- **After a merge:** the workflow waits until production serves today's check dates (up to 25 minutes). If it doesn't, it leaves a warning.
- **Stale alert (`scripts/check-freshness.mjs`):** alerts when the newest production check is more than 2 days old, or more than 10% of cameras are more than 3 days old. The daily workflow that runs it is on a separate branch, pending owner approval, because it adds `issues: write`.
- **Playback:** 5 production camera pages were tested in Chrome (Cheddar, Times Square North 4K, Stornoway, Mackinac Bridge, Lourdes). In each, the embedded YouTube video element advanced 8 seconds in 8 seconds (readyState 4, not paused, 1280×720).
- **Existing protections, reviewed:** per-request retries on 429/5xx; API quota of about 16 of the 10,000 daily units; unclear results keep their last state; a check of under 50% of cameras fails (exit 4); the 20% outage cap; the lock, backup and restore.

## 7d. Camera pipeline design, thresholds, rollback and emergency stop (2 January 2027)

**Flow, one Check cameras run:**
1. **check** (contents and pull-requests write): checks every stream with the YouTube Data API, runs the maintenance guards, the full `npm run build` with every test, and opens the `camera-check/<date>` PR.
2. **ci** (contents read): the normal CI workflow, called on the exact PR commit.
3. **merge**, only when `CAMERA_AUTOMERGE=true` (contents and pull-requests write):
   - checks that `main` has not moved since the checkout;
   - runs `scripts/camera-pr-guard.mjs`;
   - squash-merges with `--match-head-commit` (only the commit that was tested);
   - then waits up to 30 minutes for production to serve today's check dates, and **fails** if it doesn't.
4. **alert** (issues write): any failed or cancelled job opens or updates "Camera check failing"; a fully passing run closes it.

After the run, **IndexNow** starts from the completed workflow (`workflow_run`). It builds `main`, waits for production and submits only pages whose content changed.

**GITHUB_TOKEN limitation:** a PR opened or merged with GITHUB_TOKEN starts no other workflows. This is handled without a personal token, app or extra secret:
- CI is called as a reusable workflow on the PR commit, before any merge;
- IndexNow listens for Check cameras completing (`workflow_run`, which the limitation does not block);
- Cloudflare deploys through its own GitHub app, and its build runs every test again.

Workflow permissions are now per job, with none by default: narrower than before, and nothing new.

**Auto-merge scope:** only status fields (availabilityStatus, lastChecked, statusChangedAt, liveStartDate, streamTitle), embedding withdrawn, and an empty uploadDate or channelId filled in. Never new or replacement sources, new or removed cameras, text, location, listing, verification, code or workflows.

**Thresholds** (strictest first):

| Where | Condition | Result |
|---|---|---|
| auto-merge guard | more than max(5, 5% of live) turn offline, or more than max(10, 5% of listed) change status or embedding either way, or under 90% checked today | PR stays open with the reasons as a comment |
| maintain-cameras | more than 20% of live cameras offline, or under 50% checked (exit 4), or any forbidden field or ID change | data restored, no PR, alert |
| verify-youtube | suspicious mass-offline result | nothing written |

**IndexNow and daily dates:** check dates appear on almost every page. Hash version 2 leaves them out, so a daily data merge submits only pages whose status or content changed. Against the real 2 January build, shifting only the check dates gives 0 changed pages. The first run with version 2 records a new baseline and submits nothing.

**Independent alerts:**
- "Camera check failing" comes from the check workflow itself.
- "Camera data is stale" comes from the separate Camera freshness workflow (13:23 UTC daily). It reads what production serves, so it also fires if the check workflow stops running or a merge never deploys.

**Emergency stop:**
- To stop merging: Settings → Secrets and variables → Actions → Variables → delete `CAMERA_AUTOMERGE` or set it to anything but `true`. It takes effect at the next run; PRs then wait for a person.
- To stop everything: Actions → Check cameras → "…" → Disable workflow. Camera Freshness keeps alerting about stale data.

**Rollback of a bad data merge:** either one works.
1. Revert the "Camera check <date>" commit on `main` (GitHub Desktop: History → right-click → Revert) and push. Cloudflare redeploys the previous data.
2. Cloudflare dashboard → Workers & Pages → globelivecams → Deployments → roll back to the previous deployment. Then revert on `main` too, or the next push redeploys the bad data.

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
8. (2 Jan) In Search Console, Pages → "Excluded by 'noindex' tag" → **Validate fix**. The 33 affected camera and city pages are indexable now.
9. (2 Jan) Export **Video pages** (Indexing → Video pages) with its "not indexed" reasons.
10. (2 Jan) Decide the three replacement candidates (Mumbai temple trust stream, Traverse City eagle stream 2, Natal Ponta Negra). Look for a Kintamani stream from the same operator.
