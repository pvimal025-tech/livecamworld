# 28 — Batch 2, daylight indicator, mobile previews, crawler and AdSense checks, readiness report (2026-12-28)

Branch: `feature/adsense-seo-quality-recovery`. Not merged, not deployed. Ads stay off (`ADS.enabled` false).
No DNS, hosting, Search Console or AdSense setting was changed.

## 1. Content: batch 2 (23 cameras)

File: `docs/seo/editorial/batch-02-2026-12-28.json`, applied with `npm run apply:editorial`.

### Cameras chosen

The cameras were chosen from the priority queue: live streams at well-known places, where credible sources exist.

- Matsumoto Castle (Kuromon), Hiroshima Hondori
- Arthur's Seat, Ponte delle Guglie, Monte Mario
- Cannes Boulevard du Midi, Flight 93 Tower of Voices
- Fushimi Inari, Kiyomizu-zaka, Sakurajima (MBC)
- Lyme Regis, Teatro La Fenice, Warnemünde
- Reykjanes Cam B, Lake Yamanaka, Marienplatz
- San Francisco from Treasure Island, CN Tower
- Arashiyama bamboo path, Lulworth Cove, Etna South
- Tokyo Tower, Western Wall

### Sources and rules

Sources are official or primary wherever they exist:
- Japan Tourism Agency multilingual commentary, JNTO, UNESCO, the Smithsonian Global Volcanism Program, the Icelandic Met Office and an EGU abstract;
- Historic Environment Scotland and the British Geological Survey, the National Park Service and the California Office of Historic Preservation;
- Dorset Council's historic environment record and the Lyme Regis Museum;
- the La Fenice theatre's own history, the cities of Cannes and Munich, and Rome's tourism office;
- the Western Wall Heritage Foundation, the Canadian Encyclopedia and the Government of Japan's *Highlighting Japan*.

Rules applied:
- Where sources disagreed, the disputed detail was left out. Examples:
  - the date of the Guglie Bridge spires;
  - the exact altitude of Rifugio Sapienza;
  - the Hondori tram routes;
  - Sakurajima's current alert level, which visitors are sent to the JMA to check.
- Tips that were my own assumptions were removed before applying ("a tram within a few minutes", "busiest at rush hour", "audiences gather before the curtain").

### Skipped, and why

- **`mara-river-main-crossing`:** the only crossing-season sources found were commercial safari operators.
- **`tokyo-asakusa-sumida-river-skytree`:** no independent source beyond the boat house itself.
- **`tokyo-nishi-azabu-roppongi`:** still skipped from batch 1, for lack of sources.

### Word counts

Words counted per listed camera across description, what you can see and viewing tips:

| | Before this branch (c5a5869) | After batch 1 (8a09c4f) | After batch 2 |
|---|---|---|---|
| Cameras with sources | 0 | 29 | **52** |
| Cameras with viewing tips | 0 | 18 | **41** |
| Under 60 words | 218 | 188 | **165** |
| 60–89 words | 500 | 513 | 514 |
| 90+ words | 72 | 88 | **110** |
| Median | 75 | 76 | 77 |

Batch 2 pages now have 83–151 words of camera-specific text (median 122).

**109 priority cameras remain.**

## 2. New frontend feature: light or dark at the camera now

- Camera details (`src/pages/camera/[id].astro`) already showed the local time and today's sunrise and sunset, calculated in the browser.
- A second line now says **"Daylight now · sunset in 2 h 10 min"** or **"Dark now · sunrise in 4 h 47 min"**, and updates every minute.
  - It explains a black picture before anyone takes the camera for broken.
  - It gives the best time to watch from real astronomy, not generic advice.
- It uses no request, no third-party data and no backend. The privacy policy's "Local time and daylight" section says so.
- The row is now `invisible` (space kept) instead of `hidden` until it is calculated. This **removed the small desktop layout shift** that was there before (CLS 0.0019 → 0.0000).
- Checked in headless Edge for Munich at 3:16 AM local time: "Sunrise 8:03 AM · Sunset 4:26 PM / Dark now · sunrise in 4 h 47 min".

