import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  PointLight,
  Points,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import {
  clamp,
  easeOutCubic,
  erstelleZufall,
  inverseLerp,
  lerp,
  smootherstep,
  smoothstep,
} from './mathe';
import type { BahnMaterialien, KugelMaterialUniforms } from './materialien';
import {
  berechneBogenlaengeTabelle,
  bogenlaengeBei,
  ENDPUNKT_KUGEL_POS,
  KUGEL_BAHN_SKALA,
  KUGEL_RADIUS,
  KUGEL_RADIUS_BAHN,
  kugelPositionAufBahn,
  LUECKE_START,
} from './pfad';

export interface KugelnRig {
  gruppe: Group;
  heroPos: Vector3;
  heroLichtStaerke: number;
  aktualisiere: (p: number, zeit: number, reducedMotion: boolean, mobil: boolean) => void;
  dispose: () => void;
}

const SPUR_SEGMENTE = 26;
/** Maximal 5 Kettenkugeln + 1 Hauptkugel = höchstens 6 Kugeln im Rundlauf (Abstand >= 3 Kugeldurchmesser!). */
const KETTEN_ANZAHL = 5;
const STAUB_ANZAHL = 140;

/** Feiner vertikaler Fall-Lichtschweif über fallenden Kugeln (wie in handwerk-offen.webp). */
function erstelleFallSchweifMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uStaerke: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStaerke;
      varying vec2 vUv;
      void main() {
        float xKern = pow(max(0.0, 1.0 - abs(vUv.x * 2.0 - 1.0)), 1.9);
        // Unten (vUv.y=0) an der Kugel kräftig, nach oben (vUv.y=1) weich auslaufend
        float yLauf = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.14, vUv.y);
        float alpha = xKern * yLauf * uStaerke * 0.52;
        vec3 farbe = mix(vec3(0.95, 0.48, 0.06), vec3(1.0, 0.84, 0.44), 1.0 - vUv.y);
        gl_FragColor = vec4(farbe * alpha * 1.25, alpha);
      }
    `,
  });
}

export function erstelleKugeln(mat: BahnMaterialien): KugelnRig {
  const gruppe = new Group();
  const entsorgen: Array<{ dispose: () => void }> = [];
  const bogenTabelle = berechneBogenlaengeTabelle(220);

  // 1. Hauptkugel (Einheitsradius = KUGEL_RADIUS -> auf der Bahn auf KUGEL_BAHN_SKALA ~58 % skaliert,
  // wächst erst beim Ankommen im Endbild weich auf volle Logo-Punktgröße 1.0!)
  const kugelGeo = new SphereGeometry(KUGEL_RADIUS, 44, 32);
  entsorgen.push(kugelGeo);

  const heroMesh = new Mesh(kugelGeo, mat.kugelHero);
  heroMesh.castShadow = true;
  heroMesh.receiveShadow = false;
  gruppe.add(heroMesh);

  // Gezügeltes lokales warmes Punktlicht (erzeugt warmen Goldreflex unter der Kugel ohne die Bahn zu überstrahlen!)
  const heroLicht = new PointLight('#ff9e2c', 2.4, 4.2, 2.0);
  gruppe.add(heroLicht);

  // Corona-Glow UM die Kugel herum in reinem warmem Gold (kein rotbrauner Schimmer!)
  const heroGlowMat = new SpriteMaterial({
    map: mat.coronaGlowTextur,
    color: '#ffd262',
    transparent: true,
    opacity: 0.24,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  entsorgen.push(heroGlowMat);
  const heroGlow = new Sprite(heroGlowMat);
  heroGlow.scale.set(1.48, 1.48, 1);
  gruppe.add(heroGlow);

  // Vertikaler Fall-Schweif über der Hauptkugel beim Sturz in Szene 2
  const schweifGeo = new BufferGeometry();
  const sPos = new Float32Array([
    -0.36, 0.0, 0.0,
    0.36, 0.0, 0.0,
    -0.32, 1.55, 0.0,
    0.32, 1.55, 0.0,
  ]);
  const sUv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
  schweifGeo.setAttribute('position', new Float32BufferAttribute(sPos, 3));
  schweifGeo.setAttribute('uv', new Float32BufferAttribute(sUv, 2));
  schweifGeo.setIndex([0, 1, 2, 1, 3, 2]);
  entsorgen.push(schweifGeo);

  const heroSchweifMat = erstelleFallSchweifMaterial();
  entsorgen.push(heroSchweifMat);
  const heroSchweif = new Mesh(schweifGeo, heroSchweifMat);
  heroSchweif.visible = false;
  gruppe.add(heroSchweif);

  // 2. Schmale, edle goldene Lichtspur zwischen den beiden Messingstäben (überstrahlt nie den dunklen Lack!)
  const spurPosArr = new Float32Array((SPUR_SEGMENTE + 1) * 2 * 3);
  const spurUvArr = new Float32Array((SPUR_SEGMENTE + 1) * 2 * 2);
  const spurIdx: number[] = [];
  for (let i = 0; i <= SPUR_SEGMENTE; i++) {
    const u = i / SPUR_SEGMENTE;
    spurUvArr[i * 4 + 0] = u;
    spurUvArr[i * 4 + 1] = 0;
    spurUvArr[i * 4 + 2] = u;
    spurUvArr[i * 4 + 3] = 1;
    if (i < SPUR_SEGMENTE) {
      const a = i * 2;
      spurIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const spurGeo = new BufferGeometry();
  const spurPosAttr = new BufferAttribute(spurPosArr, 3);
  spurPosAttr.setUsage(DynamicDrawUsage);
  spurGeo.setAttribute('position', spurPosAttr);
  spurGeo.setAttribute('uv', new BufferAttribute(spurUvArr, 2));
  spurGeo.setIndex(spurIdx);
  entsorgen.push(spurGeo);

  const spurMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uStaerke: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStaerke;
      varying vec2 vUv;
      void main() {
        float kern = 1.0 - abs(vUv.y * 2.0 - 1.0);
        kern = pow(max(0.0, kern), 2.1);
        float laengs = pow(vUv.x, 2.2) * smoothstep(1.0, 0.88, vUv.x);
        float alpha = kern * laengs * uStaerke * 0.56;
        vec3 farbe = mix(vec3(0.92, 0.44, 0.06), vec3(1.0, 0.84, 0.46), pow(vUv.x, 0.8));
        gl_FragColor = vec4(farbe * alpha * 1.25, alpha);
      }
    `,
  });
  entsorgen.push(spurMat);
  const spurMesh = new Mesh(spurGeo, spurMat);
  spurMesh.frustumCulled = false;
  gruppe.add(spurMesh);

  // 3. Genau ZWEI weitere fallende Kugeln in Szene 2 (deutlicher Abstand -> immer höchstens 2 Kugeln im Bild!)
  const folgeKugeln: Array<{
    mesh: Mesh;
    mat: MeshPhysicalMaterial;
    uniforms: KugelMaterialUniforms;
    glow: Sprite;
    glowMat: SpriteMaterial;
    schweif: Mesh;
    schweifMat: ShaderMaterial;
    pAbsturz: number;
  }> = [];

  const absturzZeiten = [0.304, 0.378] as const;
  for (let i = 0; i < absturzZeiten.length; i++) {
    const { mat: fMat, uniforms: fUniforms } = mat.erstelleKugelMaterial();
    const fGlowMat = heroGlowMat.clone();
    const fSchweifMat = erstelleFallSchweifMaterial();
    entsorgen.push(fGlowMat, fSchweifMat);

    const fMesh = new Mesh(kugelGeo, fMat);
    fMesh.castShadow = true;
    fMesh.visible = false;
    const fGlow = new Sprite(fGlowMat);
    fGlow.scale.set(1.75, 1.75, 1);
    fGlow.visible = false;
    const fSchweif = new Mesh(schweifGeo, fSchweifMat);
    fSchweif.visible = false;

    gruppe.add(fMesh, fGlow, fSchweif);
    folgeKugeln.push({
      mesh: fMesh,
      mat: fMat,
      uniforms: fUniforms,
      glow: fGlow,
      glowMat: fGlowMat,
      schweif: fSchweif,
      schweifMat: fSchweifMat,
      pAbsturz: absturzZeiten[i],
    });
  }

  // 4. Goldene Kugelkette in Szene 5 (max. 5 Kettenkugeln + 1 Hauptkugel = 6, Abstand >= 3 Kugeldurchmesser!)
  const ketteMesh = new InstancedMesh(kugelGeo, mat.kugelKette, KETTEN_ANZAHL);
  ketteMesh.castShadow = true;
  ketteMesh.visible = false;
  gruppe.add(ketteMesh);

  // 5. Feiner goldener Staub (1 Draw Call, deterministischer Seed)
  const rand = erstelleZufall(202612);
  const staubBasis = new Float32Array(STAUB_ANZAHL * 3);
  const staubPhasen = new Float32Array(STAUB_ANZAHL);
  const staubGroessen = new Float32Array(STAUB_ANZAHL);
  for (let i = 0; i < STAUB_ANZAHL; i++) {
    const r = 1.4 + Math.pow(rand(), 0.72) * 5.4;
    const winkel = rand() * Math.PI * 2;
    staubBasis[i * 3 + 0] = Math.cos(winkel) * r * 0.92;
    staubBasis[i * 3 + 1] = 0.6 + rand() * 6.4;
    staubBasis[i * 3 + 2] = Math.sin(winkel) * r * 0.85;
    staubPhasen[i] = rand() * Math.PI * 2;
    staubGroessen[i] = 0.55 + rand() * 1.45;
  }
  const staubGeo = new BufferGeometry();
  staubGeo.setAttribute('position', new Float32BufferAttribute(staubBasis, 3));
  staubGeo.setAttribute('aPhase', new Float32BufferAttribute(staubPhasen, 1));
  staubGeo.setAttribute('aGroesse', new Float32BufferAttribute(staubGroessen, 1));
  entsorgen.push(staubGeo);

  const staubMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uZeit: { value: 0 },
      uStaerke: { value: 0.32 },
      uPixelRatio: { value: 1.5 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aGroesse;
      uniform float uZeit;
      uniform float uPixelRatio;
      varying float vFunkeln;
      void main() {
        vec3 pos = position;
        pos.y += sin(uZeit * 0.45 + aPhase) * 0.16;
        pos.x += cos(uZeit * 0.32 + aPhase * 1.3) * 0.12;
        pos.z += sin(uZeit * 0.28 + aPhase * 0.7) * 0.10;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp((32.0 * aGroesse * uPixelRatio) / max(1.5, -mvPos.z), 2.0, 22.0);
        vFunkeln = 0.55 + 0.45 * sin(uZeit * 1.9 + aPhase * 2.7);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStaerke;
      varying float vFunkeln;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float weich = pow(1.0 - d * 2.0, 2.3);
        float alpha = weich * vFunkeln * uStaerke;
        vec3 farbe = mix(vec3(0.95, 0.58, 0.16), vec3(1.0, 0.90, 0.66), weich);
        gl_FragColor = vec4(farbe * alpha * 1.25, alpha);
      }
    `,
  });
  entsorgen.push(staubMat);
  gruppe.add(new Points(staubGeo, staubMat));

  // Vorberechnete Absprungkante an der LINKEN Bruchkante (LUECKE_START = 0.455)
  const kanteInfo = kugelPositionAufBahn(LUECKE_START, KUGEL_RADIUS_BAHN);
  const kantePos = kanteInfo.mitte.clone();
  const kanteTangente = kanteInfo.punkt.tangent.clone().normalize();
  const kanteAchseW = kanteInfo.punkt.breiteAchse.clone().normalize();

  // Horizontal-sanfter Absprung exakt in die freie Mitte der Lücke (X ~ +0.05):
  // Hängt kurz in der Luft und fällt dann senkrecht mitten durch die Lücke nach unten aus dem Bild!
  const absprungVel = new Vector3(1.24, 0.62, 0.25);
  const schwerkraft = new Vector3(0.0, -6.5, -0.06);

  const endeInfo = kugelPositionAufBahn(1.0, KUGEL_RADIUS_BAHN);
  const endePos = endeInfo.mitte.clone();
  const endeTangente = endeInfo.punkt.tangent.clone();

  const heroPos = new Vector3();
  const tmpQuat = new Quaternion();
  const tmpDummy = new Object3D();

  /**
   * Berechnet Position, Rotation, innere Glut & Fallschweif einer Kugel in Szene 2.
   * Immer klar: Zulauf von links -> Absprung über Kante -> Schwebe-Moment -> steiler Fall durch die Lücke.
   */
  const berechneAbsturzKugel = (
    p: number,
    pAbsturz: number,
    outPos: Vector3,
    outQuat: Quaternion,
  ): { sichtbar: boolean; glut: number; deckkraft: number; fallStaerke: number } => {
    const dp = p - pAbsturz;
    const zulaufDauer = 0.044;
    if (dp < -zulaufDauer) {
      return { sichtbar: false, glut: 0, deckkraft: 0, fallStaerke: 0 };
    }
    if (dp <= 0) {
      const s = LUECKE_START + dp * 2.55;
      if (s < 0.20) return { sichtbar: false, glut: 0, deckkraft: 0, fallStaerke: 0 };
      const { punkt, mitte } = kugelPositionAufBahn(s, KUGEL_RADIUS_BAHN);
      outPos.copy(mitte);
      const weg = bogenlaengeBei(bogenTabelle, s);
      outQuat.setFromAxisAngle(punkt.breiteAchse, weg / KUGEL_RADIUS_BAHN);
      const ein = smoothstep(-zulaufDauer, -zulaufDauer + 0.012, dp);
      return { sichtbar: true, glut: 0.78 * ein, deckkraft: ein, fallStaerke: 0 };
    }

    // Nach dem Absprung: erst Zeitlupen-Moment in der Luft, dann zügiger Fall nach unten aus dem Bild
    const flugDauer = 0.092;
    if (dp > flugDauer) {
      return { sichtbar: false, glut: 0, deckkraft: 0, fallStaerke: 0 };
    }
    const norm = dp / flugDauer;
    const tau = (norm * 0.48 + norm * norm * 0.94) * 1.16;

    outPos
      .copy(kantePos)
      .addScaledVector(absprungVel, tau)
      .addScaledVector(schwerkraft, 0.5 * tau * tau);

    const basisWinkel = bogenlaengeBei(bogenTabelle, LUECKE_START) / KUGEL_RADIUS_BAHN;
    outQuat.setFromAxisAngle(kanteAchseW, basisWinkel + tau * 6.8);
    tmpQuat.setFromAxisAngle(kanteTangente, tau * 2.2);
    outQuat.multiply(tmpQuat);

    // Innere Bernstein-Glut erlischt beim Sturz in die Dunkelheit
    const glut = lerp(0.82, 0.03, smoothstep(0.14, 0.80, norm));
    const deckkraft = 1 - smoothstep(0.85, 1.0, norm);
    const fallStaerke = smoothstep(0.14, 0.40, norm) * (1 - smoothstep(0.68, 0.95, norm)) * (glut / 0.82);
    return { sichtbar: deckkraft > 0.01, glut, deckkraft, fallStaerke };
  };

  /** Aktualisiert das schmale goldene Lichtspur-Band zwischen den beiden Messingstäben. */
  const aktualisiereLichtspur = (sKopf: number, staerke: number): void => {
    if (staerke <= 0.01 || sKopf <= 0.03) {
      spurMesh.visible = false;
      return;
    }
    spurMesh.visible = true;
    spurMat.uniforms.uStaerke.value = staerke;
    const spurLaenge = 0.14;
    const sStart = Math.max(0.005, sKopf - spurLaenge);

    for (let i = 0; i <= SPUR_SEGMENTE; i++) {
      const u = i / SPUR_SEGMENTE;
      const s = lerp(sStart, sKopf, u);
      const { punkt, mitte } = kugelPositionAufBahn(s, KUGEL_RADIUS_BAHN);
      // Schmale Spur: bleibt strikt innerhalb der Spurbreite (verfärbt nie den dunklen Lack!)
      const halbBreite = lerp(0.06, 0.22, u) * punkt.skala;
      const basisIdx = i * 6;
      spurPosArr[basisIdx + 0] = mitte.x - punkt.breiteAchse.x * halbBreite;
      spurPosArr[basisIdx + 1] = mitte.y - punkt.breiteAchse.y * halbBreite;
      spurPosArr[basisIdx + 2] = mitte.z - punkt.breiteAchse.z * halbBreite;

      spurPosArr[basisIdx + 3] = mitte.x + punkt.breiteAchse.x * halbBreite;
      spurPosArr[basisIdx + 4] = mitte.y + punkt.breiteAchse.y * halbBreite;
      spurPosArr[basisIdx + 5] = mitte.z + punkt.breiteAchse.z * halbBreite;
    }
    spurPosAttr.needsUpdate = true;
  };

  const rig: KugelnRig = {
    gruppe,
    heroPos,
    heroLichtStaerke: 2.4,
    aktualisiere: (p, zeit, reducedMotion, mobil) => {
      const glowMult = mobil ? 1.35 : 1.0;

      // A) Hauptkugel über alle 5 Szenen (reine Funktion von p!)
      if (p < 0.218) {
        // Szene 1 (0 .. 0.20) + Übergang an die Kante (0.20 .. 0.218):
        const t1 = Math.pow(clamp(p / 0.218, 0, 1), 1.12);
        const s = lerp(0.06, LUECKE_START, t1);
        const { punkt, mitte } = kugelPositionAufBahn(s, KUGEL_RADIUS_BAHN);
        heroPos.copy(mitte);
        heroMesh.visible = true;
        heroMesh.position.copy(mitte);
        heroMesh.scale.setScalar(KUGEL_BAHN_SKALA);
        const weg = bogenlaengeBei(bogenTabelle, s);
        heroMesh.quaternion.setFromAxisAngle(punkt.breiteAchse, weg / KUGEL_RADIUS_BAHN);

        mat.kugelHeroUniforms.uKugelGlut.value = 0.78;
        mat.kugelHero.opacity = 1;
        mat.kugelHero.transparent = false;

        heroLicht.position.copy(mitte).addScaledVector(punkt.normalAchse, -0.22);
        heroLicht.intensity = 1.65;

        heroGlow.visible = true;
        heroGlow.position.copy(mitte);
        heroGlowMat.opacity = 0.20 * glowMult;
        heroGlow.scale.setScalar(1.42);
        heroSchweif.visible = false;

        aktualisiereLichtspur(s, (mobil ? 0.56 : 0.44) * (1 - smoothstep(0.188, 0.218, p)));
        rig.heroLichtStaerke = 1.65;
      } else if (p < 0.40) {
        // Szene 2: Hauptkugel schießt über die linke Kante, hängt kurz in der Luft, fällt durch die Lücke!
        const status = berechneAbsturzKugel(p, 0.218, heroPos, heroMesh.quaternion);
        heroMesh.visible = status.sichtbar;
        heroMesh.position.copy(heroPos);
        heroMesh.scale.setScalar(KUGEL_BAHN_SKALA);

        mat.kugelHeroUniforms.uKugelGlut.value = status.glut;
        mat.kugelHero.transparent = status.deckkraft < 0.99;
        mat.kugelHero.opacity = status.deckkraft;

        heroLicht.position.copy(heroPos);
        heroLicht.intensity = status.sichtbar ? status.glut * 1.6 : 0;

        heroGlow.visible = status.sichtbar && status.glut > 0.06;
        heroGlow.position.copy(heroPos);
        heroGlowMat.opacity = status.glut * 0.24 * glowMult * status.deckkraft;
        heroGlow.scale.setScalar(lerp(1.0, 1.48, clamp(status.glut, 0, 1)));

        heroSchweif.visible = status.sichtbar && status.fallStaerke > 0.02;
        if (heroSchweif.visible) {
          heroSchweif.position.copy(heroPos);
          heroSchweifMat.uniforms.uStaerke.value = status.fallStaerke;
        }

        spurMesh.visible = false;
        rig.heroLichtStaerke = heroLicht.intensity;
      } else if (p < 0.79) {
        // Szene 3 & 4: Bahn wird untersucht & geschlossen
        heroMesh.visible = false;
        heroGlow.visible = false;
        heroSchweif.visible = false;
        heroLicht.intensity = 0;
        spurMesh.visible = false;
        rig.heroLichtStaerke = 0;
      } else {
        // Szene 5 (0.79 .. 1.00): Kugel rollt schlank über die geschlossene Brücke und die rechte Flanke,
        // wächst erst beim Ankommen am Logo-Punkt (30, 43.4) weich auf die volle Logo-Punktgröße!
        const einblenden = smoothstep(0.79, 0.815, p);
        const rollEndeP = 0.928;
        const ruheEndeP = 0.975;

        heroMesh.visible = true;
        heroSchweif.visible = false;
        mat.kugelHero.transparent = einblenden < 0.99;
        mat.kugelHero.opacity = einblenden;

        const atem = reducedMotion ? 1.0 : 0.97 + 0.03 * Math.sin(zeit * 2.1);
        mat.kugelHeroUniforms.uKugelGlut.value = lerp(0.82, 0.74, smoothstep(0.93, 1.0, p)) * atem;

        // Sanftes Wachsen von schlanker Bahn-Kugel (~58 %) auf exakte Logo-Punktgröße (100 %)
        const wachsT = smootherstep(0.922, 0.972, p);
        const aktSkala = lerp(KUGEL_BAHN_SKALA, 1.0, wachsT);
        const aktRadius = KUGEL_RADIUS * aktSkala;
        heroMesh.scale.setScalar(aktSkala);

        if (p <= rollEndeP) {
          const tRoll = inverseLerp(0.795, rollEndeP, p);
          const s = lerp(0.38, 1.0, lerp(tRoll, easeOutCubic(tRoll), 0.32));
          const { punkt, mitte } = kugelPositionAufBahn(s, aktRadius);
          heroPos.copy(mitte);
          heroMesh.position.copy(mitte);
          const weg = bogenlaengeBei(bogenTabelle, s);
          heroMesh.quaternion.setFromAxisAngle(punkt.breiteAchse, weg / KUGEL_RADIUS_BAHN);

          const spurStaerke = einblenden * (1 - smoothstep(0.89, 0.928, p)) * 0.52;
          aktualisiereLichtspur(s, spurStaerke);
        } else {
          const tGleit = easeOutCubic(inverseLerp(rollEndeP, ruheEndeP, p));
          const mittelKontrolle = endePos
            .clone()
            .addScaledVector(endeTangente, 0.42)
            .add(new Vector3(0, 0.06, -0.14));
          const q0 = new Vector3().lerpVectors(endePos, mittelKontrolle, tGleit);
          const q1 = new Vector3().lerpVectors(mittelKontrolle, ENDPUNKT_KUGEL_POS, tGleit);
          heroPos.lerpVectors(q0, q1, tGleit);
          heroMesh.position.copy(heroPos);

          const wegEnde = bogenlaengeBei(bogenTabelle, 1.0);
          heroMesh.quaternion.setFromAxisAngle(
            endeInfo.punkt.breiteAchse,
            wegEnde / KUGEL_RADIUS_BAHN + tGleit * 1.15,
          );
          spurMesh.visible = false;
        }

        heroLicht.position.copy(heroPos).add(new Vector3(0, 0.15, 0.65));
        heroLicht.intensity = lerp(2.0, 2.8, wachsT) * einblenden;

        heroGlow.visible = true;
        heroGlow.position.copy(heroPos).add(new Vector3(0, 0, -0.15));
        heroGlowMat.opacity = lerp(0.22, 0.26, wachsT) * glowMult * einblenden;
        heroGlow.scale.setScalar(lerp(1.48, 2.25, wachsT));
        rig.heroLichtStaerke = heroLicht.intensity;
      }

      // B) Zwei weitere fallende Kugeln in Szene 2 (deutlicher Abstand -> nie mehr als 2 im Bild!)
      for (const fk of folgeKugeln) {
        if (p < 0.24 || p > 0.46) {
          fk.mesh.visible = false;
          fk.glow.visible = false;
          fk.schweif.visible = false;
          continue;
        }
        const st = berechneAbsturzKugel(p, fk.pAbsturz, fk.mesh.position, fk.mesh.quaternion);
        fk.mesh.visible = st.sichtbar;
        fk.mesh.scale.setScalar(KUGEL_BAHN_SKALA);
        fk.glow.visible = st.sichtbar && st.glut > 0.06;
        fk.schweif.visible = st.sichtbar && st.fallStaerke > 0.02;

        if (st.sichtbar) {
          fk.uniforms.uKugelGlut.value = st.glut;
          fk.mat.opacity = st.deckkraft;
          fk.glow.position.copy(fk.mesh.position);
          fk.glowMat.opacity = st.glut * 0.22 * glowMult * st.deckkraft;
          fk.glow.scale.setScalar(lerp(0.98, 1.45, clamp(st.glut, 0, 1)));
          if (fk.schweif.visible) {
            fk.schweif.position.copy(fk.mesh.position);
            fk.schweifMat.uniforms.uStaerke.value = st.fallStaerke;
          }
        }
      }

      // C) Szene 5 Kugelkette im Rundlauf (max. 5 + 1 = 6 Kugeln, Abstand >= 3,3 Kugeldurchmesser!)
      if (p >= 0.805 && p <= 0.976) {
        ketteMesh.visible = true;
        mat.kugelKetteUniforms.uKugelGlut.value = 0.76;

        const tRoll = inverseLerp(0.795, 0.928, p);
        const sKopf = lerp(0.38, 1.0, lerp(tRoll, easeOutCubic(tRoll), 0.32));
        const gesamtAusblenden = 1 - smootherstep(0.918, 0.972, p);
        // 0.195 Bogenanteil auf ~13.8 Einheiten Bahnlänge = ~2.7 Einheiten ≈ 3.4 Kugeldurchmesser!
        const abstandS = 0.195;

        for (let i = 0; i < KETTEN_ANZAHL; i++) {
          // Kontinuierlicher Rundlauf über die gesamte Bahn (s in [0, 1] zyklisch)
          const rohS = sKopf - (i + 1) * abstandS;
          const sBall = ((rohS % 1.0) + 1.0) % 1.0;

          // Sicherheitsabstand zur Hauptkugel wahren, damit sich keine Kugel überlagert
          const diffKopf = Math.min(Math.abs(sBall - sKopf), 1 - Math.abs(sBall - sKopf));
          if (gesamtAusblenden <= 0.005 || diffKopf < 0.12) {
            tmpDummy.scale.setScalar(0.0001);
            tmpDummy.position.set(0, -100, 0);
            tmpDummy.updateMatrix();
            ketteMesh.setMatrixAt(i, tmpDummy.matrix);
            continue;
          }

          const { punkt, mitte } = kugelPositionAufBahn(sBall, KUGEL_RADIUS_BAHN);
          tmpDummy.position.copy(mitte);
          const weg = bogenlaengeBei(bogenTabelle, sBall);
          tmpDummy.quaternion.setFromAxisAngle(punkt.breiteAchse, weg / KUGEL_RADIUS_BAHN);

          // Weiches Ein-/Ausblenden an den Enden des Rundlaufs
          const randWeich = smoothstep(0.02, 0.08, sBall) * (1 - smoothstep(0.92, 0.985, sBall));
          const skala = KUGEL_BAHN_SKALA * randWeich * gesamtAusblenden;
          tmpDummy.scale.setScalar(Math.max(0.0001, skala));
          tmpDummy.updateMatrix();
          ketteMesh.setMatrixAt(i, tmpDummy.matrix);
        }
        ketteMesh.instanceMatrix.needsUpdate = true;
      } else {
        ketteMesh.visible = false;
      }

      // D) Feiner goldener Staub
      staubMat.uniforms.uZeit.value = reducedMotion ? 0 : zeit;
      const staubKalt = smoothstep(0.20, 0.30, p) * (1 - smoothstep(0.44, 0.56, p));
      const staubErfolg = smoothstep(0.80, 0.96, p);
      staubMat.uniforms.uStaerke.value = lerp(0.30, 0.08, staubKalt) + staubErfolg * 0.38;
    },
    dispose: () => {
      for (const item of entsorgen) item.dispose();
    },
  };

  return rig;
}
