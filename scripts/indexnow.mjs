// IndexNow (Bing, Yandex, Seznam, Naver and other participating engines): report only URLs whose content really
// changed, and only once production serves the new version. Google does not use IndexNow; nothing here calls a Google API.
//
//   node scripts/indexnow.mjs --manifest out.json                 write a content manifest of dist/ (after npm run build)
//   node scripts/indexnow.mjs --changed --previous prev.json --write next.json [--dry-run] [--wait 900]
//        compare dist/ with the previous manifest, wait until the live site serves the changed pages, submit those,
//        and write the manifest to keep. A page that is not live yet keeps its previous hash, so the next run retries it.
//        No previous manifest = first run: record a baseline and submit nothing.
//   node scripts/indexnow.mjs --urls https://globelivecams.com/a/,... [--dry-run]   submit named URLs (manual use)
//
// "Changed" means what a reader or search engine sees changed: title, meta description, canonical, robots and the
// visible text of the page. Script, style and asset-hash differences alone never cause a submission.
// The key file public/<key>.txt must be live (it is public by design: IndexNow verifies ownership with it).
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Any unexpected error (unreadable dist, broken cached manifest, network) becomes a public annotation with its reason.
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => {
  console.error(e);
  if (process.env.GITHUB_ACTIONS) console.log(`::error::IndexNow script failed: ${String(e?.stack ?? e).split('\n').slice(0, 2).join(' ')}`);
  process.exit(1);
});

const ROOT = fileURLToPath(new URL('..', import.meta.url));
// Test-only overrides (scripts/test-indexnow.mjs): a temporary dist, a local stand-in for the live site (same paths, other
// origin) and a local IndexNow endpoint. Never set in CI or production.
const DIST = process.env.INDEXNOW_DIST ?? join(ROOT, 'dist');
const ENDPOINT = process.env.INDEXNOW_ENDPOINT ?? 'https://api.indexnow.org/indexnow';
const FETCH_ORIGIN = process.env.INDEXNOW_FETCH_ORIGIN;
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const DRY = args.includes('--dry-run');
const MAX_URLS = 10000; // IndexNow limit per request

const config = readFileSync(join(ROOT, 'src/config.ts'), 'utf8');
const SITE = config.match(/url: '([^']+)'/)?.[1];
const KEY = config.match(/indexNowKey: '([^']*)'/)?.[1];
if (!SITE || !KEY) { console.error('Set SITE.url and SITE.indexNowKey in src/config.ts first.'); process.exit(1); }
const HOST = new URL(SITE).host;
/** Where to fetch a site URL from: the site itself, or the test server. */
const fetchUrl = (u) => (FETCH_ORIGIN ? u.replace(SITE, FETCH_ORIGIN) : u);
/** Writes a manifest, creating its folder first: on a fresh runner (Actions cache miss) .cache/indexnow/ does not exist. */
const writeJson = (file, data) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(data)); };

// Bump when contentHash changes meaning: a manifest from another version is replaced by a new baseline (nothing is
// submitted), so a hashing change can never look like 1,300 changed pages.
export const HASH_VERSION = 2;
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const CHECK_DATE = new RegExp(`(\\b(?:check|checks|checked|updated)\\b[^.]{0,40}?)\\d{1,2} (?:${MONTHS}) \\d{4}`, 'gi');
/**
 * Dates of the daily stream check ("Live at our last check, 30 December 2026", "Most recent check: …", "checks between
 * … and …", "Last updated: …") change on almost every page each day. They are not new content, so they are left out of
 * the hash; a real status change ("Live" versus "Last check: offline") still changes it. Version 2 of the hash.
 */
export function withoutCheckDates(text) {
  for (let prev = ''; prev !== text;) { prev = text; text = text.replace(CHECK_DATE, '$1'); }
  return text;
}

