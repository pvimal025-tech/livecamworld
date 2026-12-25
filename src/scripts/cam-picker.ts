/**
 * Searchable camera picker (combobox with a listbox popup), used once per screen on the Multi-Cam Wall.
 *
 * Markup (src/pages/multi-cam.astro): [data-picker] holding a trigger button [data-pick-btn] with [data-pick-name], and a
 * hidden popup [data-pop] with the search input [data-pick-input] (role="combobox"), a match count [data-count], the
 * listbox [data-list] and a no-results line [data-empty].
 *
 * Search runs in memory over the camera list the page already loaded (/cameras/all.json): display name, other names and
 * aliases, city, country and category, case- and accent-insensitive (the site search's norm()). The option list is built
 * only while the popup is open, so four pickers do not keep four copies of the inventory in the DOM.
 */
import { norm } from './search';
import { playable, esc, type CamRow } from './cams';

export interface PickerOptions {
  /** Every camera that can be chosen, already in display order. Empty while the list is loading. */
  cams: () => CamRow[];
  /** The id of the camera on this screen. */
  selected: () => string | undefined;
  onSelect: (cam: CamRow) => void;
  /** Category slug → name, so "temples" finds the sacred sites category. */
  categoryNames: Record<string, string>;
}

const ROW = 52; // px, one option (two lines); the list shows at most 10 at a time.
const MAX_ROWS = 10;
const CHECK = '<svg class="cam-opt-check" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

const hay = new WeakMap<CamRow, { name: string; all: string }>();
const prepared = (c: CamRow, cats: Record<string, string>) => {
  let h = hay.get(c);
  if (!h) {
    const name = norm(c.n);
    h = { name, all: ` ${name} ${norm(`${c.s ?? ''} ${c.p} ${c.co} ${c.cc} ${cats[c.ca] ?? ''} ${c.ca.replace(/-/g, ' ')}`)} ` };
    hay.set(c, h);
  }
  return h;
};

/** Cameras matching every word of the query, best name matches first; the list order otherwise. */
export function filterCams(cams: CamRow[], query: string, cats: Record<string, string>): CamRow[] {
  const q = norm(query);
  if (!q) return cams;
  const words = q.split(' ');
  const scored: [number, number, CamRow][] = [];
  cams.forEach((c, i) => {
    const h = prepared(c, cats);
    if (!words.every((w) => h.all.includes(w))) return;
    const score = h.name.startsWith(q) ? 0 : ` ${h.name}`.includes(` ${q}`) ? 1 : h.name.includes(q) ? 2 : words.every((w) => h.name.includes(w)) ? 3 : 4;
    scored.push([score, i, c]);
  });
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}

let openPicker: (() => void) | null = null;

