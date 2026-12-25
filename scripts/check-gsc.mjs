// After deployment: npm run check:gsc. Read-only checks of the original 34 Search Console rows.
import { readFileSync } from 'node:fs';
const report = JSON.parse(readFileSync(new URL('../docs/seo/gsc-noindex-2026-12-21.json', import.meta.url)));
const site = 'https://globelivecams.com';
const locs = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const get = url => fetch(url, { redirect: 'manual', headers: {'User-Agent':'Mozilla/5.0 (compatible; GlobeLiveCams-SEO-Audit/1.0)'}, signal: AbortSignal.timeout(25000) });
const idx = await get(site + '/sitemap.xml');
if (!idx.ok) throw new Error('Sitemap index unavailable');
const submitted = new Set();
for (const u of locs(await idx.text())) {
  if (new URL(u).origin !== site) throw new Error('Noncanonical sitemap: ' + u);
  const r = await get(u);
  if (!r.ok) throw new Error('Could not fetch sitemap: ' + u);
  locs(await r.text()).forEach(x => submitted.add(x));
}
const problems = [];
const queue = [...report];
await Promise.all(Array.from({length:4}, async () => {
  while (queue.length) {
    const row = queue.shift(), path = new URL(row.url).pathname, target = site + path, expectedIndex = path !== '/search/';
    try {
      let r = await get(row.url);
      if (row.url !== target) {
        const next = r.headers.get('location');
        if (![301, 308].includes(r.status) || !next || new URL(next, row.url).href !== target) throw Error('www must permanently redirect directly to the matching canonical URL');
        r = await get(target);
      }
      if (r.status !== 200) throw Error('expected HTTP 200, got ' + r.status);
      const html = await r.text();
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      if (canonical !== target) throw Error('wrong canonical: ' + canonical);
      const tag = html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? '';
      const blocked = /\b(?:noindex|none)\b/i.test(tag + ' ' + (r.headers.get('x-robots-tag') ?? '') +
        [...html.matchAll(/<meta\b[^>]*name=["']googlebot["'][^>]*>/gi)].map(m=>m[0]).join(' '));
      if (!tag || blocked === expectedIndex || submitted.has(target) !== expectedIndex) throw Error('robots/sitemap mismatch: ' + tag);
      console.log('PASS', row.url, expectedIndex ? 'indexable' : 'intentional exclusion');
    } catch (e) { problems.push(row.url + ': ' + e.message); }
  }
}));
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
else console.log('All Search Console report URLs match the expected policy.');
