# AdSense fixes: what changed and why

Branch `feature/adsense-seo-quality-recovery`. Nothing is deployed, ads are off, and no review has been requested. Earlier commits on this branch are described in `docs/seo/25`–`29`. Their key items are summarised in the last section.

## This round (2026-12-29)

### 1. Ads are opt-in, never the default

- **Files:** `src/layouts/BaseLayout.astro`
- **Before:** `ads = !noindex`, so every indexable page was ad-eligible. That included the homepage, map, statistics, sitemap, about, contact and terms.
- **After:** `ads` defaults to `false`. A noindex page can never be eligible. The `<body>` carries `data-ad-eligible="1"` only on eligible pages, so tests can check it.
- **Why:** Publisher Policies 11112688 says no ads on navigation or behavioural screens. Programme policies 48182 say no ads on non-content pages.

### 2. Listing pages carry no ads

- **Files:** `src/lib/ads.ts` (`listingAdEligible`), `src/pages/[country]/index.astro`, `[country]/[city].astro`, `live-cams/[category].astro`
- **Before:** any country page with a verified camera, any city with 2+ cameras, and any category with 3+ verified cameras could carry ads.
- **After:** one central rule, `listingAdEligible() → false`, with the reasoning written in the code.
- **Why:** these pages are lists of links to camera pages, which is navigation.

### 3. Camera ads need editorial review

- **Files:** `src/lib/ads.ts` (`cameraAdEligible`)
- **Before:** indexable, verified, embeddable, live, checked within 7 days, and 90+ words.
- **After:** all of that, plus `editorialReviewedAt` set and at least one independent source besides the owner's stream page. The comment states that the word floor is only a guard; review and sources are the quality gate.
- **Why:** 11190248 forbids ads on embedded content "without additional commentary, curation, or otherwise adding value".
- **Result:** 55 camera pages are eligible: reviewed pages that were live at a recent check.

### 4. Build test for ad eligibility

- **Files:** `scripts/test-dist.mjs`
- **Rule:** the build fails if:
  - any non-camera page is ad-eligible;
  - an eligible camera page has no Sources section;
  - a noindex page is eligible;
  - any page has ad code without being eligible.
- **Output:** the build prints the count of eligible pages: `Checked 1316 pages … 55 ad-eligible pages (reviewed camera pages only)`.

### 5. Editorial policy, sources and attribution page

- **Files:** `src/pages/editorial-policy.astro` (new), `src/lib/sitemap.ts`, `src/components/Footer.astro`
- **Contents:** where video comes from (YouTube player only; nothing downloaded, proxied or rehosted), the embed-permission rule, owner credit, how streams and locations are checked, how descriptions are written, what is not listed, how advertising relates to editorial decisions, and corrections.
- **Counts:** the numbers of reviewed and verified cameras are computed from the data at build time, not typed in.
- **Why:** transparency about curation and added value. Mandatory for nothing, but it supports trust.

### 6. About page accuracy

- **Files:** `src/pages/about.astro`
- **Before:** "a person on our team has confirmed".
- **After:** "we have confirmed".
- **Why:** the earlier wording could not be supported.

## Earlier on this branch (evidence in docs/seo/25–29)

| Change | Files | Evidence |
|---|---|---|
| Meta-tag ownership verification; no AdSense JS while ads are off | `src/config.ts`, `src/lib/ads.ts`, `BaseLayout.astro` | 0 of 1,316 pages load `adsbygoogle.js`; the meta tag is on every page |
| Privacy retention and owner text hidden until the owner confirms | `privacy-policy.astro`, `config.ts` (`PRIVACY`) | `test-routes` section 7 |
| 103 cameras rewritten from owner descriptions plus independent sources, in 4 batches | `docs/seo/editorial/batch-0*.json`, `scripts/apply-editorial.mjs` | Sources listed on each page |
| 4 dead streams replaced by same-channel, same-title streams; 18 in the review queue | `verify-youtube.mjs`, `docs/cameras/review-queue.json` | Doc 29 §3 |
| Skid Row camera removed (invasive) | `cameras.json` (`listed: false`) | Live 404 |
| YouTube player is RMF-compliant: autoplay only when more than 50% visible, at most one, no overlays | `YouTubePlayer.astro` | Doc 27 |
| CLS 0.269 → 0; LCP and score improvements; WebP previews; map anchors fixed; first card image at high fetch priority | various | Doc 29 §4, Lighthouse medians |

## Phase 3 (2026-12-29)

- **Evidence-based ad standard.** `src/lib/quality.ts` replaces the 90-word, two-source, three-item and tip counts. A tip is required nowhere, because requiring one rewards invented advice. A page needs one of:
  - two independent websites; or
  - one authoritative primary source.
  The ads, test-dist and the inventory audit all use the same module.
- **Revo Kitchen removal.** `listed: false` and `redirectTo`, with 301s in `public/_redirects` and both `vercel.json` files. test-dist checks that they agree and that there are no chains. Verified on the local Cloudflare runtime.
- **Editorial batches 10–14:** 67 cameras. Each fact comes from the owner's page or a page actually read; unsourced earlier claims were removed.
- **Search Console queue:** `npm run gsc:priority -- Pages.csv`. Runs locally, needs no credentials.
- **Privacy:** retention values stay empty until the owner confirms them.

## Phase 4 fixes (2026-12-29)

| Area | Change |
|---|---|
| States | `cameraStates()`; ads need human approval, moderation and clear owner terms (`src/lib/ads.ts`). |
| Review | Local review tool (`npm run review:build`, `review:apply`), validated `humanReview` records, review log and escalation. |
| Audits | `docs/cameras/permissions-audit.csv`, `docs/cameras/moderation-queue.json`. |
| Features | `/compare/`, saved sets, recently viewed, sunrise or sunset now, "live at every check since". |
| CLS | Offline streams no longer auto-start (YouTube's in-iframe error screen caused the 0.11 shift). |
| GSC | URL normalisation, duplicate merge, missing metrics left empty, redirected and unmatched classes. |
| Tests | `test-quality`, `test-gsc-priority`, dist secret scan, human-review validation. |
| Content | Editorial batches 15–16 (42 cameras, AI-assisted). |