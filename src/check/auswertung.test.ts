import { describe, expect, it } from 'vitest';
import { branchen } from '../data/branchen';
import { auswerten, bereichsstatus, praxistest, type Antwort } from './auswertung';
import { bereiche, fragenkatalog } from './fragen';

const fragen = fragenkatalog.handwerk;
const alleJa = (): Antwort[] => Array.from({ length: 10 }, () => 'ja');

describe('Auswertung', () => {
  it.each([
    [0, 'Handlungsbedarf'], [1, 'Handlungsbedarf'], [2, 'Verbesserungspotenzial'],
    [3, 'Verbesserungspotenzial'], [4, 'Stärke'],
  ])('wertet %i Punkte als %s', (summe, status) => {
    expect(bereichsstatus(summe)).toBe(status);
  });

  it('wertet Ja mit 2, Teilweise mit 1 und Nein mit 0 Punkten', () => {
    const antworten: Antwort[] = ['nein', 'nein', 'teilweise', 'nein', 'ja', 'nein', 'ja', 'teilweise', 'ja', 'ja'];
    expect(auswerten(fragen, antworten)?.bereiche.map(({ punkte }) => punkte)).toEqual([0, 1, 2, 3, 4]);
  });

  it('wählt bei Gleichstand die früheste schwächste Antwort der Kundenreise', () => {
    const antworten = alleJa();
    antworten[0] = 'teilweise';
    antworten[3] = 'nein';
    antworten[4] = 'nein';
    expect(auswerten(fragen, antworten)?.ersterSchritt).toBe(fragen[3].schritt);
  });

  it('nimmt den ersten Schritt aus dem schwächsten Bereich', () => {
    const antworten = alleJa();
    antworten[1] = 'nein';
    antworten[8] = 'nein';
    antworten[9] = 'teilweise';
    const ergebnis = auswerten(fragen, antworten);
    expect(ergebnis?.ersterBereich).toBe('Digitalisierung');
    expect(ergebnis?.ersterSchritt).toBe(fragen[8].schritt);
  });

  it('empfiehlt bei voller Punktzahl einen Praxistest', () => {
    const ergebnis = auswerten(fragen, alleJa());
    expect(ergebnis?.ersterSchritt).toBe(praxistest);
    expect(ergebnis?.bereiche.every(({ status }) => status === 'Stärke')).toBe(true);
  });

  it('berechnet geänderte Antworten neu', () => {
    const antworten = alleJa();
    antworten[1] = 'nein';
    antworten[8] = 'teilweise';
    expect(auswerten(fragen, antworten)?.ersterSchritt).toBe(fragen[1].schritt);
    antworten[1] = 'ja';
    const ergebnis = auswerten(fragen, antworten);
    expect(ergebnis?.ersterSchritt).toBe(fragen[8].schritt);
    expect(ergebnis?.bereiche.map(({ punkte }) => punkte)).toEqual([4, 4, 4, 4, 3]);
  });

  it('liefert bei fehlenden Antworten noch kein Ergebnis', () => {
    const antworten: (Antwort | undefined)[] = alleJa();
    delete antworten[3];
    expect(auswerten(fragen, antworten)).toBeNull();
    expect(auswerten(fragen, ['ja'])).toBeNull();
  });
});

it('enthält je Katalog zwei vollständige Fragen pro Bereich in der Reihenfolge der Kundenreise', () => {
  // Branchen ohne eigenen Katalog bekommen „andere“, jeder Katalog muss zu einer echten Branche gehören
  const ids = [...branchen.map(({ id }) => id), 'andere'];
  expect(fragenkatalog).toHaveProperty('andere');
  for (const id of Object.keys(fragenkatalog)) expect(ids).toContain(id);
  for (const katalog of Object.values(fragenkatalog)) {
    expect(katalog.map(({ bereich }) => bereich)).toEqual(bereiche.flatMap((bereich) => [bereich, bereich]));
    expect(new Set(katalog.map(({ text }) => text)).size).toBe(10);
    for (const { text, schritt, begruendung, pruefpunkt } of katalog) {
      expect(text).toMatch(/\?$/);
      expect(schritt.trim()).not.toBe('');
      expect(begruendung.trim()).not.toBe('');
      expect(pruefpunkt.trim()).not.toBe('');
    }
  }
});
