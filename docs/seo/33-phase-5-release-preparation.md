# Phase 5: production release preparation (2026-12-29/30)

Branch: `feature/adsense-seo-quality-recovery`. Baseline: `bb83287`.

**State at the start of Phase 5 (measured):** `main` and `origin/main` were already at `c0e42ab`, the Phase 1–4 merge. It had been pushed, and Cloudflare had deployed it:
- `https://globelivecams.com/compare/` answers 200, served by Cloudflare;
- `/review/` answers 404;
- the Revo Kitchen URL answers 301 to Grand Pier South.

So the Phase 4 work is already public. The Phase 5 changes below are on the feature branch only, not merged and not pushed.

Advertising is disabled, and no AdSense review has been requested.

## 1. Pre-deployment audit

**Build:** the full `npm run build` passes. It runs validate-data, test-indexing, test-quality, test-gsc-priority, test-camera-check, the Astro build, test-dist, test-routes, check-sitemaps and test-seo-editorial.

**Pages (measured):**
- 1,316 pages built;
- 1,307 sitemap URLs, all 200, indexable and self-canonical, with no duplicates;
- 9 noindex pages;
- 0 ad-eligible pages;
- 788 unique camera titles and meta descriptions;
- all internal links resolve.

**Routes:** test-routes covers 19 indexable route types in 7 languages, the watch page, offline and removed cases, the host migration and redirect consistency (`_redirects` and both `vercel.json` files).

**Features:** 23 checks in a headless mobile browser (390 px wide, served from `dist/`), all passed:

| Area | What was checked |
|---|---|
| Compare tool | Add cameras by search; local time, sun and last check shown; distance shown; no video player loaded |
| Saved sets | Save a set, reopen it |
| Recently viewed | Pages appear in the list; "Clear history" empties it |
| Sunrise or sunset now | 18 cameras listed at the time of the test |
| Camera pages | Stream facts and the compare link |
| Offline pages | Live alternatives listed; no auto-start |
| Held embeds | YouTube link, no player |
| Search and map | Search for "fuji" gives 24 camera links; map markers render |
| Mobile and errors | No horizontal overflow on compare, favorites and 9 other templates; no page errors |
| Consent | Paris time zone: 0 GTM requests before a choice and GTM after Accept. India: GTM loads normally |

**Release blockers found and fixed:**

1. **Stale stream checks (blocker).** 739 of 788 cameras had last been checked on 2026-12-24. The daily check workflow has failed since 2026-12-26 because the `YOUTUBE_API_KEY` secret is missing. From 2026-12-31 the 7-day freshness rule would have removed every LIVE badge and emptied the "live now" sections. All stale cameras were rechecked on 2026-12-29/30 with the keyless checker (§6). **This recurs within 7 days unless the secret is added.**
2. **Tracking before consent.** GTM loaded for European visitors before they chose, with analytics storage denied but cookieless pings possible. Now GTM is not fetched at all for European time zones until Accept, and the `<noscript>` GTM iframe was removed.
3. **Two embeds with unresolved owner terms:** put on hold (§2).

## 2. Source permissions

See `docs/cameras/permissions-review.md` for the full table and the questions that need your decision.

**Scan (checked):** the 174 owner descriptions never scanned before were read on 2026-12-29. Every published camera now has a terms record:

| Terms | Cameras |
|---|---|
| None found | 762 |
| Conditions this site meets (credit) | 1 |
| Broadcast footage only | 1 |
| Restriction noted | 24 |

**Restrictions are now separated by what they restrict:**
- re-upload only;
- copyright notices only;
- credit required;
- TV footage only;
- "duplication and distribution";
- "use".

