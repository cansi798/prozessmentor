import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Path,
  PlaneGeometry,
  Shape,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { clamp, lerp, smoothstep } from './mathe';
import type { BahnMaterialien } from './materialien';
import {
  BAHN_HALBBREITE,
  ENDPUNKT_KUGEL_POS,
  KUGEL_RADIUS,
  LUECKE_ENDE,
  LUECKE_START,
  QUERSTEG_HOEHE,
  sampleBahn,
  SCHIENE_SPUR_HALB,
  SCHIENE_STAB_HOEHE,
  SCHIENE_STAB_RADIUS,
  type BahnPunkt,
} from './pfad';

/**
 * 2D-Querschnitt des tiefdunklen Petrol-Klavierlack-Tragkörpers im lokalen (W, H)-Raum.
 * Breite entlang W skaliert mit lackBreiteFaktor -> stets exakt Strichbreite 12 im Endbild.
 */
const LACK_PROFIL: readonly [number, number][] = [
  [-0.44, 0.135],
  [0.44, 0.135],
  [BAHN_HALBBREITE, 0.058],
  [BAHN_HALBBREITE, -0.095],
  [0.47, -0.210],
  [0.0, -0.245],
  [-0.47, -0.210],
  [-BAHN_HALBBREITE, -0.095],
  [-BAHN_HALBBREITE, 0.058],
];

