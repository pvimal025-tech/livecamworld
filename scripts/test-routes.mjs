// Route-level SEO regression tests on the production build (run after `astro build`).
// One representative page per route type and language: status (file exists), robots, canonical, sitemap membership,
// hreflang, structured data and the camera player. Also covers intentionally excluded pages, a camera that was offline
// at its last check (must stay indexable and offer alternatives) and a removed camera (must have no page: 404).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = 'https://globelivecams.com';
const cams = JSON.parse(readFileSync(new URL('../src/data/cameras.json', import.meta.url), 'utf8'));
const sitemap = readdirSync(DIST).filter((f) => /^sitemap.*\.xml$/.test(f)).map((f) => readFileSync(DIST + f, 'utf8')).join('\n');
const fails = [];
const check = (cond, msg) => { if (!cond) fails.push(msg); };
const page = (path) => {
  const f = `${DIST}${path.replace(/^\//, '')}index.html`;
  if (!existsSync(f)) return null;
  const h = readFileSync(f, 'utf8');
  const metaRobots = [...h.matchAll(/<meta\s+name="(robots|googlebot)"\s+content="([^"]*)"/gi)].map((m) => m[2].toLowerCase());
  return {
    h, robots: metaRobots,
    noindex: metaRobots.some((r) => /noindex|none/.test(r)),
    canonical: (h.match(/<link rel="canonical" href="([^"]*)"/) ?? [])[1],
    title: (h.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? '',
    description: (h.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? '',
    h1: (h.match(/<h1[\s>]/g) ?? []).length,
    lang: (h.match(/<html[^>]*\blang="([^"]*)"/) ?? [])[1],
    hreflang: [...h.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => [m[1], m[2]]),
    ld: [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return 'INVALID'; } }),
  };
};
const types = (p) => p.ld.flatMap((x) => (x === 'INVALID' ? ['INVALID'] : x['@graph'] ?? [x])).flatMap((n) => [n['@type'], n.mainEntity?.['@type']]).filter(Boolean);
const inSitemap = (path) => sitemap.includes(`<loc>${SITE}${path}</loc>`);

// 1. Indexable route types: 200, one robots directive allowing indexing, self canonical, title/description/H1, in sitemap.
const indexable = {
  home: '/', countries: '/countries/', continent: '/countries/europe/', country: '/japan-live-cams/', city: '/japan-live-cams/tokyo/',
  region: '/usa-live-cams/state/california/', categories: '/live-cams/', category: '/live-cams/beaches/', cameraIndex: '/cameras/',
  camera: '/camera/dublin-temple-bar-earthcam/', guides: '/guides/', guide: '/guides/best-time-to-watch-webcams/',
  ja: '/ja/', es: '/es/', it: '/it/', fr: '/fr/', de: '/de/', ptBR: '/pt-br/', jaCountry: '/ja/japan-live-cams/',
};
for (const [name, path] of Object.entries(indexable)) {
  const p = page(path);
  if (!p) { fails.push(`${name} ${path}: page missing`); continue; }
  check(!p.noindex, `${name} ${path}: has noindex (${p.robots.join(' | ')})`);
  check(p.canonical === SITE + path, `${name} ${path}: canonical is ${p.canonical}`);
  check(inSitemap(path), `${name} ${path}: not in sitemap`);
  check(p.title.length >= 10 && p.title.length <= 70, `${name} ${path}: title length ${p.title.length}`);
  check(p.description.length >= 50 && p.description.length <= 165, `${name} ${path}: description length ${p.description.length}`);
  check(p.h1 === 1, `${name} ${path}: ${p.h1} H1 headings`);
  check(!types(p).includes('INVALID'), `${name} ${path}: invalid JSON-LD`);
  check(!/AggregateRating|"Review"/.test(p.h), `${name} ${path}: rating or review markup`);
}

// 2. Languages: correct lang attribute, own canonical (never English), reciprocal hreflang with x-default.
const langs = { '/': 'en', '/ja/': 'ja', '/es/': 'es', '/it/': 'it', '/fr/': 'fr', '/de/': 'de', '/pt-br/': 'pt-BR' };
for (const [path, lang] of Object.entries(langs)) {
  const p = page(path);
  if (!p) continue;
  check(p.lang === lang, `${path}: html lang is ${p.lang}, expected ${lang}`);
  const map = Object.fromEntries(p.hreflang);
  check(map[lang] === SITE + path, `${path}: missing self hreflang ${lang}`);
  check(map['x-default'] === SITE + '/', `${path}: x-default is ${map['x-default']}`);
  for (const [l, href] of p.hreflang) {
    const other = page(href.replace(SITE, ''));
    check(other && Object.fromEntries(other.hreflang)[lang] === SITE + path, `${path}: hreflang ${l} -> ${href} does not link back`);
  }
}

