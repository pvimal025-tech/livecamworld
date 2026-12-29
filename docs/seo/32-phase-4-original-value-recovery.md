# Phase 4: original value and AdSense quality recovery (2026-12-29)

Branch: `feature/adsense-seo-quality-recovery`. Baseline: `486ced4`. Commits: `23bcc93` (4a), `d44572d` (4b), `31edf1c` (4c) and the documentation commit that adds this file. Nothing has been pushed, deployed or submitted to AdSense. Advertising stays disabled.

Each statement below is marked as **measured** (from a script or a build run on this date), **checked** (read from a source by AI-assisted research) or **assumption / judgement**.

## 1. Summary

- **The quality states are now separate (measured).** Published, indexable, functional, facts sourced, AI-researched, human-reviewed, moderation cleared, usage terms clear, operator consent and ad-eligible are each computed from their own evidence (`src/lib/quality.ts`, `cameraStates`). There is no single "reviewed" flag any more.
- **Ad eligibility is now 0 (measured), down from 111.** This is deliberate, not a regression. An ad page now also needs a person's recorded approval of the text and of the stream (moderation), plus owner terms scanned with no restriction found. No page has had a human review yet. The 111 pages that meet every editorial criterion are "content-ready, awaiting human review".
- **New functionality, with no backend:**
  - a compare tool;
  - recently viewed cameras;
  - cameras at sunrise or sunset now;
  - a reliability line drawn only from genuine check history;
  - saved sets of cameras.
- **Human review workflow (measured: it works end to end in a headless browser).** A local review page records decisions; a script writes them, with reviewer and date, into the data.
- **Editorial backlog:** 42 more pages researched (2 batches), so 504 remain unreviewed, down from 546. The backlog is still large; see §3.
- **Performance (measured):**
  - the offline-page CLS of 0.11 is fixed (now 0);
  - the 860 ms TBT on Grand Pier South did not reproduce in 3 runs (46–133 ms).
- **Regression tests:**
  - behavioural tests for the quality states and the GSC queue;
  - a secret scan of the built site;
  - validation of human-review records.

**Readiness (judgement): not ready to request an AdSense review.** See §12.

## 2. Inventory: baseline and final (measured, `npm run classify:inventory`)

| | Phase 4 start (`486ced4`) | Now |
|---|---|---|
| Camera records | 790 | 790 |
| Published (listed) | 788 | 788 |
| Indexable | 787 | 787 |
| Functional (live, embeddable, checked within 7 days) | 776 | 776 |
| Content-ready (every editorial criterion) | 111 | 111 |
| AI-assisted research completed | 219 | 261 |
| Not yet researched (`not editorially reviewed`) | 546 | 504 |
| Facts sourced (two independent sites or one authoritative source) | 112 | 112 |
| Human editorial review completed | 0 | 0 |
| Moderation cleared by a person | 0 | 0 |
| Owner terms scanned, no restriction found | 592 | 592 |
| Operator consent on record | 0 | 0 |
| **Ad-eligible** | 111 (old rule) | **0** (new rule) |

Classes (unchanged rule; one class per camera):

| Class | Count |
|---|---|
| verified-useful | 111 |
| needs-content | 633 |
| needs-verification | 24 |
| unavailable | 10 |
| human-review | 4 |
| repetitive-text | 6 |
| removed | 2 |

### Why content-ready did not rise with the 42 new pages

The 42 new pages rest on the owner's description and Wikipedia. Wikipedia is one website and not a primary authority, so under the unchanged evidence rule these pages move from "not researched" to "one non-authoritative source only".

- This is the rule working, not a failure.
- The brief says not to demand several sources where one authoritative source is enough. The rule already follows that: one government, operator or official tourism source is enough (`AUTHORITATIVE_HOSTS`).
- It does not treat Wikipedia as such a source.
- Moving these pages to content-ready needs an operator or official source for each one. That is the next editorial step.

## 3. Improved pages

