/**
 * Site search: one compact JSON index (/search-index.json), ranked in the browser.
 *
 * Ranking: every word of the query must match the entry somewhere. A match in the name counts most, then the place
 * (city, state or region, country, continent), then the category, then the other keywords (what the camera shows, its
 * source). Whole words beat word beginnings, which beat matches inside a word. A place whose name matches the query
 * ("Florida", "Tokyo") is shown before the cameras in it.
 *
 * Never blank: when nothing matches every word, results that match some of the words are shown; then spelling
 * corrections ("tokio" -> "tokyo"); and as a last resort, popular places to start from.
 */
export type EntryType = 'camera' | 'state' | 'city' | 'country' | 'category' | 'continent';
export interface Entry { t: EntryType; n: string; s: string; u: string | null; p?: string; c?: string; k?: string; m?: number; v?: boolean; i?: string; cc?: string; co?: string; a?: string }
export type Mode = 'exact' | 'partial' | 'corrected' | 'suggested';
export interface SearchResult { items: Entry[]; total: number; mode: Mode; query: string; corrected?: string }

let cache: Promise<Entry[]> | null = null;
export const loadIndex = () =>
  (cache ??= fetch('/search-index.json').then((r) => (r.ok ? r.json() : [])).catch(() => []));

/** Lower case, accents removed, punctuation to single spaces: "Jasna Góra – Częstochowa" → "jasna gora czestochowa". */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tokens = (s: string) => norm(s).split(' ').filter(Boolean);

interface Prepared { name: string; nameW: string[]; alias: string; place: string[]; cat: string[]; kw: string[] }
const prepared = new WeakMap<Entry, Prepared>();
export const prep = (e: Entry) => {
  let p = prepared.get(e);
  if (!p) {
    const name = norm(e.n), alias = norm(e.a ?? '');
    // Aliases ("uk", "usa") count as alternative names.
    prepared.set(e, (p = { name, alias, nameW: [...name.split(' '), ...(alias ? alias.split(' ') : [])], place: tokens(`${e.p ?? ''} ${e.t === 'camera' ? '' : e.s}`), cat: tokens(e.c ?? ''), kw: tokens(e.k ?? '') }));
  }
  return p;
};

/** 3 = whole word, 2 = word beginning, 1 = inside a word (only for terms of 3+ letters), 0 = no match. */
const fit = (words: string[], t: string, infix = false) => {
  let best = 0;
  for (const w of words) {
    if (w === t) return 3;
    if (w.startsWith(t)) best = 2;
    else if (infix && best < 1 && t.length >= 3 && w.includes(t)) best = 1;
  }
  return best;
};
const WEIGHT = { name: 10, place: 6, cat: 4, kw: 2 };
const TYPE_BONUS: Record<EntryType, number> = { state: 6, country: 6, city: 5, continent: 4, category: 3, camera: 0 };

/** Score for one term in one entry: the best field it matches, or 0. */
const termScore = (p: Prepared, t: string, infix: boolean) =>
  Math.max(fit(p.nameW, t, infix) * WEIGHT.name, fit(p.place, t, infix) * WEIGHT.place, fit(p.cat, t, infix) * WEIGHT.cat, fit(p.kw, t, infix) * WEIGHT.kw);

function rank(index: Entry[], terms: string[], need: number, infix = false) {
  const q = terms.join(' ');
  const out: { e: Entry; score: number }[] = [];
  for (const e of index) {
    const p = prep(e);
    let score = 0, hits = 0, nameHits = 0;
    for (const t of terms) {
      const s = termScore(p, t, infix);
      if (s) { hits++; score += s; if (fit(p.nameW, t, infix)) nameHits++; }
    }
    if (hits < need) continue;
    // The whole query as the name, or the start of the name, is the strongest signal.
    if (p.name === q || (p.alias && ` ${p.alias} `.includes(` ${q} `))) score += 60;
    else if (p.name.startsWith(q)) score += 30;
    else if (q.length >= 3 && p.name.includes(q)) score += 12;
    // Places and categories whose own name matches come before the cameras inside them.
    if (nameHits === terms.length) score += TYPE_BONUS[e.t] * 3;
    score += hits * 4;
    if (e.v) score += 1;
    if (e.m) score += Math.min(4, Math.log2(e.m + 1));
    if (!e.u) score -= 40;
    out.push({ e, score });
  }
  return out.sort((a, b) => b.score - a.score || a.e.n.localeCompare(b.e.n));
}

