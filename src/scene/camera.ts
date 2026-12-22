import { PerspectiveCamera, Vector3 } from 'three';
import { clamp, lerp, smoothstep } from './palette';

export interface CameraRig {
  camera: PerspectiveCamera;
  update(
    p: number,
    pointerX: number,
    pointerY: number,
    width: number,
    height: number,
    reducedMotion: boolean,
  ): void;
}

interface CameraKeyframe {
  p: number;
  pos: Vector3;
  target: Vector3;
  portraitScale: number;
}

// Durchgehende filmreife Kamerafahrt mit Anlauf & Ruhepunkt je Kapitel:
// 1 Wunsch: Kranfahrt über die 5 Betriebe -> 2 Konflikt: Nahaufnahme Kundin/Handy/Lücke ->
// 3 Mentor: tief am Boden vorbei an Laterne -> 4 Plan: Verfolgung einfliegender Platten & Symbole ->
// 5 Ergebnis: großer Schlussbogen zur Morgen-Totalen
const KEYFRAMES: CameraKeyframe[] = [
  {
    p: 0.0,
    pos: new Vector3(5.8, 10.2, 16.8),
    target: new Vector3(-0.02, 0.35, 0.1),
    portraitScale: 1.92,
  },
  {
    p: 0.13,
    pos: new Vector3(4.5, 6.6, 13.4),
    target: new Vector3(0.32, 0.44, 0.72),
    portraitScale: 1.88,
  },
  {
    p: 0.26,
    pos: new Vector3(2.8, 1.82, 6.85),
    target: new Vector3(0.55, 0.62, 2.02),
    portraitScale: 1.86,
  },
  {
    p: 0.36,
    pos: new Vector3(2.65, 1.72, 6.65),
    target: new Vector3(0.52, 0.6, 2.02),
    portraitScale: 1.86,
  },
  {
    p: 0.47,
    pos: new Vector3(2.9, 1.62, 6.85),
    target: new Vector3(0.6, 0.56, 2.02),
    portraitScale: 1.88,
  },
  {
    p: 0.56,
    pos: new Vector3(2.82, 1.68, 6.95),
    target: new Vector3(0.58, 0.56, 2.02),
    portraitScale: 1.88,
  },
  {
    p: 0.64,
    pos: new Vector3(2.25, 2.48, 7.65),
    target: new Vector3(0.42, 0.5, 2.25),
    portraitScale: 1.9,
  },
  {
    p: 0.73,
    pos: new Vector3(1.55, 2.08, 6.95),
    target: new Vector3(0.32, 0.4, 2.4),
    portraitScale: 1.9,
  },
  {
    p: 0.79,
    pos: new Vector3(-0.75, 3.55, 9.2),
    target: new Vector3(-0.05, 0.44, 1.05),
    portraitScale: 1.88,
  },
  {
    p: 0.87,
    pos: new Vector3(-2.5, 4.6, 11.2),
    target: new Vector3(-0.2, 0.48, 0.25),
    portraitScale: 1.9,
  },
  {
    p: 0.95,
    pos: new Vector3(4.8, 9.5, 16.6),
    target: new Vector3(-0.02, 0.38, 0.1),
    portraitScale: 1.92,
  },
  {
    p: 1.0,
    pos: new Vector3(5.0, 9.7, 17.0),
    target: new Vector3(-0.02, 0.38, 0.1),
    portraitScale: 1.92,
  },
];

/** Catmull-Rom-Auswertung exakt entlang der p-Schlüsselpunkte */
function catmullRomValue(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleKeyframes(
  p: number,
  outPos: Vector3,
  outTarget: Vector3,
): number {
  const clamped = clamp(p, 0, 1);
  let seg = 0;
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (clamped >= KEYFRAMES[i].p && clamped <= KEYFRAMES[i + 1].p) {
      seg = i;
      break;
    }
  }

  const k0 = KEYFRAMES[Math.max(0, seg - 1)];
  const k1 = KEYFRAMES[seg];
  const k2 = KEYFRAMES[Math.min(KEYFRAMES.length - 1, seg + 1)];
  const k3 = KEYFRAMES[Math.min(KEYFRAMES.length - 1, seg + 2)];

  const span = Math.max(1e-5, k2.p - k1.p);
  const t = clamp((clamped - k1.p) / span, 0, 1);

  outPos.set(
    catmullRomValue(k0.pos.x, k1.pos.x, k2.pos.x, k3.pos.x, t),
    catmullRomValue(k0.pos.y, k1.pos.y, k2.pos.y, k3.pos.y, t),
    catmullRomValue(k0.pos.z, k1.pos.z, k2.pos.z, k3.pos.z, t),
  );
  outTarget.set(
    catmullRomValue(k0.target.x, k1.target.x, k2.target.x, k3.target.x, t),
    catmullRomValue(k0.target.y, k1.target.y, k2.target.y, k3.target.y, t),
    catmullRomValue(k0.target.z, k1.target.z, k2.target.z, k3.target.z, t),
  );

  return lerp(k1.portraitScale, k2.portraitScale, smoothstep(0, 1, t));
}

export function createCameraRig(): CameraRig {
  const camera = new PerspectiveCamera(38, 1, 0.1, 140);

  const basePos = new Vector3();
  const baseTarget = new Vector3();
  const offsetVec = new Vector3();
  const rightVec = new Vector3();
  const upVec = new Vector3();
  const worldUp = new Vector3(0, 1, 0);

  return {
    camera,
    update(p, pointerX, pointerY, width, height, reducedMotion) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      const aspect = w / h;

      const clampedP = clamp(p, 0, 1);
      const portraitScale = sampleKeyframes(clampedP, basePos, baseTarget);

      const isPortrait = aspect <= 1;
      camera.fov = isPortrait ? 42 : 38;
      camera.aspect = aspect;

      if (isPortrait) {
        const aspectFactor = clamp(0.46 / Math.max(aspect, 0.36), 0.76, 1.24);
        const distScale = portraitScale * aspectFactor;
        offsetVec.copy(basePos).sub(baseTarget).multiplyScalar(distScale);
        basePos.copy(baseTarget).add(offsetVec);
      }

      // Dezente Maus-Parallaxe (bei reducedMotion deaktiviert)
      if (!reducedMotion && (pointerX !== 0 || pointerY !== 0)) {
        const viewDir = offsetVec.copy(baseTarget).sub(basePos).normalize();
        rightVec.crossVectors(viewDir, worldUp).normalize();
        upVec.crossVectors(rightVec, viewDir).normalize();

        const parallaxAmp = lerp(0.28, 0.12, smoothstep(0.15, 0.5, clampedP));
        basePos.addScaledVector(rightVec, pointerX * parallaxAmp);
        basePos.addScaledVector(upVec, -pointerY * parallaxAmp * 0.6);
      }

      camera.position.copy(basePos);
      camera.lookAt(baseTarget);

      // Feste Bildaufteilung über die gesamte Laufzeit:
      // Querformat: Text links bis 42 % + Untertitel unten ab 82 % -> Motiv in x 45..97 % (Mitte 71 %), y 12..82 % (Mitte 47 %)
      // Hochformat: Text oben bis 46 %, Geschehen in y 38..74 % (Mitte 58 %)
      let viewOffsetX = 0;
      let viewOffsetY = 0;

      if (isPortrait) {
        viewOffsetX = 0;
        viewOffsetY = -0.08 * h;
      } else {
        viewOffsetX = -0.205 * w;
        viewOffsetY = 0.03 * h;
      }

      camera.setViewOffset(w, h, viewOffsetX, viewOffsetY, w, h);
      camera.updateProjectionMatrix();
    },
  };
}
