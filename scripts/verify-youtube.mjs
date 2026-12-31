// Checks every camera's YouTube stream and keeps a review queue of the ones that need attention.
//   npm run verify:youtube                      -> report only, changes nothing
//   npm run verify:youtube -- --write           -> also updates cameras.json and docs/cameras/review-queue.json
//   npm run verify:youtube -- --only GR,some-id -> only these country codes or camera ids
//   --accept-safe-replacements                  -> with --write, apply a replacement stream only when it passes every
//                                                  rule in decideReplacement (scripts/lib/youtube-check.mjs); others
//                                                  go to the review queue with their evidence. Off by default.
//
// With YOUTUBE_API_KEY set (a server key, never the site's browser key) it uses the official YouTube Data API: 50 cameras
// per request, 1 quota unit each, so a full check costs about 16 of the 10,000 free units a day. Without a key it reads
// the public watch page and oEmbed, one camera at a time with a pause, retries with backoff, and stops if YouTube keeps
// refusing requests. A refused, rate-limited or unclear check never changes a camera: it keeps its last result and date.
//
// It never sets verificationStatus or locationVerified and never removes a camera: a person decides.
// Env: CAMERAS_FILE, REVIEW_QUEUE_FILE (paths, for tests), CHECK_PAUSE_MS, CHECK_SUMMARY_FILE (JSON summary output).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWithRetry, classifyWatchPage, decideReplacement, recordedTitle, looksSuspicious } from './lib/youtube-check.mjs';

const FILE = process.env.CAMERAS_FILE ?? fileURLToPath(new URL('../src/data/cameras.json', import.meta.url));
const QUEUE = process.env.REVIEW_QUEUE_FILE ?? fileURLToPath(new URL('../docs/cameras/review-queue.json', import.meta.url));
const args = process.argv.slice(2);
const write = args.includes('--write');
const acceptSafe = write && args.includes('--accept-safe-replacements');
const only = args.includes('--only') ? (args[args.indexOf('--only') + 1] ?? '').split(',') : null;
const KEY = process.env.YOUTUBE_API_KEY ?? '';
const PAUSE_MS = Number(process.env.CHECK_PAUSE_MS ?? 1200);
const today = new Date().toISOString().slice(0, 10);
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; camera-directory-checker/1.0)', 'Accept-Language': 'en' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (u) => fetchWithRetry(u, { headers: UA });

const all = JSON.parse(readFileSync(FILE, 'utf8'));
const cameras = all.filter((c) => !only || only.includes(c.countryCode) || only.includes(c.id));
const queue = existsSync(QUEUE) ? JSON.parse(readFileSync(QUEUE, 'utf8')) : [];
const CITIES = JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/cities.json', import.meta.url)), 'utf8'));