All of this is AI-assisted research, not human editorial review.

| Batch | Cameras | Selection |
|---|---|---|
| batch-15-2026-12-29 | 20 | The 9 unreviewed cameras with Search Console impressions (2026-12-21 and 2026-12-24 exports), then the shortest descriptions |
| batch-16-2026-12-29 | 22 | The shortest remaining descriptions |

Each batch file lists its method and the claims that were removed because no source supported them:
- the Aurora's "blank shot" and its mooring river;
- Orvieto's 1290 start date and its Signorelli frescoes;
- Wellington's isthmus and winds;
- Brundage's view of Payette Lake;
- Meinong's umbrellas and tobacco barns;
- and others.

Three cameras (Marunuma Tree Adventure, Islamorada Little Basin, Tainan Golden Coast) rest on the owner's description only and stay in the queue.

**Remaining backlog (measured):**
- 504 published pages not yet researched;
- 107 researched pages with only one non-authoritative source;
- 525 pages with no source beyond the stream owner (this overlaps the 504);
- 4 human-review blockers;
- 6 repetitive-text pages.

The priority order is `npm run gsc:priority -- Pages.csv` when a fresh export exists, then the shortest descriptions.

## 4. Indexability correction

Doc 31 said the 24 "needs-verification" cameras were noindex. **That was wrong (measured):**
- 21 are indexable because their publisher or exact view is not verified but they have an AI-assisted editorial review with sources;
- 2 are verified but cannot be embedded;
- 1 is noindex.

**Decision (judgement): leave them indexable.**
- Their text is sourced and says on the page that the exact position is not verified.
- None of them can show ads.
- Noindexing them only to tidy the classification would reduce useful coverage without evidence that it helps.

The owner may decide otherwise. A noindex for the 21 would be a one-line change in `src/lib/indexing.ts`, and it should be made only with Search Console evidence that these pages are judged low-value.

## 5. Human review and AI research

| State | Pages | Meaning |
|---|---|---|
| AI-assisted research | 261 | Text written from the owner's description and the listed sources by AI-assisted research. Stated as such in every batch file and in the camera notes. |
| Human editorial review | 0 | A person checked each claim against the sources and watched the stream. |

**Workflow (built and tested):**
1. `npm run review:build` writes `review/index.html`, a local, noindex page that is never deployed. It holds a representative sample: 2 cameras per editorial batch, of different categories, the longest texts first (34 cameras across 17 batches). The options `--ids a,b` and `--all` select other sets.
2. For each camera the page shows:
   - the live URL and the description;
   - "what you can see" and the tips;
   - every sentence as a separate claim to tick;
   - the sources, the operator and stream, and the location with a map link;
   - availability and embedding, the owner terms;
   - the source evidence and the open automated issues.
3. The reviewer chooses **approve**, **request corrections** or **reject**, and a moderation verdict (**appropriate**, **concern** or **not watched**), and can write notes. Decisions stay in the browser until **Export decisions**, which requires the reviewer's name.
4. `npm run review:apply -- <file>` writes `humanReview` `{decision, date, reviewer, moderation, notes}` into `cameras.json`. An approval with any claim left unticked is recorded as "corrections". Corrections and rejections are logged in `docs/cameras/human-review-log.json`.
5. When more than 20% of at least 10 reviewed cameras need corrections or are rejected, the script says to review the rest of the batch in full (`--all`) before approving more. That is how review requirements expand if inaccuracies recur.
6. `validate-data` rejects any human review with:
   - a future date, or a date before the text it reviews;
   - no reviewer;
   - an unknown decision or moderation value.

The ad rules count only `approved` decisions with moderation `cleared`.

**Owner action:** review the 34-camera sample, and nothing else, before any AdSense request. This is the first genuine measure of how accurate the AI-assisted research is.

## 6. Permissions and moderation (measured, `docs/cameras/permissions-audit.csv`, `moderation-queue.json`)

