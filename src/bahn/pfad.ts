import { Vector3 } from 'three';
import { clamp, lerp, smoothstep } from './mathe';

/**
 * Exakte Geometrie des Logos (public/logo/zeichen.svg, viewBox 64×64):
 * Pfad: "M16.5 60V25.5A17.5 17.5 0 1 1 38.5 42.6", stroke-width="12"
 * Goldener Punkt: cx="30" cy="43.4" r="6.8"
 */
export const LOGO_SKALA = 0.1;
export const LOGO_ZENTRUM_SVG_X = 34.0;
export const LOGO_ZENTRUM_SVG_Y = 32.0;
export const SKULPTUR_MITTE_Y = 3.55;

/** Exakte Kameradistanz im Endbild für die perspektivische Anamorphose. */
export const ENDBILD_KAMERA_Z = 20.0;
export const ENDBILD_KAMERA_POS = new Vector3(0, SKULPTUR_MITTE_Y, ENDBILD_KAMERA_Z);

/** Abmessungen der Schiene bei Z = 0 (entspricht stroke-width 12 und schlanker Kugel auf Spurbreite). */
export const BAHN_HALBBREITE = 0.60;
export const SCHIENE_SPUR_HALB = 0.285;
export const SCHIENE_STAB_RADIUS = 0.058;
export const SCHIENE_STAB_HOEHE = 0.235;
export const QUERSTEG_HOEHE = 0.155;
export const KUGEL_RADIUS_LOGO = 0.68;

/**
 * Lücke liegt oben waagerecht über der Krone des P-Bogens:
 * - Linkes Ende bei s=0.455 (links oben), rechtes Ende bei s=0.685 (rechts oben), gleiche Höhe!
 * - Dazwischen liegt das völlig freie, tiefe Innere der P-Schleife -> klare Leere wie in handwerk-offen.webp.
 */
export const LUECKE_START = 0.468;
export const LUECKE_ENDE = 0.672;
export const STUECK_GRENZEN: readonly [number, number][] = [
  [LUECKE_START, LUECKE_START + (LUECKE_ENDE - LUECKE_START) / 3],
  [LUECKE_START + (LUECKE_ENDE - LUECKE_START) / 3, LUECKE_START + ((LUECKE_ENDE - LUECKE_START) * 2) / 3],
  [LUECKE_START + ((LUECKE_ENDE - LUECKE_START) * 2) / 3, LUECKE_ENDE],
];

// Exakte SVG-Kreisbogenparameter aus M16.5 60 V25.5 A17.5 17.5 0 1 1 38.5 42.6
const STAMM_X = 16.5;
const STAMM_START_Y = 60.0;
const STAMM_ENDE_Y = 25.5;
const BOGEN_ENDE_X = 38.5;
const BOGEN_ENDE_Y = 42.6;
const BOGEN_RADIUS = 17.5;

const CHORD_DX = BOGEN_ENDE_X - STAMM_X;
const CHORD_DY = BOGEN_ENDE_Y - STAMM_ENDE_Y;
const CHORD_LAENGE = Math.hypot(CHORD_DX, CHORD_DY);
const MITTELPUNKT_ABSTAND = Math.sqrt(BOGEN_RADIUS * BOGEN_RADIUS - (CHORD_LAENGE * 0.5) ** 2);
const BOGEN_MITTE_X = (STAMM_X + BOGEN_ENDE_X) * 0.5 + MITTELPUNKT_ABSTAND * (CHORD_DY / CHORD_LAENGE);
const BOGEN_MITTE_Y = (STAMM_ENDE_Y + BOGEN_ENDE_Y) * 0.5 - MITTELPUNKT_ABSTAND * (CHORD_DX / CHORD_LAENGE);

const BOGEN_WINKEL_START = Math.atan2(STAMM_ENDE_Y - BOGEN_MITTE_Y, STAMM_X - BOGEN_MITTE_X);
const BOGEN_WINKEL_ENDE = Math.atan2(BOGEN_ENDE_Y - BOGEN_MITTE_Y, BOGEN_ENDE_X - BOGEN_MITTE_X);
const BOGEN_WINKEL_SPANNE =
  BOGEN_WINKEL_ENDE > BOGEN_WINKEL_START
    ? BOGEN_WINKEL_ENDE - BOGEN_WINKEL_START
    : BOGEN_WINKEL_ENDE - BOGEN_WINKEL_START + Math.PI * 2;

export const STAMM_LAENGE_SVG = STAMM_START_Y - STAMM_ENDE_Y;
export const BOGEN_LAENGE_SVG = BOGEN_RADIUS * BOGEN_WINKEL_SPANNE;
export const GESAMT_LAENGE_SVG = STAMM_LAENGE_SVG + BOGEN_LAENGE_SVG;
export const STAMM_ANTEIL = STAMM_LAENGE_SVG / GESAMT_LAENGE_SVG;

