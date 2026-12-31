# 35. Worldwide search visibility: investigation, fixes and 30-day plan (2026-12-31)

**Legend:**
- **Confirmed**: measured on the live site or in the build.
- **Recommendation**: SEO judgement, not a measured fault.
- **Missing data**: needs owner access. Nothing here guarantees rankings or traffic.

## 1. Causes of low search visibility

| Finding | Status | Evidence |
|---|---|---|
| The site **is** in Google's index and gets impressions | Confirmed (owner data) | Search Console in December: ≈1,650 impressions, 34 clicks, average position 39.7 (doc 21). Homepage at position 7.3 for *livecams* (doc 22). 92 URLs appear in Google's coverage reports (doc 34). |
| "No results" in an external search | **Not a reliable test** | The search tool used here is not Google's index. On 2026-12-31 it returned no globelivecams.com result. Only Search Console (URL Inspection, Pages report) or a `site:globelivecams.com` query typed into Google proves indexing. |
| Crawler access | Confirmed OK | On 2026-12-31 from this machine, every request returned **200** for `/`, a camera page, `/ja/`, `robots.txt`, `sitemap.xml`, `sitemap-videos.xml` and `llms.txt`, with these user agents: Googlebot (desktop and smartphone), Bingbot, GPTBot, ClaudeBot, PerplexityBot, CCBot, curl and python-requests. `robots.txt` allows everything. |
| The 403s seen earlier | Unconfirmed | They were not reproducible here. The likely cause is Cloudflare bot protection scoring the *requesting IP*: datacenter IPs, or a fake "Googlebot" that is not from Google's network. Real Googlebot is a verified bot and is not blocked by Bot Fight Mode. **Check:** Cloudflare → Security → Events, filtered on the 403s, and Search Console → URL Inspection → Test live URL. Do not turn protections off without that evidence. |
| The site is new | Confirmed | First impressions on 10 December 2026. Three weeks of history is little for competitive head terms ("live webcams") held by long-established competitors (EarthCam was founded in 1996). |
| Thin city pages and templated FAQ text | Confirmed (doc 34) | 377 template-heavy city pages; templated FAQ on about 1,200 pages. These can lower how Google values the site as a whole. |
| Manual actions, security issues, crawl stats, Google-selected canonicals, "Crawled / Discovered – currently not indexed", video indexing, sitemap processing | **Missing data** | Owner access to Search Console needed. Section 12 lists the exports. |

## 2. Search Console indexing findings

There is no live access. The findings above come from the owner's earlier exports (docs 10, 20–23).

**Exports needed** (each about 2 minutes):
- Pages → "Why pages aren't indexed" (all reasons, with example URLs);
- Video pages;
- Sitemaps (status and discovered counts per child sitemap);
- Performance → Pages and Queries, last 3 months, by country;
- Settings → Crawl stats (host status and response codes);
- Manual actions;
- Security issues.

## 3. Sitemap audit

Confirmed by `check-sitemaps` and `test-dist` on this build:

| Sitemap | URLs | Status |
|---|---:|---|
| `sitemap-cameras.xml` | 785 | All 200, indexable and self-canonical; no duplicates |
| `sitemap-places.xml` | 476 | Same. Includes 415 city pages, 377 of them template-heavy (doc 34 P1) |
| `sitemap-categories.xml` | 15 | OK |
| `sitemap-pages.xml` | 19 | OK |
| 6 language sitemaps | 12 | OK, with reciprocal hreflang |
| `sitemap-videos.xml` | 739 | The same camera URLs carrying `<video:video>`. The overlap is by design: Google's video sitemap extends page URLs. |

- **lastmod.** It is the last meaningful content change: camera added, edited, replaced or status changed. It is never the build date or a routine check that changed nothing (`src/lib/sitemap.ts`). Confirmed correct.
- **No empty, broken or redirected URLs.** None found.
- **Thin URLs.** The thin URLs in the sitemap are the city pages above. Taking them out of the sitemap is proposed in doc 34 and awaits owner approval.

