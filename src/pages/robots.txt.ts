import type { APIRoute } from 'astro';
import { adresse } from '../data/adresse';
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${adresse('/sitemap.xml', site)}\n`);
