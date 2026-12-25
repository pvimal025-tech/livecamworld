// Checks the LIVE site after a deploy: npm run check:live
// Status codes, redirects and loops, robots.txt, every sitemap URL, canonicals, accidental noindex and the 404 page.
import { readFileSync } from 'node:fs';
const site = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8').match(/url: '([^']+)'/)[1];
const host = new URL(site).host;
const headers = { 'User-Agent': 'Mozilla/5.0 (compatible; site-checker/1.0)' };
const problems = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(url, { redirect: 'manual', headers, signal: AbortSignal.timeout(20000) }); return { status: r.status, to: r.headers.get('location'), xrobots: r.headers.get('x-robots-tag') ?? '', type: r.headers.get('content-type') ?? '', body: await r.text() }; }
    catch (e) { if (i === 2) return { status: 0, to: null, xrobots: '', type: '', body: '', error: String(e.cause?.code ?? e.message) }; await sleep(1000 * (i + 1)); }
  }
}
// Follows redirects by hand so that loops, temporary redirects and long chains are visible.
async function follow(url) {
  const hops = [];
  for (let u = url; ;) {
    const r = await get(u);
    if (r.status < 300 || r.status >= 400 || !r.to) return { hops, end: u, r };
    const next = new URL(r.to, u).href;
    hops.push({ status: r.status, to: next });
    if (hops.length > 5 || hops.slice(0, -1).some((h) => h.to === next)) return { hops, end: next, loop: true, r };
    u = next;
  }
}
const expectRedirect = async (from, to, maxHops) => {
  const { hops, end, loop, r } = await follow(from);
  const trail = `${from} ${hops.map((h) => `-[${h.status}]-> ${h.to}`).join(' ')}`;
  if (loop) problems.push(`redirect loop: ${trail}`);
  else if (end !== to || r.status !== 200) problems.push(`expected ${from} to end at ${to}, got ${r.status} at ${end}`);
  else if (hops.some((h) => ![301, 308].includes(h.status))) problems.push(`temporary redirect: ${trail}`);
  else if (hops.length > maxHops) problems.push(`redirect chain of ${hops.length}: ${trail}`);
  else console.log(`ok   ${trail}`);
};
await expectRedirect(`https://www.${host}/`, `${site}/`, 1);
await expectRedirect(`https://www.${host}/countries/?x=1`, `${site}/countries/?x=1`, 1);
await expectRedirect(`http://${host}/faq/`, `${site}/faq/`, 1);
await expectRedirect(`http://www.${host}/faq/`, `${site}/faq/`, 2);
await expectRedirect(`${site}/faq`, `${site}/faq/`, 1);
// www URLs that earned impressions before the 2026-12-14 host migration (Search Console, "livecams" query family).
for (const p of ['/usa-live-cams/', '/united-kingdom-live-cams/london/', '/live-cams/nature/', '/canada-live-cams/toronto/', '/usa-live-cams/?utm_source=test&q=1'])
  await expectRedirect(`https://www.${host}${p}`, `${site}${p}`, 1);

