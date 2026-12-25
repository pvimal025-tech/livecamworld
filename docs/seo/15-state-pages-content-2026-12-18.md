# GlobeLiveCams: state pages, content and plan update (2026-12-18)

Follows your decisions on report 14. Everything below is built and checked locally (`npm run build`: 1,241 pages, 1,211 sitemap URLs, "All checks passed"). **Nothing is deployed.**

## 1. Indexing (bug 1): waiting for your Search Console export

I'll work only from the reasons in your Pages report. What each reason usually means here:

| GSC reason | Typical cause on a new site | What we would do |
|---|---|---|
| Discovered – currently not indexed | Google knows the URL but hasn't crawled it yet (crawl budget or priority) | Strengthen internal links to those pages (state pages now add a layer); request indexing only for a few priority URLs; earn links |
| Crawled – currently not indexed | Google crawled the page and judged it not worth indexing yet, often for thin or similar content | Enrich those specific pages first (section 3); they may move up the thinnest-50 queue |
| Duplicate, Google chose different canonical | Two pages look alike | Compare the two URLs and make them distinct, or consolidate |
| Page with redirect / Not found (404) | Old www or old URLs | Usually expected after the non-www move; nothing to fix if the redirect is correct |
| Excluded by noindex | The 18 unverified cameras, /search/, 404 | Expected |

`site:` searches are no longer used as a count.

## 2. State pages (bug 3): built

- **URL:** `/{country}/{kind}/{name}/`. The kind word follows the country: `state` (US), `prefecture` (JP), `province` (CA), `region` (IT, ES). For example `/usa-live-cams/state/florida/`.
- **Unchanged:** existing city URLs. No redirects, no migration.
- **Rule:** a page is built only if the state has **≥ 3 verified cameras in ≥ 2 different cities**. Code: `stateHubs()` in `src/lib/data.ts`.
- **Name clashes:** when a state shares its name with a city, the page says "Hiroshima Prefecture", "Nagano Prefecture" or "New York State", so titles never clash with the city page.
- **Links:**
  - The country page has a "Browse [country] by state" row, and each state heading in its city list links to the state page.
  - City breadcrumbs include the state.
  - The homepage has a "Live cams by state and region" section.
  - Category pages list the states with at least 2 cameras of that type.
  - All 37 pages are in `sitemap-places.xml`.
- **Schema:**
  - CollectionPage with an ItemList of the cameras;
  - an AdministrativeArea, contained in the Country;
  - BreadcrumbList;
  - FAQPage.
- **Content template**, 405–1,059 words per page:
  1. A one-paragraph hand-written introduction (`src/data/state-intros.json`, well-known geography only).
  2. A summary of cameras per city, with links.
  3. A camera grid.
  4. City cards, with each city's named cameras.
  5. "What you can watch": camera types with counts and links to the category pages.
  6. The number of operators.
  7. Local time zones.
  8. A facts box: cameras, newest camera, last checked.
  9. An FAQ: how many cameras, which to watch first, local time, who runs them.

  Every sentence is built from that state's own data.
- **Data added:** regions for 19 Canadian and Spanish cities that had none:
  - **Canada:** Alberta, British Columbia, Ontario.
  - **Spain:** Canary Islands, Andalusia, Balearic Islands, Catalonia, Community of Madrid.

### The 37 qualifying states (from the build)

The "Cameras" column counts all listed cameras; the rule itself uses verified cameras only.

| Country | State / region | Cameras | Cities |
|---|---|---|---|
| USA | California | 34 | 11 |
| USA | Florida | 21 | 10 |
| USA | Colorado | 16 | 6 |
| USA | Wyoming | 14 | 6 |
| USA | Maine | 12 | 3 |
| USA | New York (State) | 11 | 3 |
| USA | Utah | 11 | 2 |
| USA | Idaho | 6 | 2 |
| USA | South Carolina | 6 | 2 |
| USA | Washington | 6 | 2 |
| USA | Hawaii | 4 | 2 |
| USA | Iowa | 4 | 3 |
| USA | Texas | 4 | 3 |
| USA | New Jersey | 3 | 3 |
| USA | Pennsylvania | 3 | 2 |
| Japan | Gunma | 24 | 3 |
| Japan | Hokkaido | 17 | 6 |
| Japan | Yamanashi | 16 | 6 |
| Japan | Kanagawa | 15 | 6 |
| Japan | Ishikawa | 10 | 4 |
| Japan | Shizuoka | 9 | 5 |
| Japan | Hiroshima (Prefecture) | 7 | 4 |
| Japan | Okinawa | 7 | 3 |
| Japan | Nagano (Prefecture) | 5 | 2 |
| Japan | Aichi | 3 | 2 |
| Italy | Veneto | 19 | 3 |
| Italy | Umbria | 12 | 9 |
| Italy | Sicily | 11 | 9 |
| Italy | Liguria | 10 | 8 |
| Italy | Emilia-Romagna | 5 | 5 |
| Italy | Tuscany | 5 | 4 |
| Italy | Apulia | 3 | 2 |
| Italy | Piedmont | 3 | 3 |
| Canada | British Columbia | 10 | 5 |
| Canada | Alberta | 6 | 2 |
| Canada | Ontario | 3 | 3 |
| Spain | Canary Islands | 7 | 5 |

