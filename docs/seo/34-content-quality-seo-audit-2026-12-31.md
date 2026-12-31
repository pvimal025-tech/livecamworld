# 34. Content-quality and organic SEO audit (2026-12-31)

Scope: every indexable page in the sitemaps (1,307 URLs) of the current build of `main` (`a0f4034` plus this audit), measured
against Google Search Central and Google Publisher (AdSense) policies. No ads are enabled; nothing was deployed.

**Evidence:**
- `docs/seo/content-audit-2026-12-31.csv`: one row per indexable page with word counts, own words, headings,
  breadcrumbs, structured data, video sitemap, player position, stream status, editorial state, sources and issues.
  Regenerate it with `node scripts/audit-content.mjs` after `npm run build`.
- Search Console: no page-level performance export is in the repository. Demand evidence here is the owner's summary
  (doc 21: ≈1,650 impressions, 34 clicks in December), the *livecams* homepage data (doc 22), and the **92 URLs Google
  has already reported** in the coverage exports of 21 and 24 December (91 still indexable). A fresh
  Performance → Pages export (`npm run gsc:priority -- Pages.csv`) would turn this into a clicks-and-impressions order;
  until then, "known to Google" is the priority signal.

## How "own words" is measured

Total words say little: a camera page can be long because of shared blocks. The audit counts the words of the page's
main content that are **not** part of a 5-word phrase found on 5 or more pages of the same type. That catches
template text with a place name swapped in. On listing pages it also leaves out phrases that appear on any camera
page, such as camera descriptions repeated in cards. It measures originality of text, not usefulness. A live view
with sourced facts can be useful with few words, and Google sets no word count: "Are you writing to a particular word
count…? (No, we don't.)". **No page should be padded to a length target.**

## Results by page type

| Type | Pages | Median words | Median own words | Flagged |
|---|---:|---:|---:|---:|
| Camera (watch pages) | 785 | 692 | 135 | 263 with < 120 own words |
| City | 415 | 432 | **34** | **377 mostly template** (< 60 own words) |
| Country | 45 | 482 | 93 | 7 mostly template |
| Region (Japan prefectures) | 11 | 607 | 132 | 0 |
| Category (`/live-cams/…`) | 15 | 1,321 | 215 | 0 |
| Continent | 6 | 1,486 | 460 | 0 |
| Guide | 4 | 376 | 360 | 0 |
| Site pages (home, about, policies…) | 14 | 809 | 746 | 0 |
| Translated (6 languages) | 12 | 742 | 551 | 6 country pages without breadcrumb markup |

**What passed on every page:**
- Titles and meta descriptions are unique, with no duplicates. This is also enforced by `test-seo-editorial`.
- Every page has exactly one H1.
- Breadcrumb markup is on all English pages.
- Canonical URLs point to the page itself, and the sitemaps contain only indexable 200 pages (`check-sitemaps`).
- `VideoObject` appears on exactly the 739 pages in the video sitemap. All of them are live, embeddable streams with
  `BroadcastEvent`. No offline, held or non-embeddable stream carries video markup (`test-routes`).
- On every camera page, the player sits at the top of the main content: at most 12 % into the `<main>` markup. So the video is the main content of the watch page.

## Prioritised findings

### P1. City pages: near-duplicate template pages (377 pages; policy risk)

**Evidence.** City pages have a median of 34 own words.
- **272 city pages list a single camera.** Such a page repeats that camera's card, a 2-sentence city intro, a templated
  "Watch *city* live" paragraph, the country blurb, "Nearest cities" and a 4-question FAQ with templated answers.
- The Vancouver page, which has 3 cameras, is a typical example. Every block except the 2-sentence intro is on 5 or
  more other city pages with only the names changed.

**Why it matters.** Google's spam policies name "pages targeted at specific regions or cities that funnel users to
one page" and "substantially similar pages that are closer to search results than a clearly defined, browseable
hierarchy" (doorway abuse). They also name pages generated "without adding value for users" (scaled content abuse).
- The city pages are part of a real hierarchy, so they are not doorways by design.
- But a single-camera city page adds almost nothing over the camera page it links to.
- For AdSense, screens "with low-value content" or "used for … navigation" may not carry ads.

**Pages known to Google come first.** 25 city pages Google already reports are flagged:
- Lucerne (24 own words), **Paris** (28), Kintamani, Palma, Roswell, Warsaw, Scottsville, **Tokyo** (34), Wildwood;
- **Toronto**, Gaylord, Madison, Gourette, **Chicago**, **Venice**, Seaside Heights, Jerusalem, Saint-Quay-Portrieux;
- Fort Myers, **Seoul**, **Singapore**, Mexico City, **Los Angeles**, Koh Samui, Rio de Janeiro.

These match strong search intent ("paris live cam", "tokyo live camera").

**Recommended actions** (in this order; items 2 and 3 need owner approval):
1. Enrich the 25 Google-known city pages one by one. Add researched, sourced city information that helps someone
   choosing a camera:
   - which parts of the city the listed cameras show, and how they differ from each other;
   - the landmarks visible in each, taken from the verified camera research;
   - local time and daylight, and when each view is at its best, only where a source supports it.

   Same research rules as camera batches: one authoritative source is enough; nothing invented.
2. Remove the templated FAQ block from city pages, or keep it only where its answers say something the page does not
   already say. See P2.
3. Single-camera city pages that Google has **not** reported (255) and that have no own research: propose
   `noindex, follow` and removal from the sitemap. The URLs stay live, linked and canonical, so navigation, the
   hierarchy and any later enrichment are kept, and a page returns to the index once it has its own content.
   - The 17 single-camera city pages Google already reports are excluded from this.
   - This is assessed per page, not a bulk rule. The CSV lists each page and its measurements for review.
   - Not done without approval, under the rule "do not delete or noindex indexed pages without approval".

### P2. Templated FAQ blocks and `FAQPage` markup on about 1,200 pages

**Evidence.**
- `FAQPage` JSON-LD is on at least 1,207 pages: cities, countries and cameras.
- The questions are the same on every page of a type, and the answers repeat the page's own facts ("Are the
  *city* live cameras free to watch? Yes…").

**Why it matters.**
- Google stopped showing FAQ rich results: "The FAQ rich result feature is no longer shown in Google Search results"
  (Search Central documentation updates, June 2026). So the markup has no search benefit.
- The visible blocks add the largest share of repeated text, which weighs against the page in the scaled-content
  measures above.
- The owner's standing rule is "no artificial FAQs".

**Recommended action.**
- Remove the `FAQPage` JSON-LD site-wide.
- Remove the templated visible FAQ from city and country pages.
- On camera pages, keep only answers that carry page-specific facts: the source, the last check, and whether it
  plays here.

This changes structured data, so it is proposed, not done.

### P3. Camera pages with little own text (263 pages)

**Evidence.**
- 254 of the 263 are live.
- 226 have no editorial review: their text is the source-attributed listing plus shared blocks.
- 37 reviewed pages are still short, because the review found little to say.
- Pages with researched viewing tips have a median of 178 own words; unreviewed pages have 126.

**Known to Google and short:**
- `/camera/new-york-brooklyn-bridge-earthcam/` (90 own words)
- `/camera/scottsville-kentucky-main-street-earthcam/` (98)
- `/camera/south-africa-nkorho-bush-lodge-africam/` (100)
- `/camera/gaylord-snowman-cam-earthcam/` (113)

**Why it matters (AdSense).** Ads are not allowed on screens "with embedded or copied content from others without
additional commentary, curation, or otherwise adding value". A watch page whose only original element is a
templated paragraph next to a third-party YouTube stream is the clearest case of this. That is why these pages stay
ad-ineligible (0 ad-eligible pages today), and why research and human review come before any AdSense request.

**Recommended action.** Continue the research batches. Order:
1. the 4 pages above;
2. other Google-known camera pages below 160 own words: Madison, Roswell, New Orleans Balcony, Times Square North and
   Crossroads, Abbey Road, Tokyo Bay;
3. live cameras in the 25 priority cities, so that P1 and P3 reinforce each other.

Each page gets:
- the visible landmarks;
- a direction and position only where a source confirms them;
- what the view is good for (sunsets, events, wildlife, seasons);
- practical travel notes, only where sourced;
- operator attribution and sources.

No repeated paragraphs and no fixed length.

### P4. Thin country pages (7 flagged)

Poland (71 own words), Indonesia (71), British Virgin Islands (74) and South Korea (93) are known to Google and below
100 own words. Each needs a short sourced country intro: what the cameras cover, and the regions and landmarks shown.
Same rules as P1.

### P5. Video indexing (verify; no change made)

- **Delivery.**
  - On camera pages the player loads by itself after the page has loaded, muted, for visitors outside Europe, and a
    `<noscript>` iframe is in the HTML.
  - Google says: "Don't rely on user actions (such as swiping, clicking, or typing) to load the video". The
    automatic start should satisfy this for Googlebot, whose time zone is not European.
  - **Verify** with Search Console URL Inspection → View crawled page on 2–3 camera pages: the rendered HTML must
    contain the `youtube-nocookie.com/embed/` iframe. If it does not, the fix is to render the iframe for crawlers
    without loading it for every visitor. Only facts from the inspection should decide this.
- **Video indexing limits.** Google also requires the watch page to be indexed and "performing well in Search" before
  its video is considered. The same streams exist on YouTube itself, so few video results are expected. Doc 20
  measured 6 video impressions. Nothing should be faked to change this.
- **Live badge.** `BroadcastEvent` is present only while a stream is live, and the markup is removed when a stream goes
  offline. Google's LIVE badge guidance also recommends the Indexing API, which is not used. It needs a service account
  and server-side calls, so it does not fit the frontend-only setup; documented as a limitation.

### P6. Translated pages

- The 6 translated country pages have no `BreadcrumbList`. This is a minor fix.
- The translated pages carry little demand (doc 10: about 10 impressions). Expand them only with reviewed
  translations.

## Compared with Google's policies

| Policy | Status | Evidence / gap |
|---|---|---|
| Helpful content: people-first, no word-count targets | Mostly met | Camera pages lead with the live view and sourced facts. City and country templates (P1, P2) are the gap. |
| Helpful content: automation | Disclosed | The editorial policy describes AI-assisted research. No page claims human verification it did not have (`humanReviewed` 0). |
| Spam: scaled content abuse | **Risk** | Template-dominated city pages and FAQ blocks (P1, P2) |
| Spam: doorway abuse | **Risk, limited** | Single-camera city pages funnel to one camera page (P1) |
| Spam: cloaking, hidden text, keyword stuffing | None found | The same HTML is served to all visitors. Titles are unique and not stuffed. |
| AdSense: low-value content and replicated content | **Not met for ads** | 0 pages pass the ad-eligibility gate. Keep ads disabled. |
| AdSense: navigation-only screens | Relevant | City and listing pages carry no ads by design. |
| Video: dedicated watch page, video embedded, required properties | Met | `name`, `thumbnailUrl`, `uploadDate` and `embedUrl` are on every `VideoObject` (`test-dist`). The player comes first. |
| Structured data reflects visible content | Met, except the FAQ | `FAQPage` serves no purpose now (P2). |

## What was preserved

No URL, canonical, robots directive, sitemap, `ads.txt`, AdSense meta, Search Console verification, GA or GTM
setting was changed by this audit. The only additions are the audit script and its CSV, which are not deployed:
`scripts/` and `docs/` are excluded from `dist/` and checked by `test-dist`.

## Decisions needed from the owner

1. **P1.3:** set `noindex, follow` on the 255 single-camera city pages that Google has not reported and that have no
   own research, and take them out of the sitemap. The URLs and links stay.
2. **P2:** remove the `FAQPage` markup site-wide, and remove the templated visible FAQ from city and country pages.
3. Export Search Console Performance → Pages (last 3 months) so the P1 and P3 order can use real impressions.
