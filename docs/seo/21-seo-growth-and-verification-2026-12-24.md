# SEO follow-up: verification, stream accuracy and growth plan — 2026-12-24 (second pass)

Continues [20-technical-seo-audit-2026-12-24.md](20-technical-seo-audit-2026-12-24.md). Nothing from that audit was redone
unless it needed re-verification. "Live" below means the production site as deployed on 2026-12-24 (it does **not** yet
contain any change from this document or from doc 20); "build" means the local `dist/` produced from the updated project.
No ranking, traffic or indexing outcome is promised.

## 1. What was already working (re-verified today)

| Area | Evidence (where) |
|---|---|
| robots.txt | One source only: `src/pages/robots.txt.ts` (`.astro/` and `dist/` copies are build output; there is no `public/robots.txt`). Live: 200, `text/plain; charset=utf-8`, no X-Robots-Tag, body exactly `User-agent: * / Allow: / / Sitemap: https://globelivecams.com/sitemap.xml`. Same bytes for Googlebot, Googlebot-Image and Googlebot-Video. www → 301 and http → 308 to it. |
| Rendering assets | Live: CSS, JS, `/fonts/`, and `i.ytimg.com` thumbnails answer 200 with no X-Robots-Tag. Pages are byte-identical for a browser and Googlebot user agent (no cloaking). |
| Staging vs production | The build contains no environment-dependent robots logic (`import.meta.env` is used only for the ads preview), so production cannot inherit a staging noindex. Vercel preview deployments (`*.vercel.app`) are a hosting setting; see §8. |
| Indexing | All 34 rows of the 2026-12-21 GSC export classified (§2). `/search/` stays noindex on purpose. |
| Sitemaps, canonicals, hreflang, redirects | `npm run check:live` and `npm run check:sitemaps:live`: pass (1,262 URLs). |
| Titles / descriptions | Build: 1,262 indexable pages, 0 duplicate titles, 0 duplicate descriptions, longest title 60 characters, every page's `lang` matches its locale, no English titles on translated pages. |
| Internal links | Build: every indexable page is at most 2 clicks from `/`; no orphans; the homepage links all 44 country pages; weakest camera page still has 3 contextual links in. |
| Analytics | One GTM container (GTM-W839J4LP), enforced by `test-dist`. Existing events: camera_view, camera_play_click, source_click, select_content, search, filter_cameras, map_filter, share, camera_like/unlike. Consent handling unchanged. |

## 2. The 34 historical "Excluded by noindex" rows

Source: `docs/seo/gsc-noindex-2026-12-21.json` (already a permanent regression fixture in `test-dist`). Each row was
fetched on production today, following redirects by hand.

| Class | Rows | Detail |
|---|---|---|
| 1. Previously incorrect noindex, now fixed | 14 | apex URLs (5 city pages, 9 camera pages): 200, `index, follow`, self-canonical, in the sitemap |
| 2. Intentionally excluded | 2 | `https://globelivecams.com/search/` and its www twin (301 → apex, then noindex) |
| 3. Redirected duplicates | 18 | www URLs: one 301 to the apex page of class 1 |
| 4. Permanently removed | 0 | — |
| 5. Unresolved | 0 | — |

What to expect in Search Console: the 14 apex URLs should leave the report as Google recrawls them; the 18 www URLs will
move to "Page with redirect" (correct); the 2 search URLs will stay as "Excluded by noindex" (correct). Because two rows
are intentionally noindex, the validation may finish as **"Failed"** even though nothing is wrong. Do not restart it while
it shows "Started"; see §9.

## 3. Confirmed issues found today and what was done

