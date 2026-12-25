// /ads.txt: tells ad buyers which publisher ids may sell ads on this site. Built from ADS.client in config.ts.
import type { APIRoute } from 'astro';
import { ADS } from '../config';

export const GET: APIRoute = () => {
  // Only a well-formed id ("ca-pub-" + digits); a typo or placeholder never reaches the file.
  const pub = /^ca-pub-\d{10,20}$/.test(ADS.client) ? ADS.client.replace(/^ca-/, '') : '';
  const body = pub
    ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`
    : '# No advertising partners yet.\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
