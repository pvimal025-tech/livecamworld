// Freshness rule shared by the site build (src/lib/data.ts) and the maintenance tests (scripts/test-camera-check.mjs).
// A "live" result older than LIVE_FRESH_DAYS is shown as unknown, so a site rebuilt without new checks never keeps
// calling a stopped stream live. The stored result and its date are never changed by this rule.
export const LIVE_FRESH_DAYS = 7;

/** @param {string|null|undefined} lastChecked ISO date @param {number} days @param {number} now epoch ms */
export const checkedWithinAt = (lastChecked, days, now) =>
  !!lastChecked && (now - Date.parse(`${lastChecked.slice(0, 10)}T00:00:00Z`)) / 864e5 <= days;

/** @param {{availabilityStatus: string, lastChecked?: string|null}} c @param {number} now epoch ms */
export const shownStatusAt = (c, now) =>
  c.availabilityStatus === 'live' && !checkedWithinAt(c.lastChecked, LIVE_FRESH_DAYS, now) ? 'unknown' : c.availabilityStatus;