For each camera, the audit records:
- operator and channel;
- the stream URL and the embedding state;
- the owner's usage terms as scanned from the stream description;
- attribution (the owner is named and linked on every page);
- operator consent;
- moderation status;
- open questions.

**Findings:**
- **Embedding:** every published camera uses the owner's own YouTube player with embedding enabled by the owner. GlobeLiveCams does not copy or re-host video.
- **An embeddable video is not proof of every right.** YouTube's embedding permission covers showing the owner's player. It does not prove that the owner holds the rights to everything in the frame, or that the owner agrees to the page around it.
- **Owner terms:**
  - 592 descriptions were scanned and state no reuse restriction;
  - **22 state a restriction** (for example "duplication and distribution prohibited without permission", or "TV producers must apply for footage");
  - 174 have no record of a scan.
  - The 22 are shown only through the owner's player, with attribution. A person should read each owner's terms before any ads run on those pages (they are excluded from ads now).
- **Operator consent:** never requested for any camera (0 of 788). Not needed for embedding, but recorded as unknown.
- **Moderation:** no stream has been watched by a person for this purpose. The queue prioritises by risk of showing identifiable people:
  - high, 352: city streets, beaches, squares, including two nightlife districts, Kabukicho and Susukino, flagged by name;
  - medium, 241;
  - low, 195: wildlife, mountains, weather.
  - Titles and categories looking appropriate were **not** treated as clearance.

## 7. New functionality and why it helps visitors

| Feature | What a visitor can do here that the provider's page does not offer |
|---|---|
| `/compare/` (noindex tool) | Put up to four cameras side by side **without loading four videos**: local time, whether the sun is up there (calculated), time to the next sunrise or sunset, our latest check and since when it has been unchanged, and the distance between them. Hand the set to the Multi-Cam Wall, or save it under a name. |
| Saved sets | Named sets of cameras kept in the browser (localStorage); no account, nothing sent. |
| Recently viewed | The last 12 camera pages opened, on My Favorites, with a clear button and "compare these". |
| Sunrise or sunset now (on `/daylight-now/`) | Live cameras with a verified position where the calculated sun is within 6° of the horizon now, filterable by sunrise or sunset. Labelled as a calculation, "not what the camera shows". |
| Reliability line on camera pages | "Live at every check since <date>" from our own `statusChangedAt` check history. **No uptime percentages:** checks are periodic and cannot measure uptime, and the compare page says so. |
| Compare link on camera pages | Starts a comparison from any camera (`rel=nofollow` to a noindex tool, so 788 parameter URLs are not crawled). |

**Already present and audited:**
- local time;
- sunrise, sunset and daylight on camera pages, calculated in the browser;
- the city-level daylight list;
- the map;
- search;
- nearby and related cameras;
- offline alternatives;
- the report-a-problem link;
- favourites;
- the Multi-Cam Wall.

**Not built (judgement):**
- **Destination guides:** a focused set needs verified local knowledge for each place. Writing them from Wikipedia would be the generic tourism content the brief rules out. Three guides already exist; more should wait until human review shows the research is reliable.
- **Viewpoint filters** beyond the existing categories: the data has no verified viewpoint attribute (camera direction, height), and adding one would mean inventing it.

**Usefulness evidence:** none measured yet. No new tracking or analytics events were added. Whether visitors use them can be judged later from GA4 page views of `/compare/`, if the owner wants.

## 8. Offline cameras (measured 2026-12-29)

10 cameras are still not live:

| Status | Cameras |
|---|---|
| Private | tokyo-shibuya-scramble-crossing-ann, matsumoto-castle-honmaru-garden, downtown-laramie, naha-airport-ntv |
| Offline | bali-kintamani-mount-batur-arkaluna, koh-samui-bang-rak-the-deck, brodarica-sibenik, oarai-aqua-world-shark-tank, kusatsu-michi-no-eki-undo-chaya, itami-airport-ktv |

