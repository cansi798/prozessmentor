import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import {
  createGableRoofGeometry,
  createRoundedBox,
  mergeStaticGeometries,
  type GeometryPart,
} from './geometry';
import { COLORS, clamp, lerp, smoothstep } from './palette';
import { createBarberPoleTexture, createSoftGlowTexture } from './textures';

export interface BusinessDoorway {
  id: 'onlineshop' | 'kosmetik' | 'handwerk' | 'buero' | 'friseur';
  stepWorld: Vector3;
  insideWorld: Vector3;
}

export interface BusinessesRig {
  group: Group;
  doorways: BusinessDoorway[];
  businessesLight: PointLight;
  update(p: number, nightFactor: number, timeSec: number, reducedMotion: boolean): void;
}

interface BuildingControl {
  glassMat: MeshStandardMaterial;
  backMat: MeshStandardMaterial;
  haloMat: SpriteMaterial;
  doorPivot?: Group;
  rollDoor?: Group;
  openStart: number;
  closeStart: number;
}

export function createBusinesses(): BusinessesRig {
  const group = new Group();
  group.name = 'FuenfBetriebe';

  const barberTex = createBarberPoleTexture();
  const glowTex = createSoftGlowTexture();
  const dummy = new Object3D();

  // Gemeinsame Architekturmodell-Materialien
  const wallMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.86,
    metalness: 0.0,
  });
  const wallAltMat = new MeshStandardMaterial({
    color: COLORS.plaster,
    roughness: 0.88,
    metalness: 0.0,
  });
  const plinthMat = new MeshStandardMaterial({
    color: COLORS.stoneEdge,
    roughness: 0.84,
    metalness: 0.02,
  });
  const roofInkMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.62,
    metalness: 0.08,
  });
  const petrolMat = new MeshStandardMaterial({
    color: COLORS.petrol,
    roughness: 0.46,
    metalness: 0.08,
  });
  const woodMat = new MeshStandardMaterial({
    color: COLORS.woodMid,
    roughness: 0.74,
    metalness: 0.02,
  });
  const woodLightMat = new MeshStandardMaterial({
    color: COLORS.woodLight,
    roughness: 0.75,
    metalness: 0.02,
  });
  const woodDarkMat = new MeshStandardMaterial({
    color: COLORS.woodDark,
    roughness: 0.78,
    metalness: 0.02,
  });
  const paperMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.82,
    metalness: 0.0,
  });
  const brassMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.3,
    metalness: 0.72,
  });
  const mirrorMat = new MeshStandardMaterial({
    color: '#d9e3e0',
    roughness: 0.1,
    metalness: 0.85,
  });
  const shrubMat = new MeshStandardMaterial({
    color: COLORS.sageDark,
    roughness: 0.85,
  });

  // Statische Teile je Material bündeln (minimaler Draw-Call-Haushalt)
  const staticBuckets = new Map<MeshStandardMaterial, GeometryPart[]>();
  const tempGeosToDispose: BufferGeometry[] = [];
  const localObj = new Object3D();

  function addStatic(
    parent: Group,
    geometry: BufferGeometry,
    mat: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    disposeAfter = true,
  ): void {
    parent.updateMatrix();
    localObj.position.set(x, y, z);
    localObj.rotation.set(rx, ry, rz);
    localObj.scale.set(1, 1, 1);
    localObj.updateMatrix();
    const worldMat = new Matrix4().multiplyMatrices(parent.matrix, localObj.matrix);

    let list = staticBuckets.get(mat);
    if (!list) {
      list = [];
      staticBuckets.set(mat, list);
    }
    list.push({ geometry, matrix: worldMat });
    if (disposeAfter) tempGeosToDispose.push(geometry);
  }

  const controls: BuildingControl[] = [];
  const doorways: BusinessDoorway[] = [];

  function makeBuildingMaterials(): {
    glassMat: MeshStandardMaterial;
    backMat: MeshStandardMaterial;
    haloMat: SpriteMaterial;
  } {
    return {
      glassMat: new MeshStandardMaterial({
        color: COLORS.glassDark,
        emissive: COLORS.lampWarm,
        emissiveIntensity: 0.4,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.46,
      }),
      backMat: new MeshStandardMaterial({
        color: COLORS.paperWarm,
        emissive: COLORS.lamp,
        emissiveIntensity: 0.5,
        roughness: 0.78,
      }),
      haloMat: new SpriteMaterial({
        map: glowTex,
        color: COLORS.lampWarm,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    };
  }

  function registerDoorway(
    id: BusinessDoorway['id'],
    bGroup: Group,
    localStep: Vector3,
    localInside: Vector3,
  ): void {
    bGroup.updateMatrixWorld(true);
    doorways.push({
      id,
      stepWorld: localStep.clone().applyMatrix4(bGroup.matrixWorld),
      insideWorld: localInside.clone().applyMatrix4(bGroup.matrixWorld),
    });
  }

  // =====================================================================
  // 1. ONLINESHOP / VERSAND (Links außen: Laderampe, Paketstapel, Lieferwagen)
  // =====================================================================
  const shopB = new Group();
  shopB.name = 'Onlineshop';
  shopB.position.set(-3.28, 0, -1.05);
  shopB.rotation.y = 0.62;
  group.add(shopB);

  const shopMats = makeBuildingMaterials();
  addStatic(shopB, createRoundedBox(1.62, 0.18, 1.32, 0.03, 1), plinthMat, 0, 0.09, 0);
  addStatic(shopB, createRoundedBox(1.52, 1.02, 0.92, 0.04, 1), wallAltMat, 0, 0.68, -0.14);
  addStatic(shopB, createRoundedBox(1.56, 0.14, 0.44, 0.02, 1), woodMat, 0, 0.1, 0.64);
  addStatic(shopB, createRoundedBox(1.68, 0.12, 1.36, 0.03, 1), petrolMat, 0, 1.24, 0.02);
  addStatic(shopB, createRoundedBox(1.48, 0.06, 0.48, 0.015, 1), roofInkMat, 0, 1.02, 0.54, 0.14, 0, 0);
  addStatic(shopB, createRoundedBox(0.62, 0.56, 0.06, 0.012, 1), petrolMat, -0.34, 0.68, 0.34);

  const shopBack = new Mesh(createRoundedBox(1.18, 0.72, 0.06, 0.01, 1), shopMats.backMat);
  shopBack.position.set(0, 0.64, 0.25);
  shopB.add(shopBack);

  const shopWinPane = new Mesh(createRoundedBox(0.52, 0.46, 0.07, 0.008, 1), shopMats.glassMat);
  shopWinPane.position.set(-0.34, 0.68, 0.34);
  shopB.add(shopWinPane);

  const shopDoorPivot = new Group();
  shopDoorPivot.position.set(0.52, 0.18, 0.34);
  shopB.add(shopDoorPivot);
  const shopDoorLeaf = new Mesh(createRoundedBox(0.42, 0.78, 0.045, 0.012, 1), woodMat);
  shopDoorLeaf.position.set(-0.21, 0.39, 0);
  shopDoorPivot.add(shopDoorLeaf);
  const shopDoorGlass = new Mesh(createRoundedBox(0.24, 0.34, 0.055, 0.008, 1), shopMats.glassMat);
  shopDoorGlass.position.set(-0.21, 0.54, 0);
  shopDoorPivot.add(shopDoorGlass);

  // Paketstapel auf der Laderampe (InstancedMesh)
  const parcelMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const parcelShades = [new Color('#d0a875'), new Color('#c29864'), new Color('#dfc095')];
  const parcelSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-0.56, 0.26, 0.66, 0.22, 0.18, 0.2, 0.1],
    [-0.33, 0.24, 0.7, 0.18, 0.14, 0.18, -0.15],
    [-0.52, 0.42, 0.67, 0.16, 0.14, 0.16, 0.32],
    [-0.4, 0.38, 0.54, 0.2, 0.16, 0.18, 0.05],
    [0.6, 0.24, 0.68, 0.18, 0.15, 0.18, -0.22],
    [0.61, 0.38, 0.67, 0.13, 0.12, 0.13, 0.18],
  ];
  const parcelMesh = new InstancedMesh(
    createRoundedBox(1, 1, 1, 0.08, 1),
    parcelMat,
    parcelSpecs.length,
  );
  parcelMesh.receiveShadow = true;
  parcelSpecs.forEach(([px, py, pz, sx, sy, sz, ry], idx) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    parcelMesh.setMatrixAt(idx, dummy.matrix);
    parcelMesh.setColorAt(idx, parcelShades[idx % parcelShades.length]);
  });
  parcelMesh.instanceMatrix.needsUpdate = true;
  if (parcelMesh.instanceColor) parcelMesh.instanceColor.needsUpdate = true;
  shopB.add(parcelMesh);

  // Kleiner Lieferwagen neben der Laderampe (in statische Buckets gebündelt)
  const vanGroup = new Group();
  vanGroup.position.set(-1.05, 0, 0.62);
  vanGroup.rotation.y = 0.25;
  shopB.updateMatrix();
  vanGroup.updateMatrix();
  const vanWorldMat = new Matrix4().multiplyMatrices(shopB.matrix, vanGroup.matrix);

  function addVanPart(
    geometry: BufferGeometry,
    mat: MeshStandardMaterial,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    localObj.position.set(x, y, z);
    localObj.rotation.set(rx, ry, rz);
    localObj.scale.set(1, 1, 1);
    localObj.updateMatrix();
    let list = staticBuckets.get(mat);
    if (!list) {
      list = [];
      staticBuckets.set(mat, list);
    }
    list.push({ geometry, matrix: new Matrix4().multiplyMatrices(vanWorldMat, localObj.matrix) });
    tempGeosToDispose.push(geometry);
  }

  addVanPart(createRoundedBox(0.42, 0.36, 0.62, 0.04, 1), paperMat, 0, 0.27, -0.06);
  addVanPart(createRoundedBox(0.435, 0.075, 0.6, 0.01, 1), petrolMat, 0, 0.24, -0.06);
  addVanPart(createRoundedBox(0.38, 0.26, 0.28, 0.04, 1), paperMat, 0, 0.22, 0.32);
  const vanWheelGeo = new CylinderGeometry(0.085, 0.085, 0.055, 10);
  vanWheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.2, -0.22],
    [0.2, -0.22],
    [-0.2, 0.28],
    [0.2, 0.28],
  ] as Array<[number, number]>) {
    addVanPart(vanWheelGeo.clone(), roofInkMat, wx, 0.085, wz);
  }
  vanWheelGeo.dispose();

  const vanWindshield = new Mesh(createRoundedBox(0.32, 0.12, 0.04, 0.01, 1), shopMats.glassMat);
  vanWindshield.position.set(-1.05, 0.28, 0.62);
  vanWindshield.translateZ(0.45);
  vanWindshield.rotation.y = 0.25;
  shopB.add(vanWindshield);

  const shopHalo = new Sprite(shopMats.haloMat);
  shopHalo.position.set(0, 0.72, 0.65);
  shopHalo.scale.set(1.6, 1.2, 1);
  shopB.add(shopHalo);

  registerDoorway('onlineshop', shopB, new Vector3(0.32, 0.05, 1.05), new Vector3(0.32, 0.12, 0.3));
  controls.push({
    ...shopMats,
    doorPivot: shopDoorPivot,
    closeStart: 0.16,
    openStart: 0.795,
  });

  // =====================================================================
  // 2. KOSMETIK- / NAGELSTUDIO (Links-Mitte: großer Flakon als Schild, Blumen)
  // =====================================================================
  const kosmB = new Group();
  kosmB.name = 'Kosmetikstudio';
  kosmB.position.set(-1.75, 0, -2.38);
  kosmB.rotation.y = 0.3;
  group.add(kosmB);

  const kosmMats = makeBuildingMaterials();
  addStatic(kosmB, createRoundedBox(1.52, 0.14, 1.26, 0.03, 1), plinthMat, 0, 0.07, 0);
  addStatic(kosmB, createRoundedBox(1.42, 1.12, 1.08, 0.04, 1), wallMat, 0, 0.68, -0.05);
  addStatic(kosmB, createRoundedBox(1.54, 0.07, 1.2, 0.02, 1), woodLightMat, 0, 1.26, -0.05);
  addStatic(kosmB, createRoundedBox(1.38, 0.32, 1.04, 0.06, 1), roofInkMat, 0, 1.44, -0.05);
  addStatic(kosmB, createRoundedBox(0.62, 0.68, 0.06, 0.014, 1), petrolMat, -0.32, 0.66, 0.5);
  addStatic(kosmB, createRoundedBox(0.68, 0.11, 0.14, 0.015, 1), woodDarkMat, -0.32, 0.27, 0.56);
  // Flakon als Schild
  addStatic(kosmB, createRoundedBox(0.26, 0.26, 0.14, 0.045, 1), petrolMat, 0, 1.56, 0.46);
  addStatic(kosmB, new CylinderGeometry(0.042, 0.05, 0.07, 10), brassMat, 0, 1.72, 0.46);
  addStatic(kosmB, new SphereGeometry(0.068, 12, 10), brassMat, 0, 1.8, 0.46);

  const kosmBack = new Mesh(createRoundedBox(1.16, 0.86, 0.06, 0.01, 1), kosmMats.backMat);
  kosmBack.position.set(0, 0.62, 0.36);
  kosmB.add(kosmBack);
  const kosmWinPane = new Mesh(createRoundedBox(0.52, 0.58, 0.07, 0.008, 1), kosmMats.glassMat);
  kosmWinPane.position.set(-0.32, 0.66, 0.5);
  kosmB.add(kosmWinPane);

  const kosmDoorPivot = new Group();
  kosmDoorPivot.position.set(0.56, 0.14, 0.5);
  kosmB.add(kosmDoorPivot);
  const kosmDoorLeaf = new Mesh(createRoundedBox(0.42, 0.88, 0.045, 0.012, 1), woodMat);
  kosmDoorLeaf.position.set(-0.21, 0.44, 0);
  kosmDoorPivot.add(kosmDoorLeaf);
  const kosmDoorGlass = new Mesh(createRoundedBox(0.24, 0.38, 0.055, 0.008, 1), kosmMats.glassMat);
  kosmDoorGlass.position.set(-0.21, 0.6, 0);
  kosmDoorPivot.add(kosmDoorGlass);

  const kosmHalo = new Sprite(kosmMats.haloMat);
  kosmHalo.position.set(0, 0.68, 0.68);
  kosmHalo.scale.set(1.55, 1.2, 1);
  kosmB.add(kosmHalo);

  registerDoorway('kosmetik', kosmB, new Vector3(0.35, 0.05, 0.88), new Vector3(0.35, 0.12, 0.34));
  controls.push({
    ...kosmMats,
    doorPivot: kosmDoorPivot,
    closeStart: 0.174,
    openStart: 0.808,
  });

  // =====================================================================
  // 3. HANDWERKSBETRIEB IN DER MITTE (Rolltor, Werkbank, Holzstapel, Zahnrad/Hammer)
  // =====================================================================
  const hwB = new Group();
  hwB.name = 'Handwerksbetrieb';
  hwB.position.set(0, 0, -2.76);
  hwB.rotation.y = 0.0;
  group.add(hwB);

  const hwMats = makeBuildingMaterials();
  addStatic(hwB, createRoundedBox(1.94, 0.16, 1.48, 0.035, 1), plinthMat, 0, 0.08, 0);
  addStatic(hwB, createRoundedBox(1.82, 1.32, 0.98, 0.04, 1), wallMat, 0, 0.8, -0.18);
  for (const px of [-0.81, 0.02, 0.81]) {
    addStatic(hwB, createRoundedBox(0.2, 1.32, 0.42, 0.025, 1), wallMat, px, 0.8, 0.52);
  }
  addStatic(hwB, createRoundedBox(1.82, 0.28, 0.42, 0.025, 1), wallMat, 0, 1.32, 0.52);
  addStatic(hwB, createRoundedBox(0.64, 0.28, 0.36, 0.02, 1), wallMat, -0.39, 0.28, 0.5);
  addStatic(hwB, createRoundedBox(0.64, 0.68, 0.06, 0.012, 1), petrolMat, -0.39, 0.78, 0.7);
  addStatic(hwB, createRoundedBox(0.64, 1.02, 0.08, 0.012, 1), petrolMat, 0.41, 0.67, 0.7);

  // Werkbank
  addStatic(hwB, createRoundedBox(0.56, 0.05, 0.24, 0.01, 1), woodMat, -0.46, 0.28, 0.94);
  for (const lx of [-0.68, -0.24]) {
    addStatic(hwB, createRoundedBox(0.05, 0.26, 0.18, 0.01, 1), woodDarkMat, lx, 0.13, 0.94);
  }
  addStatic(hwB, createRoundedBox(0.08, 0.07, 0.07, 0.01, 1), petrolMat, -0.28, 0.33, 1.0);

  // Dach, Traufe, Regenrinnen, Schornstein
  addStatic(hwB, createRoundedBox(1.98, 0.08, 1.56, 0.02, 1), woodLightMat, 0, 1.49, 0.02);
  addStatic(hwB, createGableRoofGeometry(1.82, 0.72, 1.42, 0.02), wallMat, 0, 1.52, 0.02);
  addStatic(hwB, createRoundedBox(1.22, 0.075, 1.66, 0.02, 1), roofInkMat, -0.54, 1.88, 0.02, 0, 0, 0.64);
  addStatic(hwB, createRoundedBox(1.22, 0.075, 1.66, 0.02, 1), roofInkMat, 0.54, 1.88, 0.02, 0, 0, -0.64);

  const hwGutterGeo = new CylinderGeometry(0.03, 0.03, 1.66, 8);
  hwGutterGeo.rotateX(Math.PI / 2);
  addStatic(hwB, hwGutterGeo, roofInkMat, -1.04, 1.5, 0.02, 0, 0, 0, false);
  addStatic(hwB, hwGutterGeo, roofInkMat, 1.04, 1.5, 0.02);
  addStatic(hwB, createRoundedBox(0.2, 0.42, 0.2, 0.02, 1), plinthMat, -0.44, 2.2, -0.4);

  // Zahnrad- & Hammerschild im Giebel
  addStatic(hwB, new TorusGeometry(0.16, 0.034, 8, 16), petrolMat, 0, 1.82, 0.76);
  const toothGeo = createRoundedBox(0.055, 0.065, 0.045, 0.008, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addStatic(
      hwB,
      toothGeo,
      petrolMat,
      Math.cos(a) * 0.19,
      1.82 + Math.sin(a) * 0.19,
      0.76,
      0,
      0,
      a + Math.PI / 2,
      i === 7,
    );
  }
  addStatic(hwB, createRoundedBox(0.036, 0.24, 0.036, 0.008, 1), woodDarkMat, -0.01, 1.8, 0.785, 0, 0, -0.55);
  addStatic(hwB, createRoundedBox(0.14, 0.055, 0.05, 0.01, 1), brassMat, 0.055, 1.885, 0.785, 0, 0, -0.55);

  const hwBack = new Mesh(createRoundedBox(1.56, 1.06, 0.06, 0.01, 1), hwMats.backMat);
  hwBack.position.set(0, 0.68, 0.22);
  hwB.add(hwBack);
  const hwWinPane = new Mesh(createRoundedBox(0.54, 0.58, 0.07, 0.008, 1), hwMats.glassMat);
  hwWinPane.position.set(-0.39, 0.78, 0.7);
  hwB.add(hwWinPane);

  // Rolltor als EIN zusammengefügtes Mesh (fährt hoch in Kapitel 5)
  const rollDoor = new Group();
  rollDoor.position.set(0.41, 0.16, 0.68);
  hwB.add(rollDoor);
  const slatGeo = createRoundedBox(0.56, 0.12, 0.04, 0.01, 1);
  const rollParts: GeometryPart[] = [];
  for (let s = 0; s < 7; s++) {
    rollParts.push({
      geometry: slatGeo,
      matrix: new Matrix4().makeTranslation(0, 0.08 + s * 0.13, 0),
    });
  }
  const rollMesh = new Mesh(mergeStaticGeometries(rollParts), woodLightMat);
  rollMesh.castShadow = true;
  rollDoor.add(rollMesh);
  slatGeo.dispose();

  // Holzstapel (InstancedMesh)
  const logGeo = new CylinderGeometry(0.048, 0.048, 0.38, 8);
  logGeo.rotateX(Math.PI / 2);
  const logOffsets: Array<[number, number]> = [
    [-1.12, 0.05],
    [-1.02, 0.05],
    [-0.92, 0.05],
    [-1.07, 0.13],
    [-0.97, 0.13],
    [-1.02, 0.21],
  ];
  const logsMesh = new InstancedMesh(logGeo, woodMat, logOffsets.length);
  logsMesh.receiveShadow = true;
  logOffsets.forEach(([lx, ly], idx) => {
    dummy.position.set(lx, ly, 0.38);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    logsMesh.setMatrixAt(idx, dummy.matrix);
  });
  logsMesh.instanceMatrix.needsUpdate = true;
  hwB.add(logsMesh);

  // Dachziegelreihen (InstancedMesh)
  const tileMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.58, metalness: 0.1 });
  const tileShades = [new Color('#163332'), new Color('#1c3f3d'), new Color('#132e2d')];
  const hwTiles = new InstancedMesh(createRoundedBox(0.24, 0.024, 0.24, 0.007, 1), tileMat, 48);
  let tIdx = 0;
  for (const side of [-1, 1] as const) {
    const ang = side === -1 ? 0.64 : -0.64;
    const cosA = Math.cos(0.64);
    const sinA = Math.sin(0.64);
    for (let r = 0; r < 4; r++) {
      const d = 0.18 + r * 0.25;
      const tx = side * d * cosA + side * sinA * 0.045;
      const ty = 2.24 - d * sinA + cosA * 0.045;
      for (let c = 0; c < 6; c++) {
        const tz = -0.64 + c * 0.255 + (r % 2) * 0.015;
        dummy.position.set(tx, ty, tz);
        dummy.rotation.set(0, 0, ang);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hwTiles.setMatrixAt(tIdx, dummy.matrix);
        hwTiles.setColorAt(tIdx, tileShades[(r + c) % tileShades.length]);
        tIdx++;
      }
    }
  }
  hwTiles.instanceMatrix.needsUpdate = true;
  if (hwTiles.instanceColor) hwTiles.instanceColor.needsUpdate = true;
  hwB.add(hwTiles);

  // Morgenrauch aus dem Schornstein (InstancedMesh)
  const smokeCount = 6;
  const smokeMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.95,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const smokeMesh = new InstancedMesh(new SphereGeometry(0.068, 8, 6), smokeMat, smokeCount);
  smokeMesh.visible = false;
  hwB.add(smokeMesh);

  const hwHalo = new Sprite(hwMats.haloMat);
  hwHalo.position.set(0, 0.75, 0.92);
  hwHalo.scale.set(1.9, 1.35, 1);
  hwB.add(hwHalo);

  registerDoorway('handwerk', hwB, new Vector3(0.41, 0.05, 1.05), new Vector3(0.41, 0.12, 0.36));
  controls.push({
    ...hwMats,
    rollDoor,
    closeStart: 0.188,
    openStart: 0.822,
  });

  // =====================================================================
  // 4. BÜRO / DIENSTLEISTUNG (Rechts-Mitte: Fensterfront, Schreibtisch, Sprechblase)
  // =====================================================================
  const bueroB = new Group();
  bueroB.name = 'BueroDienstleistung';
  bueroB.position.set(1.78, 0, -2.35);
  bueroB.rotation.y = -0.32;
  group.add(bueroB);

  const bueroMats = makeBuildingMaterials();
  addStatic(bueroB, createRoundedBox(1.66, 0.14, 1.28, 0.03, 1), plinthMat, 0, 0.07, 0);
  addStatic(bueroB, createRoundedBox(1.56, 1.18, 0.82, 0.04, 1), wallAltMat, 0, 0.72, -0.18);
  addStatic(bueroB, createRoundedBox(1.76, 0.12, 1.42, 0.03, 1), roofInkMat, 0, 1.36, 0.04);
  for (const mx of [-0.72, -0.26, 0.2]) {
    addStatic(bueroB, createRoundedBox(0.04, 0.98, 0.06, 0.008, 1), roofInkMat, mx, 0.68, 0.5);
  }
  addStatic(bueroB, createRoundedBox(0.56, 0.04, 0.24, 0.01, 1), woodMat, -0.28, 0.44, 0.36);
  addStatic(bueroB, new CylinderGeometry(0.03, 0.05, 0.08, 8), brassMat, -0.12, 0.5, 0.36);

  // Sprechblasenschild auf Dachblende
  addStatic(bueroB, createRoundedBox(0.42, 0.26, 0.06, 0.04, 1), petrolMat, 0, 1.56, 0.52);
  const dotGeo = new CylinderGeometry(0.028, 0.028, 0.075, 8);
  for (let d = -1; d <= 1; d++) {
    addStatic(bueroB, dotGeo, paperMat, d * 0.1, 1.56, 0.52, Math.PI / 2, 0, 0, d === 1);
  }

  const bueroBack = new Mesh(createRoundedBox(1.32, 0.96, 0.06, 0.01, 1), bueroMats.backMat);
  bueroBack.position.set(0, 0.66, 0.25);
  bueroB.add(bueroBack);
  const frontGlass = new Mesh(createRoundedBox(0.92, 0.92, 0.03, 0.008, 1), bueroMats.glassMat);
  frontGlass.position.set(-0.26, 0.66, 0.48);
  bueroB.add(frontGlass);

  const bueroDoorPivot = new Group();
  bueroDoorPivot.position.set(0.66, 0.14, 0.5);
  bueroB.add(bueroDoorPivot);
  const bueroDoorLeaf = new Mesh(createRoundedBox(0.42, 0.94, 0.045, 0.012, 1), petrolMat);
  bueroDoorLeaf.position.set(-0.21, 0.47, 0);
  bueroDoorPivot.add(bueroDoorLeaf);
  const bueroDoorGlass = new Mesh(createRoundedBox(0.24, 0.48, 0.055, 0.008, 1), bueroMats.glassMat);
  bueroDoorGlass.position.set(-0.21, 0.58, 0);
  bueroDoorPivot.add(bueroDoorGlass);

  const bueroHalo = new Sprite(bueroMats.haloMat);
  bueroHalo.position.set(0, 0.68, 0.72);
  bueroHalo.scale.set(1.7, 1.25, 1);
  bueroB.add(bueroHalo);

  registerDoorway('buero', bueroB, new Vector3(0.45, 0.05, 0.88), new Vector3(0.45, 0.12, 0.34));
  controls.push({
    ...bueroMats,
    doorPivot: bueroDoorPivot,
    closeStart: 0.202,
    openStart: 0.836,
  });

  // =====================================================================
  // 5. FRISEUR (Rechts außen, kleiner: Barbierstange, Markise, Scherenschild)
  // =====================================================================
  const frisB = new Group();
  frisB.name = 'Friseur';
  frisB.position.set(3.2, 0, -1.0);
  frisB.rotation.y = -0.62;
  group.add(frisB);

  const frisMats = makeBuildingMaterials();
  addStatic(frisB, createRoundedBox(1.38, 0.14, 1.12, 0.03, 1), plinthMat, 0, 0.07, 0);
  addStatic(frisB, createRoundedBox(1.28, 1.04, 0.96, 0.04, 1), wallMat, 0, 0.66, -0.04);
  addStatic(frisB, createGableRoofGeometry(1.28, 0.48, 0.98, 0.02), wallMat, 0, 1.18, -0.04);
  addStatic(frisB, createRoundedBox(0.84, 0.065, 1.12, 0.02, 1), roofInkMat, -0.37, 1.42, -0.04, 0, 0, 0.62);
  addStatic(frisB, createRoundedBox(0.84, 0.065, 1.12, 0.02, 1), roofInkMat, 0.37, 1.42, -0.04, 0, 0, -0.62);
  addStatic(frisB, createRoundedBox(0.24, 0.34, 0.03, 0.01, 1), mirrorMat, -0.26, 0.66, 0.35);
  addStatic(frisB, createRoundedBox(0.52, 0.58, 0.06, 0.012, 1), petrolMat, -0.28, 0.62, 0.44);

  // Scherenschild
  addStatic(frisB, createRoundedBox(0.036, 0.26, 0.024, 0.008, 1), brassMat, 0, 1.44, 0.52, 0, 0, -0.52);
  addStatic(frisB, createRoundedBox(0.036, 0.26, 0.024, 0.008, 1), brassMat, 0, 1.44, 0.52, 0, 0, 0.52);
  addStatic(frisB, new TorusGeometry(0.042, 0.012, 6, 12), petrolMat, -0.085, 1.33, 0.52);
  addStatic(frisB, new TorusGeometry(0.042, 0.012, 6, 12), petrolMat, 0.085, 1.33, 0.52);

  // Pflanzkübel beim Handwerk/Kosmetik (statisch zusammengeführt)
  addStatic(hwB, new CylinderGeometry(0.13, 0.095, 0.2, 12), woodDarkMat, 1.05, 0.1, 0.92);
  addStatic(hwB, new IcosahedronGeometry(0.14, 1), shrubMat, 1.05, 0.27, 0.92);

  const frisBack = new Mesh(createRoundedBox(1.04, 0.78, 0.05, 0.01, 1), frisMats.backMat);
  frisBack.position.set(0, 0.58, 0.3);
  frisB.add(frisBack);
  const frisWinPane = new Mesh(createRoundedBox(0.42, 0.48, 0.07, 0.008, 1), frisMats.glassMat);
  frisWinPane.position.set(-0.28, 0.62, 0.44);
  frisB.add(frisWinPane);

  const frisDoorPivot = new Group();
  frisDoorPivot.position.set(0.48, 0.14, 0.44);
  frisB.add(frisDoorPivot);
  const frisDoorLeaf = new Mesh(createRoundedBox(0.38, 0.82, 0.042, 0.012, 1), woodMat);
  frisDoorLeaf.position.set(-0.19, 0.41, 0);
  frisDoorPivot.add(frisDoorLeaf);
  const frisDoorGlass = new Mesh(createRoundedBox(0.22, 0.34, 0.052, 0.008, 1), frisMats.glassMat);
  frisDoorGlass.position.set(-0.19, 0.56, 0);
  frisDoorPivot.add(frisDoorGlass);

  // Kleine gestreifte Markise (als 2 zusammengeführte Meshes: Petrol & Papier)
  const frisAwning = new Group();
  frisAwning.position.set(0, 1.04, 0.46);
  frisAwning.rotation.x = 0.36;
  frisB.add(frisAwning);
  const awnGeo = createRoundedBox(0.165, 0.04, 0.38, 0.01, 1);
  const awnPetrol: GeometryPart[] = [];
  const awnPaper: GeometryPart[] = [];
  for (let i = 0; i < 7; i++) {
    const part = { geometry: awnGeo, matrix: new Matrix4().makeTranslation(-0.51 + i * 0.17, 0, 0.18) };
    if (i % 2 === 0) awnPetrol.push(part);
    else awnPaper.push(part);
  }
  frisAwning.add(new Mesh(mergeStaticGeometries(awnPetrol), petrolMat));
  frisAwning.add(new Mesh(mergeStaticGeometries(awnPaper), paperMat));
  awnGeo.dispose();

  const barberCoreMat = new MeshStandardMaterial({
    map: barberTex,
    roughness: 0.32,
    metalness: 0.06,
    emissive: COLORS.lampWarm,
    emissiveIntensity: 0.08,
  });
  const barberCore = new Mesh(new CylinderGeometry(0.036, 0.036, 0.32, 12), barberCoreMat);
  barberCore.position.set(0.58, 0.68, 0.49);
  frisB.add(barberCore);

  const frisHalo = new Sprite(frisMats.haloMat);
  frisHalo.position.set(0, 0.62, 0.65);
  frisHalo.scale.set(1.45, 1.1, 1);
  frisB.add(frisHalo);

  registerDoorway('friseur', frisB, new Vector3(0.28, 0.05, 0.84), new Vector3(0.28, 0.12, 0.3));
  controls.push({
    ...frisMats,
    doorPivot: frisDoorPivot,
    closeStart: 0.216,
    openStart: 0.85,
  });

  // Alle statischen Bauteile der 5 Betriebe je Material zusammenführen
  const nonShadowMats = new Set<MeshStandardMaterial>([
    mirrorMat,
    brassMat,
    paperMat,
    woodLightMat,
    woodDarkMat,
    shrubMat,
  ]);
  for (const [mat, parts] of staticBuckets.entries()) {
    const mergedMesh = new Mesh(mergeStaticGeometries(parts), mat);
    mergedMesh.castShadow = !nonShadowMats.has(mat);
    mergedMesh.receiveShadow = true;
    group.add(mergedMesh);
  }
  for (const g of tempGeosToDispose) g.dispose();

  // Blüten im Blumenkasten (InstancedMesh)
  const blossomGeo = new IcosahedronGeometry(0.038, 0);
  const blossomMat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 });
  const blossomMesh = new InstancedMesh(blossomGeo, blossomMat, 10);
  const flowerColors = [new Color(COLORS.sage), new Color(COLORS.paper), new Color(COLORS.lampWarm)];
  for (let i = 0; i < 10; i++) {
    dummy.position.set(-0.6 + (i / 9) * 0.56, 0.34 + (i % 2) * 0.012, 0.56);
    dummy.rotation.set(i * 0.4, i * 0.7, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    blossomMesh.setMatrixAt(i, dummy.matrix);
    blossomMesh.setColorAt(i, flowerColors[i % flowerColors.length]);
  }
  blossomMesh.instanceMatrix.needsUpdate = true;
  if (blossomMesh.instanceColor) blossomMesh.instanceColor.needsUpdate = true;
  kosmB.add(blossomMesh);

  // Gemeinsames warmes Punktlicht #3 über dem Gewerbebogen
  const businessesLight = new PointLight(COLORS.lampWarm, 0.8, 8.8, 1.45);
  businessesLight.position.set(0, 1.4, -1.3);
  group.add(businessesLight);

  return {
    group,
    doorways,
    businessesLight,
    update(p: number, nightFactor: number, timeSec: number, reducedMotion: boolean) {
      const breath = reducedMotion ? 1 : 1 + Math.sin(timeSec * 1.4) * 0.03;
      let totalLit = 0;

      for (const ctrl of controls) {
        const eveningOff = 1 - smoothstep(ctrl.closeStart, ctrl.closeStart + 0.024, p);
        const morningOn = smoothstep(ctrl.openStart, ctrl.openStart + 0.028, p);
        const lit = Math.max(eveningOff, morningOn);
        totalLit += lit;

        const dayScale = p < 0.3 ? 0.62 : 1.12;
        ctrl.backMat.emissiveIntensity = lit * 1.05 * dayScale * breath;
        ctrl.glassMat.emissiveIntensity = lit * 0.62 * dayScale * breath;
        ctrl.glassMat.opacity = lerp(0.86, 0.38, lit);
        ctrl.haloMat.opacity = lit * (p > 0.78 ? 0.28 : 0.1) * breath;

        const doorOpen = smoothstep(ctrl.openStart + 0.01, ctrl.openStart + 0.07, p);
        if (ctrl.doorPivot) {
          ctrl.doorPivot.rotation.y = doorOpen * 1.32;
        }
        if (ctrl.rollDoor) {
          ctrl.rollDoor.position.y = lerp(0.16, 0.92, doorOpen);
          ctrl.rollDoor.scale.y = lerp(1.0, 0.28, doorOpen);
        }
      }

      businessesLight.intensity = (totalLit / controls.length) * 3.1 * breath * (p < 0.3 ? 0.5 : 1.0);

      if (!reducedMotion) {
        frisAwning.rotation.x = 0.36 + Math.sin(timeSec * 1.7) * 0.018;
        const poleActive = 1 - smoothstep(0.2, 0.25, p) * (1 - smoothstep(0.82, 0.87, p));
        barberCore.rotation.y = timeSec * 1.9 * poleActive;
        barberCoreMat.emissiveIntensity = lerp(0.02, 0.14, poleActive * (0.5 + 0.5 * nightFactor));
      } else {
        frisAwning.rotation.x = 0.36;
        barberCore.rotation.y = p * Math.PI * 4;
      }

      const smokeAlpha = smoothstep(0.8, 0.86, p);
      smokeMesh.visible = smokeAlpha > 0.01;
      if (smokeMesh.visible) {
        smokeMat.opacity = smokeAlpha * 0.42;
        const driftBase = reducedMotion ? (p - 0.8) * 3.0 : timeSec * 0.45;
        for (let i = 0; i < smokeCount; i++) {
          const phase = (driftBase + i / smokeCount) % 1;
          const sx = -0.44 + Math.sin(phase * Math.PI * 2 + i) * 0.05 + phase * 0.22;
          const sy = 2.46 + phase * 0.78;
          const sz = -0.4 - phase * 0.16;
          const sc = (0.45 + phase * 0.9) * (1 - Math.pow(phase, 2.2) * 0.55);
          dummy.position.set(sx, sy, sz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(Math.max(0.01, sc));
          dummy.updateMatrix();
          smokeMesh.setMatrixAt(i, dummy.matrix);
        }
        smokeMesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
