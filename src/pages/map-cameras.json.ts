// Camera ids and tooltip details for the world map, loaded after the page is idle or when a visitor first touches the
// map. Generated from the camera data at build time (verified locations only) in the same order as the map's inline
// points, so it never drifts from the camera pages. The browser applies the 7-day freshness rule to status and date.
import type { APIRoute } from 'astro';
import { mapDetails } from '../lib/map-data';

export const GET: APIRoute = () => new Response(JSON.stringify(mapDetails()), { headers: { 'Content-Type': 'application/json' } });
