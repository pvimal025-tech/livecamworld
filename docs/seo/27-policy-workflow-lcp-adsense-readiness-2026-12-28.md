# 27 — YouTube policy review, daily check repair, Skid Row removal, LCP and AdSense readiness (2026-12-28)

Branch: `feature/adsense-seo-quality-recovery` (not merged, not deployed). Ads stay disabled (`ADS.enabled` false).
Nothing in this document changes DNS, hosting, Search Console or AdSense settings.

## 1. YouTube player: policy review of the CLS fix

### What the API terms require (quoted from the YouTube API Services Required Minimum Functionality)

- "an API Client must not initiate an automatic playback until the player is visible and more than half of the player is visible on the page or screen."
- "You must not display overlays, frames, or other visual elements in front of any part of a YouTube embedded player."
- "Embedded players must have a viewport that is at least 200px by 200px."
- "A page or screen must not have more than one YouTube player that automatically plays content simultaneously."

### Problem with fix v1 (commit 7aeba74)

v1 created the iframe hidden (`invisible`) and revealed it only 350 ms after the player reported *playing*.
With autoplay, the video, YouTube's branding and any pre-roll ad would play for a short time while hidden.
That breaks the visibility rule above, so v1 is withdrawn.

### Fix v2 (this branch, `src/components/YouTubePlayer.astro`)

- The iframe is still created invisible, but it is revealed **before playback starts**:
  - 300 ms after the player reports state -1 (unstarted);
  - 600 ms after `onReady`;
  - 300 ms after the iframe `load` event;
  - immediately on `onError` or any playing, paused, buffering or cued state;
  - after 10 s if YouTube never answers, as a fallback.
- Autoplay now waits for an `IntersectionObserver` (threshold 0.51), so a stream only starts when more than half of the player is on screen.
  - The consent and `mayAutoplay` rules are unchanged.
  - Only one autoplay player exists per page.
- Nothing is drawn over the player once it is visible. The preview image sits **behind** the iframe.
  - While the iframe loads, the only extra element is a status line, "Loading the player from YouTube…" (`role="status"`). It is removed when the player is shown.
- Player size is unchanged: a 16:9 box at the full column width, at least 343×193 CSS px on a 375 px phone.
  - Only one dimension is under 200 px: on very narrow phones (width under ~356 px) the height is below 200 px. This was the same before this branch.
  - We keep 16:9 rather than letterboxing to 200 px tall, so YouTube's own controls are never cropped.
- When the user clicks to play, the player gets keyboard focus (unchanged).
- Error handling: `onError` reveals the player at once, so YouTube's own error screen shows. The JPEG/WebP fallback chain for previews is unchanged.

### Measurements (headless Edge, 5 runs, `yttime.mjs` attached to the embed frame)

- YouTube's video element collapses and then restores itself right after `onReady` / state -1. That is the source of the layout shift (CLS) inside the embed.
- Playback starts 580–840 ms after state -1.
- With v2 the player became visible **290–710 ms before playback** (state 1) in all 5 runs, and no embed layout shift was seen after it became visible.
- Main-frame CLS on the camera page is 0.000 on mobile and 0.002 on desktop.

## 2. Daily "Check cameras" GitHub Actions workflow

### Root cause (from the public GitHub Actions API)

- The scheduled runs on 2026-12-26 and 2026-12-27 failed at "Check streams, validate and build" with the annotation **"Add the YOUTUBE_API_KEY secret first."**
- The repository has no `YOUTUBE_API_KEY` secret, so the job stops before calling the API. No camera-check branches or pull requests were ever created.
- Scheduling is fine: the cron runs on the default branch (`main`).
- CI runs on pushes succeed.
- GitHub also warned that Node 20 based actions are deprecated.

### Changes on this branch

- `actions/checkout@v5` and `actions/setup-node@v5` (Node from `.node-version`), in both `check-cameras.yml` and `ci.yml`.
- Workflow comments and `docs/cameras/MAINTENANCE.md` ("Daily check on GitHub Actions") now describe the repair steps.
- No credentials are in the repository. The checker never uses the site's public browser key.

### Owner steps (cannot be done from code)

