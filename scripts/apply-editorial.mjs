// Applies a reviewed editorial batch (docs/seo/editorial/batch-*.json) to src/data/cameras.json.
//   node scripts/apply-editorial.mjs docs/seo/editorial/batch-01-2026-12-28.json [--dry]
// Per camera it sets description, and when given whatYouCanSee and viewingTips; sources become the owner's stream page
// followed by the batch's sources; editorialReviewedAt and contentUpdatedAt become the batch's reviewedAt date, and a line
// is added to notes. Nothing else changes: verification, location, availability and naming stay as they are.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../src/data/cameras.json', import.meta.url));
const [batchPath, ...flags] = process.argv.slice(2);
if (!batchPath) { console.error('Usage: node scripts/apply-editorial.mjs <batch.json> [--dry]'); process.exit(1); }
const dry = flags.includes('--dry');
const batch = JSON.parse(readFileSync(batchPath, 'utf8'));
const raw = readFileSync(FILE, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
const cameras = JSON.parse(raw);
const day = batch.reviewedAt;
if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '')) throw new Error('batch.reviewedAt must be YYYY-MM-DD');
const batchName = batchPath.replace(/\\/g, '/').split('/').pop();
let changed = 0;
for (const [id, e] of Object.entries(batch.cameras)) {
  const c = cameras.find((x) => x.id === id);
  if (!c) throw new Error(`unknown camera ${id}`);
  if (!e.description?.trim()) throw new Error(`${id}: description is required`);
  c.description = e.description.trim();
  if (e.whatYouCanSee) c.whatYouCanSee = e.whatYouCanSee;
  if (e.viewingTips?.length) c.viewingTips = e.viewingTips; else delete c.viewingTips;
  const owner = { title: `Stream description by ${c.sourceName} on YouTube`, url: c.sourceUrl };
  c.sources = [owner, ...(e.sources ?? []).filter((s) => s.url !== owner.url)];
  c.editorialReviewedAt = day;
  c.contentUpdatedAt = day;
  const line = `Text rewritten ${day} from the owner's stream description and the listed sources (${batchName}).`;
  c.notes = c.notes ? (c.notes.includes(line) ? c.notes : `${c.notes} ${line}`) : line;
  changed++;
}
const out = JSON.stringify(cameras, null, 2).replace(/\n/g, eol) + eol;
if (!dry) writeFileSync(FILE, out);
console.log(`${dry ? 'Would update' : 'Updated'} ${changed} cameras from ${batchName}.`);
