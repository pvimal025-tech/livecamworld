// Dotted country silhouette used on country cards.
import type { APIRoute } from 'astro';
import { countriesWithCameras } from '../../../lib/data';
import { countrySilhouette } from '../../../lib/geo';

export function getStaticPaths() {
  return countriesWithCameras().map((c) => ({ params: { iso: c.isoNumeric } }));
}
export const GET: APIRoute = ({ params }) => {
  const shape = countrySilhouette(params.iso!, 200);
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><pattern id="d" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#5b98ff"/></pattern></defs><path d="${shape?.d ?? ''}" fill="url(#d)" stroke="#8fb4ff" stroke-width="1" stroke-linejoin="round"/></svg>`,
    { headers: { 'Content-Type': 'image/svg+xml' } },
  );
};
