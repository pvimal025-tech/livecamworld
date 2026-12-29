# Phase 3: content backlog, ad standard, removals and AdSense readiness (2026-12-29)

Branch: `feature/adsense-seo-quality-recovery`. Baseline: `f3a17b6`.

- Ads stay disabled: `ADS.enabled = false`, and no ad code is served.
- Nothing was pushed or deployed, and no AdSense review was requested.

## How the work was verified

| Kind | What it covers |
|---|---|
| **Automated checks** | The build tests: validate-data, test-indexing, camera-check tests, test-dist, test-routes, check-sitemaps and test-seo-editorial. <br>Also: `tsc`, the keyless stream checker (`verify:youtube`), the local Cloudflare runtime (wrangler dev) for redirects and status codes, and mobile Lighthouse runs. |
| **AI-assisted research** | Every camera text written in batches 5–14. Sources were the owner's YouTube page and the Wikipedia introductions (or official pages) listed per camera, read by Claude through public endpoints. Each batch file's `method` field states this. **No person has checked these facts on site or against the operators.** |
| **Genuine human verification** | None was recorded in this phase. The owner approved removing Revo Kitchen. Everything in `docs/cameras/human-review.json` still needs a person. |

## 1. Weston-super-Mare Revo Kitchen

**Why it was removed**
- The video `4uxd4SFnLKU` was deleted on YouTube: oEmbed returns 404.
- The owner's channel (Beach Life Cams) has no Revo Kitchen stream; all its live streams were checked.

**Where it redirects:** `weston-super-mare-grand-pier-south`. This counts as substantially the same visitor intent:
- same operator;
- same Weston-super-Mare beach;
- the view also looks south along the sands;
- about 600 m away;
- live, embeddable, with a verified position.

**What changed**
- `listed: false` and `redirectTo` are set in `cameras.json`.
- The page is no longer built.
- It is gone from every sitemap and every internal link, and from the related, nearby and alternative lists, which are all built from listed cameras.
- No structured data references it.

**Redirect rules**
- Cloudflare: `public/_redirects`.
- Vercel fallback: both `vercel.json` files.
- Each has two rules, with and without the trailing slash, so there is no 307→301 chain.

**Verified on the Cloudflare runtime (wrangler dev, local)**
- Both URLs answer `301` to `/camera/weston-super-mare-grand-pier-south/`.
- The target answers `200`.
- An unknown camera URL answers `404`.

**Guard:** `scripts/test-dist.mjs` fails the build if:
- the three redirect configs disagree;
- the target is unlisted or is itself redirected;
- a page or sitemap entry is left for the removed camera.

## 2. The 30 remaining priority cameras

- **26 reviewed.**
  - The 24 without a blocker are in batches 10–11.
  - Berneray and the Philippine eagle nest are in batch 12, with their blockers resolved:
    - **Berneray:** its stream was unplayable, and the same channel was live again (`ww9O8IgEE-k`, title names East Beach, Berneray).
    - **Philippine eagle:** the stream is explore.org's own. It states a wild nest on Mount Mamaon, run with the Raptor Resource Project and the Philippine Eagle Foundation.
- **4 remain in human review** (`docs/cameras/human-review.json`):
  - Venice Ca' Angeli: no source except the hotel.
  - Werl squirrel box, Nordfjord red deer, Silvaplana Nira Alpina: the owner gives no description.

## 3. The 626-page backlog

**Done**
- 67 cameras were reviewed in batches 10–14, starting with the shortest descriptions.
- Every review removed claims no source read here supported. Examples:
  - Kansai's opening year and architect;
  - Sugarloaf in the Copacabana view;
  - the Zócalo buildings;
  - "fewer than 150 people" on Berneray;
  - aurora months in Tromsø;
  - the Kabukicho arch;
  - "few flights" at Obihiro.

**Inventory now** (`npm run classify:inventory`, 790 records)

| Class | Phase 2 end (`f3a17b6`, old rule) | Phase 3 start (new rule) | Now |
|---|---|---|---|
| Verified and useful (no content issue) | 116 | 111 | 111 |
| Needs content: reviewed, but sourced only by the owner or one non-authoritative site | (in needs-content) | 20 | 87 |
| Needs content: not yet reviewed | (in needs-content) | 611 | 546 |
| Needs content, total | 626 | 631 | 633 |
| Requires source or permission verification (see correction below) | 24 | 24 | 24 |
| Unavailable (offline) | 11 | 10 | 10 |
| Removed | 1 | 2 | 2 |
| Human review | 6 | 6 | 4 |
| Repetitive text | 6 | 6 | 6 |

