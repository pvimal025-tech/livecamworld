/**
 * Content-quality criteria for camera pages: the project's own editorial standard, not a Google threshold (Google
 * publishes none). One module, used by the ad rules (src/lib/ads.ts), the build checks (scripts/test-dist.mjs) and the
 * inventory audit (scripts/classify-inventory.mjs), so all three always agree.
 *
 * The criteria are about evidence, not quantity:
 *  - the text was reviewed by the editorial process (editorialReviewedAt);
 *  - the camera's own position was verified, not only its city;
 *  - no open blocker that a person must resolve (docs/cameras/human-review.json);
 *  - the facts rest on more than the stream owner's YouTube description: either two independent websites, or one
 *    authoritative primary source (a government body, the official tourism body, or the operator of the place shown);
 *  - the page names at least one specific thing a visitor can see (a landmark or feature, not only "weather");
 *  - the text is not largely a copy of another page for a nearby view from the same channel;
 *  - the description is not near-empty (a guard, not a quality measure).
 * Viewing tips are not required: a tip is published only when a source supports it, and requiring one would reward
 * invented advice.
 * No dependency: plain data in, plain data out (also runs under Node for the scripts).
 */
export interface QualityCamera {
  id: string; description: string; whatYouCanSee: string[]; viewingTips?: string[]; sources?: { title: string; url: string }[];
  channelId?: string; citySlug: string | null; category: string; latitude?: number | null; longitude?: number | null;
  editorialReviewedAt?: string | null; locationVerified?: boolean; listed?: boolean;
}

/**
 * Single sources accepted as authoritative primary sources, each checked by hand when it was cited (reason given).
 * Government domains are recognised by suffix below and need no entry.
 */
