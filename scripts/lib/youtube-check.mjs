// Pure decision rules for the stream checker (scripts/verify-youtube.mjs), kept apart so they can be tested with
// fixtures (scripts/test-camera-check.mjs) without calling YouTube.
//
// States: live | offline | scheduled | removed | unknown.
// `unknown` never changes stored data: it covers rate limits, network errors, bot checks and anything unclear, so the
// last confirmed result (with its date) stays in place and the site's 7-day freshness rule decides what to show.

/** Fetch with timeout, retries and exponential backoff for network errors, 429 and 5xx. `fetchFn` is injectable. */
export async function fetchWithRetry(url, { fetchFn = fetch, headers = {}, tries = 3, timeoutMs = 25000, baseDelayMs = 2000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetchFn(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (r.status !== 429 && r.status < 500) return { ok: true, res: r };
      last = { ok: false, status: r.status, rateLimited: r.status === 429, why: `HTTP ${r.status}` };
      const retryAfter = Number(r.headers?.get?.('retry-after'));
      if (i < tries - 1) await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 120) * 1000 : baseDelayMs * 2 ** i);
    } catch (e) {
      last = { ok: false, status: 0, rateLimited: false, why: String(e.cause?.code ?? e.name ?? e.message) };
      if (i < tries - 1) await sleep(baseDelayMs * 2 ** i);
    }
  }
  return last;
}

const json = (s) => { try { return JSON.parse(`"${s}"`); } catch { return s; } };

/**
 * Classify one video from its oEmbed status/title and its public watch page.
 * `blocked: true` marks results that say nothing about the camera (refusals, rate limits, missing data).
 */
export function classifyWatchPage({ oembedStatus, oembedTitle, watchStatus, page }) {
  if (oembedStatus === 404 || oembedStatus === 400) return { state: 'removed', why: `oEmbed ${oembedStatus}: video deleted or unavailable` };
  if (oembedStatus === 429) return { state: 'unknown', blocked: true, rateLimited: true, why: 'oEmbed rate limited (429)' };
  if (![200, 401, 403].includes(oembedStatus)) return { state: 'unknown', blocked: true, why: `oEmbed answered ${oembedStatus}` };
  if (watchStatus === 429) return { state: 'unknown', blocked: true, rateLimited: true, why: 'watch page rate limited (429)' };
  const status = page?.match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1];
  // A private video answers LOGIN_REQUIRED too, but says so; oEmbed also refuses it.
  if (status === 'LOGIN_REQUIRED' && oembedStatus !== 200 && /"playabilityStatus":\{"status":"LOGIN_REQUIRED","reason":"(?:This video is private|Private video)"/.test(page)) return { state: 'removed', why: 'private video' };
  // Any other LOGIN_REQUIRED (sign-in / bot check) or no status at all means YouTube refused us; it says nothing about the camera.
  if (watchStatus !== 200 || !status || status === 'LOGIN_REQUIRED') return { state: 'unknown', blocked: true, why: `watch page: ${status ?? watchStatus}` };
  if (status === 'ERROR') return { state: 'removed', why: 'watch page: video unavailable' };
  const regions = page.match(/"availableCountries":\[([^\]]*)\]/)?.[1];
  const n = regions ? regions.split(',').length : null;
  const live = /"isLiveNow":true/.test(page);
  return {
    // Only a broadcast that is on air now counts as live; a recording or replay of a past stream is offline.
    state: live ? 'live' : status === 'LIVE_STREAM_OFFLINE' && /"isUpcoming":true/.test(page) ? 'scheduled' : 'offline',
    embeddable: oembedStatus === 200 && !/"playableInEmbed":false/.test(page),
    title: oembedTitle ?? json(page.match(/"title":"((?:[^"\\]|\\.)*)","lengthSeconds"/)?.[1] ?? '') ?? undefined,
    channelId: page.match(/"channelId":"(UC[\w-]{22})"/)?.[1],
    liveStart: live ? page.match(/"startTimestamp":"([^"]+)"/)?.[1] : undefined,
    uploadDate: page.match(/"uploadDate":"([^"]+)"/)?.[1],
    countries: n,
    geo: n && n < 200 ? `only in ${n} countries` : null,
    description: json(page.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)?.[1] ?? ''),
  };
}

