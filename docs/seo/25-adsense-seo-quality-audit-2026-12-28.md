# 25 — AdSense "Low-value content" and Search Console indexing audit (2026-12-28)

Branch: `feature/adsense-seo-quality-recovery` (built on `feature/responsive-preview-images`, c5a5869).
Status: **not merged, not deployed, AdSense review NOT requested.** Ads stay disabled (`ADS.enabled: false`).

Nothing in this report guarantees that Google will index any page or approve AdSense.

## 1. Root causes and evidence

The two problems were investigated separately.

### A. AdSense "Low-value content", the likely main cause

| Evidence | Value |
|---|---|
| Camera pages | 790 of 1,316 built pages (60%) |
| Original editorial words per camera (description + "What you can see") | min 15 · p10 42 · p25 52 · **median 75** · p75 82 · max 120 |
| Cameras under the project's own 90-word ad threshold | **718 of 790** (only 72 at or above 90) |
| Cameras under 60 words | 218 |
| Cameras with empty "What you can see" | 12 |
| Cameras with a recorded manual editorial review (`editorialReviewedAt`) | 23 |
| Repeated boilerplate on every camera page (before this branch) | 5 generic FAQ answers + FAQPage schema, identical apart from the camera name |

Relevant policy (read 2026-12-28):

- AdSense replicated content: no ads on screens "with embedded or copied content from others without additional commentary".
- YouTube API policy III.G.1: a page needs non-YouTube content that adds independent value.
- Google spam policies, scraping: includes "sites dedicated to embedding … videos … without substantial added value".

**Conclusion:** most of the site is pages built around a third-party YouTube embed, with 50–80 words of original text plus template text. That matches the "low-value / replicated content" pattern. There is no official minimum word count; the problem is the ratio of added value to embedded content.

### B. Search Console counts are not a technical fault

| GSC bucket | Finding |
|---|---|
| Excluded by noindex (36) | Old list re-checked live: only `/search/` (and its www variant) still has noindex, and that is intentional. The others now return 200 and are indexable. **Stale report.** |
| Page with redirect (76) | All re-checked: every URL redirects with a single 301 to a 200 page (http→https, www→apex, slashless→slash, retired slugs). **Correct by design.** Also confirmed in doc 23. |
| Discovered – currently not indexed (675) | Google's documentation describes this as crawl scheduling, not a quality verdict. With 790 thin camera pages and 388 city hubs, low crawl priority is expected. No technical blocker found. |
| Crawled – currently not indexed (36) | A quality signal; likely the thinnest camera and city pages. URL list needed from GSC to confirm. |

Live check of all 1,312 sitemap URLs on Cloudflare: all return **200**, there is no X-Robots-Tag, and canonical equals the URL on every page. robots.txt allows everything and lists the sitemap; ads.txt is correct.

## 2. Changed files (this branch)

| File | Change |
|---|---|
| `src/pages/camera/[id].astro` | FAQ cut from 7 to the 2 camera-specific questions ("Is it live right now?", "Who runs this camera?"). The generic questions are now in one place, linked to `/faq/`. Added a factual **Stream facts** list (Operator, Broadcast started when live, Listed since, Last checked) using `<time datetime>`, taken only from existing verified data. |
| `scripts/test-routes.mjs` | New test block 4h3: no generic FAQ on camera pages; stream facts present with the real `lastChecked` date. |
| `docs/seo/url-inventory-2026-12-28.csv` | One row per built URL: type, robots, canonical, sitemap, inbound links, title, description, H1, word counts, uniqueness, near-duplicate check, player, status, ad script, hreflang, JSON-LD, issues. |
| `docs/seo/camera-content-queue-2026-12-28.csv` | Editorial queue: every camera classified with words, verification, availability and reason. |
| This report | — |

Also included from the unmerged parent branch: responsive preview images (640 px on phones).

Effect: the camera-page median main text went from 834 to 673 words. The words removed are repeated boilerplate, not original content.

## 3. URL audit summary

1,316 HTML pages built; 1,312 sitemap URLs across 12 files; every sitemap URL has a built page.

| Type | Pages | Type | Pages |
|---|---|---|---|
| camera | 790 | category | 14 |
| city | 388 | locale home / country | 6 / 6 |
| country | 45 | continent | 5 |
| region | 39 | guides (index + 3) | 4 |
| utility | 17 | home | 1 |

There are no canonical mismatches, duplicate titles or descriptions, orphan pages, H1 problems or near-duplicate pages. Locale pages are really translated (common-English-word share is 2–14%, mostly loanwords such as "live" and "webcam").

City pages: 277 of 397 cities have only one camera. Those city pages share a median of only **17%** of their text with the camera page (range 11–31%), with about 332 city-only words. They are thin hubs, not duplicates. **Recommendation: keep and monitor them.** Do not noindex them without GSC impression data.

## 4. Noindex: accidental vs intentional

