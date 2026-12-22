import { Color } from 'three';

/** Verbindliche Farbpalette und gedeckte Naturtöne für das Architekturmodell */
export const COLORS = {
  paper: '#fbfaf3',
  paperWarm: '#f2ede0',
  plaster: '#ebe5d5',
  plasterShadow: '#d9d1be',
  ink: '#132e2d',
  petrol: '#007269',
  petrolSoft: '#2b8a81',
  night: '#0c2625',
  lamp: '#ffc46b',
  lampWarm: '#ffdfa4',
  woodLight: '#d2b48c',
  woodMid: '#b59267',
  woodDark: '#694e38',
  sage: '#687f6e',
  sageDark: '#4f6556',
  sageLight: '#7f9583',
  sageMint: '#8ca18e',
  stone: '#e5dfd0',
  stoneVarA: '#ebe5d7',
  stoneVarB: '#ddd6c4',
  stoneVarC: '#d5cdb9',
  stoneEdge: '#cfc7b4',
  earthDark: '#233635',
  coatCustomer: '#f4efe2',
  hairCustomer: '#5c4333',
  coatMentor: '#007269',
  hairMentor: '#4e3f35',
  brass: '#cfa258',
  glassDark: '#1b3534',
} as const;

export function makeColor(hex: string): Color {
  return new Color(hex);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Sanftes Überschwingen beim Einsetzen der Wegplatten */
export function springOut(t: number): number {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  return 1 - Math.pow(2, -9 * x) * Math.cos(x * Math.PI * 3.1);
}

/**
 * Berechnet den Nachtanteil (0 = Tag/Papier, 1 = Nacht):
 * Wechsel Papier -> Nacht zwischen 0.17 und 0.23, zurück zwischen 0.79 und 0.85.
 */
export function getNightFactor(p: number): number {
  const dusk = smoothstep(0.17, 0.23, p);
  const dawn = 1 - smoothstep(0.79, 0.85, p);
  return clamp(Math.min(dusk, dawn), 0, 1);
}
