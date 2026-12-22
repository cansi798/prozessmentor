import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
} from 'three';

export interface GeometryPart {
  geometry: BufferGeometry;
  matrix?: Matrix4;
}

/** Fügt mehrere statische Geometrien zu einem einzigen Draw-Call-Mesh zusammen */
export function mergeStaticGeometries(parts: GeometryPart[]): BufferGeometry {
  if (parts.length === 0) return new BufferGeometry();

  const nonIndexed: BufferGeometry[] = [];
  let totalVerts = 0;

  for (const part of parts) {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    if (part.matrix) {
      g.applyMatrix4(part.matrix);
    }
    const pos = g.getAttribute('position');
    if (pos) {
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      totalVerts += pos.count;
      nonIndexed.push(g);
    }
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of nonIndexed) {
    const pos = g.getAttribute('position') as BufferAttribute;
    const norm = g.getAttribute('normal') as BufferAttribute;
    const uv = g.getAttribute('uv') as BufferAttribute | undefined;

    positions.set(pos.array as Float32Array, offset * 3);
    normals.set(norm.array as Float32Array, offset * 3);
    if (uv) {
      uvs.set(uv.array as Float32Array, offset * 2);
    }
    offset += pos.count;
    g.dispose();
  }

  const merged = new BufferGeometry();
  merged.setAttribute('position', new BufferAttribute(positions, 3));
  merged.setAttribute('normal', new BufferAttribute(normals, 3));
  merged.setAttribute('uv', new BufferAttribute(uvs, 2));
  return merged;
}