## 4. Keyword research by country

**Missing data.** No Keyword Planner, Ahrefs, Trends export, Bing Webmaster or Search Console query data is available in this session. Per the brief, **no search volumes or positions are stated**.

What can be grouped without volumes:

| Intent group | Example query patterns (English) | Local-language patterns already served |
|---|---|---|
| Worldwide | live webcams around the world, live webcams worldwide, world live cams, free live cams, live streaming cameras, livecams | ライブカメラ 世界, webcams en vivo del mundo, webcam in diretta dal mondo, webcams en direct du monde, Live-Webcams weltweit, câmeras ao vivo do mundo |
| Country | *country* live webcams / live cam *country* | ライブカメラ 日本, webcam España en directo, webcam Italia live, webcam France en direct, Webcam Deutschland / Schweiz live |
| City | *city* live cam / webcam | (English city pages only) |
| Landmark | times square live cam, mount fuji live camera, abbey road crossing webcam | 富士山 ライブカメラ |
| Beach and travel | *beach* live cam, *island* webcam | — |
| Wildlife and nature | african waterhole live cam, bird feeder cam, wildlife live stream | — |
| Airport | *airport* live cam, plane spotting live | — |
| Seasonal and event | new year's eve live cam (Times Square, Sydney Harbour), northern lights live cam, ski resort webcam, cherry blossom live camera | — |

**Countries.** Priority should follow Search Console impressions by country once exported.
- The site has cameras for all the listed markets except the Middle East beyond Israel. Coverage is deepest in the USA (108 pages), Japan (73), Italy (54), France (30) and the UK (29).
- India, Mexico, Brazil and South Korea have country pages, but few cameras.

**Competitor benchmark (observational, not measured).**
- EarthCam, SkylineWebcams, Webcamera24 and WorldCam compete on owned or partner cameras, long histories and large inventories.
- GlobeLiveCams can't match their inventory or age. Its defensible differences are:
  - honest per-stream status and last-check dates;
  - source attribution;
  - the local time, daylight and sun tools;
  - comparison;
  - a fast, ad-free page.

Nothing from their content, artwork or features was copied.

## 5. Keyword-to-page mapping

Existing titles already separate the intents, so there is no cannibalization by design (confirmed: unique titles on all 1,307 URLs):

| Page | Primary intent | Title (live after this change) |
|---|---|---|
| `/` | worldwide live webcams | **Live Webcams Around the World – Free Live Cams** (changed) |
| `/cameras/` | browse or filter the directory | Live Webcam Directory by Country, City and Type |
| `/countries/` | webcams by country (hub) | Live Webcams by Country |
| `/<country>-live-cams/` | *country* live webcams | *Country* Live Webcams: Watch Free |
| `/<country>-live-cams/<city>/` | *city* live webcams | *City* Live Webcams… |
| `/live-cams/` | webcams by type (hub) | Live Webcams by Type: City, Wildlife, Beach and More |
| `/live-cams/<type>/` | *type* webcams | e.g. Beach Live Webcams |
| Landmark | *landmark* live cam | Served by camera pages (e.g. Times Square, Abbey Road) and the Mount Fuji hub. **Recommendation:** no new landmark pages until the city pages are fixed (doc 34). |
| `/camera/<id>/` | the exact camera and place | Unique per camera (`test-seo-editorial`) |

## 6. Video SEO

Confirmed on this build:
- `VideoObject` appears on exactly the 739 live, embeddable, non-held streams.
- Each has `name`, `thumbnailUrl` (YouTube still, accessible), `uploadDate` (from YouTube, not invented), `embedUrl` and `description`.
- `BroadcastEvent` is present only while live, with the real `liveStartDate`.
- The entries match `sitemap-videos.xml` one to one (`test-routes`).
- The player sits at the top of the main content.

