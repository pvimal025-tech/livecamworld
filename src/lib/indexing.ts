// Editorial SEO eligibility is deliberately independent of geographic verification.
// A full verification still controls camera pins, video rich results and monetisation.
import type { Camera } from './data';

export const hasEditorialReview = (c: Camera): boolean =>
  c.verificationStatus === 'unverified' &&
  !!c.editorialReviewedAt && /^\d{4}-\d{2}-\d{2}$/.test(c.editorialReviewedAt) &&
  !!c.lastChecked && !!c.channelId && !!c.sourceName.trim() &&
  c.sourceUrl === `https://www.youtube.com/watch?v=${c.youtubeVideoId}` &&
  c.embeddingPermission === 'allowed' &&
  (c.availabilityStatus === 'live' || c.availabilityStatus === 'offline') &&
  c.description.trim().length >= 120;

// searchExcluded: a page kept for visitors but withdrawn from search after an individual assessment ("date: reason").
export const cameraSearchEligible = (c: Camera): boolean =>
  c.listed && !c.searchExcluded && (c.verificationStatus === 'verified' || hasEditorialReview(c));
