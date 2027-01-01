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
// Reviewed titles and descriptions for pages with demonstrated search demand (src/data/search-overrides.json, doc 40).
const reviewedCams = store('src/data/search-overrides.json').camera;
const titles = new Set(), descriptions = new Set();
for (const c of cams.filter(c=>c.listed)) {
  const route = 'camera/'+c.id;
  const s = read(route); const t = title(s), d = desc(s);
  const r = reviewedCams[c.id];
  if (r) {
    // Led by the searched place name; still says what it is (a camera) and that it is live.
    assert(t.startsWith(r.title), route+' reviewed title not applied');
    assert(/\b(web)?cam(era)?\b/i.test(t) && /\blive\b/i.test(t), route+' reviewed title lacks a camera word or "live"');
    const playable = c.verificationStatus==='verified' && c.availabilityStatus!=='offline' && c.embeddingPermission==='allowed' && !c.embedHold;
    assert(playable ? d===r.description : d!==r.description, route+(playable ? ' reviewed description not applied' : ' reviewed description shown although the stream is not playable'));
  } else {
    assert(t.includes('Live Webcam'), route+' target keyword missing');
    assert(d.includes('No sign-up')||d.includes('no sign-up'), route+' no sign-up missing');
  }
  assert(t.length<=60, route+' title length '+t.length);
  assert(d.length<=155, route+' description length '+d.length);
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
// Reviewed city titles, with {count} filled from the data and switched off after 'until'.
const today = new Date().toISOString().slice(0, 10);
const cityPath = { 'US/new-orleans': 'usa-live-cams/new-orleans' };
for (const [key, r] of Object.entries(store('src/data/search-overrides.json').city)) {
  const s = read(cityPath[key]); const t = title(s), d = desc(s);
  const n = cams.filter((c) => c.listed && `${c.countryCode}/${c.citySlug}` === key).length;
  if (!r.until || today <= r.until) {
    assert(t.startsWith(r.title), key+' reviewed city title not applied');
    assert(d === r.description.replaceAll('{count}', String(n)), key+' reviewed city description not applied or count stale');
  } else assert(!t.startsWith(r.title), key+' reviewed city title still shown after '+r.until);
  assert(t.length<=60 && d.length<=155, key+' reviewed city title or description too long');
}
// Seasonal guide links appear on the pages of the cities they cover only between their dates (src/lib/seasonal.ts).
for (const g of guides.filter((g) => g.promote)) {
  const on = g.promote.from <= today && today <= g.promote.until;
  const home = fs.readFileSync('dist/index.html', 'utf8');
  assert(home.includes(`href="/guides/${g.slug}/" data-seasonal-link`) === on, g.slug+' homepage seasonal link '+(on ? 'missing' : 'shown out of season'));
  for (const key of g.promote.cities) {
    const city = cams.find((c) => c.listed && `${c.countryCode}/${c.citySlug}` === key);
    assert(city, g.slug+': no listed camera in '+key);
    const s = read('camera/'+city.id);
    assert(s.includes(`href="/guides/${g.slug}/" class="font-semibold"`) === on, g.slug+' camera-page seasonal link wrong on '+city.id);
  }
}
// Localized spotlights: every listed item is a verified, playable camera in that country, linked from the page.
const spot = store('src/i18n/spotlights.json');
for (const [loc, byCountry] of Object.entries(spot)) {
  if (loc.startsWith('_')) continue;
  for (const [cc, sp] of Object.entries(byCountry)) {
    const page = fs.readdirSync(path.join('dist', loc)).find((d) => d.endsWith('-live-cams') && fs.existsSync(path.join('dist', loc, d, 'index.html')) && read(path.join(loc, d)).includes('data-spotlight'));
    assert(page, `${loc}/${cc}: spotlight section missing`);
    const s = read(path.join(loc, page));
    for (const it of sp.items) {
      const c = cams.find((x) => x.id === it.id);
      assert(c && c.countryCode === cc, `${loc}/${cc}: spotlight camera ${it.id} unknown or in another country`);
      const shown = c.listed && c.verificationStatus === 'verified' && c.embeddingPermission === 'allowed' && !c.embedHold;
      assert(s.includes(`href="/camera/${it.id}/"`) === shown || !shown, `${loc}/${cc}: spotlight camera ${it.id} not linked`);
    }
  }
}
console.log('Editorial SEO checks passed: '+titles.size+' unique camera titles and meta descriptions; '+guides.length+' editorial articles.');
