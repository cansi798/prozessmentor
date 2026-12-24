import { bereiche, type Bereich, type Frage } from './fragen';

export const antwortoptionen = [
  { wert: 'ja', text: 'Ja' },
  { wert: 'teilweise', text: 'Teilweise' },
  { wert: 'nein', text: 'Nein' },
] as const;

export type Antwort = (typeof antwortoptionen)[number]['wert'];
export type Antworten = readonly (Antwort | undefined)[];

const punkte: Record<Antwort, number> = { ja: 2, teilweise: 1, nein: 0 };

export function bereichsstatus(summe: number) {
  if (summe < 2) return 'Handlungsbedarf';
  if (summe < 4) return 'Verbesserungspotenzial';
  return 'Stärke';
}

export const praxistest = 'Spielen Sie mit einer Person von außen einen typischen Kundenweg durch. Fragen Sie an jeder Station, ob klar ist, was als Nächstes passiert.';

export function auswerten(fragen: readonly Frage[], antworten: Antworten) {
  if (fragen.length !== bereiche.length * 2 || antworten.length !== fragen.length) return null;

  const beantwortet = fragen.flatMap((frage, index) => {
    const antwort = antworten[index];
    return antwort === undefined ? [] : [{ frage, punkte: punkte[antwort] }];
  });
  if (beantwortet.length !== fragen.length) return null;

  function jeBereich(bereich: Bereich) {
    const eintraege = beantwortet.filter(({ frage }) => frage.bereich === bereich);
    const summe = eintraege.reduce((gesamt, eintrag) => gesamt + eintrag.punkte, 0);
    const zuerst = schwachstelle(eintraege);
    return {
      bereich,
      punkte: summe,
      status: bereichsstatus(summe),
      empfehlung: zuerst?.frage ?? {
        schritt: 'Spielen Sie diesen Abschnitt des Kundenwegs mit einer Person von außen durch.',
        begruendung: 'Ein Test zeigt, ob die Abläufe auch für neue Kunden verständlich sind.',
        pruefpunkt: 'Fragen Sie, ob der nächste Schritt ohne Hilfe klar war.',
      },
    };
  }

  const ergebnis = bereiche.map(jeBereich);
  // Der erste Schritt kommt aus dem schwächsten Bereich, bei Gleichstand aus dem früheren
  const schwach = ergebnis.reduce((a, b) => (b.punkte < a.punkte ? b : a));
  const stark = schwach.punkte === 4;
  return {
    bereiche: ergebnis,
    ersterBereich: stark ? undefined : schwach.bereich,
    ersterSchritt: stark ? praxistest : schwach.empfehlung.schritt,
  };
}

function schwachstelle<T extends { punkte: number }>(eintraege: readonly T[]): T | undefined {
  let minimum: T | undefined;
  for (const eintrag of eintraege) {
    if (eintrag.punkte < (minimum?.punkte ?? 2)) minimum = eintrag;
  }
  return minimum;
}
