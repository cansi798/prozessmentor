import { getCollection } from 'astro:content';
import { branchen } from './branchen';
import { leistungen } from './leistungen';
/** Alle öffentlichen Seiten mit Kurzbeschreibung, Quelle für Sitemap und llms.txt */
export const alleSeiten = async (): Promise<[string, string][]> => [
  ['/', 'Startseite: Schluss mit Zettelwirtschaft'],
  ['/leistungen/', 'Leistungen im Überblick'],
  ...leistungen.map((l): [string, string] => [`/leistungen/${l.id}/`, `${l.name}: ${l.kurz}`]),
  ['/branchen/', '24 Firmenbeispiele aus zwölf Branchen, vorher und nachher'],
  ...branchen.map((b): [string, string] => [`/branchen/${b.id}/`, `${b.name}: ${b.ablaeufe.map((a) => a.titel).join(', ')}`]),
  ['/wissen/', 'Ratgeber nach Branche'],
  ...(await getCollection('wissen')).map((e): [string, string] => [`/wissen/${e.id}/`, e.data.titel]),
  ['/arbeitsweise/', 'Ablauf: hinsehen, aufräumen, digitalisieren'],
  ['/prozess-check/', 'Kostenloser Prozess-Check: zehn Fragen, Ergebnis sofort'],
  ['/erstgespraech/', 'Kostenloses Erstgespräch'],
  ['/ueber-mich/', 'Über mich'],
];
