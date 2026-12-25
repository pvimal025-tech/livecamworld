# Search Console noindex remediation — 21 December 2026

## Root cause and results

The supplied Google export contained **34 URL rows** (28 Failed, 6 Pending) representing **19 distinct paths**, because the domain property includes www and apex URLs. Live GET checks of all 34 rows on 21 December returned HTTP 200 at the canonical apex after redirects. 31 rows returned the HTML noindex directive (including 2 internal-search entries); 3 already returned index. No X-Robots-Tag was observed in those responses. This confirms the source policy was the main issue, rather than a global robots.txt block.

The old rule required precise location verification before offering a camera and its country/city to search engines. The new rule allows editorially reviewed, useful and source-attributed listings even when their exact camera coordinates are not confirmed. The 18 edited listings had a recorded YouTube publisher/channel, direct source URL, allowed embedding, documented last stream check and substantive description in the supplied database. This is a review of the supplied records, not a fresh independent verification of the external streams or locations.

- No changes to camera URLs, stream identifiers, original check dates, verified flags, exact coordinates or verified counts.
- Newly eligible pages: 18 reviewed camera pages, 9 previously excluded city pages and 1 country (Poland).
- Search and the real 404 are deliberately noindex and outside XML sitemaps.
- All 735 fully verified cameras retain their verified status; the 18 editorially reviewed listings remain location-unverified. No video rich-result markup, precise camera geotags or AdSense library on unverified camera pages. City/country ads remain gated by verified camera content.
- Offline pages stay useful with clear recorded status, source links, nearby alternatives and local context; no guarantee of real-time playback.

## URL-by-URL audit

The first two columns refer to the supplied export, last crawled 10–19 December. The live column records the pre-deploy GET response; the new column is verified in the local production build. Each row includes all reported variants for that path.

| Canonical path | Export rows / status | Live before | Local build after |
|---|---:|---|---|
| `/usa-live-cams/gaylord/` | 2 / Pending | noindex | index, in sitemap |
| `/poland-live-cams/` | 1 / Pending | noindex | index, in sitemap |
| `/live-cams/traffic/` | 1 / Pending | index | index, in sitemap |
| `/usa-live-cams/los-angeles/` | 1 / Pending | index | index, in sitemap |
| `/thailand-live-cams/bangkok/` | 1 / Pending | index | index, in sitemap |
| `/camera/melbourne-city-intersection/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/new-orleans-balcony-view-earthcam/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/madison-indiana-downtown-earthcam/` | 2 / Failed | noindex | index, in sitemap |
| `/usa-live-cams/roswell/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/gaylord-snowman-cam-earthcam/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/roswell-new-mexico-earthcam/` | 2 / Failed | noindex | index, in sitemap |
| `/france-live-cams/paris/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/scottsville-kentucky-main-street-earthcam/` | 2 / Failed | noindex | index, in sitemap |
| `/usa-live-cams/scottsville/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/los-angeles-venice-beach-venice-v-hotel/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/los-angeles-venice-beach-north-boardwalk/` | 2 / Failed | noindex | index, in sitemap |
| `/usa-live-cams/madison/` | 2 / Failed | noindex | index, in sitemap |
| `/camera/bangkok-chao-phraya-river/` | 2 / Failed | noindex | index, in sitemap |
| `/search/` | 2 / Failed | noindex | intentional noindex (not in sitemap) |

## SEO, geographic/entity and AI-answer discovery

- Shared HTML meta robots now explicitly permits text/image/video snippets for eligible content. Static HTML, canonical apex links, normal internal links, reciprocal existing hreflang, mobile layout, social previews and source attribution remain intact.
- XML sitemap and page meta use one indexing policy; meaningful content dates include the editorial review. Existing video sitemaps and VideoObject/BroadcastEvent remain limited to verified streams.
- City/country/category landing pages provide a crawlable availability summary, meaningful local context, FAQ and accurate entity links. Precise camera location remains withheld unless actually verified.
- Added stable WebPage schema to public pages lacking richer page-specific data; camera pages now include source citations, modification/check dates, and location entity only when verified. FAQ content remains visible; Google does not guarantee FAQ rich results.
- Updated llms.txt to include only sitemap-linked pages and distinguish fully verified cameras from reviewed listings with unconfirmed positions. This is a supplemental machine-readable directory, not a ranking guarantee. Existing AI-search crawler access remains allowed. Existing advertising and analytics settings preserved.
- Google does not require special AI schema or llms.txt for its AI search features; ordinary technical SEO, accurate helpful content and crawlability remain fundamental. No keyword stuffing, fabricated coordinates, invented checks or mass autogenerated doorway pages.

## Tests

- npm ci (lockfile dependencies installed successfully)
- npm run build: **PASS — 1,241 HTML pages, 101,680 internal links, 1,239 unique canonical sitemap URLs, 2 intentional noindex pages.**
- npm run test:indexing: policy regression tests, including missing attribution/checks, failed/unlisted listings, blocked embedding and offline state.
- npm run test:dist: all 34 historical report rows (19 canonical paths), canonicals, reciprocal hreflang, one robots tag, index/sitemap agreement, metadata, JSON-LD, headings, broken links, no orphan pages, HTML budget, ad rules, robots and stable redirects.
- npm run check:gsc: new read-only post-deploy live verification of each historical row, www permanent redirect, target HTTP status, canonical, robots/meta/header and sitemap membership.
- The production site was inspected before the update only. The changed files have not been deployed; Google validation cannot be confirmed until the owner deploys and Google crawls again.

## Deployment and Google Search Console

1. Back up the current source. Replace it with this ZIP's contents. Use the existing Vercel project and canonical apex domain; do not redirect apex to www.
2. Use Node 24, run `npm ci`, then `npm run build`. For Vercel, use the project build configuration; for IIS, upload the contents of `dist/`.
3. Promote/verify the production deployment at https://globelivecams.com, not a password-protected preview.
4. Run `npm run check:gsc` then `npm run check:live`. If unexpected noindex persists, inspect the actual response HTML, X-Robots-Tag and hosting/CDN deployment controls. Do not block these URLs with robots.txt.
5. In Google Search Console → Sitemaps, submit https://globelivecams.com/sitemap.xml. Filter the Pages report by submitted sitemap for content-focused monitoring.
6. Use URL Inspection → Test live URL for representative apex camera/city/country URLs (Melbourne, Roswell, Paris, Poland). Confirm indexing allowed, self canonical, HTTP 200. Request indexing for key fixed pages; Google decides when to recrawl and index.
7. Revalidate fixed affected content only after deployment/inspection. Search Console may continue to report /search/ as excluded by noindex; that is desired. Report-wide validation can still fail when an intentionally excluded URL remains in the original group. Do not remove its noindex just to make the report green. www variants should be classified as redirects, not a second indexed page.
8. Optional after deploy: `npm run indexnow -- --dry-run`, then `npm run indexnow` for Bing and supported search engines, not Google indexing.
9. Continue routine stream verification, update useful content on genuinely changed pages, and track Search Console impressions/clicks, crawl/indexing and Core Web Vitals. No guarantee of rankings, indexing, video results or citations in an AI answer.

Official guidance:
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- https://developers.google.com/search/docs/fundamentals/gen-ai-controls
