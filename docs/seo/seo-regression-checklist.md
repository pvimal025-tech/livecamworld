# SEO regression checklist

Run before every deploy and after every deploy. Automated items fail the build on their own.

## Before deploy (local)

| Check | Command | Automated |
|---|---|---|
| Data rules (dates, embedding permission, verification, coordinates) | `npm run validate:data` | yes, in build |
| Indexing policy (editorial review vs location verification) | `npm run test:indexing` | yes, in build |
| Every page: titles, descriptions, canonicals, one GTM, hreflang, internal links, orphans, robots.txt, ads rules, API keys | `npm run test:dist` | yes, in build |
| Route types and languages: robots, canonical, sitemap, hreflang reciprocity, VideoObject truthfulness, offline/excluded/removed cases | `npm run test:routes` | yes, in build |
| Sitemaps: XML, host, duplicates, lastmod, status, noindex, canonical, video fields | `npm run check:sitemaps` | yes, in build |
| Unique camera titles and descriptions, editorial articles | `npm run test:seo-editorial` | yes, in build |
| Homepage title/H1/og:url/discovery links unchanged; no www or http host in any built file; og:url = canonical | `npm run test:routes` | yes, in build |
| VideoObject on a camera page exactly when it is in `sitemap-videos.xml`; never on offline or non-embeddable streams | `npm run test:routes` | yes, in build |
| Mount Fuji hub: indexable, self-canonical, in sitemap, 20+ unique cameras each linking back, linked from Japan page, a town page and the best-time guide | `npm run test:routes` | yes, in build |
| Non-embeddable cameras: "Viewing on YouTube required", Watch on YouTube link, embeddable alternatives, no iframe, no VideoObject/video sitemap entry | `npm run test:routes` | yes, in build |
| Checker and runner rules: private/deleted/rate-limited/temporary errors, replacement safety, freshness, mass-change and lock guards | `npm run test:maintenance` | yes, in build |
| Stream status fresh (pages show "Availability unknown" 7 days after the last check) | `npm run maintain`, then review `docs/cameras/review-queue.json` (see docs/cameras/MAINTENANCE.md) | manual or scheduled; before each deploy |
| Types | `npx tsc --noEmit -p .` | manual |
| Phone layout of a changed template (no horizontal overflow at 390 px) | look at the page in a phone-sized window | manual |

## After deploy (production)

| Check | Command |
|---|---|
| Redirects (www, http, trailing slash), 404s, every sitemap URL 200 + self-canonical + indexable; robots.txt 200, text/plain, no X-Robots-Tag, exact allow-all body, same for Googlebot/-Image/-Video; CSS/JS/font/thumbnail assets 200 | `npm run check:live` |
| Sitemaps on production, including content types and redirects | `npm run check:sitemaps:live` |
| Tell Bing/Yandex about changed URLs | `npm run indexnow` |
| Video markup on one camera page | Rich Results Test |

## Rules that must not regress

- Only `/search/` and the 404 page are noindex. Offline cameras stay indexable with a dated notice and live alternatives.
- Unlisted or removed cameras have no page (404) and are in no sitemap.
- Every canonical is `https://globelivecams.com/…/` with a trailing slash; translations are canonical to themselves.
- VideoObject values come from stored source data only: no invented upload date, duration, view count or broadcast time.
- No ratings, reviews or fake engagement. The "watching now" figure is YouTube's real count, browser-side only.
- No content served differently to Googlebot.
- The 74 www/http URLs in `docs/seo/gsc-page-with-redirect-2026-12-24.json` must keep redirecting permanently to the
  same https non-www path (`check:live`), and their destinations must stay indexable (`test:routes`). "Page with
  redirect" for them is expected (doc 23).
- The homepage owns the *livecams* family (position 7.3, doc 22). No competing `/livecams/` page; its title changes only
  as a documented decision (update `HOME_TITLE` in `scripts/test-routes.mjs`).
- One robots.txt source only: `src/pages/robots.txt.ts`. No `public/robots.txt`, no environment-dependent noindex.
- A replacement stream is accepted only from the same channel, live, embeddable, with no reuse ban and a title naming the
  same view; the checker's suggestions are never applied unreviewed.
- The 2026-12-21 GSC noindex export (`docs/seo/gsc-noindex-2026-12-21.json`) stays a fixture: only `/search/` noindex.
