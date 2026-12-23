import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import {
  clamp,
  easeOutBack,
  easeOutCubic,
  erstelleZufall,
  inverseLerp,
  lerp,
  smoothstep,
} from './mathe';
import type { BahnMaterialien } from './materialien';
import {
  QUERSTEG_HOEHE,
  sampleBahn,
  STUECK_GRENZEN,
} from './pfad';
import {
  bahnRahmenMatrix,
  baueLackGeometrie,
  baueQuerstegGeometrie,
  baueRundstaebeGeometrie,
} from './skulptur';

type SymbolArt = 'sprechblase' | 'kalender' | 'haken';

function abgerundetesRechteck(w: number, h: number, r: number, cx = 0, cy = 0): Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rr = Math.min(r, hw, hh);
  const s = new Shape();
  s.moveTo(cx - hw + rr, cy - hh);
  s.lineTo(cx + hw - rr, cy - hh);
  s.quadraticCurveTo(cx + hw, cy - hh, cx + hw, cy - hh + rr);
  s.lineTo(cx + hw, cy + hh - rr);
  s.quadraticCurveTo(cx + hw, cy + hh, cx + hw - rr, cy + hh);
  s.lineTo(cx - hw + rr, cy + hh);
  s.quadraticCurveTo(cx - hw, cy + hh, cx - hw, cy + hh - rr);
  s.lineTo(cx - hw, cy - hh + rr);
  s.quadraticCurveTo(cx - hw, cy - hh, cx - hw + rr, cy - hh);
  return s;
}

/**
 * Erstellt die drei gut lesbaren, flachen 3D-Relief-Symbole (passgenau zwischen den Messingstäben):
 * 1. Sprechblase, 2. Kalenderblatt, 3. Haken.
 * Höhe bleibt sicher unter dem tiefsten Punkt der Kugel (H_relief <= 0.172 < H_kugel = 0.193).
 */
