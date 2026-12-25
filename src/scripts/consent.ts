/**
 * Consent for visitors in Europe (EEA, UK, Switzerland and neighbours; detected from the browser's time zone, which
 * errs on the side of asking). Elsewhere cameras start on their own and analytics follow the Google consent defaults.
 * In Europe nothing from YouTube loads and analytics stay off until the visitor accepts; the choice is remembered.
 */
const KEY = 'glc-consent';
const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })();
export const needsConsent = /^Europe\//.test(tz) || /^(Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Arctic\/Longyearbyen)$/.test(tz);

export type Choice = 'granted' | 'denied' | null;
export const choice = (): Choice => { try { return localStorage.getItem(KEY) as Choice; } catch { return null; } };
/** True when camera players may load without a click. */
export const mayAutoplay = () => !needsConsent || choice() === 'granted';

type W = { dataLayer?: unknown[] };
function setChoice(c: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, c); } catch { /* private mode: the choice lasts for this page only */ }
  const w = window as unknown as W;
  const dl = (w.dataLayer ??= []);
  // Consent commands must be pushed as an `arguments` object (what gtag() does), not as an array.
  // eslint-disable-next-line prefer-rest-params
  const gtag = function (..._a: unknown[]) { dl.push(arguments); };
  gtag('consent', 'update', { analytics_storage: c });
  dl.push({ event: 'consent_update', consent: c });
  window.dispatchEvent(new CustomEvent('glc-consent', { detail: c }));
}

const bar = document.getElementById('consent-bar');
if (bar) {
  const show = () => { bar.hidden = false; bar.querySelector<HTMLButtonElement>('[data-consent="granted"]')?.focus({ preventScroll: true }); };
  if (needsConsent && !choice()) show();
  bar.querySelectorAll<HTMLButtonElement>('[data-consent]').forEach((b) => b.addEventListener('click', () => { setChoice(b.dataset.consent as 'granted' | 'denied'); bar.hidden = true; }));
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', show));
}