Local time, sunrise and sunset, nearby cameras, the map and stream facts were already on every page, so they were not duplicated. Landmarks are written only where a source supports them (batch text).

## 3. Mobile preview images

Phones up to 480 px wide (portrait) now get YouTube's `hqdefault.jpg` (480 px) instead of `sddefault.webp` (640 px).

| Sample video | sddefault.webp | hqdefault.jpg |
|---|---|---|
| Times Square | 77 KB | 32 KB |
| Matsumoto | 55 KB | 45 KB |
| Marienplatz | 36 KB | 13 KB |
| Arthur's Seat | 54 KB | 23 KB |

- `hqdefault` exists for every video and was already the final fallback, so it adds no risk of a broken image.
- Side-by-side screenshots at 2.6× phone density showed no visible quality difference worth the extra bytes.
- The rule is the same for every phone. There is no device-specific or test-specific branch.
- Tablets and desktops keep `sddefault`/`maxresdefault`.
- Verified in Edge at 412 px: one 14 KB image request on the Marienplatz page (was 36 KB), and autoplay still starts once the player is more than half visible.

## 4. Before and after performance (Lighthouse 12, interleaved, same machine, on mains power)

"Before" = the site before this branch (c5a5869). "After" = this build. Medians of 3 runs (2 for desktop).

| Page | Version | Score | LCP | FCP | TBT | CLS | Accessibility | SEO |
|---|---|---|---|---|---|---|---|---|
| Times Square North camera, mobile | before | 79 | 3.02 s | 1.82 s | 50 ms | **0.269** | 97 | 100 |
| Times Square North camera, mobile | after | **98** | **2.28 s** | 1.36 s | 33 ms | **0.000** | 97 | 100 |
| Times Square North camera, desktop | before | 78 | 1.38 s | 0.46 s | 0 ms | **0.372** | 97 | 100 |
| Times Square North camera, desktop | after | **97** | 1.23 s | 0.32 s | 0 ms | **0.000** | 97 | 100 |
| Homepage, mobile | before | 93 | 2.74 s | 2.27 s | 63 ms | 0.000 | 94 | 92 |
| Homepage, mobile | after | **96** | 2.59 s | 1.60 s | 60 ms | 0.000 | 94 | 92 |
| Marienplatz camera, mobile (6 runs) | before | 81 | 2.74 s | 1.96 s | 36–45 ms | **0.269** | 97 | 100 |
| Marienplatz camera, mobile (6 runs) | after | 82–83 | 3.27–4.76 s | 1.36 s | 96–98 ms | **0.000** | 97 | 100 |

All runs had a benchmark index of about 3,300–3,700 (mains power), so they are comparable.

### What the numbers show

- **CLS is fixed everywhere.** 0.27 on mobile and 0.37 on desktop camera pages before; 0.000 after. The player-reveal fix (doc 27) does this.
- **The Times Square camera page meets every lab target**: score 98 on mobile, LCP 2.28 s, CLS 0, TBT 33 ms.
- **Homepage**: score 93 → 96; LCP 2.74 s → 2.59 s, still about 0.1 s over 2.5 s.
- **The Marienplatz page got slower in the lab, and the cause is AdSense, not the image.**
  - Batch 2 lifted this page over the 90-word bar, so it is now eligible for ads.
  - While AdSense runs in verification mode (`ADS.verification = 'script'`), every eligible page loads `adsbygoogle.js`.
  - With no ad units, that script still makes 6 requests to Google's ad servers (doubleclick, adtrafficquality).
  - On this page it added about 60 ms of main-thread work, slowed the simulated LCP, and cost 18 best-practices points (third-party cookies).
  - The "before" build did not load AdSense on this page; Times Square is still not eligible and loads none.
  - YouTube's image server was also slow for this one video during testing: 250–1,100 ms for every preview size, against a steady 260–300 ms for the other four videos measured.
- **Decision for you**:
  - (a) Keep it as it is. AdSense will add this cost to every eligible page once ads run anyway.
  - (b) While ads are off, load the verification script on the homepage only. Site verification needs the code on the site, not on every page.
  - Not changed without your approval.

