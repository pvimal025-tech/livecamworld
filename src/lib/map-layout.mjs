// Marker layout for the world map, shared by the build (first, server-rendered markers) and the browser (on zoom and
// resize), so both produce the same result. Pure functions, no DOM. Sizes are in screen pixels; `u` is map units per
// screen pixel at the current zoom, so markers keep a constant on-screen size.

/** On-screen sizes (px). */
export const SIZES = { marker: 4.5, cluster: 5.5, badge: 11, badgeWide: 13, cell: 6.5 };

/**
 * Group camera points that would overlap on screen. A group is drawn at the true position of its first member (points
 * are pre-sorted by importance), never at an invented average position.
 * @param {Array<[number, number]>} pts map coordinates, in priority order
 * @param {number} u map units per screen pixel
 * @param {{x:number,y:number,w:number,h:number}|null} view only groups whose marker is inside this box (plus margin)
 * @returns {Array<{i:number, n:number[]}>} i = index of the drawn point, n = indices of every member
 */
export function clusterPoints(pts, u, view = null) {
  const cell = SIZES.cell * u;
  const grid = new Map();
  const out = [];
  const key = (gx, gy) => gx * 100003 + gy;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    let host = null;
    for (let dx = -1; dx <= 1 && !host; dx++) for (let dy = -1; dy <= 1 && !host; dy++) {
      for (const g of grid.get(key(gx + dx, gy + dy)) ?? []) {
        const [hx, hy] = pts[g.i];
        if ((hx - x) ** 2 + (hy - y) ** 2 < cell * cell) { host = g; break; }
      }
    }
    if (host) { host.n.push(i); continue; }
    const g = { i, n: [i] };
    const k = key(gx, gy);
    (grid.get(k) ?? grid.set(k, []).get(k)).push(g);
    out.push(g);
  }
  if (!view) return out;
  const m = 20 * u;
  return out.filter((g) => {
    const [x, y] = pts[g.i];
    return x >= view.x - m && x <= view.x + view.w + m && y >= view.y - m && y <= view.y + view.h + m;
  });
}

/**
 * Choose which country count badges to show: larger counts first; a badge is hidden while it would sit on top of a
 * shown one (a little overlap is allowed). Zooming in spreads them out and reveals the rest.
 * @param {Array<{x:number,y:number,n:number}>} badges
 * @param {number} u map units per screen pixel
 * @param {number} overlap share of two radii that may overlap (lower = more overlap allowed); stricter on phones
 * @returns {boolean[]} visible flags, in the input order
 */
export function visibleBadges(badges, u, overlap = 0.78) {
  const order = badges.map((b, i) => i).sort((a, b) => badges[b].n - badges[a].n || a - b);
  const shown = [];
  const vis = badges.map(() => false);
  const r = (b) => (b.n >= 100 ? SIZES.badgeWide : SIZES.badge) * u;
  for (const i of order) {
    const b = badges[i];
    if (shown.every((s) => Math.hypot(s.x - b.x, s.y - b.y) >= (r(s) + r(b)) * overlap)) { vis[i] = true; shown.push(b); }
  }
  return vis;
}