export const AUTHORITATIVE_HOSTS: Record<string, string> = {
  'thekotel.org': 'Western Wall Heritage Foundation, which administers the site',
  'towerbridge.org.uk': 'Tower Bridge, the operator of the bridge',
  'vcm.org.in': 'Vrindavan Chandrodaya Mandir, the operator of the temple project',
  'whc.unesco.org': 'UNESCO World Heritage Centre',
  'japan.travel': 'Japan National Tourism Organization',
  'ja.kyoto.travel': 'Kyoto City official tourism site',
  'sapporo.travel': 'Sapporo official tourism site',
  'kachimai.jp': 'Tokachi tourism federation',
  'fujisawa-kanko.jp': 'Fujisawa City tourism association',
  'yamanashi-kankou.jp': 'Yamanashi Prefecture tourism organisation',
  'go-nagano.net': 'Nagano Prefecture official tourism site',
  'discover-nagasaki.com': 'Nagasaki City official tourism site',
  'mice.okinawastory.jp': 'Okinawa Convention & Visitors Bureau',
  'turismoroma.it': 'Rome official tourism site',
  'muenchen.de': 'City of Munich official portal',
  'portauthoritynsw.com.au': 'Port Authority of New South Wales, which runs Sydney Harbour',
  'thecanadianencyclopedia.ca': 'The Canadian Encyclopedia (Historica Canada), an edited national reference',
};
const GOVERNMENT = /(^|\.)(gov|gov\.[a-z]{2}|go\.jp|lg\.jp|gouv\.fr|gc\.ca|govt\.nz|admin\.ch|europa\.eu)$|(^|\.)nps\.gov$|(^|\.)parks\.ca\.gov$/;

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isYouTube = (h: string) => /(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(h);

/** Distinct websites other than YouTube among a camera's sources. */
export const sourceHosts = (c: QualityCamera) => [...new Set((c.sources ?? []).map((s) => host(s.url)).filter((h) => h && !isYouTube(h)))];
export const isAuthoritativeHost = (h: string) => GOVERNMENT.test(h) || h in AUTHORITATIVE_HOSTS;

/** How well the page's facts are sourced beyond the owner's own stream. */
export function sourceEvidence(c: QualityCamera): 'independent' | 'authoritative-primary' | 'single' | 'none' {
  const hs = sourceHosts(c);
  if (hs.length >= 2) return 'independent';
  if (hs.length === 1) return isAuthoritativeHost(hs[0]) ? 'authoritative-primary' : 'single';
  return 'none';
}

/**
 * "What you can see" items that are more than a stock phrase that would fit any webcam ("Weather", "Snow conditions",
 * "Visitors"). Read with the page, an item such as "Trains on the sea wall" is specific even without a proper name, so
 * the test only rejects lists made entirely of stock phrases.
 */
const STOCK = new Set(['weather', 'the weather', 'local weather', 'weather conditions', 'mountain weather', 'sky', 'skies', 'the sky',
  'clouds', 'light', 'sunset', 'sunsets', 'sunrise', 'day and night', 'snow', 'snow conditions', 'snowfall', 'traffic', 'road traffic',
  'people', 'visitors', 'tourists', 'walkers', 'pedestrians', 'crowds', 'street life', 'skiers', 'skiers and snowboarders', 'surf', 'waves',
  'the sea', 'sea', 'beach', 'the beach', 'boats', 'aircraft', 'planes', 'trains', 'cars', 'wildlife', 'birds', 'animals', 'the view',
  'city lights', 'the city', 'the skyline', 'skyline']);
export const specificObservations = (c: QualityCamera) =>
  c.whatYouCanSee.filter((s) => !STOCK.has(s.trim().toLowerCase().replace(/[.!]$/, '')));

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const NEAR_EMPTY_WORDS = 40;

const distance = (a: QualityCamera, b: QualityCamera) => {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (b.latitude! - a.latitude!) * r, dLon = (b.longitude! - a.longitude!) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude! * r) * Math.cos(b.latitude! * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const wordSet = (c: QualityCamera) => new Set(`${c.description} ${c.whatYouCanSee.join(' ')}`.toLowerCase().match(/[a-z\u00c0-\u024f]{3,}/g) ?? []);

/**
 * Pages whose text largely repeats another page for a nearby view from the same channel (same city and category, within
 * 150 m, word-set Jaccard >= 0.5). Distinct streams, so not duplicates; the second page of each pair is flagged.
 */
export function repetitiveText(cams: QualityCamera[]) {
  const out = new Map<string, string>();
  const listed = cams.filter((c) => c.listed !== false && c.latitude != null && c.longitude != null);
  const groups = new Map<string, QualityCamera[]>();
  for (const c of listed) { const k = `${c.channelId}|${c.citySlug}|${c.category}`; groups.set(k, [...(groups.get(k) ?? []), c]); }
  for (const g of groups.values()) for (const a of g) for (const b of g) {
    if (a.id >= b.id || distance(a, b) > 150) continue;
    const A = wordSet(a), B = wordSet(b); const inter = [...A].filter((w) => B.has(w)).length;
    if (inter / (A.size + B.size - inter || 1) >= 0.5) out.set(b.id, a.id);
  }
  return out;
}

export interface QualityContext { humanReview: Set<string>; repetitive: Map<string, string> }

/** Editorial-quality issues of one camera page; an empty list means the page meets the project standard. */
export function contentIssues(c: QualityCamera, ctx: QualityContext): string[] {
  const issues: string[] = [];
  if (!c.editorialReviewedAt) issues.push('not editorially reviewed');
  if (!c.locationVerified) issues.push('camera position not verified');
  if (ctx.humanReview.has(c.id)) issues.push('open human-review blocker');
  const ev = sourceEvidence(c);
  if (ev === 'none') issues.push('no source beyond the stream owner');
  else if (ev === 'single') issues.push('one non-authoritative source only');
  if (specificObservations(c).length === 0) issues.push('names nothing specific to see');
  if (ctx.repetitive.has(c.id)) issues.push(`text largely repeats ${ctx.repetitive.get(c.id)}`);
  if (words(c.description) < NEAR_EMPTY_WORDS) issues.push(`near-empty description (${words(c.description)} words)`);
  return issues;
}
