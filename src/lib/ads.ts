/**
 * Which pages may carry ads, and whether a placement renders a real ad, a development preview or nothing.
 * Settings live in ADS (src/config.ts).
 */
import { ADS } from '../config';
import type { Camera } from './data';
import { isPageIndexable, isVerified, canEmbed, isAvailable, checkedWithin } from './data';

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

/**
 * A camera page carries ads only when it is indexable, the owner allows embedding, the stream was live at the last
 * check (no ads next to a dead player) and the page has enough of our own text to stand on its own without the video
 * (YouTube API Services Developer Policies III.G.1.d).
 */
export const cameraAdEligible = (c: Camera) =>
  isPageIndexable(c) && isVerified(c) && canEmbed(c) && isAvailable(c) && checkedWithin(c, 7) && c.whatYouCanSee.length > 0 &&
  words(`${c.description} ${c.whatYouCanSee.join(' ')} ${(c.viewingTips ?? []).join(' ')}`) >= ADS.minCameraWords;

/** What a placement shows: a live ad unit (with its slot id), a preview box, or nothing. */
export function placement(position: string, pageEligible: boolean) {
  const slot = ADS.slots[position] ?? '';
  const on = ADS.placements[position] !== false;
  if (adsLive && ADS.mode === 'manual' && on && pageEligible && slot) return { kind: 'ad' as const, slot };
  if (adPreview && on) return { kind: 'preview' as const, slot, eligible: pageEligible };
  return { kind: 'none' as const };
}
