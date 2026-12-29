// Read-only check of URLs from a Search Console export against the live site.
//   node scripts/check-gsc-export.mjs <export.csv> [more.csv ...] [--out docs/seo/gsc-export-check.csv]
// Accepts the CSV from Indexing > Pages > (a reason) > Export, or Performance > Pages > Export: the URL column is found
// by its header ("URL", "Top pages", "Page" or the first column holding http links). For each URL it follows redirects
// one hop at a time (max 5) and records the status chain, the final page's robots directives (meta and X-Robots-Tag),
// canonical and sitemap presence, then classifies it:
//   indexable             200, no noindex, self-canonical, in the sitemap
//   indexable-not-in-map  200, indexable, but not in the sitemap (check whether it should be listed)
//   intentional-noindex   noindex on a page that is noindex by design (search, favourites, multi-cam, 404, held cameras)
//   accidental-noindex    noindex anywhere else: investigate
//   redirect-ok           one permanent redirect (301/308) to a self-canonical 200 page that is indexable, or
//                         noindex by design (e.g. www /search/ -> /search/)
//   redirect-chain        more than one hop, a temporary redirect, or a redirect to a non-indexable page
//   gone                  404/410 (check it is intended, e.g. a removed camera)
//   error                 5xx, timeout or network failure (re-run before acting)
// It sends one request at a time per worker (4 workers) with a short pause, and never changes anything.
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://globelivecams.com';
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const OUT = outIdx >= 0 ? args[outIdx + 1] : 'gsc-export-check.csv';
const files = args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1));
if (!files.length) { console.error('Usage: node scripts/check-gsc-export.mjs <export.csv> [...] [--out file.csv]'); process.exit(1); }

const INTENTIONAL_NOINDEX = [/^\/search\/$/, /^\/favorites\/$/, /^\/multi-cam\/$/, /^\/404(\.html)?$/];
const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8'));
// Cameras deliberately kept out of search (unreviewed or withdrawn) are intentional noindex too.
const { cameraSearchEligible } = await import('../src/lib/indexing.ts').catch(() => ({ cameraSearchEligible: null }));
const heldCameras = new Set(cams.filter((c) => c.listed && (cameraSearchEligible ? !cameraSearchEligible(c) : (c.verificationStatus !== 'verified' && !c.editorialReviewedAt))).map((c) => `/camera/${c.id}/`));

const parseCsv = (text) => {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
};
const urls = new Map();
for (const f of files) {
  const rows = parseCsv(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  const head = rows[0].map((h) => h.trim().toLowerCase());
  let col = head.findIndex((h) => ['url', 'top pages', 'page', 'pages'].includes(h));
  if (col < 0) col = rows[1]?.findIndex((c) => /^https?:\/\//.test(c)) ?? -1;
  if (col < 0) throw new Error(`${f}: no URL column found`);
  for (const r of rows.slice(1)) if (/^https?:\/\//.test(r[col] ?? '')) urls.set(r[col].trim(), f.replace(/\\/g, '/').split('/').pop());
}

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; site-owner-gsc-check/1.0)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => fetch(u, { redirect: 'manual', headers: UA, signal: AbortSignal.timeout(25000) });
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const sitemap = new Set();
for (const u of locs(await (await get(`${SITE}/sitemap.xml`)).text())) for (const x of locs(await (await get(u)).text())) sitemap.add(x);

const robotsOf = (html, header) => `${header ?? ''} ${(html.match(/<meta name="robots" content="([^"]+)"/i) ?? [])[1] ?? ''}`.toLowerCase();
const canonicalOf = (html) => (html.match(/<link rel="canonical" href="([^"]+)"/i) ?? [])[1] ?? '';

async function check(url) {
  const chain = []; let cur = url;
  try {
    for (let hop = 0; hop < 6; hop++) {
      const r = await get(cur);
      chain.push(r.status);
      if ([301, 302, 303, 307, 308].includes(r.status)) {
        const next = new URL(r.headers.get('location'), cur).href;
        await r.body?.cancel();
        cur = next; continue;
      }
      const html = r.status === 200 ? await r.text() : (await r.body?.cancel(), '');
      const robots = robotsOf(html, r.headers.get('x-robots-tag'));
      const noindex = /noindex/.test(robots);
      const canonical = canonicalOf(html);
      const path = new URL(cur).pathname;
      const selfCanonical = canonical === cur;
      const inMap = sitemap.has(cur);
      const redirects = chain.length - 1;
      let cls;
      if (r.status >= 500) cls = 'error';
      else if (r.status === 404 || r.status === 410) cls = 'gone';
      else if (r.status !== 200) cls = 'error';
      else if (redirects === 0) cls = noindex ? (INTENTIONAL_NOINDEX.some((re) => re.test(path)) || heldCameras.has(path) ? 'intentional-noindex' : 'accidental-noindex') : (selfCanonical && inMap ? 'indexable' : 'indexable-not-in-map');
      else {
        const intendedNoindex = noindex && (INTENTIONAL_NOINDEX.some((re) => re.test(path)) || heldCameras.has(path));
        cls = redirects === 1 && [301, 308].includes(chain[0]) && selfCanonical && (!noindex || intendedNoindex) ? 'redirect-ok' : 'redirect-chain';
      }
      return { url, cls, chain: chain.join('>'), final: cur, robots: robots.trim(), canonical, inSitemap: inMap };
    }
    return { url, cls: 'redirect-chain', chain: chain.join('>'), final: cur, robots: '', canonical: '', inSitemap: false };
  } catch (e) { return { url, cls: 'error', chain: chain.join('>'), final: cur, robots: String(e.message ?? e), canonical: '', inSitemap: false }; }
}

const queue = [...urls.keys()]; const results = [];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const u = queue.shift(); results.push({ ...(await check(u)), from: urls.get(u) }); await sleep(250); } }));
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const cols = ['url', 'from', 'cls', 'chain', 'final', 'robots', 'canonical', 'inSitemap'];
writeFileSync(OUT, [cols.join(','), ...results.sort((a, b) => a.cls.localeCompare(b.cls) || a.url.localeCompare(b.url)).map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n');
const counts = results.reduce((m, r) => ((m[r.cls] = (m[r.cls] ?? 0) + 1), m), {});
console.log(`Checked ${results.length} URLs from ${files.length} file(s) against ${SITE}:`, JSON.stringify(counts));
console.log(`Details: ${OUT}`);
if (counts['accidental-noindex'] || counts['redirect-chain'] || counts.error) process.exitCode = 2;
