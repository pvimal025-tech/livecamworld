# Live production verification and robots.txt change — 2026-12-20

Checked against https://globelivecams.com/ after the owner deployed the 2026-12-20 release (Publisher ID release, [doc 18](18-adsense-publisher-id-release-2026-12-20.md)).
Ads remain switched off (`ADS.enabled: false`, all slot IDs empty).

## 1. Live checks

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| 1 | Homepage HTTP 200 | PASS | `/` 200 `text/html` |
| 2 | AdSense Publisher ID in meta tag | PASS | `<meta name="google-adsense-account" content="ca-pub-9313716944053216">` on every page (1,241 in build) |
| 3 | AdSense verification script | PASS | Exactly one `adsbygoogle.js?client=ca-pub-9313716944053216` tag on eligible indexable pages (895), none on noindex pages |
| 4 | ads.txt | PASS | 200 `text/plain`: `google.com, pub-9313716944053216, DIRECT, f08c47fec0942fa0` |
| 5 | robots.txt and XML sitemaps 200 | PASS | robots.txt 200 `text/plain`; sitemap.xml + 11 child sitemaps 200 `application/xml` |
| 6 | Canonicals and www redirect | PASS | `npm run check:live` exit 0: www→apex 301, http→https 308, trailing slash 308; 1,211/1,211 sitemap URLs 200 and self-canonical |
| 7 | Seven languages and reciprocal hreflang | PASS | /, /ja/, /es/, /it/, /fr/, /de/, /pt-br/ 200 with correct `lang`; 19 alternate sets (de, en, es, fr, it, ja, pt-BR, x-default), 0 reciprocity errors |
| 8 | Camera playback, desktop and mobile | PASS | Headless Chrome, desktop and 390 px touch: 4 camera pages auto-start muted, readyState 4, time advancing |
| 9 | Seven replacement streams | PASS | All 7 pages 200, indexable, use the new video IDs; YouTube recheck: live, embeddable, channel matches |
| 10 | No live ads or placeholders | PASS | 0 ad units and 0 preview boxes in live HTML. Google's script makes one probe request that returns an unfilled, hidden (0×0) element — no visible ad, anchor or vignette |
| 11 | Auto ads configuration | NOT VERIFIED | Only visible in the AdSense dashboard. No Auto ads were observed on the site. Owner: keep Auto ads OFF until slots are approved |
| 12 | Google CMP readiness | PARTIAL / owner action | Site side ready: Consent Mode defaults load first (ad storage denied everywhere, analytics denied in EEA/UK/CH). No Google Privacy & messaging request seen → the European regulations message is not published yet |
| 13 | Broken links / unexpected noindex | PASS | Build: 101,646 internal links, 0 broken. 30 noindex pages, all intended (404, search, 18 cameras and 9 cities without a working verified camera, Poland country page) and none in the sitemap |

Live HTML of all 1,211 sitemap pages is byte-identical to the tested local build.

## 2. robots.txt change (owner decision 2026-12-20)

- `src/config.ts`: `allowAiTraining: true`.
- `src/pages/robots.txt.ts`: the AI-training Disallow block is only written when `allowAiTraining` is false. Output now:

```
User-agent: *
Allow: /

Sitemap: https://globelivecams.com/sitemap.xml
```

- Page-level noindex tags are unchanged (30 pages).
- Not blocked: Googlebot, Googlebot-Video, Googlebot-Image, Mediapartners-Google, Google-Display-Ads-Bot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot.
- Hosting: `vercel.json` has no X-Robots-Tag and no user-agent rules; it only sets text/plain for robots.txt. `public/web.config` (old IIS file, served as a static file) and `public/vercel.json` contain no crawler rules.
- Regression test (`scripts/test-dist.mjs`): parses robots groups and fails if any of the nine bots above has a Disallow; with `allowAiTraining: true` it requires the exact file above. Negative test confirmed: adding a `Mediapartners-Google` Disallow fails the build.
- Results: `tsc` pass; `npm run build` "All checks passed" (1,241 pages, 1,211 sitemap URLs, 30 noindex).

Status: **built locally, not yet live.** The live robots.txt still has the training-bot block until the next deploy.

## 3. Owner steps

1. Deploy this build; then re-check https://globelivecams.com/robots.txt (200, text/plain, content above).
2. AdSense: Sites → Verify; publish the European regulations message (Privacy & messaging); request review.
3. Keep Auto ads OFF. After approval, send the ad unit slot IDs; ads are switched on only then.
