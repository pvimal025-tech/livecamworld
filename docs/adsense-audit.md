# AdSense "Low-value content" audit: GlobeLiveCams (repo: livecamworldmain)

- Date: 2026-12-29
- Branch: `feature/adsense-seo-quality-recovery`
- Production domain: `https://globelivecams.com`, from `SITE.url` in `src/config.ts` and the live checks.
- Earlier detailed audits: `docs/seo/25`–`29`. This document consolidates them and adds this round's findings.

## 1. Policy sources read (2026-12-29)

All 13 pages requested in the brief loaded:
- AdSense 10015918, 10502938, 48182, 7299563, 13554116, 12169212;
- Search Console 9044175;
- Publisher Policies 11035931, 11190248, 11112688, 11169917;
- Search Central spam policies and helpful content.

**None states a minimum word count, a traffic requirement, an ad-to-content ratio or an approval timeline.** The helpful-content page says outright that Google has no preferred word count.

### Mandatory rules that apply to this site

| Rule | Source |
|---|---|
| No Google ads on screens with "embedded or copied content from others without additional commentary, curation, or otherwise adding value". Listed example: "sites dedicated to embedding content such as video … without substantial added value". | 11190248, 10502938, Search spam policies (scraping) |
| No ads on screens "without publisher-content or with low-value content", or used for "alerts, navigation or other behavioral purposes", or that are "under construction" or "dead end". | 11112688 |
| No ads on screens with more ads than publisher content. Header, footer and links do not count as content. The policy does not say whether an embedded third-party video counts. | 11169917 |
| No ads on "any non-content-based page" or pages "published specifically for the purpose of showing ads". No ads in placements meant for navigation. | 48182 |
| Personalised ads in the EEA, UK and Switzerland require a Google-certified CMP integrated with IAB TCF. | 13554116 |
| Ownership verification by one of: AdSense code snippet, ads.txt snippet, or meta tag. | 12169212 |
| ads.txt must authorise the seller. | 10502938 |

### Recommendations (not mandatory)

- Contribute your own original content when embedding video (7299563, 10015918).
- Add accurate authorship information.
- Avoid content written to a word count.

## 2. Architecture (confirmed)

- Astro 7, fully static (`output: 'static'`, trailing slash always).
- Tailwind v4, TypeScript.
- Hosted on Cloudflare Workers Static Assets (Free), with Vercel as a fallback.
- No backend, no database, no CMS.
- Camera data lives in `src/data/cameras.json` (789 listed cameras).
- Maintenance scripts are in `scripts/`; the daily check workflow is `.github/workflows/check-cameras.yml`.

### External providers

| Provider | Use | Terms / handling |
|---|---|---|
| YouTube (all 789 cameras, 305 channels) | Official embedded player (`youtube-nocookie`), thumbnails from `i.ytimg.com` | Embedding is allowed only where the owner enables it. The checker rejects streams whose description bans reuse. YouTube branding and controls are kept. Nothing is proxied or rehosted. |
| Google Tag Manager / GA4 | Analytics | Consent Mode v2 defaults: denied in the EEA, UK and CH until consent. |
| Natural Earth | Map outlines | Public domain, credited under the map. |
| Twemoji flags font | Flag glyphs | CC-BY, credited in the footer. |

Sunrise, sunset and local time are computed in the browser from coordinates and the IANA time zone, with no external API. **No weather is shown**: no authorised weather provider is configured.

## 3. Page types

| Type | Source | URL | Purpose / original value | Findings | Index | Ads (after fix) |
|---|---|---|---|---|---|---|
| Camera | `src/pages/camera/[id].astro` | `/camera/<id>/` | Player, own description, what you can see, tips, sources, local time and daylight, status and last check, related cameras, report link | 135 of 789 under 60 words. 103 editorially reviewed with sources. | Indexed if verified or reviewed | Only reviewed, live, checked within 7 days (55 pages) |
| Country | `src/pages/[country]/index.astro` | `/<country>-live-cams/` | Navigation: cities, categories, camera list | Mainly a list of links | Indexed | **None** (was: any page with a verified camera) |
| City / region | `[country]/[city].astro`, `[country]/[kind]/[region].astro` | `/<country>-live-cams/<city>/` | Navigation | Lists only | Indexed | **None** (was: 2+ cameras) |
| Category | `live-cams/[category].astro` | `/live-cams/<cat>/` | Navigation | List | Indexed when 3+ verified | **None** (was: yes) |
| Homepage | `index.astro` | `/` | Hub: search, map, featured, explanation | Navigation hub | Indexed | **None** (was: yes by default) |
| World map, cities, countries, statistics, daylight-now, sitemap | various | | Utility and navigation | | Indexed | **None** (was: yes by default) |
| Guides (3) | `guides/[slug].astro` | `/guides/<slug>/` | Original how-to articles | About 600 words each, specific | Indexed | None |
| About, Contact, FAQ, Terms, Privacy, Copyright, **Editorial policy (new)** | | | Trust | Owner identity missing (privacy page gated) | Indexed | None |
| Search, favorites, multi-cam, 404 | | | Utility | | **noindex** | None |

