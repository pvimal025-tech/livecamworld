# 10. Search Console review and next steps, 15 December 2026

Sources: the two Search Console exports of 15 December 2026 (Coverage and Performance on Search), a check of the live site on the same day, and the competitor homepages. Rankings and AI citations cannot be guaranteed.

## 1. What the data shows

**The exports cover 8–12 December 2026, and impressions only start on 10 December.** That is three days, so treat every figure below as a first sighting, not a trend.

| Measure | Value |
|---|---|
| Impressions | 176 (20 on 10 Dec, 47 on 11 Dec, 109 on 12 Dec) |
| Clicks | 7 |
| Click rate | 3.98% |
| Countries with impressions | 54 |
| Devices (impressions / average position) | Mobile 104 / 16.8 · Desktop 65 / 41.9 · Tablet 7 / 16.7 |
| Indexed pages (12 Dec) | 7 |
| Not indexed | 7: 4 noindex, 2 redirects, 1 crawled but not indexed |

These match the figures in the brief.

**Pages:** both `https://www.globelivecams.com/` (81 impressions) and `https://globelivecams.com/` (67) appeared. Five of the six pages with impressions were www addresses. This was the www/non-www conflict found on 14 December.

**Queries:** 58 different queries, almost all with 1 or 2 impressions. The useful signals:

| Query | Impressions | Position | Reading |
|---|---|---|---|
| livecams | 19 | 9.8 | The only query with volume; page 1 already |
| free live cams | 4 | 65.5 | Far from page 1 |
| world/global camera, webcams worldwide and similar (about 25 variants) | 1–3 each | mostly 35–85 | The head terms: homepage, long-term work |
| rusia live, russian webcam, live cam russia | 5 | 7–58 | Russia page |
| cam brazil, live cameras brasil ao vivo, brazilian cam, webcam brasil | 5 | 2–84 | Brazil page, with 1 click |
| webcam du monde (French), webcam weltweit (German), kamerki świat (Polish), 해외라이브캠 (Korean), cameras ao vivo pelo mundo (Portuguese), سایت پخش زنده دنیا (Persian) | 1–2 each | 5–87 | Demand in other languages exists |

Brand searches: none yet ("globe cam", "globocam" and "globe cameras" are generic words, not the brand).

## 2. Verified state of the live site (15 December 2026)

`npm run check:live` passed after the 14 December deployment:

