import { Color, Matrix3, SRGBColorSpace, Vector3 } from 'three';

/** Zentrale Farbpalette gemäß Stil-Bibel (docs/relaunch/regie.md). */
export const FARBEN = {
  nachtPetrolHex: '#0c2625',
  nachtPetrolRgb: [12, 38, 37] as const,
  lackPetrol: '#007269',
  lackTief: '#083f3b',
  bodenDunkel: '#071b1a',
  elfenbein: '#fbfaf3',
  messing: '#d7ae5b',
  messingDunkel: '#9e7c3a',
  gold: '#f0a93a',
  goldHell: '#ffc46b',
  bernstein: '#ff9d2e',
  stuetzeBronze: '#283c3a',
  kuehlRim: '#62c4c0',
} as const;

/** Kurze Pause für den Browser-Hauptthread, damit Eingaben und Zeichnen nicht hängen. */
export function naechsterTakt(): Promise<void> {
  return new Promise((weiter) => setTimeout(weiter, 0));
}

/** Deterministischer Zufallsgenerator (Mulberry32) ohne Math.random. */
export function erstelleZufall(saat: number): () => number {
  let zustand = saat >>> 0;
  return () => {
    zustand = (zustand + 0x6d2b79f5) >>> 0;
    let t = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(wert: number, min: number, max: number): number {
  return wert < min ? min : wert > max ? max : wert;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function inverseLerp(a: number, b: number, wert: number): number {
  if (a === b) return 0;
  return clamp((wert - a) / (b - a), 0, 1);
}

export function smoothstep(kante0: number, kante1: number, x: number): number {
  const t = inverseLerp(kante0, kante1, x);
  return t * t * (3 - 2 * t);
}

export function smootherstep(kante0: number, kante1: number, x: number): number {
  const t = inverseLerp(kante0, kante1, x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function easeOutCubic(t: number): number {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number, ueberschwung = 1.35): number {
  const x = clamp(t, 0, 1) - 1;
  return 1 + (ueberschwung + 1) * x * x * x + ueberschwung * x * x;
}

/**
 * Invertiert Three.js ACESFilmicToneMapping exakt analytisch.
 * So entsteht nach OutputPass (ACES + sRGB) an den Rändern exakt #0c2625.
 */
export function invertiereAcesFuerZielSrgb(
  r8: number,
  g8: number,
  b8: number,
  exposure: number,
): Color {
  const zielLinear = new Color().setRGB(r8 / 255, g8 / 255, b8 / 255, SRGBColorSpace);

  // Exakte Three.js Matrizen aus tonemapping_pars_fragment.glsl.js (zeilenweise für Matrix3.set)
  const acesInput = new Matrix3().set(
    0.59719, 0.35458, 0.04823,
    0.07600, 0.90834, 0.01566,
    0.02840, 0.13383, 0.83777,
  );
  const acesOutput = new Matrix3().set(
    1.60475, -0.53108, -0.07367,
    -0.10208, 1.10813, -0.00605,
    -0.00327, -0.07276, 1.07602,
  );

  const invOutput = acesOutput.clone().invert();
  const invInput = acesInput.clone().invert();

  const y = new Vector3(zielLinear.r, zielLinear.g, zielLinear.b).applyMatrix3(invOutput);

  const invertiereRrt = (val: number): number => {
    const a = 1 - 0.983729 * val;
    const b = 0.0245786 - 0.4329510 * val;
    const c = -(0.000090537 + 0.238081 * val);
    const diskriminante = Math.max(0, b * b - 4 * a * c);
    return (-b + Math.sqrt(diskriminante)) / (2 * a);
  };

  const v = new Vector3(invertiereRrt(y.x), invertiereRrt(y.y), invertiereRrt(y.z));
  const linearVorExposure = v.applyMatrix3(invInput).multiplyScalar(0.6 / exposure);

  return new Color().setRGB(
    Math.max(0, linearVorExposure.x),
    Math.max(0, linearVorExposure.y),
    Math.max(0, linearVorExposure.z),
  );
}