**Not built, too few cameras:**
- Australia: only Sydney has verified cameras, so New South Wales fails the 2-city rule.
- Other US states and Italian regions below the threshold.
- The UK's nations, which would almost duplicate the country page.

## 3. Thin camera pages (bug 2): the thinnest 50, to enrich first

"Unique words" counts words on the page that appear on no more than 3 camera pages. No researched facts have been published yet: each needs a source (section 3.1).

| # | Camera page | Country | Type | Operator | Unique words |
|---|---|---|---|---|---|
| 1 | solitude-snow-stake | US | ski | Solitude Mountain Resort | 53 |
| 2 | mammoth-mccoy-station | US | ski | Mammoth Mountain | 62 |
| 3 | marunuma-kogen-yellow-course | JP | ski | Marunuma Kogen | 64 |
| 4 | solitude-link-lift | US | ski | Solitude | 64 |
| 5 | solitude-moonbeam-lift | US | ski | Solitude | 64 |
| 6 | mammoth-summit | US | ski | Mammoth | 65 |
| 7 | marunuma-kogen-base | JP | ski | Marunuma Kogen | 65 |
| 8 | solitude-eagle-express | US | ski | Solitude | 69 |
| 9 | monterey-bay-aquarium-aviary | US | wildlife | Monterey Bay Aquarium | 70 |
| 10 | solitude-powderhorn-top | US | ski | Solitude | 70 |
| 11 | solitude-sunshine-bowl | US | ski | Solitude | 71 |
| 12 | steamboat-gondola | US | ski | Steamboat Resort | 71 |
| 13 | steamboat-mid-mountain-snow-stake | US | ski | Steamboat | 71 |
| 14 | monterey-bay-aquarium-shark-cam | US | wildlife | Monterey Bay Aquarium | 72 |
| 15 | marunuma-kogen-violet-course | JP | ski | Marunuma Kogen | 73 |
| 16 | sugarloaf-narrow-gauge | US | ski | Sugarloaf | 73 |
| 17 | marunuma-kogen-tree-adventure | JP | mountains | Marunuma Kogen | 74 |
| 18 | solitude-honeycomb-canyon | US | ski | Solitude | 74 |
| 19 | sugarloaf-bullwinkles | US | ski | Sugarloaf | 74 |
| 20 | brundage-centennial-express | US | ski | Brundage Mountain | 75 |
| 21 | solitude-powderhorn-ii-lift | US | ski | Solitude | 75 |
| 22 | brundage-activity-barn | US | ski | Brundage | 76 |
| 23 | brundage-summit | US | ski | Brundage | 76 |
| 24 | kusatsu-onsen-mon-gate | JP | attraction | Kusatsu Town | 76 |
| 25 | kusatsu-shiranesan-fixed-camera | JP | volcano | Kusatsu Town | 76 |
| 26 | mammoth-chair-14-outpost | US | ski | Mammoth | 76 |
| 27 | monterey-bay-aquarium-moon-jellies | US | wildlife | Monterey Bay Aquarium | 76 |
| 28 | marunuma-kogen-entrance | JP | ski | Marunuma Kogen | 77 |
| 29 | monterey-bay-aquarium-sea-nettles | US | wildlife | Monterey Bay Aquarium | 77 |
| 30 | sugarloaf-the-beach | US | ski | Sugarloaf | 77 |
| 31 | kusatsu-ura-kusatsu-mangado | JP | city | Kusatsu Town | 79 |
| 32 | kusatsu-motoshiranesan-camera | JP | volcano | Kusatsu Town | 80 |
| 33 | kusatsu-ura-kusatsu-gensen-hiroba | JP | attraction | Kusatsu Town | 80 |
| 34 | mammoth-woollys-adventure-summit | US | ski | Mammoth | 80 |
| 35 | monterey-bay-aquarium-open-sea | US | wildlife | Monterey Bay Aquarium | 80 |
| 36 | solitude-moonbeam-parking | US | ski | Solitude | 80 |
| 37 | steamboat-champagne-powder-snow-cam | US | ski | Steamboat | 80 |
| 38 | kusatsu-route-292-maeguchi | JP | traffic | Kusatsu Town | 81 |
| 39 | kusatsu-shiranesan-mobile-camera | JP | volcano | Kusatsu Town | 81 |
| 40 | levi-west-chairlift | FI | ski | Levi Ski Resort | 81 |
| 41 | mammoth-main-lodge-woolly | US | ski | Mammoth | 81 |
| 42 | monterey-bay-aquarium-coral-reef | US | wildlife | Monterey Bay Aquarium | 81 |
| 43 | monterey-bay-aquarium-spider-crabs | US | wildlife | Monterey Bay Aquarium | 81 |
| 44 | steamboat-four-points | US | ski | Steamboat | 81 |
| 45 | steamboat-square | US | ski | Steamboat | 81 |
| 46 | steamboat-thunderhead-lodge | US | ski | Steamboat | 81 |
| 47 | snow-king-mid-mountain | US | ski | See Jackson Hole | 82 |
| 48 | sugarloaf-snow-stake | US | ski | Sugarloaf | 82 |
| 49 | brundage-bear-cam | US | ski | Brundage | 83 |
| 50 | deerfield-beach-beach-cam | US | beaches | City of Deerfield Beach | 83 |