- `www`, `http` and missing-slash addresses redirect once to `https://globelivecams.com/…`. Http-plus-www takes two hops (Vercel's https redirect, then ours), which is harmless.
- Unknown addresses return 404.
- All 723 sitemap URLs answer.
- Canonicals name the non-www address.

So the www/non-www conflict in the exports is **fixed on the site**. Search Console will show it clearing over the coming weeks as Google re-crawls.

**Expected exclusions** (the export does not list URLs, so these are the likely ones):

- "Page with redirect" (2): the old www and http addresses. This is correct and needs no action.
- "Excluded by noindex" (4): pages we keep out on purpose, such as search results and pages whose cameras are not yet verified.
- "Crawled, currently not indexed" (1): normal for a new site.

Check the URL lists in Search Console. Act only if a page you want indexed appears there.

## 3. Changes made on 15 December 2026

| Change | Files | Why |
|---|---|---|
| New page `/statistics/` with directory figures by continent, type and country, plus recent additions. Every number comes from the camera data at build time | `src/pages/statistics.astro`, `src/styles/global.css` (table style) | Requested, citable facts for AI answers and journalists, and a natural link target |
| Linked from the footer, HTML sitemap, About page, `llms.txt` and the pages sitemap | `Footer.astro`, `sitemap.astro`, `about.astro`, `llms.txt.ts`, `src/lib/sitemap.ts` | Discoverable |
| "Report a problem" link on every camera page, opening an email with the camera's address filled in | `src/pages/camera/[id].astro` | Requested, and the quickest way to hear about broken streams |

Build result: 756 pages and 724 sitemap URLs, with all checks passing. The statistics page and a camera page showed no console errors and no sideways scrolling on a phone.

**Correction:** the 14 December summary said 45 countries. The cameras are in **43** countries and territories; the other 2 are in the data file without cameras. The statistics page shows the correct figure.

## 4. Already in place (no change needed)

The 20-phase work of 14 December already covers these parts of the brief ([09-master-report.md](09-master-report.md)):

- Canonicals and redirects; sitemap index split by page type; robots.txt.
- Dynamic titles, descriptions and Open Graph tags.
- Structured data: Organization, WebSite, BreadcrumbList, CollectionPage/ItemList, VideoObject, Place and FAQ.
- Indexing rules that keep thin pages out of search.
- Verification method and corrections policy, on the About page.
- Nearby cameras by real distance, local time on camera pages, live and offline labels from real checks.
- Analytics events, the camera checker, and IndexNow.

**Not done on purpose:**

- **Translated pages.** The first non-English demand is real but tiny (about 10 impressions). Translations need human review to avoid thin or wrong pages. Start one language only when a language's queries reach a few hundred impressions a month; French and Portuguese are the current leaders.
- **Indexing API.** Google allows it for livestream pages with BroadcastEvent markup. That markup needs a real broadcast end time, and these streams run without one. It also needs a Google Cloud service account on your Search Console property. Not worth it now.
- **Separate policy pages** (editorial, verification, attribution, corrections). The About page already covers them in one place. Splitting them would create thin pages.
- **Favourites and recently viewed.** Useful for returning visitors, but they don't help search, and traffic is too small to judge. Revisit at 90 days.
- **Video indexing.** Video results need the player to load without a click. That is the `loadPlayerOnClick` setting, still your decision (master report, section 14).

## 5. Competitor snapshot (homepages, 15 December 2026)

| Site | Homepage title | Languages | Structured data seen |
|---|---|---|---|
| EarthCam | "EarthCam - Webcam Network" | English only, no canonical tag | Organization |
| SkylineWebcams | "Live HD Cams from the World! - SkylineWebcams" | 11 languages with hreflang | WebPage, Organization |
| LivePublicWebcams | "Live Public Webcams – Watch Live Cams From Around the World" | 5 languages with hreflang | WebSite, FAQPage |
| WebcamTaxi | Refused automated requests (403) | – | – |
| LiveCity | Not read (redirect not followable from this machine) | – | – |
| WorldCam | Not read (certificate error from this machine) | – | – |

What this means:

- The big directories compete on inventory and many languages.
- LivePublicWebcams is the closest match: a small, hand-checked directory with a map. It claims 118 cameras in 26 countries; GlobeLiveCams now lists 430 in 43.
- The advantages to press are verified operator details, last-check dates on every page, real nearby-camera distances, `/daylight-now/` and the statistics page.
- None of their text or images was copied.

## 6. Next 30 / 60 / 90 days

| When | Action | Measure |
|---|---|---|
| Now | In Search Console: submit `https://globelivecams.com/sitemap.xml`, remove any www sitemap, and request indexing for `/`, `/statistics/`, `/countries/europe/`, `/united-kingdom-live-cams/`, `/japan-live-cams/` and `/live-cams/volcanoes/` | Indexed pages rise from 7 |
| Now | Deploy this update (statistics page and report link) | `npm run check:live` passes |
| 30 days | Watch the Pages report: indexed count, "Duplicate, Google chose different canonical" falling. Re-check streams weekly (`npm run verify:youtube -- --write`). Export Performance again | At least 300 indexed pages; www impressions fading |
| 60 days | Compare queries by page. For pages at positions 4–20, rewrite the intro to answer the query directly, from real camera facts. Add cameras where Russia and Brazil queries appear | Click rate on those pages |
| 90 days | If one language passes a few hundred impressions a month, plan a reviewed pilot. Contact operators about linking, with your approval. Review favourites | Non-brand clicks per week; referring sites |

**KPIs to track monthly:** indexed pages by sitemap file, impressions and clicks (brand and non-brand separately), average position for the homepage and the top 10 country pages, the share of cameras live at the last check, and referring domains.
