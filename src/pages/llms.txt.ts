import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { cameras, cameraDisplayName, isVerified, isPageIndexable, countryIndexable, countriesWithCameras, countryUrl, countryByCode, cityBySlug, categoryBySlug, categoriesWithCameras, categoryIndexable, categoryUrl, camerasInCategory, verifiedCount, formatDate } from '../lib/data';
import type { Camera } from '../lib/data';

// One line per camera with the facts an answer engine needs: place, category, source and view.
const line = (c: Camera) => {
  const place = [cityBySlug(c.countryCode, c.citySlug)?.name, countryByCode(c.countryCode)?.name].filter(Boolean).join(', ');
  const facts = [isVerified(c) ? place : `Listed under ${place}; exact camera position unconfirmed`, categoryBySlug(c.category)?.name, `stream by ${c.sourceName}`, c.lastChecked && `${c.availabilityStatus === 'live' ? 'live' : c.availabilityStatus} at last check on ${formatDate(c.lastChecked)}`].filter(Boolean).join(' · ');
  const view = c.whatYouCanSee.length ? ` ${isVerified(c) ? 'Shows' : 'Listed views'}: ${c.whatYouCanSee.join('; ')}.` : '';
  return `- [${cameraDisplayName(c)}](${SITE.url}/camera/${c.id}/): ${c.originalName ? `${c.originalName}; ` : ''}${facts}.${view}`;
};

export const GET: APIRoute = () => {
  const verified = cameras.filter(isVerified);
  const body = `# ${SITE.name}

> ${SITE.description}

${SITE.name} is an independent directory of publicly available live webcams, mostly YouTube live streams embedded with YouTube's standard player. It does not host, record or rebroadcast video. Every camera carries explicit labels for verification status, location confirmation, embedding permission and availability at the last check. Reviewed listings may be eligible for indexing even if the exact position is unconfirmed. Location verification and availability are separate facts.

## Main sections
- [Explore cameras](${SITE.url}/cameras/): every listed camera with filters
- [Countries](${SITE.url}/countries/): cameras grouped by country
- [Cities](${SITE.url}/cities/): cameras grouped by city
- [Live webcams by type](${SITE.url}/live-cams/): cameras grouped by type of view
- [Where it is daytime now](${SITE.url}/daylight-now/): cities with cameras and their current daylight
- [Directory statistics](${SITE.url}/statistics/): how many cameras are listed and verified, by continent, country and type, rebuilt from the camera list at every deploy
- [World map](${SITE.url}/world-map/): interactive map
- Tools (not indexed): compare two to four cameras side by side with local time, daylight and last check; a multi-cam wall of chosen streams; favorites, collections and recently viewed, stored only in the visitor's browser
- [About and verification method](${SITE.url}/about/)
- [FAQ](${SITE.url}/faq/)

- [Viewing guides](${SITE.url}/guides/): using public streams, local daylight and comparing city views

## Live webcams by type
${categoriesWithCameras().filter((c) => categoryIndexable(c.slug)).map((c) => `- [${c.title}](${SITE.url}${categoryUrl(c)}): ${verifiedCount(camerasInCategory(c.slug))} verified cameras`).join('\n')}

## Countries with listed cameras
${countriesWithCameras().filter((c) => countryIndexable(c.code)).map((c) => `- [${c.name}](${SITE.url}${countryUrl(c)})`).join('\n') || '- None yet'}

## Verified cameras
${verified.map(line).join('\n') || '- Verification of the first cameras is in progress.'}

## Reviewed listings with unconfirmed exact camera position
${cameras.filter((c) => isPageIndexable(c) && !isVerified(c)).map(line).join('\n') || '- None.'}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
