/**
 * Verified Global Webcam Coverage Index: figures calculated at build time from the camera and city data only.
 * Nothing here is observed or typed in: "in daylight" is the sun calculation at each camera's listed coordinates.
 */
import { sunHeight } from './sun';

export interface CoverageCamera { latitude?: number | null; longitude?: number | null; availabilityStatus?: string; locationVerified?: boolean; editorialReviewedAt?: string | null }

export const COVERAGE_DAYS: [number, number, string][] = [[3, 20, '20 March'], [6, 21, '21 June'], [12, 21, '21 December']];

/** For each whole UTC hour (sampled at hh:30) of a reference day, how many cameras have the sun above the horizon. */
export function daylightByHour(cams: CoverageCamera[], year: number, month: number, day: number): number[] {
  const placed = cams.filter((c) => typeof c.latitude === 'number' && typeof c.longitude === 'number');
  return Array.from({ length: 24 }, (_, h) => placed.filter((c) => sunHeight(c.latitude!, c.longitude!, new Date(Date.UTC(year, month - 1, day, h, 30))) > 0).length);
}

/** Latitude bands, so readers can see where coverage is thin. */
export function latitudeBands(cams: CoverageCamera[]) {
  const lat = cams.map((c) => c.latitude).filter((x): x is number => typeof x === 'number');
  return [
    { name: 'Arctic (north of 66.6° N)', n: lat.filter((x) => x > 66.56).length },
    { name: 'Northern mid-latitudes (23.4° N to 66.6° N)', n: lat.filter((x) => x > 23.44 && x <= 66.56).length },
    { name: 'Tropics (23.4° S to 23.4° N)', n: lat.filter((x) => Math.abs(x) <= 23.44).length },
    { name: 'Southern mid-latitudes (66.6° S to 23.4° S)', n: lat.filter((x) => x < -23.44 && x >= -66.56).length },
    { name: 'Antarctic (south of 66.6° S)', n: lat.filter((x) => x < -66.56).length },
  ];
}