1. In Google Cloud, create a **separate** API key restricted to *YouTube Data API v3*.
   - Application restriction: None, because GitHub runners have no fixed IP.
2. GitHub → repository → Settings → Secrets and variables → Actions → New repository secret named `YOUTUBE_API_KEY`.
3. Settings → Actions → General: tick **Allow GitHub Actions to create and approve pull requests**. The default workflow permissions can stay read-only, because the workflow's own `permissions:` block grants only what it needs (corrected in doc 28: least privilege).
4. Actions → Check cameras → **Run workflow** once, then check that it opens a pull request (or reports no changes).

### Quota

- One daily run uses about 16 of the 10,000 free daily YouTube Data API units (batched `videos.list`).
- The script backs off on 403/429 errors and never retries past the quota. A mass offline flip stops the run instead of publishing it.

## 3. Skid Row camera (`/camera/los-angeles-skid-row-cam-1/`)

### Done on this branch

- `listed: false` in `src/data/cameras.json`: the page is no longer built and the URL returns **404** after deployment.
- The camera is out of every sitemap, search index, JSON feed, country/city/category list and the homepage.
- Test 4h5 in `scripts/test-routes.mjs` fails the build if the page, a sitemap entry or any internal link comes back.
- The location stays recorded as **unverified** in the data note. Nothing about it is presented as fact.

### Proposed removal strategy (for your review; nothing has been submitted)

1. Deploy with the page returning 404 (no redirect: there is no equivalent page, and redirecting to an unrelated page would be a soft 404).
2. Optional, if you want it out of results faster: Search Console → Indexing → **Removals → New request → Temporarily remove URL**, for the exact URL. This hides it for about 6 months; the 404 makes the removal permanent.
3. If Google keeps showing an old snippet after the 404 is live, use Google's public **Remove outdated content** tool for that URL.
4. Do not block the URL in `robots.txt`: Google must be able to crawl it to see the 404.

## 4. Mobile LCP

### Change 1 — the flag font is loaded only when needed

`src/scripts/flag-font.ts` (loaded from `BaseLayout.astro`):

- The `@font-face` for *Twemoji Country Flags* was removed from the CSS. It was render-critical (77 KB).
- After the page has loaded and the browser is idle, the script draws 🇺🇸 on a small canvas. Only if the system cannot draw flag emoji (Windows) does it add the font with `font-display: swap`.
- Android, iOS and macOS draw flags natively and never download the font.
- The Windows screenshot still shows flags after load. CLS on the camera and home pages stayed 0.000 on mobile.

Interleaved Lighthouse comparison, mobile, 3 runs each:

| Page | Version | Score | LCP | FCP | CLS |
|---|---|---|---|---|---|
| Times Square North camera | A: 7aeba74 | 94 | 2.75 s | 1.82 s | 0.000 |
| Times Square North camera | B: this branch | 94 | 2.69 s | 1.22 s | 0.000 |
| Homepage | A: 7aeba74 | 74 | 4.65 s | 3.05 s | 0.000 |
| Homepage | B: this branch | 73 | 4.42 s | 2.67 s | 0.000 |

### Change 2 — homepage map rendering deferred

- The homepage LCP element is the hero paragraph. Its delay is almost entirely **render delay** (about 4 s of simulated main-thread work, including 2.1 s of style and layout).
- The world map section is about 690 SVG elements, roughly 6,000 px below the first screen. It now uses the existing `cv-auto` utility (`content-visibility: auto`), like the other sections below it.

Interleaved Lighthouse comparison, mobile, 4 runs. The machine was throttled during this run (benchmark index about 470 instead of about 2,000), so absolute numbers are worse than in the table above.

| Homepage | Score | LCP | FCP | TBT | CLS |
|---|---|---|---|---|---|
| Before the map change | 53 | 5.58 s | 3.24 s | 1,202 ms | 0.000 |
| After the map change | 52 | 5.31 s | 3.16 s | 1,063 ms | 0.000 |

- The gain is small and within machine noise. It is kept because it is harmless:
  - the map renders normally when scrolled to (screenshot checked);
  - CLS stays 0.
- **Homepage mobile LCP is still well above 2.5 s in the lab.**

### Remaining LCP limits (not changed, for your decision)

