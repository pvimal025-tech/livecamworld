// Consent region test (src/lib/consent-region.ts): Europe is detected from the time zone OR the browser languages,
// so a European visitor whose device clock is set elsewhere is still asked before YouTube or GTM load.
import { inEurope } from '../src/lib/consent-region.ts';

const cases = [
  ['Europe/Paris', ['fr-FR'], true],
  ['America/New_York', ['de-DE', 'en'], true], // German browser, US clock
  ['Asia/Kolkata', ['en-GB'], true], // UK English
  ['UTC', ['pl'], true], // Polish, no region
  ['Atlantic/Canary', ['es-ES'], true],
  ['America/New_York', ['en-US'], false],
  ['Asia/Kolkata', ['en-IN', 'hi'], false],
  ['America/Sao_Paulo', ['pt-BR'], false],
  ['America/Montreal', ['fr-CA'], false],
  ['America/Mexico_City', ['es-MX', 'es'], false],
  ['Asia/Tokyo', ['ja'], false],
];
const bad = cases.filter(([tz, l, want]) => inEurope(tz, l) !== want);
if (bad.length) { console.error('Consent region test failed:', JSON.stringify(bad)); process.exit(1); }
console.log(`Consent region test passed: ${cases.length} time-zone and language cases.`);