**Live check needed.** Google says: "Don't rely on user actions … to load the video".
- Outside Europe the player starts by itself after page load, and a `<noscript>` iframe is in the HTML.
- In Search Console, use URL Inspection → *View crawled page* on 2–3 camera pages. The rendered HTML must contain the `youtube-nocookie.com/embed/` iframe.
- If it does not, render the iframe for crawlers without loading it for every visitor.

**Limits.**
- Google indexes a page's video only when the page itself is indexed and "performing well in Search".
- The same streams are on YouTube, so few video results are expected. Doc 20 measured 6 video impressions.
- The Indexing API that Google suggests for LIVE badges needs server-side calls, which the frontend-only setup excludes.

## 7. International SEO

Confirmed:
- `lang` attributes are correct.
- Canonicals are self-referencing.
- hreflang is reciprocal: for example `/germany-live-cams/` ↔ `/de/germany-live-cams/`, with `x-default` set to the English page.
- Titles and descriptions are written in the local language.
- The language sitemaps are correct.
- There are no IP-based redirects.

`test-routes` covers all 7 languages.

**Gaps and recommendations:**
- The 6 translated country pages have no `BreadcrumbList` (doc 34 P6).
- Expand translations only for pages with demand in that language, and only with human-reviewed text.
- Doc 10 showed about 10 non-English impressions, so a mass translation is not justified.

## 8. SEO, GEO and AEO

**Structured data present:**
- Organization, WebSite, CollectionPage and ItemList, BreadcrumbList (English pages), VideoObject and BroadcastEvent, City and Country.
- `FAQPage` too, but Google retired FAQ rich results in 2026, so the doc 34 P2 proposal is to remove it.

**`llms.txt`.** Synchronised with the site:
- mentions the compare tool, multi-cam wall and favorites/collections as plain text. They are noindex tools, and `test-dist` allows only sitemap pages as links in `llms.txt`.
- corrected "rebuilt from the database" to "rebuilt from the camera list at every deploy", because there is no database.

**The genuine viewer questions are already answered on the site** (home, FAQ and About pages):
- **Where can I watch live webcams around the world?** On GlobeLiveCams: 788 public streams, browsable by country, city, type and on a map.
- **Are they free?** Yes. There is no sign-up and no app; the streams are public YouTube embeds.
- **By country?** Yes. There are country pages and a countries hub.
- **Beach and wildlife?** Yes, through the `/live-cams/beaches/` and `/live-cams/wildlife/` type pages.
- **Where do the streams come from?** From their publishers' public YouTube channels. Every camera page credits the publisher and links the source.

## 9. Organic authority plan (free, no paid links)

- **Linkable assets that already exist:**
  - "Where it is daytime now";
  - the sunrise/sunset list;
  - the compare tool;
  - the statistics page;
  - the Mount Fuji hub.
- **Assets worth building:** a few curated, researched collections, for example "New Year's Eve live around the world", "African waterholes" and "Northern Europe harbours". Each collection should hold:
  - cameras checked as live;
  - source credits;
  - local-time notes.
- **Outreach:**
  - Answer genuine questions in virtual-travel and wildlife-cam communities with the specific camera page, disclosing that you run the site.
  - Contact geography teachers' resource lists with the daylight map.
  - Tell camera publishers that their stream is credited and linked; some link back.
- **Pinterest:** one pin per collection, using our own screenshots of our pages, not stream frames.
- **Never** imply ownership of third-party footage, buy links or use bot traffic.

## 10. Performance

**Confirmed from the build:**
- The homepage HTML is **308 KB** uncompressed.
- **156 KB of it is inline SVG**: 123 KB is the world-map artwork in 29 shapes, and 16 KB is 49 copies of one arrow icon.
- There are 206 camera links and 67 images, all lazy below the fold.
- No video player loads until the page has loaded, and none at all on listing pages.
- There are 18 scripts, mostly small; the map data is 13 KB of JSON.

**Recommendations (not done, because they change layout behaviour):**
- Load the world-map SVG from a cached file (`/shapes/`, already immutable-cached), saving about 120 KB on every homepage visit.
- Use a single `<symbol>` for the repeated arrow icon.

