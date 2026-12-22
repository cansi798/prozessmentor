import {
  BufferGeometry,
  ExtrudeGeometry,
  Shape,
  Group,
  Mesh,
  MeshStandardMaterial,
  CylinderGeometry,
} from 'three';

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
  bevelSegments = 3,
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
    curveSegments: 8,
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

/** Erzeugt ein kleines plastisches Kalendersymbol als 3D-Geometrie für die mittlere Wegplatte */
export function createCalendarEmblem(
  frameMat: MeshStandardMaterial,
  paperMat: MeshStandardMaterial,
  accentMat: MeshStandardMaterial,
  ringMat: MeshStandardMaterial,
): Group {
  const group = new Group();
  group.name = 'KalenderSymbol';

  // Grundkörper des Kalenders
  const baseGeo = createRoundedBox(0.36, 0.045, 0.32, 0.015, 2);
  const base = new Mesh(baseGeo, paperMat);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Obere Kopfleiste in Petrol
  const headerGeo = createRoundedBox(0.36, 0.055, 0.09, 0.012, 2);
  const header = new Mesh(headerGeo, frameMat);
  header.position.set(0, 0.006, -0.115);
  header.castShadow = true;
  group.add(header);

  // Zwei kleine Bindungsringe oben
  const ringGeo = new CylinderGeometry(0.016, 0.016, 0.045, 10);
  ringGeo.rotateX(Math.PI / 2);
  for (const rx of [-0.09, 0.09]) {
    const ring = new Mesh(ringGeo, ringMat);
    ring.position.set(rx, 0.026, -0.155);
    group.add(ring);
  }

  // Kleines 3x2-Tagesraster als erhabene Plättchen (ein Termin hervorgehoben)
  const cellGeo = createRoundedBox(0.068, 0.02, 0.062, 0.006, 1);
  const cols = [-0.1, 0, 0.1];
  const rows = [0.0, 0.085];
  rows.forEach((rz, ri) => {
    cols.forEach((cx, ci) => {
      const isHighlight = ri === 0 && ci === 1;
      const cell = new Mesh(cellGeo, isHighlight ? accentMat : frameMat);
      cell.position.set(cx, isHighlight ? 0.028 : 0.022, rz);
      cell.scale.setScalar(isHighlight ? 1.08 : 0.92);
      group.add(cell);
    });
  });

  return group;
}
