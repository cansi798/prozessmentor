import { branchen } from './branchen';
export const seiten: [string, string][] = [
  ['/', 'Startseite: Kunden das Wiederkommen erleichtern'],
  ['/arbeitsweise/', 'Arbeitsweise: erst optimieren, dann investieren'],
  ['/branchen/', 'Branchen im Überblick'],
  ...branchen.map((b): [string, string] => [`/branchen/${b.id}/`, `${b.name}: ${b.kurz}`]),
  ['/prozess-check/', 'Kostenloser Prozess-Check: zehn Fragen, Ergebnis sofort'],
  ['/erstgespraech/', 'Kostenloses Erstgespräch'],
  ['/ueber-mich/', 'Über mich'],
  ['/wissen/', 'Wissen & Impulse'],
  ['/wissen/selbsttest-kundenanfrage/', 'Leitfaden: die eigene Kundenanfrage testen'],
];
