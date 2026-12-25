// Cameras that are not in the first page of /cameras/. The explorer script turns each row into a card.
import type { APIRoute } from 'astro';
import { cameras, mixedByCountry, countryByCode, cityBySlug, categoryBySlug, cardImage, cameraHeading, shownStatus } from '../../lib/data';

export const GET: APIRoute = () => {
  const rows = mixedByCountry(cameras).slice(48).map((c) => {
    const country = countryByCode(c.countryCode);
    const place = [cityBySlug(c.countryCode, c.citySlug)?.name, country?.name].filter(Boolean).join(', ');
    return {
      id: c.id, n: c.name, h: cameraHeading(c), p: place, pf: `${country?.flag ?? ''} ${place}`.trim(), cc: c.countryCode, ci: c.citySlug ?? '',
      co: country?.continent ?? '', ca: c.category, v: c.verificationStatus, a: shownStatus(c),
      s: `${c.name} ${place} ${categoryBySlug(c.category)?.name ?? ''}`.toLowerCase(), d: c.addedDate, t: cardImage(c).src, lc: c.lastChecked ?? null,
    };
  });
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};