Candidate replacements were found by the checker and **all rejected**:
- a different beach club on another beach (Koh Samui);
- a multistream with no evidence it shows Brodarica;
- news streams (Oarai, Naha);
- a bus car park at a different part of Kusatsu.

None is substantially equivalent, so no 301.

**The 14-day rule** (from `statusChangedAt`): the first cameras reach 14 days on **2 January 2027**, the next on 7 January, and Shibuya ANN on 11 January. Until then the pages stay up with the offline notice, live alternatives and no autoplay.

After 14 days, for each camera still down:
- if a substantially equivalent stream exists, a 301 to it;
- otherwise `listed: false`, so the page is removed (404), with the city and category pages offering alternatives.

The procedure is in `docs/cameras/MAINTENANCE.md`.

## 9. Performance (measured: local static server, Lighthouse mobile, 3 runs each, same machine and settings)

| Page | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Shibuya ANN (offline) | CLS 0, TBT 141 ms | CLS 0.00003, TBT 47 ms | CLS 0.00003, TBT 39 ms |
| Grand Pier South (live, player auto-starts) | CLS 0, TBT 133 ms, perf 98 | CLS 0, TBT 54 ms, perf 99 | CLS 0, TBT 46 ms, perf 99 |

**Offline CLS: fixed.**
- **Cause, from trace attribution:** the 0.11 shift belonged to frame URL `youtube-nocookie.com/.../player_embed`, YouTube's own error screen for a private or offline video inside the auto-started iframe. Lighthouse attributed it to the parent H1.
- Blocking the flag font, GTM or YouTube separately did not remove it.
- **Fix:** offline streams are not auto-started (`YouTubePlayer.astro`). The visitor can still press play.

**Grand Pier TBT:** the Phase 3 figure of 860 ms came from one run and did not reproduce. In the 3 runs the player still auto-started. Main-thread work by origin (run 1):

| Origin | Main-thread time |
|---|---|
| Page | 658 ms |
| Unattributable | 378 ms |
| GTM | 218 ms |
| YouTube widget API | 89 ms |

No change was made. Lighthouse is diagnostic: real-user Core Web Vitals in Search Console are the measure that matters.

## 10. Tests added (all run in `npm run build`; measured passing)

| Test | Prevents |
|---|---|
| `scripts/test-quality.mjs` | AI research counting as human review; ads without an approval or a dated, signed review; future-dated reviews; uncleared moderation; offline, stale, unembeddable, unverified, unlisted or noindex pages being ad-eligible; restricted or unscanned owner terms; assumed operator consent. Also: YouTube not counting as a source, two pages of one site counting once, stock phrases, near-empty text, repetitive text. |
| `scripts/test-gsc-priority.mjs` | Wrong handling of real exports: BOM, CRLF, `http`/`www`/no-slash/query/fragment/relative URL variants merged into one page; summed clicks and impressions; impression-weighted position; CTR recomputed; missing metrics left empty (never zero-filled into a priority); redirected, removed and unmatched URLs classified; unknown headers reported, not guessed; ranking order. |
| `scripts/test-dist.mjs` (extended) | GitHub tokens, `sk-` keys, private keys, `YOUTUBE_API_KEY` or Cloudflare token values in any built file (in addition to the existing check that the only Google key is the approved browser key); ad-eligible pages without approval, moderation or clear terms. |
| `scripts/validate-data.mjs` (extended) | Human reviews with future dates, dates before the reviewed text, no reviewer or unknown values; `redirectTo` on a listed camera. |

**Existing tests that still cover the rest of the brief's list:**
- duplicate titles and descriptions;
- broken internal links;
- the sitemap (only indexable 200 pages, self-canonical);
- redirect consistency across `_redirects` and both `vercel.json` files;
- removed cameras having no page;
- `editorialReviewedAt`, `lastChecked` and other dates not in the future or before `addedDate`;
- missing metadata.

