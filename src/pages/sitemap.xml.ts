import type { APIRoute } from 'astro';
import { sitemapIndex, xmlHeaders } from '../lib/sitemap';

/** Sitemap index: the one address to submit to search engines. */
export const GET: APIRoute = () => new Response(sitemapIndex(), { headers: xmlHeaders });