// Every word in the index, for spelling corrections. Built once.
let vocab: string[] | null = null;
const vocabulary = (index: Entry[]) => {
  if (vocab) return vocab;
  const set = new Set<string>();
  for (const e of index) { const p = prep(e); for (const w of [...p.nameW, ...p.place, ...p.cat]) if (w.length >= 3) set.add(w); }
  return (vocab = [...set]);
};
/** Damerau-Levenshtein distance, stopping early once it exceeds max. */
const distance = (a: string, b: string, max: number) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v); rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
};
const correct = (index: Entry[], t: string) => {
  if (t.length < 4) return t;
  const max = t.length >= 8 ? 2 : 1;
  let best = t, bestD = max + 1;
  for (const w of vocabulary(index)) {
    const d = distance(t, w, max);
    if (d < bestD || (d === bestD && w.startsWith(t[0]) && !best.startsWith(t[0]))) { best = w; bestD = d; }
  }
  return bestD <= max ? best : t;
};

/** Popular places to start from when nothing else matches. */
const suggestions = (index: Entry[], limit: number) =>
  [...index.filter((e) => e.u && (e.t === 'country' || e.t === 'category')).sort((a, b) => (b.m ?? 0) - (a.m ?? 0))].slice(0, limit);

export function search(index: Entry[], query: string, limit = 50): SearchResult {
  const terms = tokens(query);
  if (!terms.length) return { items: [], total: 0, mode: 'exact', query };
  // Whole words and word beginnings first ("usa" must not match "Kusatsu"); inside-word matches only if that finds nothing.
  let ranked = rank(index, terms, terms.length);
  if (!ranked.length) ranked = rank(index, terms, terms.length, true);
  if (ranked.length) return { items: ranked.slice(0, limit).map((x) => x.e), total: ranked.length, mode: 'exact', query };

  const fixed = terms.map((t) => correct(index, t));
  if (fixed.join(' ') !== terms.join(' ')) {
    ranked = rank(index, fixed, fixed.length);
    if (ranked.length) return { items: ranked.slice(0, limit).map((x) => x.e), total: ranked.length, mode: 'corrected', query, corrected: fixed.join(' ') };
  }
  if (terms.length > 1) {
    // Some of the words: the more words an entry matches, the higher it ranks.
    ranked = rank(index, fixed, 1).filter((x) => x.score > 0);
    if (ranked.length) return { items: ranked.slice(0, limit).map((x) => x.e), total: ranked.length, mode: 'partial', query };
  }
  const items = suggestions(index, Math.min(limit, 8));
  return { items, total: items.length, mode: 'suggested', query };
}

/** Kept for callers that only need the entries. */
export const searchIndex = (index: Entry[], q: string, limit = 50) => search(index, q, limit).items;

export const TYPE_LABEL: Record<EntryType, string> = { camera: 'Camera', state: 'State / region', city: 'City', country: 'Country', category: 'Category', continent: 'Continent' };
const ICON: Record<EntryType, string> = {
  camera: '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
  city: '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/>',
  state: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16M16 6v16"/>',
  country: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/>',
  continent: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/>',
  category: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
};
const TINT: Record<EntryType, string> = {
  camera: 'bg-brand-50 text-brand-600', city: 'bg-emerald-50 text-emerald-700', state: 'bg-violet-50 text-violet-700',
  country: 'bg-sky-50 text-sky-700', continent: 'bg-sky-50 text-sky-700', category: 'bg-amber-50 text-amber-700',
};
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const icon = (t: EntryType, cls = '') =>
  `<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TINT[t]} ${cls}" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[t]}</svg></span>`;

/** Wraps the parts of text that match query words in <mark>, safely escaped. */
export function highlight(text: string, query: string) {
  const terms = tokens(query).filter((t) => t.length >= 2);
  if (!terms.length) return esc(text);
  // Match on a copy without accents, mapped back to the original characters, so "sao" highlights "São".
  const nfd = text.normalize('NFD');
  let lower = '';
  const at: number[] = [];
  for (let i = 0; i < nfd.length; i++) if (!/[\u0300-\u036f]/.test(nfd[i])) { const ch = nfd[i].toLowerCase(); lower += ch.length === 1 ? ch : nfd[i]; at.push(i); }
  const marks = new Array(nfd.length).fill(false);
  for (const t of terms) {
    let i = lower.indexOf(t);
    while (i >= 0) {
      for (let j = at[i]; j <= at[i + t.length - 1]; j++) marks[j] = true;
      // Keep accents on the last letter inside the mark.
      for (let j = at[i + t.length - 1] + 1; j < nfd.length && /[\u0300-\u036f]/.test(nfd[j]); j++) marks[j] = true;
      i = lower.indexOf(t, i + t.length);
    }
  }
  let out = '', open = false;
  for (let i = 0; i < nfd.length; i++) {
    if (marks[i] && !open) { out += '<mark class="rounded bg-amber-100 px-0.5 text-inherit">'; open = true; }
    if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += esc(nfd[i]);
  }
  return (open ? out + '</mark>' : out).normalize('NFC');
}

