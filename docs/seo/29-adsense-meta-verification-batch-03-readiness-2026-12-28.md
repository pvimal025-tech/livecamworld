# 29 — AdSense meta verification, batch 3, stream review, performance retest and readiness (2026-12-28)

Branch: `feature/adsense-seo-quality-recovery`. Not merged, not deployed. Ads stay off. No DNS, hosting, Search Console or AdSense setting was changed.

## 1. AdSense: ownership verification separated from advertising

### Google's supported methods

Google's AdSense help (support.google.com/adsense/answer/12169212) lists three ways to verify site ownership:
- the AdSense code snippet;
- the ads.txt snippet;
- the `google-adsense-account` meta tag.

The site already published the meta tag on every page and the authorised ads.txt line. Both are unchanged.

### Change (`src/config.ts` → `ADS.verification`, `src/lib/ads.ts` → `needsAdScript`)

- `verification: 'meta'` is now the default. **While `ADS.enabled` is false, no AdSense JavaScript loads anywhere.**
  - Build check: 0 of 1,315 pages load `adsbygoogle.js`.
  - All 1,315 carry `<meta name="google-adsense-account" content="ca-pub-9313716944053216">`.
- `verification: 'script'` is kept as a fallback, in case the AdSense account insists on the code snippet. While ads are off it now loads the snippet **on the homepage only**, still with no ad units.
- Advertising stays a separate switch (`enabled`, `slots`, `mode`). When ads are switched on, the script loads on eligible pages as before.
- Unchanged:
  - publisher ID `ca-pub-9313716944053216`;
  - ads.txt (`google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0`);
  - Google Tag Manager, GA4 (inside GTM) and the Consent Mode v2 defaults.
- New test in `scripts/test-dist.mjs`. It reads `ADS` from the config and fails the build if:
  - any page loads the AdSense script while ads are off, other than the homepage in `'script'` mode;
  - the homepage lacks the meta tag.

### What you should check in AdSense (read-only)

1. AdSense → **Sites** → globelivecams.com: the site should still show as verified. Google says ownership verification uses any one of the three methods, and the meta tag and ads.txt remain in place.
2. If AdSense ever asks again for the code snippet specifically:
   - set `verification: 'script'` and redeploy;
   - the snippet then appears on the homepage only.

Effect measured on the Marienplatz page, which loaded the script before this change: see section 4.

## 2. Content: batches 3 and 4 (30 cameras)

### Batch 3 (21 cameras)

File: `docs/seo/editorial/batch-03-2026-12-28.json`.

### Cameras

- Venice: Scalzi Bridge
- France: Roscoff lighthouse, Pointe du Raz
- Japan:
  - Kyoto Philosopher's Path, Nikko Shinkyo, Nagano Zenko-ji
  - Senso-ji Hozomon, Shibuya (FNN), Dotonbori (MBS)
  - Miyajima, Mount Moiwa, Hakone Mount Taikan
  - Akashi Kaikyo Bridge, Oishi Park (Kawaguchiko), Kanazawa Station
- London: Tower Bridge (Harpy), London Bridge (Golden Hinde)
- Nazaré, the National WWI Museum, Geneva (Les Corsaires) and Lucerne

### Sources

- Owners' stream descriptions.
- Official sources wherever they exist:
  - UNESCO;
  - Japan Tourism Agency and JNTO;
  - Senso-ji;
  - Sapporo, Nagano, Yamanashi, Kanagawa and Kanazawa tourism offices;
  - Tower Bridge;
  - the Golden Hinde and National Historic Ships UK;
  - Guinness World Records;
  - the National WWI Museum;
  - the City of Geneva and SIG;
  - Brittany's heritage inventory and the Roscoff tourist office.

### Left out on purpose

- Sendai Castle: its founding year is given as 1600, 1601 or 1602.
- Shinkyo: the crossing fee.
- Siddhivinayak: conflicting opening hours, so the camera was skipped.
- Shibuya: the 2,500–3,000 people per light change, an unmeasured estimate.
- Ca' Angeli: no independent source.

### Removed before applying

Lines that were my own assumptions rather than source statements:
- "busiest when trains arrive";
- "towed in by jet ski";
- "the YouTube stream is silent";
- "recovers on its own";
- "our daily check follows the change" (the daily check is not running yet).

### Batch 4 (9 cameras)

File: `docs/seo/editorial/batch-04-2026-12-28.json`.

Cameras:
- Tokyo Station Marunouchi, Kamakura Dankazura, Adachi Museum garden
- Sakurajima from Tarumizu, Odaiba Marine Park
- Swanage Bay
- Kruger Shalati (Skukuza), Ol Pejeta (Porini Rhino Camp)
- Alishan Fenqihu