/** Baut eine präzise gefaste Lackkörper-Geometrie entlang s in [s0, s1], optional relativ zu einem Pivot. */
export function baueLackGeometrie(
  s0: number,
  s1: number,
  segmente: number,
  pivot?: { pos: Vector3; invBasis: Matrix4 },
): BufferGeometry {
  const punkte: BahnPunkt[] = [];
  for (let i = 0; i <= segmente; i++) {
    punkte.push(sampleBahn(lerp(s0, s1, i / segmente)));
  }

  const profilAnz = LACK_PROFIL.length;
  const posArr: number[] = [];
  const normArr: number[] = [];
  const uvArr: number[] = [];
  const idxArr: number[] = [];

  const weltZuLokal = (v: Vector3): Vector3 => {
    if (!pivot) return v;
    return v.sub(pivot.pos).applyMatrix4(pivot.invBasis);
  };

  const tmpA = new Vector3();
  const tmpB = new Vector3();
  const tmpC = new Vector3();
  const tmpD = new Vector3();
  const edge1 = new Vector3();
  const edge2 = new Vector3();
  const fn = new Vector3();

  for (let f = 0; f < profilAnz; f++) {
    const [w0, h0] = LACK_PROFIL[f];
    const [w1, h1] = LACK_PROFIL[(f + 1) % profilAnz];

    for (let i = 0; i < segmente; i++) {
      const pA = punkte[i];
      const pB = punkte[i + 1];
      const wbA = pA.skala * pA.lackBreiteFaktor;
      const wbB = pB.skala * pB.lackBreiteFaktor;

      tmpA
        .copy(pA.pos)
        .addScaledVector(pA.breiteAchse, w0 * wbA)
        .addScaledVector(pA.normalAchse, h0 * pA.skala);
      tmpB
        .copy(pA.pos)
        .addScaledVector(pA.breiteAchse, w1 * wbA)
        .addScaledVector(pA.normalAchse, h1 * pA.skala);
      tmpC
        .copy(pB.pos)
        .addScaledVector(pB.breiteAchse, w1 * wbB)
        .addScaledVector(pB.normalAchse, h1 * pB.skala);
      tmpD
        .copy(pB.pos)
        .addScaledVector(pB.breiteAchse, w0 * wbB)
        .addScaledVector(pB.normalAchse, h0 * pB.skala);

      weltZuLokal(tmpA);
      weltZuLokal(tmpB);
      weltZuLokal(tmpC);
      weltZuLokal(tmpD);

      edge1.subVectors(tmpB, tmpA);
      edge2.subVectors(tmpD, tmpA);
      fn.crossVectors(edge1, edge2).normalize();

      const basis = posArr.length / 3;
      const u0 = i / segmente;
      const u1 = (i + 1) / segmente;
      const v0 = f / profilAnz;
      const v1 = (f + 1) / profilAnz;

      posArr.push(
        tmpA.x, tmpA.y, tmpA.z,
        tmpB.x, tmpB.y, tmpB.z,
        tmpC.x, tmpC.y, tmpC.z,
        tmpD.x, tmpD.y, tmpD.z,
      );
      for (let k = 0; k < 4; k++) {
        normArr.push(fn.x, fn.y, fn.z);
      }
      uvArr.push(u0, v0, u0, v1, u1, v1, u1, v0);
      idxArr.push(basis, basis + 1, basis + 2, basis, basis + 2, basis + 3);
    }
  }

  // Saubere Stirnkappen am Anfang und Ende
  const fuegeKappeHinzu = (bp: BahnPunkt, istEnde: boolean): void => {
    const wb = bp.skala * bp.lackBreiteFaktor;
    const mitte = weltZuLokal(bp.pos.clone().addScaledVector(bp.normalAchse, -0.04 * bp.skala));
    const n = bp.tangent.clone().multiplyScalar(istEnde ? 1 : -1);
    if (pivot) {
      n.transformDirection(pivot.invBasis);
    }
    const mitteIdx = posArr.length / 3;
    posArr.push(mitte.x, mitte.y, mitte.z);
    normArr.push(n.x, n.y, n.z);
    uvArr.push(0.5, 0.5);

    for (let f = 0; f < profilAnz; f++) {
      const [w, h] = LACK_PROFIL[f];
      const v = bp.pos
        .clone()
        .addScaledVector(bp.breiteAchse, w * wb)
        .addScaledVector(bp.normalAchse, h * bp.skala);
      weltZuLokal(v);
      posArr.push(v.x, v.y, v.z);
      normArr.push(n.x, n.y, n.z);
      uvArr.push(0.5 + w, 0.5 + h);
    }

    for (let f = 0; f < profilAnz; f++) {
      const a = mitteIdx + 1 + f;
      const b = mitteIdx + 1 + ((f + 1) % profilAnz);
      if (istEnde) {
        idxArr.push(mitteIdx, a, b);
      } else {
        idxArr.push(mitteIdx, b, a);
      }
    }
  };

  fuegeKappeHinzu(punkte[0], false);
  fuegeKappeHinzu(punkte[punkte.length - 1], true);

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idxArr);
  return geo;
}

