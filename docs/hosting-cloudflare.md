# Hosting: Cloudflare (production) and Vercel (emergency backup)

**Cloudflare is the production host** (Workers static assets, Free plan). Every push to `main` is built and deployed by
Cloudflare Workers Builds. **Vercel is an emergency backup only**: its Git integration is disconnected, so pushes do not
deploy there, and its last deployment is kept by hand.

The site is fully static (`output: 'static'`): Cloudflare serves the files in `dist/`. There is no adapter and no Worker
code, no backend and no database. Do **not** add `@astrojs/cloudflare`; the build checks (`scripts/test-dist.mjs`) fail
if it appears.

| File | What it does |
|---|---|
| `wrangler.jsonc` | Worker name `livecamworld`, `dist/` as assets, real 404 page, `/path` → `/path/`, branch previews |
| `public/_headers` | Security, cache and content-type headers (same rules as `vercel.json`) |
| `public/_redirects` | 301s for removed camera pages (same as the redirects in both `vercel.json` files) |
| `.node-version` | Node 24 for Cloudflare's build image (Astro 7 needs Node 22.23.4 or newer) |
| `vercel.json`, `public/vercel.json` | Rules for a manual Vercel backup deployment only; not used by Cloudflare |

## 1. Cloudflare settings

Workers & Pages → the Worker connected to `pvimal025-tech/livecamworld` → Settings → Build:

- Production branch: `main`
- Build command: `npm run build` (runs every data, indexing, route, sitemap and editorial test; a failure stops the deploy)
- Deploy command: `npx wrangler deploy`
- Root directory: empty (repository root)
- (Build and deploy commands as shown in the Cloudflare build log; confirm in the dashboard after any change.)
- Environment variables: **none needed**. The build reads only files in the repository. Never add `YOUTUBE_API_KEY`
  here; it belongs only in GitHub Actions secrets (daily camera check).

The Worker's name must be `livecamworld`, as in `wrangler.jsonc`.

Domains and rules (dashboard, not in the repository; do not change them without approval):

- Worker → Settings → Domains & Routes: custom domains `globelivecams.com` and `www.globelivecams.com`.
- Rules → Redirect Rules: `www` → `https://globelivecams.com` with **301**, path and query kept.
- SSL/TLS → Edge Certificates: **Always Use HTTPS** (http → https, 301).

Checked on the live site on 2026-12-30: `Server: cloudflare`; `https://www.globelivecams.com/camera/x/?a=1` → 301 to
`https://globelivecams.com/camera/x/?a=1`; `http://globelivecams.com/` → 301 to https; unknown URLs → 404 page;
`/sitemap.xml` `application/xml; charset=utf-8`; `/ads.txt` `text/plain; charset=utf-8`.

**Character encoding.** Cloudflare's static assets send HTML as `Content-Type: text/html` without a charset. Every page
starts with `<meta charset="utf-8">` within the first 1024 bytes, which browsers use instead, and `npm run test:dist`
fails if a page lacks it or contains mis-encoded text (such as `Â·` or `â€¦`). Text files (`robots.txt`, `ads.txt`,
`llms.txt`, sitemaps) get an explicit charset in `public/_headers`.

**Branch previews.** `"previews": {}` lets Cloudflare build a preview for a pushed branch other than `main`. Preview URLs
are unlisted, not private; protect them with Cloudflare Access (free for small teams) if needed.

**workers.dev.** `"workers_dev": true` still lets the site answer at `livecamworld.<account>.workers.dev`. All pages
carry a canonical tag for `https://globelivecams.com`. Setting it to `false` is optional and needs approval.

## 2. Publishing

1. Merge the change into `main` locally and push from GitHub Desktop.
2. Cloudflare → Workers & Pages → `livecamworld` → Deployments: the new build must end **Success** (a few minutes).
3. Run `npm run check:live` (must end with "Live site OK.").
4. Vercel → the project → Deployments: there must be **no new deployment** from that push.

## 3. Rollback

- **Cloudflare (preferred):** Workers & Pages → `livecamworld` → Deployments → choose the last good deployment →
  **Rollback**. Takes effect in seconds; no DNS change.
- **Code:** revert the merge commit on `main` (`git revert -m 1 <merge>`) and push; Cloudflare deploys the reverted code.
- **Vercel backup:** only if Cloudflare itself is unavailable for a long time. That needs the DNS for `globelivecams.com`
  to point to Vercel again, which is a DNS change and needs owner approval. Read the limitations below first.

## Vercel backup: limitations

- **No automatic updates.** Git deployments are disconnected. The backup shows the content of its last deployment
  (before the move to Cloudflare): no Phase 4/5 features, outdated camera checks and LIVE badges, and removed or
  redirected cameras may still have pages there. Update it only by hand (`npm run build`, then
  `npx vercel deploy dist --prod` with a logged-in Vercel CLI), and only with approval.
- **Certificates.** Vercel issues and renews certificates only for domains whose DNS points to Vercel. While the domain
  is on Cloudflare, Vercel cannot renew the certificate for `globelivecams.com`, so it will expire (Let's Encrypt
  certificates last 90 days). After switching DNS back, allow time for Vercel to issue a new certificate before
  visitors get HTTPS errors. The `*.vercel.app` address keeps a valid certificate.
- **Deployment retention.** Vercel's retention policy can delete old deployments after a period set by the plan
  (Settings → Security → Deployment Retention). Check that the production deployment is kept, or redeploy the backup
  from time to time. Do not delete it.
- **Duplicate content.** The `*.vercel.app` copy carries canonical tags for `globelivecams.com`, so search engines treat
  the real domain as the original.
- **Different redirects.** On Vercel, the www and http redirects come from `vercel.json` and Vercel itself (308 for
  http), not from Cloudflare rules.

## Differences from Vercel

- A URL without the trailing slash (`/camera/x`) redirects with **301** on Cloudflare (checked 2026-12-30; 308 on Vercel). Every link,
  canonical and sitemap entry already uses the trailing slash, so search engines rarely see it.
- HTML is served with `Cache-Control: public, max-age=0, must-revalidate`, so a new deploy shows at once.