| | Count | Pages |
|---|---|---|
| Intentional | 4 | `/404.html`, `/search/`, `/favorites/`, `/multi-cam/` (personal or utility screens with no unique content) |
| Accidental | **0** | — |

No noindex was removed just to lower the count.

## 5. Redirect and sitemap corrections

**None were needed.** Redirects behave as follows: http, www and https://www each reach the apex with a single 301; the slashless URL returns 301 to the slash URL; unknown URLs return 404 with noindex. Sitemaps contain only 200, canonical, indexable URLs, and lastmod is the real content date, never the build date.

## 6. Content improvements and manual editorial review status

Camera classification (`camera-content-queue-2026-12-28.csv`):

| Class | Cameras | Meaning |
|---|---|---|
| improve-priority | 161 | Under 60 words or missing "What you can see"; rewrite first (11 are featured on the homepage) |
| improve | 516 | 60–89 words; expand with checked facts |
| exclude-candidate | 23 | Live but not yet verified; **owner decision**: noindex until verified, or verify |
| retain-no-ads | 22 | Offline (20) or embedding not allowed (2); keep, never show ads |
| retain | 68 | 90+ words, verified, live |

**No camera text was written or expanded automatically.** The brief forbids inventing locations, conditions, history or viewing tips, and that information has to come from a person checking the operator's page and the actual view. The template changes above remove the repeated boilerplate; the original text still needs manual work, starting with the 161 priority cameras, and especially the ones that already get impressions (GSC export needed).

## 7. AdSense policy readiness

| Item | Status |
|---|---|
| ads.txt | ✅ correct, authorized |
| Ads code | Verification script only on eligible pages; ads disabled |
| Ad placement rules | Never next to the player; space reserved (no CLS); only on verified, live, embeddable cameras with 90+ words and a recent check |
| Privacy policy | Mentions AdSense, cookies, YouTube, Analytics and consent. **Missing:** who the data controller is and how long data is kept; recommend adding both |
| Consent in EEA/UK/CH | Analytics and advertising denied by default. **Before ads:** publish Google's consent message (AdSense → Privacy & messaging) |
| Contact | ❌ **contact@globelivecams.com cannot receive mail: the domain has no MX records.** Used on the Contact page and on every camera's "Report a problem" link |
| About / FAQ claims | "We re-check every stream regularly" is true (daily GitHub Actions check) |
| Original content | ❌ Not ready; see section 6 |

**Verdict: do not request another AdSense review yet.**

## 8. Performance results

Responsive images (mobile Lighthouse, median of 3 runs, local build):

| Page | Score | LCP | Phone image bytes |
|---|---|---|---|
| Camera page (Times Square) | 68 → **79** | 4.68 s → **3.06 s** | 431 KB → 124 KB |
| Homepage | 93 → 93 | 2.78 → 2.76 s | 497 KB → 191 KB |

Desktop was unchanged.

**Targets not met on camera pages:** the score is under 90, LCP is over 2.5 s, and CLS is 0.27 (mobile) / 0.37 (desktop). The CLS comes from inside the autoplaying YouTube iframe and was there before this work. Changing autoplay is a product decision that was not part of this brief. INP is lab-only here; field data is in GSC → Core Web Vitals.

## 9. Remaining risks and unresolved issues

1. **Thin original text on 718 cameras.** This is the main AdSense blocker and needs manual editorial work.
2. **Contact email has no mailbox.** This is a trust signal problem.
3. 23 unverified live cameras are indexable.
4. Camera-page CLS and LCP come from the YouTube embed.
5. The privacy policy is missing the controller identity and the retention period.
6. Prioritizing by impressions is not possible without GSC exports.
7. Third-party streams can go offline between the daily checks.
8. `npm audit`: 5 vulnerabilities in the build tools only. Do not use `--force`, because it would downgrade Astro.

## 10. Dashboard actions after deployment (owner)

**Search Console**
- Export Performance → Pages (last 3 months) and send it, to rank the editorial queue by impressions.
- Export the URL lists for "Crawled – currently not indexed" and "Discovered – currently not indexed".
- Use **Validate fix** for "Excluded by noindex" only (the stale entries). Do not validate "Page with redirect"; those redirects are intended.
- Re-submit `sitemap-index.xml` only if it shows errors. Do not mass-request indexing, and do not use the Indexing API (it is only for JobPosting and BroadcastEvent pages).

**AdSense**
- Do not request review until the editorial work is deployed and checked.
- Set up the EEA/UK consent message under Privacy & messaging before turning ads on.

**Email (needs a decision; it changes DNS)**
- Option A: Cloudflare Email Routing (free). It adds MX and TXT records, so it is a DNS change that needs your approval.
- Option B: replace the address on the site with a mailbox you already own.

## 11. Rollback

The branch is not merged, so there is nothing to roll back yet. After a merge:

- `git revert <merge-commit>` on main, then push. Cloudflare redeploys automatically.
- Or, in the Cloudflare dashboard → Workers → globelivecams → Deployments, roll back to the previous version.
- Vercel stays as the backup host and is unaffected.
