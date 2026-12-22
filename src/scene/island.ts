import {
  CylinderGeometry,
  DataTexture,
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
  RGBAFormat,
  SphereGeometry,
  TorusGeometry,
  UnsignedByteType,
  Vector3,
} from 'three';
import { createRoundedBox } from './geometry';
import { COLORS, clamp, lerp } from './palette';

export interface IslandRig {
  group: Group;
  streetLight: PointLight;
  update(nightFactor: number, timeSec: number): void;
}

/** Erzeugt eine rein radiale, weiche Schatten-Textur ohne Text */
function createSoftShadowTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const alpha = Math.pow(clamp(1 - dist, 0, 1), 2.1);
      const idx = (y * size + x) * 4;
      data[idx] = 19;
      data[idx + 1] = 46;
      data[idx + 2] = 45;
      data[idx + 3] = Math.round(alpha * 58);
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.needsUpdate = true;
  return tex;
}

export function createIsland(): IslandRig {
  const group = new Group();
  group.name = 'InselDiorama';

  // Materialien im Architekturmodell-Stil (Papier, Holz, Mattlack)
  const woodRimMat = new MeshStandardMaterial({
    color: COLORS.woodLight,
    roughness: 0.78,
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
    roughness: 0.58,
    metalness: 0.14,
  });
  const plateauMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.9,
    metalness: 0.0,
  });
  const lawnMat = new MeshStandardMaterial({
    color: COLORS.sage,
    roughness: 0.88,
    metalness: 0.0,
  });
  const foliageMat = new MeshStandardMaterial({
    color: COLORS.sageLight,
    roughness: 0.86,
    metalness: 0.0,
  });

  // 1. Weicher Bodenschatten unter dem Sockel
  const shadowTex = createSoftShadowTexture();
  const contactShadowMat = new MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    opacity: 0.9,
  });
  const contactShadow = new Mesh(new PlaneGeometry(11.4, 11.4), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.63;
  group.add(contactShadow);

  // 2. Mehrschichtiger runder Modellbau-Sockel
  const baseInkGeo = new CylinderGeometry(4.62, 4.46, 0.16, 64);
  const baseInk = new Mesh(baseInkGeo, inkMat);
  baseInk.position.y = -0.52;
  baseInk.receiveShadow = true;
  group.add(baseInk);

  const woodPlinthGeo = new CylinderGeometry(4.68, 4.64, 0.42, 64);
  const woodPlinth = new Mesh(woodPlinthGeo, woodRimMat);
  woodPlinth.position.y = -0.23;
  woodPlinth.castShadow = true;
  woodPlinth.receiveShadow = true;
  group.add(woodPlinth);

  // Abgerundete Oberkante des Holzrands
  const rimTorus = new Mesh(new TorusGeometry(4.62, 0.07, 14, 72), woodRimMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = -0.025;
  rimTorus.receiveShadow = true;
  group.add(rimTorus);

  // Papier-Plateau (Platzfläche)
  const plateauGeo = new CylinderGeometry(4.56, 4.58, 0.06, 64);
  const plateau = new Mesh(plateauGeo, plateauMat);
  plateau.position.y = -0.02;
  plateau.receiveShadow = true;
  group.add(plateau);

  // Leichte Grünflächen-Inlay-Insel im Hintergrund/Seitenzone (für Bäume & Platzgefühl)
  const lawnBackGeo = new CylinderGeometry(2.35, 2.38, 0.032, 48);
  const lawnBack = new Mesh(lawnBackGeo, lawnMat);
  lawnBack.position.set(-1.35, 0.005, -1.95);
  lawnBack.scale.set(1.42, 1, 0.72);
  lawnBack.receiveShadow = true;
  group.add(lawnBack);

  const lawnRightGeo = new CylinderGeometry(1.12, 1.15, 0.03, 36);
  const lawnRight = new Mesh(lawnRightGeo, lawnMat);
  lawnRight.position.set(2.65, 0.004, -0.82);
  lawnRight.scale.set(1.02, 1, 1.15);
  lawnRight.receiveShadow = true;
  group.add(lawnRight);

  // Kleines zentrales Rasen-Beet sauber innerhalb des Rundwegs
  const centerLawn = new Mesh(new CylinderGeometry(0.92, 0.95, 0.028, 36), lawnMat);
  centerLawn.position.set(0.28, 0.005, 1.05);
  centerLawn.scale.set(1.24, 1, 0.86);
  centerLawn.receiveShadow = true;
  group.add(centerLawn);

  // 3. Stilisierte Modell-Bäume (Holzstamm + InstancedMesh Laubkissen)
  const trees = [
    { x: 1.68, z: -2.42, scale: 1.12, rot: 0.4 },
    { x: -3.28, z: -0.58, scale: 0.96, rot: 1.9 },
    { x: 3.12, z: -0.95, scale: 0.78, rot: 2.7 },
    { x: -2.85, z: 1.92, scale: 0.62, rot: 0.9 },
  ];

  const trunkGeo = new CylinderGeometry(0.06, 0.1, 0.95, 10);
  const branchGeo = new CylinderGeometry(0.032, 0.048, 0.46, 8);
  const puffOffsets: Array<[number, number, number, number]> = [
    [0, 1.18, 0, 0.56],
    [-0.28, 1.02, 0.18, 0.4],
    [0.29, 1.05, 0.12, 0.42],
    [0.05, 1.04, -0.28, 0.41],
    [-0.12, 1.38, -0.05, 0.37],
  ];

  const puffGeo = new IcosahedronGeometry(1, 2);
  const totalPuffs = trees.length * puffOffsets.length;
  const foliageInstances = new InstancedMesh(puffGeo, foliageMat, totalPuffs);
  foliageInstances.castShadow = true;
  foliageInstances.receiveShadow = true;

  const dummy = new Object3D();
  const puffColor = new Object3D();
  let puffIndex = 0;

  for (const t of trees) {
    const treeGroup = new Group();
    treeGroup.position.set(t.x, 0, t.z);
    treeGroup.rotation.y = t.rot;
    treeGroup.scale.setScalar(t.scale);

    const trunk = new Mesh(trunkGeo, woodDarkMat);
    trunk.position.y = 0.46;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    const branchA = new Mesh(branchGeo, woodDarkMat);
    branchA.position.set(0.14, 0.78, 0);
    branchA.rotation.z = -0.52;
    branchA.castShadow = true;
    treeGroup.add(branchA);

    const branchB = new Mesh(branchGeo, woodDarkMat);
    branchB.position.set(-0.12, 0.72, 0.1);
    branchB.rotation.z = 0.48;
    branchB.rotation.x = 0.32;
    branchB.castShadow = true;
    treeGroup.add(branchB);

    group.add(treeGroup);

    // Laubkissen per InstancedMesh platzieren
    const qRot = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), t.rot);
    for (let i = 0; i < puffOffsets.length; i++) {
      const [ox, oy, oz, r] = puffOffsets[i];
      const localPos = new Vector3(ox, oy, oz).multiplyScalar(t.scale).applyQuaternion(qRot);
      dummy.position.set(t.x + localPos.x, localPos.y, t.z + localPos.z);
      dummy.rotation.set(i * 0.4, t.rot + i * 0.7, 0);
      dummy.scale.set(r * t.scale, r * 0.84 * t.scale, r * t.scale);
      dummy.updateMatrix();
      foliageInstances.setMatrixAt(puffIndex, dummy.matrix);

      // Leichte Nuancierung im gedeckten Salbei-Grün
      const shade = i % 2 === 0 ? 1.0 : 0.88;
      puffColor.position.set(0.49 * shade, 0.59 * shade, 0.51 * shade);
      foliageInstances.setColorAt(
        puffIndex,
        foliageMat.color.clone().multiplyScalar(shade),
      );
      puffIndex++;
    }
  }
  foliageInstances.instanceMatrix.needsUpdate = true;
  if (foliageInstances.instanceColor) {
    foliageInstances.instanceColor.needsUpdate = true;
  }
  group.add(foliageInstances);
  void puffColor;

  // 4. Parkbank am Platz (Holzlatten + Tinte-Gestell)
  const bench = new Group();
  bench.name = 'Parkbank';
  bench.position.set(0.78, 0, 0.72);
  bench.rotation.y = -0.52;

  const legGeo = createRoundedBox(0.05, 0.24, 0.34, 0.012, 2);
  for (const lx of [-0.36, 0.36]) {
    const leg = new Mesh(legGeo, inkMat);
    leg.position.set(lx, 0.12, 0);
    leg.castShadow = true;
    leg.receiveShadow = true;
    bench.add(leg);
  }
  const plankGeo = createRoundedBox(0.92, 0.042, 0.13, 0.012, 2);
  for (const sz of [-0.08, 0.08]) {
    const seat = new Mesh(plankGeo, woodMidMat);
    seat.position.set(0, 0.24, sz);
    seat.castShadow = true;
    seat.receiveShadow = true;
    bench.add(seat);
  }
  const backPlank = new Mesh(createRoundedBox(0.92, 0.16, 0.045, 0.012, 2), woodMidMat);
  backPlank.position.set(0, 0.42, -0.15);
  backPlank.rotation.x = -0.16;
  backPlank.castShadow = true;
  backPlank.receiveShadow = true;
  bench.add(backPlank);

  const postGeo = createRoundedBox(0.042, 0.26, 0.042, 0.01, 2);
  for (const lx of [-0.36, 0.36]) {
    const post = new Mesh(postGeo, inkMat);
    post.position.set(lx, 0.34, -0.14);
    post.rotation.x = -0.16;
    post.castShadow = true;
    bench.add(post);
  }
  group.add(bench);

  // 5. Platz-Laterne neben der Bank (lässt Ladentür vollständig frei)
  const lanternGroup = new Group();
  lanternGroup.name = 'PlatzLaterne';
  lanternGroup.position.set(1.38, 0, 0.42);

  const plinth = new Mesh(new CylinderGeometry(0.09, 0.12, 0.14, 16), inkMat);
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  lanternGroup.add(plinth);

  const pole = new Mesh(new CylinderGeometry(0.032, 0.045, 1.48, 12), inkMat);
  pole.position.y = 0.85;
  pole.castShadow = true;
  lanternGroup.add(pole);

  const collar = new Mesh(new CylinderGeometry(0.11, 0.06, 0.08, 14), inkMat);
  collar.position.y = 1.56;
  lanternGroup.add(collar);

  const lanternGlassMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lamp,
    emissiveIntensity: 0.05,
    roughness: 0.28,
    metalness: 0.05,
  });
  const lanternGlobe = new Mesh(new SphereGeometry(0.135, 18, 14), lanternGlassMat);
  lanternGlobe.position.y = 1.69;
  lanternGlobe.scale.set(1, 1.18, 1);
  lanternGroup.add(lanternGlobe);

  const lanternCap = new Mesh(new CylinderGeometry(0.02, 0.17, 0.11, 16), inkMat);
  lanternCap.position.y = 1.85;
  lanternCap.castShadow = true;
  lanternGroup.add(lanternCap);

  const streetLight = new PointLight(COLORS.lamp, 0, 7.5, 1.7);
  streetLight.position.set(0, 1.66, 0);
  lanternGroup.add(streetLight);
  group.add(lanternGroup);

  // Dezente Rand-Poller am Platz (InstancedMesh für Wiederholtes)
  const bollardPositions: Array<[number, number]> = [
    [-2.42, -1.65],
    [-2.68, -0.82],
    [1.82, -1.45],
    [2.32, -0.25],
  ];
  const bollardGeo = new CylinderGeometry(0.042, 0.048, 0.28, 12);
  const bollards = new InstancedMesh(bollardGeo, inkMat, bollardPositions.length);
  bollards.castShadow = true;
  bollards.receiveShadow = true;
  const mat4 = new Matrix4();
  bollardPositions.forEach(([bx, bz], idx) => {
    mat4.makeTranslation(bx, 0.14, bz);
    bollards.setMatrixAt(idx, mat4);
  });
  bollards.instanceMatrix.needsUpdate = true;
  group.add(bollards);

  return {
    group,
    streetLight,
    update(nightFactor: number, timeSec: number) {
      const shimmer = 1 + Math.sin(timeSec * 2.3) * 0.035;
      const glow = clamp(nightFactor, 0, 1);
      lanternGlassMat.emissiveIntensity = lerp(0.04, 2.2 * shimmer, glow);
      streetLight.intensity = lerp(0, 4.4 * shimmer, glow);
      contactShadowMat.opacity = lerp(0.92, 0.18, glow);
    },
  };
}
