import {
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TubeGeometry,
  Vector3,
} from 'three';
import { createCalendarEmblem, createRoundedBox } from './geometry';
import { COLORS, clamp, lerp, smoothstep, springOut } from './palette';

export interface PathRig {
  group: Group;
  curve: CatmullRomCurve3;
  gapCenter: Vector3;
  gapPlatePositions: Vector3[];
  customerStopU: number;
  update(p: number, timeSec: number): void;
}

const TOTAL_STONES = 28;
const GAP_INDICES = [12, 13, 14] as const;

export function createCircularPath(doorStepWorld: Vector3): PathRig {
  const group = new Group();
  group.name = 'Rundweg';

  // Geschlossene Wegkurve: beginnt an der Ladentür und führt über den Platz zurück
  const controlPoints = [
    new Vector3(doorStepWorld.x, 0, doorStepWorld.z),
    new Vector3(1.18, 0, -0.45),
    new Vector3(2.42, 0, 0.42),
    new Vector3(2.48, 0, 1.72),
    new Vector3(1.42, 0, 2.66),
    new Vector3(0.14, 0, 2.86),
    new Vector3(-1.12, 0, 2.54),
    new Vector3(-2.12, 0, 1.62),
    new Vector3(-2.06, 0, 0.28),
    new Vector3(-1.16, 0, -0.52),
  ];

  const curve = new CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.45);

  const stoneMat = new MeshStandardMaterial({
    color: COLORS.stone,
    roughness: 0.84,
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

  // Dezentes Kies-/Wegbett unter den erhaltenen Platten (nicht unter der Lücke)
  const stoneGeo = createRoundedBox(0.39, 0.068, 0.66, 0.022, 2);
  const bedGeo = createRoundedBox(0.46, 0.024, 0.76, 0.012, 1);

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

  const dummy = new Object3D();
  const up = new Vector3(0, 1, 0);

  staticIndices.forEach((stoneIdx, instIdx) => {
    const u = stoneIdx / TOTAL_STONES;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const angle = Math.atan2(tangent.z, -tangent.x);

    dummy.position.set(pos.x, 0.032, pos.z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    staticStones.setMatrixAt(instIdx, dummy.matrix);

    dummy.position.set(pos.x, 0.012, pos.z);
    dummy.updateMatrix();
    staticBeds.setMatrixAt(instIdx, dummy.matrix);
  });
  staticStones.instanceMatrix.needsUpdate = true;
  staticBeds.instanceMatrix.needsUpdate = true;
  group.add(staticBeds);
  group.add(staticStones);

  // Dunkle Vertiefung / Unterbrechung an den 3 fehlenden Stellen (Lücke)
  const gapPlatePositions: Vector3[] = [];
  const gapPlateAngles: number[] = [];

  for (const idx of GAP_INDICES) {
    const u = idx / TOTAL_STONES;
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const angle = Math.atan2(tangent.z, -tangent.x);

    gapPlatePositions.push(pos.clone());
    gapPlateAngles.push(angle);

    const recess = new Mesh(createRoundedBox(0.32, 0.014, 0.56, 0.01, 1), gapEarthMat);
    recess.position.set(pos.x, 0.006, pos.z);
    recess.rotation.y = angle;
    recess.receiveShadow = true;
    group.add(recess);
  }

  const gapCenter = gapPlatePositions[1].clone();

  // 3 leuchtende Umrisse in der Lücke (durch Mentor-Laterne sichtbar ab Kapitel 3)
  const outlineFrames: Group[] = [];
  const outlineMats: MeshBasicMaterial[] = [];

  const barLongGeo = createRoundedBox(0.39, 0.018, 0.035, 0.006, 1);
  const barShortGeo = createRoundedBox(0.035, 0.018, 0.66, 0.006, 1);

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

    for (const sz of [-0.31, 0.31]) {
      const bar = new Mesh(barLongGeo, mat);
      bar.position.z = sz;
      frame.add(bar);
    }
    for (const sx of [-0.18, 0.18]) {
      const bar = new Mesh(barShortGeo, mat);
      bar.position.x = sx;
      frame.add(bar);
    }

    outlineFrames.push(frame);
    group.add(frame);
  }

  // 3 einsetzbare Wegplatten für Kapitel 4 (mittlere Platte mit Kalendersymbol)
  const repairPlates: Group[] = [];
  const repairMats: MeshStandardMaterial[] = [];

  const calFrameMat = new MeshStandardMaterial({
    color: COLORS.petrol,
    roughness: 0.48,
    metalness: 0.06,
    transparent: true,
    opacity: 0,
  });
  const calPaperMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.72,
    transparent: true,
    opacity: 0,
  });
  const calAccentMat = new MeshStandardMaterial({
    color: COLORS.lamp,
    emissive: COLORS.lamp,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    transparent: true,
    opacity: 0,
  });
  const calRingMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.35,
    metalness: 0.5,
    transparent: true,
    opacity: 0,
  });

  for (let i = 0; i < GAP_INDICES.length; i++) {
    const pMat = new MeshStandardMaterial({
      color: COLORS.stone,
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

    // Mittlere Platte trägt das Kalendersymbol als 3D-Geometrie
    if (i === 1) {
      const calendar = createCalendarEmblem(calFrameMat, calPaperMat, calAccentMat, calRingMat);
      calendar.position.set(0, 0.056, 0);
      calendar.rotation.y = -Math.PI / 2;
      calendar.scale.setScalar(1.16);
      plateGroup.add(calendar);
    }

    repairPlates.push(plateGroup);
    group.add(plateGroup);
  }

  // Lichtspur, die nach dem Schließen der Lücke einmal um den Rundweg läuft
  const trailPoints: Vector3[] = [];
  const trailSamples = 72;
  const trailStartU = GAP_INDICES[1] / TOTAL_STONES;
  for (let i = 0; i <= trailSamples; i++) {
    const u = (trailStartU + i / trailSamples) % 1;
    const pt = curve.getPointAt(u);
    trailPoints.push(new Vector3(pt.x, 0.082, pt.z));
  }
  const trailCurve = new CatmullRomCurve3(trailPoints, false);
  const tubularSegs = 160;
  const radialSegs = 6;
  const trailGeo = new TubeGeometry(trailCurve, tubularSegs, 0.028, radialSegs, false);
  const trailMat = new MeshBasicMaterial({
    color: COLORS.lamp,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const trailMesh = new Mesh(trailGeo, trailMat);
  trailMesh.visible = false;
  group.add(trailMesh);

  // Stoppposition der Kundin direkt vor der Lücke (Platte 11)
  const customerStopU = 11 / TOTAL_STONES;

  // Zeitfenster der drei Reparatur-Platten
  const plateWindows: Array<[number, number]> = [
    [0.59, 0.645],
    [0.64, 0.695],
    [0.682, 0.745],
  ];

  void up;

  return {
    group,
    curve,
    gapCenter,
    gapPlatePositions,
    customerStopU,
    update(p: number, timeSec: number) {
      // Umrisse durch Mentor-Laterne sichtbar ab p ~ 0.45, verblassen beim Einsetzen der Platte
      const outlineAppear = smoothstep(0.45, 0.52, p);
      const pulse = 0.88 + Math.sin(timeSec * 3.0) * 0.12;

      for (let i = 0; i < 3; i++) {
        const [start, end] = plateWindows[i];
        const rawT = clamp((p - start) / (end - start), 0, 1);
        const settled = smoothstep(0.55, 1.0, rawT);

        // Umriss leuchtet vor dem Einsetzen, blendet beim Aufsetzen der Platte aus
        const outlineAlpha = outlineAppear * (1 - settled) * 0.86 * pulse;
        outlineFrames[i].visible = outlineAlpha > 0.01;
        outlineMats[i].opacity = outlineAlpha;

        // Einsetzende Wegplatte mit sanftem Federn
        if (rawT <= 0.001) {
          repairPlates[i].visible = false;
        } else {
          repairPlates[i].visible = true;
          const spring = springOut(rawT);
          const fadeIn = smoothstep(0, 0.25, rawT);
          const yLift = lerp(0.85, 0.032, spring);
          const sc = lerp(0.76, 1.0, clamp(spring, 0.6, 1.08));

          repairPlates[i].position.y = yLift;
          repairPlates[i].scale.setScalar(sc);
          repairMats[i].opacity = fadeIn;

          if (i === 1) {
            calFrameMat.opacity = fadeIn;
            calPaperMat.opacity = fadeIn;
            calAccentMat.opacity = fadeIn;
            calRingMat.opacity = fadeIn;
            calAccentMat.emissiveIntensity = lerp(0.25, 0.7, 1 - smoothstep(0.8, 0.9, p));
          }
        }
      }

      // Lichtspur läuft nach dem Schließen herum (p = 0.74 .. 0.85)
      const trailT = clamp((p - 0.745) / 0.095, 0, 1);
      if (trailT <= 0 || trailT >= 1) {
        trailMesh.visible = false;
      } else {
        trailMesh.visible = true;
        const headSeg = Math.round(trailT * tubularSegs);
        const tailSeg = Math.max(0, headSeg - 48);
        const indicesPerSeg = radialSegs * 6;
        trailGeo.setDrawRange(tailSeg * indicesPerSeg, (headSeg - tailSeg) * indicesPerSeg);
        const fade = smoothstep(0, 0.14, trailT) * (1 - smoothstep(0.82, 1.0, trailT));
        trailMat.opacity = fade * 0.92;
      }
    },
  };
}