Sources: Tokyo National Research Institute for Cultural Properties, JR East, the Japan Tourism Agency, Nippon.com, Kagoshima City, a Bulletin of Volcanology paper, JMA, JNTO, the official Odaiba guide, the British Geological Survey, the South West Coast Path, SANParks, Ol Pejeta Conservancy, and Taiwan's Alishan Forest Railway office.

Figures that sources disagreed on were left out:
- the Dankazura's length and tree count;
- Hachitama's height;
- the number of Kruger Shalati carriages;
- the length of Odaiba beach.

Skipped:
- the Philippine Eagle nest: no independent source for the wild-nest location;
- Weymouth, Tromsø, Aruba, Leutershausen, Fort William and Silvaplana: not reached yet.

### Totals

| Measure | Before this branch | After batch 2 | After batch 3 | After batch 4 |
|---|---|---|---|---|
| Cameras with sources | 0 | 52 | 73 | **82** |
| Cameras with viewing tips | 0 | 41 | 61 | **67** |
| Under 60 words | 218 | 165 | 144 | **135** |
| 90+ words | 72 | 110 | 129 | **135** |

**Priority cameras still to research: 79 of 161.** No word-count target was used: the 90-word line is only the ad-eligibility rule already in `cameraAdEligible`.

## 3. Offline, duplicate and unverified streams

### Duplicates

None. No two cameras share a YouTube video ID or a name (`validate-data`).

### Check run

- Command: `npm run verify:youtube -- --only <44 ids>`, keyless, using public pages and oEmbed.
- The 44 ids are the 22 cameras offline at the last check plus the 22 that were still unverified.
- Result: 21 live, 23 not live.

### Replaced (4)

Applied with `--write --accept-safe-replacements`, so only replacements that passed every rule: same channel, identical owner title, names the same place, live, embeddable, worldwide and no reuse ban.

| Camera | New video |
|---|---|
| Bournemouth Alum Chine Beach | Eo87nKNvfIQ |
| Tokyo Tsukiji / Minato skyline | mTwwPn2aNDQ |
| Hakodate Station front, camera 2 | h-QmoNoLWws |
| Marunuma Kogen Violet Course | ssElC7fQZYI |

The checker records the old video ID in each camera's notes.

### Still offline or removed (18): left for review, not changed

Video removed or made private:
- Shibuya (ANN)
- Matsumoto Castle
- Downtown Laramie
- Weston-super-Mare (Revo Kitchen)
- Naha Airport (NTV)

Offline with no candidate:
- Bali Kintamani
- Mount Washington Cog Railway
- Great Lakes bald eagle nest

Offline with a candidate the checker would **not** accept. Each needs a human look:
- Zocalo: no place name in the title.
- Nikko Shirane, Kenrokuen, Kansai Airport, Ishigaki 730 and Gifu-Hashima: no recorded owner title, or no place name.
- Kusatsu: a different car park.
- Koh Samui The Deck: a different beach club.
- Brodarica: a renamed multistream.
- Oarai: a news stream.
- Itami: the Kansai Airport stream.

These stay as they are. A camera that is not live is already left out of the ad-eligible set. Neither the site nor the checker swaps in any of the rejected candidates. They are listed in `docs/cameras/review-queue.json` (20 entries).

### Unverified

The 22 cameras still unverified at the last check were all included in this run. A camera that is not listed and not editorially reviewed stays out of the sitemaps (`cameraSearchEligible`).

## 4. Performance retest (Lighthouse 12, mobile, 3 interleaved runs per page, medians)

"Before" = the site before this branch (c5a5869). "After" = this build.

### How it was measured

- Local static builds, Lighthouse 12, Edge headless, simulated mobile throttling.
- Laptop on **battery**: benchmark index about 2,100–2,300, against about 3,300–3,700 on mains in doc 28.
  - Absolute numbers are therefore conservative.
  - Runs with a degraded benchmark (under 1,000) were discarded and repeated.
- Times Square comes from the first full set (`abg`); the other five pages come from the repeat set (`abh`) on the final build.

### Medians

| Page | Score before → after | LCP before → after | CLS before → after | TBT after | A11y after | SEO after | Best practices after |
|---|---|---|---|---|---|---|---|
| Munich Marienplatz | 81 → **97** | 2.75 → **2.41 s** | 0.269 → **0** | 105 ms | 100 | 100 | 93 |
| Times Square | 80 → **96** | 2.89 → **2.21 s** | 0.269 → **0** | 186 ms | 100 | 100 | 93 |
| Homepage | 75 → **92** | 4.66 → **2.57 s** | 0 → 0 | 244 ms | 97 | 100 | 100 |
| Country (/japan-live-cams/) | 93 → **99** | 2.49 → **1.31 s** | 0 → 0 | 124 ms | 100 | 100 | 96 |
| City (/japan-live-cams/tokyo/) | 90 → **98** | 2.92 → **2.13 s** | 0 → 0 | 97 ms | 100 | 100 | 100 |
| World Map | 74 → **97** | 3.97 → **1.67 s** | 0 → 0 | 184 ms | 100 | 100 | 100 |

