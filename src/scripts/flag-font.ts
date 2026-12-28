/**
 * Registers the 'Twemoji Country Flags' font (see src/styles/global.css) only where the system cannot draw flag emoji,
 * and only after the page has loaded and the browser is idle, so it never delays the first paint or the main image.
 * Test: draw 🇺🇸 on a small canvas. A system with flag emoji paints colour (red and blue); one without (Windows) paints
 * the two letters "U" "S" in the plain fill colour, so no pixel is strongly coloured.
 */
const FLAG_FONT_URL = '/fonts/TwemojiCountryFlags.woff2';
const UNICODE_RANGE = 'U+1F1E6-1F1FF, U+1F3F4, U+E0062-E0063, U+E0065, U+E0067, U+E006C, U+E006E, U+E0073-E0074, U+E0077, U+E007F';

export function drawsFlagEmoji(): boolean {
  try {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 24;
    const x = c.getContext('2d', { willReadFrequently: true });
    if (!x) return true;
    x.textBaseline = 'top';
    x.fillStyle = '#000';
    x.font = '20px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    x.fillText('\u{1F1FA}\u{1F1F8}', 0, 0);
    const d = x.getImageData(0, 0, 32, 24).data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 128 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 80) return true;
    }
    return false;
  } catch {
    return true; // if the test cannot run, do not download anything
  }
}

export function loadFlagFontIfNeeded() {
  if (!('fonts' in document) || typeof FontFace === 'undefined' || drawsFlagEmoji()) return;
  const face = new FontFace('Twemoji Country Flags', `url(${FLAG_FONT_URL}) format('woff2')`, { unicodeRange: UNICODE_RANGE, display: 'swap' });
  document.fonts.add(face);
  face.load().catch(() => {});
}

const idle = (fn: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
if (document.readyState === 'complete') idle(loadFlagFontIfNeeded);
else window.addEventListener('load', () => idle(loadFlagFontIfNeeded), { once: true });
