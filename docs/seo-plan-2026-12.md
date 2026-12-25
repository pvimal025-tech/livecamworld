> **Superseded.** This plan describes an earlier state of the site. Current reports are in [docs/seo/](seo/README.md).

# GlobeLiveCams SEO, AEO and GEO plan (December 2026)

Status: **audit and plan only. No code has been changed.** Each item needs the owner's approval before implementation.
Evidence: local production build (`dist/`, 103 pages, 77 sitemap URLs, 27 verified cameras), built 7 December 2026.
Limits: the site is not live yet, so there is no Search Console, Bing or analytics data, no live Core Web Vitals and no real search-volume numbers. Keyword groups below are by intent, not by measured volume. Nothing here guarantees rankings or AI citations.

---

## 1. Prioritized action list

| # | Priority | Action | Why | Effort |
|---|---|---|---|---|
| 1 | P0 | **Create real category pages** (`/live-cams/beaches/`, `/live-cams/wildlife/`, `/live-cams/city-views/`, …) | Categories exist only as filter links (`/cameras/?category=beaches`), so "beach live cam", "wildlife live cam" and "traffic cam" have no page that can rank. | Medium |
| 2 | P0 | **Verify the 11 unverified cameras**, starting with Paris, Sydney and Los Angeles | These are among the biggest "live cam" search markets, and their pages are noindex today. | Low per camera |
| 3 | P0 | **Camera page H1 and video name:** "Herald Square Live Cam" with "New York, United States" under it | H1 and VideoObject name are only "Herald Square"; the page's main heading never says what it is. | Low |
| 4 | P0 | **Accurate sitemap `lastmod`** | Every URL carries the build date. Google ignores lastmod that is not reliable. Use the camera's last check or added date instead. | Low |
| 5 | P0 | **Remove the meta keywords tag** (keep the keyword phrases in visible text instead) | Google ignores it; Bing has said keyword-tag stuffing can count against a page. The long lists also look spammy to reviewers. | Low |
| 6 | P0 | **Launch steps:** Search Console and Bing Webmaster Tools, submit the sitemap, add IndexNow for Bing | Without these, discovery depends on links the site does not have yet. | Low (owner) |
| 7 | P1 | **Direct-answer paragraph at the top of each camera page** (AEO) | Gives Google snippets and AI assistants one clear, quotable sentence. | Low |
| 8 | P1 | **"About this camera" facts list:** add stream owner, nearest landmark, coordinates, added date | Clear, consistent facts that AI answers can cite. | Low |
| 9 | P1 | **Less repetitive titles** for country and city pages | "Live Cam United States: United States Live Webcams & Cameras" repeats the place name and reads as stuffing. | Low |
| 10 | P1 | **Lighter homepage:** the inline world map makes the HTML 378 KB (86 KB gzipped, 593 SVG paths) | Large DOM is a Core Web Vitals risk on phones. Load the map only on `/world-map/` or after page load. | Medium |
| 11 | P1 | **Organization schema:** add logo, contact email and (later) real social profiles | Strengthens the brand entity for Google and AI. | Low |
| 12 | P2 | "Best live cams in {country}" and "how to watch" answer blocks | Matches question-style searches without new thin pages. | Low |
| 13 | P2 | Optional Markdown copies of pages plus `/sitemap.md` for AI readers | No search engine requires it; useful only if kept in sync. | Medium |
| 14 | P2 | Off-site plan (section 8) | Links and mentions are the main thing the site lacks at launch. | Ongoing |

---

## 2. Keyword groups by intent (one target page each)

| Intent | Example searches | Target page |
|---|---|---|
| General "watch now" | live cam, live camera, live webcam, world live cam, live cams around the world, watch live webcams | Homepage `/` |
| Browse everything | all live cams, live webcam directory, live cams list | Explore `/cameras/` |
| Browse by place | live cams by country, webcams by city | `/countries/`, `/cities/` |
| Map | live cam map, world webcam map | `/world-map/` |
| Country | usa live cam, japan live webcam, russia live camera | `/{country}-live-cams/` |
| City | live cam new york, new york cam, tokyo live camera, st petersburg webcam | `/{country}-live-cams/{city}/` |
| Specific place | times square live cam, abbey road cam, shibuya crossing live | `/camera/{id}/` |
| Category | beach live cam, wildlife live cam, safari cam, bird feeder cam, traffic cam, city skyline live | **Missing.** New `/live-cams/{category}/` (action 1) |
| How-to and trust | how to watch live cameras, are live cams free, is the {city} live cam real time | `/faq/` and the FAQ on each city or camera page |

"Watch live stream" on its own mostly means sports, gaming or TV. It is a poor fit, so it should not be a target; "live stream of {place}" is a good fit and is already covered.

Head terms such as "live cam" and "live webcam" are dominated by large, long-established sites (EarthCam, SkylineWebcams, webcamtaxi). They stay targets for the homepage, but realistic early traffic will come from place-specific searches ("herald square live cam", "cruiser aurora live cam").

---

## 3. On-page review and proposed wording

| Page | Today | Proposed |
|---|---|---|
| Home title | GlobeLiveCams: Watch Live Cameras Around the World | **Live Cams Around the World: Free Live Webcams \| GlobeLiveCams** |
| Home H1 | Watch Live Cameras Around the World | Keep |
| Explore title | Explore Live Cameras by Country, City and Category | Keep |
| Country title | Live Cam United States: United States Live Webcams & Cameras | **United States Live Cams: Free Live Webcams and Cameras** |
| City title | Live Cam New York: New York Live Webcams & Cameras | **New York Live Cams: Watch Free Webcams and Street Cameras** |
| Camera title | Herald Square Live Cam, New York | Keep |
| Camera H1 | Herald Square | **Herald Square Live Cam** (place on the line below) |
| Category title | none | **Beach Live Cams: Watch Beaches Around the World Live** |

