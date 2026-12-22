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
}

const KEYFRAMES: CameraKeyframe[] = [
  {
    p: 0.0,
    pos: new Vector3(4.3, 9.2, 13.0), // Totale Wunsch
    target: new Vector3(-0.05, 0.32, 0.08),
  },
  {
    p: 0.15,
    pos: new Vector3(3.8, 6.8, 11.4), // Übergang nach rechts
    target: new Vector3(0.08, 0.38, 0.65),
  },
  {
    p: 0.3,
    pos: new Vector3(2.8, 3.3, 8.0), // Nah an Lücke, geschlossener Laden dahinter
    target: new Vector3(0.12, 0.48, 1.35),
  },
  {
    p: 0.5,
    pos: new Vector3(3.55, 3.55, 8.2), // Mentor, Laterne, Umrisse & Kundin komplett im Bild
    target: new Vector3(0.32, 0.46, 1.55),
  },
  {
    p: 0.7,
    pos: new Vector3(1.65, 2.55, 7.05), // Tief über dem Weg / Kalenderplatte
    target: new Vector3(0.22, 0.36, 2.05),
  },
  {
    p: 0.85,
    pos: new Vector3(-1.35, 5.2, 10.2), // Schwenk über den Rückweg
    target: new Vector3(-0.22, 0.42, 0.35),
  },
  {
    p: 1.0,
    pos: new Vector3(3.1, 8.1, 12.8), // Ruhige Morgen-Totale
    target: new Vector3(-0.05, 0.38, 0.12),
  },
];

/** Catmull-Rom-Auswertung exakt entlang der p-Schlüsselpunkte (ohne Bogenlängen-Drift) */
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

function sampleKeyframes(p: number, outPos: Vector3, outTarget: Vector3): void {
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
}

export function createCameraRig(): CameraRig {
  const camera = new PerspectiveCamera(38, 1, 0.1, 120);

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
      sampleKeyframes(clampedP, basePos, baseTarget);

      // Hochformat / schmales Fenster: Abstand so anpassen, dass Inselbreite immer komplett passt
      const isPortrait = aspect <= 1;
      camera.fov = isPortrait ? 42 : 38;
      camera.aspect = aspect;

      if (isPortrait) {
        const distScale = clamp(1.04 / Math.max(aspect, 0.40), 1.0, 2.42);
        offsetVec.copy(basePos).sub(baseTarget).multiplyScalar(distScale);
        basePos.copy(baseTarget).add(offsetVec);
      } else {
        // Querformat: in den Totalen etwas Abstand, damit Überschrift und Aktionen frei stehen
        const weiter = Math.max(1.3 - 0.3 * smoothstep(0.03, 0.25, clampedP), 1 + 0.2 * smoothstep(0.78, 0.94, clampedP));
        offsetVec.copy(basePos).sub(baseTarget).multiplyScalar(weiter);
        basePos.copy(baseTarget).add(offsetVec);
      }

      // Dezente Maus-Parallaxe (bei reducedMotion deaktiviert)
      if (!reducedMotion && (pointerX !== 0 || pointerY !== 0)) {
        const viewDir = offsetVec.copy(baseTarget).sub(basePos).normalize();
        rightVec.crossVectors(viewDir, worldUp).normalize();
        upVec.crossVectors(rightVec, viewDir).normalize();

        const parallaxAmp = lerp(0.32, 0.14, smoothstep(0.15, 0.5, clampedP));
        basePos.addScaledVector(rightVec, pointerX * parallaxAmp);
        basePos.addScaledVector(upVec, -pointerY * parallaxAmp * 0.6);
      }

      camera.position.copy(basePos);
      camera.lookAt(baseTarget);

      // Bildaufbau über setViewOffset:
      // Desktop: p=0 mittig unten (Überschrift oben), ab p≈.15 rechts der Mitte (Text links 40 %)
      // Hochformat: immer mittig in der unteren Hälfte (Text obere 50 %)
      let viewOffsetX = 0;
      let viewOffsetY = 0;

      if (isPortrait) {
        viewOffsetX = 0;
        viewOffsetY = -0.22 * h;
      } else {
        const shiftRight = smoothstep(0.05, 0.18, clampedP);
        viewOffsetX = lerp(0, -0.215 * w, shiftRight);
        viewOffsetY = lerp(-0.225 * h, -0.02 * h, shiftRight);
      }

      camera.setViewOffset(w, h, viewOffsetX, viewOffsetY, w, h);
      camera.updateProjectionMatrix();
    },
  };
}