/** Words in a description that forbid reuse, embedding or re-streaming (English, Japanese, Italian, French, Spanish, German). */
const BAN = /(re-?stream|re-?upload|rebroadcast|redistribut|do not embed|embedding (?:is )?(?:not allowed|prohibited)|not (?:be )?allowed to (?:use|share|embed)|prohibited|forbidden|without (?:our |prior )?(?:written )?permission|無断|転載|禁止|vietat|interdit|prohibid|verboten)/i;
export const reuseBan = (text) => String(text ?? '').match(BAN)?.[0] ?? null;

const norm = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
/** The owner's stream title recorded for this camera: the streamTitle field, else the note "Owner's title: "..."". */
export const recordedTitle = (cam) => cam.streamTitle ?? cam.notes?.match(/Owner's title: "([^"]+)"|YouTube title is "([^"]+)"/)?.slice(1).find(Boolean) ?? null;

const mentions = (text, name) => {
  const t = norm(text), n = norm(name);
  if (!n) return false;
  // Latin names as whole words (so "Nara" does not match "Narita"); other scripts as plain substrings.
  return /^[\p{Script=Latin}\d\s'’.-]+$/u.test(n) ? new RegExp(`(^|[^\\p{L}\\d])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\d])`, 'u').test(t) : t.includes(n);
};
/**
 * Location evidence in a candidate's title and description. `place` = the camera's own city name(s); `otherPlaces` =
 * other listed city names (same country). Returns { own, conflict } where conflict names another place found where
 * it contradicts the camera (in the title, or in a description that never names the camera's place).
 */
export function locationEvidence(cand, place = [], otherPlaces = []) {
  const title = cand?.title ?? '', desc = cand?.description ?? '';
  const ownTitle = place.some((p) => mentions(title, p)), ownDesc = place.some((p) => mentions(desc, p));
  const others = otherPlaces.filter((o) => !place.some((p) => norm(p) === norm(o) || mentions(p, o)));
  const conflict = others.find((o) => mentions(title, o)) ?? (!ownDesc ? others.find((o) => mentions(desc, o)) : undefined) ?? null;
  return { own: ownTitle || ownDesc, conflict };
}

/**
 * Decide on a replacement stream for a camera whose video ended. Returns accept | review | reject with reasons.
 * Accept needs ALL of: same channel id, live now, embeddable, available worldwide (≥ 200 countries), no reuse ban,
 * not already used by another camera, a title identical (ignoring spacing/case) to the title recorded for this
 * camera, AND location evidence: the candidate names the camera's own place and names no other listed place in a
 * conflicting way. The same channel and title alone are never enough. Anything plausible but not proven goes to review.
 * Applying an accepted candidate is still off unless --accept-safe-replacements is passed.
 */
export function decideReplacement(cam, cand, { usedIds = new Set(), oldTitle = recordedTitle(cam), place = [], otherPlaces = [] } = {}) {
  const reasons = [];
  if (!cand || !cand.youtubeVideoId) return { decision: 'reject', reasons: ['no candidate'] };
  if (usedIds.has(cand.youtubeVideoId)) return { decision: 'reject', reasons: ['video already used by another camera'] };
  if (!cam.channelId || cand.channelId !== cam.channelId) return { decision: 'reject', reasons: ['different or unknown channel'] };
  if (cand.state !== 'live') return { decision: 'reject', reasons: [`not live now (${cand.state}); recordings are never accepted as live`] };
  if (cand.embeddable !== true) return { decision: 'reject', reasons: ['embedding not allowed'] };
  const ban = reuseBan(cand.description);
  if (ban) return { decision: 'reject', reasons: [`description restricts reuse ("${ban}")`] };
  if (cand.geo) reasons.push(`geo-restricted: ${cand.geo}`);
  if (!oldTitle) reasons.push('no recorded owner title to compare');
  else if (norm(cand.title) !== norm(oldTitle)) reasons.push(`title differs: "${cand.title}" vs recorded "${oldTitle}"`);
  const loc = locationEvidence(cand, place, otherPlaces);
  if (loc.conflict) reasons.push(`conflicting location: the candidate names "${loc.conflict}", not this camera's place`);
  if (!loc.own) reasons.push(`no location evidence: the candidate never names ${place.length ? `"${place.join('" / "')}"` : "the camera's place"}`);
  return reasons.length ? { decision: 'review', reasons } : { decision: 'accept', reasons: ['same channel, identical owner title, names the same place, live, embeddable, worldwide, no reuse ban'] };
}

/** Guard against a broken check: too many working cameras "failing" at once means the check is wrong. */
export const looksSuspicious = (checked, turnedOff, share = 0.35) => checked >= 20 && turnedOff > checked * share;
