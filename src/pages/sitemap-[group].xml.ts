import type { APIRoute } from 'astro';
import { sitemapFile, sitemapGroups, xmlHeaders } from '../lib/sitemap';

export const getStaticPaths = () => sitemapGroups.map((group) => ({ params: { group } }));
export const GET: APIRoute = ({ params }) => new Response(sitemapFile(params.group!), { headers: xmlHeaders });
