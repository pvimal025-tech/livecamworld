# 9. SEO, GEO and AEO report and growth plan

14 December 2026. Covers the 20-phase brief. Rankings, indexing and AI citations cannot be guaranteed; nothing here promises them.

**Status: changes are in the project and tested locally. They are not live until the site is deployed.**

Contents: [Root causes](#1-root-causes) · [Before and after](#2-before-and-after) · [Changes](#3-what-changed-and-why) · [Keyword map](#4-keyword-to-page-map) · [Architecture](#5-architecture) · [International](#6-international) · [Test results](#7-test-results) · [Deploy](#8-deploy-and-roll-back) · [Your checklist](#9-owner-checklist) · [Inventory](#10-camera-inventory) · [Content](#11-content) · [Authority](#12-links-and-authority) · [Roadmap](#13-roadmap) · [Limitations](#14-limitations-and-open-decisions)

## 1. Root causes

| # | Severity | Confirmed problem | State |
|---|---|---|---|
| 1 | Critical | **The live site still serves every page on both www and non-www, and its canonicals name www.** Google chose non-www, so its signals conflict. | Fixed in the project, **waiting for deployment** |
| 2 | High | Little authority and a new domain competing with networks that have run for decades (EarthCam since 1996, SkylineWebcams). | Needs time, inventory and links (sections 10 to 12) |
| 3 | High | Camera pages cannot be indexed as videos. Google says not to rely on a click to load a video, and our player loads on click. | Switch built, off by default: owner decision (section 14) |
| 4 | High | `VideoObject.contentUrl` pointed to a YouTube page. Google requires the video file itself or no value. | Fixed |
| 5 | Medium | "Recently added" on the homepage showed the **oldest** cameras. | Fixed |
| 6 | Medium | No pages for continents; the cards led to the map. | Fixed: 4 pages that have enough verified cameras |
| 7 | Medium | Claims without evidence ("most watched", "people most often look for", "popular searches"). | Removed |
| 8 | Medium | Camera pages did not show when they were last checked or what was found. Offline pages offered no alternative. | Fixed |
| 9 | Medium | 59 of 120 titles were long enough to be cut in search results. | 16 of 125 left, all with long place names |
| 10 | Medium | AI training crawlers were allowed by default. | Blocked by default; AI search crawlers stay allowed |
| 11 | Low | `/search/` was blocked in robots.txt, so crawlers could never see its `noindex`. | Fixed |
| 12 | Low | The connection hint for YouTube images was set up so that browsers could not use it. | Fixed |
| 13 | Low | The footer linked to unindexed countries; footer headings cluttered the page outline. | Fixed |
| 14 | Low | One British Virgin Islands camera had no local time. | Fixed |

Checked and **not** a problem: invalid addresses answer 404, pages are plain HTML, all sitemap URLs answer 200, no hidden `noindex` headers, no orphan pages, no duplicate titles or descriptions.

## 2. Before and after

Measured on two local builds: the backup from before this work, and the current project.

| Measure | Before | After |
|---|---|---|
| Pages / indexable pages | 156 / 120 | 161 / 125 (no page removed, none lost indexing) |
| Titles over 60 characters (indexable pages) | 59 | 16 |
| Homepage links to unindexed pages | 22 | 8 |
| Homepage HTML | 287 KB | 251 KB |
| JavaScript and CSS | 66 KB | 66 KB |
| Streams last checked | 9 to 11 December | 14 December: 59 live, 3 offline, all 62 embeddable |
| Sitemap | 1 file | index with 4 files |
| Analytics events | page views only | 8 events |
| Faults the build refuses to publish | data errors | data errors and all page checks in section 7 |

Lab speed, simulated slow phone, middle of three runs, two rounds each. The differences are within normal variation, so read this as "no slower", not "faster":

| Page | LCP before | LCP after | CLS after |
|---|---|---|---|
| Homepage | 1.3 to 1.6 s | 1.2 to 1.4 s | 0.005 |
| Camera | 1.4 to 1.5 s | 1.4 to 1.7 s | 0 to 0.02 |
| Category | 1.3 to 1.5 s | 1.3 to 1.6 s | 0 |
| City | 1.1 to 1.6 s | 1.2 to 1.5 s | 0 |

These are below Google's limits (LCP 2.5 s, CLS 0.1). INP and real-visitor results are unmeasured. Tag Manager was blocked during the test so as not to send fake visits; it adds some weight on the live site.

## 3. What changed and why

| Files | Change | Why |
|---|---|---|
| `src/lib/data.ts` | Continent rules, distance between cameras, nearby cameras, time zone for the British Virgin Islands; related cameras avoid offline ones | Better links and alternatives |
| `src/lib/seo.ts` | One place for titles and structured data, with a fixed ID per country, city and page | Consistent facts about each place |
| `src/lib/sitemap.ts`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[group].xml.ts` | Sitemap index with pages, places, categories and cameras | Search Console can then report indexing per page type |
| `src/pages/robots.txt.ts`, `src/config.ts` | Training crawlers blocked, search crawlers allowed; two switches (`allowAiTraining`, `loadPlayerOnClick`) | Owner control |
| `src/pages/countries/[continent].astro` | Europe, Asia, North America, Africa | Real hub pages with their own lists and answers |
| `src/pages/daylight-now.astro` | Local time and daylight in 34 cities | Useful tool that other sites have a reason to link to |
| `src/pages/camera/[id].astro` | Operator, verification and last check shown; offline notice with live alternatives; nearby cameras; corrected video data | Trust, and useful pages when a stream is down |
| `src/components/YouTubePlayer.astro` | Player works without JavaScript; optional always-loaded mode | Accessibility, video indexing |
| `src/pages/index.astro`, `search.astro`, `Footer.astro`, `search-index.json.ts` | Fixes 5, 7 and 13; links go straight to indexable pages | Accuracy and crawling |
| Country, city, category, list pages | Shorter titles, continent breadcrumbs, structured data | Search results |
| `about`, `contact`, `faq`, `privacy-policy`, `sitemap`, `llms.txt` | Corrections policy, information for camera operators, six new answers, accurate analytics wording | Trust and direct answers |
| `src/scripts/track.ts`, `BaseLayout.astro`, `ShareBar.astro` | Eight events for Tag Manager | Measurement ([details](08-measurement.md)) |
| `src/data/*.json` | Fresh stream checks; two city and two country texts without unsupported claims; continent introductions | Accuracy |
| `scripts/validate-data.mjs`, `test-dist.mjs`, `check-live.mjs`, `indexnow.mjs`, `package.json` | New checks, health report, live-site check | Quality control |
| `vercel.json`, `public/vercel.json` | Content type for the new sitemap files | Correct delivery |

## 4. Keyword-to-page map

[keyword-map.csv](keyword-map.csv) gives 120 of the 125 indexable pages one main keyword, supporting keywords and an intent (contact, sitemap and the three policy pages target no search). No main keyword is used twice, which avoids pages competing with each other. It has **no search volumes**, because no keyword tool or Search Console data was available. Fill them from Keyword Planner or Search Console. Background: [keyword-research.csv](keyword-research.csv).

Excluded on purpose: camera shopping, private security cameras, surveillance and adult searches.

## 5. Architecture

```
Home
├─ /countries/ → /countries/{continent}/ → /{country}-live-cams/ → /{country}-live-cams/{city}/ → /camera/{id}/
├─ /live-cams/ → /live-cams/{type}/ → /camera/{id}/
├─ /cities/, /cameras/, /world-map/, /daylight-now/
└─ /about/, /faq/, /contact/ and policies
```

Every indexable page is at most 2 clicks from the homepage. All existing addresses are unchanged.

| Page | Exists when | Indexed when |
|---|---|---|
| Camera | listed | verified |
| Country, city | 1 listed camera | 1 verified camera |
| Type | 1 listed camera | 3 verified cameras |
| Continent | 3 verified cameras in 2 countries | always |

Landmarks have no separate page: the camera page is the landmark page, so the two never compete.

## 6. International

English stays the only language for now. No translated pages exist, so there is **no hreflang**, and visitors are not redirected by location. Start with one Spanish pilot after the English pages are indexed, only with full human-reviewed translations. The steps are in [06](06-international-and-content-roadmap.md). Choose the next languages from Search Console's country report, not from guesses.

## 7. Test results

| # | Acceptance check | Result |
|---|---|---|
| 1 | Preferred URLs answer 200 | **Passed live** for the 120 current URLs; the 5 new ones need deployment |
| 2 | Other hosts redirect permanently | **Failed live** (www answers 200). **Passed in simulation**: 13 of 13 routes, no loops. Retest after deployment |
| 3 | One correct canonical per page | Passed locally; **live canonicals still say www** |
| 4 | robots.txt reachable and valid | Passed locally; live file is reachable but names www |
| 5 | Sitemaps reachable and valid | Passed locally; new files need deployment |
| 6 | Sitemap URLs match canonicals | Passed locally |
| 7 | Content visible to crawlers | Passed: it is in the HTML |
| 8 | Internal links to all valuable pages | Passed: 10,957 links, none broken, no orphans |
| 9 | Unique metadata | Passed |
| 10 | Structured data matches the page | Passed our own rules. **Untested** in Google's Rich Results Test |
| 11 | Invalid URLs return errors | **Passed live**: 404 |
| 12 | Mobile works | Passed for a camera page and for speed tests of four page types at phone size. Not tested on real phones |
| 13 | Streams keep working | Passed: same stream on all 62 pages, 59 live, player loads in the browser |
| 14 | Analytics and verification intact | Passed: one tag on every page. There were no verification codes in the project |
| 15 | No regressions | Passed for pages, links, scripts and lab speed |

**Structured data:** valid JSON on every page; lists match the links shown; verified cameras have the fields Google requires. Google removed FAQ rich results on 7 May 2026, so FAQ markup will not show there. The "LIVE" badge also needs a real end time, which endless streams do not have, so none is claimed.

**Checks that stop a bad build:** missing or wrong canonicals, duplicate titles, missing descriptions, invalid structured data, broken links, sitemap errors, accidental noindex, orphan and empty pages, missing source, duplicate streams, coordinates far from the city, HTML over 330 KB, and a missing www redirect. Eleven faults were planted in a copy and all eleven stopped the build. Commands:

- `npm run build`: checks data, builds, checks every page
- `npm run seo:health`: writes [health-report.md](health-report.md)
- `npm run check:live`: tests the live site, including redirect loops and status codes
- `npm run verify:youtube -- --write`: re-checks all streams

## 8. Deploy and roll back

1. Run `npm run build`. It must end with "All checks passed."
2. Deploy to Vercel the way you normally do.
3. Vercel → Settings → Domains: keep `globelivecams.com` **and** `www.globelivecams.com` attached. Do **not** make `globelivecams.com` redirect to www: that creates an endless loop. No DNS change is needed.
4. Run `npm run check:live`. It must end with "Live site OK."
5. Run `npm run indexnow` to tell Bing and others.

**Roll back:** in Vercel → Deployments, promote the previous deployment. The project as it was before this work is in `D:\Projects\livecamworld-backup-2026-12-14`.

## 9. Owner checklist

| Task | Where | Why |
|---|---|---|
| Deploy | Vercel | Nothing above counts until then |
| Confirm a **Domain property** for `globelivecams.com` | Search Console | Covers www, non-www, http and https |
| Submit `https://globelivecams.com/sitemap.xml`; remove an old www sitemap | Search Console → Sitemaps | It is now an index; the parts are found from it |
| Inspect and request indexing: `/`, `/countries/europe/`, `/usa-live-cams/`, `/usa-live-cams/new-york/`, `/live-cams/beaches/`, `/daylight-now/`, one camera | Search Console → URL Inspection | Faster re-crawl |
| Two weeks later, check "Duplicate, Google chose different canonical" | Search Console → Pages | Shows whether root cause 1 is clearing |
| Run `/`, a city and a camera page | Rich Results Test, PageSpeed Insights | Not possible from here: no quota |
| Import the site | Bing Webmaster Tools | Bing also feeds some AI assistants |
| Connect the events; link GA4 with Search Console | Tag Manager, GA4 | [Steps](08-measurement.md) |
| Add a consent banner | Tag Manager | Needed for analytics in Europe |
| Confirm that `contact@globelivecams.com` receives mail | Mail provider | Camera operators will use it |

## 10. Camera inventory

More verified cameras are the strongest lever. Order of work:

1. **Verify the 17 unverified cameras** by finding each exact position from the owner's own information. This opens Australia and Poland, and cities such as Paris, Sydney and Los Angeles, to search engines.
2. **Complete types close to the 3-camera limit:** mountains (2), airports (1), nature (1), traffic (0).
3. **Fill the gaps:** India and the United Arab Emirates have no camera. South America and Oceania need more verified cameras to get a continent page.
4. **Deepen cities that already have pages** before adding new ones: London, Tokyo, New York, Venice.

| Step | Rule |
|---|---|
| Source | Run by the owner or a licensed network; never a re-upload or a private security camera |
| Duplicate | Not already listed, and a different view (the build rejects repeated streams) |
| Embedding and status | `npm run verify:youtube` |
| Location | From the owner, an official page or clear landmarks; never guessed |
| Text | Original description of what this camera shows |
| After | Re-check every stream weekly; the build warns after 14 days |
| Offline 30 days | Look for the owner's new link; if there is none, set `listed: false` and redirect the address to its city page |

24 of the 62 cameras belong to EarthCam. Add other operators, so that one owner's decision cannot remove a large part of the site.

## 11. Content

| Priority | Piece | Condition |
|---|---|---|
| 1 | Better camera texts: what to look for, when, and what stands where in the picture | Written by someone who has watched the stream |
| 2 | Famous landmarks you can watch live | Ready: 12 verified landmark cameras |
| 3 | Beach webcams and the best local hours to watch | Ready: 6 verified beach cameras |
| 4 | New Year's Eve around the world by time zone | Timely; confirm that each stream will run |
| 5 | Watching African waterholes: seasons and hours | Ready with 3; better with 5 |

One good article a month. Each one links only to verified cameras, names the operators and answers its main question in the first paragraph. That helps readers, featured snippets and AI answers alike.

## 12. Links and authority

**Nothing has been sent. Every message needs your approval.** Contact each party through the address on its official site.

| Who | Why they might link to us |
|---|---|
| Operators already listed: Arkaluna Resort, Africam and Nkorho Bush Lodge, NamibiaCam (Gondwana Collection), Scrub Island Resort, Vision-Environnement, The Real Samui Webcam, Bird Watching HQ, Homes in Rio, SabinillasBeach | Their camera has a page that names them and links to their channel |
| Places shown: National WWI Museum and Memorial, Golf Son Muntaner, Club Nàutic Tamariu, Gourette ski resort | Visitors want to see current conditions before they travel |
| Tourist offices: Saint-Quay-Portrieux, Brest, Wildwood, Seaside Heights, Fort Myers, Palafrugell (Tamariu), Manilva (Sabinillas) | Small places with few live views; our page adds local time and context |
| Geography and language teachers, library resource pages | Daylight now and the world map show time zones live |
| Travel writers who cover these cities | A live view for an existing article |
| [Curlie](https://curlie.org/en/Computers/Internet/On_the_Web/Webcams/Directories), webcam directories category | Edited by people; one submission |
| Travel and webcam communities | Only where rules allow, with one useful camera and an honest note that it is your site |

Draft for an operator: *"Hello, we list your live camera of [place] on GlobeLiveCams, with your name and a link to your channel: [page]. Are the details correct? If the page is useful to your visitors, you are welcome to link to it. If you prefer not to be listed, tell us and we will remove it."*

**Digital PR:** "Where is it daytime right now?" fits solstice and clock-change stories. Never buy or exchange links, use link networks, post automated comments or invent reviews.

## 13. Roadmap

| Period | Work | Sign of progress |
|---|---|---|
| **30 days** | Deploy, complete section 9, verify 10 pending cameras, weekly stream checks, record the baseline | `check:live` passes; canonical conflict falls in Search Console |
| **90 days** | Reach about 100 verified cameras; publish 3 articles; contact listed operators after approval; improve pages that rank 8 to 20 | Most of the 125 URLs indexed; first non-brand clicks; first genuine links |
| **180 days** | Type pages for mountains, airports and traffic; South America and Oceania; decide on the video player and the Spanish pilot | Growing impressions per page type; several linking sites |
| **365 days** | Spanish pilot measured, next language chosen from data; move camera data out of JSON only if editing becomes slow; stop or merge pages with no impressions | Organic traffic from several countries; less dependence on one operator |

The camera count is a planning aim, not a reason to lower the verification rules.

## 14. Limitations and open decisions

**Decisions for the owner**

1. **Video results.** With `loadPlayerOnClick: false`, the player is in the page, a video sitemap with 45 cameras is published, and the pages meet Google's rule that videos load without a click. In return, pages become heavier and YouTube receives data on every camera page view. Set up consent first. The setting was tested in a copy of the project.
2. **AI training.** Blocking `Google-Extended` does not affect Google Search, but it also removes the site from links in the Gemini app. To allow only that one, take it out of the list in `src/pages/robots.txt.ts`. To allow all training crawlers, set `allowAiTraining: true`.

**Limits**

- No access to Search Console, GA4, Vercel or Bing: indexing, traffic and queries are unknown.
- No keyword volumes and no backlink data.
- robots.txt is a request. OpenAI says that `ChatGPT-User` may not follow it.
- Streams are checked when someone runs the command; between checks a label can be out of date. Nothing is scheduled.
- Temperatures come from Open-Meteo's free service, which is for **non-commercial use**. Buy a plan or switch it off before showing ads.
- The country drawings for the Netherlands and Russia are very small, because their overseas or far-east areas stretch the frame. This is an older display fault and was left alone.

**Sources:** Google on [video markup](https://developers.google.com/search/docs/appearance/structured-data/video), [video indexing](https://developers.google.com/search/docs/appearance/video), [video sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/video-sitemaps), [titles](https://developers.google.com/search/docs/appearance/title-link), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Google-Extended](https://developers.google.com/crawling/docs/google-extended) and [AI training control](https://developers.google.com/search/blog/2026/10/ai-training-control); [OpenAI crawlers](https://developers.openai.com/api/docs/bots); [Anthropic crawlers](https://support.claude.com/en/articles/8896518).