// 3. Camera watch page: the video is the main content and discoverable without JavaScript; VideoObject is truthful.
{
  const id = 'dublin-temple-bar-earthcam';
  const cam = cams.find((c) => c.id === id);
  const p = page(`/camera/${id}/`);
  check(p && new RegExp(`<noscript><iframe src="https://www\\.youtube-nocookie\\.com/embed/${cam.youtubeVideoId}`).test(p.h), 'camera: embed iframe not in initial HTML');
  const video = p && p.ld.flatMap((x) => x['@graph'] ?? [x]).map((n) => (n['@type'] === 'VideoObject' ? n : n.mainEntity)).find((n) => n?.['@type'] === 'VideoObject');
  check(video, 'camera: no VideoObject');
  if (video) {
    check(video.uploadDate === cam.uploadDate, `camera: uploadDate ${video.uploadDate} is not the source value ${cam.uploadDate}`);
    check(video.embedUrl === `https://www.youtube.com/embed/${cam.youtubeVideoId}`, 'camera: wrong embedUrl');
    check([].concat(video.thumbnailUrl).every((u) => /^https:\/\/i\.ytimg\.com\/vi\//.test(u)), 'camera: thumbnail not from YouTube');
    check(!('duration' in video) && !('interactionStatistic' in video), 'camera: invented duration or view count');
    const pub = video.publication;
    check(!pub || (cam.liveStartDate && pub.startDate === cam.liveStartDate), 'camera: BroadcastEvent without a real start date');
  }
  check(sitemap.includes(`<video:player_loc>https://www.youtube.com/embed/${cam.youtubeVideoId}</video:player_loc>`), 'camera: missing from the video sitemap');
  check(p && !/data-viewers-n>\d/.test(p.h), 'camera: a viewer number is baked into the HTML');
}

// 4. Camera offline at its last check: stays indexable, says so with the date, offers live alternatives.
{
  const off = cams.find((c) => c.listed && c.availabilityStatus === 'offline');
  if (off) {
    const p = page(`/camera/${off.id}/`);
    check(p && !p.noindex && inSitemap(`/camera/${off.id}/`), `offline ${off.id}: should stay indexable and in the sitemap`);
    check(p && /offline when we last checked it on/.test(p.h), `offline ${off.id}: no dated offline notice`);
    check(p && /Live at our last check:/.test(p.h), `offline ${off.id}: no live alternatives offered`);
  }
}

// 4b. Every camera page: VideoObject exactly when the camera is in the video sitemap (live, embeddable, verified), so an
// offline, private or non-embeddable stream is never described as a playable video, and BroadcastEvent only when live.
{
  const videoSitemap = existsSync(`${DIST}sitemap-videos.xml`) ? readFileSync(`${DIST}sitemap-videos.xml`, 'utf8') : '';
  let withVideo = 0;
  for (const c of cams.filter((x) => x.listed)) {
    const p = page(`/camera/${c.id}/`);
    if (!p) continue;
    const video = p.ld.flatMap((x) => x['@graph'] ?? [x]).map((n) => (n['@type'] === 'VideoObject' ? n : n.mainEntity)).find((n) => n?.['@type'] === 'VideoObject');
    const listedAsVideo = videoSitemap.includes(`<loc>${SITE}/camera/${c.id}/</loc>`);
    if (video) withVideo++;
    check(!!video === listedAsVideo, `camera ${c.id}: VideoObject ${video ? 'present' : 'absent'} but ${listedAsVideo ? 'in' : 'not in'} the video sitemap`);
    check(!video || c.availabilityStatus === 'live', `camera ${c.id}: VideoObject on a stream that is ${c.availabilityStatus}`);
    check(!video?.publication || c.availabilityStatus === 'live', `camera ${c.id}: BroadcastEvent on a stream that is not live`);
    check(!video || c.embeddingPermission === 'allowed', `camera ${c.id}: VideoObject although embedding is not allowed`);
    // Same video everywhere (doc 41, 2 Jan audit): the sitemap entry, the markup and the player on the page must all
    // name this camera's current stream, so a replaced stream can never leave the old id in one of them.
    if (video) {
      const id = c.youtubeVideoId;
      const entry = videoSitemap.split('<url>').find((u) => u.includes(`<loc>${SITE}/camera/${c.id}/</loc>`)) ?? '';
      check(entry.includes(`/embed/${id}</video:player_loc>`), `camera ${c.id}: video sitemap player_loc is not /embed/${id}`);
      check(String(video.embedUrl ?? '').endsWith(`/embed/${id}`), `camera ${c.id}: VideoObject.embedUrl is not /embed/${id}`);
      check([].concat(video.thumbnailUrl ?? []).every((t) => !/ytimg\.com\/vi\//.test(t) || t.includes(`/vi/${id}/`)), `camera ${c.id}: VideoObject thumbnail is not of ${id}`);
      check(new RegExp(`<iframe[^>]+/embed/${id.replace(/[-]/g, '\\-')}[?"]`).test(p.h), `camera ${c.id}: no player iframe for ${id} in the static HTML`);
    }
  }
  check(withVideo > 0, 'no camera page has a VideoObject');
}

// 4c. Directory check wording (doc 41, 2 Jan): cameras carry their own check dates. A recheck of a few cameras on a newer
// day once produced "2 of 788 streams were live at our check on 2 January" although 765 were live at their latest checks.
// The homepage must count every camera live at its own (fresh) check and give the real range of check dates.
{
  const h = page('/')?.h ?? '';
  const fmt = (d) => new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const listed = cams.filter((c) => c.listed);
  const dates = listed.map((c) => c.lastChecked).filter(Boolean).sort();
  const when = dates[0].slice(0, 10) === dates.at(-1).slice(0, 10) ? `on ${fmt(dates[0])}` : `between ${fmt(dates[0])} and ${fmt(dates.at(-1))}`;
  check(!/streams were live at our check on/.test(h), 'homepage: still says "at our check on <date>", which implies one check of every camera');
  const m = h.match(/(\d+) of (\d+) streams were live at their latest checks, ((?:on|between) [^<(]+?)(?=[<(]|$)/m);
  check(m, 'homepage: no "N of M streams were live at their latest checks, <dates>" ticker item');
  if (m) {
    check(+m[2] === listed.length, `homepage: ticker total ${m[2]} is not the ${listed.length} listed cameras`);
    check(m[3].trim() === when, `homepage: ticker dates "${m[3].trim()}" should be "${when}"`);
    const { LIVE_FRESH_DAYS, checkedWithinAt } = await import('../src/lib/freshness.mjs');
    const freshLive = listed.filter((c) => c.availabilityStatus === 'live' && checkedWithinAt(c.lastChecked, LIVE_FRESH_DAYS, Date.now())).length;
    check(+m[1] === freshLive, `homepage: ticker live count ${m[1]} is not the ${freshLive} cameras live at a fresh check`);
  }
}

// 4c. Homepage: the main landing page for "livecams" (GSC 2026-12: position 7.3). Guards against accidental changes to
// its title, canonical, H1 and discovery links. Change HOME_TITLE here only as a deliberate, documented decision.
{
  // 2026-12-31: changed deliberately to the owner's worldwide-intent title (doc 35); keeps "Free Live Cams" for "livecams".
  const HOME_TITLE = 'Live Webcams Around the World – Free Live Cams | GlobeLiveCams';
  const p = page('/');
  check(p && p.title.replace(/&amp;/g, '&') === HOME_TITLE, `home: title is "${p?.title}", expected "${HOME_TITLE}" (change deliberately)`);
  // H1 changed deliberately with the premium homepage redesign (2026-12-25); the title above did not.
  const h1Text = ((p?.h ?? '').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  // 2026-12-31: H1 states the worldwide intent; "Watch the World Live, Right Now" stays as the tagline above it.
  check(h1Text === 'Live Webcams Around the World',`home: H1 changed ("${h1Text}")`);
  check(p && (p.h.match(/<meta property="og:url" content="([^"]*)"/) ?? [])[1] === `${SITE}/`, 'home: og:url is not the canonical');
  for (const href of ['/countries/', '/cities/', '/live-cams/', '/cameras/', '/world-map/', '/usa-live-cams/', '/live-cams/nature/'])
    check(p && p.h.includes(`href="${href}"`), `home: no link to ${href}`);
  const countryLinks = new Set([...(p?.h ?? '').matchAll(/href="(\/[a-z-]+-live-cams\/)"/g)].map((m) => m[1]));
  check(countryLinks.size >= 12, `home: links only ${countryLinks.size} country pages`);
  check(p && /At their latest checks, (?:on|between) [^<]+, \d+ of \d+ streams were live/.test(p.h.replace(/<!--.*?-->/g, '')), 'home: no dated live-check statement');
}

// 4d. Host migration (www -> non-www, 2026-12-14): no built page, sitemap or text file may name the www or http host,
// and every indexable route type has og:url equal to its canonical.
{
  const bad = [];
  (function walk(d) {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      const full = d + f.name;
      if (f.isDirectory()) walk(full + '/');
      else if (/\.(html|xml|txt)$/.test(f.name) && /https?:\/\/www\.globelivecams\.com|http:\/\/globelivecams\.com/.test(readFileSync(full, 'utf8'))) bad.push(full.replace(DIST, '/'));
    }
  })(DIST);
  check(bad.length === 0, `www or http host in built files: ${bad.slice(0, 5).join(', ')}`);
  for (const [name, path] of Object.entries(indexable)) {
    const p = page(path);
    const og = p && (p.h.match(/<meta property="og:url" content="([^"]*)"/) ?? [])[1];
    check(p && og === p.canonical, `${name} ${path}: og:url ${og} differs from canonical ${p?.canonical}`);
  }
}

// 4e. Search Console "Page with redirect" export (2026-12-24): every www/http URL's https non-www equivalent must exist,
// be indexable, self-canonical and in the sitemap (the redirect itself is checked on production by check:live).
{
  const redirected = JSON.parse(readFileSync(new URL('../docs/seo/gsc-page-with-redirect-2026-12-24.json', import.meta.url), 'utf8'));
  for (const { url } of redirected) {
    const path = new URL(url).pathname, p = page(path);
    check(p && !p.noindex && p.canonical === SITE + path && inSitemap(path), `redirect destination ${path} (from ${url}): missing, noindex, wrong canonical or not in sitemap`);
  }
  check(!/www\.globelivecams\.com/.test(sitemap), 'a sitemap lists a www URL');
}

// 4f. Mount Fuji hub: one indexable page built from the camera inventory. Each Fuji camera appears once, keeps its own
// /camera/ canonical, and links back; the Japan page, a Fuji town page and the best-time guide link the hub.
{
  const HUB = '/japan-live-cams/mount-fuji/';
  const p = page(HUB);
  check(p && !p.noindex && p.canonical === SITE + HUB && inSitemap(HUB), 'fuji hub: missing, noindex, wrong canonical or not in sitemap');
  check(p && /Mount Fuji/.test(p.title) && /<h1[^>]*>Mount Fuji Live Webcams<\/h1>/.test(p.h), 'fuji hub: title or H1 changed');
  check(p && p.h1 === 1 && p.description.length >= 50 && p.description.length <= 165, 'fuji hub: H1 count or description length');
  check(p && /BreadcrumbList/.test(JSON.stringify(p.ld)) && !types(p).includes('INVALID'), 'fuji hub: no breadcrumbs or invalid JSON-LD');
  const body = (p?.h ?? '').replace(/<script[\s\S]*?<\/script>/g, '');
  const linked = [...new Set([...body.matchAll(/href="\/camera\/([a-z0-9-]+)\/"/g)].map((m) => m[1]))];
  const list = p?.ld.flatMap((x) => x['@graph'] ?? [x]).find((n) => n['@type'] === 'CollectionPage' || n.mainEntity?.['@type'] === 'ItemList');
  const items = (list?.mainEntity ?? list)?.itemListElement ?? [];
  const itemIds = items.map((i) => (i.url ?? i.item?.url ?? i.item ?? '').replace(`${SITE}/camera/`, '').replace(/\/$/, ''));
  check(itemIds.length >= 20, `fuji hub: only ${itemIds.length} cameras in the ItemList`);
  check(new Set(itemIds).size === itemIds.length, 'fuji hub: duplicate camera in the ItemList');
  check(itemIds.every((id) => linked.includes(id)), 'fuji hub: ItemList camera not linked on the page');
  for (const id of itemIds) {
    const c = cams.find((x) => x.id === id);
    check(c && c.listed && c.countryCode === 'JP', `fuji hub: ${id} is not a listed Japanese camera`);
    const cp = page(`/camera/${id}/`);
    check(cp && cp.canonical === `${SITE}/camera/${id}/`, `fuji hub: ${id} camera page canonical is not its own URL`);
    check(cp && cp.h.includes(`href="${HUB}"`), `fuji hub: camera ${id} does not link back to the hub`);
  }
  // Camera pages that link the hub must be exactly the cameras listed on it (no hidden or extra members).
  const back = cams.filter((c) => c.listed && c.countryCode === 'JP' && page(`/camera/${c.id}/`)?.h.includes(`href="${HUB}"`)).map((c) => c.id);
  check(back.length === itemIds.length && back.every((id) => itemIds.includes(id)), `fuji hub: ${back.length} camera pages link the hub but it lists ${itemIds.length}`);
  check(!itemIds.includes('tokyo-odaiba-fuji-tv') && itemIds.every((id) => !/odaiba/.test(id)), 'fuji hub: Odaiba (Fuji TV, not the mountain) listed');
  for (const from of ['/japan-live-cams/', '/guides/best-time-to-watch-webcams/'])
    check(page(from)?.h.includes(`href="${HUB}"`), `fuji hub: ${from} does not link the hub`);
  const townLinks = [...new Set([...body.matchAll(/href="(\/japan-live-cams\/[a-z0-9-]+\/)"/g)].map((m) => m[1]))].filter((u) => u !== HUB);
  check(townLinks.length >= 3, 'fuji hub: fewer than 3 town pages linked');
  check(townLinks.some((u) => page(u)?.h.includes(`href="${HUB}"`)), 'fuji hub: no linked town page links back');
  check(!existsSync(`${DIST}ja/japan-live-cams/mount-fuji/index.html`), 'fuji hub: an untranslated Japanese copy was generated');
}

// 4g. Non-embeddable cameras (the owner disabled embedding): page stays, says viewing is on YouTube, offers the
// YouTube link and embeddable nearby cameras, and has no VideoObject or video sitemap entry. No iframe of the stream.
{
  const videoSitemap = existsSync(`${DIST}sitemap-videos.xml`) ? readFileSync(`${DIST}sitemap-videos.xml`, 'utf8') : '';
  const noEmbed = cams.filter((c) => c.listed && c.embeddingPermission === 'not-allowed');
  for (const c of noEmbed) {
    const path = `/camera/${c.id}/`, p = page(path);
    if (!p) { fails.push(`no-embed ${c.id}: page missing`); continue; }
    check(p.canonical === SITE + path, `no-embed ${c.id}: canonical`);
    check(/Viewing on YouTube required/.test(p.h) && /data-no-embed/.test(p.h), `no-embed ${c.id}: no external-viewing notice`);
    check(/Watch on YouTube/.test(p.h) && p.h.includes(`href="${c.sourceUrl}"`), `no-embed ${c.id}: no Watch on YouTube link to the source`);
    check(!new RegExp(`embed/${c.youtubeVideoId}`).test(p.h.replace(/<script type="application\/ld\+json"[\s\S]*?<\/script>/g, '')), `no-embed ${c.id}: stream iframe present despite the owner's restriction`);
    check(!types(p).includes('VideoObject') && !videoSitemap.includes(`<loc>${SITE}${path}</loc>`), `no-embed ${c.id}: VideoObject or video sitemap entry`);
    check(/data-list="embeddable_alternatives"/.test(p.h), `no-embed ${c.id}: no embeddable nearby cameras offered`);
    check(!p.noindex === inSitemap(path), `no-embed ${c.id}: indexing and sitemap disagree`);
  }
}

// 4h. Freshness on built pages: a camera whose last check is older than 7 days never shows a live badge or BroadcastEvent.
{
  const now = Date.now();
  for (const c of cams.filter((x) => x.listed)) {
    const stale = !c.lastChecked || (now - Date.parse(`${c.lastChecked.slice(0, 10)}T00:00:00Z`)) / 864e5 > 7;
    if (!stale) continue;
    const p = page(`/camera/${c.id}/`);
    if (!p) continue;
    check(!/class="live-badge/.test(p.h), `stale ${c.id}: live badge although last checked ${c.lastChecked}`);
    check(!/"BroadcastEvent"/.test(p.h), `stale ${c.id}: BroadcastEvent although last checked ${c.lastChecked}`);
  }
  // On the deployed site the HTML does not change between deploys: every live badge must carry its check date so the
  // browser removes it after 7 days (src/scripts/freshness.ts).
  // One badge everywhere (src/components/LiveBadge.astro): no other live label styles, no visible check date in it.
  for (const path of ['/', '/japan-live-cams/mount-fuji/', '/ja/', '/camera/dublin-temple-bar-earthcam/', '/cameras/', '/live-cams/beaches/']) {
    const h = page(path)?.h ?? '';
    const badges = [...h.matchAll(/<span class="live-badge[^"]*"[^>]*>([\s\S]*?)<\/span><\/span>/g)];
    check(badges.length > 0, `${path}: no LIVE badge`);
    check(badges.every((m) => /data-live-checked="\d{4}-\d{2}-\d{2}"/.test(m[0])), `${path}: a live badge has no data-live-checked date`);
    check(badges.every((m) => /^Live<span class="sr-only">: [^<]+$/.test(m[1])), `${path}: a live badge shows more than "LIVE" on screen`);
    check(!/cam-live|Last check: live|Live at last check/.test(h), `${path}: old live label still present`);
  }
}

// 4h2. Camera naming (displayName / h1 / seoTitle / originalName / aliases in cameras.json, helpers in src/lib/data.ts).
// The H1 names the view, the location sits on its own line below it; H1s are unique; the source name is never lost.
{
  const listed = cams.filter((c) => c.listed);
  const dec = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/<[^>]+>/g, '').trim();
  const h1s = new Map();
  for (const c of listed) {
    const h = page(`/camera/${c.id}/`)?.h;
    if (!h) continue;
    const h1 = dec((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? '');
    check(h1.length >= 10 && h1.length <= 60, `naming ${c.id}: H1 "${h1}" is ${h1.length} characters (10-60)`);
    check(!/ – [^–]+, [^,]+$/.test(h1) || c.h1, `naming ${c.id}: H1 "${h1}" still ends in a city and country`);
    check(/Live (Webcam|Cam|Camera)/.test(h1), `naming ${c.id}: H1 "${h1}" does not say it is a live webcam`);
    h1s.set(h1, [...(h1s.get(h1) ?? []), c.id]);
    if (c.displayName) check(c.displayName !== c.name || c.h1 || c.seoTitle, `naming ${c.id}: displayName repeats name`);
    if (c.originalName) check(h.includes(`Original name</dt><dd class="text-right font-medium">${c.originalName.replace(/&/g, '&amp;').replace(/'/g, '&#39;')}`), `naming ${c.id}: original name not shown on the page`);
    if (c.seoTitle) check(dec(page(`/camera/${c.id}/`).title).startsWith(c.seoTitle), `naming ${c.id}: seoTitle not used as <title>`);
  }
  for (const [h1, ids] of h1s) check(ids.length === 1, `naming: H1 "${h1}" used by ${ids.join(', ')}`);
  // Display names stay unique within a city, so cards and lists can tell cameras apart.
  const seen = new Map();
  for (const c of listed) {
    const k = `${c.countryCode}|${c.citySlug}|${(c.displayName ?? c.name).toLowerCase()}`;
    check(!seen.has(k), `naming: ${c.id} and ${seen.get(k)} share the display name "${c.displayName ?? c.name}"`);
    seen.set(k, c.id);
  }
  // Priority example from the naming brief.
  const jg = page('/camera/jasna-gora-klasztor-ojcow-paulinow/');
  check(jg && /<h1[^>]*>Jasna Góra Monastery Live Webcam<\/h1>/.test(jg.h), 'naming: Jasna Góra H1');
  check(jg && dec(jg.title).startsWith('Jasna Góra Live Webcam – Częstochowa, Poland'), 'naming: Jasna Góra title');
  check(jg && jg.h.includes('Jasna Góra Klasztor Ojców Paulinów') && /Black Madonna/.test(jg.h) && /Chapel of the Miraculous Image/.test(jg.h), 'naming: Jasna Góra page lost its Polish name or description');
  check(jg && /🇵🇱 Częstochowa, Poland/.test(jg.h), 'naming: Jasna Góra location line under the H1');
  const video = jg?.ld.flatMap((x) => x['@graph'] ?? [x]).find((n) => n['@type'] === 'VideoObject');
  check(!video || video.name === 'Jasna Góra Monastery Live Webcam', `naming: VideoObject name "${video?.name}" differs from the H1`);
  // Search finds a camera by its display name, its source name and its local-language name or aliases.
  const idx = JSON.parse(readFileSync(`${DIST}search-index.json`, 'utf8'));
  const entry = idx.find((x) => x.u === '/camera/jasna-gora-klasztor-ojcow-paulinow/');
  const text = entry ? `${entry.n} ${entry.a ?? ''} ${entry.k ?? ''}`.toLowerCase() : '';
  for (const q of ['jasna gora', 'monastery', 'klasztor', 'paulinow', 'black madonna', 'czestochowa']) check(text.includes(q), `naming search: "${q}" does not find Jasna Góra`);
  const lourdes = idx.find((x) => x.u === '/camera/sanctuary-of-our-lady-of-lourdes/');
  check(lourdes && /sanctuary/.test(lourdes.a ?? '') && /notre/.test(lourdes.a ?? ''), 'naming search: Lourdes loses its source or French name');
  // Localized cards use the display name too.
  const ja = page('/ja/japan-live-cams/')?.h ?? '';
  check(ja.includes('Naha Airport (NTV)') && !ja.includes('Naha Airport, NTV Camera'), 'naming: /ja/ cards do not use the display name');
  // The video sitemap names the stream as the page does.
  check(sitemap.includes('<video:title>Jasna Góra Monastery Live Webcam</video:title>') || !sitemap.includes('jasna-gora-klasztor-ojcow-paulinow/</loc><video:video>'), 'naming: video sitemap title differs from the H1');
}

// 4h3. Camera pages carry only camera-specific FAQ answers (no text repeated on every camera page) and the
// camera's own record (operator, check date) in plain HTML. docs/seo/25-adsense-seo-quality-audit-2026-12-28.md
{
  for (const c of cams.filter((x) => x.listed).slice(0, 400)) {
    const h = page(`/camera/${c.id}/`)?.h;
    if (!h) continue;
    check(!/Can I watch this webcam on my phone\?|Why is the picture frozen or not loading\?|webcam free\?<|Can I report a problem or ask for removal\?/.test(h), `camera FAQ ${c.id}: generic question repeated on every camera page`);
    check(/data-stream-facts/.test(h) && h.includes('<dt class="text-slate-500">Operator</dt>'), `camera ${c.id}: operator missing from the camera details`);
    if (c.lastChecked) check(h.includes(`<time datetime="${c.lastChecked.slice(0, 10)}">`), `camera ${c.id}: last check date missing`);
  }
}

// 4h4. Sourced editorial text (docs/seo/26-content-cls-lcp-progress-2026-12-28.md): every camera with viewing tips shows
// them instead of the category's generic advice, and every camera with sources lists each source link, the owner's
// stream first. The large preview offers YouTube's WebP sizes before the JPEG ones, and the player's JPEG fallback stays.
{
  const withSources = cams.filter((x) => x.listed && x.sources?.length);
  check(withSources.length > 0, 'editorial: no camera has sources (batch not applied?)');
  for (const c of withSources) {
    const h = page(`/camera/${c.id}/`)?.h;
    if (!h) { check(false, `editorial ${c.id}: page missing`); continue; }
    check(h.includes('data-camera-sources'), `editorial ${c.id}: Sources section missing`);
    check(c.sources[0].url === c.sourceUrl, `editorial ${c.id}: the owner's stream must be the first source`);
    for (const s of c.sources) check(h.includes(`href="${s.url.replace(/&/g, '&amp;')}"`), `editorial ${c.id}: source link missing ${s.url}`);
    if (c.viewingTips?.length) {
      check(h.includes('data-viewing-tips') && !h.includes('Best time to watch and what to look for'), `editorial ${c.id}: camera tips must replace the generic advice`);
    }
  }
  // Embeds on hold (owner terms unresolved): a link to YouTube only, no player or player script, and honest wording.
  for (const held of cams.filter((x) => x.listed && x.embedHold)) {
    const hh = page(`/camera/${held.id}/`)?.h ?? '';
    check(hh.includes('data-no-embed') && !/<div[^>]*data-yt-player/.test(hh) && !/<iframe[^>]*youtube/.test(hh) && !/youtube(-nocookie)?\.com\/embed\//.test(hh), `embed hold ${held.id}: page must link to YouTube without a player`);
    check(hh.includes('confirm the owner') && !hh.includes('allows this stream to play only on YouTube'), `embed hold ${held.id}: wording must not attribute the hold to the owner`);
  }
  const live = cams.find((x) => x.listed && x.embeddingPermission === 'allowed' && !x.embedHold && !x.thumbnail);
  const h = page(`/camera/${live.id}/`)?.h ?? '';
  const pic = h.match(/<picture>[\s\S]*?<\/picture>/)?.[0] ?? '';
  check(/<source media="\(max-width: 767px\)" type="image\/webp" srcset="https:\/\/i\.ytimg\.com\/vi_webp\/[^"]+\/sddefault\.webp"/.test(pic), 'preview: phone WebP source missing');
  // Small phones first (hqdefault.jpg, the lightest real size), then WebP before the larger JPEGs, and the JPEG <img> fallback.
  check(/^<picture>\s*<source media="\(max-width: 480px\)" srcset="https:\/\/i\.ytimg\.com\/vi\/[^"]+\/hqdefault\.jpg"/.test(pic), 'preview: small-phone hqdefault.jpg source must come first');
  check(pic.indexOf('vi_webp') < pic.indexOf('/sddefault.jpg') && /<img [^>]*src="https:\/\/i\.ytimg\.com\/vi\/[^"]+\/hqdefault\.jpg"/.test(pic), 'preview: WebP must come before the larger JPEGs, JPEG img fallback must stay');
}

// 4h5. Removed from public discovery (doc 27): no page (404), not in any sitemap, search data or internal link.
{
  const id = 'los-angeles-skid-row-cam-1';
  check(cams.find((x) => x.id === id)?.listed === false, `${id}: must stay unlisted`);
  check(!page(`/camera/${id}/`), `${id}: page must not be built`);
  check(!sitemap.includes(id), `${id}: must not be in a sitemap`);
  const data = readdirSync(DIST, { recursive: true }).filter((f) => /\.(json|html|txt|xml)$/.test(String(f)));
  check(!data.some((f) => readFileSync(DIST + f, 'utf8').includes(`/camera/${id}/`)), `${id}: still linked from a built file`);
}
// Unverified cameras withdrawn from search in audit 26 stay reachable but noindex, and out of the sitemap.
for (const id of ['sydney-harbour-visiontvaustralia']) {
  const c = cams.find((x) => x.id === id);
  if (!c?.listed) continue;
  const h = page(`/camera/${id}/`)?.h ?? '';
  check(/<meta name="robots" content="noindex/.test(h), `${id}: should be noindex`);
  check(!sitemap.includes(`/camera/${id}/<`), `${id}: should not be in the sitemap`);
}

// 4i. World map (homepage and /world-map/): built from the camera data. Country counts equal the listed cameras per
// country, country links are the canonical country pages, every point is a listed camera with a verified location, and
// the inline points and /map-cameras.json use the same order (a marker's first member is the camera it links to).
{
  const listed = cams.filter((c) => c.listed);
  const verified = listed.filter((c) => c.locationVerified && typeof c.latitude === 'number' && typeof c.longitude === 'number');
  const countries = JSON.parse(readFileSync(new URL('../src/data/countries.json', import.meta.url), 'utf8'));
  const details = existsSync(`${DIST}map-cameras.json`) ? JSON.parse(readFileSync(`${DIST}map-cameras.json`, 'utf8')) : [];
  check(details.length === verified.length, `map: ${details.length} cameras in map-cameras.json, ${verified.length} listed cameras have a verified location`);
  check(details.every((d) => verified.some((c) => c.id === d[0])), 'map: map-cameras.json names a camera without a verified location');
  for (const path of ['/', '/world-map/']) {
    const h = page(path)?.h ?? '';
    const svg = (h.match(/<svg[^>]*data-map-svg[\s\S]*?<\/svg>/) ?? [''])[0];
    check(svg, `map ${path}: no map`);
    const data = JSON.parse((h.match(/data-map-data>([\s\S]*?)<\/script>/) ?? [, '{"p":[]}'])[1]);
    check(data.p.length === verified.length, `map ${path}: ${data.p.length} points, expected ${verified.length}`);
    check(data.p.every(([x, y]) => x >= 0 && x <= 1000 && y >= 0 && y <= 520), `map ${path}: a point lies outside the map`);
    check(new RegExp(`Camera location \\(${verified.length}\\)`).test(h), `map ${path}: legend count is not ${verified.length}`);
    const badgeCount = (svg.match(/data-badge="/g) ?? []).length;
    let badgesChecked = 0;
    for (const m of svg.matchAll(/data-badge="([A-Z]{2})"[^>]*>\s*<circle[^>]*>(?:<\/circle>)?\s*<text[^>]*>(\d+)<\/text>/g)) {
      const n = listed.filter((c) => c.countryCode === m[1]).length;
      check(Number(m[2]) === n, `map ${path}: ${m[1]} badge says ${m[2]}, inventory has ${n}`);
      badgesChecked++;
    }
    check(badgesChecked === badgeCount, `map ${path}: only ${badgesChecked} of ${badgeCount} badges could be checked`);
    const withCams = new Set(listed.map((c) => c.countryCode)).size;
    check(badgeCount > 0 && badgeCount <= withCams, `map ${path}: ${badgeCount} count badges for ${withCams} countries with cameras`);
    for (const m of svg.matchAll(/<a href="([^"]+)"[^>]*data-country="([A-Z]{2})"[^>]*data-n="(\d+)"/g)) {
      const c = countries.find((x) => x.code === m[2]);
      check(c && m[1] === `/${c.slug}/` && page(m[1]) && inSitemap(m[1]), `map ${path}: ${m[2]} links to ${m[1]}, not its indexable country page`);
      check(Number(m[3]) === listed.filter((x) => x.countryCode === m[2]).length, `map ${path}: ${m[2]} tooltip count ${m[3]} is wrong`);
    }
    for (const m of svg.matchAll(/<a href="\/camera\/([a-z0-9-]+)\/"[^>]*data-n="(\d+)/g)) {
      check(details[Number(m[2])]?.[0] === m[1], `map ${path}: marker ${m[1]} does not match map-cameras.json order`);
      check(page(`/camera/${m[1]}/`), `map ${path}: marker links to missing camera page ${m[1]}`);
    }
  }
}

// 4e. Premium homepage (2026-12-25): honest live data, working tools, no invented numbers.
{
  const p = page('/');
  const h = p?.h ?? '';
  const text = h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  check(p && p.canonical === `${SITE}/`, 'home: canonical is not https://globelivecams.com/');
  check(p && p.h1 === 1, `home: ${p?.h1} H1 headings`);
  check(/<link rel="alternate" hreflang="x-default"/.test(h), 'home: hreflang x-default missing');
  check(types(p ?? { ld: [] }).includes('WebSite') && types(p ?? { ld: [] }).includes('Organization'), 'home: WebSite/Organization data missing');
  check(!types(p ?? { ld: [] }).some((t) => /AggregateRating|Review|BroadcastEvent/.test(t)), 'home: rating, review or BroadcastEvent markup');
  check(/data-ticker[\s\S]*?data-ticker-toggle/.test(h), 'home: live ticker or its pause button missing');
  check(/id="hero-search"/.test(h) && /action="\/search\/"/.test(h), 'home: hero search missing');
  check(/data-hero-player data-yt="[\w-]{11}"/.test(h), 'home: featured player missing');
  for (const href of ['/multi-cam/', '/favorites/', '/daylight-now/', '/world-map/']) check(h.includes(`href="${href}"`), `home: no link to ${href}`);
  check(/data-teleport/.test(h), 'home: Random Teleport missing');
  check(/role="tablist"/.test(h) && (h.match(/role="tab"/g) ?? []).length >= 4, 'home: What\'s Happening tabs missing');
  // Every LIVE badge in the new sections carries its check date, so the browser can drop it once the check is stale.
  const badges = [...h.matchAll(/<span class="live-badge[^"]*"([^>]*)>/g)];
  check(badges.length > 0 && badges.every((m) => /data-live-checked="\d{4}-\d\d-\d\d/.test(m[1])), 'home: LIVE badge without a check date');
  // No viewer or visitor counts, no weather, no unsupported player features.
  check(!/\b(viewers?|watching now|people watching|\d+(\.\d)?K watching|°C|°F|time-?lapse|snapshot)\b/i.test(text), 'home: viewer count, weather or unsupported player feature in the text');
  check(!/world'?s largest/i.test(text), 'home: "world\'s largest" claim');
  const allJson = `${DIST}cameras/all.json`;
  const rows = existsSync(allJson) ? JSON.parse(readFileSync(allJson, 'utf8')) : [];
  check(rows.length === cams.filter((c) => c.listed !== false).length, `cameras/all.json: ${rows.length} rows`);
  check(rows.every((r) => r.id && r.n && /^[\w-]{11}$/.test(r.y)), 'cameras/all.json: row without id, name or video id');
  // The Multi-Cam Wall picker searches other names and aliases too (src/scripts/cam-picker.ts).
  check(/klasztor/i.test(rows.find((r) => r.id === 'jasna-gora-klasztor-ojcow-paulinow')?.s ?? ''), 'cameras/all.json: Jasna Góra row lost its other names');
  // Multi-Cam Wall: one searchable picker per screen (combobox + listbox), no native select left.
  // Only the wall itself (the header has the site search combobox; GTM's noscript iframe is outside it).
  const mc = (page('/multi-cam/')?.h ?? '').match(/<ol[^>]*data-wall[\s\S]*?<\/ol>/)?.[0] ?? '';
  check((mc.match(/data-picker/g) ?? []).length === 4, 'multi-cam: not 4 camera pickers');
  check((mc.match(/role="combobox"/g) ?? []).length === 4 && (mc.match(/role="listbox"/g) ?? []).length === 4, 'multi-cam: picker roles missing');
  check((mc.match(/aria-haspopup="listbox"/g) ?? []).length === 4, 'multi-cam: picker buttons missing aria-haspopup');
  check(mc.includes('placeholder="Search camera, city or country..."'), 'multi-cam: search placeholder');
  check(!/<select[\s>]/.test(mc), 'multi-cam: native select still present');
  check(!/<iframe/.test(mc), 'multi-cam: a player is in the HTML before anyone presses play');
}

// 5. Intentionally excluded: noindex and never in a sitemap (utility and personal tool pages).
for (const path of ['/search/', '/multi-cam/', '/favorites/']) {
  const p = page(path);
  check(p && p.noindex, `${path}: should be noindex`);
  check(!inSitemap(path), `${path}: should not be in the sitemap`);
  check(p && p.h1 === 1, `${path}: ${p?.h1} H1 headings`);
}
check(/<meta name="robots" content="noindex/.test(readFileSync(`${DIST}404.html`, 'utf8')), '404.html: should be noindex');

// 6. Removed or unlisted cameras: no page (the host answers 404) and no links to them.
check(!existsSync(`${DIST}camera/no-such-camera/index.html`), 'a missing camera must not have a page');
for (const c of cams.filter((x) => !x.listed)) {
  check(!existsSync(`${DIST}camera/${c.id}/index.html`), `unlisted ${c.id}: page still generated`);
  check(!sitemap.includes(`/camera/${c.id}/`), `unlisted ${c.id}: still in the sitemap`);
}

// 7. Privacy policy: retention periods and the owner's name are published only once the owner has confirmed them
// (src/config.ts → PRIVACY.confirmed). Never a claimed setting nobody has checked.
{
  const cfg = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');
  const confirmed = /export const PRIVACY = \{[\s\S]*?confirmed:\s*true/.test(cfg);
  const pp = readFileSync(`${DIST}privacy-policy/index.html`, 'utf8');
  if (!confirmed) {
    check(!/keep emails for up to|keeps this user-level and event-level data for|The site is run by/.test(pp), 'privacy policy states retention or owner before PRIVACY.confirmed');
  }
  check(!/AdSense code is loaded on some pages/.test(pp), 'privacy policy still describes the old AdSense script verification');
}

if (fails.length) { console.error(fails.map((f) => `  ✗ ${f}`).join('\n')); console.error(`\nRoute tests failed: ${fails.length}`); process.exit(1); }
console.log(`Route tests passed: ${Object.keys(indexable).length} indexable route types, ${Object.keys(langs).length} languages, watch page, offline, homepage, host migration, excluded and removed cases.`);