**Correction (Phase 4, 2026-12-29).** This table first labelled the 24 "requires verification" cameras as noindex. That was wrong. 23 of them are indexable: 21 because their position or publisher is not verified but they have an AI-assisted editorial review with sources (the indexing rule is `listed && (verified || editorial review)`, `src/lib/indexing.ts`), and 2 that are verified but cannot be embedded. Only 1 is noindex. None of them is eligible for ads. See `docs/seo/32-phase-4-original-value-recovery.md`, §4.

The Phase 2 "verified-useful" count used a looser rule: reviewed, with two or more sources of any kind, the owner's page included. The new evidence rules (section 5) are stricter about where sources come from. Pages reviewed in this phase move from "not yet reviewed" to "reviewed" inside needs-content when Wikipedia is their only outside source.

**Honest status:** the backlog is **not** substantially addressed.
- 546 of the 626 pages are still unreviewed: verified real streams, but with text taken from the owner's description.
- They stay indexed: verified stream and place, map, local time, daylight and nearby cameras.
- They carry no ads, and none was bulk-removed.
- At the pace of these batches (12–16 cameras each, every fact checked against a page actually read), the rest needs roughly 35–45 more batches.
- When an export is available, the order should come from Search Console (section 7).

## 4. Original value on the page

Each reviewed page now gives:
- the operator and the camera's position as the operator states it;
- what is in view, with named landmarks only when the owner or a source names them;
- sourced context about the place;
- practical advice only when the owner gives it (stream delays, rewind, maintenance, snow-pole readings, crowd maps).

Every camera page already has, built from data with no external API:
- local time, today's sunrise and sunset, and whether it is light or dark at the camera;
- nearby cameras by coordinates;
- live alternatives when a stream is offline;
- a report link and the last-check date.

The offline notice now states since when the stream has been offline.

## 5. Ad eligibility: from counts to evidence

**Before:** fixed counts.
- 90 words;
- 2 non-YouTube hosts;
- 3 "what you can see" items;
- at least 1 viewing tip.

**What was wrong with them**
- 42 well-sourced pages failed only for lack of a tip. Tips are published only when a source supports them, so requiring one rewards invented advice.
- 55 pages failed only the word count.

**Now:** `src/lib/quality.ts` is one module used by the ads, by test-dist and by the inventory. It requires:
- editorial review;
- the camera's position verified;
- no human-review blocker;
- sources beyond the owner, either:
  - **two independent websites**; or
  - **one authoritative primary source** (a government domain, or a hand-checked list of official tourism bodies and site operators, each with its reason in the file);
- at least one observation that is not a stock phrase ("Weather", "Visitors");
- text that is not a near-copy of a sibling page;
- a 40-word near-empty guard.

Plus the existing stream conditions: indexable, verified, embeddable, live at a check within 7 days.

**Result:** 111 ad-eligible camera pages (was 45).
- This was not done to grow inventory. Every one is reviewed, position-verified, live and sourced beyond the stream owner.
- 87 reviewed pages in needs-content remain ineligible, most because Wikipedia alone is one non-authoritative source.
- These are project standards, not Google thresholds.

## 6. Offline maintenance

**10 streams are offline.** Rechecked 2026-12-29:
- **Private (4):** Shibuya ANN, Matsumoto Castle, Downtown Laramie, Naha NTV.
- **Ended, video still exists (6):** Bali Kintamani, Koh Samui The Deck, Brodarica, Oarai, Kusatsu Michi-no-Eki, Itami.
- No candidate matches the place:
  - the checker's candidates were rejected (different place, multistream, or news);
  - Kansai TV has no Itami stream.

**Rules** (in `docs/cameras/MAINTENANCE.md`)
- Offline or private: 14 days from the first offline check.
- Deleted: remove at once, after checking the channel.
- Removal procedure: `redirectTo` with three redirect configs, or a 404.

**Earliest date the 14-day rule applies**
- 2027-01-02: streams first offline on 2026-12-19.
- 2027-01-07: streams first offline on 2026-12-24.
- 2027-01-11: Shibuya ANN, first offline on 2026-12-28.