export function initPicker(root: HTMLElement, opts: PickerOptions) {
  const btn = root.querySelector<HTMLButtonElement>('[data-pick-btn]')!;
  const nameEl = root.querySelector<HTMLElement>('[data-pick-name]')!;
  const pop = root.querySelector<HTMLElement>('[data-pop]')!;
  const input = root.querySelector<HTMLInputElement>('[data-pick-input]')!;
  const list = root.querySelector<HTMLElement>('[data-list]')!;
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  let results: CamRow[] = [];
  let active = -1;
  let frame = 0;

  const isOpen = () => !pop.hidden;
  const optId = (i: number) => `${list.id}-o${i}`;

  // Scrolls the list only (scrollIntoView would also scroll the page and move the popup away from its button).
  const reveal = (el: HTMLElement, how: 'nearest' | 'center') => {
    const top = el.offsetTop - list.offsetTop, h = el.offsetHeight, view = list.clientHeight;
    if (how === 'center') list.scrollTop = top - (view - h) / 2;
    else if (top < list.scrollTop) list.scrollTop = top;
    else if (top + h > list.scrollTop + view) list.scrollTop = top + h - view;
  };
  const setActive = (i: number, scroll = true) => {
    if (!results.length) { active = -1; input.removeAttribute('aria-activedescendant'); return; }
    i = Math.max(0, Math.min(results.length - 1, i));
    list.querySelector('.is-active')?.classList.remove('is-active');
    active = i;
    const el = document.getElementById(optId(i));
    el?.classList.add('is-active');
    input.setAttribute('aria-activedescendant', optId(i));
    if (scroll && el) reveal(el, 'nearest');
  };

  const render = () => {
    const all = opts.cams();
    const sel = opts.selected();
    results = filterCams(all, input.value, opts.categoryNames);
    list.innerHTML = results.map((c, i) => {
      const on = c.id === sel;
      return `<li role="option" id="${optId(i)}" data-i="${i}" aria-selected="${on}" class="cam-opt${on ? ' is-selected' : ''}">` +
        `<span class="cam-opt-text"><span class="cam-opt-name">${esc(c.n)}</span>` +
        `<span class="cam-opt-place">${esc(`${c.f} ${c.p}`.trim())}${playable(c) ? '' : ' · not live at last check'}</span></span>${on ? CHECK : ''}</li>`;
    }).join('');
    const q = input.value.trim();
    empty.hidden = !(all.length && !results.length);
    count.textContent = !all.length ? 'Loading cameras…'
      : !results.length ? ''
      : q ? `${results.length} ${results.length === 1 ? 'camera matches' : 'cameras match'} “${q}”`
      : `${results.length} cameras`;
    place();
    // Without a search, start on the camera this screen shows; with one, on the best match.
    const start = q ? 0 : Math.max(0, results.findIndex((c) => c.id === sel));
    if (q) list.scrollTop = 0;
    setActive(start, false);
    const first = document.getElementById(optId(start));
    if (!q && first) reveal(first, 'center');
  };

  // Opens below the button, or above when there is clearly more room there; the list never runs off the screen.
  // The search box and count line are measured, not assumed (they are taller with the 16px mobile input font).
  function place() {
    const r = btn.getBoundingClientRect();
    const head = Math.max(document.querySelector('header')?.getBoundingClientRect().bottom ?? 0, 0);
    const vh = document.documentElement.clientHeight;
    const below = vh - r.bottom - 12;
    const above = r.top - head - 12;
    const up = below < 320 && above > below;
    pop.classList.toggle('is-up', up);
    const chrome = pop.offsetHeight - list.offsetHeight + 6; // + the gap between button and popup
    list.style.maxHeight = `${Math.max(ROW * 3, Math.min(ROW * MAX_ROWS, (up ? above : below) - chrome))}px`;
  }

  const close = (focusBtn = false) => {
    if (!isOpen()) return;
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    root.closest<HTMLElement>('[data-slot]')?.classList.remove('is-picking');
    list.innerHTML = '';
    input.value = '';
    if (openPicker === close) openPicker = null;
    if (focusBtn) btn.focus();
  };
  const open = () => {
    if (isOpen()) return;
    openPicker?.();
    openPicker = close;
    root.closest<HTMLElement>('[data-slot]')?.classList.add('is-picking');
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-expanded', 'true');
    // A button that is partly off screen (reached by keyboard, say) is brought into view first, so the popup fits.
    const r = btn.getBoundingClientRect();
    const head = Math.max(document.querySelector('header')?.getBoundingClientRect().bottom ?? 0, 0);
    if (r.top < head || r.bottom > document.documentElement.clientHeight) scrollBy({ top: r.top - head - 16, behavior: 'instant' }); // not smooth: the popup is measured right after
    render();
    input.focus({ preventScroll: true });
  };
  const choose = (i: number) => {
    const c = results[i];
    if (!c) return;
    close(true);
    if (c.id !== opts.selected()) opts.onSelect(c);
  };

  btn.addEventListener('click', () => (isOpen() ? close(true) : open()));
  btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  input.addEventListener('input', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); });
  input.addEventListener('keydown', (e) => {
    const step: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: MAX_ROWS, PageUp: -MAX_ROWS };
    if (e.key in step) { e.preventDefault(); setActive(active < 0 ? 0 : active + step[e.key]); }
    else if ((e.key === 'Home' || e.key === 'End') && e.ctrlKey) { e.preventDefault(); setActive(e.key === 'Home' ? 0 : results.length - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close();
  });
  // Keep focus in the search box while clicking an option.
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (li) choose(+li.dataset.i!);
  });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !root.contains(e.target as Node)) close(); });
  addEventListener('resize', () => isOpen() && place());

  return {
    /** Shows a camera's name on the button (after a choice, a shuffle or a shared link). */
    setLabel: (name: string) => { nameEl.textContent = name; },
    /** Re-renders an open list, e.g. once the camera list has loaded. */
    refresh: () => isOpen() && render(),
  };
}
