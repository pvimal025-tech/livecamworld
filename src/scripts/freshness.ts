// The site is static: a "live" badge built today would still be in the HTML weeks later if no new build is deployed.
// This hides every live badge whose check is older than LIVE_FRESH_DAYS at the time the visitor opens the page, the
// same rule the build applies, so a stale result never shows as live. Without JavaScript the badge keeps its dated title.
import { LIVE_FRESH_DAYS, checkedWithinAt } from '../lib/freshness.mjs';

const now = Date.now();
for (const el of document.querySelectorAll<HTMLElement>('[data-live-checked]')) {
  // remove(), not hidden: the badge classes set display and would override the hidden attribute.
  if (!checkedWithinAt(el.dataset.liveChecked, LIVE_FRESH_DAYS, now)) el.remove();
}