**Missing data.** There are no before-and-after measurements: no performance change was made in this round. Real Core Web Vitals are in Search Console → Core Web Vitals and PageSpeed Insights (CrUX).

## 11. Changed files (uncommitted)

| File | Change |
|---|---|
| `src/pages/index.astro` | Title: **Live Webcams Around the World – Free Live Cams** (+ "\| GlobeLiveCams"). Description: the owner's recommended wording. H1: **Live Webcams Around the World**. The former H1 "Watch the World Live, Right Now" becomes the tagline in the existing badge. The layout is unchanged. |
| `scripts/test-routes.mjs` | The homepage guard is updated deliberately to the new title and H1, with a dated note. |
| `src/pages/live-cams/index.astro`, `src/pages/live-cams/[category].astro`, `src/components/Footer.astro`, `src/pages/llms.txt.ts` | "live webcams by type" → "Live webcams by type": the H1, breadcrumb, footer link and llms.txt were lowercase from an earlier bulk replace. |
| `src/pages/llms.txt.ts` | Mentions the compare, multi-cam and favorites tools as unlinked text; removes the inaccurate "database" wording. |
| `docs/seo/35-worldwide-search-visibility-2026-12-31.md` | This report |

**Accuracy of the new homepage copy.**
- 760 of the 785 indexable cameras were live at their last check.
- Every listed type exists: cities, beaches, landmarks, wildlife, mountains and airports.
- "In real time" is accurate for live streams, and the page labels offline streams separately.

**Risk.** The homepage is at position 7.3 for *livecams*. The new title keeps "Free Live Cams". Compare the homepage's position and CTR 2–4 weeks after deploy (doc 22 baseline).

## 12. 30-day growth calendar

| Days | Action | Owner |
|---|---|---|
| 1 | Deploy after approval. Run `npm run check:live`. Inspect the homepage and 2 camera pages in URL Inspection: indexed, rendered iframe, Google-selected canonical. | Owner and Claude |
| 1–2 | Export Search Console data: Pages reasons, Video pages, Sitemaps, Performance by page, query and country, Crawl stats, Manual actions, Security. Check Cloudflare Security → Events for 403s on verified bots. | Owner |
| 2–3 | Fix the YouTube API key so the daily stream check runs; LIVE badges expire around 5 January otherwise. | Owner |
| 3–7 | Decide on doc 34 P1.3 (noindex single-camera city pages without Google history) and P2 (remove `FAQPage` and the templated FAQ). Implement, test, deploy. | Owner decides, Claude implements |
| 5–14 | Research and enrich the 25 Google-known city pages and 4 short Google-known camera pages (doc 34). Up to 10 pages a batch, sourced, no padding. | Claude, then owner review |
| 7 | Bing Webmaster Tools: verify the site and submit the sitemap. Check the Bing index and keyword data. | Owner |
| 10–14 | Move the homepage map SVG to a cached file. Measure the homepage before and after with PageSpeed Insights (mobile). | Claude |
| 14 | Build 2 curated collections: New Year's Eve recap, wildlife waterholes. Pinterest pins, and community answers where genuinely relevant. | Claude drafts, owner posts |
| 15–21 | Second enrichment batch, ordered by the Search Console query export (pages at positions 8–20 first). | Claude |
| 21 | Compare against the baseline: impressions, clicks, CTR and position of the homepage, *livecams* and the top 20 pages; indexed count; video pages. | Owner and Claude |
| 22–30 | Breadcrumb markup on translated pages. Consider one more human-reviewed language page only where the country export shows demand. | Claude |

## 13. Remaining production blockers

1. **The YouTube API key secret** has not been confirmed working. The key sent earlier was the restricted browser key. LIVE badges start expiring around 5 January.
2. **Search Console data** is not available to verify indexing, video indexing and canonical selection.
3. **Thin city pages and templated FAQ** (doc 34) await owner decisions.
4. **Ads stay disabled.** No pages are ad-eligible, and no AdSense request should be made.
