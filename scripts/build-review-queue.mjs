// Builds the local human-review tool: review/index.html (one self-contained file, opened from disk; never deployed,
// it is outside public/ and dist/).
//   npm run review:build                 representative sample of AI-researched cameras (2 per editorial batch, varied)
//   npm run review:build -- --ids a,b,c  these cameras
//   npm run review:build -- --all        every camera with AI-assisted research and no human decision yet
// The person reviewing opens the file, checks each claim against the linked sources and the stream, and records
// approve / reject / request corrections plus a moderation verdict. Decisions stay in the browser (localStorage) until
// "Export decisions" saves a JSON file, which `npm run review:apply -- <file>` writes into the data.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { contentIssues, repetitiveText, sourceEvidence, usageTerms } from '../src/lib/quality.ts';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const cams = JSON.parse(readFileSync(new URL('src/data/cameras.json', root), 'utf8'));
const human = JSON.parse(readFileSync(new URL('docs/cameras/human-review.json', root), 'utf8')).cameras ?? {};
const ctx = { humanReview: new Set(Object.keys(human)), repetitive: repetitiveText(cams) };

// Which editorial batch wrote each camera's text, and with what method statement.
const batchDir = new URL('docs/seo/editorial/', root);
const batchOf = new Map();
for (const f of readdirSync(batchDir).filter((f) => /^batch-.*\.json$/.test(f)).sort()) {
  const b = JSON.parse(readFileSync(new URL(f, batchDir), 'utf8'));
  for (const id of Object.keys(b.cameras ?? {})) batchOf.set(id, { file: f, method: b.method ?? '' });
}

const eligible = cams.filter((c) => c.listed && c.editorialReviewedAt && !c.humanReview);
let pick;
if (args.includes('--ids')) { const ids = args[args.indexOf('--ids') + 1].split(','); pick = cams.filter((c) => ids.includes(c.id)); }
else if (args.includes('--all')) pick = eligible;
else {
  // Representative sample: per batch, the two cameras of different categories with the longest texts (most claims).
  const byBatch = new Map();
  for (const c of eligible) { const b = batchOf.get(c.id)?.file ?? 'unbatched'; byBatch.set(b, [...(byBatch.get(b) ?? []), c]); }
  pick = [];
  for (const list of byBatch.values()) {
    const sorted = [...list].sort((a, b) => b.description.length - a.description.length);
    const first = sorted[0]; const second = sorted.find((c) => c.category !== first.category) ?? sorted[1];
    pick.push(...[first, second].filter(Boolean));
  }
}