| # | Issue (evidence) | Fix |
|---|---|---|
| 1 | **Stream status was stale or wrong.** 751 cameras were last checked 2026-12-19; `LIVE_FRESH_DAYS = 7` would have shown them as "Availability unknown" in any build after 2026-12-26. Three cameras marked *live* (Weston-super-Mare Revo Kitchen, Downtown Laramie, Naha Airport) played videos that are now **private or deleted** (thumbnail 404, oEmbed 403/404). | Ran the project's own checker (`verify-youtube --write`, public pages, no API key) on all 764 cameras: 726 live, 38 not live, 0 unchecked. Then 17 vetted replacements (below): **742 live, 22 offline**, every `lastChecked` = 2026-12-24. |
| 2 | **Checker bug:** without an API key, a private video answers `LOGIN_REQUIRED`, which `verify-youtube.mjs` treated as "YouTube is blocking us" and skipped. That is why private streams stayed "live". | `scripts/verify-youtube.mjs`: when oEmbed refuses *and* YouTube's reason is "Private video", report `removed`. Re-tested on the 5 affected cameras (all detected) and one live camera (still live). |
| 3 | **Streams restarted under new IDs.** Owners end and restart 24/7 streams; the page kept the old, ended ID. | 17 cameras switched to the same channel's current stream. Each one was checked for: same `channelId`, live now, embeddable, available in 249 countries, no reuse ban in the description, and a title naming the same view (8 identical to the recorded owner title; the others name the same place — e.g. Warsaw's old ID was a "[REPLAY]"). Rejected 6 suggestions that showed a different place or were not a camera (Weston/Bournemouth → Sidmouth, Koh Samui Bang Rak → Lamai, Mexico City → a concert, Sapporo Chuo → a "lofi radio" stream, Hakodate camera 2 → camera 1) and one with a different camera name (Port aux Basques "Tilley Cam"; owner to decide). |
| 4 | **Embedding turned off by the owner** on both Jackson Town Square cameras (`playableInEmbed:false`, oEmbed 401). | Recorded as `not-allowed`; the page now shows the "Watch on YouTube" link instead of a player and no video markup. Both remain verified and indexable; see §10. |
| 5 | **VideoObject on offline streams.** The video sitemap already used `isVideoIndexable` (live, embeddable, verified), but the page markup did not check availability, so an offline (often private) stream was still described as a playable video. | `src/pages/camera/[id].astro`: VideoObject now uses `isVideoIndexable`, the same rule as the video sitemap. The page stays indexable with its dated offline notice and live alternatives. |
| 6 | **Two titles repeated a word**: "Deerfield Beach Beach Camera Live Webcam", "Sydney Harbour Live Live Webcam". | `src/lib/seo.ts` title overrides: "Deerfield Beach Main Beach Live Webcam" (the camera's own "What you can see": "The main public beach"); "Sydney Harbour Ferries & Boats Live Webcam" (its description; "Sydney Harbour Live Webcam" belongs to the other Sydney camera). Names, headings and URLs unchanged. |
| 7 | **Two guides had only 2 contextual links in**, although every verified camera page has a "Best time to watch" section. | That section now links "the best local times to watch live webcams" (746 verified pages) and, on city-view cameras, the "guide to city street and skyline webcams". |
| 8 | **Analytics gaps:** links on translated pages (`/ja/japan-live-cams/`) were not recognised, so country/city/camera clicks there sent nothing; offline-alternative clicks could not be told apart. GTM setup regex in doc 08 omitted `camera_like`/`camera_unlike`. | `src/scripts/track.ts`: strips the language prefix before classifying a link; `data-list="offline_alternatives"` on the offline notice becomes `list_name`. Doc 08 updated. No new event names, no personal data. |
| 9 | **robots.txt only partly covered on production** (`check:live` tested status and the sitemap line). | `scripts/check-live.mjs` now also fails on: wrong content type, any X-Robots-Tag, a body different from the baseline (when `allowAiTraining` is true), a `User-agent: *` group with a Disallow, a different answer for Googlebot / -Image / -Video, missing www/http redirects, or a CSS/JS/font/thumbnail asset not answering 200. |

### Content audit (all 764 listed cameras)

No duplicate descriptions, names or video IDs; no empty descriptions; every camera has a source name and URL; 746 have
a verified location with coordinates. Deliberate gaps, left alone because filling them would mean inventing facts:
12 cameras with an unconfirmed position have no "What you can see" list; 32 wilderness cameras (safari waterholes, an
eagle nest) have no city and sit under their country; the 10 unconfirmed-position descriptions share one honest
disclosure sentence. 142 descriptions are under 200 characters, but the pages add the location, local time, daylight,
source, status and related cameras; no padding was added.

## 4. Before and after

| Item | Before (live / morning data) | After (build) |
|---|---|---|
| Cameras checked within 7 days at build time | 11 of 764 for any build after 2026-12-26 | 764 of 764 (checked 2026-12-24) |
| Cameras shown "live" whose video was private or deleted | 3 | 0 |
| Live / offline | 743 / 21 | 742 / 22 |
| Offline camera pages with VideoObject | yes (live site) | none; enforced by test |
| VideoObject ⇔ video sitemap parity | not tested | tested on every camera page |
| Titles with a repeated word | 2 | 0 |
| Contextual links into "Best time to watch" guide | 2 | 2 + 746 camera pages |
| Translated-page link clicks in analytics | not sent | sent as `select_content` |
| Production robots.txt checks | status + sitemap line | status, type, header, exact body, group rules, 3 Google UAs, redirects, assets |

## 5. Tests and build (2026-12-24)

| Check | Target | Result |
|---|---|---|
| `npx tsc --noEmit -p .` | project | pass (0) |
| `npm run build` (validate-data, test-indexing, astro build, test-dist, test-routes, check-sitemaps, test-seo-editorial) | build | pass: 1,264 pages, 106,347 internal links, 1,262 sitemap URLs, 2 noindex; route tests incl. new parity test; 764 unique camera titles/descriptions |
| Duplicate-title guard | build | caught my first Sydney title (duplicate of the other Sydney camera) and failed the build; fixed |
| Negative test: VideoObject removed from a live camera page | build | caught (exit 1), passes again after restore |
| `npm run check:live` (with new robots/asset checks) | live (old version) | pass |
| `npm run check:sitemaps:live` | live (old version) | pass: 11 sitemaps, 1,262 URLs |
| `verify-youtube` | YouTube public pages | 764 checked, 0 unchecked |
| Linter | — | none configured |

The new robots checks in `check:live` were run against production only (passing); they were not fault-injected,
because production cannot be changed from here.

## 6. Keyword-to-page map (only where coverage is real)

Search Console baseline (owner, 2026-12): 34 clicks, ≈1,650 impressions, CTR 2.1 %, average position 39.7. No volumes
are estimated here; counts are cameras in the data on 2026-12-24.

| Query family | Owning page | Coverage | Action now |
|---|---|---|---|
| livecams, live webcams worldwide, free live cams (pos 8.3 for *livecams*) | `/` | 764 cameras, 44 countries | Keep the doc-20 title; do not change again before 28 days of data |
| world live camera(s), live cameras around the world (pos 72–79) | `/` (primary), `/countries/` (support) | same | No change: the homepage already targets it; ranking gap is authority, not wording |
| live street cameras | `/live-cams/city-views/` ("City Live Webcams Worldwide"), `/live-cams/traffic/` | 147 + 17 | Candidate title test "City & Street Live Webcams Worldwide" **after** checking its impressions |
| Japan live webcams | `/japan-live-cams/`, `/ja/japan-live-cams/` | 217 (203 live) | none |
| Tokyo live cameras | `/japan-live-cams/tokyo/` | 45 | none |
| Mount Fuji live webcam | individual Fuji cameras; no hub | 24, all live | Strongest gap: a Fuji hub is justified by coverage; owner decision (new page) |
| New York live webcams / Times Square live camera | `/usa-live-cams/new-york/`; the two Times Square camera pages | 8 / 2 | none |
| Niagara Falls live webcam | `/camera/niagara-falls-horseshoe-falls-earthcam/`, `/canada-live-cams/niagara-falls/` | 1 | camera page owns it; no hub content to add |
| London live webcams | `/united-kingdom-live-cams/london/` | 5 | none |
| Italy live webcams | `/italy-live-cams/` | 72 | none |
| beach / airport / wildlife live cams | `/live-cams/beaches/`, `/airports/`, `/wildlife/` | 109 / 30 / 68 | none |
| cam brazil (pos 2.0, 1 impression) | `/brazil-live-cams/` | 3 | too little data; no Portuguese Brazil country page exists |

Rule: one canonical page per family; camera pages own landmark queries, city/country pages own place queries.

**Needed to go further:** Search Console → Performance → Search results → last 3 months → tab *Queries*, then for each
query click it and open tab *Pages* (or use *Export* with a Page filter). Export as CSV: query, page, clicks,
impressions, CTR, position. Pages with impressions should not be retitled without this export.

## 7. Video SEO (re-verified, not rebuilt)

- Watch pages: the player is the main content above the fold; the embed is in the initial HTML (`<noscript><iframe>`),
  the script replaces it with the click/auto-start player; thumbnails are YouTube's and answer 200.
- VideoObject values come only from stored data (upload date, embed URL, thumbnail); no duration or view count;
  BroadcastEvent only for a stream live at the last check with a real start time. New today: no VideoObject at all for
  offline or non-embeddable streams, matching the video sitemap.
- Why video visibility may stay low even when valid: the same streams exist on youtube.com, which Google usually prefers
  for the video result; live streams change IDs when restarted; and Google decides whether the video is the page's main
  content. None of this is fixable with markup, and the Indexing API is not for these pages.

## 8. Deployment checklist

1. `npm run build` must pass (it now includes the new tests).
2. Deploy. Vercel previews: keep Vercel's documented default for preview deployments (`X-Robots-Tag: noindex` on
   preview URLs) and/or Deployment Protection; never add a noindex to the project itself.
   *Not verified from here: the owner's Vercel project settings.*
