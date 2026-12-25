# Worldwide SEO, languages and camera expansion: 17 December 2026

Scope: the owner's "Worldwide SEO, Internationalization, Camera Expansion & 10-Day Implementation" brief, first batch. Everything below is implemented locally and built; **nothing has been deployed** and no external submissions (Search Console, IndexNow, outreach) were made.

## 1. Baseline (before this batch)

| Measure | Before | After |
|---|---|---|
| Camera records | 745 (727 verified) | 753 (735 verified) |
| Cities | 360 | 362 |
| Built pages | 1181 | 1204 |
| Sitemap URLs | 1149 | 1174 |
| Sitemap files | 4 groups | 4 groups + 6 language groups |
| Languages | English only (`lang="en"`, `og:locale=en_US` hardcoded) | English + 6 (ja, es, it, fr, de, pt-BR) |
| Translated pages | 0 | 12 (6 home pages, 6 country pages) |
| Video sitemap | Off (`loadPlayerOnClick: true`) | Off, unchanged (owner decision) |

Production checks (read-only requests, 17 Dec 2026): `http://` → 308 → `https://`; `https://www` → 301 → non-www; missing trailing slash → 308; wrong case and unknown paths → 404; camera page, `/sitemap.xml` and `/robots.txt` → 200. `http://www` takes two hops (Vercel upgrades to HTTPS before the www rule). This is platform behaviour and harmless. Search Console data was not available in this session, so no indexing or ranking baseline is claimed.

## 2. Issue matrix

| # | Issue | File | Actual behaviour | Severity | Fix | Test |
|---|---|---|---|---|---|---|
| 1 | GTM loaded before consent defaults; standard `gtm.start` push missing | `src/layouts/BaseLayout.astro` | `gtm.js` script tag came first; container could miss the `gtm.js` (Page View / Container Loaded) event | P0 | Consent defaults queued first (analytics denied in EEA/UK/CH, ad signals denied everywhere), then the official loader with `gtm.start`; `<noscript>` iframe after `<body>`; script kept small so `<meta charset>` stays inside the first 1024 bytes | Built HTML inspected; test-dist "exactly one Tag Manager script" passes |
| 2 | `canEmbed` accepted anything except `not-allowed` | `src/lib/data.ts` | `unverified` permission would embed | P1 | `canEmbed` now requires `allowed`; new predicates `isAvailable`, `isPageIndexable`, `isVideoIndexable`; validator rejects new listed cameras without `allowed` | All 753 records are `allowed`; build passes |
| 3 | Sitemap `lastmod` = `lastChecked` | `src/lib/sitemap.ts` | Every routine check moved every camera's lastmod | P1 | New optional fields `contentUpdatedAt`, `statusChangedAt`; `lastmod` = latest of added / content edit / status change. `verify-youtube --write` sets `statusChangedAt` only when status or embedding changes | lastmod values are now real change dates (2026-12-07 … 2026-12-17) |
| 4 | Hardcoded English `lang` and `og:locale` | `BaseLayout.astro` | No language support | P0 (for i18n) | `lang` prop, `dir`, localized `og:locale` + `og:locale:alternate`, reciprocal hreflang + x-default | New test-dist hreflang checks |
| 5 | No language switcher | `Header.astro`, `Footer.astro` | — | P1 | Crawlable language list in every footer; "This page in other languages" bar on pages with translations; translated header/footer on translated pages | Links checked by test-dist |
| 6 | Word-count test counted 0 words for Japanese | `scripts/test-dist.mjs` | `\w` does not match CJK | Test bug | CJK characters counted two per word; Unicode letters for other scripts | Japanese pages pass the 120-word rule honestly |
| 7 | Homepage close to the 330 KB budget | `src/components/WorldMap.astro` | 339 KB after adding language links | P2 | Compact (homepage) map merges markers within 6 px instead of 4 px (they overlapped anyway); full map unchanged | Homepage 325 KB |
| 8 | Video discoverability | `src/config.ts` `loadPlayerOnClick: true` | Player loads only on click, so Google cannot see a video and `/sitemap-videos.xml` is not published | P0 decision | **Not changed.** There is no consent banner (CMP) on the site; loading YouTube on every camera page would send visitor data to YouTube before consent in the EEA/UK. See section 5 | — |

## 3. Languages