Notes:
- These are lab measurements on a laptop.
- **INP cannot be measured in the lab.** Total Blocking Time is the lab stand-in. Real INP needs field data (Chrome UX Report).
- The PageSpeed Insights API refused keyless requests ("Queries per day" quota exceeded). It was not retried or worked around.
- To see real Core Web Vitals including INP, use Search Console → Core Web Vitals, or pagespeed.web.dev for `globelivecams.com`. That data covers production (`main`), not this branch, until it is deployed.

## 5. Production checks (read-only, 2026-12-28)

- `npm run check:sitemaps:live`: **11 sitemaps, 1,312 unique URLs, all HTTP 200, indexable, self-canonical, no duplicates.**
  - The branch build has 1,310. Exactly two URLs are in production but not in the branch, both on purpose:
    - `/camera/los-angeles-skid-row-cam-1/`: removed, 404 (doc 27);
    - `/camera/sydney-harbour-visiontvaustralia/`: unverified duplicate, noindex (doc 26).
  - No URL is in the branch that is not already live.
- Crawler access, tested with five user agents (desktop browser, Googlebot smartphone, Mediapartners-Google, AdsBot-Google, Google-InspectionTool):
  - Pages tested: `/`, a camera page, `/robots.txt`, `/ads.txt`, `/sitemap.xml` and `/privacy-policy/`.
  - All returned **200**, with no Cloudflare challenge (`cf-mitigated`), no `X-Robots-Tag` and no challenge page.
  - The site is served by Cloudflare (`server: cloudflare`).
- Limits of this test:
  - My requests come from a non-Google IP address, so they show that **no user-agent rule blocks these crawlers**. They cannot prove what Cloudflare does for Google's own IP addresses.
  - Cloudflare treats verified Google crawlers as "verified bots" and does not challenge them unless a custom rule says so.
- Owner checks in the Cloudflare dashboard (read-only, nothing to change unless something shows):
  1. **Security → Events**, filtered on the last 7 days: any blocked or challenged request whose user agent contains `Googlebot`, `Mediapartners-Google` or `AdsBot-Google`.
  2. **Security → WAF → Custom rules / Rate limiting rules**: no rule that blocks or challenges by country, ASN or user agent in a way that could hit Google (ASN 15169).
  3. **Security → Bots**: if *Bot Fight Mode* is on, it exempts verified bots. Leave it as it is unless the events log shows Google being challenged.
  4. Search Console → URL Inspection → **Test live URL** on the homepage and one camera page. "Page fetch: Successful" confirms access from Google's side.
- `robots.txt`: `User-agent: *` / `Allow: /` plus the sitemap. Nothing is disallowed.
- `ads.txt`: `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0`. This matches the `ca-pub-9313716944053216` client in the AdSense script.
- AdSense:
  - The verification script `adsbygoogle.js?client=ca-pub-9313716944053216` is on the page.
  - There are **no ad units** (`<ins class="adsbygoogle">`: 0).
  - `ADS.enabled` is false.
- Consent Mode v2 defaults are present before any Google tag:
  - analytics is denied in the EEA/UK/CH until consent;
  - advertising storage is denied for everyone while ads are off.
- GTM (with GA4 inside it) is present. Search Console verification is by DNS TXT record (unchanged).

## 6. Accessibility

- Lighthouse accessibility: **97** before and after on the camera page.
- The only failure was colour contrast on the "Twemoji" credit link in the footer. It was dark link colour on the dark footer, and it was there before this branch.
- **Fixed**: the link is now light text with an underline.
- Best-practices deductions are outside our code:
  - the AdSense script refuses `127.0.0.1` with a 403 (local testing only);
  - Chrome logs cookie notices from YouTube's own embedded player.

## 7. Privacy policy (prepared, needs your confirmation)

Changed on this branch, as you proposed:
- Contact emails are kept up to **12 months** after the conversation ends, then deleted, or sooner on request.
- Google Analytics keeps user-level and event-level data for **2 months**. After that only aggregated reports remain.
  - **Check that GA4 → Admin → Data collection and modification → Data retention is set to "2 months"**, so the policy is true.
- Hosting: **Cloudflare** serves the site. **Vercel** is a fallback that serves it only if we switch. We have no server or database of our own, and we link both companies' privacy policies for how long they keep logs.
- The daylight line is listed under "Local time and daylight".