const apiErrors = new Set();
async function checkWithApi(list) {
  const out = new Map();
  for (let i = 0; i < list.length; i += 50) {
    const part = list.slice(i, i + 50);
    const g = await get(`https://www.googleapis.com/youtube/v3/videos?part=snippet,status,contentDetails,liveStreamingDetails&maxResults=50&id=${part.map((c) => c.youtubeVideoId).join(',')}&key=${KEY}`);
    if (!g.ok || !g.res.ok) {
      // Quota, key or network trouble: these cameras stay unchecked, with their last result.
      const body = g.ok ? await g.res.text() : '';
      const why = g.ok ? `YouTube Data API answered ${g.res.status}: ${body.match(/"message": "([^"]+)"/)?.[1] ?? ''}${body.match(/"reason": "([^"]+)"/) ? ` (reason ${body.match(/"reason": "([^"]+)"/)[1]})` : ''}` : g.why;
      // In GitHub Actions, show the API's own reason as a run annotation (readable without opening the log). The
      // message and reason never contain the key; the request URL, which does, is not printed.
      if (process.env.GITHUB_ACTIONS && !apiErrors.has(why)) { apiErrors.add(why); console.log(`::error::${why.replace(/[\r\n]+/g, ' ')}`); }
      for (const c of part) out.set(c.id, { state: 'unknown', blocked: true, rateLimited: g.rateLimited || g.res?.status === 403, why });
      continue;
    }
    const found = new Map((await g.res.json()).items.map((v) => [v.id, v]));
    for (const c of part) {
      const v = found.get(c.youtubeVideoId);
      if (!v) { out.set(c.id, { state: 'removed', why: 'not returned by the API (deleted or private)' }); continue; }
      const region = v.contentDetails?.regionRestriction;
      const live = v.snippet.liveBroadcastContent;
      out.set(c.id, {
        state: v.status?.privacyStatus === 'private' ? 'removed' : live === 'live' ? 'live' : live === 'upcoming' ? 'scheduled' : 'offline',
        embeddable: v.status?.embeddable, channelId: v.snippet.channelId, title: v.snippet.title, description: v.snippet.description,
        liveStart: live === 'live' ? v.liveStreamingDetails?.actualStartTime : undefined, uploadDate: v.snippet.publishedAt,
        geo: region ? (region.allowed ? `only in ${region.allowed.length} countries` : `blocked in ${region.blocked.length} countries`) : null,
      });
    }
  }
  return out;
}

async function checkVideo(videoId) {
  const watch = `https://www.youtube.com/watch?v=${videoId}`;
  const o = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`);
  if (!o.ok) return { state: 'unknown', blocked: true, rateLimited: o.rateLimited, why: `oEmbed: ${o.why}` };
  const oembedStatus = o.res.status;
  const oembedTitle = oembedStatus === 200 ? (await o.res.json().catch(() => ({}))).title : undefined;
  if (oembedStatus === 404 || oembedStatus === 400) return classifyWatchPage({ oembedStatus });
  const w = await get(`${watch}&hl=en`);
  if (!w.ok) return { state: 'unknown', blocked: true, rateLimited: w.rateLimited, why: `watch page: ${w.why}` };
  return classifyWatchPage({ oembedStatus, oembedTitle, watchStatus: w.res.status, page: await w.res.text() });
}

const words = (s) => new Set(String(s ?? '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []);
/** Streams often restart under a new video id. Looks at the owner's public streams tab for live streams with a similar title. */
async function findCandidate(cam, title) {
  if (!cam.channelId) return null;
  const g = await get(`https://www.youtube.com/channel/${cam.channelId}/streams`);
  if (!g.ok || !g.res.ok) return null;
  const data = (await g.res.text()).match(/var ytInitialData = (\{.*?\});<\/script>/s)?.[1];
  if (!data) return null;
  const live = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    const v = o.lockupViewModel ?? o.videoRenderer;
    if (v && /"(?:text|label|style)":"LIVE"/.test(JSON.stringify(v))) live.push({ id: v.contentId ?? v.videoId, title: v.metadata?.lockupMetadataViewModel?.title?.content ?? v.title?.runs?.[0]?.text ?? '' });
    for (const k in o) walk(o[k]);
  })(JSON.parse(data));
  const want = words(`${title ?? ''} ${cam.name}`), used = new Set(all.map((c) => c.youtubeVideoId));
  const best = live.filter((x) => x.id && !used.has(x.id)).map((x) => ({ ...x, score: [...words(x.title)].filter((w) => want.has(w)).length })).sort((a, b) => b.score - a.score)[0];
  return best?.score ? best.id : null;
}

// ---- Checks that need no network ----
const problems = new Map(); // camera id -> { problem, detail, suggestion }
const firstWith = new Map();
for (const c of all) {
  if (!/^[\w-]{11}$/.test(c.youtubeVideoId ?? '')) problems.set(c.id, { problem: 'invalid video id', detail: c.youtubeVideoId });
  else if (firstWith.has(c.youtubeVideoId)) problems.set(c.id, { problem: 'duplicate stream', detail: `same video as ${firstWith.get(c.youtubeVideoId)}` });
  else firstWith.set(c.youtubeVideoId, c.id);
  if (!/^https:\/\/\S+$/.test(c.sourceUrl ?? '')) problems.set(c.id, { problem: 'invalid source URL', detail: c.sourceUrl });
}

