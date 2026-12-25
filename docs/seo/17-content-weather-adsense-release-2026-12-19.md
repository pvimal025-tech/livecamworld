# Camera content, weather removal and release build — 2026-12-19

Follows [16-adsense-readiness-2026-12-18.md](16-adsense-readiness-2026-12-18.md). Nothing has been deployed. Ads stay switched off (`ADS.enabled: false`, `ADS.client: ''`).

## 1. Camera pages improved

| | Count |
|---|---|
| Camera records | 753 |
| Rewritten with researched text (`contentUpdatedAt: 2026-12-19`) | **518** |
| Left as they were (already 40+ words of text, or no evidence to write from) | 235 |
| All camera pages with a working location: new "Daylight" row (sunrise and sunset, calculated in the browser) | all 753 |

How the text was written:
- **Who it covers:** every live camera whose own text (description plus "What you can see") was under 40 words, whether verified or unverified.
- **Sources:**
  - the stream owner's own YouTube title and description, fetched for each camera;
  - Wikipedia extracts for the place;
  - well-established encyclopedic facts.
- **Attribution:** the owner's claims are attributed in the text ("the owner explains…"). Uncertain claims were cut during review (e.g. population figures, award claims, "largest" claims).
- **Length:** each description is about 70–110 words, plus 3–4 "What you can see" items. Median camera text is now **74 words**, up from below 40 for these pages.
- **Internal note:** each record's internal `notes` field says the text was rewritten and from which sources.
- **Backups:**
  - before the content work: `scratchpad/us/content/cameras.before.json`;
  - after the content work, before the YouTube status check: `cameras.after-content.json`.

**Not done:**
- No camera got a fixed 100–200-word text. Most streams have too little verifiable information for that without padding, so the rewrites stop at what the sources support.
- The 13 camera records still under 40 words are all offline. There was no live stream or owner text to verify from.

## 2. Advertising eligibility (internal rule, threshold unchanged at 40 words)

Counted in a preview build (`ADS_PREVIEW=1`, deleted afterwards):

| Page type | Eligible before (2026-12-18) | Eligible now | Not eligible now |
|---|---|---|---|
| Camera pages | 207 | **711** | 42 |
| City, category and continent pages | 75 | 75 | 304 (cities with fewer than 3 cameras) |
| Country pages and /cameras/ | 43 | 43 | 1 |
| Homepage | 1 | 1 | 0 |

**Pages still excluded from ads ("remaining low-value pages"):**
- **24 camera pages** are offline at the last check (2026-12-19). Ads come back automatically when a stream is live again at the next `verify:youtube` run.
- **18 camera pages** are noindex: unverified location or listing. They never carry ads.
- **304 city pages** have fewer than 3 cameras, so they stay below `ADS.minCityCameras`. They are indexable and useful, but too thin for ads.
- **No indexable, live camera page is under 40 words any more.**

Passing this internal rule does not mean Google will approve the site. That decision is Google's.

## 3. Weather removal

- **Removed:**
  - `SITE.weather` (Open-Meteo, non-commercial licence) from `src/config.ts`;
  - the weather fetch script and the WMO code table from the camera page;
  - the "Weather data by Open-Meteo.com" footer credit;
  - the weather paragraph in the privacy policy.
