# 36. SEO, indexing and video search: baseline, fixes and 30/60/90-day roadmap (2026-12-31)

Branch `feature/seo-indexing-video-2026-12-31`, based on `main` at `3522f0a`. Not merged or deployed.

This report builds on:
- doc 34: the content-quality audit, with a URL-level CSV;
- doc 35: worldwide search visibility, keyword-to-page map, multilingual audit and homepage.

It does not repeat them.

**Legend:**
- **Confirmed**: measured here.
- **Recommendation**: judgement, not a measured fault.
- **Missing data**: needs Search Console, Cloudflare or other owner access.

Nothing here guarantees indexing, rankings, AdSense approval or traffic.

## 1. Confirmed root causes

| # | Cause | Evidence |
|---|---|---|
| 1 | **The domain is young** and competes with long-established directories on head terms | First Search Console impressions on 10 Dec 2026 (doc 10). December: ≈1,650 impressions, 34 clicks, average position 39.7 (doc 21). This is a ranking matter, not an indexing one: pages are being shown. |
| 2 | **Template-dominated city pages and repeated FAQ blocks** | 377 of 415 city pages have under 60 own words; templated FAQ appears on about 1,200 pages (doc 34). This can weigh on site-wide quality signals. |
| 3 | **Little original text on many camera pages** | 263 camera pages have under 120 own words, 226 of them not editorially reviewed (doc 34). This is also the main AdSense obstacle (§9). |
| 4 | **Mobile lab performance is below target** | Production Lighthouse mobile scores 60–65; homepage TBT 2.5 s; LCP 2.8–4.1 s (§2). These are lab figures; real-user data are in Search Console's Core Web Vitals report (missing data). |
| — | *Not a cause:* technical crawl or indexing blockers | **None found** (§3). |
| — | *Not a cause:* video loading requires a click | **Disproved** for crawler-like rendering (§6) |

## 2. Before and after

### Performance (Lighthouse 12, mobile emulation, simulated throttling)

**Test conditions:**
- **Production runs:** live site through Cloudflare; one run per page; 31 Dec 2026; this Windows laptop.
- **Before and after runs:** the same build served locally with gzip, 3 runs per page. The figures are medians.
- **Lab data only.** Run-to-run noise on this machine is large: TBT on an unchanged page ranged from 390 to 980 ms.

| Page | Production (live) | Local before (median of 3) | Local after (median of 3) |
|---|---|---|---|
| `/` | score 62 · LCP 2.8 s · CLS 0 · TBT 2,480 ms · FCP 2.3 s | 69 · 2.8 s · 0 · 1,300 ms · 1.8 s | 71 · 2.9 s · 0 · 1,250 ms · 1.9 s |
| `/camera/new-york-times-square-crossroads-earthcam/` | 60 · 4.1 s · 0 · 650 ms · 3.8 s | 87 · 2.4 s · 0 · 440 ms · 1.5 s | 75 · 2.4 s · 0* · 670 ms · 1.5 s |
| `/japan-live-cams/` | 65 · 3.4 s · 0 · 670 ms · 3.1 s | 86 · 2.5 s · 0 · 420 ms · 1.6 s | 80 · 2.5 s · 0 · 610 ms · 1.4 s |

\* One of the three "after" camera runs measured CLS 0.135. Lighthouse attributed it to the page root, not an element.
The CSS change does not touch camera pages, and the before-runs did not show it. It is treated as an intermittent
lab observation, most likely the YouTube player starting, to be checked against real-user CLS.

