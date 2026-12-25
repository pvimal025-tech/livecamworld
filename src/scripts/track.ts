/**
 * Sends visitor actions to Google Tag Manager as dataLayer events. GTM decides what reaches GA4, and its consent
 * settings still apply. Event names and parameters are documented in docs/seo/08-measurement.md.
 * camera_play_click means "pressed our play button". It does not prove that the YouTube stream played.
 */
type Params = Record<string, string | number | undefined>;
// Pushed in a separate task, just after the tap or click has been handled: GTM runs its tags synchronously inside
// dataLayer.push, and that work must not delay the visitor's next screen update (Interaction to Next Paint).
const send = (event: string, params: Params = {}) => {
  const w = window as unknown as { dataLayer?: object[] };
  setTimeout(() => (w.dataLayer ??= []).push({ event, ...params }), 0);
};

const page = document.querySelector<HTMLElement>('[data-camera-page]')?.dataset;
const camera: Params = page
  ? { camera_id: page.cameraPage, camera_country: page.country, camera_city: page.city || undefined, camera_category: page.category, camera_status: page.status }
  : {};
if (page) send('camera_view', camera);

/** What an internal link leads to, from its address. */
function linkType(fullPath: string) {
  // Translated pages (/ja/japan-live-cams/ ...) use the same route shapes behind a language prefix.
  const path = fullPath.replace(/^\/(?:ja|es|it|fr|de|pt-br)(?=\/)/, '');
  if (path.startsWith('/camera/')) return 'camera';
  if (path.startsWith('/live-cams/')) return path === '/live-cams/' ? 'category_list' : 'category';
  if (path.startsWith('/countries/')) return path === '/countries/' ? 'country_list' : 'continent';
  if (/^\/[a-z-]+-live-cams\/$/.test(path)) return 'country';
  if (/^\/[a-z-]+-live-cams\/[a-z-]+\/$/.test(path)) return 'city';
  return null;
}

document.addEventListener('click', (e) => {
  const t = e.target as Element;
  if (t.closest('[data-yt-player] button')) return send('camera_play_click', camera);
  const like = t.closest<HTMLElement>('[data-like]');
  // Sent after the button has toggled, so aria-pressed already holds the new state.
  if (like) return setTimeout(() => send(like.getAttribute('aria-pressed') === 'true' ? 'camera_like' : 'camera_unlike', camera), 0);
  const share = t.closest<HTMLElement>('[data-share] a, [data-share] button');
  if (share?.dataset.method === 'open') return;
  if (share) return send('share', { method: share.dataset.method, content_type: 'camera', item_id: page?.cameraPage });
  const map = t.closest<HTMLElement>('[data-continent-btn]');
  if (map) return send('map_filter', { continent: map.dataset.continentBtn });
  const a = t.closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  const url = new URL(a.getAttribute('href')!, location.href);
  if (a.closest('[data-source-link]')) return send('source_click', camera);
  if (url.origin !== location.origin) return;
  const type = linkType(url.pathname);
  if (!type) return;
  // The heading of the section the link sits in, e.g. "Nearby cameras", shows which lists people use.
  const list = a.closest<HTMLElement>('[data-list]')?.dataset.list ?? (a.closest('[data-map]') ? 'world_map' : a.closest('header, footer')?.tagName.toLowerCase())
    ?? a.closest('section')?.querySelector('h2')?.textContent?.trim().slice(0, 80);
  send('select_content', { content_type: type, item_id: url.pathname, list_name: list || undefined });
}, true); // Capture phase: pressing play removes the button, so a later listener would not recognise it.

// Searches: the term is sent from the results page, once per page view.
if (location.pathname === '/search/') {
  const q = new URLSearchParams(location.search).get('q')?.trim();
  if (q) send('search', { search_term: q.slice(0, 100) });
}
document.querySelector('[data-filters]')?.addEventListener('change', (e) => {
  const f = e.target as HTMLInputElement | HTMLSelectElement;
  if (f.name && f.name !== 'q' && f.value) send('filter_cameras', { filter_name: f.name, filter_value: f.value });
});