Structure: English stays at the root. Each language has its own prefix: `/ja/`, `/es/`, `/it/`, `/fr/`, `/de/`, `/pt-br/`. Code: `src/i18n/locales.ts` holds all strings and place names, and `src/i18n/routes.ts` is the central route and hreflang registry. Templates are in `src/components/i18n/`; route files are in `src/pages/<lang>/`.

| Language | hreflang | Home page | Country pages |
|---|---|---|---|
| Japanese | ja | `/ja/` | `/ja/japan-live-cams/` (Japanese city and prefecture names) |
| Spanish | es | `/es/` | `/es/spain-live-cams/` |
| Italian | it | `/it/` | `/it/italy-live-cams/` (Italian city and region names) |
| French | fr | `/fr/` | `/fr/france-live-cams/` |
| German | de | `/de/` | `/de/germany-live-cams/`, `/de/switzerland-live-cams/` (München, Luzern, Genf) |
| Portuguese (Brazil) | pt-BR | `/pt-br/` | none: Brazil has 3 cameras, below the 10-verified minimum |

Rules built into the code:
- A translated country page exists only with at least 10 verified cameras (`COUNTRY_MIN_VERIFIED`), so there are no thin translations.
- Country names come from CLDR (`Intl.DisplayNames`), not a hand-made list.
- Camera detail pages stay in English. Every translated page says so, and links to English pages carry `hreflang="en"`.
- No IP or browser-language redirects.
- Each page in a cluster has a self-referencing canonical, reciprocal hreflang (itself included) and `x-default` pointing to English. Noindex pages never get hreflang.
- Each language has its own sitemap file (`/sitemap-ja.xml` …), listed in `/sitemap.xml`. Hreflang is annotated only in HTML, not in the sitemaps.

Translation QA: written by Claude, not machine-filled at build time. The Japanese, Spanish, Italian, French, German and Portuguese text was checked for natural phrasing and factual claims. For example, the Spanish text mentions only the beaches, ports, airports and cities that actually have cameras, and the German text uses "in der Schweiz". **A native-speaker review before a wider rollout is still recommended.** Phase 2 and 3 languages (hi, ko, zh, ar, th, nl, id, tr, pl, ru, vi, el) are not built. The registry, RTL `dir` support and tests are ready for them.

## 4. Camera expansion (first batch)

Discovery method: the YouTube channels of cameras already verified in the priority markets, plus likely operator channel names. Webcamtaxi was tried as a discovery source. Its robots.txt allows listing pages, but it answered this tool's client with HTTP 403 (bot protection), so it was not used. SkylineWebcams, EarthCam and feratel remain discovery-only (proprietary players).

