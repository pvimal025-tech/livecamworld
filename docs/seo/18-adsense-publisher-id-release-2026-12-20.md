# AdSense publisher ID and release build — 2026-12-20

Follows [17-content-weather-adsense-release-2026-12-19.md](17-content-weather-adsense-release-2026-12-19.md).

## Status

- **Built and tested locally:** yes.
- **Deployed:** **no.** The Vercel CLI on this computer is logged out, and the folder is not linked to a Vercel project, so there was no way to deploy without the owner's own login (see "Deploy" below).
- **Live ads:** off. `ADS.enabled: false`, all 8 slot IDs empty, no ad units in any page.

## Changes

1. **Publisher ID:** `src/config.ts` → `ADS.client: 'ca-pub-9313716944053216'`.
2. **Verification:** `ADS.verification: 'script'`, the AdSense code-snippet method the owner was given.
   - Every page (1,241 of 1,241) has `<meta name="google-adsense-account" content="ca-pub-9313716944053216">`, so the meta-tag method works too.
   - The exact snippet (`adsbygoogle.js?client=ca-pub-9313716944053216`, async, crossorigin) is on the 895 eligible pages, including the homepage.
   - It is never on the 30 noindex pages, search or 404, and never twice on a page.
   - The snippet loads no ad units.
   - **Keep Auto ads OFF in AdSense.** With the script on the page, Auto ads could place ads after approval without any site change.
3. **ads.txt:** generated from the ID:
   `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0`
4. **Tap targets (WCAG 2.2 AA, 2.5.8), now at least 24px:**
   - the camera-page sidebar links ("All … live cams →", "More … →");
   - the footer logo link;
   - the city page's "All … cameras →";
   - the homepage's "All types →" and state-group country links;
   - the /cities/ country headings;
   - short city links site-wide (`min-w-6`; the "Fuji" link was 22px wide).
   - Not changed:
     - camera-card titles are stretched links (the whole card is the target), so they were false positives;
     - links inside sentences (statistics list, state-page intro) fall under the inline exception.
   - The probe now ignores stretched links.
   - Pages probed at 320–768px, with 0 small targets and no overflow:
     - home, /ja/, /ja/japan-live-cams/;
     - /japan-live-cams/, /japan-live-cams/tokyo/, /usa-live-cams/;
     - /live-cams/, /live-cams/beaches/;
     - /cities/, /countries/europe/;
     - two camera pages.
5. **Replacement streams.** The YouTube check suggested 9, not 7 as reported earlier. All 7 accepted ones come from the same channel, with the same title and place, and are live and embeddable. Applied (old ID → new ID):
   - weston-super-mare-revo-kitchen (`vzKmDNWKEOI` → `4uxd4SFnLKU`);
   - london-notting-hill-gate-station (`PG_o_ENLQVQ` → `4-ohS5jjboU`);
   - mumbai-siddhivinayak-temple (`OPGGdDgP0QY` → `PsCvbCXiF3I`, the temple trust's own channel);
   - sapporo-chuo-ward-intersection (`yTfxc1b4FaU` → `g_tmqk4BvGo`);
   - snake-river-brewing-jackson (`p2JxnMjLe78` → `mFB0Qopptlg`);
   - south-fork-snake-river-palisades-creek (`8nyl-cf5ww8` → `kmkH60um3YM`);
   - valdez-city-cameras (`xif_fPgkZ6Y` → `6WRsoxYDOC0`, the City of Valdez channel).
   - **Rejected:**
     - bournemouth-alum-chine-beach: the suggestion is the Weston-super-Mare stream, the wrong town;
     - koh-samui-bang-rak-the-deck: the suggestion is a Lamai beach club, the wrong beach.
   - Both stay offline and in `docs/cameras/review-queue.json` (now 20 entries).
6. **Consent and Google's certified CMP:**
   - Google Consent Mode defaults are set at the very top of `<head>`, before the AdSense script.
   - While ads are off, all ad signals (`ad_storage`, `ad_user_data`, `ad_personalization`) are *denied* everywhere.
   - When ads are on, they stay denied in the EEA, UK and Switzerland until Google's Privacy & messaging message grants them.
   - The site's own bar only sets `analytics_storage` and player auto-start, so it can't override or bypass Google's message.
   - No Content-Security-Policy header blocks Google's scripts.

## Tests (run 2026-12-20, all in the foreground)

- `npx tsc --noEmit -p .`: pass.
- `npm run build` (validate-data → astro build → test-dist):
  - **All checks passed**;
  - 1,241 pages, 101,646 internal links, 1,211 sitemap URLs, 30 noindex pages;
  - the ad checks passed: valid `ca-pub` ID, script at most once per page, never on noindex pages, valid ads.txt.
- Ad scan of `dist/`: meta 1,241, script 895, ad units 0, preview boxes 0.
- **Performance, mobile, local:**
  - The AdSense script adds about 285 KB and 9 requests per eligible page.
  - Homepage LCP 0.86s, camera page 2.12s; CLS 0 on both.
  - Pages finish loading later than before: about 3.0–3.3s, up from 1.2–2.7s.
  - This is the cost of the code-snippet method. If AdSense verifies the site with the meta tag instead, setting `verification: 'meta'` removes it. Google asks for the code to stay on the site during review, so keep it until approval.

## Deploy (owner)

Vercel builds this project from source with `npm run build` (see `vercel.json`), so either way below runs the same checks.

- **Your usual way:** deploy this folder to the existing production project as you did for the 2026-12-17 release.
- **With the CLI**, in `d:\Projects\livecamworld`:
  1. `npx vercel login`, then approve in the browser;
  2. `npx vercel link`, and choose the existing GlobeLiveCams project; don't create a new one;
  3. `npx vercel --prod`.

## After the deploy, check

- `https://globelivecams.com/` returns 200, and the page source contains `google-adsense-account" content="ca-pub-9313716944053216"` and the `adsbygoogle.js?client=ca-pub-9313716944053216` script.
- `https://globelivecams.com/ads.txt` = `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0`.
- `/sitemap.xml` (or `/sitemap-index.xml`) and `/robots.txt` load.
- A camera page plays the stream, and no ad boxes or placeholders appear anywhere.
- `/ja/` and other language pages load with their hreflang links.

## Remaining AdSense steps (owner)

1. After the deploy: AdSense → Sites → globelivecams.com → **Verify**. Use the same method you picked; both the snippet and the meta tag are live.
2. **ads.txt** status in AdSense can show "Not found" for a few days, until Google recrawls.
3. **Privacy & messaging → European regulations:** create and publish the consent message. Language English; link `https://globelivecams.com/privacy-policy/`.
4. **Request review.** Review usually takes days to a few weeks, and the decision is Google's.
5. **Auto ads:** keep them off.
6. **After approval:** create 8 responsive display units and send the slot IDs. They then go into `ADS.slots`, with `ADS.enabled: true`, followed by a rebuild and your approval to deploy.