// ---- Ask YouTube ----
console.log(`Checking ${cameras.length} cameras with ${KEY ? 'the YouTube Data API' : 'public pages'}${write ? '' : ' (report only)'}...`);
const results = KEY ? await checkWithApi(cameras) : new Map();
let stoppedEarly = false;
if (!KEY) {
  let refused = 0;
  for (const c of cameras) {
    let r;
    try { r = await checkVideo(c.youtubeVideoId); } catch (e) { r = { state: 'unknown', blocked: true, why: String(e.cause?.code ?? e.message) }; }
    results.set(c.id, r);
    refused = r.blocked ? refused + 1 : 0;
    if (refused >= 5) { stoppedEarly = true; console.warn(`YouTube refused 5 requests in a row (${r.why}). Stopped; the remaining cameras keep their last status.`); break; }
    await sleep(refused ? PAUSE_MS * 4 * refused : PAUSE_MS);
  }
}

const checked = cameras.filter((c) => results.has(c.id) && results.get(c.id).state !== 'unknown');
const unknown = cameras.filter((c) => !checked.includes(c));
const failing = checked.filter((c) => results.get(c.id).state !== 'live');
const turnedOff = failing.filter((c) => c.availabilityStatus === 'live');
const suspicious = looksSuspicious(checked.length, turnedOff.length);

const accepted = [];
const used = new Set(all.map((c) => c.youtubeVideoId));
for (const c of checked) {
  const r = results.get(c.id);
  const found = r.state === 'removed' ? { problem: 'video removed or private', detail: r.why }
    : r.embeddable === false ? { problem: 'embedding disabled' }
    : r.state === 'offline' ? { problem: 'offline' }
    : r.state === 'scheduled' ? { problem: 'scheduled, not started' }
    : r.geo ? { problem: 'geo-restricted', detail: r.geo } : null;
  if (!found) continue;
  if (['removed', 'offline'].includes(r.state) && !suspicious) {
    try {
      const candId = await findCandidate(c, r.title ?? recordedTitle(c));
      await sleep(PAUSE_MS);
      if (candId) {
        const cand = { youtubeVideoId: candId, ...(await checkVideo(candId)) };
        await sleep(PAUSE_MS);
        const city = CITIES.find((x) => x.countryCode === c.countryCode && x.slug === c.citySlug);
        const otherPlaces = CITIES.filter((x) => x.countryCode === c.countryCode && x !== city).map((x) => x.name);
        const d = decideReplacement(c, cand, { usedIds: used, place: city ? [city.name] : [], otherPlaces });
        const evidence = { previousVideoId: c.youtubeVideoId, candidateVideoId: candId, candidateTitle: cand.title ?? null, recordedTitle: recordedTitle(c), candidateChannelId: cand.channelId ?? null, candidateState: cand.state, candidateEmbeddable: cand.embeddable ?? null, checkedAt: new Date().toISOString() };
        if (d.decision === 'accept' && acceptSafe) { accepted.push({ c, cand, evidence, reasons: d.reasons }); used.add(candId); continue; }
        if (d.decision !== 'reject') found.suggestion = { youtubeVideoId: candId, title: cand.title, decision: d.decision, reasons: d.reasons, evidence };
      }
    } catch { /* no suggestion */ }
  }
  if (!problems.has(c.id)) problems.set(c.id, found);
}

for (const [id, p] of problems) console.log(`  ${id}: ${p.problem}${p.detail ? ` (${p.detail})` : ''}${p.suggestion ? ` -> ${p.suggestion.decision}: ${p.suggestion.youtubeVideoId} "${p.suggestion.title}" (${p.suggestion.reasons.join('; ')})` : ''}`);
for (const a of accepted) console.log(`  ${a.c.id}: replacement accepted ${a.evidence.previousVideoId} -> ${a.cand.youtubeVideoId} (${a.reasons.join('; ')})`);
const rateLimited = unknown.filter((c) => results.get(c.id)?.rateLimited).length;
console.log(`${checked.length} checked, ${checked.length - failing.length} live, ${failing.length} not live, ${unknown.length} could not be checked (${rateLimited} rate-limited), ${problems.size} need attention, ${accepted.length} replacements accepted.`);