### 3.1 Research batches

These 50 come from only 10 operators, so the research is done per operator: one official source page covers many cameras.

| Batch | Cameras | Official source to read | Facts to collect per camera |
|---|---|---|---|
| Solitude | 11 | solitudemountain.com webcams and trail map | lift or run shown, elevation, direction, snow-stake units |
| Mammoth | 6 | mammothmountain.com webcams and trail map | location on the mountain, elevation |
| Steamboat | 6 | steamboat.com webcams | location, what the snow cam measures |
| Monterey Bay Aquarium | 9 | montereybayaquarium.org live cams pages | exhibit, species shown, feeding times if published |
| Kusatsu Town | 7 | Kusatsu town site and the Japan Meteorological Agency (for Kusatsu-Shirane) | viewpoint, what is in frame, volcano alert source |
| Marunuma Kogen | 5 | marunuma.jp | course and lift shown |
| Sugarloaf | 4 | sugarloaf.com | lift or area, elevation |
| Brundage | 4 | brundage.com | location, wildlife-cam context |
| Levi, Snow King, Deerfield Beach | 3 | official pages | viewpoint, direction |

Each fact goes into the new optional fields (`viewDirection`, `landmarks`, `bestTime`, `whyWatch`) with a source note. Facts marked "to check" are not published. Adding the fields to the schema and page template is a small code change I can make when the first batch of facts is ready.

## 4. Auto-start (decision 1): kept, plus the listing-page test

- **Camera pages:**
  - the player still auto-starts, muted, after the page has loaded;
  - in Europe it waits for consent;
  - it's in the initial page as a `<noscript>` iframe for crawlers without JavaScript;
  - VideoObject with `embedUrl` is unchanged;
  - video sitemap: 734 URLs.
- **Listing pages:** I checked `/usa-live-cams/`, `/usa-live-cams/new-york/`, `/live-cams/beaches/`, `/usa-live-cams/state/florida/`, `/cameras/` and the homepage. **They already load no YouTube player.** Each card is a thumbnail linking to the camera page; the one iframe on each page is GTM's `<noscript>` frame. So the "test change" is already how the site works.
- **Will it hurt video indexing? No.** Google indexes a video on its *watch page*, the camera page, and our video sitemap lists only camera pages. Listing pages were never video watch pages, so nothing to revert.
- **Other lightening already in place:** the player starts after the `load` event; GTM loads when idle; thumbnails are 320 px; below-the-fold images lazy-load. Lab mobile LCP is 0.9–1.4 s (report 13).

## 5. Content (tasks A–D)

