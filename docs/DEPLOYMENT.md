# Deploying GlobeLiveCams to SmarterASP.NET

The site is 100% static. You upload the contents of `dist/` and IIS serves them. No Node.js runs on the server.

## 1. Build

```bash
npm ci               # or npm install
npm run build        # checks src/data/*.json, writes dist/, then checks every page; stops on errors
```

`dist/` contains `index.html` files in folders (`/about/index.html` and so on), `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt`, `search-index.json`, `_astro/` (hashed CSS/JS) and `web.config`.

## 2. Create the site in SmarterASP.NET

1. In the control panel, create (or open) the website for `globelivecams.com`.
2. Find your **FTP host, username and password** in the control panel's FTP settings (SmarterASP.NET's KB article "Where can I find my FTP login info" explains where).
3. Note the site's **root folder** on the FTP server. Files must go directly in it, so `index.html` and `web.config` sit at the top level.
4. Use the **temporary URL** listed under the site's domain settings to test before DNS is switched.

## 3. Upload with FTP (manual)

Use FileZilla, WinSCP or similar:

1. Connect with the FTP details, using **FTP over explicit TLS (FTPS)** if offered.
2. Open the site root folder on the server. Delete the host's default placeholder page (for example `default.aspx` or `index.htm`) if present.
3. Upload **the contents of** `dist/` (not the `dist` folder itself), including `web.config` and the `_astro` folder.
4. Open the temporary URL and check the homepage, a camera page, `/sitemap.xml` and a made-up URL (should show the custom 404).

On later deploys, upload the new `dist/` contents again. Old files in `_astro/` with different hashes can be deleted.

## 4. Deploy from GitHub (automatic)

`.github/workflows/deploy.yml` builds, tests and uploads on every push to `main`.

1. Create a **private** GitHub repository and push this project (`node_modules/` and `dist/` are git-ignored).
2. In the repository: Settings → Secrets and variables → Actions → New repository secret, add `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` and `FTP_DIR` (the site root folder path, ending in `/`).
3. Push to `main` or run the workflow manually from the Actions tab.

The workflow uses `SamKirkland/FTP-Deploy-Action`, which only uploads changed files and keeps a small state file on the server. If your plan does not support FTPS, change `protocol: ftps` to `protocol: ftp`.

## 5. Point the domain (DNS)

Either:

- **Use SmarterASP.NET's name servers**: at your domain registrar, replace the name servers with the ones shown in your SmarterASP.NET control panel. DNS is then managed in SmarterASP.NET; or
- **Keep your registrar's DNS** and add records pointing to the IP address of your SmarterASP.NET site (shown in the control panel):
  - `A` record for `@` (globelivecams.com) → site IP
  - `A` record (or `CNAME` to `globelivecams.com`) for `www`

Also add both `globelivecams.com` and `www.globelivecams.com` as domain bindings on the website in the control panel. DNS changes usually take minutes to a few hours, occasionally up to 48 hours.

## 6. HTTPS

1. After DNS points to SmarterASP.NET, install an SSL certificate for `globelivecams.com` **and** `www.globelivecams.com` from the control panel's SSL section (check your plan for a free or paid certificate option).
2. Visit `https://globelivecams.com` and confirm the padlock.
3. `web.config` already redirects `http://` and the www host to `https://globelivecams.com/` and sends an HSTS header on HTTPS. **Only upload `web.config` after the certificate works**, or visitors will be redirected to a site that fails. If you need to go live first, temporarily remove the "Force HTTPS" rule and the `outboundRules` block.
4. If the site shows HTTP Error 500.19, the URL Rewrite module is not available for your plan: remove the `<rewrite>` section from `web.config` and use the control panel's HTTPS redirect option instead.

## 7. After launch

