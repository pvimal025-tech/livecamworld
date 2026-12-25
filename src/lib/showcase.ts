// Cameras for the homepage hero and the Multi-Cam Wall's default line-up: named places from the design, used only while
// they are verified, playable on this site and live at a recent check; otherwise the next featured camera that is.
import { cameras, isVerified, canEmbed, shownStatus } from './data';
import type { Camera } from './data';

export const playableLive = (c: Camera) => isVerified(c) && canEmbed(c) && shownStatus(c) === 'live';

const SLOTS = [
  ['new-york-times-square-north-4k-earthcam', 'new-york-times-square-crossroads-earthcam'],
  // FNN first: on 2026-12-25 every preview image of the ANN stream returned 404.
  ['tokyo-shibuya-scramble-crossing-fnn', 'tokyo-shibuya-scramble-crossing-ann'],
  ['venice-rialto-bridge-palazzo-bembo', 'venice-grand-canal-ca-angeli', 'venice-grand-canal-hotel-san-cassiano'],
  ['mahali-mzuri-olare-motorogi', 'mara-river-main-crossing', 'mara-river-fig-tree-crossing'],
];

/** Four different cameras: Times Square, Shibuya, Venice and the Maasai Mara when available. */
export function showcase(): Camera[] {
  const used = new Set<string>();
  const backups = cameras.filter((c) => c.featured && playableLive(c));
  const out: Camera[] = [];
  for (const ids of SLOTS) {
    const c = ids.map((id) => cameras.find((x) => x.id === id && playableLive(x))).find((x) => x && !used.has(x.id))
      ?? backups.find((x) => !used.has(x.id));
    if (c) { used.add(c.id); out.push(c); }
  }
  return out;
}