Meta descriptions are already unique and within length on every page (checked by `npm run test:dist`).

---

## 4. Technical SEO

| Check | Result |
|---|---|
| Canonical URLs | Pass: every page points to itself, with trailing slash and https |
| robots.txt | Pass: allows everything except `/search/`, lists the sitemap |
| XML sitemap | Pass with one fix: only indexable pages are listed (77), but `lastmod` is always the build date (action 4) |
| noindex rule | Pass: 26 pages without a verified camera are noindex |
| hreflang | **Not needed.** The site is English only. Add it only if translated pages are created. |
| Breadcrumbs | Pass: visible breadcrumbs plus BreadcrumbList schema |
| Internal links | Pass: 5,700 internal links, no broken ones. Category pages would add a missing hub layer. |
| Video embeds | Good: click-to-play preview image instead of loading YouTube up front |
| Core Web Vitals | Homepage HTML is heavy (action 10). Measure with PageSpeed Insights after launch. |
| Domain | `.in` is an India country domain. Google may lean towards Indian results for it, and this cannot be changed in Search Console. It does not stop ranking elsewhere, but it is a handicap for US and UK searches. |

---

## 5. Structured data

| Type | Where | Status |
|---|---|---|
| Organization, WebSite + SearchAction | Homepage | Present. Add logo and contact email (action 11). |
| BreadcrumbList | All inner pages | Present |
| VideoObject + BroadcastEvent | Camera pages | Present, with thumbnail, embed URL, upload date and location. Name should include "Live Cam" (action 3). |
| CollectionPage + ItemList | Explore, country, city | Present |
| FAQPage | Home, FAQ, country, city, camera | Present and matches the visible FAQ. Google shows FAQ rich results only for well-known government and health sites since 2023, so expect no FAQ snippet in Google; Bing and AI tools still read it. |

---

## 6. AEO (direct answers)

Add one short answer at the top of each page type, written from the page's own data:

- **Camera:** "The Herald Square live cam is a free 24/7 YouTube stream by EarthCam showing Broadway, Sixth Avenue and 34th Street in Midtown Manhattan, New York. It was live when last checked on 7 December 2026."
- **City:** "GlobeLiveCams lists 3 free live cams in New York: Times Square North, Times Square Crossroads and Herald Square. All are YouTube streams you can watch in your browser without signing up."
- **Country:** "The live cams in the United States on GlobeLiveCams cover New York, Las Vegas, New Orleans and Niagara Falls."
- **FAQ additions:** "How do I watch a live camera?", "Are live cams real time?", "Why is a live cam not playing?"

Rule: answers come from the same data as the page, so the date, count and names always match.

---

## 7. GEO (facts AI can cite consistently)

- **Brand facts are the same everywhere:** name GlobeLiveCams, domain globelivecams.com, "independent directory of public live webcams", does not host video. The homepage, About page, Organization schema and llms.txt already agree.
- **Camera facts list (action 8):** stream owner, place, nearest landmark, coordinates, category, last checked. The same values go into the VideoObject.
- **llms.txt** is accurate and generated from the data: it lists only verified cameras. Keep it that way and add the last-checked date to each line.

---

## 8. Content plan (verified cameras only)

| Page | Verified cameras now | Recommendation |
|---|---|---|
| City views category | 13 | Create and index |
| Tourist attractions category | 8 | Create and index |
| Wildlife category (safari, bird feeder, desert waterhole) | 3 | Create and index |
| Beaches, mountains, harbors | 1 each | Create, but **noindex until there are 3 verified** |
| Paris, Sydney, Los Angeles, Madrid, Bangkok, Warsaw, Melbourne | 0 (unverified) | Verify the existing cameras first |
| New city pages | none | Add only when a new verified camera exists. Strong candidates to look for: London (more views), Rome, Barcelona, Dubai, Hong Kong, Prague, Kyoto, Cape Town, Miami, Chicago. |

Do not create pages for places with no verified camera.

---

## 9. Off-site (no link schemes)

- **Search Console and Bing Webmaster Tools:** set up both on launch day and submit the sitemap.
- **Camera owners:** many channels (EarthCam, Africam, NamibiaCam, Bird Watching HQ, Mobotix Webcams Russia) welcome sites that embed their streams. Write to them, say you feature their camera with credit, and ask if they would list you. Never pay for links.
- **Reddit and forums:** share a specific camera in a relevant community (for example r/birding for the bird feeder, r/Namibia for the desert waterhole) only where self-promotion is allowed, and add something useful, not just a link.
- **Travel and tourism blogs:** offer a "live view of {place}" link for their guides.
- **Wikipedia:** do not add your own links; editors remove them and it can harm trust.
- **Avoid:** bought links, link exchanges, directory spam, AI-written guest posts.

---

## 10. What was checked and what was not

Checked locally: titles, descriptions, H1s, canonicals, robots, sitemap, schema types, internal links, embed method, page weight, llms.txt, data coverage.
Not checked (needs a live site): real search volumes, competitor rankings, Core Web Vitals field data, indexing, AI-assistant answers.
