/**
 * Which pages may carry ads, and whether a placement renders a real ad, a development preview or nothing.
 * Settings live in ADS (src/config.ts).
 */
import { ADS } from '../config';
import type { Camera } from './data';
import { isPageIndexable, isVerified, canEmbed, isAvailable, checkedWithin } from './data';
import humanReviewRaw from '../../docs/cameras/human-review.json';

/**
 * Placement preview: dashed, labelled boxes instead of ads, to review positions before slot ids exist.
 * Only in `astro dev`, or in a build started with ADS_PREVIEW=1. A normal production build never contains them
 * (scripts/test-dist.mjs fails if it does).
 */
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
export const adPreview = import.meta.env.DEV || env.ADS_PREVIEW === '1';

/** Real ads can be served at all: switched on, publisher id set. */
export const adsLive = ADS.enabled && /^ca-pub-\d{10,20}$/.test(ADS.client);

/**
 * The AdSense script is needed on this page: for live ads (eligible pages), or for script-based site verification
 * (homepage only while ads are off). Never on ineligible pages (noindex, search, 404, thin camera pages), so Auto ads
 * switched on in the dashboard cannot reach them. With `verification: 'meta'` and ads off: never.
 */
const anySlot = Object.entries(ADS.slots).some(([k, v]) => v && ADS.placements[k] !== false);
export const needsAdScript = (pageEligible: boolean, isHomepage = false) =>
  /^ca-pub-\d{10,20}$/.test(ADS.client) && pageEligible &&
  ((adsLive && (ADS.mode === 'auto' || anySlot)) || (ADS.verification === 'script' && isHomepage));

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isYouTube = (h: string) => /(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(h);
/** Distinct non-YouTube websites among a camera's sources: the evidence that its text was researched beyond the stream. */
export const independentSourceHosts = (c: Camera) =>
  new Set((c.sources ?? []).map((s) => host(s.url)).filter((h) => h && !isYouTube(h))).size;
/** Cameras with an open blocker that a person must resolve (docs/cameras/human-review.json). */
const humanReview = new Set(Object.keys((humanReviewRaw as { cameras?: Record<string, string> }).cameras ?? {}));

/**
 * Project standard (not a Google threshold; Google publishes none): a camera page carries ads only when every signal of
 * standalone value holds at once. No single flag, source or word count is enough on its own.
 *  - Availability and permission: indexable, verified, the owner allows embedding, live at a check in the last 7 days
 *    (no ads next to a dead or blocked player).
 *  - Accuracy: the camera's own location was verified (not only the city), and no open human-review blocker.
 *  - Source integrity: editorially reviewed (editorialReviewedAt) and sourced from at least two distinct websites other
 *    than YouTube, so the text is researched and not a copy of the owner's stream description (Google Publisher Policies:
 *    replicated content; YouTube API Services Developer Policies III.G.1.d).
 *  - Visitor usefulness and completeness: at least three specific things to look for and at least one viewing tip.
 *  - A word floor as a guard against near-empty pages, not as a quality measure.
 */
export const cameraAdEligible = (c: Camera) =>
  isPageIndexable(c) && isVerified(c) && canEmbed(c) && isAvailable(c) && checkedWithin(c, 7) &&
  c.locationVerified && !humanReview.has(c.id) &&
  !!c.editorialReviewedAt && independentSourceHosts(c) >= 2 &&
  c.whatYouCanSee.length >= 3 && (c.viewingTips?.length ?? 0) >= 1 &&
  words(`${c.description} ${c.whatYouCanSee.join(' ')} ${(c.viewingTips ?? []).join(' ')}`) >= ADS.minCameraWords;

/**
 * Country, city and category pages are lists of links to camera pages: navigation screens in the sense of Google's
 * "screens without publisher-content" policy. They carry no ads. Change this only once listing pages hold substantial
 * reviewed editorial content of their own.
 */
export const listingAdEligible = () => false;

/** What a placement shows: a live ad unit (with its slot id), a preview box, or nothing. */
export function placement(position: string, pageEligible: boolean) {
  const slot = ADS.slots[position] ?? '';
  const on = ADS.placements[position] !== false;
  if (adsLive && ADS.mode === 'manual' && on && pageEligible && slot) return { kind: 'ad' as const, slot };
  if (adPreview && on) return { kind: 'preview' as const, slot, eligible: pageEligible };
  return { kind: 'none' as const };
}
