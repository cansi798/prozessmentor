/** Neun Stationen eines Auftrags. Vier bleiben, fünf fallen weg. Zeichen wie in der Prozessanalyse. */
import type { Zeichen } from '../data/branchen';
export interface Station { art: Zeichen; name: string; bleibt: boolean; wirr: [number, number]; ding: 'telefon' | 'rechner' | 'bank' | 'drucker' | 'stapel' | 'uhr' | 'karren' }
export const stationen: Station[] = [
  { art: 'tun', name: 'Anfrage', bleibt: true, wirr: [-6.6, 3.0], ding: 'telefon' },
  { art: 'liegen', name: 'Zettel liegt im Auto', bleibt: false, wirr: [-6.2, -1.6], ding: 'stapel' },
  { art: 'tun', name: 'Angebot', bleibt: true, wirr: [-2.6, -3.6], ding: 'rechner' },
  { art: 'warten', name: 'Rückruf verpasst', bleibt: false, wirr: [-2.4, 0.6], ding: 'uhr' },
  { art: 'tun', name: 'Arbeit', bleibt: true, wirr: [-2.6, 4.4], ding: 'bank' },
  { art: 'liegen', name: 'Stunden sammeln', bleibt: false, wirr: [1.5, 4.0], ding: 'stapel' },
  { art: 'weg', name: 'Stapel ins Büro', bleibt: false, wirr: [1.7, -0.6], ding: 'karren' },
  { art: 'warten', name: 'Rechnung? Später.', bleibt: false, wirr: [2.6, -4.6], ding: 'uhr' },
  { art: 'tun', name: 'Rechnung', bleibt: true, wirr: [6.6, -2.6], ding: 'drucker' },
];
/** Reihenfolge, in der die Bremser rausfliegen */
export const bremser = stationen.flatMap((s, i) => (s.bleibt ? [] : [i]));
/** Ziel: alle Stationen auf einer Geraden, die bleibenden in gleichem Abstand. */
export const gerade: [number, number][] = [-6.6, -4.4, -2.2, 0, 2.2, 3.3, 4.4, 5.5, 6.6].map((x) => [x, 0]);

const halt = { tun: 0.5, weg: 0.15, pruefen: 0.4, warten: 1.9, liegen: 1.9 };
const takte: [number, number][] = [];
let summe = 0;
stationen.forEach((s, i) => { takte.push([summe, i]); summe += halt[s.art]; takte.push([summe, i]); if (i < stationen.length - 1) summe += 0.75; });
/** Heute: Der Auftrag hält an jeder Station, bei „warten“ und „liegen“ besonders lange. p und Ergebnis 0…1. */
export function stockend(p: number): number {
  const t = Math.min(Math.max(p, 0), 1) * summe;
  for (let i = 1; i < takte.length; i++) {
    if (t <= takte[i][0]) {
      const [a, u] = takte[i - 1], [b, v] = takte[i];
      const f = b === a ? 1 : (t - a) / (b - a);
      return (u + (v - u) * (f * f * (3 - 2 * f))) / (stationen.length - 1);
    }
  }
  return 1;
}
