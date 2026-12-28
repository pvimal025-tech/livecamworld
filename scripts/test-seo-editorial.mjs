import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const store = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const cams = store('src/data/cameras.json');
const guides = store('src/data/editorial-guides.json');
const read = p => fs.readFileSync(path.join('dist', p, 'index.html'), 'utf8');
const decode = s => s.replace(/&amp;/g,'&').replace(/&#39;|&#x27;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const title = s => decode(s.match(/<title>([^<]*)<\/title>/)[1]);
const desc = s => decode(s.match(/<meta name="description" content="([^"]*)"/)[1]);
const titles = new Set(), descriptions = new Set();
for (const c of cams.filter(c=>c.listed)) {
  const route = 'camera/'+c.id;
  const s = read(route); const t = title(s), d = desc(s);
  assert(t.includes('Live Webcam'), route+' target keyword missing');
  assert(t.length<=60, route+' title length '+t.length);
  assert(d.length<=155, route+' description length '+d.length);
  assert(d.includes('No sign-up')||d.includes('no sign-up'), route+' no sign-up missing');
  assert(!titles.has(t), route+' duplicate title');titles.add(t);
  assert(!descriptions.has(d),route+' duplicate meta');descriptions.add(d);
  assert(s.includes('https://globelivecams.com/'+route+'/'), route+' canonical path missing');
  assert(s.includes('What can you see on this webcam?') || !c.whatYouCanSee.length, route+' missing view section');
  assert(s.includes('does not host or record this video'), route+' ownership disclosure missing');
  // Verified cameras get viewing guidance: their own sourced tips when they have them, otherwise the category advice.
  if (c.verificationStatus==='verified') assert(c.viewingTips?.length ? s.includes('Tips for watching this camera') : s.includes('Best time to watch and what to look for'),route+' viewing guidance missing');
  if (c.verificationStatus!=='verified') assert(!s.includes('"@type":"VideoObject"'),route+' unverified video markup');
}
const siteMap = fs.readFileSync('dist/sitemap-pages.xml','utf8');
for (const g of guides) {
  const s = read('guides/'+g.slug);
  assert(s.includes('"@type":"Article"'));
  assert(siteMap.includes('/guides/'+g.slug+'/'));
  assert(!s.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),g.slug+' unexpected ad library');
}
console.log('Editorial SEO checks passed: '+titles.size+' unique camera titles and meta descriptions; '+guides.length+' editorial articles.');
