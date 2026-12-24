import type { APIRoute } from 'astro';
import { alleSeiten } from '../data/seiten';
import { adresse } from '../data/adresse';
export const GET: APIRoute = async ({ site }) => new Response(
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${(await alleSeiten()).map(([p]) => `<url><loc>${adresse(p, site)}</loc></url>`).join('\n')}\n</urlset>\n`,
  { headers: { 'Content-Type': 'application/xml' } });