- **Camera page:** the LCP element is the YouTube preview image (WebP, about 77 KB, `fetchpriority="high"`, requested at once).
  - About 75% of its LCP is download time on the simulated slow 4G link.
  - Using YouTube's smaller `hqdefault` preview on phones would bring it under 2.5 s in the lab, but the preview would be visibly softer on high-density screens.
  - Not changed without your approval.
- **Homepage:** the AdSense verification script and GTM/GA load on every page. They are kept, as instructed. They add main-thread work but do not block rendering.
- These are lab results on a laptop (Lighthouse benchmark index about 2,000). Field data (CrUX / Search Console Core Web Vitals) is what Google uses.

## 5. Indexing check

Full `npm run build`:

- 1,315 pages;
- 117,370 internal links;
- 1,310 sitemap URLs: all 200, indexable and self-canonical, with no duplicates;
- **5 intentional noindex pages**, all kept on purpose:
  - `/search/`: on-site search results;
  - `/favorites/`: personal favourites, stored in the browser;
  - `/multi-cam/`: the personal multi-camera wall;
  - `/404.html`;
  - `/camera/sydney-harbour-visiontvaustralia/`: unverified, overlaps the verified Sydney Harbour cameras (doc 26).
- Every built camera page is either indexable and in a sitemap, or intentionally noindex and out of the sitemaps; `test-dist` and `check-sitemaps` fail the build otherwise.
- The Skid Row page is removed (404), not noindexed.

## 6. AdSense readiness report (honest assessment, not a prediction)

Google decides approval; nothing here guarantees it.

| Area | Status | Evidence | Remaining risk |
|---|---|---|---|
| Content quality | **Improving, not finished** | 29 priority cameras have researched, sourced text (batch 1). 88 cameras have 90+ words; ads are allowed only on verified, live, recently checked pages with 90+ words. | 189 camera pages are still under 60 words. Low-value content was the original rejection reason, and it is only partly fixed. |
| Independent usefulness | Partial | Stream facts, operator sources, viewing tips, offline status and daily checks give each page something a bare embed does not. | Most pages are still mainly an embedded stream. More researched batches are needed. |
| Trust | Good | About, editorial policy, contact, privacy and terms pages; sources linked per camera; unverified cameras labelled; Skid Row removed. | The owner name and contact email retention are still missing from the privacy policy (questions below). |
| Privacy and consent | Good with gaps | Consent Mode v2: ad storage is denied for everyone while ads are off; analytics is denied in the EEA/UK/CH until consent; the privacy policy describes this. | A Google-certified CMP is required before ads are shown in the EEA/UK/CH. Retention periods need your answers. |
| Accessibility | Good | Alt text, landmarks, focus handling on the player, a status message while the player loads, no flashing content. | Not audited with a screen reader on real devices. |
| Crawler access | Good | robots.txt is `User-agent: * / Allow: /` with the sitemap, so the AdSense crawler and Googlebot can reach every page; ads.txt lists the publisher ID; all sitemap URLs return 200. | None found. |
| Speed and stability | Good on camera pages | CLS is 0.000 on mobile; camera page mobile score is about 94 in the lab. | Homepage mobile LCP is above 2.5 s in the lab. |
| YouTube terms | Fixed | Player v2 (section 1). | — |

**Recommendation:** do not request an AdSense review yet. First:

- finish at least two more researched batches, so the most-visited pages are substantial;
- deploy this branch after your approval;
- answer the privacy questions;
- let Search Console recrawl for a few weeks.

## 7. Outstanding items

- Your answers to the privacy and ownership questions (owner identity, GA retention, contact email retention, naming Cloudflare/Vercel as hosts, About page wording).
- GitHub: add the `YOUTUBE_API_KEY` secret and set the workflow permissions (section 2).
- Cloudflare Email Routing: being set up by you separately.
- Content batches 2 onward: 132 priority cameras remain. `tokyo-nishi-azabu-roppongi` was skipped for lack of sources.
- Optional owner verification for the Venice V Hotel, Bondi Aussie Bar and Scottsville cameras (doc 26).
- Search Console exports, to compare historical URLs with `npm run check:gsc-export`.
