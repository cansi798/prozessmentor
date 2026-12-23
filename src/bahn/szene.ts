import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { erstelleKameraRig } from './kamera';
import { erstelleKugeln } from './kugeln';
import { erstelleLupe } from './lupe';
import {
  clamp,
  FARBEN,
  invertiereAcesFuerZielSrgb,
  lerp,
  naechsterTakt,
  smoothstep,
} from './mathe';
import { erstelleMaterialien } from './materialien';
import { erstelleSkulptur } from './skulptur';
import { erstelleReparaturStuecke } from './stuecke';

export interface Bahn {
  setProgress(p: number): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  setActive(on: boolean): void;
  /** Übersetzt alle Materialien und zeichnet jede Szene einmal, damit der Film nicht hängt. */
  vorbereiten(): Promise<void>;
  dispose(): void;
}

const TONE_MAPPING_EXPOSURE = 1.06;

/**
 * Erzeugt die 3D-Hero-Skulptur „Die goldene Kugel“ (Anamorphose-Kugelbahn).
 * Asynchron in kurzen Häppchen, damit der Hauptthread bedienbar bleibt.
 * Reine Funktion von p in [0, 1]; wirft einen Error, wenn WebGL nicht verfügbar ist.
 */
export async function createBahn(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; onReady?: () => void },
): Promise<Bahn> {
  const reducedMotion = Boolean(opts.reducedMotion);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    throw new Error(
      `WebGL wird nicht unterstützt: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const gl = renderer.getContext();
  if (!gl) {
    renderer.dispose();
    throw new Error('WebGL-Kontext konnte nicht erstellt werden.');
  }

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = TONE_MAPPING_EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.info.autoReset = false;
  // Keine synchronen Shader-Log-Abfragen im Betrieb (spart Treiber-Stalls beim Linken)
  renderer.debug.checkShaderErrors = false;

  const hintergrundDirekt = new Color(FARBEN.nachtPetrolHex);
  const hintergrundComposer = invertiereAcesFuerZielSrgb(
    FARBEN.nachtPetrolRgb[0],
    FARBEN.nachtPetrolRgb[1],
    FARBEN.nachtPetrolRgb[2],
    TONE_MAPPING_EXPOSURE,
  );

  const maxTexGroesse = renderer.capabilities.maxTextureSize;
  const kerne = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 8 : 8;
  const geraetSchwach = maxTexGroesse < 4096 || kerne <= 4;

  const startRect = canvas.getBoundingClientRect();
  const startBreite = Math.max(1, Math.round(startRect.width || canvas.clientWidth || window.innerWidth || 1));
  const startHoehe = Math.max(1, Math.round(startRect.height || canvas.clientHeight || window.innerHeight || 1));
  const schmalStart = startBreite < 768 || startBreite <= startHoehe;

  await naechsterTakt();

  const scene = new Scene();
  scene.background = hintergrundDirekt;

  const materialien = await erstelleMaterialien();
  scene.environment = materialien.envMap;
  scene.environmentIntensity = 0.85;

  // Studio-Beleuchtung im Stil von handwerk-offen.webp & schritt-3.webp:
  // Dunkler Raum, warmes Messing-Streiflicht, präzise schmale Petrol-Glanzkanten, kein Überstrahlen!
  const hemiLicht = new HemisphereLight('#bfd8d5', '#04100f', 0.42);
  scene.add(hemiLicht);

  const streifLicht = new DirectionalLight('#ffdfa6', 1.85);
  streifLicht.position.set(7.2, 9.2, 6.4);
  streifLicht.castShadow = true;
  const schattenGroesse = schmalStart || geraetSchwach ? 512 : 1024;
  streifLicht.shadow.mapSize.set(schattenGroesse, schattenGroesse);
  streifLicht.shadow.camera.near = 2.0;
  streifLicht.shadow.camera.far = 26.0;
  const schattenUmfang = 6.8;
  streifLicht.shadow.camera.left = -schattenUmfang;
  streifLicht.shadow.camera.right = schattenUmfang;
  streifLicht.shadow.camera.top = schattenUmfang;
  streifLicht.shadow.camera.bottom = -schattenUmfang;
  streifLicht.shadow.bias = -0.0004;
  streifLicht.shadow.normalBias = 0.025;
  scene.add(streifLicht);

  // Kühles Petrol-Gegenlicht (fein dosiert & tief platziert -> edle Kanten, kein türkiser Blitzpunkt!)
  const gegenLicht = new DirectionalLight('#2d8e8a', 0.34);
  gegenLicht.position.set(-9.5, 2.2, -6.5);
  scene.add(gegenLicht);

  // Sanftes warmes Frontal-Fülllicht (hebt Messing & Logo-P im Endbild edel heraus)
  const frontLicht = new DirectionalLight('#ffdaa0', 0.28);
  frontLicht.position.set(1.2, 4.5, 14.0);
  scene.add(frontLicht);

  const kameraRig = erstelleKameraRig();
  await naechsterTakt();
  const skulptur = erstelleSkulptur(materialien);
  await naechsterTakt();
  const stuecke = erstelleReparaturStuecke(materialien);
  await naechsterTakt();
  const lupe = erstelleLupe(materialien);
  const kugeln = erstelleKugeln(materialien);
  await naechsterTakt();

  scene.add(skulptur.gruppe, stuecke.gruppe, lupe.gruppe, kugeln.gruppe);

  let composer: EffectComposer | null = null;
  let composerRt: WebGLRenderTarget | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let outputPass: OutputPass | null = null;
  let nutzeComposer = false;
  let istMobil = false;

  const entsorgeComposer = (): void => {
    if (composer) {
      composer.dispose();
      composer = null;
    }
    if (bloomPass) {
      bloomPass.dispose();
      bloomPass = null;
    }
    if (outputPass) {
      outputPass.dispose();
      outputPass = null;
    }
    if (composerRt) {
      composerRt.dispose();
      composerRt = null;
    }
  };

  const richteComposerEin = (breite: number, hoehe: number, dpr: number): void => {
    const sollComposer = !geraetSchwach && breite >= 768 && breite > hoehe;
    istMobil = !sollComposer;

    if (sollComposer && !composer) {
      composerRt = new WebGLRenderTarget(
        Math.max(1, Math.round(breite * dpr)),
        Math.max(1, Math.round(hoehe * dpr)),
        {
          type: HalfFloatType,
          samples: 4,
        },
      );
      composer = new EffectComposer(renderer, composerRt);
      composer.setPixelRatio(dpr);
      composer.setSize(breite, hoehe);

      const renderPass = new RenderPass(scene, kameraRig.camera);
      // Sehr feiner, zurückhaltender Kino-Bloom: glüht nur echte HDR-Kerne, nie Lack oder weiße Flächen!
      bloomPass = new UnrealBloomPass(
        new Vector2(breite, hoehe),
        0.18,
        0.34,
        1.48,
      );
      outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    } else if (!sollComposer && composer) {
      entsorgeComposer();
    } else if (composer) {
      composer.setPixelRatio(dpr);
      composer.setSize(breite, hoehe);
      bloomPass?.setSize(breite, hoehe);
    }

    nutzeComposer = Boolean(composer);
    scene.background = nutzeComposer ? hintergrundComposer : hintergrundDirekt;
    renderer.setClearColor(nutzeComposer ? hintergrundComposer : hintergrundDirekt, 1);
  };

  let fortschritt = 0;
  let zielPointerX = 0;
  let zielPointerY = 0;
  let aktPointerX = 0;
  let aktPointerY = 0;
  let ansichtBreite = 1;
  let ansichtHoehe = 1;
  let aktiv = false;
  let entsorgt = false;
  let rafId = 0;
  let schmutzig = true;
  let letzteZeitMs = performance.now();
  let letzteZeichnungMs = 0;
  let laufZeitSek = 0;
  let bereitGemeldet = false;

  const farbeWarmKey = new Color('#ffdfa4');
  const farbeKaltKey = new Color('#739ea0');
  const farbeWarmHemi = new Color('#cfe4e0');
  const farbeKaltHemi = new Color('#4b797a');

  const telemetrieCanvas = canvas as unknown as {
    __rendererInfo?: WebGLRenderer['info'];
    __bahnModus?: () => { composer: boolean; dpr: number; width: number; height: number };
  };
  telemetrieCanvas.__rendererInfo = renderer.info;
  telemetrieCanvas.__bahnModus = () => ({
    composer: nutzeComposer,
    dpr: renderer.getPixelRatio(),
    width: ansichtBreite,
    height: ansichtHoehe,
  });

  const aktualisiereLichtStimmung = (p: number): void => {
    const verlust = smoothstep(0.20, 0.29, p) * (1 - smoothstep(0.43, 0.54, p));
    const lupePhase = smoothstep(0.40, 0.48, p) * (1 - smoothstep(0.60, 0.68, p));
    const aufbauPhase = smoothstep(0.60, 0.68, p) * (1 - smoothstep(0.80, 0.88, p));
    const erfolg = smoothstep(0.80, 0.96, p);

    streifLicht.color.lerpColors(farbeWarmKey, farbeKaltKey, verlust * 0.85);
    streifLicht.intensity =
      lerp(1.65, 0.92, verlust) + lupePhase * 0.18 + aufbauPhase * 0.35 + erfolg * 0.65;

    hemiLicht.color.lerpColors(farbeWarmHemi, farbeKaltHemi, verlust * 0.80);
    hemiLicht.intensity = lerp(0.42, 0.26, verlust) + erfolg * 0.26;

    // Gegenlicht fein dosiert -> scharfe Lack-Glanzkanten, ohne türkis-weißen Streiflicht-Punkt in Szene 2
    gegenLicht.intensity = lerp(0.30, 0.38, verlust) + erfolg * 0.04;
    frontLicht.intensity = lerp(0.20, 0.11, verlust) + aufbauPhase * 0.32 + erfolg * 0.34;

    scene.environmentIntensity = lerp(0.86, 0.58, verlust) + erfolg * 0.22;

    if (bloomPass) {
      bloomPass.strength = lerp(0.16, 0.14, verlust) + erfolg * 0.05;
    }
  };

  const zeichneEinmal = (): void => {
    if (entsorgt) return;

    aktualisiereLichtStimmung(fortschritt);
    skulptur.aktualisiere(fortschritt, laufZeitSek, istMobil);
    stuecke.aktualisiere(fortschritt, istMobil);
    lupe.aktualisiere(fortschritt, laufZeitSek, istMobil);
    kugeln.aktualisiere(fortschritt, laufZeitSek, reducedMotion, istMobil);
    kameraRig.aktualisiere(fortschritt, aktPointerX, aktPointerY, ansichtBreite, ansichtHoehe);

    renderer.info.reset();
    if (nutzeComposer && composer) {
      composer.render();
    } else {
      renderer.render(scene, kameraRig.camera);
    }

    schmutzig = false;
    if (!bereitGemeldet) {
      bereitGemeldet = true;
      opts.onReady?.();
    }
  };

  const takt = (jetzt: number): void => {
    if (entsorgt || !aktiv) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(takt);
    const dt = Math.min(0.05, Math.max(0, (jetzt - letzteZeitMs) / 1000));
    letzteZeitMs = jetzt;

    if (!reducedMotion) {
      laufZeitSek += dt;
    }

    const glaettung = reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5);
    const prevX = aktPointerX;
    const prevY = aktPointerY;
    aktPointerX = lerp(aktPointerX, zielPointerX, glaettung);
    aktPointerY = lerp(aktPointerY, zielPointerY, glaettung);
    const pointerBewegt = Math.abs(aktPointerX - prevX) + Math.abs(aktPointerY - prevY) > 1e-4;

    if (!reducedMotion || schmutzig || pointerBewegt) {
      // Am Handy höchstens 60 Bilder/s, auch auf 120-Hz-Displays
      if (istMobil && !reducedMotion && jetzt - letzteZeichnungMs < 15) {
        return;
      }
      letzteZeichnungMs = jetzt;
      zeichneEinmal();
    }
  };

  /** Passt Canvas, DPR und Composer an, ohne synchron zu rendern. */
  const passeGroesseAn = (): void => {
    const rect = canvas.getBoundingClientRect();
    const breite = Math.max(1, Math.round(rect.width || canvas.clientWidth || window.innerWidth || 1));
    const hoehe = Math.max(1, Math.round(rect.height || canvas.clientHeight || window.innerHeight || 1));
    ansichtBreite = breite;
    ansichtHoehe = hoehe;

    const schmal = breite < 768 || breite <= hoehe;
    const maxDpr = schmal ? 1.5 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    renderer.setPixelRatio(dpr);
    renderer.setSize(breite, hoehe, false);
    richteComposerEin(breite, hoehe, dpr);
    schmutzig = true;
  };

  const resize = (): void => {
    if (entsorgt) return;
    passeGroesseAn();
    zeichneEinmal();
  };

  const setProgress = (p: number): void => {
    if (entsorgt) return;
    const neu = Number.isFinite(p) ? clamp(p, 0, 1) : 0;
    fortschritt = neu;
    schmutzig = true;
    if (!aktiv) {
      zeichneEinmal();
    }
  };

  const setPointer = (x: number, y: number): void => {
    if (entsorgt) return;
    zielPointerX = Number.isFinite(x) ? clamp(x, -1, 1) : 0;
    zielPointerY = Number.isFinite(y) ? clamp(y, -1, 1) : 0;
    if (!aktiv) {
      aktPointerX = zielPointerX;
      aktPointerY = zielPointerY;
      schmutzig = true;
      zeichneEinmal();
    }
  };

  const setActive = (on: boolean): void => {
    if (entsorgt) return;
    const neuAktiv = Boolean(on);
    if (neuAktiv === aktiv) return;
    aktiv = neuAktiv;
    if (aktiv) {
      letzteZeitMs = performance.now();
      if (!rafId) {
        rafId = requestAnimationFrame(takt);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const vorbereiten = async (): Promise<void> => {
    if (entsorgt) return;

    // Alle Render-Objekte sammeln (Lichter bleiben unberührt sichtbar -> keine Doppel-Übersetzung!)
    const renderObjekte: Array<import('three').Object3D> = [];
    const gesehen = new Set<unknown>();
    const vertreter: Array<import('three').Object3D> = [];
    scene.traverse((obj) => {
      const m = (obj as { material?: unknown }).material;
      if (!m) return;
      renderObjekte.push(obj);
      if (!gesehen.has(m)) {
        gesehen.add(m);
        vertreter.push(obj);
      }
    });

    const vorher = fortschritt;
    fortschritt = 0.1;
    aktualisiereLichtStimmung(fortschritt);
    skulptur.aktualisiere(fortschritt, laufZeitSek, istMobil);
    stuecke.aktualisiere(fortschritt, istMobil);
    lupe.aktualisiere(fortschritt, laufZeitSek, istMobil);
    kugeln.aktualisiere(fortschritt, laufZeitSek, reducedMotion, istMobil);
    kameraRig.aktualisiere(fortschritt, aktPointerX, aktPointerY, ansichtBreite, ansichtHoehe);

    // Alle Gruppen kurz sichtbar, aber einzelne Meshes aus -> je Material einzeln kompilieren & Uniforms binden
    const gruppenSicht = [skulptur.gruppe, stuecke.gruppe, lupe.gruppe, kugeln.gruppe].map((g) => {
      const alt = g.visible;
      g.visible = true;
      return [g, alt] as const;
    });
    const objektZustand = renderObjekte.map((o) => {
      const altVis = o.visible;
      const altCull = o.frustumCulled;
      o.visible = false;
      return { o, altVis, altCull };
    });

    // Elternketten eines Vertreters sichtbar schalten, ohne Lichter anzufassen
    const zeigeKette = (o: import('three').Object3D): Array<[import('three').Object3D, boolean]> => {
      const geaendert: Array<[import('three').Object3D, boolean]> = [];
      let cur: import('three').Object3D | null = o.parent;
      while (cur && cur !== scene) {
        if (!cur.visible) {
          geaendert.push([cur, false]);
          cur.visible = true;
        }
        cur = cur.parent;
      }
      return geaendert;
    };

    try {
      for (const o of vertreter) {
        if (entsorgt) return;
        const kette = zeigeKette(o);
        o.visible = true;
        o.frustumCulled = false;

        renderer.setRenderTarget(composerRt);
        const fertig = renderer.compileAsync(o, kameraRig.camera, scene);
        renderer.setRenderTarget(null);
        await fertig;
        if (entsorgt) return;
        await naechsterTakt();

        // Einzeln im 16×16-Viewport zeichnen: bindet Uniforms & Texturen für genau dieses Material
        renderer.setRenderTarget(composerRt);
        renderer.setViewport(0, 0, 16, 16);
        renderer.render(scene, kameraRig.camera);
        renderer.setRenderTarget(null);

        o.visible = false;
        for (const [el, alt] of kette) el.visible = alt;
        await naechsterTakt();
      }
    } finally {
      for (const { o, altVis, altCull } of objektZustand) {
        o.visible = altVis;
        o.frustumCulled = altCull;
      }
      for (const [g, alt] of gruppenSicht) g.visible = alt;
    }

    // 2. Schlüsselszenen im 64×64-Viewport vorab zeichnen; am Desktop zusätzlich p = 0.25
    // (Übergang in Szene 2) einmal über den Composer, damit ab dem 1. Bild alles unter 70 ms bleibt
    const zeigeWarm = (p: number): void => {
      fortschritt = p;
      if (nutzeComposer && p === 0.25) {
        zeichneEinmal();
        return;
      }
      aktualisiereLichtStimmung(p);
      skulptur.aktualisiere(p, laufZeitSek, istMobil);
      stuecke.aktualisiere(p, istMobil);
      lupe.aktualisiere(p, laufZeitSek, istMobil);
      kugeln.aktualisiere(p, laufZeitSek, reducedMotion, istMobil);
      kameraRig.aktualisiere(p, aktPointerX, aktPointerY, ansichtBreite, ansichtHoehe);
      renderer.setRenderTarget(composerRt);
      renderer.setViewport(0, 0, 64, 64);
      renderer.render(scene, kameraRig.camera);
    };

    for (const p of [0.1, 0.25, 0.32, 0.4, 0.5, 0.66, 0.72, 0.78, 0.85]) {
      if (entsorgt) return;
      zeigeWarm(p);
      await naechsterTakt();
    }

    renderer.setRenderTarget(null);
    renderer.setViewport(0, 0, ansichtBreite, ansichtHoehe);
    if (entsorgt) return;

    // 3. Ausgangsbild in voller Auflösung zeichnen
    fortschritt = vorher;
    zeichneEinmal();
  };

  const dispose = (): void => {
    if (entsorgt) return;
    entsorgt = true;
    aktiv = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    entsorgeComposer();
    skulptur.dispose();
    stuecke.dispose();
    lupe.dispose();
    kugeln.dispose();
    materialien.dispose();
    renderer.dispose();
    delete telemetrieCanvas.__rendererInfo;
    delete telemetrieCanvas.__bahnModus;
  };

  // Nur Größe & Composer einrichten – kein synchrones Zeichnen vor vorbereiten()
  passeGroesseAn();
  await naechsterTakt();

  return {
    setProgress,
    setPointer,
    resize,
    setActive,
    vorbereiten,
    dispose,
  };
}
