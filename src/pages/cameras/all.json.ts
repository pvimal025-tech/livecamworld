// Every listed camera in a compact form, for the tools that work in the browser: Random Teleport, the Sunrise and
// Sunset tab on the homepage, the Multi-Cam Wall and My Favorites. Fetched only when a visitor uses one of them.
// The browser re-applies the 7-day freshness rule (src/lib/freshness.mjs) to "a" with the date in "c".
import type { APIRoute } from 'astro';
import type { CamRow } from '../../scripts/cams';
import { cameras, countryByCode, cityBySlug, cardImage, cameraTimeZone, shownStatus, canEmbed, isVerified, hasVerifiedLocation, cameraDisplayName } from '../../lib/data';

export const GET: APIRoute = () => {
  const rows: CamRow[] = cameras.map((c) => {
    const country = countryByCode(c.countryCode);
    const city = cityBySlug(c.countryCode, c.citySlug);
    return {
      id: c.id, n: cameraDisplayName(c), p: [city?.name, country?.name].filter(Boolean).join(', '), f: country?.flag ?? '', co: country?.name ?? '',
      cc: c.countryCode, t: cardImage(c).src, y: c.youtubeVideoId, ca: c.category, a: shownStatus(c), c: c.lastChecked ?? null,
      v: isVerified(c) ? 1 : 0, e: canEmbed(c) ? 1 : 0, z: cameraTimeZone(c),
      ...(hasVerifiedLocation(c) ? { la: +c.latitude!.toFixed(3), lo: +c.longitude!.toFixed(3) } : {}),
    };
  });
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};