const summary = { date: today, mode: KEY ? 'api' : 'public-pages', cameras: cameras.length, checked: checked.length, live: checked.length - failing.length, notLive: failing.length, newlyOff: turnedOff.length, unchecked: unknown.length, rateLimited, stoppedEarly, suspicious, replacementsAccepted: accepted.map((a) => ({ id: a.c.id, ...a.evidence })), written: false };

if (suspicious) {
  console.error(`${turnedOff.length} of ${checked.length} cameras look newly offline. That points to a blocked or changed check, so nothing was written.`);
  process.exitCode = 1;
} else if (write) {
  for (const c of checked) {
    const r = results.get(c.id);
    const before = `${c.availabilityStatus}|${c.embeddingPermission}`;
    if (r.embeddable === true) c.embeddingPermission = 'allowed';
    if (r.embeddable === false) c.embeddingPermission = 'not-allowed';
    c.availabilityStatus = r.state === 'live' ? 'live' : 'offline';
    if (r.state === 'live' && r.liveStart) c.liveStartDate = r.liveStart;
    if (r.state === 'live' && r.title) c.streamTitle = r.title; // evidence for matching a future restart
    if (r.uploadDate && !c.uploadDate) c.uploadDate = r.uploadDate;
    if (r.channelId) c.channelId = r.channelId;
    c.lastChecked = today;
    // Only a real change moves the sitemap date; a routine check that confirms the same status does not.
    if (`${c.availabilityStatus}|${c.embeddingPermission}` !== before) c.statusChangedAt = today;
  }
  for (const { c, cand, evidence } of accepted) {
    // A reviewed page cites the owner's stream first; keep that citation on the live stream.
    if (c.sources?.[0]?.url === c.sourceUrl) c.sources[0].url = `https://www.youtube.com/watch?v=${cand.youtubeVideoId}`;
    Object.assign(c, {
      youtubeVideoId: cand.youtubeVideoId, sourceUrl: `https://www.youtube.com/watch?v=${cand.youtubeVideoId}`,
      ...(cand.uploadDate ? { uploadDate: cand.uploadDate } : {}), ...(cand.liveStart ? { liveStartDate: cand.liveStart } : {}),
      availabilityStatus: 'live', embeddingPermission: 'allowed', streamTitle: cand.title, lastChecked: today, statusChangedAt: today,
      notes: `Stream replaced ${today} automatically: ${evidence.previousVideoId} ended; the same channel (${c.channelId}) is live as ${cand.youtubeVideoId} with the identical owner title "${cand.title}", embedding allowed, worldwide, no reuse ban. ` + (c.notes ?? ''),
    });
  }
  writeFileSync(FILE, JSON.stringify(all, null, 2) + '\n');
  // The queue keeps the first date of a problem; a camera leaves it when a check finds nothing wrong.
  const before = new Map(queue.map((q) => [q.id, q]));
  const seen = new Set([...checked.map((c) => c.id), ...problems.keys()]);
  const next = [
    ...queue.filter((q) => !seen.has(q.id) && all.some((c) => c.id === q.id)),
    ...[...problems].map(([id, p]) => {
      const c = all.find((x) => x.id === id), old = before.get(id), since = old?.problem === p.problem ? old.since : today;
      const days = Math.round((Date.parse(today) - Date.parse(since)) / 864e5);
      return { id, name: c.name, countryCode: c.countryCode, sourceUrl: c.sourceUrl, ...p, since, lastSeen: today, action: p.suggestion ? 'review the suggested stream (same view?) and replace the video id by hand' : days >= 14 ? 'replace or unlist (broken for 14 days or more)' : 'wait and re-check' };
    }),
  ].sort((a, b) => a.since.localeCompare(b.since) || a.id.localeCompare(b.id));
  mkdirSync(dirname(QUEUE), { recursive: true });
  writeFileSync(QUEUE, JSON.stringify(next, null, 2) + '\n');
  summary.written = true; summary.queue = next.length;
  console.log(`Updated ${FILE.replace(/\\/g, '/').split('/').slice(-2).join('/')} and the review queue (${next.length} in the queue).`);
}
if (process.env.CHECK_SUMMARY_FILE) writeFileSync(process.env.CHECK_SUMMARY_FILE, JSON.stringify(summary, null, 2) + '\n');
