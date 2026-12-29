// Writes a person's exported review decisions into src/data/cameras.json.
//   npm run review:apply -- review-decisions-2027-01-05.json
// Only decisions the reviewer actually made are written. "approved" is accepted only when every claim was ticked as
// supported; otherwise it is recorded as "corrections". Rejected and corrections decisions are also logged in
// docs/cameras/human-review-log.json so recurring inaccuracies are visible (see docs/cameras/MAINTENANCE.md).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const file = process.argv[2];
if (!file || !existsSync(file)) { console.error('Usage: npm run review:apply -- <exported decisions file>'); process.exit(1); }
const input = JSON.parse(readFileSync(file, 'utf8'));
const reviewer = String(input.reviewer ?? '').trim();
if (!reviewer) { console.error('The export has no reviewer name; nothing written.'); process.exit(1); }
const today = new Date().toISOString().slice(0, 10);

const camsUrl = new URL('src/data/cameras.json', root);
const rawCams = readFileSync(camsUrl, 'utf8');
const eol = rawCams.includes('\r\n') ? '\r\n' : '\n';
const cams = JSON.parse(rawCams);
const byId = new Map(cams.map((c) => [c.id, c]));
const logUrl = new URL('docs/cameras/human-review-log.json', root);
const log = existsSync(logUrl) ? JSON.parse(readFileSync(logUrl, 'utf8')) : { entries: [] };

let written = 0; const problems = [];
for (const [id, d] of Object.entries(input.decisions ?? {})) {
  const c = byId.get(id);
  if (!c) { problems.push(`${id}: no such camera`); continue; }
  if (!['approved', 'rejected', 'corrections'].includes(d.decision)) { problems.push(`${id}: no decision`); continue; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date ?? '') || d.date > today) { problems.push(`${id}: invalid or future date ${d.date}`); continue; }
  let decision = d.decision;
  const allClaims = Number.isInteger(d.claimCount) && (d.claims ?? []).length === d.claimCount;
  if (decision === 'approved' && !allClaims) { decision = 'corrections'; problems.push(`${id}: approved with unticked claims, recorded as corrections`); }
  const moderation = ['cleared', 'concern', 'not-checked'].includes(d.moderation) ? d.moderation : 'not-checked';
  c.humanReview = { decision, date: d.date, reviewer, moderation, notes: String(d.notes ?? '').slice(0, 1000) };
  if (decision !== 'approved' || moderation === 'concern') log.entries.push({ id, decision, moderation, date: d.date, reviewer, notes: c.humanReview.notes });
  written++;
}
writeFileSync(camsUrl, JSON.stringify(cams, null, 2).replace(/\n/g, eol) + eol);
writeFileSync(logUrl, JSON.stringify(log, null, 2) + '\n');
console.log(`${written} decisions written by ${reviewer}.`);
for (const p of problems) console.log('  note: ' + p);
const recent = log.entries.filter((e) => e.decision !== 'approved');
const reviewedCount = cams.filter((c) => c.humanReview).length;
if (reviewedCount >= 10 && recent.length / reviewedCount > 0.2)
  console.log(`\n${recent.length} of ${reviewedCount} reviewed cameras needed corrections or were rejected (>20%): review the rest of that batch in full before approving more (npm run review:build -- --all).`);
