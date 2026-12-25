# AdSense readiness — 2026-12-18

Status: **implemented and built locally, not deployed. No publisher ID is set, so the built site contains no ad code at all.** AdSense approval has not been requested or granted.

## 1. Files changed

| File | Change |
|---|---|
| `src/config.ts` | `ADS` block: `enabled`, `client`, `verification` (meta/script), `mode` (manual/auto), `slots`, `placements`, `minCameraWords` (40), `minCityCameras` (3), with setup steps in the comment |
| `src/lib/ads.ts` (new) | Rules: `adsLive`, `needsAdScript`, `cameraAdEligible`, `placement`; preview mode only in `astro dev` or `ADS_PREVIEW=1` |
| `src/components/AdSlot.astro` | Responsive unit with an "Advertisement" label and reserved height (no layout shift); renders nothing without a live ad; dashed preview box only in preview mode |
| `src/layouts/BaseLayout.astro` | `ads` prop (default: not noindex); verification meta tag; AdSense script at most once per page; consent defaults for ad storage |
| `src/pages/camera/[id].astro` | Ads moved away from the player: one banner after the camera information, and one desktop-only rectangle under the country card; eligibility per camera |
| `src/pages/[country]/[city].astro` | `city` placement; ads only if indexable and ≥3 cameras |
| `src/pages/[country]/index.astro` | `country` placement; ads only if indexable |
| `src/pages/live-cams/[category].astro` | `category` placement; ads only if indexable |
| `src/pages/ads.txt.ts` | Google line only for a valid `ca-pub-` ID; otherwise "# No advertising partners yet." |
| `src/pages/privacy-policy.astro` | Advertising section (Google's required wording, opt-out link, EEA/UK/CH consent message, ads.txt) shown once a publisher ID is set |
| `scripts/test-dist.mjs` | New build checks: no preview boxes, script loaded at most once, no ads on noindex pages, every unit has a valid client and slot ID, camera-page ads only after the camera information, valid ads.txt |

Unchanged: the homepage, continent and all-cameras placements (`homeTop`, `homeMid`, `listing`) were already in place and use the same component.

## 2. Where to enter the IDs

- **Publisher ID:** `src/config.ts` → `ADS.client`, e.g. `'ca-pub-1234567890123456'` (AdSense → Account → Settings → Account information).
- **Slot IDs:** `src/config.ts` → `ADS.slots.<placement>` (AdSense → Ads → By ad unit → Display ads → Responsive → the `data-ad-slot` number).

| Placement | Where it appears | Suggested unit |
|---|---|---|
| `homeTop` | Homepage, below the hero | Responsive display |
| `homeMid` | Homepage, after the country listings | Responsive display |
| `listing` | Continent pages, /cameras/ | Responsive display |
| `country` | Country page, after the camera grid | Responsive display |
| `city` | City page, after the camera grid | Responsive display |
| `category` | Category page, after the guide | Responsive display |
| `cameraBelowPlayer` | Camera page, after "About this camera" (not beside the player) | Responsive display |
| `cameraSidebar` | Camera page, lower sidebar, desktop only | Display, rectangle |

A placement with an empty slot ID renders nothing. To turn one off without deleting its ID, set `ADS.placements.<name> = false`.

## 3. Verification

- **Meta tag (default):** setting `ADS.client` adds `<meta name="google-adsense-account" content="ca-pub-…">` to every page. It works even while `enabled` is false, and no ad code loads.
- **Script option:** if AdSense asks for its code snippet instead, set `verification: 'script'`. Eligible pages then load `adsbygoogle.js?client=…` once, with no ad units.
- **Tested with a dummy ID** (`ca-pub-0000000000000000`, in a throwaway build that was deleted afterwards; config restored, hash checked):
  - the meta tag was on all 1,241 pages;
  - the script loaded at most once per page, and never on noindex, search or 404 pages.

## 4. ads.txt

- **Now:** `/ads.txt` = `# No advertising partners yet.`
- **With the dummy ID:** `google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0`. The certification authority ID `f08c47fec0942fa0` is Google's standard one.
- A malformed ID never reaches the file, and the build fails on any unexpected line.

## 5. Placement screenshots (preview build, not production)

Saved in [adsense-previews/](adsense-previews/). The dashed boxes exist only in the preview build. Pages:
- homepage: `home-desktop.jpg`, `home-mobile.jpg`;
- country: `japan-*`;
- city: `japan-tokyo-*`;
- category: `live-cams-beaches-*`;
- camera: `camera-amsterdam-dam-square-*` (eligible) and `camera-ajaccio-corsica-*`, where the box reads "not eligible".

Measured in headless Chrome:
- every placement was visible at 1366px;
- at 390px the camera sidebar was hidden, as intended;
- no horizontal overflow;
- layout shift 0 to 0.003;
- 0 requests to ad networks;
- the YouTube player still loaded and auto-started;
- on camera pages, the nearest ad box starts about 560px below the player.

## 6. Which pages can carry ads (current data)

| Page type | Eligible | Not eligible |
|---|---|---|
| Camera pages | 207 | 546 |
| City, category and continent pages (two-folder URLs) | 75 | 304 (mostly cities with fewer than 3 cameras) |
| Country pages and /cameras/ (one-folder URLs with a placement) | 43 | 1 |
| Homepage | 1 | 0 |

Never eligible:
- noindex pages, search, 404;
- translated pages (no slots placed there);
- state pages (no slot placed yet).

**Camera rule:** indexable, embedding allowed, live at the last check, and **≥40 words of our own camera text** (description plus "What you can see"). This follows YouTube API Services Developer Policies III.G.1.d: a page with YouTube content can carry ads only if the non-YouTube content would justify them on its own.

This 40-word threshold is the owner's call (`ADS.minCameraWords`). Eligible verified, live camera pages at each threshold:

| Threshold | Eligible camera pages |
|---|---|
| 40 words (current) | 207 |
| 35 words | 350 |
| 30 words | 470 |
| 25 words | 593 |
| 20 words | 690 |

Writing longer researched descriptions (the thin-page batches) raises the count without lowering the bar.

## 7. Consent setup (in AdSense, by the owner)

1. AdSense → **Privacy & messaging → European regulations** → create a message (Google's certified, IAB TCF-integrated CMP, free). Choose the "Consent" or "Consent or manage options" layout, use the site's language, and link the privacy policy (`/privacy-policy/`).
2. Publish it for the EEA, UK and Switzerland before ads serve there. Without a certified CMP, Google serves only limited ads in those regions.
3. Optional: **US state regulations** message, if required.
4. The site's own consent bar stays. It controls analytics and the auto-started player.
   - Ad storage defaults to *denied* in the EEA, UK and Switzerland.
   - Elsewhere it is *granted* only once ads are live. While ads are off, every ad signal stays denied.

## 8. Approval-readiness findings

- **Good:**
  - original explanatory text: homepage 1,065 words; state and category guides; camera-page median 195 unique words;
  - privacy, terms, about, contact and removal policy pages exist;
  - no broken internal links; sitemap consistent;
  - mobile-friendly; fast pages.
- **Risk, YouTube content:** most pages show third-party YouTube streams. Reviewers may judge camera pages with only a short description as "low-value content". The eligibility rule keeps ads off those, but approval is judged on the whole site.
  - Longer researched descriptions are the main lever.
- **Risk, weather feature:** the free Open-Meteo API (`SITE.weather`) is for non-commercial use only. Before ads go live, either buy an Open-Meteo plan (`apiKey`) or set `weather.enabled: false`.
- **Player rules:**
  - auto-start stays, per the owner's decision;
  - ads are never placed on, over or beside the player (policy III.G.1.c);
  - attribution to the stream owner stays on every camera page.
- **Not deployed:** Google can only verify the site after the new build is live.

## 9. Build and test results (run 2026-12-18)

- `npx tsc --noEmit`: pass. There is no lint or `astro check` script in the project, so none was run.
- `npm run build` (validate:data → astro build → test:dist): **pass**.
  - 1,241 pages, 101,594 internal links, 1,211 sitemap URLs, 30 noindex pages;
  - "All checks passed", including the new ad checks.
- Production build: no `adsbygoogle`, preview box or AdSense meta tag anywhere.

## 10. Steps to enable live ads (after owner approval)

1. Put the publisher ID in `ADS.client`, build, deploy. The meta tag and ads.txt go live.
2. In AdSense, add the site and request review. Publish the European regulations message.
3. Wait for Google's decision. Approval is Google's, not this project's.
4. After approval, create the ad units and paste their slot IDs into `ADS.slots`.
5. Set `ADS.enabled: true`. Resolve the Open-Meteo licence (section 8). Build, check the pages, deploy.
6. Keep `mode: 'manual'`. If you ever switch to Auto ads, leave the manual slots empty and turn off overlays, vignettes and anchor ads near players in AdSense.

## 11. Dashboard actions left for the owner

- AdSense: add the site; verify it with the meta tag; let ads.txt be checked (it can take a few days after deploy); request review.
- Privacy & messaging: publish the European regulations message.
- After approval: create the 8 responsive units above; leave Auto ads off (or only Auto ads, never both).
- Search Console: no change needed.

Sources:
- [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies) (III.G.1.c, III.G.1.d);
- [AdSense: CMP requirement in the EEA, UK and Switzerland](https://support.google.com/adsense/answer/13554116);
- [AdSense: European regulations message](https://support.google.com/adsense/answer/13554020);
- [Google's ads.txt guidance](https://support.google.com/adsense/answer/12171612).