**Reading:**
- The one change made (inlining the world map's 5 KB stylesheet) removes a render-blocking request. Its effect is
  **within lab noise**.
- The camera and Japan medians moved in both directions without any change to those pages, so the differences
  reflect noise, not regressions.
- The gap between production and local (FCP 3.8 s against 1.5 s) points to network and third-party time:
  - GTM: 197 KB transferred, about 490 ms of blocking time;
  - YouTube: 225 KB.

  This is not a rendering problem in the HTML.
- **Targets not yet met in the lab:** mobile score 90+, LCP ≤ 2.5 s on the homepage. CLS ≤ 0.1 is met in 8 of 9
  runs. INP needs real-user data.

**What drives the homepage cost (confirmed):**
- 2,354 DOM elements and 306 KB of HTML;
- the world-map section is 128 KB with 686 elements;
- main thread: "Other" 3.9 s and Style & Layout 2.4 s;
- lower sections already use `content-visibility: auto`.

**Next performance step (recommendation, not done):** load the map SVG from the immutable-cached `/shapes/` path when
the map section nears the viewport. Country links stay in the HTML through the countries section and `/countries/`.
Expected saving: about 120 KB of HTML and about 680 elements on every homepage view. Measure the same way afterwards.

### SEO changes on this branch

| Before | After |
|---|---|
| Title: "Live Webcams Worldwide & Free Live Cams \| GlobeLiveCams" | "Live Webcams Around the World – Free Live Cams \| GlobeLiveCams" |
| H1: "Watch the World Live, Right Now" | "Live Webcams Around the World", with the old H1 kept as the tagline |
| Description: "Explore free public live webcams…" | "Watch free public live webcams around the world. Explore cities, beaches, landmarks, wildlife, mountains and airports in real time." |
| "live webcams by type" in lowercase (H1, breadcrumb, footer, llms.txt) | "Live webcams by type" |
| `llms.txt` said "rebuilt from the database" and didn't mention the tools | Accurate wording; tools mentioned |
| 2 render-blocking stylesheets on the homepage | 1 |
| No checks for `X-Robots-Tag`, `html_handling` or `.node-version` | Covered by `test-dist` |

## 3. Technical indexing: Phase 2 results (confirmed)

- **`npm run check:live` passed: "Live site OK."**
  - All 1,307 sitemap URLs return 200, are indexable and are self-canonical.
  - Every www and http variant returns a single 301 to the https apex.
  - All 74 "Page with redirect" URLs from the 24 December export still redirect correctly.
- **robots.txt** allows everything and names the sitemap index. The index lists 11 child sitemaps; none is empty, and
  none contains redirecting, broken or noindex URLs (`check-sitemaps`).
- **Headers:**
  - no `X-Robots-Tag` on HTML, sitemaps or `ads.txt`;
  - sitemaps are sent as `application/xml; charset=utf-8`, and `ads.txt` as `text/plain; charset=utf-8`;
  - HTML is sent as `text/html` with `<meta charset="utf-8">` in the first 1024 bytes, which `test-dist` enforces.
- **User agents:** 200 for Googlebot desktop and smartphone, Bingbot, GPTBot, ClaudeBot, PerplexityBot, CCBot,
  curl and python-requests (doc 35).
- **The 403s.** User-agent tests from one residential IP cannot prove what verified Googlebot or AdSense crawlers
  experience. **Missing data:**
  - Cloudflare → Security → Events, filtered on action Block/Challenge and verified bots;
  - Search Console → Settings → Crawl stats → Host status and "By response";
  - URL Inspection → Test live URL on the homepage and a camera page.

  If any verified Google crawler is challenged, add a WAF skip rule for *Known Bots*. That is free, and needs
  approval.
- **Cloudflare configuration:**
  - `wrangler.jsonc`: assets from `./dist`, `not_found_handling: 404-page`, `html_handling: auto-trailing-slash`,
    no Worker script;
  - `_headers` matches `vercel.json`;
  - all of it is enforced by `test-dist`.

**Result: zero confirmed unintended technical indexing blockers.** Indexed and excluded counts are still **missing data**.

## 4. Issues fixed and outstanding

**Fixed on this branch (tested):**
- the homepage intent: title, H1 and description;
- the lowercase "Live webcams by type" label;
- `llms.txt` accuracy;
- the render-blocking map CSS;
- three new regression guards.

**Fixed earlier today, on `main`:** the mis-encoded homepage text and an encoding regression test.

**Outstanding:**

| Priority | Issue | Needs |
|---|---|---|
| P1 | YouTube API key for the daily stream check; LIVE badges expire around 5 Jan | Owner: new key restricted to YouTube Data API v3, added as a GitHub secret |
| P1 | Thin single-camera city pages: noindex proposal for 255 pages (doc 34 P1.3) | Owner decision |
| P1 | Remove `FAQPage` markup and the templated FAQ blocks (doc 34 P2) | Owner decision |
| P1 | Search Console baseline (§8) | Owner exports |
| P2 | Enrich 25 Google-known city pages, 4 short camera pages and 4 thin country pages (doc 34 P1, P3, P4) | Research batches |
| P2 | Homepage map SVG deferral (§2) | Implementation |
| P3 | `BreadcrumbList` on 6 translated country pages | Small change |
| P3 | Intermittent lab CLS on camera pages | Real-user CLS from Search Console |

## 5. URL-level improvement inventory

`docs/seo/content-audit-2026-12-31.csv` has one row per indexable URL (1,307). It records:
- type, total words, own words and template sentences;
- title and description lengths, headings and breadcrumbs;
- internal links, `VideoObject`, `BroadcastEvent`, video-sitemap membership and player position;
- stream status, location verification, editorial review date, sources and viewing tips;
- issues.

The priority URLs, with evidence, are listed in doc 34 (P1–P4). Regenerate with `node scripts/audit-content.mjs`
after `npm run build`.

## 6. Video indexing findings

**Confirmed (headless Chrome 31 Dec, Googlebot smartphone user agent, no interaction, 5 s after `load`):**

| Time zone | Viewport | Times Square Crossroads | Lourdes Sanctuary |
|---|---|---|---|
| America/Los_Angeles | 412×732 | iframe `youtube-nocookie.com/embed/…` in the rendered DOM | iframe present |
| America/Los_Angeles | 412×12140 (crawler-like) | present | present |
| Europe/Paris | both | not present: click-to-play until consent (by design) | not present |

- The player starts by itself after page load for visitors outside the consent region. A `<noscript>` iframe is also
  in the server HTML. So the video does **not** depend on a click for a US-rendering crawler.
- Google renders mainly from the US, but this is not guaranteed, so **confirm in Search Console**: URL Inspection →
  View crawled page → HTML.
- Structured data:
  - `VideoObject` is on exactly the 739 live, embeddable, non-held streams;
  - each has `name`, `description`, `thumbnailUrl` (a stable YouTube still), `uploadDate` (from YouTube) and
    `embedUrl`;
  - `BroadcastEvent` appears only while live, with the real start date;
  - offline, held and non-embeddable streams are excluded;
  - all of this matches `sitemap-videos.xml` one to one (`test-routes`, `test-dist`).
- **Limits** (Google's own):
  - a video is considered only if its watch page is indexed and "performing well in Search";
  - the same streams are on YouTube;
  - the Indexing API suggested for LIVE badges needs a server, which is out of scope;
  - valid markup does not guarantee video indexing.
- The Video indexing report errors are **missing data**. Doc 20 recorded 6 video impressions.

## 7. Multilingual SEO validation (confirmed, see doc 35 §7)

- `lang` attributes are correct (en, ja, es, it, fr, de, pt-BR).
- Canonicals are self-referencing.
- hreflang is reciprocal with `x-default`. `test-dist` checks every cluster for self-reference, reciprocity,
  indexable targets and matching `lang`.
- Titles and descriptions are localized, and translated pages have localized main content (612 median own words).
- There are no IP or language redirects.
- **Gaps:** breadcrumbs on the 6 translated country pages; demand is small (doc 10). No new languages until
  Search Console shows demand.

## 8. Search Console baseline and monitoring plan

**Exports needed** (Search Console → each report → Export):
1. Pages: indexed and not indexed, with every reason and its example URLs.
2. Video pages.
3. Sitemaps: submitted and discovered, per child sitemap.
4. Performance, last 3 months: Pages, Queries, Countries, Devices.
5. Core Web Vitals: mobile and desktop.
6. Settings → Crawl stats: host status, by response, by Googlebot type.
7. Manual actions.
8. Security issues.

**Weekly checks:**
- clicks, impressions, CTR and position for the homepage and *livecams* (doc 22 baseline);
- the top 20 pages;
- indexed count;
- video pages;
- 4xx/5xx in Crawl stats;
- Cloudflare blocks on verified bots.

**After each deploy:**
- `npm run check:live`;
- URL Inspection on the homepage and one camera page.

## 9. AdSense readiness verdict: **not ready**. Keep ads off; do not request a review.

- `ads.txt` (`pub-9313716944053216, DIRECT`) and the ownership verification meta are preserved. No ad code is active:
  0 ad-eligible pages, enforced by `test-dist`.
- **Blocking policy.** Google Publisher Policies forbid ads on screens "with embedded or copied content from others
  without additional commentary, curation, or otherwise adding value", and on screens "used for … navigation". Most
  camera pages are still a third-party embed plus listing text, and city pages are mostly navigation.
- **Trust pages:** Contact, About, Editorial Policy, Privacy, Copyright removal and Terms all return 200. Contact
  offers `contact@globelivecams.com` with prepared request types. **Missing data:** whether that mailbox receives
  mail; send a test message.
- **Consent:** in Europe, GTM and GA load only after acceptance (Phase 5). The ad consent flow (a certified CMP for
  EEA/UK ads) is not yet set up, which is another reason to keep ads off.
- **Future placement plan** (doc 32): no ads in or over the player; no ads on navigation-only screens; ads only on
  pages that pass the ad-eligibility gate.

## 10. Backlink opportunities (Phase 7): verified relationships, no contact made

Every name below is a publisher whose stream GlobeLiveCams already credits and links, taken from
`src/data/cameras.json`.

- **Why they are relevant:** they have a real reason to link to a page that credits them and sends viewers to their
  channel.
- **Contact:** use the channel's About page or the organisation's own contact page. Website URLs and contact routes
  must be checked by hand before any message.
- **Nothing has been sent.**

| Publisher (cameras listed) | Type | Suggested GlobeLiveCams resource |
|---|---|---|
| Kyoto City Tourism Association (10), Kyoto Tourist Spot Live / Kyoto City (12) | Tourism authority | `/japan-live-cams/kyoto/` (after enrichment) |
| Kusatsu Town, official (16) | Municipality / tourism | `/japan-live-cams/kusatsu/` |
| FloridaKeysTV, Florida Keys tourism (9) | Tourism authority | Florida Keys camera pages |
| See Jackson Hole (15) | Destination marketing | `/usa-live-cams/jackson-wyoming/` |
| Monterey Bay Aquarium, official (11) | Wildlife / education | `/live-cams/wildlife/` |
| Africam (29) | Wildlife | `/live-cams/wildlife/` and the African waterholes collection (planned) |
| Fujiyama NAVI, Fuji Kyuko group (9) | Tourism | The Mount Fuji hub (`/japan-live-cams/mount-fuji/`) |
| Levi Ski Resort (9), Mammoth Mountain (9), Solitude Mountain Resort (10) | Ski resorts | `/live-cams/mountains/` |
| SHOWME Caribbean (14) | Regional webcam network | The Sint Maarten, Curaçao, Aruba and Bonaire pages |
| Vision-Environnement (26), I Love You Venice (19), Beach Life Cams (23) | Independent operators | Their camera pages |

**Other groups for owner research** (not yet verified, so not listed by name): geography teaching resources (for the
daylight map), plane-spotting communities (for airport cameras), and virtual-travel communities.

**Outreach draft** (personalize per recipient; send only after approval):
> Hello [team], GlobeLiveCams lists [n] of your live streams, for example [camera name] at [URL]. Each page credits
> [publisher] as the source and links to your channel; we never rehost the video. We also show the local time,
> daylight and a last-checked status for each stream. If you'd find it useful to point visitors to [page] (for
> example as a "watch more cameras in [place]" link), we'd be glad. If anything on our listing is wrong or you'd
> prefer different wording, reply and we'll fix it.

**Never:** buy links, use networks or link exchanges, automate comments, or send mass mail.

## 11. 30/60/90-day roadmap

| Window | Priority actions | Success signal (not guaranteed) |
|---|---|---|
| **Days 1–30** | Owner approves and merges this branch. Fix the YouTube key. Export the §8 baseline. Confirm verified-bot access in Cloudflare and Crawl stats. Decide on and implement doc 34 P1.3 and P2. Enrich the 25 Google-known city pages and 4 short camera pages. Defer the homepage map SVG and remeasure. Set up Bing Webmaster Tools. | No crawl errors. Indexed share of submitted URLs rises. Homepage position for *livecams* holds or improves. |
| **Days 31–60** | Research batches ordered by the Performance → Pages export, positions 8–20 first. Two curated collections (New Year's Eve recap, African waterholes). First publisher outreach, about 5 messages, after approval. Breadcrumbs on translated pages. | CTR and position gains on enriched pages. Video pages reported in Search Console. First earned links. |
| **Days 61–90** | Continue enrichment, and add human review so pages can pass the ad gate. Reassess AdSense readiness only once a meaningful share of pages pass it and a consent platform for ads is in place. Consider one human-reviewed language expansion if a country export shows demand. | Ad-eligible pages > 0 through genuine review. A stable Core Web Vitals "Good" status in field data. |

## 12. Tests run

| Check | Result |
|---|---|
| `npm run build` (validate-data, test-indexing, test-quality, test-gsc-priority, test-camera-check, astro build, test-dist, test-routes, check-sitemaps, test-seo-editorial) | **Passed**: 1,316 pages, 1,307 sitemap URLs, 9 noindex, 0 ad-eligible, 788 unique camera titles |
| `npm run check:live` (production) | **Passed**: "Live site OK" |
| Video rendering test (headless Chrome, 8 renders) | As in §6 |
| Lighthouse mobile (3 production runs, 18 local runs) | As in §2 |

Desktop Lighthouse and a TypeScript check (`npx astro check`) were not run in this round. Earlier rounds ran a type
check that was clean.

The regression checks you requested are already covered:
- sitemap validity (`check-sitemaps`);
- canonical consistency, unexpected noindex, hreflang, video structured data, broken internal links and duplicate
  metadata (`test-dist`, `test-routes`, `test-seo-editorial`);
- UTF-8 encoding (`test-dist`, added today);
- camera data integrity (`validate-data`);
- Cloudflare configuration (`test-dist`, extended today).
