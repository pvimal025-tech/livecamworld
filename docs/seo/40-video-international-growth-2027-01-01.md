# 40. Camera reliability, video search, international and seasonal growth (1 January 2027)

Branch `feature/video-international-growth`, from `main` at `3184f52` (production runs `336ee86`; `3184f52` adds doc 39 only).
Input: the international SEO research report (Claude Doc "GlobeLiveCams international SEO report", 31 Dec 2026), read in
full, and Search Console exports for 8–29 Dec 2026. Nothing is merged or deployed; production is unchanged.

## 1. Camera reliability (Priority 1): root cause found and fixed

**Evidence.** The public run annotations of "Check cameras" (GitHub Actions API, no login):

| Run | Commit | Result |
|---|---|---|
| 26–28 Dec | before the secret | `Add the YOUTUBE_API_KEY secret first.` |
| 29, 30 Dec | secret present | failed in `maintain-cameras.mjs`, no reason printed |
| 31 Dec 05:03 UTC (run 52905669309) | `336ee86` | `Camera check stopped, data restored: the build or a test failed (exit 1)` |

No YouTube API error was annotated, so **the API key works**. The check ran, wrote results, and the build that follows
failed, so the runner restored the old data. That is why 770 of 790 cameras still show a 30 Dec check date.

**Cause (reproduced locally).** `sydney-harbour-mcmahons-point` was listed on 17 Dec with embedding allowed. Its owner has
since switched embedding off (YouTube watch page: `playableInEmbed:false`; the API reports `status.embeddable: false`).
The checker correctly records `embeddingPermission: not-allowed`, but `scripts/validate-data.mjs` rejected any camera
added on or after 17 Dec without `allowed`: `error sydney-harbour-mcmahons-point: new listed cameras need
embeddingPermission: allowed`. Every API run since 29 Dec hit the same error.

**Fix.** The rule still applies to the listing decision, but a later stream check that records the owner's change
(`statusChangedAt` after `addedDate`) is accepted and reported as a warning. The page then says it plays on YouTube only,
offers embeddable alternatives and carries no VideoObject, as for other non-embeddable cameras (existing code and tests).

**Verified.** Full `npm run build` with simulated API results (Sydney not embeddable, Hong Kong Peak and HMS Warrior
offline, every camera checked today): all tests pass. The same data fails without the fix.

**Diagnosability.** `maintain-cameras.mjs` now puts the failing check's own error lines into the public annotation, so the
next failure is readable without downloading the log (which needs a GitHub login).

**Not yet proven in CI.** Only a real run after merge proves it: Actions → Check cameras → Run workflow. Until a run
passes, nothing here claims a fresh live check. Cameras older than 7 days already show "Availability unknown", never
"live" (existing rule and test). Note: a local keyless run stopped responding after the computer slept; it is not the CI
problem (CI uses the API) and was stopped. It changed no data.

## 2. Google Video search (Priority 2)

Search Console, 8–29 Dec: Google Videos 59 clicks, 2,490 impressions, average position 14.2; Italy 1,042 of the
impressions (42 %). No per-query video export is on disk, so page-level figures come from the report's Top 50 table
(from Search Console). A fresh export with Search type = Video would confirm the query mix.

`scripts/audit-video-pages.mjs` (new; `--thumbs` also checks each thumbnail) audits the 20 camera pages with the most
video impressions in the built site. **All 20 pass**: self-canonical and indexable watch page; VideoObject with name,
description, thumbnail, uploadDate and an embedUrl matching the stream; BroadcastEvent only while live; the player is the
first element of the main column, before any text; the video sitemap entry matches the page; every thumbnail returns
HTTP 200. Koh Samui (offline) correctly has no video markup and offers live alternatives.

| Check | Result |
|---|---|
| Rendered discovery | iframe rendered for US visitors (time zone and language, doc 38); player is a standard YouTube embed, at least 200 × 200, nothing over it |
| Canonical watch page | one URL per stream, self-canonical |
| Stream availability | from the daily check; stale results shown as unknown |
| YouTube policies | owner's embed setting respected (Sydney now plays on YouTube only); no forced autoplay in consent regions; controls never covered |
| Privacy | consent needed in the EU/EEA/UK/CH by time zone or browser language; no player cookie before consent there |

So the markup is not the bottleneck. The gains left are wording (titles that lead with the searched place) and local
language, below. Google's Indexing API for live streams (the red "LIVE" label) was **not** used: the brief excludes
Google indexing APIs.

## 3. International search (Priority 3)

**The eight High-priority recommendations, applied after checking each against the camera's own record:**