/** Baut beide parallelen gebürsteten Messing-Rundstäbe entlang [s0, s1] in einer BufferGeometry. */
export function baueRundstaebeGeometrie(
  s0: number,
  s1: number,
  segmente: number,
  radialSegmente = 16,
  ueberhangStart = 0,
  ueberhangEnde = 0,
  pivot?: { pos: Vector3; invBasis: Matrix4 },
): BufferGeometry {
  const punkte: BahnPunkt[] = [];
  for (let i = 0; i <= segmente; i++) {
    punkte.push(sampleBahn(lerp(s0, s1, i / segmente)));
  }

  const posArr: number[] = [];
  const normArr: number[] = [];
  const uvArr: number[] = [];
  const idxArr: number[] = [];

  const weltZuLokal = (v: Vector3): Vector3 => {
    if (!pivot) return v;
    return v.sub(pivot.pos).applyMatrix4(pivot.invBasis);
  };

  const dirZuLokal = (d: Vector3): Vector3 => {
    if (!pivot) return d;
    return d.transformDirection(pivot.invBasis);
  };

  for (const seite of [-1, 1] as const) {
    const startVert = posArr.length / 3;
    const ringStride = radialSegmente + 1;

    for (let i = 0; i <= segmente; i++) {
      const bp = punkte[i];
      const u = i / segmente;
      const r = SCHIENE_STAB_RADIUS * bp.skala;
      const mittelpunkt = bp.pos
        .clone()
        .addScaledVector(bp.breiteAchse, seite * SCHIENE_SPUR_HALB * bp.skala)
        .addScaledVector(bp.normalAchse, SCHIENE_STAB_HOEHE * bp.skala);

      if (i === 0 && ueberhangStart !== 0) {
        mittelpunkt.addScaledVector(bp.tangent, -ueberhangStart);
      } else if (i === segmente && ueberhangEnde !== 0) {
        mittelpunkt.addScaledVector(bp.tangent, ueberhangEnde);
      }

      for (let j = 0; j <= radialSegmente; j++) {
        const phi = (j / radialSegmente) * Math.PI * 2;
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        const normal = bp.breiteAchse
          .clone()
          .multiplyScalar(c)
          .addScaledVector(bp.normalAchse, s)
          .normalize();
        const vert = mittelpunkt.clone().addScaledVector(normal, r);

        weltZuLokal(vert);
        dirZuLokal(normal);

        posArr.push(vert.x, vert.y, vert.z);
        normArr.push(normal.x, normal.y, normal.z);
        uvArr.push(u * 8, j / radialSegmente);
      }
    }

    for (let i = 0; i < segmente; i++) {
      for (let j = 0; j < radialSegmente; j++) {
        const a = startVert + i * ringStride + j;
        const b = startVert + (i + 1) * ringStride + j;
        const c = startVert + (i + 1) * ringStride + (j + 1);
        const d = startVert + i * ringStride + (j + 1);
        idxArr.push(a, b, d, b, c, d);
      }
    }

    const kappe = (bp: BahnPunkt, istEnde: boolean, ueberhang: number): void => {
      const r = SCHIENE_STAB_RADIUS * bp.skala;
      const mittelpunkt = bp.pos
        .clone()
        .addScaledVector(bp.breiteAchse, seite * SCHIENE_SPUR_HALB * bp.skala)
        .addScaledVector(bp.normalAchse, SCHIENE_STAB_HOEHE * bp.skala)
        .addScaledVector(bp.tangent, istEnde ? ueberhang : -ueberhang);
      const n = bp.tangent.clone().multiplyScalar(istEnde ? 1 : -1);
      weltZuLokal(mittelpunkt);
      dirZuLokal(n);

      const mIdx = posArr.length / 3;
      posArr.push(mittelpunkt.x, mittelpunkt.y, mittelpunkt.z);
      normArr.push(n.x, n.y, n.z);
      uvArr.push(0.5, 0.5);

      for (let j = 0; j < radialSegmente; j++) {
        const phi = (j / radialSegmente) * Math.PI * 2;
        const radial = bp.breiteAchse
          .clone()
          .multiplyScalar(Math.cos(phi))
          .addScaledVector(bp.normalAchse, Math.sin(phi))
          .normalize();
        dirZuLokal(radial);
        const v = mittelpunkt.clone().addScaledVector(radial, r);
        posArr.push(v.x, v.y, v.z);
        normArr.push(n.x, n.y, n.z);
        uvArr.push(0.5 + 0.5 * Math.cos(phi), 0.5 + 0.5 * Math.sin(phi));
      }

      for (let j = 0; j < radialSegmente; j++) {
        const a = mIdx + 1 + j;
        const b = mIdx + 1 + ((j + 1) % radialSegmente);
        if (istEnde) {
          idxArr.push(mIdx, b, a);
        } else {
          idxArr.push(mIdx, a, b);
        }
      }
    };

    kappe(punkte[0], false, ueberhangStart);
    kappe(punkte[punkte.length - 1], true, ueberhangEnde);
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idxArr);
  return geo;
}

