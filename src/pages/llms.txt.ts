import type { APIRoute } from 'astro';
import { seiten } from '../data/seiten';
import { faq } from '../data/fragen-antworten';
import { adresse } from '../data/adresse';
export const GET: APIRoute = ({ site }) => new Response(`# Prozessmentor

> Persönliche Begleitung für Inhaber kleiner Betriebe, die ihren Kunden das Wiederkommen erleichtern wollen. Von der Analyse bis zur Umsetzung.

Jede Seite gibt es auch als reinen Text: an die Adresse \`index.md\` anhängen.

## Seiten

${seiten.map(([p, t]) => `- [${t}](${adresse(p, site)})`).join('\n')}

## Häufige Fragen

${faq.map(([f, a]) => `### ${f}\n\n${a}`).join('\n\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
