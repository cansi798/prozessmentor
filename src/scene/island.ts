import {
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Quaternion,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import { createRoundedBox, mergeStaticGeometries, type GeometryPart } from './geometry';
import { COLORS, clamp, lerp, smoothstep } from './palette';
import {
  createSoftGlowTexture,
  createSoftShadowTexture,
  createWoodGrainTexture,
} from './textures';

export interface IslandRig {
  group: Group;
  streetLight: PointLight;
  setMobileMode(isMobile: boolean): void;
  update(p: number, nightFactor: number, timeSec: number, reducedMotion: boolean): void;
}

/** Deterministisches kurzes Einschaltflackern einer Laterne entlang von p */
function getLanternFlicker(p: number, start: number, end: number): number {
  if (p <= start) return 0;
  if (p >= end) return 1;
  const t = clamp((p - start) / (end - start), 0, 1);
  if (t < 0.25) return smoothstep(0, 0.25, t) * 0.72;
  if (t < 0.42) return lerp(0.72, 0.22, (t - 0.25) / 0.17);
  if (t < 0.68) return lerp(0.22, 0.96, (t - 0.42) / 0.26);
  if (t < 0.8) return lerp(0.96, 0.64, (t - 0.68) / 0.12);
  return lerp(0.64, 1.0, (t - 0.8) / 0.2);
}

export function createIsland(): IslandRig {
  const group = new Group();
  group.name = 'InselDiorama';

  const woodGrainTex = createWoodGrainTexture();
  const shadowTex = createSoftShadowTexture();
  const glowTex = createSoftGlowTexture();

  const woodRimMat = new MeshStandardMaterial({
    color: COLORS.woodLight,
    roughness: 0.74,
    metalness: 0.02,
  });
  const woodPlinthSideMat = new MeshStandardMaterial({
    color: '#ffffff',
    map: woodGrainTex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const woodDarkMat = new MeshStandardMaterial({
    color: COLORS.woodDark,
    roughness: 0.82,
    metalness: 0.02,
  });
  const woodMidMat = new MeshStandardMaterial({
    color: COLORS.woodMid,
    roughness: 0.76,
    metalness: 0.02,
  });
  const inkMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.54,
    metalness: 0.14,
  });
  const plateauMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.88,
    metalness: 0.0,
  });
  const lawnMat = new MeshStandardMaterial({
    color: COLORS.sage,
    roughness: 0.88,
    metalness: 0.0,
  });
  const foliageMat = new MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#173835',
    emissiveIntensity: 0.0,
    roughness: 0.84,
    metalness: 0.0,
  });
  const grassMat = new MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#153330',
    emissiveIntensity: 0.0,
    roughness: 0.85,
    metalness: 0.0,
  });
  const pebbleMat = new MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.8,
    metalness: 0.02,
  });

  // 1. Weicher Bodenschatten unter der größeren Insel (R = 5.6)
  const contactShadowMat = new MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.9,
  });
  const contactShadow = new Mesh(new PlaneGeometry(13.8, 13.8), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.66;
  group.add(contactShadow);

  // 2. Mehrschichtiger runder Modellbau-Sockel mit Holzmaserung am Rand
  const baseInk = new Mesh(new CylinderGeometry(5.52, 5.36, 0.18, 48), inkMat);
  baseInk.position.y = -0.55;
  baseInk.receiveShadow = true;
  group.add(baseInk);

  const woodPlinth = new Mesh(new CylinderGeometry(5.6, 5.56, 0.44, 48), woodPlinthSideMat);
  woodPlinth.position.y = -0.24;
  woodPlinth.castShadow = true;
  woodPlinth.receiveShadow = true;
  group.add(woodPlinth);

  const rimTorus = new Mesh(new TorusGeometry(5.54, 0.075, 10, 48), woodRimMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = -0.025;
  rimTorus.receiveShadow = true;
  group.add(rimTorus);

  // Papier-Plateau
  const plateau = new Mesh(new CylinderGeometry(5.48, 5.5, 0.06, 48), plateauMat);
  plateau.position.y = -0.02;
  plateau.receiveShadow = true;
  group.add(plateau);

  // Grünflächen-Inlays hinter den 5 Betrieben und in der Platzmitte
  const lawnBack = new Mesh(new CylinderGeometry(3.45, 3.48, 0.032, 56), lawnMat);
  lawnBack.position.set(0, 0.004, -2.55);
  lawnBack.scale.set(1.32, 1, 0.56);
  lawnBack.receiveShadow = true;
  group.add(lawnBack);

  const centerLawn = new Mesh(new CylinderGeometry(1.22, 1.25, 0.028, 40), lawnMat);
  centerLawn.position.set(0, 0.005, 0.65);
  centerLawn.scale.set(1.55, 1, 0.88);
  centerLawn.receiveShadow = true;
  group.add(centerLawn);

  // 3. Stilisierte Modell-Bäume am äußeren Inselrand (verdecken keine Betriebe)
  const trees = [
    { x: -4.45, z: 0.42, scale: 0.94, rot: 0.5 },
    { x: -2.65, z: -3.55, scale: 1.04, rot: 1.8 },
    { x: 2.65, z: -3.52, scale: 1.02, rot: 2.6 },
    { x: 4.48, z: 0.45, scale: 0.9, rot: 1.1 },
    { x: -3.85, z: 2.38, scale: 0.68, rot: 0.2 },
  ];

  const trunkGeo = new CylinderGeometry(0.06, 0.1, 0.95, 10);
  const branchGeo = new CylinderGeometry(0.032, 0.048, 0.46, 8);
  const puffOffsets: Array<[number, number, number, number]> = [
    [0, 1.18, 0, 0.52],
    [-0.3, 1.02, 0.18, 0.39],
    [0.3, 1.05, 0.12, 0.41],
    [0.05, 1.03, -0.29, 0.4],
    [-0.12, 1.4, -0.05, 0.36],
    [0.2, 1.32, -0.14, 0.32],
    [-0.25, 1.26, -0.16, 0.31],
    [0.14, 0.98, 0.28, 0.33],
    [-0.1, 0.96, -0.24, 0.3],
    [0.02, 1.52, 0.06, 0.28],
  ];

  const puffGeo = new IcosahedronGeometry(1, 1);
  const totalPuffs = trees.length * puffOffsets.length;
  const foliageInstances = new InstancedMesh(puffGeo, foliageMat, totalPuffs);
  foliageInstances.castShadow = true;
  foliageInstances.receiveShadow = true;

  const foliagePalette = [
    new Color(COLORS.sage),
    new Color(COLORS.sageLight),
    new Color(COLORS.sageMint),
    new Color(COLORS.sageDark),
  ];

  const dummy = new Object3D();
  const trunkParts: GeometryPart[] = [];
  let puffIndex = 0;

  for (const t of trees) {
    const qRot = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), t.rot);
    const treeMat = new Matrix4().compose(
      new Vector3(t.x, 0, t.z),
      qRot,
      new Vector3(t.scale, t.scale, t.scale),
    );

    const localObj = new Object3D();
    localObj.position.set(0, 0.46, 0);
    localObj.updateMatrix();
    trunkParts.push({
      geometry: trunkGeo,
      matrix: new Matrix4().multiplyMatrices(treeMat, localObj.matrix),
    });

    localObj.position.set(0.14, 0.78, 0);
    localObj.rotation.set(0, 0, -0.52);
    localObj.updateMatrix();
    trunkParts.push({
      geometry: branchGeo,
      matrix: new Matrix4().multiplyMatrices(treeMat, localObj.matrix),
    });

    localObj.position.set(-0.12, 0.72, 0.1);
    localObj.rotation.set(0.32, 0, 0.48);
    localObj.updateMatrix();
    trunkParts.push({
      geometry: branchGeo,
      matrix: new Matrix4().multiplyMatrices(treeMat, localObj.matrix),
    });

    for (let i = 0; i < puffOffsets.length; i++) {
      const [ox, oy, oz, r] = puffOffsets[i];
      const localPos = new Vector3(ox, oy, oz).multiplyScalar(t.scale).applyQuaternion(qRot);
      dummy.position.set(t.x + localPos.x, localPos.y, t.z + localPos.z);
      dummy.rotation.set(i * 0.4, t.rot + i * 0.7, 0);
      dummy.scale.set(r * t.scale, r * 0.84 * t.scale, r * t.scale);
      dummy.updateMatrix();
      foliageInstances.setMatrixAt(puffIndex, dummy.matrix);
      foliageInstances.setColorAt(puffIndex, foliagePalette[(puffIndex + i) % foliagePalette.length]);
      puffIndex++;
    }
  }
  const mergedTrunks = new Mesh(mergeStaticGeometries(trunkParts), woodDarkMat);
  mergedTrunks.castShadow = true;
  mergedTrunks.receiveShadow = true;
  group.add(mergedTrunks);
  trunkGeo.dispose();
  branchGeo.dispose();

  foliageInstances.instanceMatrix.needsUpdate = true;
  if (foliageInstances.instanceColor) foliageInstances.instanceColor.needsUpdate = true;
  group.add(foliageInstances);

  // 4. Grasbüschel per InstancedMesh (mobil weniger Instanzen)
  const grassDesktopCount = 120;
  const grassMobileCount = 60;
  const bladeGeo = new ConeGeometry(0.026, 0.068, 4);
  bladeGeo.translate(0, 0.034, 0);
  const grassMesh = new InstancedMesh(bladeGeo, grassMat, grassDesktopCount);
  grassMesh.receiveShadow = true;

  for (let i = 0; i < grassDesktopCount; i++) {
    const isCenter = i % 2 === 0;
    const ang = ((i * 137.5) % 360) * (Math.PI / 180);
    const rad = ((i * 29) % 100) / 100;
    let gx = 0;
    let gz = 0;
    if (isCenter) {
      gx = Math.cos(ang) * rad * 1.72;
      gz = 0.65 + Math.sin(ang) * rad * 0.94;
    } else {
      gx = Math.cos(ang) * rad * 4.0;
      gz = -2.65 + Math.sin(ang) * rad * 1.58;
    }
    const tiltX = (((i * 17) % 10) - 5) * 0.065;
    const tiltZ = (((i * 23) % 10) - 5) * 0.065;
    dummy.position.set(gx, 0.014, gz);
    dummy.rotation.set(tiltX, ang, tiltZ);
    const sc = 0.7 + ((i * 19) % 10) * 0.05;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
    grassMesh.setColorAt(i, foliagePalette[i % foliagePalette.length]);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  group.add(grassMesh);

  // 5. Kleine Kieselsteine per InstancedMesh entlang der Wegränder
  const pebbleDesktopCount = 96;
  const pebbleMobileCount = 48;
  const pebbleGeo = new IcosahedronGeometry(0.042, 0);
  const pebblesMesh = new InstancedMesh(pebbleGeo, pebbleMat, pebbleDesktopCount);
  pebblesMesh.receiveShadow = true;

  const pebbleColors = [
    new Color(COLORS.stoneEdge),
    new Color(COLORS.stoneVarB),
    new Color(COLORS.stoneVarC),
    new Color(COLORS.woodMid),
  ];

  for (let i = 0; i < pebbleDesktopCount; i++) {
    const t = i / pebbleDesktopCount;
    const ringAng = t * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const radX = isOuter ? 4.05 + ((i * 11) % 7) * 0.14 : 2.02 + ((i * 7) % 5) * 0.06;
    const radZ = isOuter ? 3.35 + ((i * 13) % 7) * 0.12 : 1.18 + ((i * 5) % 5) * 0.06;
    const px = Math.cos(ringAng) * radX;
    const pz = 0.55 + Math.sin(ringAng) * radZ;
    dummy.position.set(px, 0.016, pz);
    dummy.rotation.set(i * 0.5, i * 1.1, i * 0.3);
    const sx = 0.7 + ((i * 7) % 5) * 0.18;
    const sy = 0.42 + ((i * 3) % 4) * 0.08;
    const sz = 0.68 + ((i * 9) % 5) * 0.16;
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    pebblesMesh.setMatrixAt(i, dummy.matrix);
    pebblesMesh.setColorAt(i, pebbleColors[i % pebbleColors.length]);
  }
  pebblesMesh.instanceMatrix.needsUpdate = true;
  if (pebblesMesh.instanceColor) pebblesMesh.instanceColor.needsUpdate = true;
  group.add(pebblesMesh);

  // 6. Parkbank auf dem zentralen Platz
  const bench = new Group();
  bench.name = 'Parkbank';
  bench.position.set(-0.55, 0, 0.68);
  bench.rotation.y = 0.42;

  const benchShadow = new Mesh(
    new PlaneGeometry(1.15, 0.56),
    new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  benchShadow.rotation.x = -Math.PI / 2;
  benchShadow.position.y = 0.018;
  bench.add(benchShadow);

  const legGeo = createRoundedBox(0.05, 0.24, 0.34, 0.012, 1);
  const plankGeo = createRoundedBox(0.92, 0.042, 0.13, 0.012, 1);
  const backPlankGeo = createRoundedBox(0.92, 0.16, 0.045, 0.012, 1);
  const postGeo = createRoundedBox(0.042, 0.26, 0.042, 0.01, 1);

  const benchInkParts: GeometryPart[] = [];
  const benchWoodParts: GeometryPart[] = [];
  const tmpObj = new Object3D();

  for (const lx of [-0.36, 0.36]) {
    tmpObj.position.set(lx, 0.12, 0);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.updateMatrix();
    benchInkParts.push({ geometry: legGeo, matrix: tmpObj.matrix.clone() });

    tmpObj.position.set(lx, 0.34, -0.14);
    tmpObj.rotation.set(-0.16, 0, 0);
    tmpObj.updateMatrix();
    benchInkParts.push({ geometry: postGeo, matrix: tmpObj.matrix.clone() });
  }
  for (const sz of [-0.08, 0.08]) {
    tmpObj.position.set(0, 0.24, sz);
    tmpObj.rotation.set(0, 0, 0);
    tmpObj.updateMatrix();
    benchWoodParts.push({ geometry: plankGeo, matrix: tmpObj.matrix.clone() });
  }
  tmpObj.position.set(0, 0.42, -0.15);
  tmpObj.rotation.set(-0.16, 0, 0);
  tmpObj.updateMatrix();
  benchWoodParts.push({ geometry: backPlankGeo, matrix: tmpObj.matrix.clone() });

  const benchInkMesh = new Mesh(mergeStaticGeometries(benchInkParts), inkMat);
  benchInkMesh.castShadow = true;
  benchInkMesh.receiveShadow = true;
  bench.add(benchInkMesh);

  const benchWoodMesh = new Mesh(mergeStaticGeometries(benchWoodParts), woodMidMat);
  benchWoodMesh.castShadow = true;
  benchWoodMesh.receiveShadow = true;
  bench.add(benchWoodMesh);

  legGeo.dispose();
  plankGeo.dispose();
  backPlankGeo.dispose();
  postGeo.dispose();
  group.add(bench);

  // 7. Platz-Laterne mit Einschaltflackern und weichem Lichthof-Sprite
  const lanternGroup = new Group();
  lanternGroup.name = 'PlatzLaterne';
  lanternGroup.position.set(1.38, 0, 0.72);

  const plinthGeo = new CylinderGeometry(0.09, 0.12, 0.14, 12);
  const poleGeo = new CylinderGeometry(0.032, 0.045, 1.48, 10);
  const collarGeo = new CylinderGeometry(0.11, 0.06, 0.08, 12);
  const capGeo = new CylinderGeometry(0.02, 0.17, 0.11, 12);

  const lanternMetalMesh = new Mesh(
    mergeStaticGeometries([
      { geometry: plinthGeo, matrix: new Matrix4().makeTranslation(0, 0.07, 0) },
      { geometry: poleGeo, matrix: new Matrix4().makeTranslation(0, 0.85, 0) },
      { geometry: collarGeo, matrix: new Matrix4().makeTranslation(0, 1.56, 0) },
      { geometry: capGeo, matrix: new Matrix4().makeTranslation(0, 1.85, 0) },
    ]),
    inkMat,
  );
  lanternMetalMesh.castShadow = true;
  lanternGroup.add(lanternMetalMesh);
  plinthGeo.dispose();
  poleGeo.dispose();
  collarGeo.dispose();
  capGeo.dispose();

  const lanternGlassMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lamp,
    emissiveIntensity: 0.05,
    roughness: 0.28,
    metalness: 0.05,
  });
  const lanternGlobe = new Mesh(new SphereGeometry(0.135, 14, 12), lanternGlassMat);
  lanternGlobe.position.y = 1.69;
  lanternGlobe.scale.set(1, 1.18, 1);
  lanternGroup.add(lanternGlobe);

  const streetHaloMat = new SpriteMaterial({
    map: glowTex,
    color: COLORS.lamp,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const streetHalo = new Sprite(streetHaloMat);
  streetHalo.position.set(0, 1.69, 0);
  streetHalo.scale.set(1.55, 1.55, 1);
  lanternGroup.add(streetHalo);

  const streetLight = new PointLight(COLORS.lamp, 0, 8.8, 1.55);
  streetLight.position.set(0, 1.66, 0);
  lanternGroup.add(streetLight);
  group.add(lanternGroup);

  // 8. Dezente Rand-Poller am Platz (InstancedMesh)
  const bollardPositions: Array<[number, number]> = [
    [-4.12, -0.2],
    [4.05, -0.18],
    [-2.42, 2.75],
    [2.52, 2.75],
  ];
  const bollards = new InstancedMesh(
    new CylinderGeometry(0.042, 0.048, 0.28, 12),
    inkMat,
    bollardPositions.length,
  );
  bollards.receiveShadow = true;
  const mat4 = new Matrix4();
  bollardPositions.forEach(([bx, bz], idx) => {
    mat4.makeTranslation(bx, 0.14, bz);
    bollards.setMatrixAt(idx, mat4);
  });
  bollards.instanceMatrix.needsUpdate = true;
  group.add(bollards);

  // 9. Mond und kleine Sterne NUR RECHTS im Himmel
  const skyGroup = new Group();
  skyGroup.name = 'NachthimmelRechts';
  group.add(skyGroup);

  const moonMat = new MeshBasicMaterial({
    color: COLORS.lampWarm,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const moonMesh = new Mesh(new CircleGeometry(0.28, 24), moonMat);
  moonMesh.position.set(3.45, 2.75, -4.3);
  skyGroup.add(moonMesh);

  const moonHaloMat = new SpriteMaterial({
    map: glowTex,
    color: COLORS.lampWarm,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const moonHalo = new Sprite(moonHaloMat);
  moonHalo.position.copy(moonMesh.position);
  moonHalo.scale.set(1.65, 1.65, 1);
  skyGroup.add(moonHalo);

  const starPositions: Array<[number, number, number, number]> = [
    [2.45, 3.05, -4.5, 0.038],
    [4.05, 3.15, -4.3, 0.042],
    [4.65, 2.45, -3.9, 0.034],
    [2.75, 2.35, -4.2, 0.032],
    [4.15, 2.15, -3.8, 0.036],
    [4.85, 2.95, -4.0, 0.032],
    [2.15, 2.75, -4.6, 0.03],
    [3.65, 3.45, -4.4, 0.035],
  ];
  const starMat = new MeshBasicMaterial({
    color: COLORS.paperWarm,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const starsMesh = new InstancedMesh(new SphereGeometry(1, 8, 6), starMat, starPositions.length);
  starPositions.forEach(([sx, sy, sz, sr], idx) => {
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(sr);
    dummy.updateMatrix();
    starsMesh.setMatrixAt(idx, dummy.matrix);
  });
  starsMesh.instanceMatrix.needsUpdate = true;
  skyGroup.add(starsMesh);

  // 10. Vogelpaar am Morgen (fliegt rechts über den Gewerbebogen)
  const birdsGroup = new Group();
  birdsGroup.name = 'Vogelpaar';
  group.add(birdsGroup);

  const birdMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.72,
    side: DoubleSide,
  });
  const birdWingGeo = new PlaneGeometry(0.16, 0.075);
  birdWingGeo.translate(0.08, 0, 0);

  interface BirdRig {
    root: Group;
    wingL: Mesh;
    wingR: Mesh;
  }
  const birds: BirdRig[] = [];
  for (let b = 0; b < 2; b++) {
    const root = new Group();
    const body = new Mesh(new ConeGeometry(0.025, 0.14, 6), birdMat);
    body.rotation.x = Math.PI / 2;
    root.add(body);

    const wingL = new Mesh(birdWingGeo, birdMat);
    wingL.rotation.x = -Math.PI / 2;
    root.add(wingL);

    const wingR = new Mesh(birdWingGeo, birdMat);
    wingR.rotation.x = -Math.PI / 2;
    wingR.scale.x = -1;
    root.add(wingR);

    root.scale.setScalar(b === 0 ? 1.0 : 0.84);
    birdsGroup.add(root);
    birds.push({ root, wingL, wingR });
  }

  return {
    group,
    streetLight,
    setMobileMode(isMobile: boolean) {
      grassMesh.count = isMobile ? grassMobileCount : grassDesktopCount;
      pebblesMesh.count = isMobile ? pebbleMobileCount : pebbleDesktopCount;
    },
    update(p: number, nightFactor: number, timeSec: number, reducedMotion: boolean) {
      const turnOn = getLanternFlicker(p, 0.185, 0.235);
      const turnOff = 1 - smoothstep(0.79, 0.85, p);
      const lanternLevel = clamp(turnOn * turnOff, 0, 1);

      const shimmer = reducedMotion ? 1 : 1 + Math.sin(timeSec * 2.4) * 0.035;
      lanternGlassMat.emissiveIntensity = lerp(0.04, 2.5 * shimmer, lanternLevel);
      streetLight.intensity = lerp(0, 4.8 * shimmer, lanternLevel);
      streetHaloMat.opacity = lanternLevel * 0.62 * shimmer;
      streetHalo.scale.setScalar(lerp(1.2, 1.75, lanternLevel));

      contactShadowMat.opacity = lerp(0.92, 0.2, nightFactor);
      foliageMat.emissiveIntensity = lerp(0.0, 0.28, nightFactor);
      grassMat.emissiveIntensity = lerp(0.0, 0.22, nightFactor);

      const skyAlpha = smoothstep(0.19, 0.26, p) * (1 - smoothstep(0.77, 0.84, p));
      skyGroup.visible = skyAlpha > 0.01;
      moonMat.opacity = skyAlpha * 0.92;
      moonHaloMat.opacity = skyAlpha * 0.45;
      starMat.opacity = skyAlpha * (reducedMotion ? 0.85 : 0.78 + Math.sin(timeSec * 1.9) * 0.12);
      moonMesh.lookAt(3.4, 3.0, 8.0);

      const birdAppear = smoothstep(0.81, 0.86, p);
      birdsGroup.visible = birdAppear > 0.01;
      if (birdsGroup.visible) {
        const flightT = clamp((p - 0.81) / 0.19, 0, 1);
        for (let b = 0; b < birds.length; b++) {
          const lag = b * 0.08;
          const bt = clamp(flightT - lag, 0, 1);
          const bx = lerp(3.4, 0.85, bt) + b * 0.34;
          const by = 2.9 + Math.sin(bt * Math.PI) * 0.55 + b * 0.18;
          const bz = lerp(-1.55, -2.95, bt) - b * 0.24;
          birds[b].root.position.set(bx, by, bz);
          birds[b].root.rotation.y = -2.25;
          birds[b].root.scale.setScalar((b === 0 ? 1.0 : 0.84) * birdAppear);

          const flapPhase = reducedMotion
            ? bt * Math.PI * 6 + b * 1.2
            : timeSec * 7.2 + b * 1.4;
          const flap = Math.sin(flapPhase) * 0.46;
          birds[b].wingL.rotation.z = flap;
          birds[b].wingR.rotation.z = -flap;
        }
      }
    },
  };
}
