# AdSense review checklist (2026-12-29)

Legend:
- **PASS**: verified with evidence.
- **FAIL**: a problem remains.
- **MANUAL**: needs the owner or a decision.

## Before deploying the branch

| Check | Status | Evidence |
|---|---|---|
| `npm run build` (data, indexing, dist, routes, sitemaps, editorial SEO) | PASS | 1,316 pages, 118,742 links, all checks passed |
| `npx tsc --noEmit` | PASS | exit 0 |
| `npm run test:maintenance` | PASS | doc 29 run |
| No AdSense JS while ads are off; meta tag on every page | PASS | test-dist |
| Ad-eligible pages are reviewed camera pages only | PASS | test-dist: 55 pages |
| Lighthouse mobile ≥ 90 on Marienplatz, Times Square, home, country, city, map | PASS | 97 / 96 / 92 / 99 / 98 / 97 (doc 29) |
| LCP ≤ 2.5 s (lab) | FAIL (homepage) | 2.57 s on battery; all other pages ≤ 2.41 s |
| CLS ≤ 0.1 | PASS | 0 on all six pages |
| Merge and deploy | MANUAL | Needs your approval |

## After deploying

| Check | Status |
|---|---|
| `npm run check:live` and `npm run check:sitemaps:live` | PASS on the current production; re-run after deploy |
| robots.txt `Allow: /`, sitemap listed; Googlebot, Mediapartners-Google and AdsBot get 200 with no challenge | PASS (current production) |
| ads.txt: `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0` | PASS |
| Search Console: submit `sitemap.xml`; inspect `/editorial-policy/` and 3 reviewed camera pages | MANUAL |

## AdSense account

| Check | Status |
|---|---|
| Sites → globelivecams.com still shows as verified (meta tag + ads.txt) | MANUAL |
| Privacy & messaging: create the European regulations (GDPR) message with Google's certified CMP. Required before personalised ads in the EEA, UK and CH (13554116). | MANUAL |
| Auto ads: leave off, or keep page exclusions. The script is only emitted on eligible pages anyway. | MANUAL |

## Owner information still missing

| Item | Status |
|---|---|
| Owner or operator name for the privacy policy | MANUAL |
| Owner reads the actual GA4 data retention (Admin → Data collection and modification → Data retention) and decides the email retention, enters both in `PRIVACY` (src/config.ts; now empty, nothing assumed), then sets `PRIVACY.confirmed = true` | MANUAL |
| The `contact@globelivecams.com` mailbox works (Cloudflare Email Routing) | MANUAL |
| `YOUTUBE_API_KEY` repository secret, so the daily stream check runs (`docs/cameras/MAINTENANCE.md`) | MANUAL |

## Readiness assessment

**Recommendation: do not resubmit yet.**

The technical, policy-gating, transparency and performance work is in place and tested. The remaining gap is the one the rejection named:
- only 103 of 789 camera pages carry researched, sourced text;
- only 55 qualify for ads;
- 135 pages are still under 60 words.

Google publishes no threshold, so no number guarantees approval. A reasonable next milestone before resubmitting:
1. Finish the 79 remaining priority cameras.
2. Settle the 18 offline streams.
3. Complete the owner items above.
4. Deploy, then let Google recrawl for a few weeks.

## Phase 3 status (2026-12-29)

| Item | Status |
|---|---|
| Revo Kitchen 301 (Cloudflare and Vercel), sitemap and links cleaned | DONE (verified locally on the Cloudflare runtime) |
| Remaining priority cameras | 26 reviewed; 4 in human review |
| 626-page content backlog | 67 reviewed this phase; 546 unreviewed: NOT DONE |
| Evidence-based ad standard | DONE (111 eligible; ads still off) |
| Offline streams | 10 (4 private, 6 ended); the 14-day rule applies from 2027-01-02 |
| Search Console queue script | DONE; waiting for an export |
| Owner identity, mailbox test, GA4 and email retention, certified CMP, `YOUTUBE_API_KEY` | MANUAL (doc 31 §8) |
| Human check of the AI-assisted texts | MANUAL |
| Request an AdSense review | NOT READY |

## Phase 4 checklist status (2026-12-29)

- [x] Quality states separated; no single reviewed flag
- [x] Human review workflow built and tested
- [ ] Human review of the 34-camera sample (owner)
- [ ] Moderation of high-priority streams (owner)
- [ ] Owner terms of the 22 restricted streams read (owner)
- [ ] Owner identity, GA4 and email retention confirmed (owner)
- [ ] Google-certified CMP enabled and verified (owner)
- [ ] `YOUTUBE_API_KEY` repository secret added (owner)
- [x] Offline CLS fixed; Grand Pier TBT not reproduced
- [ ] Offline cameras: 14-day removals from 2 January 2027
- [ ] AdSense review request (separate approval required; not ready)