## 7. Search Console queue

```
npm run gsc:priority -- <Pages.csv> [--out docs/cameras/gsc-priority-queue.csv]
```

- It reads a Search Console "Pages" export locally, with no API or credentials.
- It matches www and http URLs to camera pages.
- It joins the result with the quality issues and the stream state.
- Ranking: log(impressions) × gap. The gap is:
  - 3 for content issues;
  - 2 for an offline stream;
  - 1 for a low CTR in the top 20.
- Removed and unknown URLs are flagged.
- Tested on a sample export; no real export has been supplied yet.

## 8. Owner configuration (nothing assumed)

| Item | Where | What the owner must do |
|---|---|---|
| Owner identity | `PRIVACY.owner` in `src/config.ts` (empty) | Enter the person or business name exactly as it should appear; set `PRIVACY.confirmed = true` only after all rows below. |
| Contact mailbox | `SITE.contactEmail` (`contact@globelivecams.com`) | Set up Cloudflare Email Routing, send a test mail from an outside account and reply to it. |
| GA4 retention | `PRIVACY.analyticsRetention` (empty) | Read GA4 → Admin → Data collection and modification → Data retention, and copy the actual value. |
| Email retention | `PRIVACY.emailRetention` (empty) | Decide how long contact emails are kept, keep to it, and enter it. |
| Certified CMP | AdSense → Privacy & messaging, or a Google-certified CMP | Needed before personalised ads in the EEA, UK and Switzerland. Configure it, check that Consent Mode signals reach Google, then only enable ads with separate approval. |
| YouTube API key | GitHub → Settings → Secrets → Actions → `YOUTUBE_API_KEY` | A new key, restricted to YouTube Data API v3, application restriction None (runner IPs change). Never the site's browser key, never committed. Steps: `docs/cameras/MAINTENANCE.md`. |

## 9. Final validation (2026-12-29)

**Build and tests**
- `npx tsc --noEmit`: pass.
- `npm run build`, all tests: pass. Totals:
  - 1,315 pages;
  - 118,627 internal links;
  - 1,310 sitemap URLs;
  - 5 noindex pages;
  - 111 ad-eligible pages, all reviewed camera pages;
  - 788 unique camera titles and descriptions.
- `npm run test:maintenance`: pass.

**Cloudflare runtime (local)**
- Redirects: `301` in a single hop.
- Unknown camera URL: `404`.
- The offline page shows its notice and alternatives, carries no ad flag, and is indexable with a viewport tag.
- The country/city page answers 200, indexable.

**Mobile Lighthouse** (local, single runs, laptop on battery, so indicative only)

| Page | Performance | A11y | BP | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Levi (reviewed, live) | 92 | 100 | 92 | 100 | 2.8 s | 0 |
| Shibuya ANN (offline) | 97 | 100 | 92 | 100 | 1.0 s | 0.111 |
| Tokyo city page | 99 | 100 | 100 | 100 | 2.3 s | 0 |
| Grand Pier South (redirect target) | 76 | 100 | 92 | 100 | 2.4 s | 0 |

**Open findings**
- **CLS on offline camera pages:** 0.06–0.11, reproducible, with the H1 as the shifted node. Live pages measure 0.
  - Ruled out: the flag font, GTM, YouTube, and the consent bar (it is fixed to the bottom).
  - The cause is not yet found.
- **Grand Pier TBT:** 860 ms. The page's own script takes about 2.4 s of CPU, and GTM about 0.7 s. Needs a repeat on mains power before acting.

## 10. Readiness assessment

The site is **not** ready to request an AdSense review.

**Done**
- Ads are conservative and off.
- Low-value pages (listings, offline streams, unreviewed and unsourced pages) carry no ads.
- Deleted streams are handled with a verified 301.
- The ad standard is evidence-based.
- 219 of 788 listed pages have editorially reviewed text.

**Outstanding**
- 546 camera pages still carry only the owner's text.
- 87 reviewed pages rest on the owner alone or one non-authoritative source.
- 4 cameras await human review.
- 10 streams are offline.
- The offline-page CLS finding is open.
- All owner actions in section 8 are outstanding.
- None of the AI-assisted research has been checked by a person.

Passing the technical tests is not evidence of approval, and approval cannot be guaranteed.