3. After deploy: `npm run check:live`, `npm run check:sitemaps:live`, then spot-check one offline camera (e.g.
   `/camera/downtown-laramie/`): dated offline notice, live alternatives, and no VideoObject in the page source.
4. `npm run indexnow` (Bing, Yandex and other IndexNow engines only; it is **not** a Google signal).
5. Re-run `npm run verify:youtube -- --write` at least weekly and before each deploy, or pages fall back to
   "Availability unknown" after 7 days.

## 9. Search Console actions (manual, owner)

- **Sitemaps:** if `sitemap.xml` shows *Success* with a recent read date, do not resubmit. Resubmit only if it shows an
  error or has not been read since the deploy.
- **Noindex validation (started 2026-12-21):** leave it running; check Pages → "Excluded by 'noindex' tag" → *See details*
  weekly. If it ends *Failed*, open the listed URLs: `/search/` (both hosts) failing is expected. Restart only if a
  content URL is still listed after its live test passes.
- **URL Inspection → Request indexing** once, only for materially changed pages: `/`, the two renamed cameras from doc 20,
  and the 17 cameras whose stream changed (for example `/camera/sapporo-susukino-crossing/`,
  `/camera/paris-sacre-coeur-montmartre/`). Not for unchanged pages, and not repeatedly.