**Build (measured):**
- 1,316 pages;
- 1,310 sitemap URLs;
- 6 noindex pages (`/compare/` added);
- 0 ad-eligible;
- `tsc` clean.

## 11. Owner actions (none done on your behalf)

1. **Human review sample.** Open `review/index.html` and review the 34 cameras. Export, then run `npm run review:apply -- <file>`. This is the single most important step.
2. **Owner identity** (`src/config.ts`, `PRIVACY.owner`): the legal name of the person or business responsible for the site, as you want it published. It is left empty; nothing is invented.
3. **Mailbox verification:** send a test message to the contact address shown on `/contact/` and confirm it arrives.
4. **GA4 retention:** GA4 > Admin > Data collection and modification > Data retention. Read the actual value (2 or 14 months) and tell me, or set `PRIVACY.analyticsRetention`. It is not assumed.
5. **Email retention:** decide how long you keep contact emails, then set `PRIVACY.emailRetention`. Set `PRIVACY.confirmed: true` only after 4 and 5 are true.
6. **Consent (CMP):** before any Google ads are served to EEA/UK/Swiss visitors, enable a Google-certified CMP. AdSense > Privacy & messaging > European regulations (Google's own free message is certified), or another certified CMP. Verify the message appears and that ad requests honour it. Ads stay disabled until then.
7. **`YOUTUBE_API_KEY` secret:** GitHub > repository > Settings > Secrets and variables > Actions > New repository secret, named `YOUTUBE_API_KEY`.
   - Use a separate server key with only "YouTube Data API v3" enabled, restricted by API rather than by referrer.
   - The workflow (`.github/workflows/check-cameras.yml`, daily at 04:17 UTC) already declares only `contents: write` (to push a `camera-check/*` branch) and `pull-requests: write`. Runs on 26 and 27 December failed because the secret is missing.
   - Never put this key in the repository or in client JavaScript. The build fails if a non-approved key appears in `dist/`.
8. **Decide** whether the 21 indexable cameras with unverified positions should stay indexable (§4).
9. **After 2 January 2027:** approve removal of cameras still offline under the 14-day rule (§8).

## 12. Readiness and remaining policy risks (judgement)

**Not ready for an AdSense review request.** The reasons, in order:

1. **No human editorial review yet.** All 261 researched pages are AI-assisted. Until a person has checked a sample, the accuracy of the main content is an assumption.
2. **Most pages are still thin on original value.** 504 of 788 published pages have not been researched, and 632 rest only on the stream owner or one non-authoritative site. A directory whose typical page describes someone else's video risks the "low-value content" and "replicated content" findings that caused the rejection.
3. **No stream has been checked for appropriateness by a person.** 352 high-priority streams show public places with people.
4. **22 owners state reuse restrictions**, and consent was never requested from any operator.
5. **Consent management and privacy settings are not configured** (§11, items 2–6).

**Assumptions to watch:**
- that Google judges the site as a whole rather than the content-ready subset;
- that the new tools count as original value (they are useful, but they work in the browser and are invisible to a crawler unless rendered);
- that the 111 content-ready pages would pass a human reviewer.

**What would change the assessment:**
- the 34-camera human review passes with few corrections;
- at least the pages with Search Console impressions are fully sourced and reviewed;
- the CMP is live;
- the owner terms of the 22 restricted streams have been read.

Even then, approval cannot be guaranteed.

## 13. Sustainable workflow

1. `npm run gsc:priority -- Pages.csv` gives the queue from real demand. `npm run classify:inventory` gives the states and the backlog.
2. Write a batch from sources (`docs/seo/editorial/batch-*.json`, with a method statement), then `npm run apply:editorial`.
3. `npm run review:build`, a person reviews, `npm run review:apply`. Errors found widen the review (§5).
4. The daily stream checks (`check-cameras.yml`, once the secret exists) and the 14-day removal rule.
5. `npm run build` runs every test before anything can deploy.