for (const bad of ['/no-such-page/', '/camera/no-such-camera/', '/no-such-country-live-cams/']) {
  const r = await get(site + bad);
  if (![404, 410].includes(r.status)) problems.push(`${bad} answers ${r.status}, expected 404`); else console.log(`ok   ${bad} answers ${r.status}`);
}
// robots.txt: 200, text/plain, no X-Robots-Tag, the same file for Google's crawlers, and (owner decision 2026-12-20,
// allowAiTraining true) exactly the allow-all baseline. www/http versions must redirect to it.
const allowAll = /allowAiTraining:\s*true/.test(readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8'));
const baseline = `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`;
const robots = await get(`${site}/robots.txt`);
if (robots.status !== 200 || !robots.body.includes(`Sitemap: ${site}/sitemap.xml`)) problems.push(`robots.txt: status ${robots.status}, or it does not name ${site}/sitemap.xml`);
if (!/^text\/plain/.test(robots.type)) problems.push(`robots.txt: content type ${robots.type}, expected text/plain`);
if (robots.xrobots) problems.push(`robots.txt sends X-Robots-Tag: ${robots.xrobots}`);
if (allowAll && robots.body !== baseline) problems.push(`robots.txt differs from the allow-all baseline: ${JSON.stringify(robots.body)}`);
const star = robots.body.split(/^(?=User-agent:)/im).find((g) => /^User-agent:\s*\*\s*$/im.test(g.split('\n')[0])) ?? '';
if (!star || /^Disallow:\s*\S/im.test(star)) problems.push('robots.txt: the "User-agent: *" group is missing or disallows paths');
for (const ua of ['Googlebot/2.1 (+http://www.google.com/bot.html)', 'Googlebot-Image/1.0', 'Googlebot-Video/1.0']) {
  const r = await (async () => { for (let i = 0; i < 3; i++) { try { const x = await fetch(`${site}/robots.txt`, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(20000) }); return { status: x.status, body: await x.text() }; } catch { await sleep(1000); } } return { status: 0, body: '' }; })();
  if (r.status !== 200 || r.body !== robots.body) problems.push(`robots.txt answers differently for ${ua} (status ${r.status})`);
}
await expectRedirect(`https://www.${host}/robots.txt`, `${site}/robots.txt`, 1);
await expectRedirect(`http://${host}/robots.txt`, `${site}/robots.txt`, 1);
// Rendering assets referenced by the homepage (CSS, JS, fonts, thumbnails) must load and must not be noindexed.
const homeHtml = (await get(`${site}/`)).body;
const assets = [...new Set([...homeHtml.matchAll(/(?:href|src)="((?:\/_astro\/|\/fonts\/|https:\/\/i\.ytimg\.com\/)[^"]+)"/g)].map((m) => new URL(m[1], site).href))].slice(0, 12);
if (!assets.some((a) => a.endsWith('.css'))) problems.push('homepage references no stylesheet');
for (const a of assets) { const r = await get(a); if (r.status !== 200) problems.push(`asset ${a} answers ${r.status}`); else if (r.xrobots) problems.push(`asset ${a} sends X-Robots-Tag ${r.xrobots}`); }
console.log(`ok   robots.txt (${robots.type}) and ${assets.length} rendering assets`);
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const index = await get(`${site}/sitemap.xml`);
if (index.status !== 200 || !/xml/.test(index.type)) problems.push(`sitemap.xml: status ${index.status}, type ${index.type}`);
let urls = locs(index.body);
if (index.body.includes('<sitemapindex')) {
  const parts = urls; urls = [];
  for (const u of parts) { const r = await get(u); if (r.status !== 200) problems.push(`${u} answers ${r.status}`); urls.push(...locs(r.body)); }
}
urls = [...new Set(urls)];
// Search Console "Page with redirect" validation export (2026-12-24, 74 www/http URLs): each must still redirect
// permanently to the same https non-www path (http://www may take Vercel's HTTPS hop first), and that destination must
// be a sitemap URL (indexable, self-canonical: checked below with every sitemap URL).
const redirected = JSON.parse(readFileSync(new URL('../docs/seo/gsc-page-with-redirect-2026-12-24.json', import.meta.url), 'utf8'));
for (const { url } of redirected) {
  const u = new URL(url), dest = `${site}${u.pathname}${u.search}`;
  await expectRedirect(url, dest, u.protocol === 'http:' && u.host.startsWith('www.') ? 2 : 1);
  if (!urls.includes(`${site}${u.pathname}`)) problems.push(`redirect destination ${site}${u.pathname} is not in the sitemap`);
}
console.log(`ok   ${redirected.length} Search Console "Page with redirect" URLs checked`);
let done = 0;
const queue = [...urls];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let u; (u = queue.shift());) {
    const r = await get(u);
    const canon = r.body.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    if (r.status !== 200) problems.push(`${u} answers ${r.status}${r.error ? ` (${r.error})` : ''}`);
    else if (canon !== u) problems.push(`${u} has canonical ${canon}`);
    if (/noindex/i.test(r.xrobots) || /<meta name="robots" content="noindex/.test(r.body)) problems.push(`${u} is noindex`);
    if (new URL(u).host !== host) problems.push(`${u} is on the wrong host`);
    done++;
  }
}));
console.log(`Checked ${done} sitemap URLs on ${host}.`);
if (problems.length) { console.log(`${problems.length} problems:`); problems.slice(0, 40).forEach((x) => console.log('  ✗ ' + x)); process.exitCode = 1; }
else console.log('Live site OK.');
