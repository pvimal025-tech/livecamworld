# Content quality report (2026-12-29)

Data: `src/data/cameras.json` and the production build (`npm run build`).

## Inventory

| Measure | Count |
|---|---|
| Built HTML pages | 1,316 |
| Sitemap URLs (canonical, indexable, 200) | 1,311 |
| noindex pages (search, favorites, multi-cam, 404, 1 unverified camera) | 5 |
| Listed cameras | 789 |
| Verified at their last check | 767 |
| Live at their last check / offline | 771 / 18 |
| Editorially reviewed against sources (`editorialReviewedAt`) | 103 |
| **Ad-eligible pages (all are reviewed camera pages)** | **55** |
| Stream owners (YouTube channels) | 305 |
| Embedding provider | YouTube only |

## Text per camera

Text counted: description, what you can see, and viewing tips. This is a measure of coverage, not of quality.

| Words | Cameras |
|---|---|
| Under 60 | 135 |
| 60–89 | 519 |
| 90+ | 135 |

## Duplicate and template checks

- Identical descriptions: **0**.
- Duplicate camera titles or meta descriptions: **0** (test-seo-editorial).
- Sentence patterns repeated on 5 or more cameras, with names masked: **1**. It is a deliberate notice: "exact camera position has not been confirmed …", on 9 cameras.
- Listing pages (country, city, category) are generated lists. They are kept because visitors use them to navigate, but they carry **no ads**. Category pages are indexed only with 3+ verified cameras.

## Publication and ad status

| State | Indexed | Ads |
|---|---|---|
| Verified or reviewed, listed | yes | only if reviewed + 1 or more independent sources + live + checked ≤ 7 days |
| Unverified and not reviewed | no (noindex, out of sitemap) | no |
| Offline at the last check | yes (still useful as information, with alternatives) | no |
| Removed or unlisted (`listed: false`) | 404 | no |

## Editorial workflow (already in the repo)

1. Research a camera. Use the owner's stream description first, then independent official sources. Where sources disagree, leave the detail out.
2. Write the entry in `docs/seo/editorial/batch-NN-YYYY-MM-DD.json` with `description`, `whatYouCanSee`, `viewingTips` and `sources`.
3. Run `node scripts/apply-editorial.mjs <batch> --dry`, then apply. This sets `editorialReviewedAt` and `contentUpdatedAt` and appends a note naming the batch.
4. `npm run build` validates the data, indexing, sitemaps, duplicates, ad eligibility and editorial SEO.
5. Streams: `npm run verify:youtube`.
   - Without `--write` it only reports.
   - `--write --accept-safe-replacements` applies only same-channel, identical-title, same-place replacements.
   - Everything else goes to `docs/cameras/review-queue.json` for a human.

## Remaining work

- **79 of the 161 priority cameras** (pages with Search impressions) are still unreviewed, and 686 cameras overall.
- The 18 offline streams need a decision: replace from the review queue, or unlist.
- No written permission from operators is on file. The embed setting and the description terms are the permission basis.
- Image-level moderation of each stream was not done. The removal process is in `/editorial-policy/` and `/copyright-removal/`.

## Update after Phase 3 (2026-12-29)

**Editorial review:** 219 of 788 listed cameras (was 152 after Phase 2 and 103 before it).

**Inventory** (`npm run classify:inventory`), by class:
- verified-useful 111;
- needs-content 633 (87 reviewed but thinly sourced, 546 unreviewed);
- needs-verification 24;
- unavailable 10;
- removed 2;
- human-review 4;
- repetitive-text 6.

**Source evidence of reviewed pages:**
- two or more independent sites: 92;
- one authoritative primary source: 20;
- one other site: 68;
- the owner only: 39.

All batch texts are AI-assisted research, not checked by a person. See doc 31 for the method and what remains.

## Phase 4 update (2026-12-29)

**Measured** (`npm run classify:inventory`):

| Measure | Count |
|---|---|
| AI-researched | 261 (219 at Phase 4 start) |
| Not yet researched | 504 (546 at start) |
| Researched but only one non-authoritative source | 107 |
| Content-ready | 111 |
| Human-reviewed | 0 |

The 42 new pages are sourced from Wikipedia and the owner, so they do not reach content-ready under the unchanged evidence rule; each needs an operator or official source. The 24 "needs-verification" cameras are mostly indexable (23), not noindex as doc 31 first said.