// Each sentence of the description is one claim to check; the reviewer ticks those that the sources support.
const claims = (s) => s.split(/(?<=[.!?])\s+(?=[A-Z0-9"'‘(])/).map((x) => x.trim()).filter(Boolean);
const items = pick.map((c) => ({
  id: c.id, url: `https://globelivecams.com/camera/${c.id}/`, name: c.name, category: c.category,
  description: c.description, whatYouCanSee: c.whatYouCanSee, viewingTips: c.viewingTips ?? [],
  claims: claims(c.description), sources: c.sources ?? [], operator: c.sourceName, stream: c.sourceUrl,
  location: { lat: c.latitude, lon: c.longitude, verified: !!c.locationVerified, map: c.latitude != null ? `https://www.openstreetmap.org/?mlat=${c.latitude}&mlon=${c.longitude}#map=17/${c.latitude}/${c.longitude}` : '' },
  status: { availability: c.availabilityStatus, lastChecked: c.lastChecked, embedding: c.embeddingPermission },
  usageTerms: usageTerms(c), sourceEvidence: sourceEvidence(c), issues: contentIssues(c, ctx),
  research: { reviewedAt: c.editorialReviewedAt, batch: batchOf.get(c.id)?.file ?? '', method: batchOf.get(c.id)?.method ?? '' },
}));

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Camera review (${items.length})</title><style>
body{font:15px/1.5 system-ui,sans-serif;margin:0;background:#f4f6f9;color:#1b2533}header{position:sticky;top:0;background:#0f1b2d;color:#fff;padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;z-index:2}
header input{padding:6px 8px;border-radius:6px;border:0}button{cursor:pointer;border:0;border-radius:6px;padding:7px 12px;background:#2563eb;color:#fff;font-weight:600}
main{max-width:980px;margin:0 auto;padding:16px}.cam{background:#fff;border-radius:12px;padding:16px 18px;margin:0 0 16px;box-shadow:0 1px 3px #0002}
.cam h2{margin:0 0 4px;font-size:18px}.meta{color:#5b6677;font-size:13px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;font-size:13px;margin:10px 0}
.claims label{display:block;padding:4px 0;border-bottom:1px solid #eef1f5}.issues{color:#b45309}.done{outline:3px solid #16a34a}.fix{outline:3px solid #d97706}.rej{outline:3px solid #dc2626}
fieldset{border:1px solid #d8dee8;border-radius:8px;margin:10px 0;padding:8px 12px}textarea{width:100%;min-height:54px;box-sizing:border-box}@media(max-width:700px){.grid{grid-template-columns:1fr}}
</style></head><body><header><strong>Camera review</strong><span id="progress"></span>
<label>Reviewer <input id="reviewer" placeholder="your name" required></label><button id="export">Export decisions</button>
<span style="font-size:12px;opacity:.8">Decisions are kept in this browser until exported. Nothing is sent anywhere.</span></header><main>
<p>For each camera: open the stream and the sources, tick every claim the sources support, watch the stream long enough to judge it, then choose a decision. <b>Approve</b> only if every claim is supported and nothing is missing that a visitor needs. The text was written with AI-assisted research (see each camera's method); your decision is the human review.</p>
<div id="list"></div></main><script>
const ITEMS=${JSON.stringify(items).replace(/</g, '\\u003c')};
const KEY='glc-review-decisions';const store=()=>JSON.parse(localStorage.getItem(KEY)||'{}');const save=(d)=>localStorage.setItem(KEY,JSON.stringify(d));
const esc=(s)=>String(s??'').replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list=document.getElementById('list');const rv=document.getElementById('reviewer');rv.value=localStorage.getItem(KEY+'-who')||'';rv.onchange=()=>localStorage.setItem(KEY+'-who',rv.value.trim());
function render(){const d=store();list.innerHTML=ITEMS.map((c)=>{const s=d[c.id]||{};return '<section class="cam '+({approved:'done',corrections:'fix',rejected:'rej'}[s.decision]||'')+'" data-id="'+c.id+'">'+
'<h2>'+esc(c.name)+'</h2><div class="meta"><a href="'+c.url+'" target="_blank">'+c.url+'</a> · '+esc(c.category)+' · research '+esc(c.research.reviewedAt)+' ('+esc(c.research.batch)+')</div>'+
'<div class="grid"><div><b>Stream</b>: <a href="'+esc(c.stream)+'" target="_blank">'+esc(c.operator)+'</a> · '+esc(c.status.availability)+' at '+esc(c.status.lastChecked)+' · embedding '+esc(c.status.embedding)+'</div>'+
'<div><b>Location</b>: '+esc(c.location.lat)+', '+esc(c.location.lon)+' ('+(c.location.verified?'position verified':'city only')+') '+(c.location.map?'<a href="'+c.location.map+'" target="_blank">map</a>':'')+'</div>'+
'<div><b>Owner terms</b>: '+esc(c.usageTerms)+' · <b>sources</b>: '+esc(c.sourceEvidence)+'</div><div class="issues">'+(c.issues.length?'<b>Open issues</b>: '+esc(c.issues.join('; ')):'No automated content issue')+'</div></div>'+
'<fieldset><legend>Claims (tick each one the sources support)</legend><div class="claims">'+c.claims.map((t,i)=>'<label><input type="checkbox" data-claim="'+i+'"'+((s.claims||[]).includes(i)?' checked':'')+'> '+esc(t)+'</label>').join('')+'</div>'+
'<p><b>What you can see</b>: '+esc(c.whatYouCanSee.join(' · '))+(c.viewingTips.length?'<br><b>Tips</b>: '+esc(c.viewingTips.join(' · ')):'')+'</p>'+
'<p><b>Sources</b>: '+c.sources.map((x)=>'<a href="'+esc(x.url)+'" target="_blank">'+esc(x.title)+'</a>').join(' · ')+'</p><details><summary>Research method</summary><p>'+esc(c.research.method)+'</p></details></fieldset>'+
'<fieldset><legend>Decision</legend>'+['approved','corrections','rejected'].map((v)=>'<label><input type="radio" name="d-'+c.id+'" value="'+v+'"'+(s.decision===v?' checked':'')+'> '+({approved:'Approve',corrections:'Request corrections',rejected:'Reject'}[v])+'</label> ').join('')+
' &nbsp; | &nbsp; Stream watched: '+['cleared','concern','not-checked'].map((v)=>'<label><input type="radio" name="m-'+c.id+'" value="'+v+'"'+((s.moderation||'not-checked')===v?' checked':'')+'> '+({cleared:'appropriate',concern:'concern',['not-checked']:'not watched'}[v])+'</label> ').join('')+
'<textarea data-notes placeholder="Corrections needed, wrong claims, missing information, moderation concerns">'+esc(s.notes||'')+'</textarea></fieldset></section>';}).join('');
const n=Object.values(d).filter((x)=>x.decision).length;document.getElementById('progress').textContent=n+' of '+ITEMS.length+' decided';}
list.addEventListener('change',(e)=>{const sec=e.target.closest('[data-id]');if(!sec)return;const id=sec.dataset.id;const d=store();const s=d[id]||{};
s.claims=[...sec.querySelectorAll('[data-claim]:checked')].map((x)=>+x.dataset.claim);s.claimCount=sec.querySelectorAll('[data-claim]').length;
s.decision=(sec.querySelector('input[name="d-'+id+'"]:checked')||{}).value;s.moderation=(sec.querySelector('input[name="m-'+id+'"]:checked')||{}).value||'not-checked';
s.notes=sec.querySelector('[data-notes]').value.trim();s.date=new Date().toISOString().slice(0,10);d[id]=s;save(d);render();});
document.getElementById('export').onclick=()=>{const who=rv.value.trim();if(!who){alert('Enter your name as reviewer first.');rv.focus();return;}
const d=store();const out={exported:new Date().toISOString(),reviewer:who,decisions:Object.fromEntries(Object.entries(d).filter(([,v])=>v.decision))};
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));a.download='review-decisions-'+out.exported.slice(0,10)+'.json';a.click();};
render();</script></body></html>`;
mkdirSync(new URL('review/', root), { recursive: true });
writeFileSync(new URL('review/index.html', root), html);
writeFileSync(new URL('review/queue.json', root), JSON.stringify({ generated: new Date().toISOString().slice(0, 10), count: items.length, cameras: items.map((i) => i.id) }, null, 2) + '\n');
console.log(`review/index.html: ${items.length} cameras (${[...new Set(items.map((i) => i.research.batch))].length} batches). Open it in a browser, then npm run review:apply -- <exported file>.`);