/** Erzeugt eine 2D-Form mit abgerundeten Ecken für saubere Modellbaukanten */
export function createRoundedRectShape(width: number, height: number, radius: number): Shape {
  const r = Math.min(radius, width * 0.45, height * 0.45);
  const hw = width / 2;
  const hh = height / 2;
  const shape = new Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/** Erzeugt eine abgerundete Box zentriert um (0, 0, 0) */
export function createRoundedBox(
  width: number,
  height: number,
  depth: number,
  radius = 0.04,
  bevelSegments = 1,
): BufferGeometry {
  const bevel = Math.min(radius, width * 0.25, height * 0.25, depth * 0.25);
  const shape = createRoundedRectShape(
    Math.max(0.01, width - bevel * 2),
    Math.max(0.01, depth - bevel * 2),
    bevel * 0.8,
  );
  const geo = new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments,
    curveSegments: 4,
  });
  // ExtrudeGeometry extrudiert entlang +Z; auf Y-Höhe drehen und zentrieren
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Erzeugt ein Satteldach-Prisma mit sanfter Fase */
export function createGableRoofGeometry(
  width: number,
  height: number,
  depth: number,
  bevel = 0.03,
): BufferGeometry {
  const hw = width / 2;
  const shape = new Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -(depth - bevel * 2) / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface CalendarEmblemRig {
  group: Group;
  pagePivot: Group;
  highlightMat: MeshStandardMaterial;
}

/** Erzeugt ein kleines plastisches Kalendersymbol mit Umblätter-Seite und leuchtendem Terminfeld */
export function createCalendarEmblem(
  frameMat: MeshStandardMaterial,
  paperMat: MeshStandardMaterial,
  accentMat: MeshStandardMaterial,
  ringMat: MeshStandardMaterial,
): CalendarEmblemRig {
  const group = new Group();
  group.name = 'KalenderSymbol';

  // Grundkörper des Kalenders
  const baseGeo = createRoundedBox(0.36, 0.045, 0.32, 0.015, 2);
  const base = new Mesh(baseGeo, paperMat);
  base.receiveShadow = true;
  group.add(base);

  // Obere Kopfleiste in Petrol
  const headerGeo = createRoundedBox(0.36, 0.055, 0.09, 0.012, 2);
  const header = new Mesh(headerGeo, frameMat);
  header.position.set(0, 0.006, -0.115);
  group.add(header);

  // Zwei kleine Bindungsringe oben
  const ringGeo = new CylinderGeometry(0.016, 0.016, 0.045, 10);
  ringGeo.rotateX(Math.PI / 2);
  for (const rx of [-0.09, 0.09]) {
    const ring = new Mesh(ringGeo, ringMat);
    ring.position.set(rx, 0.028, -0.155);
    group.add(ring);
  }

  // Kleines 3x2-Tagesraster als erhabene Plättchen (ein Termin leuchtet auf)
  const cellGeo = createRoundedBox(0.068, 0.02, 0.062, 0.006, 1);
  const cols = [-0.1, 0, 0.1];
  const rows = [0.0, 0.085];
  rows.forEach((rz, ri) => {
    cols.forEach((cx, ci) => {
      const isHighlight = ri === 0 && ci === 1;
      const cell = new Mesh(cellGeo, isHighlight ? accentMat : frameMat);
      cell.position.set(cx, isHighlight ? 0.028 : 0.022, rz);
      cell.scale.setScalar(isHighlight ? 1.12 : 0.92);
      group.add(cell);
    });
  });

  // Umblätternde Kalenderseite (dreht über die oberen Bindungsringe nach vorn/oben)
  const pagePivot = new Group();
  pagePivot.position.set(0, 0.036, -0.14);
  group.add(pagePivot);

  const flipSheet = new Mesh(createRoundedBox(0.32, 0.012, 0.24, 0.008, 1), paperMat);
  flipSheet.position.set(0, 0.006, 0.125);
  pagePivot.add(flipSheet);

  return { group, pagePivot, highlightMat: accentMat };
}

/** Erzeugt eine plastische 3D-Sprechblase als allgemeines Symbol (Antwort) */
export function createSpeechBubbleEmblem(
  frameMat: MeshStandardMaterial,
  paperMat: MeshStandardMaterial,
  accentMat: MeshStandardMaterial,
): Group {
  const group = new Group();
  group.name = 'SprechblaseSymbol';

  // Blasen-Körper
  const body = new Mesh(createRoundedBox(0.38, 0.055, 0.27, 0.04, 2), frameMat);
  body.receiveShadow = true;
  group.add(body);

  // Kleines Spitzendreieck unten links als Sprechblasen-Ausläufer
  const tailShape = new Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.11, 0);
  tailShape.lineTo(0.02, 0.11);
  tailShape.closePath();
  const tailGeo = new ExtrudeGeometry(tailShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  tailGeo.rotateX(Math.PI / 2);
  const tail = new Mesh(tailGeo, frameMat);
  tail.position.set(-0.13, 0.02, 0.10);
  group.add(tail);

  // Drei helle Antwort-Punkte auf der Blase
  const dotGeo = new CylinderGeometry(0.028, 0.028, 0.022, 12);
  for (let i = -1; i <= 1; i++) {
    const dot = new Mesh(dotGeo, i === 1 ? accentMat : paperMat);
    dot.position.set(i * 0.088, 0.032, 0);
    group.add(dot);
  }

  return group;
}

/** Erzeugt ein plastisches 3D-Häkchen-Medaillon als allgemeines Symbol (Erledigt) */
export function createCheckmarkEmblem(
  frameMat: MeshStandardMaterial,
  paperMat: MeshStandardMaterial,
  accentMat: MeshStandardMaterial,
): Group {
  const group = new Group();
  group.name = 'HakenSymbol';

  const disc = new Mesh(new CylinderGeometry(0.185, 0.195, 0.048, 24), frameMat);
  disc.receiveShadow = true;
  group.add(disc);

  const innerRing = new Mesh(new CylinderGeometry(0.145, 0.145, 0.054, 24), paperMat);
  group.add(innerRing);

  // Zwei abgerundete Schenkel für das Häkchen
  const shortArm = new Mesh(createRoundedBox(0.046, 0.028, 0.11, 0.01, 2), accentMat);
  shortArm.position.set(-0.042, 0.032, 0.028);
  shortArm.rotation.y = -0.68;
  group.add(shortArm);

  const longArm = new Mesh(createRoundedBox(0.046, 0.028, 0.185, 0.01, 2), accentMat);
  longArm.position.set(0.032, 0.032, -0.012);
  longArm.rotation.y = 0.72;
  group.add(longArm);

  return group;
}