| Page | New title | Fact check |
|---|---|---|
| /camera/etna-south-rifugio-sapienza/ | Rifugio Sapienza Webcam: Etna South Live, Nicolosi | record: square, cable car station |
| /camera/etna-north-piano-provenzana/ | Piano Provenzana Webcam: Etna North Live, Linguaglossa | record: slopes, above Linguaglossa |
| /camera/piano-battaglia-madonna-delle-nevi/ | Piano Battaglia Webcam: Live from Madonna delle Nevi | record: seen *from* the church (report said "by"; corrected) |
| /camera/piano-battaglia-rifugio-grifone/ | Piano Battaglia Webcam: Live Slopes from Rifugio Grifone | record: slopes from the rifugio |
| /camera/lanzarote-airport-ace/ | Lanzarote Airport Webcam (ACE): Live Runway View | record: landings over the sea by Playa Honda (the airport is near, not in, Arrecife; wording adjusted) |
| /camera/calgary-skyline/ | Calgary Live Camera: Downtown Skyline and Traffic | record: downtown, traffic, city lights |
| /camera/deerfield-beach-surf-cam/ | Deerfield Beach Cam: Live Surf and Beach View | record: Kirk Cottrell Pavilion surf camera |
| /usa-live-cams/new-orleans/ | New Orleans Webcam: Bourbon Street & French Quarter Live | 2 cameras; Mardi Gras date from neworleans.com; mention expires 10 Feb 2027; count from the data |

All are in `src/data/search-overrides.json`, with the evidence for each. URLs, canonicals, H1s, hreflang and VideoObject
names are unchanged. A reviewed camera description applies only while the stream is verified, embeddable and not
offline; otherwise the status-aware generated text returns (tested). The homepage title is held, as the report advises
(changed 31 Dec; judge after four weeks). Medium-priority country and city wording is not changed: no new evidence beyond
the template observation, and the brief says not to change working metadata without it.

**Italian.** The existing Italian Italy page (/it/italy-live-cams/) gains a section in Italian, "Webcam dell'Etna e delle
piste da sci in Sicilia". It covers seven Etna and Madonie cameras, in the terms people search ("webcam Rifugio Sapienza",
"Piano Provenzana", "Piano Battaglia"), with status and check date in Italian. Each sentence restates the English record;
no new facts. No new URL and no hreflang change. It is a draft by us: **have an Italian speaker review it** before the
report's separate Italian Sicily page (days 31–60) is built on it. No other languages were added: the report finds
little local coverage for Korean, Turkish, Arabic, Indonesian, Dutch or Norwegian.

## 4. Seasonal traffic (Priority 4)

The Carnival 2027 guide had one internal link. A dated `promote` block in `src/data/editorial-guides.json` now links it:

- from the New Orleans, Venice and Rio de Janeiro city pages, above the camera grid;
- from every camera page in those cities (2 + 15 + 1), below the player and its source line, never over the player;
- first among the homepage viewing guides.

The links run from 31 Dec 2026 to 17 Feb 2027 and disappear at the next build after that (`src/lib/seasonal.ts`, tested).
The guide's dates were verified against the official sites on 31 Dec: Venice 23 Jan–9 Feb, Mardi Gras 9 Feb, Riotur
2 Jan–12 Feb. It says plainly that no listed camera shows a parade route, the Sambadrome or Piazza San Marco.

Next seasonal openings, using existing pages only:
- **Ski now.** Trends: ski webcam at 25, near last winter's peak of 27. The ski pages and the Sicily spotlight cover it.
  The report's "ski cameras in daylight now" view could reuse the daylight code.
- **Cherry blossom (March).** The Japan pages and the University of Washington cameras exist. A `promote` block can be
  added once dates are confirmed from official sources.
- **Beach (Trends peak in late May).** The UK beach pages (Weymouth, Dawlish, Swanage): plan for April.

## 5. Authority and backlinks (Priority 5)

`docs/seo/outreach-targets-2027-01.csv` lists **42 targets**, each with:
- its public website;
- a contact page found on its own homepage, not guessed;
- its relevant page, where one exists;
- the GlobeLiveCams page to offer;
- the reason.

All were checked on 1 Jan 2027 (homepage HTTP status in the last column). Some sites refused the automated check (403 or
520). They are marked "find it in a browser": confirm those by hand, with no contact address assumed. The destination
pages all exist in the build.

Order of work: the camera operators we already credit (Weather Sicily, LanzaroteWebcam, Africam, City of Deerfield
Beach, Levi, Coast Cams), then the education lists (TeachersFirst, UBC Scarfe, Curlie), then tourism bodies, and the
travel media last. Nothing has been sent. Send each one yourself, one at a time, after checking that the page is still
maintained.

### Templates (edit the bracketed parts; never send unchanged)