- **Kept:** local time, time zone, and a new "Daylight" row. The row is calculated in the browser from the camera's position with the standard sunrise equation, with no network request. It handles polar night and midnight sun. Checked: Kyoto on 19 December shows sunrise 7:00 and sunset 16:48.
- **Privacy policy:** new section "Local time and daylight", which says that no request is sent.
- **Verified:** the production build (1,250 HTML/JS files) contains no `open-meteo` string or request. The three remaining "weather data" strings are camera text about the City of Ellsworth's own on-screen weather overlay.
- **Free alternatives researched, not added.** Weather stays off.
  - [MET Norway / api.met.no](https://api.met.no/doc/TermsOfService):
    - free, commercial use allowed, CC BY 4.0;
    - needs attribution and an identifying User-Agent or Origin;
    - global coverage.
  - [US National Weather Service / api.weather.gov](https://www.weather.gov/documentation/services-web-api):
    - free for any purpose;
    - US only;
    - the NWS name and logo need permission.
  - If weather is ever wanted again, MET Norway is the one that fits all the conditions.

## 4. Ad placements

- **Unchanged and approved:** the 8 placements in [16 §2](16-adsense-readiness-2026-12-18.md).
- **Updated screenshots** (preview build, dashed boxes only exist there) are in [adsense-previews/2026-12-19/](adsense-previews/2026-12-19/):
  - home, Japan, Tokyo and beaches pages, desktop and mobile;
  - Amsterdam Dam Square and Kyoto Hanamikoji, both eligible;
  - Paris Sacré-Cœur, which is offline, so its boxes read "not eligible".
- **Measured in headless Chrome:**
  - every placement shows on desktop; the camera sidebar is hidden at 390px;
  - no horizontal overflow; CLS 0–0.007; 0 ad-network requests;
  - the YouTube player loads; the nearest ad box starts about 560px (desktop) or 2,400px (mobile) below the player.

## 5. Consent and Google's CMP

- The site's own consent bar only updates `analytics_storage`, and decides whether camera players auto-start. It never sets the ad signals (`ad_storage`, `ad_user_data`, `ad_personalization`).
- Ad signals default to *denied* in the EEA, UK and Switzerland. Google's Privacy & messaging message (certified, TCF) is the only thing that updates them there. Elsewhere they are granted only once ads are live.
- **Result:** no conflict between the two. Ads can't bypass Google's message. European visitors will see the site bar (statistics and YouTube) and Google's message (ads). This is allowed, and each controls its own purposes.
- **Owner step:** publish the European regulations message in AdSense ([16 §7](16-adsense-readiness-2026-12-18.md)).

## 6. SEO, GEO and AEO effect of the content

- **Visible text:** each rewritten page now names the operator, the exact viewpoint, the landmarks in view, the place's geographic context, and practical uses (traffic, snow, crowds, surf). This gives direct answers to "what can I see on the … live cam" and "where is the … camera".
- **Structured data:** the same description feeds the page's `VideoObject` JSON-LD.
- **Entities:** named landmarks, operators and places, cross-checked with Wikipedia. This helps search and AI systems tie each camera to the right place.
- **Freshness:** `contentUpdatedAt` updates each rewritten page's sitemap `lastmod` to 2026-12-19.
- **Not claimed:** none of this guarantees rankings, AI citations or indexing.

## 7. Build and test results (run 2026-12-19/20, all in the foreground except where noted)

- `npm run verify:youtube -- --write`:
  - 751 checked: 724 live, 27 not live, 2 could not be checked;
  - statuses were written to `cameras.json`, and `docs/cameras/review-queue.json` now lists 27 cameras;
  - 7 replacement-stream suggestions were **not** applied; one is clearly wrong (Bournemouth → Weston-super-Mare);
  - the run exceeded the tool's 10-minute foreground limit and finished in the background.
- `npx tsc --noEmit -p .`: pass. The project has no lint or `astro check` script.
- `npm run build` (validate-data → astro build → test-dist): **pass**.
  - 1,241 pages, 101,666 internal links, 1,211 sitemap URLs, 30 noindex pages;
  - "All checks passed", including the ad checks;
  - no ad code anywhere; `ads.txt` = `# No advertising partners yet.`
- **Mobile and accessibility probe** (320–768px; camera, category and city pages):
  - no overflow, viewport set, no text under 12px.
  - Already there before this work: related-camera text links are 19–21px tall, under the 24px WCAG 2.5.8 size. The spacing exception probably applies, but this was not checked in detail.
- **Performance** (local, mobile emulation):
  - homepage LCP 0.6s, CLS 0;
  - camera page LCP 2.7s (includes the auto-starting YouTube player), CLS 0.

## 8. Files changed on 2026-12-19

- `src/config.ts`: weather block removed.
- `src/components/Footer.astro`: weather credit removed.
- `src/pages/privacy-policy.astro`: weather section replaced by "Local time and daylight".
- `src/pages/camera/[id].astro`: weather row and script replaced by the Daylight row and its calculation.
- `src/data/cameras.json`: 518 records rewritten; availability statuses refreshed.
- `docs/cameras/review-queue.json`: rewritten by `verify:youtube`.
- `docs/seo/adsense-previews/2026-12-19/`: 14 screenshots.
- This report.

Also undeployed: everything since the 2026-12-17 live build, i.e. reports [12](12-worldwide-seo-i18n-2026-12-17.md) to [16](16-adsense-readiness-2026-12-18.md) and their files. The current `dist/` folder contains all of it.

## 9. Deployment (only after the owner confirms)

1. Deploy the project to Vercel the same way as the 2026-12-17 release. If Vercel builds from source, its build runs the same `npm run build` checks. If you upload a built folder, use the current `dist/`, and rebuild with `npm run build` first if anything changes.
2. After deploy, spot-check:
   - the homepage;
   - one camera page (Daylight row shown, no weather request);
   - `/ads.txt`;
   - `/sitemap-index.xml`.
3. Search Console: no change needed. The sitemap is the same URL.

## 10. Remaining AdSense steps (owner)

1. Put the real publisher ID in `ADS.client` (verification uses the meta tag; no ads load). Build and deploy. `ads.txt` then lists Google automatically.
2. In AdSense:
   - add the site;
   - verify it;
   - publish the European regulations message;
   - request review.
3. Wait for Google's decision. Approval is Google's, not this project's.
4. After approval:
   - create the 8 responsive units and paste their slot IDs into `ADS.slots`;
   - set `ADS.enabled: true`;
   - build, check the pages, deploy.
5. Run `npm run verify:youtube -- --write` before each deploy, so offline cameras drop out of ads.
