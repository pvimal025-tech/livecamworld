// Content-quality audit of the built site (run after `npm run build`). Read-only; no network.
//   node scripts/audit-content.mjs [--out docs/seo/content-audit.csv]
// For every URL in the sitemaps (the indexable pages) it measures the main content: total words, words in sentences
// that no other page of the same type repeats ("own words"), sentences shared with 5+ pages, headings, breadcrumbs,
// structured data and, for camera pages, where the video sits in the page and the editorial state of the listing.
// The figures describe text, not usefulness: a page with few own words can still be useful (a live view with facts).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const DIST = resolve(ROOT, 'dist');
const args = process.argv.slice(2);
const OUT = resolve(ROOT, args.includes('--out') ? args[args.indexOf('--out') + 1] : 'docs/seo/content-audit.csv');
const SITE = 'https://globelivecams.com';

const sitemaps = ['pages', 'places', 'categories', 'cameras', 'ja', 'es', 'it', 'fr', 'de', 'pt-br'];
const urls = [...new Set(sitemaps.flatMap((s) => {
  const f = resolve(DIST, `sitemap-${s}.xml`);
  return existsSync(f) ? [...readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]) : [];
}))];
const videoUrls = new Set([...readFileSync(resolve(DIST, 'sitemap-videos.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const data = JSON.parse(readFileSync(resolve(ROOT, 'src/data/cameras.json'), 'utf8'));
const cams = new Map((Array.isArray(data) ? data : data.cameras).map((c) => [c.id, c]));

const kind = (path) => {
  if (/^\/(ja|es|it|fr|de|pt-br)\//.test(path)) return 'translated';
  if (path.startsWith('/camera/')) return 'camera';
  if (path.startsWith('/live-cams/')) return 'category';
  if (path.startsWith('/guides/')) return 'guide';
  if (path.startsWith('/countries/')) return 'continent';
  const m = path.match(/^\/[a-z-]+-live-cams\/(.*)$/);
  if (m) return m[1] === '' ? 'country' : m[1].startsWith('prefecture/') ? 'region' : 'city';
  return 'site';
};
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;|&#160;/g, ' ');
const text = (h) => decode(h.replace(/<(script|style|noscript|svg|nav|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const sentences = (t) => t.split(/(?<=[.!?。])\s+/).map((s) => s.trim()).filter((s) => s.split(' ').length >= 6);
const norm = (s) => s.toLowerCase().replace(/\d+([.,:]\d+)*/g, '#').replace(/[^\p{L}# ]/gu, '').replace(/\s+/g, ' ');

const pages = [];
for (const url of urls) {
  const path = url.slice(SITE.length) || '/';
  const file = resolve(DIST, `.${path}`, 'index.html');
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? html;
  const t = text(main);
  const ld = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(' ');
  const id = path.startsWith('/camera/') ? path.split('/')[2] : '';
  const playerAt = id ? main.search(/data-yt-player|data-no-embed|data-offline/) : -1;
  pages.push({
    url, path, kind: kind(path), id, html, t,
    sents: [...new Set(sentences(t).map(norm))],
    words: t.split(' ').length,
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
    desc: decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? ''),
    h1: (html.match(/<h1\b/g) ?? []).length,
    h2: (html.match(/<h2\b/g) ?? []).length,
    crumbs: /"BreadcrumbList"/.test(ld),
    video: /"VideoObject"/.test(ld), live: /"BroadcastEvent"/.test(ld), inVideoSitemap: videoUrls.has(url),
    playerShare: playerAt >= 0 ? +(playerAt / main.length).toFixed(2) : '',
    internal: new Set([...main.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1])).size,
  });
}

// Sentence frequency per page type: a sentence on 5+ pages of the same type is template text.
const freq = new Map();
for (const p of pages) for (const s of p.sents) freq.set(`${p.kind}|${s}`, (freq.get(`${p.kind}|${s}`) ?? 0) + 1);
const dupTitle = new Map(), dupDesc = new Map();
for (const p of pages) { dupTitle.set(p.title, (dupTitle.get(p.title) ?? 0) + 1); dupDesc.set(p.desc, (dupDesc.get(p.desc) ?? 0) + 1); }

// Own words: words not covered by any 5-word phrase that appears on 5+ pages of the same type (template text, even
// with a place name swapped in) or, on listing pages, on any camera page (camera descriptions repeated in cards).
const toks = (t) => t.toLowerCase().replace(/\d+([.,:]\d+)*/g, '#').replace(/[^\p{L}# ]/gu, ' ').split(/\s+/).filter(Boolean);
const shingles = (w) => { const out = []; for (let i = 0; i + 5 <= w.length; i++) out.push(w.slice(i, i + 5).join(' ')); return out; };
const df = new Map(), camPhrases = new Set();
for (const p of pages) {
  p.tok = toks(p.t); p.sh = shingles(p.tok);
  for (const s of new Set(p.sh)) { const k = `${p.kind}|${s}`; df.set(k, (df.get(k) ?? 0) + 1); if (p.kind === 'camera') camPhrases.add(s); }
}
const ownCount = (p) => {
  const tpl = new Uint8Array(p.tok.length);
  p.sh.forEach((s, i) => { if (df.get(`${p.kind}|${s}`) >= 5 || (p.kind !== 'camera' && camPhrases.has(s))) tpl.fill(1, i, i + 5); });
  return tpl.reduce((n, x) => n + (x ? 0 : 1), 0);
};

const rows = pages.map((p) => {
  const shared = p.sents.filter((s) => freq.get(`${p.kind}|${s}`) >= 5);
  const c = cams.get(p.id);
  const issues = [];
  const ownWords = ownCount(p);
  if (p.h1 !== 1) issues.push(`${p.h1} h1`);
  if (!p.crumbs && p.path !== '/') issues.push('no breadcrumb markup');
  if (dupTitle.get(p.title) > 1) issues.push('duplicate title');
  if (dupDesc.get(p.desc) > 1) issues.push('duplicate description');
  if (p.desc.length < 70 || p.desc.length > 170) issues.push(`description ${p.desc.length} chars`);
  if (p.title.length > 70) issues.push(`title ${p.title.length} chars`);
  if (p.kind === 'camera') {
    if (p.video !== p.inVideoSitemap) issues.push('VideoObject/video sitemap mismatch');
    if (p.playerShare !== '' && p.playerShare > 0.25) issues.push('video not near the top of main');
    if (ownWords < 120) issues.push('little own text');
  } else if (['country', 'city', 'category', 'region', 'continent'].includes(p.kind) && ownWords < 60) issues.push('mostly template text');
  return {
    url: p.url, type: p.kind, words: p.words, own_words: ownWords, template_sentences: shared.length,
    title_len: p.title.length, desc_len: p.desc.length, h1: p.h1, h2: p.h2, breadcrumbs: p.crumbs, internal_links: p.internal,
    video_object: p.video, broadcast_event: p.live, video_sitemap: p.inVideoSitemap, player_position: p.playerShare,
    status: c?.availabilityStatus ?? '', location_verified: c ? !!c.locationVerified : '', editorial_review: c?.editorialReviewedAt ?? '',
    sources: c ? (c.sources?.length ?? 0) : '', viewing_tips: c ? !!c.viewingTips : '',
    issues: issues.join('; '),
  };
});

const cols = Object.keys(rows[0]);
const csv = [cols.join(','), ...rows.map((r) => cols.map((k) => { const v = String(r[k]); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(','))].join('\n');
writeFileSync(OUT, csv + '\n');

const byType = {};
for (const r of rows) {
  const b = (byType[r.type] ??= { pages: 0, words: [], own: [], issues: 0 });
  b.pages++; b.words.push(r.words); b.own.push(r.own_words); if (r.issues) b.issues++;
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0; };
console.log('type        pages  median words  median own words  pages with issues');
for (const [k, b] of Object.entries(byType)) console.log(`${k.padEnd(12)}${String(b.pages).padStart(5)}${String(med(b.words)).padStart(14)}${String(med(b.own)).padStart(18)}${String(b.issues).padStart(19)}`);
const tally = {};
for (const r of rows) for (const i of r.issues.split('; ').filter(Boolean)) { const k = `${r.type}: ${i.replace(/\d+ chars/, 'N chars')}`; tally[k] = (tally[k] ?? 0) + 1; }
console.log('\nissues:', tally);
console.log(`\n${rows.length} indexable pages audited -> ${OUT}`);