**A. Camera operator we already feature**
> Subject: Your [camera name] stream on GlobeLiveCams
>
> Hello [name or team],
>
> I run GlobeLiveCams (globelivecams.com), an ad-free directory of public live webcams. We feature your [camera] stream at
> [page URL], credited to [operator] with a link to your channel, using YouTube's standard player and your own settings.
> The page shows local time, today's sunrise and sunset, and the date we last checked the stream.
>
> [One real fact, e.g. "In December it was one of our most-viewed pages in Google Videos, mostly from Italy."]
>
> If anything on the page is wrong, or you would like us to stop featuring it, reply and I will fix it. If you keep a page of
> sites that show your cameras, we would be glad to be listed there.
>
> [Your name], GlobeLiveCams

**B. Education resource list**
> Subject: Suggestion for your [list name]: live webcams with local time and daylight
>
> Hello [name],
>
> Your [list/article] helps teachers use live webcams. GlobeLiveCams might fit it. It lists [N] verified public webcams in
> [N] countries, free and without sign-up. Each page shows the local time and whether it is day or night at the camera.
> [daylight-now URL] shows which cameras are in daylight right now, a quick way to teach time zones and the seasons.
>
> Every camera shows when its stream was last checked, and we don't host or record video. [One sentence on why it suits
> their readers.]
>
> [Your name]

**C. Tourism organisation or park**
> Subject: [Place] live webcams, credited and checked
>
> Hello,
>
> GlobeLiveCams lists the public live webcams of [place] on one page ([URL]), each credited to its operator, with local
> time and the date of our last check. People search for them by name: "[query]" brings visitors to our page from [country].
> If your visitor pages link to ways of seeing [place] live, we would be glad to be considered. If any detail is wrong,
> please tell us.
>
> [Your name]

**D. Travel media (seasonal, send by mid-January)**
> Subject: Carnival 2027 on live webcams: Venice, New Orleans, Rio
>
> Hello [name],
>
> For a Carnival story: our guide [URL] gives the official 2027 dates for Venice, New Orleans and Rio. It lists the live
> cameras in each city and is honest about what they show (Bourbon Street, not the parade route; Copacabana, not the
> Sambadrome). It also compares local times across the three cities. Free to cite, no sign-up.
>
> [Your name]

Italian, Japanese, German and Spanish notes should be written or checked by a speaker of that language.

## 6. Other search engines (Priority 6)

**Bing Webmaster Tools: recommended (owner action, free).** bing.com/webmasters → sign in → "Import from Google Search
Console" (verifies globelivecams.com without DNS changes) → confirm the sitemap `https://globelivecams.com/sitemap.xml`.
It gives Bing query data and a second view of indexing. The report found Bing knows the site but doesn't rank it for
"live webcams around the world".

**IndexNow: implemented for changed URLs only.** The key file was already live (`public/7846da7a….txt`); the old script
sent every sitemap URL. It is rewritten (`scripts/indexnow.mjs`) and runs from a new workflow,
`.github/workflows/indexnow.yml`:

- it runs after CI passes on a push to `main`, rebuilds the same commit, and hashes what each page visibly says (title,
  description, canonical, robots, visible text; not scripts or asset names);
- it compares with the last submitted manifest (Actions cache) and submits only changed, new and removed URLs;
- it submits a page only once production serves exactly the new content, so a failed or slow Cloudflare deploy submits
  nothing; pages not live yet are retried next time;
- the first run records a baseline and submits nothing;
- no secret (the IndexNow key is public by design), no Google API, free GitHub minutes, and the site stays frontend-only.

Only participating engines use it (Bing, Yandex, Seznam, Naver and others). It doesn't guarantee crawling or indexing.
Yandex Webmaster (free) is optional: the report found no Yandex results for the site.

## 7. Stale search appearance (Priority 7)

Checked live on 1 Jan 2027: `https://www.`, `http://www.` and `http://` each return one 301 to `https://globelivecams.com/`;
the homepage canonical is itself; the sitemap lists only non-www URLs; the live hero says **788 cameras in 45 countries**,
matching the data. The title and description carry no counts, so they cannot go stale; all counts on pages come from the
data at build time.

"62 cameras in 25 countries" is Google's old copy of the www homepage. **No code change is needed.** Owner action: Search
Console → URL Inspection → `https://www.globelivecams.com/` (should report "Page with redirect"). Then inspect
`https://globelivecams.com/` → Request indexing. The Google-selected canonical shows in the same report. Don't change
the redirects.

## 8. Homepage performance (Priority 8)

Local Lighthouse 12, mobile emulation, same machine, production-equivalent build, 3 runs each:

| | Score | LCP | TBT | CLS | Style & layout | Other main thread |
|---|---|---|---|---|---|---|
| Before | 72–76 | 2.4–2.8 s | 880–1,000 ms | 0 | ~2.0 s | ~1.7–2.0 s |
| After | 95–97 | 2.4 s | 120–170 ms | 0 | ~1.0 s | ~0.4–0.6 s |
| After, desktop (2 runs) | 98 | 1.1 s | 0 ms | 0.008 | 0.25 s | 0.1 s |