| Result | Count | Streams |
|---|---|---|
| Added (VERIFIED_READY) | 8 | Sydney Harbour from McMahons Point (AU), Port of Newcastle (AU), Yumbo Centre and Atlántico Centre in Playa del Inglés (ES), Gourette panorama (FR), Lamai beach on Koh Samui (TH), Wellington Airport wide view (NZ), Whistler Golf Club 9th hole (CA) |
| Expired streams replaced, same page and slug | 2 | `busan-haeundae-beach` j513_YSSjOU → veNquzwc_TY; `cabo-frio-praia-do-forte` UY31kBPJWCY → JcQoKSXE2lw (same channels; old IDs unplayable) |
| DUPLICATE | 5 | second Sydney Harbour LIVE stream (same McMahons Point camera with music), non-4K Yumbo stream, second Natal stream, second Vancouver harbour stream, WebcamSydney 1 (already listed) |
| EMBEDDING_DISABLED | 2 | WebcamSydney 2 (panning), livespotting Berlin Alexanderplatz |
| INVALID_SOURCE | 4 | livespotting "Spotlight" Baltic/Germany/North Sea compilations, livespotting test camshow |
| Rejected, low value | 1 | Lausanne wastewater plant camera |
| PENDING_VERIFICATION | 1 | Seoul Banpo Bridge fountain (another operator's Banpo camera is already listed; check the viewpoint visually) |
| Still offline, no same-operator replacement | 1 | `sydney-harbour-visiontvaustralia` (kept, shown as offline) |

Each added camera was checked on 17 Dec 2026: the YouTube watch page reported live, embeddable, available in 249 countries, with no reuse ban in the description. Coordinates come from OpenStreetMap. Five cameras use the town centre, and their `notes` say so. Playback inside the site's own player in a browser was **not** tested, and the YouTube Data API was not used (no key).

Counts after the batch: Australia 5, Switzerland 11, Thailand 12, Spain 12, France 30. The brief's 10-day targets (for example Australia 60) are **not** close. Legitimate, embeddable YouTube supply found so far is small. The fastest honest routes to more cameras are a YouTube Data API key (search live streams by place, then verify) and permission from tourism boards and resort operators (see section 8).

## 5. Video SEO decision (owner)

Google indexes a video only when the player is in the page. The site loads the YouTube player after a click, so camera pages are not eligible as video pages, and `/sitemap-videos.xml` is correctly not published. Switching `SITE.loadPlayerOnClick` to `false` publishes the video sitemap and puts the player in the HTML (the code already supports both). However, YouTube would then receive data on every camera page view. Because the site has no consent banner, that needs a consent solution (CMP) for EEA/UK visitors first. Recommended order: add a Google-certified CMP, test acceptance and rejection, then enable the player on a staging deploy and check URL Inspection before production.

### Update, same day: cameras start automatically (owner request)

- `SITE.autoStartPlayer: true` (`src/config.ts`). On camera pages the player starts by itself, **muted**, because browsers block autoplay with sound. There is no play button.
- Visitors whose browser time zone is in Europe (EEA, UK, Switzerland and neighbours) see a translated consent bar first (`src/scripts/consent.ts`, markup in `BaseLayout.astro`).
  - **Accept:** cameras start automatically from then on, and analytics consent is granted. The choice is stored as `glc-consent` in local storage, and the footer link "Cookie settings" changes it.
  - **Reject:** nothing loads from YouTube until the visitor presses play.
- Search engines render pages like a visitor outside Europe and see the player, so `/sitemap-videos.xml` is now published (734 videos). Google's video indexing still takes time and is not guaranteed.
- The privacy policy (updated date 17 Dec 2026), the FAQ and the About page describe the new behaviour.

Tests in headless Chrome against the local build. Each test opened the page and read the `<video>` element inside the YouTube player to check that its time advanced:

| Case | Result |
|---|---|
| Click-to-play, before the change (Sydney Harbour, Venice Ca' Angeli) | played, first frame after about 8 s |
| Auto-start, Tokyo time zone (Sydney Harbour, Shibuya) | no button, iframe on load, playing muted, about 6.5 s |
| Europe/Berlin, Accept (Venice), then the next page (Palermo) | bar shown and button kept; after Accept, playing muted; next page auto-started |
| Europe/Paris, Reject (Busan) | no YouTube iframe; play button kept |

A sweep of one camera per country was started but could not finish, because the local preview server was stopped partway through. Only the six cameras above were tested. Lighthouse and Core Web Vitals were not measured.

## 6. Keyword-to-page map (new pages)

No search-volume figures are claimed. Search Console and keyword-tool data were not available in this session.

| Intended query family | Page |
|---|---|
| ライブカメラ 世界 / 世界のライブカメラ | `/ja/` |
| 日本 ライブカメラ, 都道府県 + ライブカメラ | `/ja/japan-live-cams/` |
| webcam in diretta mondo / webcam Italia live | `/it/`, `/it/italy-live-cams/` |
| webcams en direct monde / webcam France direct | `/fr/`, `/fr/france-live-cams/` |
| Live-Webcams weltweit / Webcam Deutschland live / Webcam Schweiz live | `/de/`, `/de/germany-live-cams/`, `/de/switzerland-live-cams/` |
| webcams en directo mundo / webcam España en directo | `/es/`, `/es/spain-live-cams/` |
| câmeras ao vivo mundo | `/pt-br/` |
| Sydney Harbour Bridge live camera | `/camera/sydney-harbour-mcmahons-point/` |

## 7. Tests and build

`npm run build` (data validation → Astro build → test-dist) on 17 Dec 2026: **All checks passed**. 1204 pages, 94,383 internal links, 1174 sitemap URLs, 30 noindex pages. New test-dist checks:
- valid `lang` on every page;
- `og:locale` matching `lang`;
- hreflang self-reference and `x-default`;
- every hreflang target exists, is indexable and declares the matching `lang`;
- reciprocal clusters;
- no hreflang on noindex pages;
- CJK-aware word counts.

Page sizes: homepage 325 KB (budget 330); translated pages 34–77 KB. Lighthouse and field Core Web Vitals were not measured in this session.

## 8. Deployment checklist and measurement

1. Run `npm run verify:youtube -- --write` with the API key, then `npm run build`.
2. Deploy. Then run `npm run check:live`.
3. In Search Console:
   - submit `https://globelivecams.com/sitemap.xml` again (the index now lists the language sitemaps);
   - use URL Inspection → Request indexing for `/ja/`, `/ja/japan-live-cams/`, `/it/italy-live-cams/`, `/fr/france-live-cams/`, `/de/` and `/camera/sydney-harbour-mcmahons-point/`;
   - after a few days, check Page indexing for the six language sitemaps.
4. Bing Webmaster Tools: resubmit the sitemap. `npm run indexnow` reports changed URLs to IndexNow engines (not Google). Run it only after approval.
5. Track for 10 days (Performance report, compare equal periods; data lags 2–3 days):
   - impressions and clicks by page for the 12 translated URLs, filtered by country (JP, IT, FR, DE, CH, ES, BR);
   - queries containing ライブカメラ, webcam, live cam;
   - indexed counts per sitemap.

## 9. Roadmap

- **30 days:** native review of the six languages; consent banner (CMP) and the video-player decision; YouTube Data API key for daily checks and discovery; Australia, Switzerland, Thailand and Spain discovery with the API (verify each stream as in section 4).
- **60 days:** translated city pages for the strongest clusters (for example Tokyo, Fuji Five Lakes and Venice), once they have enough cameras; Phase 2 languages (ko, zh-Hant, nl, th) only where there are home-market cameras; outreach drafts to tourism boards and resort operators (owner approval before sending).
- **90 days:** translated camera pages for the top 30–50 cameras by Search Console impressions; review Search Console results per language and stop or expand languages accordingly.

## Changed files

- `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/WorldMap.astro`
- `src/lib/data.ts`, `src/lib/sitemap.ts`, `src/lib/seo.ts`
- New: `src/i18n/locales.ts`, `src/i18n/routes.ts`, `src/components/i18n/` (3 files), `src/pages/{ja,es,it,fr,de,pt-br}/` (12 files)
- `scripts/verify-youtube.mjs`, `scripts/validate-data.mjs`, `scripts/test-dist.mjs`
- `src/data/cameras.json`, `src/data/cities.json`

Rollback: to remove one language, delete its folder in `src/pages/` **and** its entry in `LOCALES` (`src/i18n/locales.ts`). The hreflang registry, footer switcher and language sitemaps are built from `LOCALES`, so they disappear with it, and test-dist fails if hreflang ever points to a missing page. To restore the camera data, use the backups `pre-exp-cameras.json` and `pre-exp-cities.json` in the session scratchpad.

## Page speed follow-up (2026-12-17)

Owner report: clicking a country page sometimes takes 1 to 3 minutes. Not reproduced. Every measured page loaded in seconds, on the live site and on a local copy of this build.

Changes:
- Astro link prefetch for every internal link (`prefetchAll: true`, on hover, focus or touch), so the next page is usually already downloaded when it is clicked.
- Card thumbnails use YouTube's 320x180 `mqdefault` image, with the 480 px `hqdefault` offered by `srcset` to high-density screens (CameraCard, LocaleCameraCard, /cameras/ list). The player, og:image and video sitemap keep the larger images.
- The camera-page player auto-starts after the window `load` event instead of immediately.

Measured on a local gzip server with headless Chrome 159. Mobile is throttled to slow 4G with 4x CPU slowdown.

| Page | Desktop load / LCP | Mobile load / LCP |
|---|---|---|
| /japan-live-cams/ | 1.9 s / 0.65 s (thumbnails 239 KB, was 444 KB live) | 3.8 s / 2.2 s |
| /usa-live-cams/ | 0.46 s / 0.34 s | 5.5 s / 3.3 s |
| /italy-live-cams/ | 0.99 s / 0.31 s | 4.8 s / 3.2 s |
| /camera/sydney-harbour-mcmahons-point/ | 0.48 s / 0.42 s | 5.3 s / 3.6 s |
| / | 0.66 s / 0.30 s | 6.5 s / 2.1 s |

CLS is 0 to 0.004 on every page. The largest single file is Google Tag Manager's gtm.js (182 KB), which is kept as required.