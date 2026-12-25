// Country silhouettes as cacheable files, so card grids do not repeat the same outline inline on every page.
import type { APIRoute } from 'astro';
import { countriesWithCameras } from '../../lib/data';
import { countrySilhouette } from '../../lib/geo';

export function getStaticPaths() {
  return countriesWithCameras().map((c) => ({ params: { iso: c.isoNumeric } }));
}
export const GET: APIRoute = ({ params }) => {
  const shape = countrySilhouette(params.iso!, 200);
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="${shape?.d ?? ''}" fill="#173766" stroke="#5b98ff" stroke-width="1.2"/></svg>`,
    { headers: { 'Content-Type': 'image/svg+xml' } },
  );
};