Causes found:
- a 788 ms document task;
- the world-map script (141 ms) reading the map's size at load, which forced layout of a section that
  `content-visibility` was meant to skip, followed by an unattributed 500 ms layout task;
- 385 elements in "Happening now", just below the hero, rendered at load;
- GTM, about 570 ms, later in the load.

Changes:
1. The map starts when it comes within 800 px of the screen, or when a keyboard user tabs into it. On /world-map/ it
   starts at once. The server-rendered map and its links work before that. Nothing is removed.
2. "Happening now" uses the same `content-visibility: auto` as the map and other lower sections.

Analytics, consent, the hero player, the ticker and all camera features are unchanged. Local lab figures are not field
data; Core Web Vitals in Search Console will need visitor data to confirm.

## 9. Files changed

| File | Change |
|---|---|
| scripts/validate-data.mjs | accept an embedding change recorded by a later check (root cause of the failing workflow) |
| scripts/maintain-cameras.mjs | failing check's error lines in the public annotation |
| scripts/audit-video-pages.mjs | new: video-page audit for the 20 priority pages |
| scripts/indexnow.mjs | rewritten: changed URLs only, after the deploy is live |
| .github/workflows/indexnow.yml | new: IndexNow after CI on main |
| src/data/search-overrides.json | new: 7 camera and 1 city reviewed title/description, with evidence |
| src/lib/seo.ts | reads the overrides |
| src/pages/camera/[id].astro | reviewed description while playable; seasonal guide link below the player |
| src/pages/[country]/[city].astro | reviewed city title/description; seasonal guide link |
| src/data/editorial-guides.json | Carnival `promote` block (dated) |
| src/lib/seasonal.ts | new: dated seasonal links |
| src/pages/index.astro | seasonal guide first among the viewing guides |
| src/i18n/spotlights.json, src/components/i18n/LocaleCountry.astro | Italian Etna and Sicilian ski section |
| src/components/WorldMap.astro | start the map near the viewport |
| src/components/home/HappeningNow.astro | content-visibility |
| scripts/test-seo-editorial.mjs | tests for reviewed titles, seasonal dates and the spotlight |
| docs/seo/outreach-targets-2027-01.csv | new: 42 verified outreach targets |

## 10. Test results

Results of the final build, 1 Jan 2027:

- `npx tsc --noEmit`: clean.
- `npm run build`: exit 0, every test passing.
  - Data validation, indexing, quality, GSC priority, camera-check, sun and consent tests.
  - Astro build.
  - "All checks passed" (dist), route tests and sitemaps (1,308 URLs).
  - Editorial SEO: 788 unique camera titles and descriptions, plus the new override, seasonal and spotlight checks.
- `node scripts/audit-video-pages.mjs --thumbs`: 20 of 20 pass.
- Simulated API-check build (section 1): passes with the fix, and fails without it.
- Browser check of the homepage:
  - the map doesn't start at load, starts when scrolled near, and its continent filter works;
  - /world-map/ starts at once;
  - no page errors;
  - the Carnival link is present.

## 11. Risks

- The camera workflow is fixed in code, but only a real CI run proves it. Another owner change could meet a rule not yet
  exercised; the annotation will now name it.
- The new titles may not lift clicks. Titles are a hypothesis; Google can also rewrite them.
- The Italian text has not yet been reviewed by a native speaker.
- The IndexNow workflow's first run only records a baseline. If the Actions cache is evicted (after 7 days unused),
  the next run records a new baseline and submits nothing.
- Lighthouse lab results vary between runs; field data may differ.
- The Cloudflare preview URL must be checked by you, as the workers.dev hostname is not known here.

## 12. Search Console checkpoints (compare against 8–29 Dec 2026)

| Date | Check |
|---|---|
| After deploy + 1 day | Actions: Check cameras passes, PR opened; IndexNow run: baseline recorded |
| ~14 Jan 2027 | Performance, Search type **Video**: clicks, CTR and position for the 7 camera pages; Pages filter `/camera/etna`, `piano-`; Country = Italy |
| ~14 Jan | Web: /usa-live-cams/new-orleans/ and /guides/carnival-2027-webcams/ impressions (Mardi Gras 9 Feb) |
| ~28 Jan | URL Inspection on www homepage; brand result shows current counts |
| ~28 Jan | Video indexing report: indexed videos (316 on 29 Dec), "not a watch page" count (16) |
| ~28 Jan | Links report: external links (0 on 29 Dec) after outreach |
| ~17 Feb | Carnival results; the links switch off by themselves |
| Monthly | Core Web Vitals once field data exists; Bing Webmaster query data |

No traffic or ranking result is promised. The report's milestones are planning targets, not forecasts.