function baueReliefSymbol(
  art: SymbolArt,
  mat: BahnMaterialien,
  entsorgen: Array<{ dispose: () => void }>,
): { gruppe: Group; iconGruppe: Group } {
  const g = new Group();

  // Kompakte eingefasste Basisplatte exakt zwischen den Messing-Rundstäben (Spurweite innen 0.454)
  const platteGeo = new BoxGeometry(0.43, 0.016, 0.50);
  entsorgen.push(platteGeo);
  const platte = new Mesh(platteGeo, mat.reliefPlatte);
  platte.position.y = 0.007;
  g.add(platte);

  const rahmenW = 0.442;
  const rahmenL = 0.512;
  const rahmenD = 0.018;
  const balkenKurz = new BoxGeometry(rahmenW, 0.020, rahmenD);
  const balkenLang = new BoxGeometry(rahmenD, 0.020, rahmenL);
  entsorgen.push(balkenKurz, balkenLang);

  for (const dz of [-rahmenL * 0.5, rahmenL * 0.5]) {
    const b = new Mesh(balkenKurz, mat.messingDunkel);
    b.position.set(0, 0.010, dz);
    g.add(b);
  }
  for (const dx of [-rahmenW * 0.5, rahmenW * 0.5]) {
    const b = new Mesh(balkenLang, mat.messingDunkel);
    b.position.set(dx, 0.010, 0);
    g.add(b);
  }

  // Innere Symbol-Gruppe wird relativ zur Welt-Vertikalen aufrecht ausgerichtet!
  const iconGruppe = new Group();
  iconGruppe.scale.setScalar(0.84);
  g.add(iconGruppe);

  const extrudeOpts = {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 16,
  };

  const fuegeExtrusionHinzu = (
    shape: Shape,
    material: typeof mat.reliefSymbol | typeof mat.messing,
    yOffset = 0.013,
  ): void => {
    const geo = new ExtrudeGeometry(shape, extrudeOpts);
    geo.rotateX(-Math.PI / 2);
    entsorgen.push(geo);
    const m = new Mesh(geo, material);
    m.position.y = yOffset;
    iconGruppe.add(m);
  };

  if (art === 'sprechblase') {
    const s = new Shape();
    s.moveTo(-0.15, -0.075);
    s.lineTo(-0.215, -0.195);
    s.lineTo(-0.045, -0.105);
    s.lineTo(0.155, -0.105);
    s.quadraticCurveTo(0.23, -0.105, 0.23, -0.025);
    s.lineTo(0.23, 0.115);
    s.quadraticCurveTo(0.23, 0.195, 0.155, 0.195);
    s.lineTo(-0.155, 0.195);
    s.quadraticCurveTo(-0.23, 0.195, -0.23, 0.115);
    s.lineTo(-0.23, -0.02);
    s.quadraticCurveTo(-0.23, -0.075, -0.15, -0.075);
    fuegeExtrusionHinzu(s, mat.reliefSymbol);

    const punktGeo = new BoxGeometry(0.056, 0.014, 0.056);
    entsorgen.push(punktGeo);
    for (const px of [-0.11, 0.0, 0.11]) {
      const pMesh = new Mesh(punktGeo, mat.reliefPlatte);
      pMesh.position.set(px, 0.036, -0.042);
      iconGruppe.add(pMesh);
    }
  } else if (art === 'kalender') {
    const blatt = abgerundetesRechteck(0.38, 0.36, 0.045, 0, -0.025);
    fuegeExtrusionHinzu(blatt, mat.reliefSymbol);

    for (const rx of [-0.10, 0.10]) {
      const ring = abgerundetesRechteck(0.056, 0.10, 0.025, rx, 0.175);
      fuegeExtrusionHinzu(ring, mat.messing, 0.016);
    }

    const kopfGeo = new BoxGeometry(0.32, 0.012, 0.056);
    entsorgen.push(kopfGeo);
    const kopf = new Mesh(kopfGeo, mat.reliefPlatte);
    kopf.position.set(0, 0.036, -0.095);
    iconGruppe.add(kopf);

    const kachelGeo = new BoxGeometry(0.068, 0.013, 0.062);
    entsorgen.push(kachelGeo);
    for (let reihe = 0; reihe < 2; reihe++) {
      for (let spalte = 0; spalte < 3; spalte++) {
        const istTermin = reihe === 0 && spalte === 1;
        const k = new Mesh(kachelGeo, istTermin ? mat.messing : mat.reliefPlatte);
        k.position.set(
          (spalte - 1) * 0.102,
          istTermin ? 0.040 : 0.036,
          0.012 + reihe * 0.092,
        );
        iconGruppe.add(k);
      }
    }
  } else {
    const kreis = new Shape();
    kreis.absarc(0, 0, 0.215, 0, Math.PI * 2, false);
    const loch = new Shape();
    loch.absarc(0, 0, 0.165, 0, Math.PI * 2, true);
    kreis.holes.push(loch);
    fuegeExtrusionHinzu(kreis, mat.messing, 0.013);

    const haken = new Shape();
    haken.moveTo(-0.115, 0.010);
    haken.lineTo(-0.075, 0.050);
    haken.lineTo(-0.020, -0.015);
    haken.lineTo(0.095, 0.105);
    haken.lineTo(0.135, 0.065);
    haken.lineTo(-0.020, -0.095);
    haken.closePath();
    fuegeExtrusionHinzu(haken, mat.reliefSymbol, 0.017);
  }

  return { gruppe: g, iconGruppe };
}

interface FunkenRing {
  gruppe: Group;
  ringMesh: Mesh;
  ringMat: ShaderMaterial;
  blitzSprite: Sprite;
  blitzMat: SpriteMaterial;
  funken: InstancedMesh;
  funkenMat: MeshBasicMaterial;
  richtungen: Vector3[];
  geschwindigkeiten: number[];
}

