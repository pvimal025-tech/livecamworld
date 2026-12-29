/**
 * Which pages may carry ads, and whether a placement renders a real ad, a development preview or nothing.
 * Settings live in ADS (src/config.ts).
 */
import { ADS } from '../config';
import type { Camera } from './data';
import { isPageIndexable, isVerified, canEmbed, isAvailable, checkedWithin, cameras as allCameras, BUILD_DAY } from './data';
import { contentIssues, repetitiveText, cameraStates, type QualityContext } from './quality';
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

/** Shared quality context: open human-review blockers and repetitive-text pairs, computed once per build. */
const qualityContext: QualityContext = {
  humanReview: new Set(Object.keys((humanReviewRaw as { cameras?: Record<string, string> }).cameras ?? {})),
  repetitive: repetitiveText(allCameras),
};
export const cameraContentIssues = (c: Camera) => contentIssues(c, qualityContext);
/** All separate states of a camera page (src/lib/quality.ts), for the page, the ads and the audits. */
export const cameraStatesOf = (c: Camera) => cameraStates(c, qualityContext, { indexable: isPageIndexable(c), today: BUILD_DAY });

/**
 * Project standard (not a Google threshold; Google publishes none): a camera page carries ads only when
 *  - the stream is usable: indexable, verified, the owner allows embedding, live at a check in the last 7 days (no ads
 *    next to a dead or blocked player);
 *  - the page meets the editorial evidence criteria in src/lib/quality.ts: researched, position verified, no blocker,
 *    sourced beyond the stream owner, names something specific, not a copy of a sibling page, not near-empty
 *    (Google Publisher Policies: replicated content; YouTube API Services Developer Policies III.G.1.d);
 *  - a person has approved the text and watched the stream (humanReview: approved, moderation cleared). AI-assisted
 *    research alone is not enough; and
 *  - the owner's usage terms were scanned and state no reuse restriction.
 * Pages meeting everything except the human steps are "content-ready, awaiting human review" in the audits.
 */
export const cameraAdEligible = (c: Camera) =>
  isVerified(c) && canEmbed(c) && isAvailable(c) && checkedWithin(c, 7) && cameraStatesOf(c).adEligible;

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
