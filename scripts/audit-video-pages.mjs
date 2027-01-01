// Video-search audit for the camera pages that already earn Google Videos impressions (doc 40).
// Reads the built site in dist/ and checks, per page: self-canonical, indexable, VideoObject fields Google requires,
// BroadcastEvent only while live, the player as the first main-content element, and the video sitemap entry.
// With --thumbs it also asks YouTube's image server whether each thumbnail exists (HEAD requests, no key).
//   node scripts/audit-video-pages.mjs [--thumbs]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'dist');
const cams = JSON.parse(readFileSync(join(ROOT, 'src/data/cameras.json'), 'utf8'));
// The 20 camera pages with the most Google Videos impressions, 8-29 Dec 2026 (international SEO report, Top 50 table).
export const VIDEO_PRIORITY = [
  'etna-south-rifugio-sapienza', 'piano-battaglia-madonna-delle-nevi', 'piano-battaglia-rifugio-grifone', 'etna-north-piano-provenzana',
  'calgary-skyline', 'lanzarote-airport-ace', 'kilauea-volcano-v2cam-usgs', 'deerfield-beach-surf-cam', 'koh-samui-lamai-no-stress',
  'saint-veran-village-centre', 'cannes-boulevard-du-midi', 'lampedusa-porto-nuovo', 'sapporo-mount-moiwa-summit',
  'munich-marienplatz-ludwig-beck', 'pisa-porto-di-pisa-marina', 'martinique-les-anses-d-arlet', 'floresta-etna-north-view',
  'cefalu-cathedral-panorama', 'weymouth-harbour-george-bar', 'rio-de-janeiro-copacabana-posto-6',
];
const sitemap = readFileSync(join(DIST, 'sitemap-videos.xml'), 'utf8');
const entries = new Map([...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => [m[1].match(/<loc>([^<]+)<\/loc>/)[1], m[1]]));
const rows = [];
for (const id of VIDEO_PRIORITY) {
  const c = cams.find((x) => x.id === id);
  const file = join(DIST, 'camera', id, 'index.html');
  const url = `https://globelivecams.com/camera/${id}/`;
  const r = { id, status: c?.availabilityStatus, checked: c?.lastChecked, embed: c?.embeddingPermission, problems: [] };
  if (!c || !existsSync(file)) { r.problems.push('page missing'); rows.push(r); continue; }
  const h = readFileSync(file, 'utf8');
  const canon = h.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canon !== url) r.problems.push(`canonical ${canon}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(h)) r.problems.push('noindex');
  r.title = h.match(/<title>([^<]*)<\/title>/)?.[1];
  const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const find = (o) => o && typeof o === 'object' ? (o['@type'] === 'VideoObject' ? o : Object.values(o).map(find).find(Boolean)) : undefined;
  const v = ld.map(find).find(Boolean);
  r.videoObject = !!v;
  if (v) {
    for (const k of ['name', 'description', 'thumbnailUrl', 'uploadDate', 'embedUrl']) if (!v[k] || (Array.isArray(v[k]) && !v[k].length)) r.problems.push(`VideoObject.${k} missing`);
    if (!v.embedUrl?.endsWith(c.youtubeVideoId)) r.problems.push('embedUrl is not this stream');
    r.thumb = [].concat(v.thumbnailUrl)[0];
    r.live = !!v.publication?.isLiveBroadcast;
    if (r.live && c.availabilityStatus !== 'live') r.problems.push('BroadcastEvent on a stream that is not live');
  } else if (c.availabilityStatus === 'live' && c.embeddingPermission === 'allowed' && c.verificationStatus === 'verified') r.problems.push('live, embeddable and verified but no VideoObject');
  // The player must be the first thing in the main column, before any text (Google: the video is the main content).
  const main = h.indexOf('<main'), player = h.indexOf('data-yt-player', main), answer = h.indexOf('is a free public webcam listing', main);
  r.playerFirst = player > 0 && (answer < 0 || player < answer);
  if (!r.playerFirst) r.problems.push('player not before the page text');
  const sm = entries.get(url);
  r.inVideoSitemap = !!sm;
  if (!!sm !== !!v) r.problems.push(`video sitemap ${sm ? 'has' : 'lacks'} an entry the page ${v ? 'has' : 'lacks'}`);
  if (sm && r.thumb && !sm.includes(r.thumb)) r.problems.push('sitemap thumbnail differs from the page');
  rows.push(r);
}
if (process.argv.includes('--thumbs')) {
  await Promise.all(rows.filter((r) => r.thumb).map(async (r) => {
    try {
      const res = await fetch(r.thumb, { method: 'HEAD', headers: { 'User-Agent': 'globelivecams-audit/1.0' } });
      r.thumbStatus = res.status;
      r.thumbBytes = Number(res.headers.get('content-length') || 0);
      if (res.status !== 200) r.problems.push(`thumbnail HTTP ${res.status}`);
    } catch (e) { r.thumbStatus = String(e.message); }
  }));
}
for (const r of rows) console.log(`${r.problems.length ? 'FIX ' : 'ok  '} ${r.id.padEnd(38)} ${String(r.status).padEnd(8)} ${r.checked ?? '-'} video:${r.videoObject ? 'y' : 'n'} live:${r.live ? 'y' : 'n'} sitemap:${r.inVideoSitemap ? 'y' : 'n'} player1st:${r.playerFirst ? 'y' : 'n'}${r.thumbStatus ? ` thumb:${r.thumbStatus}/${r.thumbBytes}` : ''} | ${r.title}${r.problems.length ? `\n      -> ${r.problems.join('; ')}` : ''}`);
const bad = rows.filter((r) => r.problems.length).length;
console.log(`\n${rows.length - bad} of ${rows.length} priority video pages pass; ${bad} need attention.`);