/** Erstellt die feine Quersteg-Geometrie zwischen den zwei Messing-Rundstäben. */
export function baueQuerstegGeometrie(): BufferGeometry {
  return new BoxGeometry(SCHIENE_SPUR_HALB * 2.26, 0.036, 0.048);
}

const _negW = new Vector3();

/** Rechtshändige Orientierungsmatrix (det = +1) eines Bahn-Punkts: X=-W, Y=+H, Z=+T. */
export function bahnRahmenMatrix(bp: BahnPunkt, ziel = new Matrix4()): Matrix4 {
  _negW.copy(bp.breiteAchse).negate();
  return ziel.makeBasis(_negW, bp.normalAchse, bp.tangent);
}

/**
 * Sauber abgerissene Bruchkante:
 * - Innere Schnittfläche bleibt TIEF DUNKEL (nie flache orange Pappe!)
 * - Nur der schmale Randkontur-Rahmen und die Stab-Schnittkanten glühen bernsteinfarben in Szene 3!
 */
function baueBruchkante(
  s: number,
  richtung: 1 | -1,
  mat: BahnMaterialien,
  entsorgen: Array<{ dispose: () => void }>,
): { gruppe: Group; glowSprite: Sprite; glowMat: SpriteMaterial } {
  const bp = sampleBahn(s);
  const gruppe = new Group();
  gruppe.position.copy(bp.pos).addScaledVector(bp.tangent, richtung * 0.005);
  const basis = bahnRahmenMatrix(bp);
  gruppe.quaternion.setFromRotationMatrix(basis);

  const wb = bp.skala * bp.lackBreiteFaktor;

  // 1. Dunkle innere Schnittfläche (tiefdunkel, kein orangefarbenes Brett)
  const innenForm = new Shape();
  for (let i = 0; i < LACK_PROFIL.length; i++) {
    const [w, h] = LACK_PROFIL[i];
    const px = -w * 0.87 * wb;
    const py = h * 0.85 * bp.skala;
    if (i === 0) innenForm.moveTo(px, py);
    else innenForm.lineTo(px, py);
  }
  innenForm.closePath();
  const innenGeo = new ExtrudeGeometry(innenForm, { depth: 0.014, bevelEnabled: false });
  innenGeo.translate(0, 0, -0.007);
  entsorgen.push(innenGeo);
  gruppe.add(new Mesh(innenGeo, mat.bruchInnen));

  // 2. Schmaler glühender Bernsteinkanten-Rahmen (hohl -> NUR die Kanten glühen!)
  const rahmenForm = new Shape();
  for (let i = 0; i < LACK_PROFIL.length; i++) {
    const [w, h] = LACK_PROFIL[i];
    const px = -w * 0.99 * wb;
    const py = h * 0.99 * bp.skala;
    if (i === 0) rahmenForm.moveTo(px, py);
    else rahmenForm.lineTo(px, py);
  }
  rahmenForm.closePath();

  const lochPfad = new Path();
  for (let i = LACK_PROFIL.length - 1; i >= 0; i--) {
    const [w, h] = LACK_PROFIL[i];
    const px = -w * 0.86 * wb;
    const py = h * 0.84 * bp.skala;
    if (i === LACK_PROFIL.length - 1) lochPfad.moveTo(px, py);
    else lochPfad.lineTo(px, py);
  }
  lochPfad.closePath();
  rahmenForm.holes.push(lochPfad);

  const kanteGeo = new ExtrudeGeometry(rahmenForm, { depth: 0.022, bevelEnabled: false });
  kanteGeo.translate(0, 0, -0.011);
  entsorgen.push(kanteGeo);
  gruppe.add(new Mesh(kanteGeo, mat.bruchGlut));

  // 3. Feine glühende Ringe an den abgerissenen Spitzen der zwei Messing-Rundstäbe
  const ringGeo = new TorusGeometry(SCHIENE_STAB_RADIUS * 1.02 * bp.skala, 0.014 * bp.skala, 10, 20);
  entsorgen.push(ringGeo);
  for (const seite of [-1, 1] as const) {
    const rMesh = new Mesh(ringGeo, mat.bruchGlut);
    rMesh.position.set(
      seite * SCHIENE_SPUR_HALB * bp.skala,
      SCHIENE_STAB_HOEHE * bp.skala,
      richtung * 0.068,
    );
    gruppe.add(rMesh);
  }

  // Dezenter weicher Bernstein-Lichtschein rund um die glühenden Kanten
  const glowMat = new SpriteMaterial({
    map: mat.glowTextur,
    color: '#ff9624',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  entsorgen.push(glowMat);
  const glowSprite = new Sprite(glowMat);
  glowSprite.position.set(0, 0.14 * bp.skala, richtung * 0.06);
  glowSprite.scale.set(1.15, 1.15, 1);
  gruppe.add(glowSprite);

  return { gruppe, glowSprite, glowMat };
}

export interface SkulpturRig {
  gruppe: Group;
  aktualisiere: (p: number, zeit: number, mobil: boolean) => void;
  dispose: () => void;
}

export function erstelleSkulptur(mat: BahnMaterialien): SkulpturRig {
  const gruppe = new Group();
  const entsorgen: Array<{ dispose: () => void }> = [];

  // 1. Dauerhafter Schienenteil 1 (Stamm + linker oberer Bogen bis linke Bruchkante LUECKE_START)
  // Messingstäbe stehen an der Bruchkante 0.07 sauber über -> sofort als abgerissene Schienen lesbar!
  const lack1Geo = baueLackGeometrie(0.0, LUECKE_START, 128);
  const staebe1Geo = baueRundstaebeGeometrie(0.0, LUECKE_START, 128, 16, 0, 0.068);
  entsorgen.push(lack1Geo, staebe1Geo);

  const lack1 = new Mesh(lack1Geo, mat.lack);
  lack1.castShadow = true;
  lack1.receiveShadow = true;
  const staebe1 = new Mesh(staebe1Geo, mat.messing);
  staebe1.castShadow = true;
  staebe1.receiveShadow = true;
  gruppe.add(lack1, staebe1);

  // 2. Dauerhafter Schienenteil 2 (rechte Bruchkante LUECKE_ENDE -> rechte Flanke -> Bahnende)
  const lack2Geo = baueLackGeometrie(LUECKE_ENDE, 1.0, 96);
  const staebe2Geo = baueRundstaebeGeometrie(LUECKE_ENDE, 1.0, 96, 16, 0.068, 0);
  entsorgen.push(lack2Geo, staebe2Geo);

  const lack2 = new Mesh(lack2Geo, mat.lack);
  lack2.castShadow = true;
  lack2.receiveShadow = true;
  const staebe2 = new Mesh(staebe2Geo, mat.messing);
  staebe2.castShadow = true;
  staebe2.receiveShadow = true;
  gruppe.add(lack2, staebe2);

  // 3. Querstege der dauerhaften Bahn als zusammengeführtes Mesh (1 Draw Call, kein eigener Instancing-Shader)
  const stegParameter: number[] = [];
  for (let s = 0.018; s <= LUECKE_START - 0.012; s += 0.0165) {
    stegParameter.push(s);
  }
  for (let s = LUECKE_ENDE + 0.012; s <= 0.985; s += 0.0165) {
    stegParameter.push(s);
  }

  const vorlageSteg = baueQuerstegGeometrie();
  const srcPos = vorlageSteg.getAttribute('position');
  const srcNorm = vorlageSteg.getAttribute('normal');
  const srcUv = vorlageSteg.getAttribute('uv');
  const srcIdx = vorlageSteg.getIndex()!;
  const vAnz = srcPos.count;
  const iAnz = srcIdx.count;
  const gesPos = new Float32Array(stegParameter.length * vAnz * 3);
  const gesNorm = new Float32Array(stegParameter.length * vAnz * 3);
  const gesUv = new Float32Array(stegParameter.length * vAnz * 2);
  const gesIdx = new Uint32Array(stegParameter.length * iAnz);

  const dummy = new Object3D();
  const basisMat = new Matrix4();
  const normMat = new Matrix3();
  const tmpV = new Vector3();
  for (let i = 0; i < stegParameter.length; i++) {
    const bp = sampleBahn(stegParameter[i]);
    dummy.position.copy(bp.pos).addScaledVector(bp.normalAchse, QUERSTEG_HOEHE * bp.skala);
    bahnRahmenMatrix(bp, basisMat);
    dummy.quaternion.setFromRotationMatrix(basisMat);
    dummy.scale.setScalar(bp.skala);
    dummy.updateMatrix();
    normMat.getNormalMatrix(dummy.matrix);

    const vOff = i * vAnz;
    for (let v = 0; v < vAnz; v++) {
      tmpV.fromBufferAttribute(srcPos, v).applyMatrix4(dummy.matrix);
      gesPos[(vOff + v) * 3 + 0] = tmpV.x;
      gesPos[(vOff + v) * 3 + 1] = tmpV.y;
      gesPos[(vOff + v) * 3 + 2] = tmpV.z;
      tmpV.fromBufferAttribute(srcNorm, v).applyMatrix3(normMat).normalize();
      gesNorm[(vOff + v) * 3 + 0] = tmpV.x;
      gesNorm[(vOff + v) * 3 + 1] = tmpV.y;
      gesNorm[(vOff + v) * 3 + 2] = tmpV.z;
      gesUv[(vOff + v) * 2 + 0] = srcUv.getX(v);
      gesUv[(vOff + v) * 2 + 1] = srcUv.getY(v);
    }
    const iOff = i * iAnz;
    for (let k = 0; k < iAnz; k++) {
      gesIdx[iOff + k] = srcIdx.getX(k) + vOff;
    }
  }
  vorlageSteg.dispose();

  const stegGeo = new BufferGeometry();
  stegGeo.setAttribute('position', new Float32BufferAttribute(gesPos, 3));
  stegGeo.setAttribute('normal', new Float32BufferAttribute(gesNorm, 3));
  stegGeo.setAttribute('uv', new Float32BufferAttribute(gesUv, 2));
  stegGeo.setIndex(Array.from(gesIdx));
  entsorgen.push(stegGeo);
  const querstege = new Mesh(stegGeo, mat.messingDunkel);
  querstege.castShadow = true;
  querstege.receiveShadow = true;
  gruppe.add(querstege);

  // 4. Dunkle Bruchkanten mit glühender Bernsteinkontur bei LUECKE_START & LUECKE_ENDE
  const bruchA = baueBruchkante(LUECKE_START, 1, mat, entsorgen);
  const bruchB = baueBruchkante(LUECKE_ENDE, -1, mat, entsorgen);
  gruppe.add(bruchA.gruppe, bruchB.gruppe);

  // 5. Runder Museumssockel aus fast schwarzem Petrol-Lack, Messing-Kragen & Elfenbeinstein
  const sockelGruppe = new Group();
  sockelGruppe.position.set(0, 0, 0.15);

  const basisProfil = [
    new Vector2(0.0, 0.0),
    new Vector2(3.12, 0.0),
    new Vector2(3.06, 0.14),
    new Vector2(2.88, 0.19),
    new Vector2(0.0, 0.19),
  ];
  const basisGeo = new LatheGeometry(basisProfil, 64);
  entsorgen.push(basisGeo);
  const sockelBasis = new Mesh(basisGeo, mat.sockelLack);
  sockelBasis.receiveShadow = true;
  sockelBasis.castShadow = true;
  sockelGruppe.add(sockelBasis);

  const ringGeo = new CylinderGeometry(2.68, 2.74, 0.046, 64);
  entsorgen.push(ringGeo);
  const sockelRing = new Mesh(ringGeo, mat.messingDunkel);
  sockelRing.position.y = 0.212;
  sockelRing.receiveShadow = true;
  sockelGruppe.add(sockelRing);

  const steinProfil = [
    new Vector2(0.0, 0.232),
    new Vector2(2.58, 0.232),
    new Vector2(2.58, 0.41),
    new Vector2(2.50, 0.45),
    new Vector2(0.0, 0.45),
  ];
  const steinGeo = new LatheGeometry(steinProfil, 64);
  entsorgen.push(steinGeo);
  const sockelStein = new Mesh(steinGeo, mat.elfenbein);
  sockelStein.receiveShadow = true;
  sockelStein.castShadow = true;
  sockelGruppe.add(sockelStein);

  const einlageGeo = new CylinderGeometry(1.60, 1.64, 0.012, 48);
  entsorgen.push(einlageGeo);
  const einlage = new Mesh(einlageGeo, mat.sockelLack);
  einlage.position.y = 0.454;
  einlage.receiveShadow = true;
  sockelGruppe.add(einlage);

  gruppe.add(sockelGruppe);

  // 6. Feine Museumstützen (nur an dauerhaften Bahnteilen -> unter der oberen Lücke bleibt alles völlig frei!)
  const stuetzenStellen: readonly number[] = [0.025, 0.22, 0.37, 0.78, 0.92];
  const stuetzStabGeo = new CylinderGeometry(0.028, 0.034, 1, 10);
  const kragenGeo = new CylinderGeometry(0.072, 0.082, 0.056, 14);
  entsorgen.push(stuetzStabGeo, kragenGeo);

  const sockelOberkanteY = 0.45;
  for (const s of stuetzenStellen) {
    const bp = sampleBahn(s);
    const zielPunkt = bp.pos.clone().addScaledVector(bp.normalAchse, -0.21 * bp.skala);
    // Erste Stammstütze exakt senkrecht für ruhige architektonische Linienführung im Endbild
    const fussX = s < 0.05 ? zielPunkt.x : clamp(zielPunkt.x * 0.92, -2.15, 2.15);
    const fuss = new Vector3(
      fussX,
      sockelOberkanteY,
      clamp(zielPunkt.z * 0.88 + 0.10, -2.05, 2.20),
    );
    const delta = new Vector3().subVectors(zielPunkt, fuss);
    const laenge = delta.length();
    if (laenge < 0.15) continue;

    const stab = new Mesh(stuetzStabGeo, mat.stuetze);
    stab.position.copy(fuss).addScaledVector(delta, 0.5);
    stab.scale.set(1, laenge, 1);
    stab.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.clone().normalize());
    stab.castShadow = true;
    gruppe.add(stab);

    const fussKragen = new Mesh(kragenGeo, mat.messingDunkel);
    fussKragen.position.copy(fuss);
    gruppe.add(fussKragen);

    const kopfKragen = new Mesh(kragenGeo, mat.messingDunkel);
    kopfKragen.position.copy(zielPunkt);
    kopfKragen.scale.setScalar(0.78);
    gruppe.add(kopfKragen);
  }

  // Feiner Messing-Aufnahmering + schlanker Stift unter dem Ruheplatz der goldenen Kugel (30, 43.4)
  const wiegeY = ENDPUNKT_KUGEL_POS.y - KUGEL_RADIUS - 0.012;
  const wiegeStiftHoehe = Math.max(0.2, wiegeY - sockelOberkanteY);
  const wiegeStift = new Mesh(stuetzStabGeo, mat.stuetze);
  wiegeStift.position.set(ENDPUNKT_KUGEL_POS.x, sockelOberkanteY + wiegeStiftHoehe * 0.5, ENDPUNKT_KUGEL_POS.z);
  wiegeStift.scale.set(0.74, wiegeStiftHoehe, 0.74);
  gruppe.add(wiegeStift);

  const wiegeRingGeo = new TorusGeometry(0.22, 0.022, 10, 28);
  wiegeRingGeo.rotateX(Math.PI / 2);
  entsorgen.push(wiegeRingGeo);
  const wiegeRing = new Mesh(wiegeRingGeo, mat.messingDunkel);
  wiegeRing.position.set(ENDPUNKT_KUGEL_POS.x, wiegeY + 0.032, ENDPUNKT_KUGEL_POS.z);
  gruppe.add(wiegeRing);

  const wiegeFuss = new Mesh(kragenGeo, mat.messingDunkel);
  wiegeFuss.position.set(ENDPUNKT_KUGEL_POS.x, sockelOberkanteY, ENDPUNKT_KUGEL_POS.z);
  wiegeFuss.scale.setScalar(0.72);
  gruppe.add(wiegeFuss);

  // 7. Spiegelnder dunkler Studioboden (weich in exakt #0c2625 auslaufend)
  const bodenGeo = new PlaneGeometry(12.2, 12.2);
  bodenGeo.rotateX(-Math.PI / 2);
  entsorgen.push(bodenGeo);
  const bodenMesh = new Mesh(bodenGeo, mat.boden);
  bodenMesh.position.set(0, 0, 0.15);
  bodenMesh.receiveShadow = true;
  gruppe.add(bodenMesh);

  const reflexGeo = new PlaneGeometry(4.4, 4.4);
  reflexGeo.rotateX(-Math.PI / 2);
  const reflexMat = new MeshBasicMaterial({
    map: mat.glowTextur,
    color: '#c97e20',
    transparent: true,
    opacity: 0.04,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  entsorgen.push(reflexGeo, reflexMat);
  const bodenReflex = new Mesh(reflexGeo, reflexMat);
  bodenReflex.position.set(0, 0.005, 0.15);
  gruppe.add(bodenReflex);

  const lackTief = new Color('#02312e');
  const lackEndbild = new Color('#024f49');

  const aktualisiere = (p: number, zeit: number, mobil: boolean): void => {
    // Lack bleibt fast schwarzes Petrol in Szenen 1–4 und wird im Endbild edles tiefes Logo-Petrol
    const endbildPetrol = smoothstep(0.84, 0.98, p);
    mat.lack.color.lerpColors(lackTief, lackEndbild, endbildPetrol);

    // Nur die Bruchkanten glühen ab Szene 3 bernsteinfarben auf; erlöschen beim Einrasten
    const einblenden = smoothstep(0.45, 0.56, p);
    const abklingenA = 1 - smoothstep(0.652, 0.672, p);
    const abklingenB = 1 - smoothstep(0.772, 0.792, p);
    const puls = 0.92 + 0.08 * Math.sin(zeit * 3.6);

    const glutA = einblenden * abklingenA * puls;
    const glutB = einblenden * abklingenB * puls;
    const glutMax = Math.max(glutA, glutB);

    mat.bruchGlut.emissiveIntensity = glutMax * (mobil ? 2.4 : 3.2);

    const spriteFaktor = mobil ? 0.42 : 0.28;
    bruchA.glowMat.opacity = glutA * spriteFaktor;
    bruchB.glowMat.opacity = glutB * spriteFaktor;
    bruchA.gruppe.visible = p < 0.675;
    bruchB.gruppe.visible = p < 0.795;

    const kaelte = smoothstep(0.21, 0.30, p) * (1 - smoothstep(0.43, 0.54, p));
    const erfolg = smoothstep(0.80, 0.96, p);
    reflexMat.opacity = lerp(0.038, 0.008, kaelte) + erfolg * 0.048;
  };

  return {
    gruppe,
    aktualisiere,
    dispose: () => {
      for (const item of entsorgen) item.dispose();
    },
  };
}