| Item | Result | Words of paragraph text |
|---|---|---|
| A. Homepage | New "Live cams by state and region" section linking all 37 state pages, grouped by country | 1,065 (target 800–1,000) |
| B. 14 category pages | New "About [type]" guide (2–3 hand-written paragraphs each, in `src/data/guides.json`) plus "Where to find" by country and by state, with counts and links | 399–990; 9 of 14 at 500 or more |
| C. Top-20 country pages | New hand-written viewing guide (time zone, seasons, what the cameras show), checked against the actual camera list, plus a "What you can watch" paragraph built from data | 257–899; JP 713, US 899, IT 701, GB 691 |
| D. State template | Section 2 | 405–1,059 |

**Why some pages are below target:**
- Kenya, Botswana, Finland, Curaçao and Sint Maarten have 5–10 cameras each.
- The smallest categories (traffic 17, volcanoes 17, railways 18) are in the same position.
- More words there would be filler, which your own rule forbids. The way to grow those pages is more verified cameras.
- The 2026-12-18 country guides were checked against the camera list. Taiwan's and the US's first drafts named things we don't list, and both were corrected before the build.

## 6. Blog calendar (task E): with the new state links

| Wk | H1 | Main links |
|---|---|---|
| 1 | Best Live Webcams in the World (2027) | `/`, `/cameras/`, top camera pages |
| 1 | Times Square Live Cams: Every View Compared | `/usa-live-cams/new-york/`, `/usa-live-cams/state/new-york/` |
| 2 | Best Ski Live Cams to Check Snow Before You Go | `/live-cams/ski-resorts/`, `/usa-live-cams/state/colorado/`, `/usa-live-cams/state/utah/`, `/japan-live-cams/prefecture/hokkaido/` |
| 2 | Mount Fuji Live Cams: Where to See Fuji Right Now | `/japan-live-cams/prefecture/yamanashi/`, `/japan-live-cams/prefecture/shizuoka/` |
| 3 | Best Beach Live Cams in Florida | `/usa-live-cams/state/florida/`, `/live-cams/beaches/` |
| 3 | Shibuya Crossing Live Cam Guide | `/japan-live-cams/tokyo/` |
| 4 | Volcano Live Cams: Etna, Kusatsu-Shirane and More | `/live-cams/volcanoes/`, `/italy-live-cams/region/sicily/`, `/japan-live-cams/prefecture/gunma/` |
| 4 | Venice Live Webcams: Grand Canal, Rialto and the Lagoon | `/italy-live-cams/venice/`, `/italy-live-cams/region/veneto/` |
| 5 | Airport Live Cams for Plane Spotting | `/live-cams/airports/`, `/spain-live-cams/region/canary-islands/` |
| 5 | Best Live Cams in Japan | `/japan-live-cams/` and its 10 prefecture pages |
| 6 | Wildlife Live Cams: Watch Animals in Real Time | `/live-cams/wildlife/`, `/kenya-live-cams/` |
| 6 | Thailand Live Cams: Bangkok and Koh Samui | `/thailand-live-cams/` |
| 7 | Harbor and Port Live Cams Around the World | `/live-cams/harbors/`, `/usa-live-cams/state/maine/`, `/italy-live-cams/region/liguria/` |
| 7 | How We Verify a Live Webcam | `/about/`, `/statistics/` |
| 8 | Train and Railway Live Cams | `/live-cams/railways/` |
| 8 | Italy Live Cams: From the Alps to Sicily | `/italy-live-cams/` and its 8 region pages |
| 9 | New Year's Eve Live Cams Around the World | `/usa-live-cams/state/new-york/`, city pages |
| 9 | Weather Webcams: Check Conditions Anywhere | `/live-cams/weather-views/` |
| 10 | Best Live Cams in California | `/usa-live-cams/state/california/` |
| 10 | Canary Islands Live Cams | `/spain-live-cams/region/canary-islands/` |
| 11 | Temples and Sacred Sites on Live Cam | `/live-cams/sacred-sites/` |
| 11 | Hokkaido Live Cams: Snow, Sapporo and Ski Resorts | `/japan-live-cams/prefecture/hokkaido/` |
| 12 | Cherry Blossom Live Cams in Japan (publish in February) | Japan prefecture pages |
| 12 | Ski Cams in Utah, Colorado, Wyoming and Idaho | the 4 US state pages |
| 12 | British Columbia and Alberta Live Cams: Whistler to the Rockies | `/canada-live-cams/province/british-columbia/`, `/canada-live-cams/province/alberta/` |
| 12 | UK Live Cams: London and the South Coast | `/united-kingdom-live-cams/` |
| 12 | Maine Live Cams: Lighthouses, Harbours and Ski Slopes | `/usa-live-cams/state/maine/` |
| 12 | Sunrise and Sunset Live Cams by Time Zone | `/daylight-now/` |
| 12 | Busiest Streets in the World on Live Cam | `/live-cams/city-views/` |
| 12 | Hawaii Live Cams | `/usa-live-cams/state/hawaii/` |

