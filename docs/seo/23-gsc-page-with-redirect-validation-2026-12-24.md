# Search Console "Page with redirect" validation — 2026-12-24

Source: `globelivecams.com-Coverage-Validation-2026-12-24.xlsx` (issue "Page with redirect", sitemap "All known pages";
74 URLs: 71 Pending, 3 Failed; 72 https://www, 1 http://www, 1 http://apex, 0 https apex). Saved as the fixture
`gsc-page-with-redirect-2026-12-24.json`. Every URL was fetched on production on 2026-12-24 with redirects followed by
hand; the per-URL record (initial status, chain, final URL and status, canonical, robots, X-Robots-Tag, sitemap,
classification) is in `gsc-page-with-redirect-verification-2026-12-24.csv`.

## Result: 74 of 74 are correct intentional redirects

| Classification | URLs |
|---|---:|
| Correct intentional redirect | 74 |
| Incorrect redirect target / unnecessary chain / loop / broken destination / wrong canonical / wrong noindex | 0 |

- 72 https://www URLs: one **301** to the same path on https://globelivecams.com/; destination 200, self-canonical,
  `index, follow`, no X-Robots-Tag, in the sitemap.
- `http://globelivecams.com/`: one 308 (Vercel's HTTPS upgrade) to `https://globelivecams.com/`.
- `http://www.globelivecams.com/`: 308 to https://www, then 301 to the apex. The first hop is Vercel's automatic HTTPS
  upgrade, which the project cannot change; both hops are permanent, so this is not treated as a defect.

The three "Failed" URLs:

| URL (last crawled) | Chain | Destination |
|---|---|---|
| https://www.globelivecams.com/usa-live-cams/fort-myers/ (2026-12-22) | 301 → https://globelivecams.com/usa-live-cams/fort-myers/ | 200, self-canonical, index, in sitemap |
| https://www.globelivecams.com/germany-live-cams/ (2026-12-21) | 301 → https://globelivecams.com/germany-live-cams/ | 200, self-canonical, index, in sitemap |
| https://www.globelivecams.com/poland-live-cams/warsaw/ (2026-12-21) | 301 → https://globelivecams.com/poland-live-cams/warsaw/ | 200, self-canonical, index, in sitemap |

## Why Search Console says "Failed"

Google's Page indexing report help (support.google.com/webmasters/answer/7440203) defines a failed instance as "Google
checked for the issue instance and it's still there". For these URLs the "issue" is that they redirect, which is
the intended state after the 2026-12-14 move to the non-www host. The same page says "Duplicate or alternate pages
shouldn't be indexed" and "You should not expect all URLs on your site to be indexed, only the canonical pages", and
"It might not always make sense to fix and validate a specific issue". So the exclusion is expected, and a "Failed" or
never-passing validation for this reason needs no fix. (The exact definition of "Page with redirect" in the reasons
table was not read verbatim; the reading is consistent with the quoted text.)

## Code changes

None to the site. Regression coverage only:

- `scripts/check-live.mjs`: all 74 fixture URLs must redirect permanently to the same https non-www path (1 hop; 2
  for http://www) and land on a sitemap URL.
- `scripts/test-routes.mjs` (runs in `npm run build`): each fixture destination must exist, be indexable,
  self-canonical and in the sitemap; no sitemap may list a www URL. Negative test: removing
  `/germany-live-cams/` made it fail; restored, the build passes.

## Search Console actions

- Do **not** click "Validate fix" again for "Page with redirect", and do not request indexing for any www or http URL.
- Do not remove the redirects or add www URLs to a sitemap.
- What matters is the destination: URL Inspection on https://globelivecams.com/germany-live-cams/ (and the other two)
  should show "URL is on Google" or "URL is available to Google". Request indexing there only if it is not indexed.
- Expect the 74 www/http URLs to stay under "Page with redirect" and drop out slowly as Google crawls them less.