/**
 * Sanftes, knickfreies Tiefenprofil Z(s):
 * Volle 3D-Achterbahn-Tiefe (~2,9 Einheiten) ohne harte S-Knicke an den Schienen im Endbild!
 */
const TIEFE_KNOTEN: readonly [number, number][] = [
  [0.0, 1.65],
  [0.18, 0.25],
  [0.34, -0.82],
  [0.468, 0.48],  // Linkes Bruchende (gleiche Höhe & Tiefe wie rechts!)
  [0.57, 1.32],   // Scheitel der Kronenbrücke (frei nach vorn gewölbt)
  [0.672, 0.48],  // Rechtes Bruchende
  [0.84, -1.18],  // Sanfter räumlicher Schwung in die Tiefe
  [0.94, -0.68],
  [1.0, -0.22],   // Bahnende vor dem goldenen Punkt
];

/** Glatte kubische Hermite-Auswertung der Tiefe Z(s). */
export function tiefeBei(sRoh: number): number {
  const s = clamp(sRoh, 0, 1);
  let i = 0;
  while (i < TIEFE_KNOTEN.length - 2 && s > TIEFE_KNOTEN[i + 1][0]) {
    i++;
  }
  const [s1, z1] = TIEFE_KNOTEN[i];
  const [s2, z2] = TIEFE_KNOTEN[i + 1];
  const [s0, z0] = TIEFE_KNOTEN[Math.max(0, i - 1)];
  const [s3, z3] = TIEFE_KNOTEN[Math.min(TIEFE_KNOTEN.length - 1, i + 2)];

  const h = Math.max(1e-6, s2 - s1);
  const t = clamp((s - s1) / h, 0, 1);

  const m1 =
    i === 0
      ? (z2 - z1) / h
      : 0.5 * ((z2 - z1) / h + (z1 - z0) / Math.max(1e-6, s1 - s0));
  const m2 =
    i === TIEFE_KNOTEN.length - 2
      ? (z2 - z1) / h
      : 0.5 * ((z3 - z2) / Math.max(1e-6, s3 - s2) + (z2 - z1) / h);

  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return h00 * z1 + h10 * h * m1 + h01 * z2 + h11 * h * m2;
}

/** Exakte 2D-SVG-Koordinate entlang des P-Pfades bei Bogenlängen-Anteil s in [0, 1]. */
export function svgPunktBei(sRoh: number): { x: number; y: number } {
  const s = clamp(sRoh, 0, 1);
  if (s <= STAMM_ANTEIL) {
    const u = s / STAMM_ANTEIL;
    return {
      x: STAMM_X,
      y: lerp(STAMM_START_Y, STAMM_ENDE_Y, u),
    };
  }
  const u = (s - STAMM_ANTEIL) / (1 - STAMM_ANTEIL);
  const winkel = BOGEN_WINKEL_START + BOGEN_WINKEL_SPANNE * u;
  return {
    x: BOGEN_MITTE_X + BOGEN_RADIUS * Math.cos(winkel),
    y: BOGEN_MITTE_Y + BOGEN_RADIUS * Math.sin(winkel),
  };
}

/** Rechnet SVG-Koordinaten + Tiefe Z in perspektivisch anamorphotische 3D-Weltkoordinaten um. */
export function svgZuWeltAnamorph(svgX: number, svgY: number, z: number, ziel = new Vector3()): Vector3 {
  const lx = (svgX - LOGO_ZENTRUM_SVG_X) * LOGO_SKALA;
  const ly = SKULPTUR_MITTE_Y + (LOGO_ZENTRUM_SVG_Y - svgY) * LOGO_SKALA;
  const faktor = (ENDBILD_KAMERA_Z - z) / ENDBILD_KAMERA_Z;
  return ziel.set(lx * faktor, SKULPTUR_MITTE_Y + (ly - SKULPTUR_MITTE_Y) * faktor, z);
}

/** Position und physische Radien der Kugel: schlank (~58 %) auf der Bahn, volle Logo-Größe im Endbild. */
export const ENDPUNKT_Z = -0.45;
export const ENDPUNKT_SKALA = (ENDBILD_KAMERA_Z - ENDPUNKT_Z) / ENDBILD_KAMERA_Z;
export const KUGEL_RADIUS = KUGEL_RADIUS_LOGO * ENDPUNKT_SKALA;
export const KUGEL_RADIUS_BAHN = 0.40;
export const KUGEL_BAHN_SKALA = KUGEL_RADIUS_BAHN / KUGEL_RADIUS;
export const ENDPUNKT_KUGEL_POS = svgZuWeltAnamorph(30.0, 43.4, ENDPUNKT_Z);

export interface BahnPunkt {
  s: number;
  pos: Vector3;
  tangent: Vector3;
  breiteAchse: Vector3;
  normalAchse: Vector3;
  skala: number;
  lackBreiteFaktor: number;
  z: number;
  svgX: number;
  svgY: number;
}

const _pVor = new Vector3();
const _pNach = new Vector3();
const _blick = new Vector3();

