import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { easeInOutCubic, lerp, smootherstep, smoothstep } from './mathe';
import type { BahnMaterialien } from './materialien';
import { LUECKE_ENDE, LUECKE_START, sampleBahn } from './pfad';

export interface LupeRig {
  gruppe: Group;
  aktualisiere: (p: number, zeit: number, mobil: boolean) => void;
  dispose: () => void;
}

/**
 * Schwebender Uhrmacher-Messingring mit Glaslinse (Lupe) und warmem volumetrischem Lichtkegel
 * für Szene 3 (p = 0.40 .. 0.60).
 * Schwebt sauber unterhalb von Kopfzeile (Desktop y >= 12 %) und Text (Handy y >= 38 %)
 * und richtet den Lichtkegel präzise in die obere Lücke auf beide glühenden Bruchkanten.
 */
export function erstelleLupe(mat: BahnMaterialien): LupeRig {
  const gruppe = new Group();
  const koerper = new Group();
  gruppe.add(koerper);

  const entsorgen: Array<{ dispose: () => void }> = [];

  // 1. Gedrehter Uhrmacher-Messingring (kompakt & präzise: r = 0.60)
  const ringProfil = [
    new Vector2(0.46, -0.036),
    new Vector2(0.51, -0.062),
    new Vector2(0.585, -0.044),
    new Vector2(0.60, 0.0),
    new Vector2(0.585, 0.044),
    new Vector2(0.51, 0.062),
    new Vector2(0.46, 0.036),
    new Vector2(0.46, -0.036),
  ];
  const ringGeo = new LatheGeometry(ringProfil, 56);
  ringGeo.rotateX(Math.PI / 2);
  entsorgen.push(ringGeo);
  const ringMesh = new Mesh(ringGeo, mat.messing);
  ringMesh.castShadow = true;
  koerper.add(ringMesh);

  const gratGeo = new TorusGeometry(0.604, 0.011, 10, 56);
  entsorgen.push(gratGeo);
  koerper.add(new Mesh(gratGeo, mat.messingDunkel));

  // Kurzer, präziser Uhrmacher-Griffstutzen rechts unten
  const griffGruppe = new Group();
  griffGruppe.rotation.z = -Math.PI * 0.25;
  const kragenGeo = new CylinderGeometry(0.046, 0.056, 0.095, 18);
  const griffGeo = new CylinderGeometry(0.036, 0.045, 0.36, 20);
  const knaufGeo = new SphereGeometry(0.046, 16, 12);
  entsorgen.push(kragenGeo, griffGeo, knaufGeo);

  const kragen = new Mesh(kragenGeo, mat.messingDunkel);
  kragen.position.set(0, -0.64, 0);
  const griff = new Mesh(griffGeo, mat.messing);
  griff.position.set(0, -0.86, 0);
  const knauf = new Mesh(knaufGeo, mat.messingDunkel);
  knauf.position.set(0, -1.06, 0);
  griffGruppe.add(kragen, griff, knauf);
  koerper.add(griffGruppe);

  // 2. Leicht bikonvexe Glaslinse
  const linseGeo = new SphereGeometry(0.47, 36, 24);
  linseGeo.scale(1, 1, 0.16);
  entsorgen.push(linseGeo);
  koerper.add(new Mesh(linseGeo, mat.lupeGlas));

  const linseGlowMat = new SpriteMaterial({
    map: mat.glowTextur,
    color: '#ffcf78',
    transparent: true,
    opacity: 0.18,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  entsorgen.push(linseGlowMat);
  const linseGlow = new Sprite(linseGlowMat);
  linseGlow.scale.set(1.12, 1.12, 1);
  koerper.add(linseGlow);

  // 3. Weicher volumetrischer Lichtkegel entlang +Z direkt von der Linse in die Lücke
  const kegelLaenge = 3.85;
  const kegelGeo = new CylinderGeometry(0.45, 1.65, kegelLaenge, 44, 1, true);
  kegelGeo.translate(0, -kegelLaenge * 0.5, 0);
  kegelGeo.rotateX(-Math.PI / 2);
  entsorgen.push(kegelGeo);

  const kegelMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uStaerke: { value: 0.0 },
      uZeit: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalAnsicht;
      varying vec3 vAnsichtDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalAnsicht = normalize(normalMatrix * normal);
        vAnsichtDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uStaerke;
      uniform float uZeit;
      varying vec2 vUv;
      varying vec3 vNormalAnsicht;
      varying vec3 vAnsichtDir;
      void main() {
        float laengs = pow(smoothstep(0.0, 0.88, vUv.y), 1.15) * smoothstep(1.0, 0.93, vUv.y);
        float fresnel = pow(abs(dot(normalize(vNormalAnsicht), normalize(vAnsichtDir))), 1.15);
        float strahl = 0.88 + 0.12 * sin(vUv.x * 18.84955 + uZeit * 0.8);
        float alpha = laengs * fresnel * strahl * uStaerke * 0.62;
        vec3 farbe = mix(vec3(0.98, 0.62, 0.18), vec3(1.0, 0.88, 0.58), vUv.y);
        gl_FragColor = vec4(farbe * alpha * 1.10, alpha);
      }
    `,
  });
  entsorgen.push(kegelMat);
  const kegelMesh = new Mesh(kegelGeo, kegelMat);
  kegelMesh.position.z = 0.04;
  koerper.add(kegelMesh);

  // 4. Reales warmes Spotlight klar vor der Linse -> beleuchtet exakt die Lücke & beide Bruchkanten
  const spot = new SpotLight('#ffc974', 0, 12, 0.58, 0.82, 1.35);
  spot.position.set(0, 0, 0.55);
  const spotZiel = new Group();
  spotZiel.position.set(0, 0, 4.2);
  koerper.add(spot, spotZiel);
  spot.target = spotZiel;

  const bruchAPos = sampleBahn(LUECKE_START).pos.clone();
  const bruchBPos = sampleBahn(LUECKE_ENDE).pos.clone();
  const lueckeMitte = new Vector3().addVectors(bruchAPos, bruchBPos).multiplyScalar(0.5);

  const tmpPos = new Vector3();
  const tmpZiel = new Vector3();

  // Das Licht bleibt immer in der Szene (Stärke 0). Käme es erst mit der Lupe dazu,
  // müssten alle Materialien mitten im Film neu übersetzt werden.
  const zeigeLupe = (an: boolean): void => {
    for (const teil of koerper.children) if (teil !== spot && teil !== spotZiel) teil.visible = an;
  };

  const aktualisiere = (p: number, zeit: number, mobil: boolean): void => {
    const sichtbar = smoothstep(0.39, 0.435, p) * (1 - smoothstep(0.595, 0.635, p));
    if (sichtbar <= 0.002) {
      zeigeLupe(false);
      spot.intensity = 0;
      return;
    }
    zeigeLupe(true);

    // Fahrt entlang der linken oberen Bahn bis an die Lücke (p 0.41..0.53), dann ruhiges Halten (0.53..0.60)
    const fahrtT = easeInOutCubic(smoothstep(0.41, 0.535, p));
    const haltT = smootherstep(0.515, 0.568, p);

    const sScan = lerp(0.28, LUECKE_START, fahrtT);
    const bp = sampleBahn(sScan);

    // Kompakte Schwebehöhe (+1.18 über der Schiene) -> bleibt stets klar unter Kopfzeile & Mobil-Text!
    const scanPos = bp.pos.clone().add(new Vector3(0.15, 1.18, 1.65));
    const scanZiel = bp.pos.clone().add(new Vector3(0.0, -0.05, 0.0));

    // Ruhiger Halt leicht rechts-oberhalb-vorn vor der Lücke:
    // Kegel trifft exakt die Mitte der Lücke und beide glühenden Bruchkanten!
    const haltePos = lueckeMitte.clone().add(new Vector3(0.22, 1.32, 1.85));
    const halteZiel = lueckeMitte.clone().add(new Vector3(0.0, -0.35, -0.20));

    tmpPos.lerpVectors(scanPos, haltePos, haltT);
    tmpZiel.lerpVectors(scanZiel, halteZiel, haltT);

    const einflug = 1 - smoothstep(0.39, 0.445, p);
    const abflug = smoothstep(0.595, 0.635, p);
    tmpPos.y += (einflug + abflug) * 0.72;
    tmpPos.y += Math.sin(zeit * 1.6) * 0.032 * sichtbar;

    koerper.position.copy(tmpPos);
    koerper.lookAt(tmpZiel);

    const skala = lerp(0.76, 1.0, smoothstep(0.39, 0.44, p)) * lerp(1.0, 0.78, abflug);
    koerper.scale.setScalar(skala);

    kegelMat.uniforms.uStaerke.value = sichtbar * (mobil ? 1.12 : 0.96);
    kegelMat.uniforms.uZeit.value = zeit;
    linseGlowMat.opacity = sichtbar * (mobil ? 0.30 : 0.16);
    spot.intensity = sichtbar * (mobil ? 10.5 : 13.5);
  };

  return {
    gruppe,
    aktualisiere,
    dispose: () => {
      for (const item of entsorgen) item.dispose();
    },
  };
}
