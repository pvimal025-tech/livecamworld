# Hosting on Cloudflare (Workers static assets)

The site is fully static (`output: 'static'`): Cloudflare serves the files in `dist/`. There is no adapter and no Worker
code. Do **not** add `@astrojs/cloudflare`; the build checks (`scripts/test-dist.mjs`) fail if it appears.

| File | What it does |
|---|---|
| `wrangler.jsonc` | Worker name, `dist/` as assets, real 404 page, `/path` → `/path/` |
| `public/_headers` | Security, cache and content-type headers (same as `vercel.json`) |
| `.node-version` | Node 24 for Cloudflare's build image (Astro 7 needs Node 22.23.4 or newer) |
| `vercel.json` | Kept until the switch is done, so Vercel can stay as a fallback |

## 1. Build settings (Cloudflare dashboard)

Workers & Pages → the Worker connected to `pvimal025-tech/livecamworld` → Settings → Build:

- Production branch: `main`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Root directory: empty (repository root)

The Worker's name must be `livecamworld`, as in `wrangler.jsonc`. If the dashboard shows another name, change `"name"`
in `wrangler.jsonc` to match it.

After the next build, the site answers at `https://livecamworld.<your-account>.workers.dev/`. Check it there first.
Its pages all carry `<link rel="canonical" href="https://globelivecams.com/...">`, so search engines treat the real
domain as the original.

## 2. Move the domain (the switch)

Do this in one sitting; the site is unreachable for a few minutes only if a step is skipped.

1. Add `globelivecams.com` to Cloudflare (Websites → Add a domain, Free plan) if it is not there yet. Cloudflare copies
   the current DNS records. At your registrar, replace the nameservers with the two Cloudflare gives you, and wait until
   Cloudflare says the domain is **Active**.
2. DNS: delete the records that point to Vercel (`A 76.76.21.21` on `@` and `CNAME cname.vercel-dns.com` on `www`, or
   similar). Keep every other record (mail MX, TXT for Google verification and email).
3. Worker → Settings → Domains & Routes → Add → Custom domain: `globelivecams.com`, then again for `www.globelivecams.com`.
   Cloudflare creates the DNS records and the HTTPS certificates.
4. Redirect www to the main domain: Rules → Redirect Rules → Create rule → template **"Redirect from WWW to root"**,
   status **301**, preserve query string. (Vercel did this in `vercel.json`; static assets cannot redirect by host.)
5. SSL/TLS → Edge Certificates: turn on **Always Use HTTPS**. Optionally turn on HSTS after a week without problems.
6. Check: `https://globelivecams.com/`, a camera page, `https://www.globelivecams.com/camera/...` (must 301 to the same
   path without www), `http://globelivecams.com/` (must go to https), `/ads.txt`, `/robots.txt`, `/sitemap.xml`, and an
   unknown URL (must show the 404 page).

## 3. After the switch

- In `wrangler.jsonc`, set `"workers_dev": false`, so the `workers.dev` copy stops answering.
- Vercel: remove `globelivecams.com` from the Vercel project (Settings → Domains), then disconnect or delete the project,
  so only one host builds from `main`.
- Google Search Console, AdSense, Analytics and GTM need no change: the domain and the files are the same.
  In Search Console, check Settings → Crawl stats for errors in the following days.

## Differences from Vercel

- A URL without the trailing slash (`/camera/x`) redirects with **307** on Cloudflare (308 on Vercel). Every link,
  canonical and sitemap entry already uses the trailing slash, so search engines rarely see it.
- HTML is served with `Cache-Control: public, max-age=0, must-revalidate`, so a new deploy shows at once.