- **Inspect** two rows of the old report (one apex, one www): apex should be "URL is on Google" or "can be indexed";
  www should be "Page with redirect".
- **Video pages report:** note "Video indexed" and the top "No video indexed" reason monthly.
- **Export** the query-to-page data described in §6.
- **Track** "indexed eligible pages": Pages report filtered to the submitted sitemap, compared with 1,262, rather than
  trying to index every URL.

## 10. Owner decisions needed

1. Jackson Town Square (2 cameras): the owner disabled embedding. Keep (link-out page) or unlist?
2. Port aux Basques (added 2026-12-23) is offline; the same channel now streams a camera titled "Tilley Cam". Swap,
   wait, or unlist?
3. A Mount Fuji live-webcams hub page (24 live cameras): build or not?
4. Ten cameras have been offline since 2026-12-19; the review queue (`docs/cameras/review-queue.json`) suggests
   unlisting after 14 days (from 2027-01-02).

## 11. Monitoring: 30 / 60 / 90 days (baseline above; observational, not causal)

| When | Measure | Decision it feeds |
|---|---|---|
| Weekly | `verify-youtube` result (live/offline counts), noindex validation state | swaps/unlisting; nothing else |
| Day 30 | Indexed pages vs 1,262 submitted; impressions, clicks, CTR vs the 34 / 1,650 / 2.1 % baseline; *livecams* position vs 8.3; queries in the top 10 (count) | keep the homepage title; first query-to-page export |
| Day 60 | Position by family (§6) for queries with ≥ 20 impressions; pages at positions 8–20; Video indexed count; Core Web Vitals (field) report; `select_content` by `list_name` (are related/nearby/offline lists used?) | targeted description/link changes on those pages only; Fuji hub decision |
| Day 90 | Landing pages by type (camera/city/country/language); engaged sessions and `camera_play_click` per camera view | expand coverage where clicks come from; revert changes that lost clicks |

Authority (links from other sites) is the main gap behind the position-70+ head terms. Legitimate options, none sent:
tell the camera publishers we credit (tourism boards such as Visit Laramie, Deerfield Beach Live, official castle and
broadcaster channels) that their stream is listed with attribution; local tourism "webcams" resource pages; travel
bloggers writing about places we cover. No paid links.