The brief listed 22 restricted cameras. In fact 2 of those had harmless terms (Tokyo Station allows reuse with credit, and Kenrokuen's terms only concern TV footage), and the new scan added 4, giving 24.

**Disabled where it cannot safely be resolved:** KTV (Fujikawaguchiko Oishi Park) and Venice V Hotel state that *use* is prohibited without permission. Their embeds are on hold (`embedHold`): the page keeps the preview and a "Watch on YouTube" link and says the hold is ours, not the owner's.

**Not disabled, your decision:** the 22 "duplication and distribution" cameras. Embedding copies nothing, and the owners left embedding on. They stay embedded with attribution and are excluded from ads.

**Not bypassed:** nothing. The 4 cameras whose owners switched embedding off still link to YouTube only.

## 3. Unverified camera positions

**Finding (measured):** none of the 21 cameras with an unverified position has coordinates. So they have no map marker, no distance, no sun calculation and no geo or VideoObject markup, and each page says the location refers to the city only. No misleading coordinates needed removing.

**Assessment, page by page:**

| Cameras | Assessment | Action |
|---|---|---|
| 11: Gaylord, New Orleans balcony, Madison, Roswell, Scottsville, Kamakura, Big Bear, Great Lakes eagle nest, Little Miami eagle nest, Fukuoka Airport, NC Wildlife | Substantial, sourced or owner-specific text that is accurate about the unknown position | Kept indexable |
| 6: Venice Beach north boardwalk, Sacré-Cœur, Madrid skyline, Warsaw skyline, Chao Phraya, Chaweng Bondi | Thin, two sentences with nothing listed to see, but the view itself is known | Rewritten from the owner's description and Wikipedia (batch 17) without claiming a position. Kept indexable |
| 2: Sittard camera 2, Sydney Harbour (WebcamSydney 1) | View unknown (Sittard), or a duplicate of the verified McMahons Point page (Sydney). No Search Console history | **Withdrawn from search** (`searchExcluded`, with reasons). Pages kept for visitors. The Sittard city page follows (noindex) because it has no other camera |
| 2: Melbourne city intersection, Venice V Hotel | Thin, view or position unknown, but they **have Search Console history** | **Kept indexable** after the build's GSC guard flagged them; withdrawal needs your approval |

**Proposal for those 2:** withdraw both from search. Venice V Hotel is also on embed hold, so its page has no player. Withdrawing Melbourne's camera also makes the Melbourne city page noindex, because it is that city's only indexable camera.

**Related limitation (not changed):** 256 verified cameras use landmark-level coordinates (for example "centre of Dam Square"). The camera page labels them "approximately", and they are accurate enough for the map, distances and the sun calculation.

## 4. Privacy and security

- **Advertising:** disabled (`ADS.enabled: false`); no AdSense script. AdSense meta and `ads.txt` unchanged.
- **Tracking (fixed):** see §1, blocker 2. Outside Europe, GTM loads after the page has loaded, as before.
- **Privacy policy updated (dated 2026-12-29):**
  - it now covers the local-storage tools (`glc-likes`, `glc-recent`, `glc-collections`);
  - it describes the new rule that GTM and GA do not load in Europe before consent.
- **Production output** (test-dist, run on every build) fails the build if `dist/` contains:
  - a Google API key other than the approved website-restricted browser key;
  - GitHub tokens, `sk-` keys, private keys, `YOUTUBE_API_KEY` values or Cloudflare tokens;
  - any file under `review/`, `docs/`, `scripts/` or `src/`;
  - any `.md` file or `.env` file;
  - review decisions, the review log, inventory, permissions or moderation files, or the GSC queue;
  - the review tool's code.
- **`review/index.html` is never deployed.** It is outside `public/`, so Astro never copies it. The test above enforces this, and the live site answers 404 for `/review/index.html`.
- **The browser key:** `SITE.youtubeBrowserKey` is public by design (the viewer count). It must stay restricted to the site's domains in Google Cloud. That restriction can't be checked from here.

## 5. Owner information still needed

1. **Owner identity** (`PRIVACY.owner`).
2. **Mailbox check:** send a test message to the contact address.
3. **Actual GA4 retention** (`PRIVACY.analyticsRetention`).
4. **Email retention** (`PRIVACY.emailRetention`), then `PRIVACY.confirmed: true`.
5. **A Google-certified CMP** before any ads.
6. **The `YOUTUBE_API_KEY` repository secret.** Urgent: see §1, blocker 1. The owner reports it was added on 2026-12-30. A key tested that day returned 403 "Permission denied" from YouTube Data API v3, so confirm with a manual run of the workflow (Actions, Check cameras, Run workflow). The key must allow YouTube Data API v3, with no website restriction. Never add it to Cloudflare; the Cloudflare build needs no secrets.
7. **Decisions** on `docs/cameras/permissions-review.md` questions 1–4, and on the 2 search withdrawals in §3.
8. **The human review** of the sample in `review/index.html`.

## 6. Content recovery during Phase 5

- **Batch 17 (6 thin pages):** AI-assisted, unsupported claims removed.
- **Owner terms scan:** 174 cameras.
- **Stream recheck:** all 773 listed cameras last checked before 2026-12-29 were rechecked keyless on 2026-12-29/30 (5 chunks plus 3 stragglers); every listed camera now has a check from 2026-12-29 or later. The review queue grew to 32. Newly offline streams are in the review queue (`docs/cameras/review-queue.json`), and the 14-day rule applies to them from their `statusChangedAt` date.
- **Inventory:** 497 published pages not editorially reviewed (517 have no source beyond the stream owner). Human-reviewed: 0. Ad-eligible: 0.

## 7. Release checklist and rollback

**Deployment workflow (from the repository):**
- Cloudflare Workers Builds is connected to `pvimal025-tech/livecamworld`, with production branch `main`.
- Build command `npm run build`; deploy command `npx wrangler deploy` (`wrangler.jsonc`, `docs/hosting-cloudflare.md`). If any test fails, the build fails, and nothing deploys.
- Vercel stays configured as a fallback (`vercel.json`, `public/vercel.json`).

**Private preview:** `wrangler.jsonc` has `"previews": {}` and `workers_dev: true`. Pushing the feature branch (GitHub Desktop → Push origin on `feature/adsense-seo-quality-recovery`) makes Cloudflare build a preview version. Its URL appears under Workers & Pages → livecamworld → Deployments.
- **Preview URLs are unlisted, not private.** Anyone with the link can open them.
- To make it private, add Cloudflare Access (free for up to 50 users): Zero Trust → Access → Applications → self-hosted, for `*-livecamworld.<account>.workers.dev`, allowing only your email. This is a dashboard step I cannot do.
- Preview pages carry the production canonical, so search engines will not index them as separate pages.

**Environment variables:**

| Where | What |
|---|---|
| Cloudflare build | None. The build is static and needs no secret |
| GitHub Actions `check-cameras.yml` | `YOUTUBE_API_KEY` (repository secret); permissions `contents: write` and `pull-requests: write` |
| GitHub Actions `ci.yml` | `contents: read` |
| Repository and `dist/` | No secrets |

**Rollback:**

| Option | How |
|---|---|
| (a) Cloudflare | Workers & Pages → livecamworld → Deployments → choose the previous deployment → Rollback. Instant, no Git change |
| (b) Git | Revert the merge commit on `main` in GitHub Desktop (History → right-click the merge → Revert changes in commit), then push. Cloudflare rebuilds the previous state |
| (c) Host fallback | Point DNS back to Vercel, as in `docs/hosting-cloudflare.md` |

**Known limitations:**
- Preview URLs are not private without Cloudflare Access.
- The URL without a trailing slash for the removed Revo Kitchen camera takes 2 hops: 301 to the slash form, then 301 to the target. Google follows it.
- The freshness of the LIVE badges depends on the daily check workflow, which needs the secret.
- `workers_dev: true` keeps the `workers.dev` address answering. Its pages carry the canonical domain.
- A held page still includes the small inline player script, but it makes no YouTube request.

## 8. Readiness decisions (separate)

1. **Safe for private preview deployment: yes.**
   - The build and all tests pass.
   - The feature checks pass.
   - No secrets or internal files are in the output.
   - Preview URLs are unlisted rather than private until Cloudflare Access is added.
2. **Safe for public production deployment: yes, with one condition.**
   - Phase 5 fixes real issues already present in production: stale LIVE status from 31 December, tracking before consent, and two embeds with unclear owner terms.
   - It adds no risk that tests do not cover.
   - **Condition:** add the `YOUTUBE_API_KEY` secret within 7 days of deploying, or the freshness problem returns.
   - This needs your approval of this checklist before merging to `main`.
3. **Ready for AdSense review: no.**
   - 0 human-reviewed pages and 0 ad-eligible pages.
   - 497 pages not yet editorially reviewed.
   - No moderation done.
   - 24 owners with restrictions unresolved.
   - CMP and privacy details not configured.
