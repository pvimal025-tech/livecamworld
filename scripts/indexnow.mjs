// Reports the site's URLs to IndexNow (Bing and other participating engines) after a deploy.
// Usage: npm run build, deploy, then: npm run indexnow            (all sitemap URLs)
//                                      npm run indexnow -- --dry-run  (print, send nothing)
// The key file must already be live at https://<host>/<key>.txt, or the engines reject the request.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const config = readFileSync(fileURLToPath(new URL('../src/config.ts', import.meta.url)), 'utf8');
const site = config.match(/url: '([^']+)'/)?.[1];
const key = config.match(/indexNowKey: '([^']*)'/)?.[1];
if (!site || !key) { console.error('Set SITE.url and SITE.indexNowKey in src/config.ts first.'); process.exit(1); }

// /sitemap.xml is an index: read every file it names.
const locs = (path) => [...readFileSync(fileURLToPath(new URL(`../dist${path}`, import.meta.url)), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const urlList = [...new Set(locs('/sitemap.xml').flatMap((u) => locs(new URL(u).pathname)))];
const host = new URL(site).host;
const body = { host, key, keyLocation: `${site}/${key}.txt`, urlList };

if (process.argv.includes('--dry-run')) {
  console.log(`Would submit ${urlList.length} URLs for ${host}:`);
  urlList.forEach((u) => console.log('  ' + u));
  process.exit(0);
}
const keyCheck = await fetch(body.keyLocation).catch(() => null);
if (!keyCheck?.ok || (await keyCheck.text()).trim() !== key) {
  console.error(`Key file ${body.keyLocation} is not live yet. Deploy first, then run this again.`);
  process.exit(1);
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body),
});
// 200 = received, 202 = received and key validation pending. Neither means the URLs will be crawled or indexed.
console.log(`IndexNow answered ${res.status} ${res.statusText} for ${urlList.length} URLs.`);
if (res.status >= 400) process.exit(1);
