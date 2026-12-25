// Sitemap validator. Default: the local build in dist/. With --live: the production site.
//   node scripts/check-sitemaps.mjs          (after npm run build)
//   node scripts/check-sitemaps.mjs --live   (after a deploy)
// Reports malformed XML, wrong host/protocol/trailing slash, duplicates, bad or future lastmod, missing pages,
// redirects, non-200 status, noindex (meta or X-Robots-Tag), canonical mismatches and incomplete video entries.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const SITE = 'https://globelivecams.com';
const LIVE = process.argv.includes('--live');
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const UA = 'livecam-directory-data-check/1.0';
const problems = [];
const add = (msg) => problems.push(msg);

async function get(url) {
  if (!LIVE) {
    const path = new URL(url).pathname;
    const f = DIST + (path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1));
    return existsSync(f) ? { status: 200, body: readFileSync(f, 'utf8'), xRobots: null } : { status: 404, body: '' };
  }
  const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA } });
  return { status: r.status, location: r.headers.get('location'), xRobots: r.headers.get('x-robots-tag'), type: r.headers.get('content-type'), body: r.status === 200 ? await r.text() : '' };
}

/** Light well-formedness check: XML declaration, one root element, balanced tags (no external parser needed). */
function wellFormed(xml, name) {
  if (!xml.startsWith('<?xml')) add(`${name}: no XML declaration`);
  const stack = [];
  for (const m of xml.replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '').matchAll(/<(\/?)([A-Za-z][\w:.-]*)[^>]*?(\/?)>/g)) {
    if (m[3]) continue;
    if (!m[1]) stack.push(m[2]);
    else if (stack.pop() !== m[2]) { add(`${name}: unbalanced </${m[2]}>`); return false; }
  }
  if (stack.length) add(`${name}: unclosed <${stack.at(-1)}>`);
  if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(xml)) add(`${name}: unescaped &`);
  return !stack.length;
}

const today = new Date().toISOString().slice(0, 10);
const index = await get(`${SITE}/sitemap.xml`);
if (index.status !== 200) { console.error(`sitemap.xml: status ${index.status}`); process.exit(1); }
if (LIVE && !/xml/.test(index.type ?? '')) add(`sitemap.xml: content type ${index.type}`);
wellFormed(index.body, 'sitemap.xml');
const children = [...index.body.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!children.length) add('sitemap.xml: no child sitemaps');

const seen = new Map();
const urls = [];
for (const child of children) {
  const name = child.replace(SITE + '/', '');
  if (!child.startsWith(SITE + '/')) add(`sitemap.xml: child ${child} is not on ${SITE}`);
  const r = await get(child);
  if (r.status !== 200) { add(`${name}: status ${r.status}`); continue; }
  if (LIVE && !/xml/.test(r.type ?? '')) add(`${name}: content type ${r.type}`);
  if (!wellFormed(r.body, name)) continue;
  for (const m of r.body.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (m[1].match(/<loc>([^<]+)<\/loc>/) ?? [])[1];
    if (!loc) { add(`${name}: <url> without <loc>`); continue; }
    const lastmod = (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) ?? [])[1];
    if (!loc.startsWith(SITE + '/')) add(`${name}: ${loc} is not https://globelivecams.com`);
    if (!new URL(loc).pathname.endsWith('/')) add(`${name}: ${loc} has no trailing slash`);
    if (/[A-Z]/.test(new URL(loc).pathname) || new URL(loc).search) add(`${name}: ${loc} has capitals or a query string`);
    if (lastmod && (!/^\d{4}-\d{2}-\d{2}(T[\d:.+-]+Z?)?$/.test(lastmod) || lastmod.slice(0, 10) > today)) add(`${name}: ${loc} lastmod ${lastmod} is invalid or in the future`);
    for (const v of m[1].matchAll(/<video:video>([\s\S]*?)<\/video:video>/g)) {
      for (const tag of ['thumbnail_loc', 'title', 'description']) if (!new RegExp(`<video:${tag}>[^<]+</video:${tag}>`).test(v[1])) add(`${name}: ${loc} video entry without ${tag}`);
      if (!/<video:(player_loc|content_loc)>/.test(v[1])) add(`${name}: ${loc} video entry without player_loc`);
    }
    // The same page may appear in the pages sitemap and in the video sitemap; only duplicates within one kind count.
    const kind = /video/.test(name) ? 'video' : 'page';
    const key = `${kind}|${loc}`;
    if (seen.has(key)) add(`${name}: duplicate ${loc} (also in ${seen.get(key)})`); else seen.set(key, name);
    if (kind === 'page' || !urls.includes(loc)) urls.push(loc);
  }
}

// Every listed page must answer 200 directly, be indexable and canonical to itself.
const unique = [...new Set(urls)];
let i = 0;
async function worker() {
  while (i < unique.length) {
    const loc = unique[i++];
    try {
      const r = await get(loc);
      if (r.status !== 200) { add(`${loc}: status ${r.status}${r.location ? ` -> ${r.location}` : ''}`); continue; }
      if (r.xRobots && /noindex|none/i.test(r.xRobots)) add(`${loc}: X-Robots-Tag ${r.xRobots}`);
      const robots = [...r.body.matchAll(/<meta\s+name="(?:robots|googlebot)"\s+content="([^"]*)"/gi)].map((x) => x[1]);
      if (robots.some((x) => /noindex|none/i.test(x))) add(`${loc}: noindex meta tag but listed in a sitemap`);
      const canonical = (r.body.match(/<link rel="canonical" href="([^"]*)"/) ?? [])[1];
      if (canonical !== loc) add(`${loc}: canonical is ${canonical}`);
    } catch (e) { add(`${loc}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: LIVE ? 8 : 1 }, worker));

if (problems.length) {
  console.error(problems.slice(0, 200).map((p) => `  ✗ ${p}`).join('\n'));
  console.error(`\nSitemap check failed: ${problems.length} problem(s) across ${children.length} sitemaps and ${unique.length} URLs (${LIVE ? 'live' : 'dist'}).`);
  process.exit(1);
}
console.log(`Sitemaps OK (${LIVE ? 'live' : 'dist'}): ${children.length} sitemaps, ${unique.length} unique URLs, all 200, indexable, self-canonical, no duplicates.`);
