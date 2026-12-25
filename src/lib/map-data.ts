/**
 * Camera points for the world map, in one fixed order shared by the map component (inline coordinates) and
 * /map-cameras.json (ids and tooltip details), so index i means the same camera in both. Verified locations only.
 * Priority order (featured, then live at the last check, then data order) decides which camera stands for a group.
 */
import { cameras, hasVerifiedLocation, shownStatus, countryByCode, cityBySlug, cardImage, continents, cameraDisplayName } from './data';
import { project } from './geo';

export const mapCameras = () =>
  cameras
    .filter(hasVerifiedLocation)
    .map((cam, k) => ({ cam, k, p: project(cam.longitude!, cam.latitude!), live: shownStatus(cam) === 'live' }))
    .sort((a, b) => Number(!!b.cam.featured) - Number(!!a.cam.featured) || Number(b.live) - Number(a.live) || a.k - b.k);

/** Inline point data: [x, y, continent index]. */
export const mapPoints = () => {
  const slugs = continents.map((c) => c.slug);
  return mapCameras().map(({ cam, p }) => [p[0], p[1], slugs.indexOf(countryByCode(cam.countryCode)?.continent ?? '')]);
};

/** Tooltip rows, same order: [id, name, flag, place, status at last check, last check date, thumbnail]. */
export const mapDetails = () =>
  mapCameras().map(({ cam }) => {
    const country = countryByCode(cam.countryCode);
    const place = [cityBySlug(cam.countryCode, cam.citySlug)?.name, country?.name].filter(Boolean).join(', ');
    return [cam.id, cameraDisplayName(cam), country?.flag ?? '', place, cam.availabilityStatus, cam.lastChecked ?? '', cardImage(cam).src];
  });
