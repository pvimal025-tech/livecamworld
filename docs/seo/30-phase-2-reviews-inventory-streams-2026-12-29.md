# Phase 2: camera reviews, inventory audit, offline streams, ad eligibility (2026-12-29)

Branch `feature/adsense-seo-quality-recovery`.
- Ads stay disabled: `ADS.enabled = false` and no ad code on any page.
- Nothing was pushed or deployed, and no AdSense review was requested.

## 1. Priority camera reviews

- **49 of the 79 remaining priority cameras are reviewed**, in batches 5–9 (`docs/seo/editorial/batch-05` to `batch-09-2026-12-29.json`).
- Each review used:
  - the owner's own stream page and site;
  - independent sources (tourism boards, operators, Wikipedia, official sites).
- Claims that no source supported were removed before applying. Examples:
  - Mara crocodiles;
  - Tenby monks;
  - Natal's "300 days of sunshine";
  - the Wenshan tea research station.
- The Morro do Careca height was corrected to about 120 m.

**Not reviewed yet (30 cameras)**
- 6 have a recorded blocker in `docs/cameras/human-review.json`:
  - no independent source;
  - a wild-or-captive conflict;
  - three owner streams with no description;
  - one stream not live.
- The other 24 have no independent source beyond the owner's description yet. They stay unreviewed rather than be marked reviewed on thin evidence.

## 2. Inventory audit (790 records, `scripts/classify-inventory.mjs`)

The full results are in `docs/cameras/inventory-classification.csv`.

| Class | Count | Indexing / ads |
|---|---|---|
| Verified and useful (reviewed, sourced, live) | 116 | indexed; ads only if the full standard below holds |
| Requires original content improvements | 626 (63 under 60 words) | indexed (verified real stream, map, local time, daylight, nearby cameras); no ads |
| Requires source or permission verification | 24 | noindex (existing rule: `listed && (verified \|\| reviewed)`) |
| Unavailable | 11 | indexed with an honest offline notice and live alternatives; no ads |
| Removed | 1 | already redirected |
| Requires human review | 6 | no ads; blockers listed |
| Repetitive text (shared boilerplate between distinct streams) | 6 | no ads; see below |

**Why the 626 thin pages were not noindexed in bulk**
- Each is a real, checked stream at a confirmed place, with working tools.
- Bulk noindex was explicitly ruled out.
- Next step: rank them by Search Console impressions and review the ones people actually find first. That needs the owner's GSC export.

**Repetitive text (6 cameras)**
- Covers 3 Solitude lifts, 1 Haneda hangar camera, 1 Marunuma course and the Yumbo Centre.
- These are different cameras whose texts share one accurate context sentence. They were left as they are, not padded.
- They fail the ad standard: no viewing tips, and no review.

## 3. The 18 offline streams

**7 replaced after manual review**
- In each case the same channel is live and embeddable now, and the owner's title or description names the same place:

| Camera | Old → new | Evidence |
|---|---|---|
| Mexico City Zócalo | gj6lXqFzzbQ → _3HCFccLKCw | webcamsdemexico, "Panorámica del Zócalo" |
| Marunuma Kogen / Nikko-Shirane | 0Q2YZBnp7vk → NBf5LeevhYQ | MARUNUMA, title names Mount Nikko-Shirane |
| Kenroku-en | Cy03efFcGyk → y77RD5gNpzQ | Ishikawa Parks Division, "兼六園ライブカメラ"; the owner warns of equipment faults |
| Kansai Airport | 1dY5_2BScEE → M9tb1eYl1TI | Kansai TV, Terminal 1 as before |
| Ishigaki 730 crossing | QtXV_YsPeh4 → 5u1QhOehO_A | same channel, same title |
| Mount Washington Cog Railway | DKpD6rCgU_I → Bf9P31HpR7g | official channel, "Base Station" |
| Meishin Gifu-Hashima IC | Go207h7sYu8 → 1oaTPUpHrn4 | Chukyo TV, "岐阜羽島IC付近" |

- On the reviewed Cog Railway page, the first source now cites the new stream.
- `verify-youtube.mjs` now does the same for future automatic replacements.

**11 still offline, no replacement found**
- Each channel's live streams were checked. None shows the same place:
  - ANN and NTV run only news streams;
  - Kansai TV has no Itami stream;
  - the Koh Samui, Croatia and Kusatsu channels stream other places.
- Shibuya ANN, Matsumoto, Laramie and Naha are private on YouTube.
- Weston Revo Kitchen is deleted.
- Bali Kintamani, Koh Samui The Deck, Brodarica, Oarai, Kusatsu Michi-no-Eki and Itami are offline.
- All have been offline for less than the 14 days the maintenance rule allows before removal (since 2026-12-19 at the earliest).
- Their pages stay up, with:
  - a truthful offline notice, now including the date of the first offline check;
  - up to three live embeddable alternatives nearby;
  - no ads, no VideoObject and no video sitemap entry.
- **Weston Revo Kitchen** is deleted, not paused. Unlisting it, with a 301 to the Weston Grand Pier camera, waits for the owner's approval.

No stream was replaced with unrelated or recorded footage.

## 4. Ad eligibility (project standard, not a Google threshold)

`cameraAdEligible` in `src/lib/ads.ts` now needs all of the following at once:
- indexable and verified;
- embedding allowed;
- live at a check within the last 7 days;
- the camera's own location verified, not only the city;
- no human-review blocker;
- editorially reviewed;
- **two or more distinct non-YouTube source websites**;
- three or more things to look for and at least one viewing tip;
- the 90-word floor.

Results:
- Eligible pages: **45** (was 55, and that was before batches 5–9 added reviewed pages).
- Listing pages: never eligible.
- `scripts/test-dist.mjs` checks every ad-eligible page against `cameras.json` and `human-review.json`, separately from ads.ts.

## 5. Functionality

Already on every camera page, built from existing data with no API:
- local time and sunrise and sunset, worked out in the browser;
- whether it is light or dark now;
- nearby cameras by coordinates;
- live alternatives when a stream is offline or not embeddable;
- a report-a-problem link;
- map, search and `/daylight-now/`.

Added in this phase: the offline notice now says since when the stream has been offline. Nothing decorative or invented was added.

## 6. Privacy and keys

- `PRIVACY.analyticsRetention` and `PRIVACY.emailRetention` are now empty, not assumed.
- Each sentence appears only when `confirmed` is true **and** its own value is set.
- Owner action: read GA4 → Admin → Data collection and modification → Data retention, choose an email retention period, then fill both in.
- Personalised ads in the EEA, UK and Switzerland need a Google-certified CMP, so ads stay off until consent is configured and verified.
- `YOUTUBE_API_KEY`:
  - a repository secret only, restricted to the YouTube Data API v3;
  - the workflow has minimal permissions;
  - documented in `docs/cameras/MAINTENANCE.md`.
  - No key is in the repository.

## Verification

All of the following pass:
- `npx tsc --noEmit`;
- `npm run build` (validate-data, test-indexing, camera-check tests, build, test-dist, test-routes, sitemaps, editorial tests);
- `npm run test:maintenance`.

The build gives 1,316 pages, 1,311 sitemap URLs, 5 noindex pages and 45 ad-eligible pages.

Approval cannot be guaranteed. These changes remove the low-value patterns named in the rejection. Indexing and AdSense review stay Google's decision.
