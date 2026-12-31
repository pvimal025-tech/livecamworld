// Static checks on the production build (run after `npm run build`):
// internal links, metadata, canonicals, headings, image alts, JSON-LD and sitemap consistency.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cameraSearchEligible } from '../src/lib/indexing.ts';
import { contentIssues, repetitiveText, sourceEvidence, usageTerms, termsAllowEmbed } from '../src/lib/quality.ts';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = 'https://globelivecams.com';
// The AdSense settings, read from the source so the test follows the config (src/config.ts → ADS).
const ADS_SRC = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8').match(/export const ADS = \{[\s\S]*?\n\};/)?.[0] ?? '';
const ADS_CFG = {
  enabled: /\n\s*enabled:\s*true/.test(ADS_SRC),
  client: ADS_SRC.match(/client:\s*'(ca-pub-\d{10,20})'/)?.[1] ?? '',
  verification: ADS_SRC.match(/verification:\s*'(meta|script)'/)?.[1] ?? 'meta',
};
if (!ADS_SRC) throw new Error('test-dist: could not read ADS from src/config.ts');
const CAMS = new Map(JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8')).map((c) => [c.id, c]));
const HUMAN_REVIEW = new Set(Object.keys(JSON.parse(readFileSync(new URL('../docs/cameras/human-review.json', import.meta.url), 'utf8')).cameras ?? {}));
const QUALITY_CTX = { humanReview: HUMAN_REVIEW, repetitive: repetitiveText([...CAMS.values()]) };
const WRONG_HOST = /(?:https?:)?\/\/www\.globelivecams\.com/;
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(DIST);
const html = files.filter((f) => f.endsWith('.html'));
const problems = [];
// Rules for structured data that this site must never break.
const checkLd = (f, node, html) => {
  if (Array.isArray(node)) return node.forEach((n) => checkLd(f, n, html));
  if (!node || typeof node !== 'object') return;
  const t = node['@type'];
  for (const [k, v] of Object.entries(node)) if (v === null || v === '') p(f, `${t}.${k} is empty`);
  if (t === 'VideoObject') {
    for (const k of ['name', 'thumbnailUrl', 'uploadDate', 'embedUrl']) if (!node[k]) p(f, `VideoObject without ${k}`);
    if (/youtube\.com|youtu\.be/.test(node.contentUrl ?? '')) p(f, 'VideoObject.contentUrl must be a video file, not a YouTube page');
    if (/<meta name="robots" content="noindex/.test(html)) p(f, 'VideoObject on an unverified (noindex) page');
  }
  if (t === 'BroadcastEvent' && !node.startDate) p(f, 'BroadcastEvent without startDate');
  if (t === 'ItemList') {
    if (node.numberOfItems !== node.itemListElement.length) p(f, 'ItemList count is wrong');
    for (const x of node.itemListElement) if (!html.includes(`href="${x.url.replace(SITE, '')}"`)) p(f, `ItemList names a page it does not link to: ${x.url}`);
  }
  if (t === 'Question' && !node.acceptedAnswer?.text) p(f, 'FAQ question without an answer');
  Object.values(node).forEach((v) => checkLd(f, v, html));
};
const p = (f, m) => problems.push(`${relative(DIST, f)}: ${m}`);
const urlOf = (f) => '/' + relative(DIST, f).replace(/index\.html$/, '').replace(/\\/g, '/');
const resolve = (path) => {
  const clean = decodeURIComponent(path.split(/[?#]/)[0]);
  if (clean.endsWith('/')) return existsSync(join(DIST, clean, 'index.html'));
  return existsSync(join(DIST, clean));
};
const graph = new Map(); const words = new Map(); const types = new Map();
const MAX_KB = 330; // page weight budget for HTML, before compression
const titles = new Map(); const descs = new Map(); const noindex = new Set();
const langs = new Map(); const alts = new Map();
let links = 0;
let adEligibleCount = 0;
for (const f of html) {
  const s = readFileSync(f, 'utf8');
  const url = urlOf(f);
  const title = s.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = s.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const canon = s.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  if (!title) p(f, 'missing <title>'); else (titles.get(title) ?? titles.set(title, []).get(title)).push(url);
  if (!desc) p(f, 'missing meta description'); else (descs.get(desc) ?? descs.set(desc, []).get(desc)).push(url);
  if (desc && (desc.length < 50 || desc.length > 170)) p(f, `meta description length ${desc.length}`);
  if (!canon) p(f, 'missing canonical');
  else if (!url.startsWith('/404') && canon !== SITE + url) p(f, `canonical ${canon} != ${SITE + url}`);
  if (/<meta name="robots" content="noindex/.test(s)) noindex.add(url);
  if (/<meta\b[^>]*name=["'](?:googlebot|bingbot)["'][^>]*content=["'][^"']*(?:noindex|none)/i.test(s)) p(f, 'unexpected crawler-specific indexing block');
  if (/<meta name="keywords"/.test(s)) p(f, 'meta keywords tag (ignored by Google, a spam signal for Bing)');
  const canonCount = (s.match(/<link\b[^>]*rel="canonical"/g) ?? []).length;
  if (canonCount !== 1) p(f, `${canonCount} canonical tags`);
  const ogUrl = s.match(/<meta property="og:url" content="([^"]*)"/)?.[1];
  if (ogUrl !== canon) p(f, `og:url ${ogUrl} != canonical ${canon}`);
  if ((s.match(/<meta name="robots"/g) ?? []).length !== 1) p(f, 'needs exactly one robots meta tag');
  for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) if (!s.includes(`property="${k}"`)) p(f, `missing ${k}`);
  if (!s.includes('name="twitter:card"')) p(f, 'missing twitter:card');
  const kb = Math.round(Buffer.byteLength(s) / 1024);
  if (kb > MAX_KB) p(f, `HTML is ${kb} KB, over the ${MAX_KB} KB budget`);
  const main = s.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
  // Words: space-separated tokens, plus Japanese/Chinese characters counted two per word (no spaces in those scripts).
  const text = main.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  const cjk = (text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) ?? []).length;
  words.set(url, text.replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length + Math.round(cjk / 2));
  graph.set(url, new Set([...s.matchAll(/<a\b[^>]*\shref="(\/[^"#?]*)/g)].map((m) => m[1])));
  if ((s.match(/googletagmanager\.com\/gtm\.js/g) ?? []).length !== 1) p(f, 'needs exactly one Tag Manager script');
  // Advertising (src/lib/ads.ts): never preview boxes in production, the library at most once, nothing on noindex
  // pages, every unit with a real slot id, and on camera pages only after the camera information (not by the player).
  if (s.includes('data-ad-preview')) p(f, 'ad placement preview box in a production build (ADS_PREVIEW must be off)');
  const adLib = (s.match(/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/g) ?? []).length;
  const adUnits = [...s.matchAll(/<ins\b[^>]*class="adsbygoogle[^>]*>/g)].map((m) => m[0]);
  if (adLib > 1) p(f, `AdSense library loaded ${adLib} times`);
  if (adUnits.length && !adLib) p(f, 'ad unit without the AdSense library');
  if ((adLib || adUnits.length) && /<meta name="robots" content="noindex/.test(s)) p(f, 'advertising on a noindex page');
  for (const u of adUnits) if (!/data-ad-client="ca-pub-\d{10,20}"/.test(u) || !/data-ad-slot="\d+"/.test(u)) p(f, 'ad unit without a valid client or slot id');
  if (url.startsWith('/camera/') && adUnits.length && s.indexOf('class="adsbygoogle') < s.indexOf('About this camera')) p(f, 'ad unit before the camera information');
  // Ownership verification is separate from ads: while ads are off, no AdSense JavaScript at all with meta verification,
  // and only on the homepage with script verification. The meta tag stays on every page that carries one.
  // Ad eligibility (src/lib/ads.ts): only reviewed camera pages, never navigation, utility, error or noindex screens.
  const adEligible = /<body[^>]*data-ad-eligible="1"/.test(s);
  if (adEligible) {
    adEligibleCount++;
    if (!url.startsWith('/camera/')) p(f, 'ad-eligible page that is not a camera page');
    else if (!s.includes('data-camera-sources')) p(f, 'ad-eligible camera page without a Sources section');
    else {
      // Independent of src/lib/ads.ts: the data behind an ad-eligible page must meet the project standard.
      const cam = CAMS.get(url.split('/')[2]);
      if (!cam) p(f, 'ad-eligible camera page with no camera record');
      else {
        if (cam.availabilityStatus !== 'live' || cam.embeddingPermission !== 'allowed') p(f, 'ad-eligible camera page whose stream is not live and embeddable');
        if (!cam.locationVerified) p(f, 'ad-eligible camera page without a verified location');
        if (HUMAN_REVIEW.has(cam.id)) p(f, 'ad-eligible camera page with an open human-review blocker');
        if (!['independent', 'authoritative-primary'].includes(sourceEvidence(cam))) p(f, 'ad-eligible camera page sourced only by the stream owner or one non-authoritative site');
        if (cam.humanReview?.decision !== 'approved' || cam.humanReview?.moderation !== 'cleared') p(f, 'ad-eligible camera page without a human approval and moderation check');
        if (!termsAllowEmbed(usageTerms(cam)) || cam.embedHold) p(f, `ad-eligible camera page whose owner terms are ${usageTerms(cam)}`);
        const issues = contentIssues(cam, QUALITY_CTX);
        if (issues.length) p(f, `ad-eligible camera page with quality issues: ${issues.join('; ')}`);
      }
    }
    if (/<meta name="robots" content="noindex/.test(s)) p(f, 'ad-eligible noindex page');
  }
  if ((adLib || adUnits.length) && !adEligible && !(ADS_CFG.verification === 'script' && url === '/')) p(f, 'ad code on a page that is not ad-eligible');
  if (!ADS_CFG.enabled && adLib && !(ADS_CFG.verification === 'script' && url === '/')) p(f, `AdSense script loaded while ads are off (verification: ${ADS_CFG.verification})`);
  if (ADS_CFG.client && url === '/' && !s.includes(`<meta name="google-adsense-account" content="${ADS_CFG.client}"`)) p(f, 'homepage is missing the google-adsense-account verification meta tag');
  const h1 = (s.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) p(f, `${h1} <h1> elements`);
  const lang = s.match(/<html lang="([^"]+)"/)?.[1];
  if (!lang || !/^[a-z]{2}(-[A-Z]{2})?$/.test(lang)) p(f, 'missing or invalid lang'); else langs.set(url, lang);
  const hl = [...s.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2].replace(SITE, '')]);
  if (hl.length) alts.set(url, new Map(hl));
  const ogl = s.match(/<meta property="og:locale" content="([^"]+)"/)?.[1];
  if (lang && ogl && ogl.slice(0, 2) !== lang.slice(0, 2)) p(f, `og:locale ${ogl} does not match lang ${lang}`);
  for (const img of s.match(/<img\b[^>]*>/g) ?? []) if (!/\balt="/.test(img)) p(f, `img without alt: ${img.slice(0, 80)}`);
  for (const m of s.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let j;
    try { j = JSON.parse(m[1]); } catch { p(f, 'invalid JSON-LD'); continue; }
    if (!j['@context'] || !j['@type']) p(f, 'JSON-LD without @context/@type');
    types.set(url, [...(types.get(url) ?? []), j['@type']]);
    checkLd(f, j, s);
  }
  for (const m of s.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const h = m[1];
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/.test(h) || h.startsWith('//')) continue;
    links++;
    if (!h.startsWith('/')) { p(f, `relative link ${h}`); continue; }
    if (!resolve(h)) p(f, `broken link ${h}`);
  }
  if (/href="#"/.test(s)) p(f, 'empty href="#" link');
}
// hreflang: self-reference, x-default, existing indexable targets in the declared language, and reciprocal clusters.
for (const [u, m] of alts) {
  if (noindex.has(u)) problems.push(`hreflang on a noindex page: ${u}`);
  if (m.get(langs.get(u)) !== u) problems.push(`hreflang without a self-reference: ${u}`);
  if (!m.has('x-default')) problems.push(`hreflang without x-default: ${u}`);
  for (const [h, v] of m) {
    if (h === 'x-default') continue;
    if (!alts.has(v)) { problems.push(`hreflang ${h} on ${u} points to ${v}, which has no hreflang cluster or does not exist`); continue; }
    if (noindex.has(v)) problems.push(`hreflang ${h} on ${u} points to a noindex page ${v}`);
    if (langs.get(v) !== h) problems.push(`hreflang ${h} on ${u} points to ${v}, whose lang is ${langs.get(v)}`);
    const back = alts.get(v);
    if ([...m].some(([k, x]) => back.get(k) !== x) || back.size !== m.size) problems.push(`hreflang cluster of ${u} is not reciprocal on ${v}`);
  }
}
for (const [t, us] of titles) if (us.length > 1) problems.push(`duplicate title "${t}" on ${us.join(', ')}`);
for (const [d, us] of descs) if (us.length > 1) problems.push(`duplicate description on ${us.join(', ')}`);

const index = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
if (!index.includes('<sitemapindex')) problems.push('sitemap.xml is not an index');
const parts = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const u of parts) if (!u.startsWith(SITE + '/') || !existsSync(join(DIST, u.replace(SITE, '')))) problems.push(`sitemap index names a missing file: ${u}`);
const read = (u) => readFileSync(join(DIST, u.replace(SITE, '')), 'utf8');
// The video sitemap repeats camera pages on purpose, so it is checked apart.
const sm = parts.filter((u) => !u.includes('videos') && existsSync(join(DIST, u.replace(SITE, '')))).map(read).join('\n');
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''));
for (const u of smUrls) {
  if (!resolve(u)) problems.push(`sitemap URL has no page: ${u}`);
  if (noindex.has(u)) problems.push(`sitemap lists a noindex page: ${u}`);
}
if (new Set(smUrls).size !== smUrls.length) problems.push('sitemap has duplicate URLs');
for (const m of sm.matchAll(/<loc>([^<]+)<\/loc>/g)) if (!m[1].startsWith(SITE + '/')) problems.push(`sitemap URL on the wrong host: ${m[1]}`);
for (const f of html) { const u = urlOf(f); if (u !== '/404.html' && !noindex.has(u) && !smUrls.includes(u)) problems.push(`indexable page missing from the sitemap: ${u}`); }
// The prior GSC report is a permanent regression fixture, including both host variants.
// Search results are intentionally excluded; every public content URL in the report must be indexable.
const priorReport = JSON.parse(readFileSync(new URL('../docs/seo/gsc-noindex-2026-12-21.json', import.meta.url)));
const reportedPaths = [...new Set(priorReport.map((r) => new URL(r.url).pathname))];
for (const u of reportedPaths) {
  const expected = u !== '/search/';
  if (!resolve(u) || noindex.has(u) === expected || smUrls.includes(u) !== expected) problems.push(`GSC regression: ${u} (expected ${expected ? 'indexable' : 'intentional noindex'})`);
}
const camsData = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url)));
for (const c of camsData.filter(c => c.listed)) {
  const u = `/camera/${c.id}/`, expected = cameraSearchEligible(c);
  if (!resolve(u) || noindex.has(u) === expected || smUrls.includes(u) !== expected) problems.push(`camera indexing policy mismatch: ${u}`);
  if (c.verificationStatus !== 'verified' && resolve(u)) {
    const page = readFileSync(join(DIST, u, 'index.html'), 'utf8');
    if (/"@type":"VideoObject"|name="geo.position"|pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/.test(page)) problems.push(`unverified camera has video markup, precise geo or ads: ${u}`);
    if (!page.includes('Exact camera position not yet verified')) problems.push(`unverified camera lacks disclosure: ${u}`);
  }
}
for (const u of ['/search/', '/404.html']) if (!noindex.has(u) || smUrls.includes(u)) problems.push(`utility page must be noindex and out of sitemap: ${u}`);
const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
for (const m of llms.matchAll(/\]\(https:\/\/globelivecams\.com([^)]*)\)/g)) if (!smUrls.includes(m[1])) problems.push(`llms.txt links to nonsitemap page: ${m[1]}`);
console.log(`Checked ${priorReport.length} historical GSC rows (${reportedPaths.length} canonical paths) against build.`);
// Every published text file must use the canonical host. vercel.json names www only to redirect it away.
for (const f of files) {
  if (!/\.(html|xml|txt|json|js|css|svg|webmanifest|config)$/.test(f) || relative(DIST, f) === 'vercel.json') continue;
  if (WRONG_HOST.test(readFileSync(f, 'utf8'))) p(f, 'uses the www host instead of the canonical non-www host');
}
// Both Vercel configs must 301 www to the canonical host and must never redirect the canonical host itself (loop).
for (const name of ['../vercel.json', '../public/vercel.json']) {
  const rules = JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8')).redirects ?? [];
  const hostOf = (r) => r.has?.find((h) => h.type === 'host')?.value;
  const www = rules.find((r) => hostOf(r) === `www.${new URL(SITE).host}`);
  if (!www || www.statusCode !== 301 || www.source !== '/(.*)' || www.destination !== `${SITE}/$1`) problems.push(`${name}: missing the 301 from www to ${SITE}`);
  if (rules.some((r) => hostOf(r) === new URL(SITE).host)) problems.push(`${name}: redirects the canonical host, which can loop`);
}
// Removed cameras with a redirectTo: one 301 hop to a listed, live camera, the same on Cloudflare (_redirects) and on
// both Vercel configs; no chains (target is not itself redirected) and no page or sitemap entry left at the old URL.
{
  const moved = [...CAMS.values()].filter((c) => c.redirectTo);
  const cf = existsSync(join(DIST, '_redirects')) ? readFileSync(join(DIST, '_redirects'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)) : [];
  const sources = new Set(cf.map((r) => r[0]));
  for (const r of cf) {
    if (r[2] !== '301') problems.push(`_redirects: ${r[0]} is not a 301`);
    if (sources.has(r[1]) || sources.has(r[1].replace(/\/$/, ''))) problems.push(`_redirects: ${r[0]} points at another redirect (chain)`);
    if (!existsSync(join(DIST, r[1], 'index.html'))) problems.push(`_redirects: ${r[0]} points at ${r[1]}, which has no page`);
  }
  const vercels = ['../vercel.json', '../public/vercel.json'].map((n) => [n, JSON.parse(readFileSync(new URL(n, import.meta.url), 'utf8')).redirects ?? []]);
  for (const c of moved) {
    const from = `/camera/${c.id}/`, to = `/camera/${c.redirectTo}/`;
    const t = CAMS.get(c.redirectTo);
    if (c.listed) problems.push(`${c.id}: has redirectTo but is still listed`);
    if (!t?.listed || t.redirectTo) problems.push(`${c.id}: redirect target ${c.redirectTo} is not a listed camera`);
    for (const f of [from, from.slice(0, -1)]) if (!cf.some((r) => r[0] === f && r[1] === to && r[2] === '301')) problems.push(`_redirects: missing ${f} → ${to} 301`);
    for (const [n, rules] of vercels) for (const f of [from, from.slice(0, -1)]) if (!rules.some((r) => r.source === f && r.destination === to && r.statusCode === 301)) problems.push(`${n}: missing ${f} → ${to} 301`);
    if (existsSync(join(DIST, 'camera', c.id, 'index.html'))) problems.push(`${c.id}: removed camera still has a page`);
  }
  for (const r of cf) if (!moved.some((c) => r[0].startsWith(`/camera/${c.id}`))) problems.push(`_redirects: ${r[0]} has no matching redirectTo in cameras.json`);
}
const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) problems.push('robots.txt missing sitemap line');
for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']) if (new RegExp(`User-agent: ${bot}\\s`, 'i').test(robots)) problems.push(`robots.txt has a special rule for ${bot}; search bots should use the general rule`);
if (!/User-agent: \*\nAllow: \//.test(robots)) problems.push('robots.txt does not allow general crawling');
// Search, ads and AI-search crawlers must never be blocked (each falls under its own group, or under '*').
{
  const groups = []; let cur = null;
  for (const line of robots.split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean)) {
    const [k, ...v] = line.split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'user-agent') { if (!cur || cur.rules.length) groups.push(cur = { agents: [], rules: [] }); cur.agents.push(val.toLowerCase()); }
    else if (cur && (key === 'allow' || key === 'disallow')) cur.rules.push([key, val]);
  }
  for (const bot of ['Googlebot', 'Googlebot-Video', 'Googlebot-Image', 'Mediapartners-Google', 'Google-Display-Ads-Bot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']) {
    const g = groups.find((x) => x.agents.includes(bot.toLowerCase())) ?? groups.find((x) => x.agents.includes('*'));
    if (!g || g.rules.some(([k, v]) => k === 'disallow' && v)) problems.push(`robots.txt blocks or disallows paths for ${bot}`);
  }
  // Owner decision 2026-12-20: with allowAiTraining on, robots.txt is exactly the general rule plus the sitemap.
  if (/allowAiTraining:\s*true/.test(readFileSync(fileURLToPath(new URL('../src/config.ts', import.meta.url)), 'utf8'))
    && robots !== `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`) problems.push('robots.txt is not exactly "User-agent: * / Allow: / / Sitemap" although allowAiTraining is true');
}
// The only Google API key allowed in public files is the website-restricted browser key in SITE.youtubeBrowserKey.
{
  const allowed = readFileSync(fileURLToPath(new URL('../src/config.ts', import.meta.url)), 'utf8').match(/youtubeBrowserKey:\s*'([^']*)'/)?.[1] ?? '';
  for (const f of files.filter((x) => /\.(html|js|json|txt|xml|css)$/.test(x))) {
    for (const k of readFileSync(f, 'utf8').match(/AIza[0-9A-Za-z_-]{35}/g) ?? []) {
      if (k !== allowed) problems.push(`${relative(DIST, f)}: contains a Google API key that is not the approved browser key`);
    }
    // The local human-review tool must never be published.
    if (readFileSync(f, 'utf8').includes('glc-review-decisions')) problems.push(`${relative(DIST, f)}: contains the local review tool`);
    // Encoding: UTF-8 text read back as Windows-1252 and saved again ("Â·", "â€¦", "Ã©") or replacement characters.
    const enc = readFileSync(f, 'utf8');
    const bad = enc.match(/\uFFFD|\u00C2[\u0080-\u00BF]|\u00C3[\u0080-\u00BF]|\u00E2\u20AC|\uFEFF/);
    if (bad) problems.push(`${relative(DIST, f)}: mis-encoded text near "${enc.slice(Math.max(0, bad.index - 30), bad.index + 10).replace(/\s+/g, ' ')}"`);
    // Cloudflare serves HTML as "text/html" without a charset, so the meta tag must come within the first 1024 bytes.
    if (f.endsWith('.html') && !/<meta charset="utf-8"/i.test(enc.slice(0, 1024))) problems.push(`${relative(DIST, f)}: no <meta charset="utf-8"> in the first 1024 bytes`);
    // Other credentials that must never reach public files (GitHub, OpenAI/Anthropic-style keys, private keys, Cloudflare tokens).
    const text = readFileSync(f, 'utf8');
    for (const [name, re] of [['GitHub token', /\b(ghp|gho|ghs|ghu|github_pat)_[0-9A-Za-z_]{20,}/], ['secret key', /\bsk-(ant-|proj-)?[0-9A-Za-z_-]{24,}/],
      ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['YOUTUBE_API_KEY value', /YOUTUBE_API_KEY\s*[=:]\s*['"]?AIza/], ['Cloudflare API token', /CLOUDFLARE_API_TOKEN\s*[=:]\s*['"]?[0-9A-Za-z_-]{30,}/]])
      if (re.test(text)) problems.push(`${relative(DIST, f)}: contains what looks like a ${name}`);
  }
}
// Internal tools and records must never be published, whatever their file type (any file under dist/).
for (const f of files) {
  const rel = relative(DIST, f).replace(/\\/g, '/');
  if (/^(review|docs|scripts|src)\//.test(rel) || /\.md$|review-decisions|human-review-log|inventory-classification|permissions-audit|moderation-queue|gsc-priority-queue|\.env/.test(rel)) problems.push(`${rel}: internal file in the production output`);
}
// Every indexable page must be reachable from the homepage by ordinary links, and must have real content.
const depth = new Map([['/', 0]]);
for (const queue = ['/']; queue.length;) { const u = queue.shift(); for (const v of graph.get(u) ?? []) if (graph.has(v) && !depth.has(v)) { depth.set(v, depth.get(u) + 1); queue.push(v); } }
const indexable = [...graph.keys()].filter((u) => u !== '/404.html' && !noindex.has(u));
for (const u of indexable) {
  if (!depth.has(u)) problems.push(`orphan page, no link path from the homepage: ${u}`);
  if (words.get(u) < 120) problems.push(`thin indexable page (${words.get(u)} words): ${u}`);
}
JSON.parse(readFileSync(join(DIST, 'search-index.json'), 'utf8'));
// Pages that must always be indexable.
for (const u of ['/', '/cameras/', '/countries/', '/cities/', '/live-cams/', '/world-map/', '/about/', '/faq/']) if (noindex.has(u)) problems.push(`important page is noindex: ${u}`);
for (const m of (sm + index).matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) if (!/^\d{4}-\d{2}-\d{2}$/.test(m[1]) || m[1] > new Date().toISOString().slice(0, 10)) problems.push(`bad sitemap lastmod ${m[1]}`);
const cfg = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');
const ixKey = cfg.match(/indexNowKey: '([^']*)'/)?.[1];
if (ixKey && readFileSync(join(DIST, `${ixKey}.txt`), 'utf8').trim() !== ixKey) problems.push('IndexNow key file does not match the key');
for (const need of ['404.html', 'web.config', 'vercel.json', '_headers', 'favicon.svg', 'og-image.png', 'llms.txt']) if (!existsSync(join(DIST, need))) problems.push(`missing ${need}`);
// Cloudflare hosting (wrangler.jsonc): static assets from dist/, no adapter and no Worker script, a real 404 page.
// Cloudflare's automatic setup adds @astrojs/cloudflare only when no Wrangler config exists; it must never be needed.
{
  const w = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  if (w.assets?.directory !== './dist') problems.push('wrangler.jsonc: assets.directory must be ./dist');
  if (w.assets?.not_found_handling !== '404-page') problems.push('wrangler.jsonc: not_found_handling must be 404-page');
  if (w.main) problems.push('wrangler.jsonc: no Worker script expected for a static site (main is set)');
  if (/@astrojs\/cloudflare/.test(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))) problems.push('package.json: @astrojs/cloudflare is not needed for a static site');
  // Same security headers as vercel.json.
  const cf = readFileSync(join(DIST, '_headers'), 'utf8');
  const vercelHeaders = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.find((h) => h.source === '/(.*)').headers;
  for (const { key, value } of vercelHeaders) if (!cf.includes(`${key}: ${value}`)) problems.push(`_headers: missing ${key}: ${value} (set in vercel.json)`);
  // Trailing-slash URLs (/path/ served from /path/index.html) depend on this setting; canonicals and sitemaps use them.
  if (w.assets?.html_handling !== 'auto-trailing-slash') problems.push('wrangler.jsonc: html_handling must be auto-trailing-slash');
  if (!existsSync(new URL('../.node-version', import.meta.url))) problems.push('.node-version missing (Cloudflare build image needs Node 22.23.4+)');
  // A header-level noindex would silently de-index pages that look indexable in their HTML. The only allowed
  // X-Robots-Tag is under an absolute *.workers.dev pattern (previews and the workers.dev copy), never a path rule.
  {
    let pattern = '';
    for (const line of cf.split('\n')) {
      if (/^\S/.test(line) && !line.startsWith('#')) pattern = line.trim();
      else if (/^\s+x-robots-tag/i.test(line) && !/^https:\/\/[^/]*\.workers\.dev\//.test(pattern)) problems.push(`_headers: X-Robots-Tag under "${pattern}" would apply to the real domain`);
    }
    if (!/^https:\/\/:version\.:subdomain\.workers\.dev\/\*\s*\n\s+X-Robots-Tag: noindex/m.test(cf)) problems.push('_headers: workers.dev addresses must send X-Robots-Tag: noindex');
  }
  if (/x-robots-tag/i.test(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))) problems.push('vercel.json sets X-Robots-Tag; robots rules belong in the page <meta name="robots">');
}

console.log(`Checked ${html.length} pages, ${links} internal links, ${smUrls.length} sitemap URLs, ${noindex.size} noindex pages, ${adEligibleCount} ad-eligible pages (reviewed camera pages only).`);
if (process.argv.includes('--report')) {
  const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8')).filter((c) => c.listed);
  const count = (fn) => cams.filter(fn).length;
  const today = new Date().toISOString().slice(0, 10);
  const size = (f) => Math.round(statSync(f).size / 1024);
  const heavy = html.map((f) => [urlOf(f), size(f)]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const long = [...titles.keys()].filter((t) => t.replace(/&amp;/g, '&').replace(/&#39;/g, "'").length > 65);
  const thin = indexable.map((u) => [u, words.get(u)]).sort((a, b) => a[1] - b[1]).slice(0, 5);
  const row = (k, v) => `| ${k} | ${v} |`;
  const report = `# SEO health report, ${today}

Made by \`npm run seo:health\` from the local build. It does not measure rankings, traffic or Core Web Vitals.

| Check | Result |
|---|---|
${[
  row('Automatic checks', problems.length ? `**${problems.length} problems**` : 'All passed'),
  row('Pages built', html.length), row('Indexable pages', indexable.length), row('Noindex pages', noindex.size),
  row('URLs in sitemaps', smUrls.length), row('Sitemap files', parts.length), row('Internal links checked', links),
  row('Deepest indexable page', `${Math.max(...indexable.map((u) => depth.get(u) ?? 99))} clicks from the homepage`),
  row('Cameras listed', cams.length), row('Verified cameras', count((c) => c.verificationStatus === 'verified')),
  row('Live / offline / unknown at last check', ['live', 'offline', 'unknown'].map((s) => count((c) => c.availabilityStatus === s)).join(' / ')),
  row('Oldest stream check', cams.map((c) => c.lastChecked ?? 'never').sort()[0]),
  row('Titles over 65 characters', long.length),
].join('\n')}

## Problems

${problems.length ? problems.map((x) => `- ${x}`).join('\n') : 'None.'}

## Cameras to look at

${cams.filter((c) => c.availabilityStatus !== 'live' || c.verificationStatus !== 'verified').map((c) => `- ${c.id}: ${c.verificationStatus}, ${c.availabilityStatus}`).join('\n') || 'None.'}

## Heaviest pages (HTML, before compression)

${heavy.map(([u, k]) => `- ${u}: ${k} KB`).join('\n')}

## Shortest indexable pages

${thin.map(([u, n]) => `- ${u}: ${n} words`).join('\n')}
${long.length ? `\n## Long titles\n\n${long.map((t) => `- ${t}`).join('\n')}\n` : ''}`;
  const { writeFileSync } = await import('node:fs');
  writeFileSync(new URL('../docs/seo/health-report.md', import.meta.url), report);
  console.log('Wrote docs/seo/health-report.md');
}
// ads.txt: present, and either the "no partners" comment or well-formed Google seller lines only.
{
  const f = join(DIST, 'ads.txt');
  if (!existsSync(f)) p(f, 'missing');
  else for (const line of readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')))
    if (!/^google\.com, pub-\d{10,20}, DIRECT, f08c47fec0942fa0$/.test(line)) p(f, `unexpected line: ${line}`);
}
if (problems.length) { problems.forEach((x) => console.log('  ✗ ' + x)); process.exit(1); }
console.log('All checks passed.');
