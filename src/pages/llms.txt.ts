import type { APIRoute } from 'astro';
import { alleSeiten } from '../data/seiten';
import { faq } from '../data/fragen-antworten';
import { adresse } from '../data/adresse';
export const GET: APIRoute = async ({ site }) => new Response(`# Prozessmentor

> Prozessoptimierung und Digitalisierung für kleine Betriebe. Persönliche Begleitung von der Analyse bis zur Umsetzung, mit 24 Beispielabläufen aus zwölf Branchen.

Jede Seite gibt es auch als reinen Text: an die Adresse \`index.md\` anhängen.

## Seiten

${(await alleSeiten()).map(([p, t]) => `- [${t}](${adresse(p, site)})`).join('\n')}

## Häufige Fragen

${faq.map(([f, a]) => `### ${f}\n\n${a}`).join('\n\n')}
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