/**
 * Liefert Position und Querschnittsrahmen (T, W, H) entlang der Bahn.
 * Über der oberen Krone (s in [0.34, 0.78]) neigt sich die Schienen-Lauffläche sanft um ~44° nach oben,
 * sodass die Kugel in Szene 2 klar AUF den waagerechten Messingschienen rollt, während lackBreiteFaktor
 * die exakte Logo-Strichbreite 12 im frontalen Endbild bewahrt.
 */
export function sampleBahn(sRoh: number): BahnPunkt {
  const s = clamp(sRoh, 0, 1);
  const eps = 0.0006;
  const s0 = Math.max(0, s - eps);
  const s1 = Math.min(1, s + eps);

  const svg = svgPunktBei(s);
  const z = tiefeBei(s);
  const skala = (ENDBILD_KAMERA_Z - z) / ENDBILD_KAMERA_Z;
  const pos = svgZuWeltAnamorph(svg.x, svg.y, z);

  const svg0 = svgPunktBei(s0);
  const svg1 = svgPunktBei(s1);
  svgZuWeltAnamorph(svg0.x, svg0.y, tiefeBei(s0), _pVor);
  svgZuWeltAnamorph(svg1.x, svg1.y, tiefeBei(s1), _pNach);

  const tangent = new Vector3().subVectors(_pNach, _pVor).normalize();
  _blick.subVectors(ENDBILD_KAMERA_POS, pos).normalize();

  const wBasis = new Vector3().crossVectors(tangent, _blick).normalize();
  const hBasis = new Vector3().crossVectors(wBasis, tangent).normalize();

  // Sanfte, weit gezogene Aufwärts-Neigung der Lauffläche im Kronenbereich (kein Glanzknick am Stamm-Übergang!)
  const kronenGewicht = smoothstep(0.28, 0.46, s) * (1 - smoothstep(0.68, 0.84, s));
  const neigung = kronenGewicht * 0.74; // ~42,5° nach oben-vorn

  const c = Math.cos(neigung);
  const sn = Math.sin(neigung);

  // Rotation um T: H kippt Richtung -wBasis (nach Welt-Oben +Y), Rechtshändigkeit bleibt exakt erhalten!
  const breiteAchse = wBasis.clone().multiplyScalar(c).addScaledVector(hBasis, sn).normalize();
  const normalAchse = hBasis.clone().multiplyScalar(c).addScaledVector(wBasis, -sn).normalize();

  // Exakte Projektionsbreite des gekippten Lackkörpers auf wBasis beibehalten (-> Strichbreite 12)
  const lackHalbHoehe = 0.19;
  const lackBreiteFaktor =
    neigung > 1e-4
      ? (BAHN_HALBBREITE - lackHalbHoehe * Math.abs(sn)) / (BAHN_HALBBREITE * c)
      : 1.0;

  return {
    s,
    pos,
    tangent,
    breiteAchse,
    normalAchse,
    skala,
    lackBreiteFaktor,
    z,
    svgX: svg.x,
    svgY: svg.y,
  };
}

/**
 * Exakte Kugelmitte auf den zwei parallelen Messing-Rundstäben.
 * Standardmäßig mit schlankem Bahn-Radius (KUGEL_RADIUS_BAHN = 0.40 ≈ Spurbreite).
 */
export function kugelPositionAufBahn(s: number, kugelRadius = KUGEL_RADIUS_BAHN): {
  punkt: BahnPunkt;
  mitte: Vector3;
} {
  const punkt = sampleBahn(s);
  const spur = SCHIENE_SPUR_HALB * punkt.skala;
  const stabR = SCHIENE_STAB_RADIUS * punkt.skala;
  const stabH = SCHIENE_STAB_HOEHE * punkt.skala;
  const abstand = kugelRadius + stabR;
  const deltaH = Math.sqrt(Math.max(0.005, abstand * abstand - spur * spur));
  const gesamtH = stabH + deltaH;
  const mitte = punkt.pos.clone().addScaledVector(punkt.normalAchse, gesamtH);
  return { punkt, mitte };
}

/** Approximiert die 3D-Bogenlänge der gesamten Bahn für realistisches Abrollen. */
export function berechneBogenlaengeTabelle(schritte = 220): Float32Array {
  const tabelle = new Float32Array(schritte + 1);
  let vorher = sampleBahn(0).pos;
  let summe = 0;
  for (let i = 1; i <= schritte; i++) {
    const aktuell = sampleBahn(i / schritte).pos;
    summe += aktuell.distanceTo(vorher);
    tabelle[i] = summe;
    vorher = aktuell;
  }
  return tabelle;
}

export function bogenlaengeBei(tabelle: Float32Array, sRoh: number): number {
  const n = tabelle.length - 1;
  const idxF = clamp(sRoh, 0, 1) * n;
  const i0 = Math.floor(idxF);
  const i1 = Math.min(n, i0 + 1);
  return lerp(tabelle[i0], tabelle[i1], idxF - i0);
}