/** The parts of a page that matter to a reader or a search engine, as one hash. Exported for the tests. */
export function contentHash(html) {
  const pick = (re) => html.match(re)?.[1]?.trim() ?? '';
  const title = pick(/<title>([\s\S]*?)<\/title>/i);
  const desc = pick(/<meta name="description" content="([^"]*)"/i);
  const canon = pick(/<link rel="canonical" href="([^"]*)"/i);
  const robots = pick(/<meta name="robots" content="([^"]*)"/i);
  let body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    // Cloudflare email obfuscation rewrites addresses on the live site; never count it as a change.
    .replace(/\[email(&#160;|\s)*protected\]/gi, '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '')
    .replace(/&[#\w]+;/g, ' ').replace(/\s+/g, ' ').trim();
  body = withoutCheckDates(body);
  return createHash('sha256').update([title, desc, canon, robots, body].join('\u0000')).digest('hex').slice(0, 20);
}

// Every URL the sitemaps list, with its built page.
function manifestFromDist() {
  const locs = (file) => [...readFileSync(join(DIST, file), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const urls = [...new Set(locs('sitemap.xml').flatMap((u) => locs(new URL(u).pathname.slice(1))))];
  const pages = {};
  for (const u of urls) {
    const path = new URL(u).pathname;
    const file = join(DIST, path.endsWith('/') ? path + 'index.html' : path);
    if (existsSync(file) && statSync(file).isFile()) pages[u] = contentHash(readFileSync(file, 'utf8'));
  }
  return { site: SITE, hashVersion: HASH_VERSION, builtAt: new Date().toISOString(), pages };
}

async function submit(urlList) {
  if (!urlList.length) { console.log('IndexNow: nothing to submit.'); return; }
  const list = urlList.slice(0, MAX_URLS);
  if (DRY) { console.log(`Dry run: would submit ${list.length} URL(s):`); list.forEach((u) => console.log('  ' + u)); return; }
  const keyLocation = `${SITE}/${KEY}.txt`;
  // Failures are printed as ::error:: annotations too: a run's log needs a login, its annotations are public.
  const fail = (msg) => { console.error(msg); if (process.env.GITHUB_ACTIONS) console.log(`::error::${msg.replace(/\r?\n/g, ' ')}`); process.exit(1); };
  const keyCheck = await fetch(fetchUrl(keyLocation), { headers: { 'User-Agent': 'globelivecams-indexnow/1.0' } }).catch((e) => ({ ok: false, status: `network error (${e.cause?.code ?? e.message})`, text: async () => '' }));
  const keyText = keyCheck.ok ? (await keyCheck.text()).trim() : '';
  if (!keyCheck.ok || keyText !== KEY) fail(`IndexNow key file ${keyLocation} answered ${keyCheck.status}${keyCheck.ok ? ' with other content' : ''}. Nothing submitted.`);
  const res = await fetch(ENDPOINT, {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation, urlList: list }),
  }).catch((e) => fail(`IndexNow API not reachable: ${e.cause?.code ?? e.message}`));
  // 200 = received, 202 = received, key validation pending. Neither means the URLs will be crawled or indexed.
  console.log(`IndexNow answered ${res.status} ${res.statusText} for ${list.length} URL(s).`);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `IndexNow: ${res.status} for ${list.length} changed URL(s).\n\n${list.map((u) => `- ${u}`).join('\n')}\n`, { flag: 'a' });
  // 400 bad request, 403 key not valid, 422 URLs not of this host, 429 too many requests (documented by indexnow.org).
  if (res.status >= 400) fail(`IndexNow answered ${res.status} ${res.statusText} for ${list.length} URL(s): ${(await res.text().catch(() => '')).slice(0, 300)}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function liveHash(url) {
  try {
    const r = await fetch(fetchUrl(url), { headers: { 'User-Agent': 'globelivecams-indexnow/1.0', 'Cache-Control': 'no-cache' }, redirect: 'manual' });
    return r.status === 200 ? contentHash(await r.text()) : `status ${r.status}`;
  } catch { return 'error'; }
}

if (args.includes('--manifest')) {
  const m = manifestFromDist();
  writeJson(opt('--manifest'), m);
  console.log(`Manifest: ${Object.keys(m.pages).length} URLs.`);
} else if (args.includes('--changed')) {
  const next = manifestFromDist();
  const prevFile = opt('--previous');
  // A missing manifest (first run, or an Actions cache miss) or an unreadable one means: record a baseline, submit nothing.
  let prev = null;
  if (prevFile && existsSync(prevFile)) {
    try { prev = JSON.parse(readFileSync(prevFile, 'utf8')); if (!prev?.pages || typeof prev.pages !== 'object') throw new Error('no pages'); }
    catch (e) { prev = null; console.log(`::warning::Previous IndexNow manifest ${prevFile} is unreadable (${e.message}); recording a new baseline.`); }
    if (prev && prev.hashVersion !== HASH_VERSION) { console.log(`Previous manifest uses hash version ${prev.hashVersion ?? 1}, this is ${HASH_VERSION}: recording a new baseline.`); prev = null; }
  }
  const out = opt('--write');
  if (!prev) {
    if (out) writeJson(out, next);
    console.log(`No previous manifest: baseline of ${Object.keys(next.pages).length} URLs recorded, nothing submitted.`);
    process.exit(0);
  }
  const changed = Object.keys(next.pages).filter((u) => prev.pages[u] !== next.pages[u]);
  const removed = Object.keys(prev.pages).filter((u) => !(u in next.pages));
  console.log(`${changed.length} changed or new, ${removed.length} removed, ${Object.keys(next.pages).length - changed.length} unchanged.`);
  // Wait for the deploy: submit a changed page only when the live site serves exactly the new content.
  const waitSec = Number(opt('--wait') ?? 900);
  const pending = new Set(changed), ready = [];
  const deadline = Date.now() + waitSec * 1000;
  while (pending.size && !DRY) {
    for (const u of [...pending].slice(0, 200)) if ((await liveHash(u)) === next.pages[u]) { pending.delete(u); ready.push(u); }
    if (!pending.size || Date.now() > deadline) break;
    await sleep(30000);
  }
  // A removed URL is reported only once the live site no longer serves it (404 or 410, or a redirect).
  const gone = [];
  for (const u of DRY ? [] : removed) if (/^status (30[178]|404|410)$/.test(await liveHash(u))) gone.push(u);
  const toSend = DRY ? [...changed, ...removed] : [...ready, ...gone];
  if (pending.size && !DRY) console.log(`${pending.size} changed page(s) not live yet; kept for the next run.`);
  await submit(toSend);
  if (out && !DRY) {
    // Keep the old hash for anything not yet live or not yet gone, so it is retried, and never resubmit the rest.
    const keep = { ...next, pages: { ...next.pages } };
    for (const u of pending) keep.pages[u] = prev.pages[u];
    for (const u of removed) if (!gone.includes(u)) keep.pages[u] = prev.pages[u];
    for (const u of Object.keys(keep.pages)) if (keep.pages[u] === undefined) delete keep.pages[u];
    // Reached only after a successful submission (submit exits on any failure), so a failed run never replaces the
    // baseline: the workflow's later steps that save it do not run either.
    writeJson(out, keep);
  }
} else if (args.includes('--urls')) {
  const list = opt('--urls').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.some((u) => new URL(u).host !== HOST)) { console.error(`Only ${HOST} URLs can be submitted.`); process.exit(1); }
  await submit(list);
} else {
  console.log('Usage: --manifest <file> | --changed --previous <file> --write <file> [--dry-run] | --urls <a,b> [--dry-run]');
  console.log('Whole-site submission was removed on purpose: IndexNow is for changed URLs only.');
  process.exit(2);
}
