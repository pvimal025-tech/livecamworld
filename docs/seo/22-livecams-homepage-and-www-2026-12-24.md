# "livecams" query family: homepage protection and www migration check — 2026-12-24

Input: the owner's Search Console query-to-page export for queries containing *livecams* (December 2026).

| URL | Clicks | Impressions | CTR | Avg. position |
|---|---:|---:|---:|---:|
| https://globelivecams.com/ | 2 | 42 | 4.8 % | 7.3 |
| https://www.globelivecams.com/ | 0 | 31 | 0 % | 9.5 |
| https://www.globelivecams.com/usa-live-cams/ | 0 | 3 | 0 % | 20.0 |
| https://www.globelivecams.com/united-kingdom-live-cams/london/ | 0 | 1 | 0 % | 6.0 |
| https://globelivecams.com/live-cams/nature/ | 0 | 1 | 0 % | 9.0 |
| https://globelivecams.com/canada-live-cams/toronto/ | 0 | 1 | 0 % | 10.0 |

## 1. www → non-www migration: verified, no current issue

Checked on production 2026-12-24 for every URL above, plus a query-string URL and `/search/?q=`:

| Requirement | Result |
|---|---|
| Permanent redirect | https://www → **301**, one hop; http://www → 308 (Vercel's HTTPS upgrade) then 301; http://apex → 308 |
| Exact path and query preserved | yes (`/usa-live-cams/?utm_source=x&q=1` arrives unchanged) |
| Final status | 200 |
| Canonical / og:url on the destination | self-referencing apex URL; og:url equals the canonical |
| Indexable on one host only | apex pages `index, follow`; www never answers 200 |
| Sitemaps, internal links, JSON-LD, hreflang, robots.txt, llms.txt | build scan of 1,284 files: no `www.` and no `http://` host anywhere (the only hit is `dist/vercel.json`, the redirect rule itself, which Vercel does not serve) |
| robots.txt | apex, `Sitemap: https://globelivecams.com/sitemap.xml`; the www version redirects to it |

The www rows in the export are historical: they come from before Google processed the 301 (deployed 2026-12-14,
confirmed live on 2026-12-15, doc 10). Nothing to re-index on www.

## 2. Timeline around the decline after 16 December (evidence only)

| Date (live) | Change affecting the homepage or *livecams* |
|---|---|
| 8–12 Dec | First data: *livecams* 19 impressions, position 9.8, split across www (81 impressions overall) and apex (67) |
| 14 Dec | www → apex 301 and apex canonicals deployed |
| 16 Dec | 430-camera release deployed (homepage content grew; title "Live Cams Around the World: Free Live Webcams") |
| 17–19 Dec | i18n release live (7 languages; hreflang on the homepage); same title |
| 20 Dec | Release with title **"Live Webcams Worldwide – Free Live Cams"**, H1 "Live Webcams Around the World" |
| 21–24 Dec | Editorial-indexing build live (more URLs indexable); title **"Live Webcams Worldwide – Free Public Cameras"** — the first live title without the words "Live Cams" |
| built, not live | "Live Webcams Worldwide & Free Live Cams" (restores "Live Cams", doc 20) |

What the data can and cannot say:

- Impressions moving from the www homepage (9.5) to the apex homepage (7.3) is the expected consolidation after a 301,
  not a loss; adding the two rows gives 73 impressions for the homepage in total.
- The decline began on 16 December, before either title change, so the title changes cannot explain its start. They
  may matter for the period from 21 December, when "Live Cams" left the title.
- Several things changed in the same week (host consolidation, a large content release, languages, three titles), and
  daily impressions for one query are in the single digits. No change can be named as the cause, and nothing points to
  a penalty (pages indexable, position 7.3 held). Confirm in Search Console → Security & Manual actions that both
  reports say "No issues detected"; that was not visible from here.
- To test it: Search Console → Performance → filter *Query contains "livecams"* → Date: compare 7 Dec–15 Dec with
  16 Dec–24 Dec, then add *Page* = each homepage URL. Also check the *Pages* tab and *Countries*: a drop concentrated in
  one country or device points to a normal SERP fluctuation rather than a site change.

## 3. Query-to-page ownership (no new pages)

| Query family | Owner page | Notes |
|---|---|---|
| livecams, live cams, live webcams worldwide, live cameras around the world, world live cameras, free live webcams | `/` | Title (built) contains "Live Webcams Worldwide" and "Live Cams"; H1 "Live Webcams Around the World"; no `/livecams/` page |
| USA webcams | `/usa-live-cams/` | linked from the homepage country list |
| London webcams | `/united-kingdom-live-cams/london/` | one impression: no change |
| nature / wildlife cams | `/live-cams/nature/`, `/live-cams/wildlife/` | one impression: no change |
| Toronto webcams | `/canada-live-cams/toronto/` | one impression: no change |

Links back: every page links the homepage through the breadcrumb ("Home") and the logo; location pages already link
the category hubs of their cameras (London 3, Toronto 1, USA 13). Adding keyword-anchored homepage links sitewide was
rejected as over-optimisation.

## 4. Homepage review

Already present: what the site is, how to find cameras (search, map, countries, states, cities, continents, 14 view
types), featured and recently added cameras, destinations, source transparency, free viewing with no sign-up, FAQ.

One confirmed gap, fixed: the page promised "We re-check every stream regularly" without saying when. The trust card now
states the result of the latest check from the data, e.g. *"At our latest check, on 24 December 2026, 742 of 764 streams
were live (statistics)."* It is dated, so it stays true however late the page is built. Title, description, H1, layout and
links are unchanged.

## 5. Tests added

- `scripts/test-routes.mjs` 4c (homepage): exact title, H1, og:url = canonical, links to /countries/, /cities/,
  /live-cams/, /cameras/, /world-map/, /usa-live-cams/, /live-cams/nature/, at least 12 country pages, the dated
  live-check sentence.
- `scripts/test-routes.mjs` 4d (host migration): no www or http host in any built HTML/XML/TXT file; og:url = canonical
  on all 19 route types.
- `scripts/check-live.mjs`: the ranked www URLs (and one with a query string) must 301 once to the same apex path.
- Negative tests: a planted www link and a changed homepage title both failed the build's route tests; restored, they pass.

## 6. Search Console steps

1. Do not request indexing for www URLs. After the deploy, request indexing for `https://globelivecams.com/` once.
2. Keep the Domain property (or add one) so www and apex data can be compared; never add a www canonical or redirect back.
3. In 4 weeks, export the same *livecams* query-to-page table and compare with this one.

## 7. Monitoring (homepage and *livecams*)

| Check | Baseline | When |
|---|---|---|
| *livecams* position, page = apex homepage | 7.3 (42 impressions, CTR 4.8 %) | weekly, 28-day window |
| *livecams* impressions on www URLs | 31 + 3 + 1 | should trend to 0 |
| CTR of the homepage for the family | 4.8 % | after 28 days with the new title live |
| Other family queries (live cams, world live cameras…) | positions 72–79 (doc 21) | monthly |
| Homepage engagement: `camera_play_click` and `select_content` from `/` | GA4 (no baseline yet) | monthly |

Decision rule: keep the title for at least 28 days after deploy; revert to the previous wording only if the homepage's
*livecams* position or CTR falls clearly below this baseline over a comparable period. No ranking is guaranteed.
