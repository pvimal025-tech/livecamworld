# GlobeLiveCams: SEO audit, fixes and 90-day plan (2026-12-18)

Evidence came from the live site (https://globelivecams.com/, fetched with a normal and a Googlebot user agent) and a full audit of the built site (`dist/`, 1,204 pages), run with `scratchpad/us/audit.mjs`. No Search Console data was available. Anything that depends on it is marked **needs GSC**. No search volumes are given, because none were measured.

## 1. SEO audit report

| # | Bug (as reported) | Finding | Severity | Pages | Fix | How to verify |
|---|---|---|---|---|---|---|
| 1a | Sitemap missing or incomplete | **Not reproduced.** `/sitemap.xml` is an index of 11 sitemaps with 1,908 URLs: 735 camera pages (every verified camera), 398 places, 14 categories, 734 videos and locale groups. Each file is far below 50,000 URLs. `lastmod` comes from content dates, and the sitemap is rebuilt on every deploy. | — | all | None. Submit `https://globelivecams.com/sitemap.xml` in GSC → Sitemaps once, if not done already. | GSC → Sitemaps: status "Success", discovered URLs ≈ 1,900. |
| 1b | robots.txt blocking pages, JS or CSS | **Not reproduced.** `User-agent: * Allow: /`. Only AI-training bots (GPTBot, Google-Extended and others) are disallowed, by your choice. Googlebot is not blocked. | — | all | None. | GSC → Settings → robots.txt report: fetched, no errors. |
| 1c | Wrong canonicals | **Not reproduced.** Camera pages are self-canonical, for example `/camera/new-york-times-square-north-4k-earthcam/`. Only filter URLs such as `/cameras/?country=JP` point to `/cameras/`, which is intended. | — | — | None. | URL Inspection → "User-declared canonical" equals the page URL. |
| 1d | Client-side rendering only | **Not reproduced.** Every page is static, pre-rendered HTML. With a Googlebot user agent, the Times Square page returns 61,882 bytes, the H1, 851 words of text and VideoObject, BroadcastEvent, BreadcrumbList, FAQPage and WebPage schema. | — | — | None. | URL Inspection → "View crawled page" → HTML contains the description text. |
| 1e | noindex on camera pages | **By design for 18 pages.** The 18 *unverified* cameras (8 US, 3 AU, 2 TH, 1 each in FR, ES, PL, NL, JP) are `noindex` and left out of the sitemap, as an earlier brief required. All 735 verified cameras are `index, follow`. | Low | 18 camera pages | Verify those 18 streams and they become indexable automatically. | GSC Pages → "Excluded by noindex" should list ≈ 30 URLs (18 cameras plus search, 404 and similar). |
| 1f | Pages too deep (>3 clicks) | **Not reproduced.** Measured click depth from `/`: every country page is 1 click. Cities are 1–2 clicks. Cameras are 196 at 1 click and 539 at 2. No orphan pages. The homepage links to `/cameras/`, `/countries/`, `/cities/`, the map and categories. | — | — | None. | GSC Links → Internal links: camera pages appear. |
| 1g | `site:` shows only the FAQ page | **Cause is not on the site.** Everything Google needs to crawl and index is in place (1a–1f). `site:` results are a rough sample, not a count. The site is new (7 indexed pages in early December) and switched to the non-www address in mid-December, so Google is still re-crawling. Most likely the pages are "Discovered/Crawled – currently not indexed", which is a matter of crawl priority and site authority, not a blocking error. | **Critical (business)** | all | (1) Submit the sitemap. (2) URL Inspection → Request indexing for about 10 priority URLs (section 2, week 1), not hundreds. (3) Earn genuine links (section 9). (4) Keep improving the thinnest pages (bug 2). | **Needs GSC:** Pages report: count of "Indexed" vs "Discovered/Crawled – not indexed". Re-check weekly. |
| 2 | Thin or duplicate camera pages | **Partly reproduced.** Camera pages have a median of 575 words, of which a median of **195 words (34%) are unique** to the page; the rest is shared navigation, FAQ and boilerplate. The thinnest are ski-resort cams with 53–64 unique words, such as `/camera/solitude-snow-stake/`. Times Square has 168 unique words and Lamai Beach 130. | High | 735 camera pages, thinnest first | Add researched fields per camera (template in section 4): view direction, nearby landmark, best time and why people watch. Fill them **only from the owner's page or a verifiable source**: no invented facts. Start with the 50 cameras with the most impressions (needs GSC), then the thinnest. | Re-run `audit.mjs`: unique words per page rise. GSC: impressions per camera page. |
| 3 | No state/province layer | **Partly true.** Cities already carry an optional `region` field (US states, Japanese prefectures), and country pages already group cities by region. There are no separate state URLs. | Medium | US, JP, AU, IT and others | **Do not move the city URLs.** Add state hub pages only where a state has ≥ 3 cameras in ≥ 2 cities (section 3). No 301s are needed, because no existing URL changes. | New hubs appear in `sitemap-places.xml`. Build check: no orphans. |
| 4a | Titles: over 60 characters, not unique | **Fixed today.** Titles over 60 characters dropped from 261 to 36 (camera pages): the brand suffix is now added only when it fits. The remaining 36 are long official camera names. 0 duplicate titles. | Medium | camera pages | `src/layouts/BaseLayout.astro` (`fullTitle`). | Build `test-dist`: unique titles. |
| 4b | Meta descriptions over 155 characters | **Fixed today.** 72 camera and 23 city descriptions were 156–160 characters. Every template now picks the longest option that fits in 155. | Low | camera, city, country, category, continent | `d.length <= 155` in the 5 page templates. | `audit.mjs`: desc>155 = 0. |
| 4c | H1 | **OK.** Exactly 1 H1 on every page, containing the camera name and city (e.g. "Times Square North 4K Live Cam, New York"). | — | — | None. | — |
| 4d | Open Graph / Twitter image is YouTube's default | **Present, uses the YouTube thumbnail.** The `og:image` is the stream's own `hqdefault.jpg`, the frame the owner chose. Creating our own images would mean capturing or rehosting stream frames, which we don't have rights to. | Low | camera pages | Keep. Optionally, design one branded OG card per country or category (our own artwork). | Facebook Sharing Debugger / X Card Validator. |
| 4e | Schema | **Present:** VideoObject with BroadcastEvent, WebPage, BreadcrumbList, FAQPage, Place on camera pages; CollectionPage with ItemList on country, city and category pages; Organization and WebSite on the homepage. | — | — | None. FAQ rich results are now limited to authoritative sites, so they're unlikely to show. | Rich Results Test on 3 URLs. |
| 4f | Image alt text | **OK.** 0 images without alt. Thumbnails use "camera name, place". Decorative images use `alt=""` correctly. | — | — | — | — |
| 4g | Last-verified date and source visible | **Present** on camera pages: source and owner link, "last checked" date and verification status. | — | — | — | — |
| 4h | Click-to-play facade, no autoplay | **Conflict with your earlier instruction.** On 2026-12-17 you asked for cameras to auto-start. They do, muted, after the page has loaded, and in Europe only after consent. Mobile LCP in the lab is 0.9–1.4 s. | Owner decision | camera pages | Either keep auto-start (Google needs the player on the page to index the video), or set `autoStartPlayer: false` in `src/config.ts` for click-to-play. Click-to-play also drops the video sitemap. | — |
| 4i | Mobile | **Fixed 2026-12-18:** no horizontal scroll at 320–768 px, tap targets ≥ 24 px, lab INP under 130 ms (report 13). | — | — | — | Real-phone check; GSC Core Web Vitals after about 28 days. |
| 4j | Fake "Live" badges | **OK.** The badge reads "Live" only if the stream was live at a check within the last 7 days; otherwise "Offline" or no badge. Pages show "last checked [date]". `npm run verify:youtube -- --write` refreshes status. Without a YouTube API key it is not automated daily. | Medium | all cards | Run the check before every deploy, or add an API key so it can run on a schedule (your decision). | Offline cameras show "Offline · last checked …". |

**Changes made today:** the title-length and description-length fixes (4a, 4b). The build passed: 1,204 pages, all checks passed. Not deployed.

## 2. Action plan

**Weeks 1–4: indexing and technical** (code work is done; this is Search Console work for you)
1. Deploy the current build.
2. GSC: confirm the Domain property, then submit `sitemap.xml`.
3. URL Inspection → Request indexing for these 10 URLs, once each:
   - `/`
   - `/cameras/`
   - `/usa-live-cams/`
   - `/japan-live-cams/`
   - `/italy-live-cams/`
   - `/usa-live-cams/new-york/`
   - `/japan-live-cams/tokyo/`
   - `/camera/new-york-times-square-north-4k-earthcam/`
   - `/camera/tokyo-shibuya-scramble-crossing-ann/`
   - `/live-cams/beaches/`
4. Export the Pages report (Indexed / Not indexed with reasons) and the Performance report (queries and pages, 3 months) and send them to me. That data decides which camera pages to enrich first.
5. Get the first 5–10 genuine links (section 9) so Google crawls the site more often.

**Weeks 5–8: state hubs and camera enrichment**
1. Build state hub pages (section 3), only for states that pass the ≥ 3 cameras / ≥ 2 cities rule.
2. Enrich camera pages in batches of 50, using the template in section 4. Sources: the owner's page, the official tourism site, or the map. Every new fact gets a source note in `docs/cameras/`.

**Weeks 9–12: content and links**
1. Expand the intros on category and country pages (section 5), with facts drawn from our own data.
2. Publish the first 12 articles from the calendar (section 7).
3. Outreach to 20 operators and tourism boards, using the drafts in section 9, after your approval.

## 3. Architecture: state layer without breaking URLs

The proposed `/live-cams/[country]/[state]/` collides with the existing category URLs, which are `/live-cams/[category]/`, for example `/live-cams/beaches/`. Moving cities under states would also change 351 indexed-candidate URLs while indexing is just starting. Recommended instead:

| Level | URL (existing ✔ / new ✚) | Rule |
|---|---|---|
| Country | ✔ `/usa-live-cams/` | ≥ 1 verified camera |
| State / prefecture | ✚ `/usa-live-cams/state/florida/`, `/japan-live-cams/prefecture/hokkaido/`, `/australia-live-cams/state/new-south-wales/` | ≥ 3 verified cameras **and** ≥ 2 cities. Otherwise the state is only a heading on the country page. |
| City | ✔ `/usa-live-cams/miami/` (unchanged) | ≥ 1 verified camera |
| Camera | ✔ `/camera/[id]/` (unchanged) | verified |
| Category | ✔ `/live-cams/beaches/` | ≥ `CATEGORY_MIN_VERIFIED` |
| Category × country | ✚ `/live-cams/beaches/usa/` | ≥ 5 verified cameras in that pair, e.g. US beaches, JP ski resorts, IT volcanoes |

**Redirect plan:** none needed, because no existing URL changes. If you still prefer nesting cities under states, every one of the 351 city URLs would need a 301 in `vercel.json`, plus updated canonicals, sitemaps, hreflang and internal links. I don't recommend that while the site is being indexed for the first time.

**Internal links:**
- Country → its state hubs and cities.
- State hub → its cities, plus 12 cameras across them.
- City → breadcrumb up to its state hub, when the hub exists.
- Camera → city, state and category × country.
- Category → its category × country pages.

## 4. Camera page template

- **Title:** `[Camera name] Live Cam, [City]`, plus `| GlobeLiveCams` when it fits in 60 characters. This is already in place.
- **Meta description (≤ 155 characters):** "Watch [what you see] live from [viewpoint] in [City], [Country]. Free public stream by [Owner], last checked [date]." Already generated from the data.
- **H1:** `[Camera name] Live Cam, [City]`.
- **H2 sections:**
  - About this view: 150–250 words of researched text.
  - What you can see: the existing list.
  - Where the camera is: map, coordinates, local time.
  - Best time to watch: only if known.
  - Source and status.
  - Nearby cameras.
  - FAQ.

**New optional data fields** (in `cameras.json`, each with a `notes` source):

| Field | Example | Rule |
|---|---|---|
| `viewDirection` | "north up Broadway and Seventh Avenue" | From the owner's description or the map. |
| `landmarks` | ["One Times Square", "TKTS red steps"] | Must be visible in the stream. |
| `bestTime` | "after dark, when the billboards light up" | Only a fact or an observation, never a guess. |
| `whyWatch` | "New Year's Eve Ball Drop" | Events, weather or snow checks, travel planning. |

**Unique-description formula** (no repeated sentence pattern):
1. Where the camera is and who runs it.
2. What the frame shows, from near to far.
3. What changes: time of day, season, events.
4. Why people watch it: one concrete use.
5. One local fact, with a source.

**Example 1: Times Square North 4K** (facts from the existing record: EarthCam, One Times Square, north view, 40.7564 / -73.9865)

> EarthCam runs this 4K camera from inside One Times Square, the narrow tower at the south end of the square that drops the New Year's Eve Ball. It looks north, straight up the "bow tie" where Broadway crosses Seventh Avenue, so the frame is filled by the square's giant digital billboards, with the pedestrian plazas below and the traffic of both avenues running through the middle. Because the square never really empties, the picture changes all day: commuters and tour groups in the morning, crowds around the plazas in the afternoon, and after dark the screens light the whole scene. On 31 December this is one of the closest public views of the countdown crowd. Use it to see how busy the square is before you go, or simply to watch New York go by.

Before publishing, check two claims against EarthCam's page: "south end" and "bow tie".

**Example 2: Lamai Beach, Teddy Weed Beach Club** (existing record: Streets of Thailand, east coast of Koh Samui, Gulf of Thailand). The current description has only 24 words.

> This camera is streamed by Streets of Thailand from a beach club on Lamai, the second-longest beach on Koh Samui, on the island's east coast. It faces the Gulf of Thailand, so you see the sand, the shallow water and the beachfront life of one of the island's busiest stretches. [Research: which way the camera faces, what is in frame (rocks, boats), monsoon season effect on the sea (source: TAT or Koh Samui tourism).] Visitors use it to check the sea and the weather before heading to the beach.

The bracketed part must be filled from a source. "Second-longest beach" also needs a source check.

**Example 3: Solitude Snow Stake** (existing record: Solitude Mountain Resort, official, Utah). This is the thinnest page, with 53 unique words.

> Solitude Mountain Resort runs this camera on its snow stake behind the Powderhorn ski patrol building. A snow stake is a marked post that shows how much new snow has fallen, so this is the quickest way to judge the overnight snowfall at Solitude before driving up Big Cottonwood Canyon. [Research: stake units, inches or cm; elevation of the stake (resort page); when the stake is cleared each day.] Skiers check it early in the morning on storm days.

Before publishing, verify the Big Cottonwood Canyon detail and the bracketed facts on the resort's page.

**Related-cameras block:** 6 cameras, in this order:
1. same city;
2. same category within 300 km;
3. same category in the same country.

Nearby cameras already exist; adding step 2 is a code change.

## 5. Homepage, category and country content

Outlines, with every number generated from data at build time:
- **Homepage (≈ 800 words):**
  - what the site is;
  - how cameras are verified (no fake "live");
  - streams belong to their owners;
  - free, no account;
  - by continent, top countries and categories, with links;
  - FAQ (already in place).
- **Category (≈ 500–600 words):**
  - what the type of camera shows;
  - what to look for;
  - best regions, linking to category × country pages;
  - the seasonal angle (ski = snow checks, beaches = surf and weather);
  - live counts.
- **Top-20 countries (≈ 600 words):**
  - regions and state hubs;
  - most-watched places;
  - time zone and best viewing hours;
  - seasonal notes;
  - a list of cameras by city.

Each paragraph must contain facts specific to that country; no shared filler. I'll write these once you confirm the state-hub plan, because they link to the hubs.

## 6. Technical checklist

| Item | Status |
|---|---|
| XML sitemap index with page, place, category, camera, video and locale groups | ✔ |
| Video sitemap (734, embeddable verified cameras) | ✔ (requires auto-start or a page-load player) |
| robots.txt (search allowed, AI training blocked, sitemap declared) | ✔ |
| Self-canonicals; filter URLs `?country=` `?city=` `?category=` → `/cameras/` | ✔ |
| `/search/` noindex, follow | ✔ |
| Pagination: `/cameras/` shows 48 cards plus "Show more"; every camera is also linked from its country or city page as a plain link | ✔ |
| hreflang for 6 locales, reciprocal, x-default | ✔ |
| 404 returns status 404 | ✔ |
| http → https and www → apex redirects | ✔ (`http://www.` takes 2 hops; a Vercel setting) |
| Status freshness (7 days) and offline labels | ✔; daily automation needs an API key |

## 7. 90-day blog calendar (30 articles)

Each article: 1,200–1,800 words. Every camera mentioned must be listed and verified, and every article links to its category, country and camera pages. No search volumes are given; check demand in GSC or Google Trends before writing.

| Wk | Title (H1) | Primary topic | Links to |
|---|---|---|---|
| 1 | Best Live Webcams in the World (2027) | live webcams | home, top 10 cameras |
| 1 | Times Square Live Cams: Every View Compared | times square live cam | NYC city, 2 cameras |
| 2 | Best Ski Live Cams to Check Snow Before You Go | ski resort webcams | /live-cams/ski-resorts/ |
| 2 | Mount Fuji Live Cams: Where to See Fuji Right Now | mount fuji live camera | 19 Fuji cameras, Japan |
| 3 | Best Beach Live Cams in the USA | beach cams usa | beaches, US |
| 3 | Shibuya Crossing Live Cam Guide | shibuya live cam | Tokyo, Shibuya cameras |
| 4 | Volcano Live Cams: Etna, Sakurajima and More | volcano webcam | volcanoes |
| 4 | Venice Live Webcams: Grand Canal, Rialto, St Mark's | venice webcam | Venice city |
| 5 | Airport Live Cams for Plane Spotting | airport webcam | airports |
| 5 | Best Live Cams in Japan | japan live cam | Japan |
| 6 | Wildlife Live Cams: Watch Animals in Real Time | wildlife cam | wildlife |
| 6 | Thailand Live Cams: Bangkok, Koh Samui, Phuket Area | thailand live cam | Thailand |
| 7 | Harbor and Port Live Cams Around the World | harbor cam | harbors |
| 7 | How We Verify a Live Webcam (and Why Many Are Fake) | trust and verification | about, statistics |
| 8 | Train and Railway Live Cams | railway webcam | railways |
| 8 | Italy Live Cams: From the Alps to Sicily | italy webcam | Italy |
| 9 | New Year's Eve Live Cams Around the World | new years eve live cam | city cameras |
| 9 | Weather Webcams: Check Conditions Anywhere | weather webcam | weather-views |
| 10 | Australia Live Cams: Sydney Harbour and Beyond | australia webcam | Australia |
| 10 | Best Live Cams in Florida | florida live cam | FL state hub |
| 11 | Temples and Sacred Sites on Live Cam | temple live cam | sacred-sites |
| 11 | Spain Live Webcams: Canary Islands to the Pyrenees | spain webcam | Spain |
| 12 | Live Cams for Cherry Blossom Season in Japan | sakura live cam | Japan (seasonal; publish in Feb) |
| 12 | Best Live Cams in Utah and Colorado Ski Country | utah ski cam | US state hubs |
| 12 | France Live Webcams: Paris, Alps, Pyrenees | france webcam | France |
| 12 | UK Live Cams: London, Abbey Road and Coastal Views | uk live cam | UK |
| 12 | Canada Live Cams: Whistler, Niagara and More | canada webcam | Canada |
| 12 | Sunrise and Sunset Live Cams by Time Zone | sunrise live cam | daylight-now |
| 12 | Busiest Streets in the World on Live Cam | street live cam | city-views |
| 12 | Live Cams for Northern Lights (only if a verified camera exists) | aurora live cam | — |

**India:** there is no India coverage yet (0 cameras). India keywords should wait until verified Indian cameras exist; pages without cameras would be thin.

## 8. Keyword master list (by page; volumes need GSC, Google Trends or Keyword Planner)

- **Core → home:** live cams, live webcams, live camera, world live cams, free live webcams, live webcams around the world.
- **Category → `/live-cams/[cat]/`:** beach live cams, ski resort webcams, volcano live cam, airport webcam, harbor cam, wildlife live cam, railway webcam, temple live cam, city live cam, weather webcam, traffic cam (tourist views only), mountain webcam, nature live cam, tourist attraction live cam.
- **Country → country page:** usa live cams, japan live cam, uk live cams, australia live cams, thailand live cam, spain webcams, france webcams, canada live cams, italy webcams (then all 43).
- **State → state hubs:** florida live cams, california webcams, utah ski cams, new york live cams, hokkaido live camera, new south wales webcams.
- **City → city pages:** new york live cam, tokyo live cam, venice webcam, las vegas live cam, sydney live cam, bangkok live cam, london live cam, koh samui webcam.
- **Landmark → camera pages:** times square live cam, shibuya crossing live cam, mount fuji live camera, rialto bridge webcam, mount etna live cam, abbey road crossing live cam, niagara falls live cam, fremont street live cam.
- **Use-case → category, state and blog:** check snow before skiing, surf cam, plane spotting live, new year's eve live cam, weather in [city] now.
- **Questions → FAQ and blog:** "is times square cam live 24/7", "where can I watch mount fuji live", "are live webcams free".

## 9. Off-page growth

**Outreach email** (draft; send only after your approval):

> Subject: [Resort/Board name]'s webcam is now featured on GlobeLiveCams
>
> Hello [name], your [camera name] webcam is listed on GlobeLiveCams at [URL]. Each listing credits you as the owner and links to your official page. The page also gives visitors context: what the camera shows, the local time and nearby cameras. If you find it useful, a link from your webcams page would help travellers find more views of [place]. If you'd like anything changed or removed, reply and we'll do it the same day. Thank you, [your name], GlobeLiveCams.

**Targets:** owners of cameras we already list (EarthCam, ski resorts such as Solitude, Japanese broadcasters, tourism boards), plus local travel blogs that write about those places.

**"Add this live cam to your site" widget:**
- Do it as a small HTML snippet: the owner's own YouTube embed plus a credit link back to our camera page.
- It must never use our own player, and the widget is offered only for cameras whose owners allow embedding (all 753 currently do).
- This is a code change. I'll build it on your go-ahead.

**Live Cam of the Day:**
- One verified, currently live camera a day, rotating countries.
- A static `/camera-of-the-day/` page, rebuilt daily on deploy.
- A short social text with the camera's link.
- This needs your real social accounts. Add them to `SITE.social` when they exist.