**Still missing: the owner's name** (person or business) for the policy and the About page. Nothing about the owner is published until you provide it.

## 8. GitHub Actions secret (least privilege)

`docs/cameras/MAINTENANCE.md` → "Daily check on GitHub Actions" now says:

1. Create a **new** key used only for this workflow.
   - API restriction: **YouTube Data API v3 only**.
   - Application restriction: None, because runners have changing IP addresses.
   - Optional: lower the daily quota to about 1,000 units, against about 16 per run.
   - The key reads public data only. It gives no access to the channel, account or billing.
2. Add it as the repository secret `YOUTUBE_API_KEY`. Stricter option: an Environment limited to `main`.
3. Workflow permissions: **leave the repository default read-only**. Tick only "Allow GitHub Actions to create and approve pull requests".
   - The workflow's own `permissions:` block grants just `contents: write` (its branch) and `pull-requests: write` (its PR).
   - It never approves or merges anything. (This corrects doc 27, which said "Read and write permissions".)
4. Run the workflow once by hand and expect a pull request or "No data change."

## 9. Tests run after this batch

- `npm run build`, which runs every test in this order:
  1. validate-data
  2. test-indexing
  3. test-camera-check
  4. astro build
  5. test-dist (1,315 pages, 117,370 internal links, 5 intentional noindex pages)
  6. test-routes (including the new small-phone preview checks)
  7. check-sitemaps (1,310 URLs)
  8. test-seo-editorial (789 unique titles and descriptions)
- `tsc --noEmit`
- Layout shift traces, mobile and desktop
- Lighthouse performance, accessibility, SEO and best practices
- Live sitemap, crawler, ads.txt and consent checks

All passed (Lighthouse figures above).

## 10. AdSense readiness (evidence, not a prediction)

Google decides approval. Nothing here guarantees approval or indexing.

### Passed

| Check | Evidence |
|---|---|
| Crawler access | Googlebot, Mediapartners-Google, AdsBot-Google and Google-InspectionTool user agents all get 200, with no Cloudflare challenge; robots.txt allows everything. |
| Production sitemaps | 1,312 URLs: all 200, indexable and self-canonical. |
| Branch sitemaps | 1,310 URLs; only the two intentional removals differ from production. |
| Intentional noindex | 5 pages: search, favourites, multi-cam, 404, and the unverified Sydney Harbour duplicate. |
| ads.txt | Matches the publisher ID in the AdSense script. |
| Ads off | No ad units anywhere; `ADS.enabled` false. |
| Consent Mode v2 | Defaults set before any Google tag. |
| Privacy policy | Describes analytics, AdSense verification, YouTube, hosting and retention. Owner name pending. |
| YouTube terms | Player shown before playback; autoplay only when more than half visible, muted and consent-gated; no overlays; attribution and the "Watch on YouTube" link unchanged. |
| Layout stability | CLS 0.000 on camera pages (mobile and desktop) and the homepage. |
| Accessibility | Lighthouse 94–97. The one failing contrast item is fixed. |
| Build and tests | Full test suite and TypeScript pass. |

### Remaining problems

1. **Thin content is still the biggest risk.** 165 of 789 camera pages have under 60 words of their own text. 514 have 60–89. Only 110 have 90+. 109 priority cameras remain to be researched. This was the original rejection reason, and it is not solved yet.
2. **Homepage mobile LCP**: 2.59 s in the lab, just over 2.5 s.
3. **AdSense script cost on eligible pages**: see the decision in section 4.
4. **Field data (INP, real LCP)**: not available to me. It needs Search Console's Core Web Vitals report or pagespeed.web.dev.
5. **Owner name** for the privacy policy and About page, and confirmation that GA4 retention is set to 2 months.
6. **Daily camera check** still needs the owner to add the `YOUTUBE_API_KEY` secret and tick the pull request permission.

### Recommendation

Do not request an AdSense review yet. First:
- deploy this branch after your approval;
- research at least two more batches of the most-visited cameras;
- give Search Console a few weeks to recrawl.

Then re-run this checklist.
