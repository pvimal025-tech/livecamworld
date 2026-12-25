# 5. Google, Bing, analytics and monitoring setup

Nothing here uses invented codes: each tool gives you its own value, which you paste into `src/config.ts`, then rebuild and redeploy.

## 1. Vercel domain (once)

The main address is `https://globelivecams.com` (no www). Keep both domains attached in Vercel → Project → Settings → Domains. `vercel.json` sends www to non-www with a 301. **Never set `globelivecams.com` to redirect to www**: it would create a redirect loop.

## 2. Google Search Console

1. Go to https://search.google.com/search-console and add a property.
   - **Domain property** (recommended): enter `globelivecams.com`, add the TXT record it shows at your DNS provider. Covers http, https, www and bare domain. No code change.
   - **URL-prefix property**: enter `https://globelivecams.com/`, choose *HTML tag*, copy only the `content="…"` value into `SITE.verification.google`, rebuild, redeploy, then press Verify.
2. **Sitemaps** → submit `https://globelivecams.com/sitemap.xml`. It is an index; Google finds the four files it names.
3. **URL Inspection** → test and request indexing for: `/`, `/live-cams/`, `/usa-live-cams/`, `/usa-live-cams/new-york/`, `/live-cams/wildlife/`, `/camera/new-york-herald-square-earthcam/`.
4. After 1 to 2 weeks: **Pages** report (indexed vs not indexed and why). "Excluded by noindex" is expected for unverified cameras.

## 3. Bing Webmaster Tools

1. https://www.bing.com/webmasters → **Import from Google Search Console** (fastest), or add the site and use the meta tag: paste the `content` value into `SITE.verification.bing`.
2. Submit the same sitemap.
3. Bing also feeds ChatGPT search and Copilot, so Bing indexing matters for AI visibility.

## 4. IndexNow (Bing, Yandex, Seznam, Naver)

After every deploy that adds or changes pages:

```
npm run build
(deploy)
npm run indexnow            # sends all sitemap URLs
npm run indexnow -- --dry-run   # shows the list only
```

The script checks that `https://globelivecams.com/<key>.txt` is live before sending. A 200 or 202 reply means received, not indexed.

## 5. Google Analytics 4

> GA4 already runs through Tag Manager (`G-W9DD0M5NQV` in `GTM-W839J4LP`). **Leave `SITE.analytics.ga4` empty**, or visits are counted twice. Steps 1 and 2 apply only if Tag Manager is ever removed. Events: [08-measurement.md](08-measurement.md).

1. https://analytics.google.com → Admin → Create property → Web data stream for `https://globelivecams.com`.
2. Copy the Measurement ID (`G-…`) into `SITE.analytics.ga4`, rebuild, redeploy.
3. What the code does: loads gtag only when the id is set; analytics cookies stay **denied** in the EEA, UK and Switzerland until consent and are granted elsewhere; the privacy policy adds an Analytics section automatically. Update the policy's "updated" date when you switch it on.
4. For consent in Europe, enable Google's consent message (AdSense or Funding Choices → Privacy & messaging → European regulations), which updates the consent state for these tags.

## 6. PageSpeed Insights and Core Web Vitals

- https://pagespeed.web.dev → test the homepage, a city page, a category page and a camera page on Mobile.
- The "Discover what your real users are experiencing" section needs traffic; until then use the lab scores.
- Search Console → Core Web Vitals shows field data once Chrome users have visited enough.

## 7. What to watch each month

| Question | Where |
|---|---|
| Which pages are indexed? | Search Console → Pages; Bing → Site Explorer |
| Impressions, clicks, CTR, average position | Search Console → Performance (filter by page, query, country, device) |
| Which countries send visitors? | Search Console → Performance → Countries; GA4 → Reports → User attributes |
| Most popular camera pages | Search Console → Performance → Pages, filter URLs containing `/camera/`; GA4 → Pages and screens |
| Organic landing pages | GA4 → Reports → Acquisition → Traffic acquisition (Organic Search) → Landing page |
| Queries where you are close to page 1 | Search Console → Performance → Queries, sort by position 8 to 20: improve those pages first |
| Dead streams | Run `npm run verify:youtube -- --write` every week, then rebuild and deploy |