### Fixes made in this round

- **Marienplatz:** no AdSense JavaScript, because of the meta-tag verification. TBT fell from 954 ms (throttled) to 105 ms.
- **World map:** cluster markers were `<a>` elements without an `href`, which failed Lighthouse "crawlable anchors" (SEO 92 on the map and the homepage).
  - Clusters, which only zoom, and markers drawn before the ids load are now plain SVG groups.
  - A single camera becomes a real link once its id is known.
  - SEO is now 100.
- **Listing pages:** the first camera card's image gets `fetchpriority="high"`. It is the LCP element on phones. City LCP went from 2.56 s to 2.13 s.

### Not met / limits

- **Homepage LCP is 2.57 s, just over 2.5 s.**
  - The LCP element is the intro paragraph, and the delay is render time on the throttled CPU.
  - On mains in doc 28 it measured 2.59 s.
  - It was not chased further: the remaining options are inlining CSS or cutting homepage content.
- Lab only. INP and real-user LCP/CLS need CrUX field data after deployment.
- The PageSpeed Insights API returned 429 (quota). It was not retried.

## 5. SEO, crawler access and Cloudflare

### Branch build

`npm run build`:
- 1,315 pages;
- 117,358 internal links;
- 1,310 sitemap URLs: all 200, indexable, self-canonical, no duplicates.

5 noindex pages, all intentional: search, favorites, multi-cam, 404 and sydney-harbour-visiontvaustralia. **No unintended noindex.**

Other checks:
- `tsc --noEmit`: pass.
- `test:maintenance`: pass.
- Route, editorial and privacy tests: pass.

### Live production (read-only)

- `check:live`: OK.
  - www → apex 301 redirects are correct.
  - 74 Search Console "Page with redirect" URLs checked.
  - 1,312 sitemap URLs checked.
- `check:sitemaps:live`: 11 sitemaps, 1,312 URLs, all 200, indexable, self-canonical.
  - The two extra URLs live are Skid Row and the noindexed Sydney camera, which this branch drops from the sitemap.
- Crawler access:
  - User agents tested: browser, Googlebot, Mediapartners-Google, AdsBot-Google and Google-InspectionTool.
  - Paths: /, a camera page, robots.txt, ads.txt, sitemap.xml, the privacy page and Skid Row.
  - All returned 200, with no Cloudflare challenge.
- robots.txt is `Allow: /` plus the sitemap.
- ads.txt is unchanged.

Cloudflare Free, the static build and Vercel as fallback are unchanged. There is no database and no paid service.

## 6. Privacy policy and maintenance

### Privacy policy

- New config `PRIVACY` in `src/config.ts`:
  - `confirmed: false`;
  - `analyticsRetention: '2 months'`;
  - `emailRetention: '12 months'`;
  - `owner: ''`.
- While `confirmed` is false, the policy shows **no retention period and no owner name**. The proposed wording is ready and appears as soon as you confirm. A new test in `scripts/test-routes.mjs` fails the build if retention or owner text appears before confirmation.
- Hosting text: Cloudflare serves the site, and Vercel is a fallback used only if we switch. This is current fact, so it stays.
- The advertising section now describes meta-tag and ads.txt verification, "No AdSense code runs". The old "AdSense code is loaded on some pages" text is gone, and the new test checks for it.

To publish the retention periods and owner name:
1. Confirm the owner name.
2. Set GA4 → Admin → Data collection and modification → **Data retention** to 2 months, and confirm it.
3. Confirm 12 months for emails.
4. Then set `confirmed: true` and `owner: '…'`.

### Maintenance

GitHub secret and least-privilege workflow permissions: unchanged from doc 28 (`docs/cameras/MAINTENANCE.md`).

## 7. Readiness report

### Ready (verified)

- Ownership verification via the meta tag on every page and the unchanged ads.txt.
- No AdSense JavaScript while ads are off.
- Crawlers are not blocked.
- Sitemaps, canonicals and redirects are clean.
- No unintended noindex.
- Mobile lab scores are 92–99 on all six test pages, with CLS 0.
- The YouTube player remains RMF-compliant. Nothing about playback changed in this round.

### Not ready / open

1. **Thin content:**
   - 135 cameras are still under 60 words.
   - 79 of the 161 priority cameras still need research.
   - This remains the biggest AdSense risk ("low-value content").
2. **Streams:** 18 cameras offline or removed need a human decision (section 3).
3. **Daily camera check:** still not running until the `YOUTUBE_API_KEY` secret is added (doc 28).
4. **Privacy:** owner name, GA4 2-month retention and 12-month email retention are not confirmed, so the policy does not show them.
5. **Homepage lab LCP:** 2.57 s. Field data is unknown.

No guarantee of indexing or AdSense approval. Not merged, not deployed. No review requested.