## 4. Confirmed findings (severity: H = high, M = medium, L = low)

| # | Finding | Policy | Severity | Status |
|---|---|---|---|---|
| F1 | Ads were allowed by default on every indexable page (`ads = !noindex`), including navigation, utility and trust pages. | 11112688, 48182 | H | Fixed |
| F2 | Country, city and category pages (link lists) were ad-eligible. | 11112688 | H | Fixed |
| F3 | Camera pages could carry ads without editorial review; the only gate was a 90-word floor. | 11190248 | H | Fixed |
| F4 | Thin camera text: 135 cameras under 60 words, and 686 not yet reviewed against sources. | 11190248, 9044175 | H | Partly fixed. Remains the main risk. |
| F5 | The AdSense script loaded on eligible pages only for verification. | Performance (not a policy issue) | M | Fixed earlier (doc 29) |
| F6 | No public editorial, sourcing or moderation policy. | Trust (recommendation) | M | Fixed |
| F7 | The About page claimed "a person on our team has confirmed" each verified stream, which cannot be shown. | Accuracy | M | Fixed |
| F8 | 18 streams offline or removed. | Dead ends (11112688) | M | Not ad-eligible. 4 replaced. 18 in the review queue. |
| F9 | World-map SVG anchors without `href`. | Crawlability | L | Fixed (doc 29) |
| F10 | The privacy policy lacks the owner identity and confirmed retention periods. | Transparency | M | **Manual: owner** |
| F11 | The consent banner is custom, not a Google-certified CMP. | 13554116 (applies only once personalised ads serve) | M (blocking before ads) | **Manual: enable Google's CMP in AdSense → Privacy & messaging** |
| F12 | Auto ads in the AdSense dashboard cannot reach ineligible pages, because the script is emitted only on eligible pages. | 11112688 | | Confirmed by build test |

## 5. Checked and not found

- Duplicate camera descriptions: 0.
- Duplicate titles or meta descriptions across 789 cameras: 0.
- Repeated template sentence: one, an honest "position not confirmed" notice on 9 pages.
- Adult or unsuitable streams in the current listing: none found in titles or categories.
  - One stream (Los Angeles Skid Row) was removed earlier as invasive.
  - Image-level moderation of every stream was not performed.
- Soft 404s: unknown IDs return the real 404 page.
- Duplicate parameter URLs: none, since it is a static site with no query routes in the sitemap.

## 6. Could not be verified

- Whether Google treats an embedded YouTube livestream as "publisher-content" under 11169917.
- Whether the AdSense reviewer considers 55 reviewed camera pages enough "substantial added value". Google publishes no threshold.
- Per-channel licensing beyond YouTube's embed setting and the description text. No written permissions from operators are on file.

## 7. Status after Phases 2 and 3 (2026-12-29)

Details: `docs/seo/30-…` and `docs/seo/31-phase-3-readiness-2026-12-29.md`.

**Findings now fixed**
- Deleted stream: Revo Kitchen now 301s, one hop, to a verified same-intent camera.
- Offline streams: from 18 to 10. 7 were replaced after a manual check that the same channel shows the same place, and 1 (Revo Kitchen, deleted) was removed. Berneray went offline later and was also replaced from its own channel.
- Ad eligibility rests on evidence criteria in `src/lib/quality.ts`; only reviewed camera pages qualify (111).

**Still open**
- 546 camera pages carry only the owner's text.
- 4 cameras await human review.
- Lab CLS of 0.06–0.11 on offline camera pages; cause not found.
- The owner actions in doc 31 §8.

## 8. Phase 4 (2026-12-29)

Full report: `docs/seo/32-phase-4-original-value-recovery.md`.

- **Quality states are separate**, from `cameraStates` in `src/lib/quality.ts`: published, indexable, functional, facts sourced, AI-researched, human-reviewed, moderation cleared, usage terms clear, operator consent and ad-eligible.
- **Ad-eligible pages: 0**, down from 111. Ads now also need:
  - a person's recorded approval of the text;
  - moderation clearance of the stream;
  - owner terms scanned with no restriction found.
- **None of those reviews has happened yet.** The 111 content-ready pages are awaiting human review.
- **Advertising stays disabled.** No AdSense review has been requested.
- **Readiness: not ready.** Reasons: no human review; 504 pages not yet researched; no moderation; 22 owners state reuse restrictions; the CMP and privacy settings are not configured.