function baueFunkenRing(
  sNaht: number,
  saat: number,
  mat: BahnMaterialien,
  entsorgen: Array<{ dispose: () => void }>,
): FunkenRing {
  const bp = sampleBahn(sNaht);
  const gruppe = new Group();
  gruppe.position.copy(bp.pos).addScaledVector(bp.normalAchse, 0.12 * bp.skala);
  const basis = bahnRahmenMatrix(bp);
  gruppe.quaternion.setFromRotationMatrix(basis);

  // Rein warmgoldener Einrast-Funkenring (kein kaltes weißes/türkises Blitzlicht!)
  const ringGeo = new PlaneGeometry(2.1, 2.1);
  const ringMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uFortschritt: { value: 0 },
      uStaerke: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFortschritt;
      uniform float uStaerke;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float winkel = atan(p.y, p.x);
        float zielR = mix(0.24, 0.78, uFortschritt);
        float dist = abs(r - zielR);
        float kern = exp(-dist * dist * 460.0);
        float aura = exp(-dist * dist * 48.0) * 0.42;
        float funkeln = 0.70 + 0.30 * sin(winkel * 14.0 + uFortschritt * 8.0) * cos(winkel * 7.0 - 2.0);
        float randAus = smoothstep(1.0, 0.80, r);
        float hell = (kern * 1.25 + aura) * funkeln * randAus * uStaerke;
        vec3 farbe = mix(vec3(0.95, 0.48, 0.06), vec3(1.0, 0.84, 0.44), clamp(kern, 0.0, 1.0));
        gl_FragColor = vec4(farbe * hell, hell);
      }
    `,
  });
  entsorgen.push(ringGeo, ringMat);
  const ringMesh = new Mesh(ringGeo, ringMat);
  gruppe.add(ringMesh);

  const blitzMat = new SpriteMaterial({
    map: mat.funkenTextur,
    color: '#ffb942',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  entsorgen.push(blitzMat);
  const blitzSprite = new Sprite(blitzMat);
  blitzSprite.scale.set(1.25, 1.25, 1);
  gruppe.add(blitzSprite);

  // 32 feine warmgoldene Funken wie in schritt-3.webp
  const anzahl = 32;
  const funkeGeo = new BoxGeometry(0.013, 0.013, 0.11);
  const funkenMat = new MeshBasicMaterial({
    color: '#ffbe4d',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  entsorgen.push(funkeGeo, funkenMat);
  const funken = new InstancedMesh(funkeGeo, funkenMat, anzahl);
  gruppe.add(funken);

  const rand = erstelleZufall(saat);
  const richtungen: Vector3[] = [];
  const geschwindigkeiten: number[] = [];
  for (let i = 0; i < anzahl; i++) {
    const phi = (i / anzahl) * Math.PI * 2 + (rand() - 0.5) * 0.34;
    const zKipp = (rand() - 0.5) * 0.42;
    richtungen.push(new Vector3(Math.cos(phi), Math.sin(phi), zKipp).normalize());
    geschwindigkeiten.push(0.48 + rand() * 0.82);
  }

  return {
    gruppe,
    ringMesh,
    ringMat,
    blitzSprite,
    blitzMat,
    funken,
    funkenMat,
    richtungen,
    geschwindigkeiten,
  };
}

export interface StueckeRig {
  gruppe: Group;
  aktualisiere: (p: number, mobil: boolean) => void;
  dispose: () => void;
}

interface EinzelStueck {
  gruppe: Group;
  zielPos: Vector3;
  zielQuat: ReturnType<Group['quaternion']['clone']>;
  startOffsetWelt: Vector3;
  startKippEuler: [number, number, number];
  pStart: number;
  pEinrast: number;
  funkenRing: FunkenRing;
}

export function erstelleReparaturStuecke(mat: BahnMaterialien): StueckeRig {
  const gruppe = new Group();
  const entsorgen: Array<{ dispose: () => void }> = [];

  const arten: readonly SymbolArt[] = ['sprechblase', 'kalender', 'haken'];
  // Sanftes Einschweben von oben-vorn in die obere Kronenlücke (passend zu p = 0.66, 0.72, 0.78)
  const zeitplan: readonly { pStart: number; pEinrast: number; offset: Vector3; kipp: [number, number, number] }[] = [
    {
      pStart: 0.602,
      pEinrast: 0.654,
      offset: new Vector3(-0.35, 1.05, 1.20),
      kipp: [0.22, -0.25, 0.16],
    },
    {
      pStart: 0.664,
      pEinrast: 0.714,
      offset: new Vector3(0.05, 1.15, 1.30),
      kipp: [-0.20, 0.24, -0.15],
    },
    {
      pStart: 0.724,
      pEinrast: 0.774,
      offset: new Vector3(0.45, 1.00, 1.20),
      kipp: [0.18, 0.28, 0.18],
    },
  ];

  const stuecke: EinzelStueck[] = [];
  const stegGeo = baueQuerstegGeometrie();
  entsorgen.push(stegGeo);

  for (let idx = 0; idx < 3; idx++) {
    const [s0, s1] = STUECK_GRENZEN[idx];
    const sMitte = (s0 + s1) * 0.5;
    const mittePunkt = sampleBahn(sMitte);

    const basisMat = bahnRahmenMatrix(mittePunkt);
    const invBasis = basisMat.clone().invert();
    const pivot = { pos: mittePunkt.pos.clone(), invBasis };

    const stueckGruppe = new Group();
    stueckGruppe.position.copy(mittePunkt.pos);
    stueckGruppe.quaternion.setFromRotationMatrix(basisMat);

    const lackGeo = baueLackGeometrie(s0, s1, 28, pivot);
    const staebeGeo = baueRundstaebeGeometrie(s0, s1, 28, 16, 0, 0, pivot);
    entsorgen.push(lackGeo, staebeGeo);

    const lackMesh = new Mesh(lackGeo, mat.lack);
    lackMesh.castShadow = true;
    lackMesh.receiveShadow = true;
    const staebeMesh = new Mesh(staebeGeo, mat.messing);
    staebeMesh.castShadow = true;
    staebeMesh.receiveShadow = true;
    stueckGruppe.add(lackMesh, staebeMesh);

    // 4 Querstege an den Enden des Stücks (Mitte frei für das Relief-Symbol)
    const stegAnteile = [0.09, 0.21, 0.79, 0.91];
    const tmpBasis = new Matrix4();
    const tmpRel = new Matrix4();
    for (const u of stegAnteile) {
      const bp = sampleBahn(lerp(s0, s1, u));
      const steg = new Mesh(stegGeo, mat.messingDunkel);
      const weltPos = bp.pos.clone().addScaledVector(bp.normalAchse, QUERSTEG_HOEHE * bp.skala);
      steg.position.copy(weltPos.sub(pivot.pos).applyMatrix4(invBasis));
      bahnRahmenMatrix(bp, tmpBasis);
      tmpRel.multiplyMatrices(invBasis, tmpBasis);
      steg.quaternion.setFromRotationMatrix(tmpRel);
      steg.scale.setScalar(bp.skala);
      stueckGruppe.add(steg);
    }

    // Flaches, frontal aufrechtes 3D-Relief-Symbol exakt zwischen den zwei Messingstäben
    const relief = baueReliefSymbol(arten[idx], mat, entsorgen);
    relief.gruppe.position.set(0, 0.135 * mittePunkt.skala, 0);
    relief.gruppe.scale.setScalar(mittePunkt.skala * 1.02);

    // Exakt zur Welt-Vertikalen (0, 1, 0) aufrecht drehen -> alle 3 Symbole stehen gerade!
    const obenX = -mittePunkt.breiteAchse.y;
    const obenZ = mittePunkt.tangent.y;
    relief.iconGruppe.rotation.y = Math.atan2(-obenX, -obenZ);
    stueckGruppe.add(relief.gruppe);

    gruppe.add(stueckGruppe);

    // Warmgoldener Funkenring an der Einrastnaht
    const nahtS = idx === 2 ? s1 : s0;
    const funkenRing = baueFunkenRing(nahtS, 4100 + idx * 97, mat, entsorgen);
    gruppe.add(funkenRing.gruppe);

    stuecke.push({
      gruppe: stueckGruppe,
      zielPos: mittePunkt.pos.clone(),
      zielQuat: stueckGruppe.quaternion.clone(),
      startOffsetWelt: zeitplan[idx].offset,
      startKippEuler: zeitplan[idx].kipp,
      pStart: zeitplan[idx].pStart,
      pEinrast: zeitplan[idx].pEinrast,
      funkenRing,
    });
  }

  const tmpDummy = new Object3D();
  const tmpRot = new Object3D();
  const zAchse = new Vector3(0, 0, 1);
  const reliefHell = new Color('#f5ebd2');
  const reliefDezent = new Color('#4d4732');
  const platteDunkel = new Color('#031d1b');
  const platteEndbild = new Color('#024742');

  const aktualisiere = (p: number, mobil: boolean): void => {
    const szene4Fokus = smoothstep(0.59, 0.64, p) * (1 - smoothstep(0.84, 0.94, p));
    const endbildFade = smoothstep(0.86, 0.98, p);
    mat.reliefSymbol.color.lerpColors(reliefHell, reliefDezent, endbildFade);
    mat.reliefSymbol.emissiveIntensity = lerp(0.0, mobil ? 0.30 : 0.24, szene4Fokus);
    mat.reliefPlatte.color.lerpColors(platteDunkel, platteEndbild, endbildFade);

    for (const st of stuecke) {
      if (p < st.pStart - 0.002) {
        st.gruppe.visible = false;
        st.funkenRing.gruppe.visible = false;
        continue;
      }

      st.gruppe.visible = true;
      const rohT = inverseLerp(st.pStart, st.pEinrast, p);
      const flugT = easeOutCubic(rohT);
      const einrastWelle =
        p >= st.pEinrast
          ? Math.sin(clamp((p - st.pEinrast) / 0.014, 0, 1) * Math.PI) * 0.028
          : 0;

      const rest = 1 - flugT;
      st.gruppe.position.copy(st.zielPos).addScaledVector(st.startOffsetWelt, rest);
      if (einrastWelle > 0) {
        st.gruppe.position.y -= einrastWelle;
      }

      tmpRot.rotation.set(
        st.startKippEuler[0] * rest,
        st.startKippEuler[1] * rest,
        st.startKippEuler[2] * rest,
      );
      tmpRot.updateMatrix();
      st.gruppe.quaternion.copy(st.zielQuat).multiply(tmpRot.quaternion);

      const skal = easeOutBack(clamp(rohT / 0.18, 0, 1), 0.35);
      st.gruppe.scale.setScalar(lerp(0.001, 1.0, clamp(skal, 0, 1)));

      const funkenDauer = 0.044;
      const fT = (p - st.pEinrast) / funkenDauer;
      const fr = st.funkenRing;
      if (fT >= 0 && fT <= 1) {
        fr.gruppe.visible = true;
        const alpha = Math.pow(1 - fT, 1.45);
        fr.ringMat.uniforms.uFortschritt.value = easeOutCubic(fT);
        fr.ringMat.uniforms.uStaerke.value = alpha * (mobil ? 0.92 : 0.85);

        const blitzAlpha = Math.pow(1 - clamp(fT * 2.6, 0, 1), 1.8);
        fr.blitzMat.opacity = blitzAlpha * (mobil ? 0.52 : 0.40);
        fr.blitzSprite.scale.setScalar(lerp(0.80, 1.65, fT));

        fr.funkenMat.opacity = alpha * 0.95;
        for (let i = 0; i < fr.richtungen.length; i++) {
          const dir = fr.richtungen[i];
          const weg = 0.30 + easeOutCubic(fT) * fr.geschwindigkeiten[i] * 0.88;
          tmpDummy.position.copy(dir).multiplyScalar(weg);
          tmpDummy.quaternion.setFromUnitVectors(zAchse, dir);
          const laenge = lerp(1.15, 0.28, fT);
          tmpDummy.scale.set(1, 1, laenge);
          tmpDummy.updateMatrix();
          fr.funken.setMatrixAt(i, tmpDummy.matrix);
        }
        fr.funken.instanceMatrix.needsUpdate = true;
      } else {
        fr.gruppe.visible = false;
      }
    }
  };

  return {
    gruppe,
    aktualisiere,
    dispose: () => {
      for (const item of entsorgen) item.dispose();
    },
  };
}