The aurora article was dropped from the list in report 14. A Northern Lights camera is listed (Tromsø, Norway); once it is confirmed live in the aurora season, the article can return as a Norway piece.

## 7. India (decision 2): sourcing task added

90-day plan, weeks 5–8: **add the first 10 India cameras.**
- **Target places:** Goa, Mumbai, Delhi, Jaipur, Varanasi, Kerala, Rishikesh, Manali, Udaipur and Agra.
- **Same rules as every camera:** a public stream, embedding allowed, owner identified, location confirmed.
- **Pages:** an India country, state or city page is created only after its cameras are verified; the existing build rules do this automatically.
- **Leads:** live darshan streams that temples publish themselves are a likely starting point for Varanasi and Rishikesh; each still needs the usual checks.

## 8. Off-page (task F): drafts for your approval, nothing sent

**Final outreach email draft:**

> Subject: Your [camera name] webcam on GlobeLiveCams
>
> Hello [first name],
>
> GlobeLiveCams (https://globelivecams.com/) is a free directory of public live webcams. Your [camera name] stream is listed at [camera page URL], credited to [owner name] and linked to your official page, with the local time and other cameras nearby in [place].
>
> We only embed your public YouTube stream; we don't record or rehost it. If you'd like anything changed (the description, a link, or removal), just reply and we'll do it within one working day.
>
> If you find the page useful, a link from your webcams page would help viewers find more views of [place]. There's no obligation.
>
> Thank you,
> [your name]
> GlobeLiveCams

**Embed widget** (to build after approval): "Add this live cam to your site" on camera pages.
- It produces a snippet with the owner's own YouTube embed and a credit link to our camera page.
- It's offered only where the owner allows embedding.

**Live Cam of the Day** (to build after approval):
- A static `/camera-of-the-day/` page that picks one verified, live camera per day, rotating countries.
- A ready-to-post social text.
- Your real social profiles go into `SITE.social` when they exist.

## 9. Files changed in this step

| File | Change |
|---|---|
| `src/lib/data.ts` | `stateHubs()`, `stateUrl()`, `stateHubFor()`, `regionKind()`, `regionSlug()`, thresholds |
| `src/pages/[country]/[kind]/[region].astro` | **new**: state, prefecture, province and region pages |
| `src/data/state-intros.json` | **new**: 37 one-paragraph introductions |
| `src/data/guides.json` | **new**: 14 category guides, 20 country guides |
| `src/data/cities.json` | `region` added to 19 Canadian and Spanish cities |
| `src/pages/[country]/index.astro` | state links, guide, "What you can watch" |
| `src/pages/[country]/[city].astro` | state in breadcrumb |
| `src/pages/live-cams/[category].astro` | guide, "Where to find" by country and state |
| `src/pages/index.astro` | "Live cams by state and region" section |
| `src/lib/sitemap.ts` | state pages in `sitemap-places.xml` |
| `src/layouts/BaseLayout.astro` | title suffix only when it fits in 60 characters (report 14) |
| `src/pages/camera/[id].astro`, `countries/[continent].astro`, `live-cams/[category].astro`, `[country]/index.astro`, `[country]/[city].astro` | description limit 155 (report 14) |

Earlier on 2026-12-18 (report 13, also not deployed): INP and mobile fixes, homepage metadata, camera counts.

## 10. What needs your approval before deploying

1. **The whole build:** INP and mobile fixes, the new homepage title, H1 and description, corrected camera counts, 37 state pages, and the new guides.
2. **The hand-written text:** 37 state introductions and 34 guides. They use general facts only, but please read them; you know your audience. See `src/data/state-intros.json` and `src/data/guides.json`.
3. **Run `npm run verify:youtube -- --write` and rebuild just before deploying**, so "live" badges and video data are fresh.
4. **After deploying:** submit `sitemap.xml` in Search Console and request indexing for a handful of URLs (report 14, weeks 1–4), including 3–4 state pages such as Florida, California, Hokkaido and Veneto.
5. **Not yet approved, nothing sent or built:** the outreach email, the embed widget and Live Cam of the Day.