- Create the `contact@globelivecams.com` mailbox (or change `SITE.contactEmail` in `src/config.ts`).
- Add the site to **Google Search Console** and **Bing Webmaster Tools** (domain property via DNS TXT record), then submit `https://globelivecams.com/sitemap.xml`.
- Test a few pages with Google's Rich Results Test and PageSpeed Insights.
- Run `npm run verify:youtube` regularly and keep `lastChecked` current.
- Before enabling AdSense: publish verified cameras with real content, add `ads.txt` to `public/` with the line Google gives you, and follow the Ads notes in README.md.

## Production host: Cloudflare

**Cloudflare is the production host.** Cloudflare Workers Builds builds every push to `main` (`npm run build`, then `npx wrangler deploy`) and serves `dist/` as static assets on the Free plan. Setup, settings and the Vercel backup are described in [hosting-cloudflare.md](hosting-cloudflare.md). To publish, merge into `main` and push; there is no other deploy step.

The canonical address is `https://globelivecams.com` (no www), set in `SITE.url` in `src/config.ts` and `site` in `astro.config.mjs`. On Cloudflare, a Redirect Rule sends `www.globelivecams.com` to it with a 301 and "Always Use HTTPS" upgrades `http://` with a 301.

## Vercel (emergency backup only)

Vercel's Git integration is **disconnected**: pushing to `main` does not create a Vercel deployment. The last Vercel deployment is kept as an emergency fallback and is updated only by hand. Its limitations are listed in [hosting-cloudflare.md](hosting-cloudflare.md#vercel-backup-limitations).

- `vercel.json` (project root) holds the build command, output folder, trailing-slash redirects, www redirect, security headers and caching for a Vercel deployment. A copy in `public/` ends up in `dist/` so a manual `npx vercel deploy dist --prod` uses the same rules. `npm run test:dist` checks that both copies and `public/_redirects` agree. Keep them in step.
- **Never set `globelivecams.com` to redirect to `www.globelivecams.com` in Vercel → Settings → Domains.** Together with the rule in `vercel.json` it would create an endless redirect loop.
- `web.config` is only for IIS hosting and is ignored by Cloudflare and Vercel.

## After each deploy: search engines

First run `npm run check:gsc` for the 21 December validation regression, then `npm run check:live`. It tests redirects, status codes, robots.txt, canonicals and every sitemap URL on the live site, and must end with "Live site OK."

1. **Google Search Console**: add a *Domain* property for `globelivecams.com` (DNS TXT record), or a URL-prefix property for `https://globelivecams.com/` with the HTML tag method: paste only the tag's `content` value into `SITE.verification.google`, rebuild and redeploy. Then submit `https://globelivecams.com/sitemap.xml` under *Sitemaps*, and use *URL Inspection* on the homepage, one country, one city, one category and one camera page.
2. **Bing Webmaster Tools**: import the site from Search Console, or verify with the meta tag (`SITE.verification.bing`). Submit the same sitemap.
3. **IndexNow** (Bing, Yandex and others): `npm run indexnow` reports every sitemap URL. Run it after a deploy that adds or changes pages. `npm run indexnow -- --dry-run` shows the list without sending. The key in `SITE.indexNowKey` must match `public/<key>.txt`.

None of these steps guarantees crawling, indexing or rankings; they only make the pages easy to discover.

## Indexing rules (what search engines see)

- Camera pages are eligible when verified or when their source-attributed listing passes editorial review; exact camera location verification stays independent.
- Country and city pages are eligible when they list at least one indexable camera.
- Category pages (`/live-cams/<type>/`) exist when at least one camera is listed, and are eligible once 3 or more of their cameras are indexable.
- Continent pages (`/countries/<continent>/`) exist only with 3 verified cameras in 2 countries.
- `sitemap.xml` is an index of `sitemap-pages.xml`, `sitemap-places.xml`, `sitemap-categories.xml` and `sitemap-cameras.xml`. Only index-eligible canonical pages appear in them. `npm run test:dist` fails if a noindex page is in the sitemap or an important page is noindex.