export const detail = (e: Entry) =>
  e.t === 'camera' ? e.s : e.m ? `${e.t === 'category' || e.t === 'continent' ? '' : `${e.s} · `}${e.m} camera${e.m === 1 ? '' : 's'}` : `${e.s}${e.u ? '' : ' · no cameras listed yet'}`;

export const modeNote = (r: SearchResult) =>
  r.mode === 'corrected' ? `Showing results for “${r.corrected}”`
    : r.mode === 'partial' ? 'No result matches every word. Closest matches:'
    : r.mode === 'suggested' ? `Nothing found for “${r.query}”. Popular places to start:` : '';

export function initSearchBoxes(root: ParentNode = document) {
  root.querySelectorAll<HTMLFormElement>('form[data-search-box]:not([data-ready])').forEach((form) => {
    form.dataset.ready = '1';
    const input = form.querySelector<HTMLInputElement>('input[name="q"]')!;
    const list = form.querySelector<HTMLUListElement>('[role="listbox"]')!;
    let result: SearchResult | null = null;
    let items: Entry[] = [];
    let active = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; input.removeAttribute('aria-activedescendant'); };
    const render = () => {
      const q = input.value.trim();
      if (!q || !result) { list.innerHTML = ''; close(); return; }
      const note = modeNote(result);
      const row = (e: Entry, i: number) =>
        `<li id="${list.id}-opt-${i}" role="option" aria-selected="${i === active}" data-i="${i}" class="mx-2 flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 aria-selected:bg-brand-50 hover:bg-slate-50 ${e.u ? '' : 'opacity-60'}">` +
        icon(e.t) +
        `<span class="min-w-0 flex-1"><span class="block truncate text-[15px] font-semibold text-navy-900">${highlight(e.n, result!.corrected ?? q)}</span>` +
        `<span class="block truncate text-xs text-slate-500">${esc(detail(e))}</span></span>` +
        `<span class="hidden shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 sm:inline">${TYPE_LABEL[e.t]}</span></li>`;
      const head = (text: string) => `<li role="presentation" class="px-5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">${text}</li>`;
      const places = items.filter((e) => e.t !== 'camera');
      const cams = items.filter((e) => e.t === 'camera');
      list.innerHTML =
        (note ? `<li role="presentation" class="mx-2 mb-1 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">${esc(note)}</li>` : '') +
        (places.length ? head(result.mode === 'suggested' ? 'Popular' : 'Places and categories') + places.map((e) => row(e, items.indexOf(e))).join('') : '') +
        (cams.length ? head('Live cameras') + cams.map((e) => row(e, items.indexOf(e))).join('') : '') +
        `<li role="presentation" class="sticky bottom-0 mt-1 border-t border-slate-100 bg-white px-2 pt-1"><a href="/search/?q=${encodeURIComponent(q)}" data-all class="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-600 no-underline hover:bg-brand-50">` +
        `<span>${result.mode === 'exact' && result.total > items.length ? `See all ${result.total} results` : 'Open search results'} for “${esc(q)}”</span><span aria-hidden="true">→</span></a></li>`;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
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
      if (input.value.trim() && list.hidden) update();
    }));
    const update = async () => {
      // The search page shows its results in the page itself and switches the dropdown off.
      if (list.dataset.disabled) return close();
      const idx = await loadIndex();
      result = search(idx, input.value, 60);
      // Up to 4 places or categories, then up to 6 cameras, each group in relevance order; shown in that order so the
      // arrow keys move through the list as it appears.
      const places = result.items.filter((e) => e.t !== 'camera').slice(0, result.items.some((e) => e.t === 'camera') ? 4 : 8);
      const cams = result.items.filter((e) => e.t === 'camera').slice(0, 10 - places.length);
      items = [...places, ...cams];
      active = -1;
      render();
    };
    input.addEventListener('input', update);
    input.addEventListener('keydown', (ev) => {
      if (list.hidden) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (!items.length) return;
        active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        render();
        input.setAttribute('aria-activedescendant', `${list.id}-opt-${active}`);
        document.getElementById(`${list.id}-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
      } else if (ev.key === 'Escape') close();
    });
    list.addEventListener('mousedown', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest('[data-all]')) return; // a normal link
      const li = target.closest<HTMLElement>('[data-i]');
      if (li) { ev.preventDefault(); go(items[Number(li.dataset.i)]); }
    });
    input.addEventListener('blur', () => setTimeout(close, 150));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (active >= 0 && items[active]) return go(items[active]);
      if (!input.value.trim()) { input.focus(); return; }
      go();
    });
  });
}
