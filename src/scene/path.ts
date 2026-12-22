import {
  CatmullRomCurve3,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { BusinessDoorway } from './businesses';
import {
  createCalendarEmblem,
  createCheckmarkEmblem,
  createRoundedBox,
  createSpeechBubbleEmblem,
  type CalendarEmblemRig,
} from './geometry';
import { COLORS, clamp, easeInOutCubic, lerp, smoothstep } from './palette';

export interface PathRig {
  group: Group;
  curve: CatmullRomCurve3;
  gapCenter: Vector3;
  gapPlatePositions: Vector3[];
  customerStopU: number;
  update(p: number, timeSec: number): void;
}

const TOTAL_STONES = 32;
const GAP_INDICES = [15, 16, 17] as const;

function absCircularDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 1;
  return d > 0.5 ? 1 - d : d;
}

export function createCircularPath(doorways: BusinessDoorway[]): PathRig {
  const group = new Group();
  group.name = 'Rundweg';

  const byId = new Map(doorways.map((d) => [d.id, d.stepWorld]));
  const hw = byId.get('handwerk') ?? new Vector3(0.41, 0, -1.71);
  const bu = byId.get('buero') ?? new Vector3(1.88, 0, -1.46);
  const fr = byId.get('friseur') ?? new Vector3(2.96, 0, -0.14);
  const on = byId.get('onlineshop') ?? new Vector3(-2.45, 0, -0.04);
  const ko = byId.get('kosmetik') ?? new Vector3(-1.16, 0, -1.45);

  const controlPoints = [
    new Vector3(hw.x, 0, hw.z),
    new Vector3(bu.x, 0, bu.z),
    new Vector3(fr.x, 0, fr.z),
    new Vector3(3.35, 0, 1.38),
    new Vector3(2.38, 0, 2.58),
    new Vector3(0.85, 0, 2.94),
    new Vector3(0.0, 0, 2.98),
    new Vector3(-0.88, 0, 2.9),
    new Vector3(-2.38, 0, 2.48),
    new Vector3(-3.32, 0, 1.25),
    new Vector3(on.x, 0, on.z),
    new Vector3(ko.x, 0, ko.z),
  ];

  const curve = new CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);

  const stoneMat = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.82,
    metalness: 0.02,
  });
  const bedMat = new MeshStandardMaterial({
    color: COLORS.stoneEdge,
    roughness: 0.92,
    metalness: 0.0,
  });
  const gapEarthMat = new MeshStandardMaterial({
    color: '#938b78',
    roughness: 0.96,
    metalness: 0.0,
  });

  const stoneGeo = createRoundedBox(0.42, 0.068, 0.68, 0.022, 2);
  const bedGeo = createRoundedBox(0.48, 0.024, 0.78, 0.012, 1);

  const staticIndices: number[] = [];
  for (let i = 0; i < TOTAL_STONES; i++) {
    if (!(GAP_INDICES as readonly number[]).includes(i)) {
      staticIndices.push(i);
    }
  }

  const staticStones = new InstancedMesh(stoneGeo, stoneMat, staticIndices.length);
  staticStones.castShadow = true;
  staticStones.receiveShadow = true;

  const staticBeds = new InstancedMesh(bedGeo, bedMat, staticIndices.length);
  staticBeds.receiveShadow = true;

  const stoneShades = [
    new Color(COLORS.stone),
    new Color(COLORS.stoneVarA),
    new Color(COLORS.stoneVarB),
    new Color(COLORS.stoneVarC),
  ];

  interface StaticStoneMeta {
    stoneIdx: number;
    u: number;
    x: number;
    z: number;
    angle: number;
    yBase: number;
    tiltZ: number;
  }
  const stoneMeta: StaticStoneMeta[] = [];
  const dummy = new Object3D();

  staticIndices.forEach((stoneIdx, instIdx) => {
    const u = stoneIdx / TOTAL_STONES;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const angle = Math.atan2(tangent.z, -tangent.x);

    const yBase = 0.032 + (((stoneIdx * 7) % 5) - 2) * 0.0014;
    const tiltZ = (((stoneIdx * 13) % 7) - 3) * 0.004;
    stoneMeta.push({ stoneIdx, u, x: pos.x, z: pos.z, angle, yBase, tiltZ });

    dummy.position.set(pos.x, yBase, pos.z);
    dummy.rotation.set(0, angle, tiltZ);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    staticStones.setMatrixAt(instIdx, dummy.matrix);
    staticStones.setColorAt(instIdx, stoneShades[(stoneIdx * 3) % stoneShades.length]);

    dummy.position.set(pos.x, 0.012, pos.z);
    dummy.rotation.set(0, angle, 0);
    dummy.updateMatrix();
    staticBeds.setMatrixAt(instIdx, dummy.matrix);
  });
  staticStones.instanceMatrix.needsUpdate = true;
  if (staticStones.instanceColor) staticStones.instanceColor.needsUpdate = true;
  staticBeds.instanceMatrix.needsUpdate = true;
  group.add(staticBeds);
  group.add(staticStones);

  // Lücke (3 fehlende Platten)
  const gapPlatePositions: Vector3[] = [];
  const gapPlateAngles: number[] = [];

  for (const idx of GAP_INDICES) {
    const u = idx / TOTAL_STONES;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const angle = Math.atan2(tangent.z, -tangent.x);

    gapPlatePositions.push(pos.clone());
    gapPlateAngles.push(angle);

    const recess = new Mesh(createRoundedBox(0.34, 0.014, 0.58, 0.01, 1), gapEarthMat);
    recess.position.set(pos.x, 0.006, pos.z);
    recess.rotation.y = angle;
    recess.receiveShadow = true;
    group.add(recess);
  }

  const gapCenter = gapPlatePositions[1].clone();

  // 3 leuchtende Umrisse in der Lücke (ab Kapitel 3 sichtbar)
  const outlineFrames: Group[] = [];
  const outlineMats: MeshBasicMaterial[] = [];

  const barLongGeo = createRoundedBox(0.42, 0.018, 0.036, 0.006, 1);
  const barShortGeo = createRoundedBox(0.036, 0.018, 0.68, 0.006, 1);

  for (let i = 0; i < GAP_INDICES.length; i++) {
    const mat = new MeshBasicMaterial({
      color: COLORS.lamp,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    outlineMats.push(mat);

    const frame = new Group();
    frame.position.set(gapPlatePositions[i].x, 0.028, gapPlatePositions[i].z);
    frame.rotation.y = gapPlateAngles[i];

    for (const sz of [-0.32, 0.32]) {
      const bar = new Mesh(barLongGeo, mat);
      bar.position.z = sz;
      frame.add(bar);
    }
    for (const sx of [-0.19, 0.19]) {
      const bar = new Mesh(barShortGeo, mat);
      bar.position.x = sx;
      frame.add(bar);
    }

    outlineFrames.push(frame);
    group.add(frame);
  }

  // 3 einsetzbare Wegplatten mit allgemeinen Symbolen:
  // Platte 0: Sprechblase (Antwort), Platte 1: Kalender (Termin), Platte 2: Haken (Erledigt)
  const repairPlates: Group[] = [];
  const repairMats: MeshStandardMaterial[] = [];
  let calendarRig: CalendarEmblemRig | null = null;

  const symFrameMat = new MeshStandardMaterial({
    color: COLORS.petrol,
    roughness: 0.45,
    metalness: 0.06,
    transparent: true,
    opacity: 0,
  });
  const symPaperMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.72,
    transparent: true,
    opacity: 0,
  });
  const symAccentMat = new MeshStandardMaterial({
    color: COLORS.lamp,
    emissive: COLORS.lamp,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    transparent: true,
    opacity: 0,
  });
  const symRingMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.32,
    metalness: 0.55,
    transparent: true,
    opacity: 0,
  });

  for (let i = 0; i < GAP_INDICES.length; i++) {
    const pMat = new MeshStandardMaterial({
      color: stoneShades[i % stoneShades.length],
      roughness: 0.82,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });
    repairMats.push(pMat);

    const plateGroup = new Group();
    plateGroup.position.set(gapPlatePositions[i].x, 0.032, gapPlatePositions[i].z);
    plateGroup.rotation.y = gapPlateAngles[i];
    plateGroup.visible = false;

    const slab = new Mesh(stoneGeo, pMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    plateGroup.add(slab);

    if (i === 0) {
      const bubble = createSpeechBubbleEmblem(symFrameMat, symPaperMat, symAccentMat);
      bubble.position.set(0, 0.056, 0);
      bubble.rotation.y = -Math.PI / 2;
      bubble.scale.setScalar(1.12);
      plateGroup.add(bubble);
    } else if (i === 1) {
      calendarRig = createCalendarEmblem(symFrameMat, symPaperMat, symAccentMat, symRingMat);
      calendarRig.group.position.set(0, 0.056, 0);
      calendarRig.group.rotation.y = -Math.PI / 2;
      calendarRig.group.scale.setScalar(1.16);
      plateGroup.add(calendarRig.group);
    } else {
      const check = createCheckmarkEmblem(symFrameMat, symPaperMat, symAccentMat);
      check.position.set(0, 0.056, 0);
      check.rotation.y = -Math.PI / 2;
      check.scale.setScalar(1.14);
      plateGroup.add(check);
    }

    repairPlates.push(plateGroup);
    group.add(plateGroup);
  }

  // Kleiner Staubring beim Aufsetzen der 3 Platten (InstancedMesh)
  const puffsPerPlate = 10;
  const dustMat = new MeshBasicMaterial({
    color: COLORS.paperWarm,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dustMesh = new InstancedMesh(
    new SphereGeometry(0.044, 8, 6),
    dustMat,
    GAP_INDICES.length * puffsPerPlate,
  );
  dustMesh.visible = false;
  group.add(dustMesh);

  // Lichtspur um den gesamten Weg
  const trailPoints: Vector3[] = [];
  const trailSamples = 96;
  const trailStartU = GAP_INDICES[1] / TOTAL_STONES;
  for (let i = 0; i <= trailSamples; i++) {
    const u = (trailStartU + i / trailSamples) % 1;
    const pt = curve.getPointAt(u);
    trailPoints.push(new Vector3(pt.x, 0.088, pt.z));
  }
  const trailCurve = new CatmullRomCurve3(trailPoints, false);
  const tubularSegs = 180;
  const radialSegs = 6;
  const trailGeo = new TubeGeometry(trailCurve, tubularSegs, 0.032, radialSegs, false);
  const trailMat = new MeshBasicMaterial({
    color: COLORS.lamp,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const trailMesh = new Mesh(trailGeo, trailMat);
  trailMesh.visible = false;
  group.add(trailMesh);

  // Hauptfigur stoppt direkt vor der Lücke (Platte 14)
  const customerStopU = 14 / TOTAL_STONES;

  const plateWindows: Array<[number, number]> = [
    [0.585, 0.648],
    [0.638, 0.698],
    [0.688, 0.746],
  ];

  const arcStarts = [
    new Vector3(1.65, 1.5, 4.1),
    new Vector3(0.0, 1.75, 4.35),
    new Vector3(-1.55, 1.5, 4.0),
  ];

  let stonesModifiedLastFrame = true;

  return {
    group,
    curve,
    gapCenter,
    gapPlatePositions,
    customerStopU,
    update(p: number, timeSec: number) {
      const outlineAppear = smoothstep(0.45, 0.52, p);
      const pulse = 0.88 + Math.sin(timeSec * 3.0) * 0.12;

      const trailT = clamp((p - 0.735) / 0.083, 0, 1);
      const trailActive = trailT > 0 && trailT < 1;
      const trailHeadU = (trailStartU + trailT) % 1;

      if (!trailActive) {
        trailMesh.visible = false;
      } else {
        trailMesh.visible = true;
        const headSeg = Math.round(trailT * tubularSegs);
        const tailSeg = Math.max(0, headSeg - 48);
        const indicesPerSeg = radialSegs * 6;
        trailGeo.setDrawRange(tailSeg * indicesPerSeg, (headSeg - tailSeg) * indicesPerSeg);
        const fade = smoothstep(0, 0.1, trailT) * (1 - smoothstep(0.84, 1.0, trailT));
        trailMat.opacity = fade * 0.94;
      }

      let anyDustVisible = false;
      const impactHits = [0, 0, 0];

      for (let i = 0; i < 3; i++) {
        const [start, end] = plateWindows[i];
        const rawT = clamp((p - start) / (end - start), 0, 1);
        const settled = smoothstep(0.68, 1.0, rawT);

        const outlineAlpha = outlineAppear * (1 - settled) * 0.88 * pulse;
        outlineFrames[i].visible = outlineAlpha > 0.01;
        outlineMats[i].opacity = outlineAlpha;

        if (rawT <= 0.001) {
          repairPlates[i].visible = false;
        } else {
          repairPlates[i].visible = true;
          const target = gapPlatePositions[i];
          const flightEnd = 0.68;

          let px = target.x;
          let py = 0.032;
          let pz = target.z;
          let rotY = gapPlateAngles[i];
          let tiltX = 0;
          let tiltZ = 0;
          let scale = 1.0;

          if (rawT < flightEnd) {
            const ft = easeInOutCubic(rawT / flightEnd);
            px = lerp(arcStarts[i].x, target.x, ft);
            pz = lerp(arcStarts[i].z, target.z, ft);
            py = lerp(arcStarts[i].y, 0.032, ft) + Math.sin(ft * Math.PI) * 0.44;
            rotY = gapPlateAngles[i] + (1 - ft) * (i === 1 ? -1.15 : 1.15) * Math.PI;
            tiltX = Math.sin(ft * Math.PI) * 0.24;
            tiltZ = (i - 1) * Math.sin(ft * Math.PI) * 0.18;
            scale = lerp(0.74, 1.0, ft);
          } else {
            const bt = (rawT - flightEnd) / (1 - flightEnd);
            const bounce = Math.sin(bt * Math.PI * 2.5) * Math.exp(-4.2 * bt);
            py = 0.032 - bounce * 0.022;
            tiltX = bounce * 0.06;
            scale = 1 + Math.max(0, -bounce) * 0.04;
            impactHits[i] = bt < 0.75 ? Math.sin((bt / 0.75) * Math.PI) * (1 - bt) : 0;
          }

          if (trailActive) {
            const plateU = GAP_INDICES[i] / TOTAL_STONES;
            const d = absCircularDist(plateU, trailHeadU);
            py += Math.exp(-d * d * 280) * 0.055;
          }

          repairPlates[i].position.set(px, py, pz);
          repairPlates[i].rotation.set(tiltX, rotY, tiltZ);
          repairPlates[i].scale.setScalar(scale);

          const fadeIn = smoothstep(0, 0.18, rawT);
          repairMats[i].opacity = fadeIn;
          symFrameMat.opacity = fadeIn;
          symPaperMat.opacity = fadeIn;
          symAccentMat.opacity = fadeIn;
          symRingMat.opacity = fadeIn;

          if (i === 1 && calendarRig) {
            const flipT = easeInOutCubic(clamp((p - 0.686) / 0.046, 0, 1));
            const flipOver = flipT > 0 && flipT < 1 ? Math.sin(flipT * Math.PI) * 0.08 : 0;
            calendarRig.pagePivot.rotation.x = -flipT * Math.PI * 0.94 - flipOver;

            const dayGlow =
              smoothstep(0.7, 0.735, p) * (1 - smoothstep(0.84, 0.92, p));
            calendarRig.highlightMat.emissiveIntensity = lerp(0.25, 2.4, dayGlow);
          }
        }

        const dustT = clamp((rawT - 0.65) / 0.33, 0, 1);
        for (let k = 0; k < puffsPerPlate; k++) {
          const idx = i * puffsPerPlate + k;
          if (dustT > 0.01 && dustT < 0.98) {
            anyDustVisible = true;
            const ang = (k / puffsPerPlate) * Math.PI * 2 + i * 0.5;
            const rad = lerp(0.22, 0.56, dustT);
            const dx = gapPlatePositions[i].x + Math.cos(ang) * rad;
            const dz = gapPlatePositions[i].z + Math.sin(ang) * rad;
            const dy = 0.025 + Math.sin(dustT * Math.PI) * 0.07;
            const puffScale = Math.sin(dustT * Math.PI) * 1.1;
            dummy.position.set(dx, dy, dz);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(Math.max(0.001, puffScale));
          } else {
            dummy.position.set(0, -5, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          dustMesh.setMatrixAt(idx, dummy.matrix);
        }
      }

      dustMesh.visible = anyDustVisible;
      if (anyDustVisible) {
        dustMesh.instanceMatrix.needsUpdate = true;
      }

      const needsStaticStoneUpdate = (p >= 0.58 && p <= 0.84) || stonesModifiedLastFrame;
      if (needsStaticStoneUpdate) {
        const waveNeeded = p >= 0.58 && p <= 0.84;
        stonesModifiedLastFrame = waveNeeded;

        stoneMeta.forEach((m, instIdx) => {
          let dy = 0;
          let wobbleZ = 0;

          if (waveNeeded) {
            if (m.stoneIdx === 14 && impactHits[0] > 0) {
              dy -= impactHits[0] * 0.018;
              wobbleZ = -impactHits[0] * 0.08;
            } else if (m.stoneIdx === 18 && impactHits[2] > 0) {
              dy -= impactHits[2] * 0.018;
              wobbleZ = impactHits[2] * 0.08;
            }

            if (trailActive) {
              const d = absCircularDist(m.u, trailHeadU);
              dy += Math.exp(-d * d * 280) * 0.055;
            }
          }

          dummy.position.set(m.x, m.yBase + dy, m.z);
          dummy.rotation.set(0, m.angle, m.tiltZ + wobbleZ);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          staticStones.setMatrixAt(instIdx, dummy.matrix);
        });
        staticStones.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
