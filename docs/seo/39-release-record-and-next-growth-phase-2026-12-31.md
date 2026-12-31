# 39 — Release record (31 Dec 2026) and next growth phase

## Deployed
- **Production commit:** `336ee866fba9bacb1dae9eaaaf590e295666f556` on `main`, deployed by Cloudflare Workers Builds. The Carnival guide was live at 09:19 local time on 31 Dec 2026.
- **Previous production commit (rollback target):** `a0f4034`.
- **What the release contains:** docs 35–38, which cover:
  - the homepage title and H1;
  - inlined small CSS;
  - city guides for 16 cities, including daylight tables;
  - removal of generic template FAQs;
  - workers.dev noindex;
  - the daylight and consent tests;
  - the Carnival 2027 guide;
  - the Coverage Index on `/statistics/`;
  - consent by time zone or browser language;
  - public annotations of YouTube API errors.

## Post-deploy verification (live domain, 31 Dec)
| Check | Result |
|---|---|
| `npm run check:live` | **Live site OK.** All 1,308 sitemap URLs return 200 and are self-canonical, with no accidental noindex; the redirect, robots and 404 checks pass; all 74 Search Console "Page with redirect" URLs 301 to the right place |
| Production headers | no `X-Robots-Tag` on `/`, `/robots.txt`, `/ads.txt` or `/statistics/` |
| `robots.txt` | 200, `Sitemap: https://globelivecams.com/sitemap.xml` |
| `ads.txt` | 200, `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0`, identical to the build |
| Redirects | http → https and www → apex: 301, one hop |
| Analytics | GTM container present; consent rules as tested |
| Ads | AdSense script not loaded. It is conditional on ads being enabled, as before; the ads configuration is unchanged. No review requested |
| Video | Googlebot UA with a US time zone: YouTube iframe in the rendered DOM without a click. Europe/Paris: waits for consent |
| DNS, routes, SSL, Vercel | untouched |

## Rollback
Use any one of these, fastest first:
1. **Cloudflare dashboard (instant, no rebuild):** Workers & Pages → livecamworld → Deployments. Find the deployment before 31 Dec 09:00, built from `a0f4034`, and choose **Rollback**. Later pushes to `main` will deploy again as normal.
2. **Git revert (keeps history):** in GitHub Desktop → History, right-click each commit after `a0f4034` (newest first) and choose **Revert changes in commit**. Then push `main`, and Cloudflare rebuilds.
3. **Vercel backup:** the manual Vercel deployment still exists, but switching to it would need a DNS change. Do it only as a last resort, and only with your explicit decision.

After any rollback, run `npm run check:live`.

## Owner actions now
1. **Search Console**
   - Validate the fix for "Excluded by noindex" (32 pages are now indexable).
   - Resubmit `sitemap.xml`.
   - URL Inspection on `/guides/carnival-2027-webcams/` and one camera page.
2. **YOUTUBE_API_KEY**
   - In Google Cloud Console, create a new API key. Set API restriction: *YouTube Data API v3* only; application restriction: *None*.
   - In GitHub → repository Settings → Secrets and variables → Actions, edit `YOUTUBE_API_KEY` and paste the key there. Never paste it in chat or in code.
   - In Actions → Check cameras, click **Run workflow**. The run summary now shows YouTube's own error reason if it still fails.
   - If the old secret was the site's public browser key, leave that key as it is: the site needs it.

## Next growth phase (measure first; change only with new evidence)
Baseline: the Search Console exports of 31 Dec 2026 (doc 37). Re-measure with fresh exports on about 14 Jan and about 28 Jan 2027. Pages already optimised are not rewritten unless fresh data shows a problem.

| Area | Work | Evidence to collect first |
|---|---|---|
| Genuine backlinks | Pitch the Coverage Index and the daylight pages to classroom time-zone resources (Oak National Academy, Digimap for Schools, TeachersFirst); submit to the Curlie webcam directories; ask operators we credit (EarthCam, Tourism Whistler, I Love You Venice, Arctic Campers) whether they list sites that embed their streams. Every message is drafted for your approval and none are sent automatically. No paid links | which pages others actually cite; referral traffic in GA4 |
| Seasonal search | Carnival (Jan–Feb); Easter and cherry blossom (Mar–Apr: Japan cameras); spring aurora season end; summer beaches. Write a seasonal page only where we have verified cameras and official dates | Search Console queries containing the season terms; impressions on the Carnival guide |
| Video indexing | Track the Video pages report; fix any "video isn't the main content" or thumbnail errors per URL | Video pages report and URL Inspection render |
| International demand | Translated pages already exist in 7 languages. Grow only the languages where Search Console shows impressions from those countries | country × page report |
| Visitor retention | Home mobile performance (doc 38): `content-visibility` on lower sections, map markers rendered when visible, off-screen animations paused; measure with Lighthouse and CrUX before and after. Also: recently viewed cameras, compare sets and favourites (already built) promoted on camera pages | GA4 engagement rate and pages per session; CrUX LCP and INP |
| Camera health | After the key is fixed: find replacements for the five offline single-camera cities; confirm the Madison (IN) view | workflow run results |

Constraints kept: frontend-only Astro on Cloudflare Free; no new paid services; ads and AdSense untouched; no DNS changes.
