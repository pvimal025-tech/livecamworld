export interface Entry { t: 'camera' | 'country' | 'city' | 'category' | 'continent'; n: string; s: string; u: string | null; k: string; v?: boolean }

let cache: Promise<Entry[]> | null = null;
export const loadIndex = () =>
  (cache ??= fetch('/search-index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []));

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Normalized text of each entry, worked out once rather than on every keystroke.
const prepared = new WeakMap<Entry, { hay: string; name: string }>();
const prep = (e: Entry) => {
  let p = prepared.get(e);
  if (!p) prepared.set(e, (p = { hay: norm(`${e.n} ${e.s} ${e.k}`), name: norm(e.n) }));
  return p;
};

export function searchIndex(index: Entry[], q: string, limit = 50) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const order = { camera: 0, city: 1, country: 2, continent: 3, category: 4 } as const;
  return index
    .map((e) => {
      const { hay, name } = prep(e);
      if (!terms.every((t) => hay.includes(t))) return null;
      let score = order[e.t];
      if (name.startsWith(terms[0])) score -= 5;
      if (!e.u) score += 10;
      return { e, score };
    })
    .filter((x): x is { e: Entry; score: number } => !!x)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((x) => x.e);
}

const label: Record<Entry['t'], string> = { camera: 'Camera', country: 'Country', city: 'City', category: 'Category', continent: 'Continent' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function initSearchBoxes(root: ParentNode = document) {
  root.querySelectorAll<HTMLFormElement>('form[data-search-box]:not([data-ready])').forEach((form) => {
    form.dataset.ready = '1';
    const input = form.querySelector<HTMLInputElement>('input[name="q"]')!;
    const list = form.querySelector<HTMLUListElement>('[role="listbox"]')!;
    let items: Entry[] = [];
    let active = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; input.removeAttribute('aria-activedescendant'); };
    const render = () => {
      if (!items.length) {
        list.innerHTML = input.value.trim()
          ? `<li class="px-4 py-3 text-sm text-slate-600">No matches yet. Press Enter to see all results.</li>`
          : '';
      } else {
        list.innerHTML = items.map((e, i) => {
          const id = `${list.id}-opt-${i}`;
          const inner = `<span class="min-w-0"><span class="block truncate font-medium text-navy-900">${esc(e.n)}</span><span class="block truncate text-xs text-slate-500">${esc(e.s)}${e.u ? '' : ' · no cameras listed yet'}</span></span><span class="ml-auto shrink-0 rounded-full bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-700">${label[e.t]}</span>`;
          return `<li id="${id}" role="option" aria-selected="${i === active}" data-i="${i}" class="flex cursor-pointer items-center gap-3 px-4 py-2.5 aria-selected:bg-brand-50 hover:bg-brand-50 ${e.u ? '' : 'opacity-70'}">${inner}</li>`;
        }).join('');
      }
      list.hidden = !list.innerHTML;
      input.setAttribute('aria-expanded', String(!list.hidden));
    };
    const go = (e?: Entry) => {
      if (e?.u) location.href = e.u;
      else location.href = `/search/?q=${encodeURIComponent(e ? e.n : input.value.trim())}`;
    };
    // Fetch and prepare the index while the visitor is still placing the cursor, in small slices so taps stay responsive.
    input.addEventListener('focus', () => loadIndex().then((idx) => {
      let i = 0;
      const slice = () => { const end = Math.min(idx.length, i + 300); for (; i < end; i++) prep(idx[i]); if (i < idx.length) setTimeout(slice, 0); };
      setTimeout(slice, 0);
    }));
    input.addEventListener('input', async () => {
      const idx = await loadIndex();
      items = searchIndex(idx, input.value, 8);
      active = -1;
      render();
    });
    input.addEventListener('keydown', (ev) => {
      if (list.hidden) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (!items.length) return;
        active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        render();
        input.setAttribute('aria-activedescendant', `${list.id}-opt-${active}`);
      } else if (ev.key === 'Escape') close();
    });
    list.addEventListener('mousedown', (ev) => {
      const li = (ev.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (li) { ev.preventDefault(); go(items[Number(li.dataset.i)]); }
    });
    input.addEventListener('blur', () => setTimeout(close, 120));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (active >= 0 && items[active]) return go(items[active]);
      if (!input.value.trim()) { input.focus(); return; }
      go();
    });
  });
}
