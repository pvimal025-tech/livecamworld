# 4. SEO implementation report

> **Superseded on 14 December 2026:** the main address is now `https://globelivecams.com` (no www). Ignore any advice below to redirect to www; it would cause a redirect loop. See [05-google-bing-setup.md](05-google-bing-setup.md).

Covers the two implementation rounds of 9 December 2026. Every change was built and checked with `npm run validate:data`, `npm run build` and `npm run test:dist`.

## Before and after

| Page | Element | Before | After |
|---|---|---|---|
| All pages | Canonical | `https://globelivecams.com/…` (redirects) | `https://www.globelivecams.com/…` |
| Homepage | Title | GlobeLiveCams: Watch Live Cameras Around the World | Live Cams Around the World: Watch Free Live Webcams \| GlobeLiveCams |
| Homepage | H1 | Watch Live Cameras Around the World | Watch Live Cams Around the World |
| Homepage | Intro | Hero line only | "What is GlobeLiveCams?" section with live counts and how it works |
| Homepage | Category chips | `/cameras/?category=beaches` | `/live-cams/beaches/` |
| Country | Title | Live Cam United States: United States Live Webcams & Cameras | United States Live Cams: Watch Free Live Webcams |
| City | Title | Live Cam New York: New York Live Webcams & Cameras | New York Live Cams: Free Live Webcams in the United States |
| City | Other cities | First 6 in the data file | 6 nearest by distance, with km |
| Camera | H1 | Herald Square | Herald Square Live Cam, New York |
| Camera | Description | "…24/7 live webcam stream by EarthCam…" | "…Public live webcam stream by EarthCam, with location and local time." ("live" only if live at last check) |
| Camera | Opening sentence | none | "The Herald Square Live Cam is a free public YouTube stream by EarthCam in New York, United States. It shows … It was live when we last checked on 7 December 2026." |
| Camera | Details card | Location, category, status, last checked | Location, coordinates (verified only), category, stream owner, status, links to city and category (last-checked and listed-since rows removed at owner request) |
| Category | Page | none | `/live-cams/` hub and 7 category pages with intro, answer, cameras, live-at-last-check FAQ, schema |
| About | Facts | prose only | "GlobeLiveCams at a glance" block generated from data |
| Sitemap | lastmod | build date on every URL | latest camera check per page |
| All pages | Meta keywords | long lists | removed |

## Files changed

New:
- `src/pages/live-cams/index.astro`, `src/pages/live-cams/[category].astro`: category hub and pages
- `src/pages/shapes/[iso].svg.ts`, `src/pages/shapes/dots/[iso].svg.ts`: cached country outlines
- `scripts/indexnow.mjs`, `public/<key>.txt`: IndexNow
- `docs/seo/*`: these reports and the keyword spreadsheet

Changed:
- `src/config.ts`: www URL, IndexNow key, optional GA4 id
- `astro.config.mjs`: www site URL
- `package.json`: `indexnow` script, description
- `vercel.json`, `public/vercel.json`: Vercel rules, outline caching
- `public/web.config`: IIS redirects to www (only for IIS hosting)
- `src/data/categories.json`: page titles and introductions
- `src/lib/data.ts`: category, date, heading and sentence helpers
- `src/lib/seo.ts`: keyword lists removed except short video keywords
- `src/layouts/BaseLayout.astro`: no meta keywords; richer Organization; optional GA4 with consent defaults
- `src/styles/global.css`: `cv-auto` utility
- `src/pages/index.astro`: title, H1, explainer, data-driven FAQ, category links, deferred sections
- `src/pages/camera/[id].astro`: H1, descriptions, answer sentence, details, links, video name
- `src/pages/[country]/index.astro`, `src/pages/[country]/[city].astro`: titles, answers, category links, nearest cities
- `src/pages/cameras/index.astro`: schema uses `SITE.url`
- `src/pages/about.astro`: facts block
- `src/pages/privacy-policy.astro`: Analytics section when GA4 is on
- `src/pages/faq.astro`: two new questions
- `src/pages/sitemap.xml.ts`, `src/pages/llms.txt.ts`: real dates, category pages
- `src/components/CameraCard.astro`, `CityCard.astro`, `CountryCard.astro`, `WorldMap.astro`, `YouTubePlayer.astro`, `Footer.astro`
- `scripts/test-dist.mjs`: new checks (meta keywords, bare-domain URLs, important pages noindex, lastmod format, IndexNow key)
- `README.md`, `docs/DEPLOYMENT.md`

No camera, country or city record was changed or deleted. No route was removed.

## What was deliberately not done

- **Translated pages**: see 06-international-and-content-roadmap.md.
- **Editorial articles**: the plan is in the roadmap; none were auto-generated.
- **Indexing the 11 unverified cameras**: they stay noindex until checked.
- **Weather widgets, view counts, ratings**: no reliable data, so none are shown.

## Test results (final run)

```
npm install           0 vulnerabilities
npm run validate:data Data OK: 38 cameras (27 verified), 26 countries, 31 cities.
npm run build         111 page(s) built
npm run test:dist     Checked 111 pages, 6,609 internal links, 81 sitemap URLs, 30 noindex pages. All checks passed.
```

The data validator prints a warning for each unverified camera whose status is "live": such cameras never show a live badge. This is expected.
