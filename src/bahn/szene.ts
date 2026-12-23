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
 * Reine Funktion von p in [0, 1]; wirft einen Error, wenn WebGL nicht verfügbar ist.
 */
export function createBahn(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; onReady?: () => void },
): Bahn {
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

  const scene = new Scene();
  scene.background = hintergrundDirekt;

  const materialien = erstelleMaterialien(renderer);
  scene.environment = materialien.envMap;
  scene.environmentIntensity = 0.85;

  // Studio-Beleuchtung im Stil von handwerk-offen.webp & schritt-3.webp:
  // Dunkler Raum, warmes Messing-Streiflicht, präzise schmale Petrol-Glanzkanten, kein Überstrahlen!
  const hemiLicht = new HemisphereLight('#bfd8d5', '#04100f', 0.42);
  scene.add(hemiLicht);

  const streifLicht = new DirectionalLight('#ffdfa6', 1.85);
  streifLicht.position.set(7.2, 9.2, 6.4);
  streifLicht.castShadow = true;
  streifLicht.shadow.mapSize.set(1024, 1024);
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
  const skulptur = erstelleSkulptur(materialien);
  const stuecke = erstelleReparaturStuecke(materialien);
  const lupe = erstelleLupe(materialien);
  const kugeln = erstelleKugeln(materialien);

  scene.add(skulptur.gruppe, stuecke.gruppe, lupe.gruppe, kugeln.gruppe);

  let composer: EffectComposer | null = null;
  let composerRt: WebGLRenderTarget | null = null;
  let bloomPass: UnrealBloomPass | null = null;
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
      const outputPass = new OutputPass();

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
      zeichneEinmal();
    }
  };

  const resize = (): void => {
    if (entsorgt) return;
    const rect = canvas.getBoundingClientRect();
    const breite = Math.max(1, Math.round(rect.width || canvas.clientWidth || window.innerWidth || 1));
    const hoehe = Math.max(1, Math.round(rect.height || canvas.clientHeight || window.innerHeight || 1));
    ansichtBreite = breite;
    ansichtHoehe = hoehe;

    const schmal = breite < 768 || breite <= hoehe;
    const maxDpr = schmal ? 1.75 : 2.0;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    renderer.setPixelRatio(dpr);
    renderer.setSize(breite, hoehe, false);
    richteComposerEin(breite, hoehe, dpr);

    schmutzig = true;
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
    renderer.setRenderTarget(composerRt);
    const fertig = renderer.compileAsync(scene, kameraRig.camera);
    renderer.setRenderTarget(null);
    await fertig;
    const vorher = fortschritt;
    for (const p of [0.1, 0.25, 0.3, 0.35, 0.5, 0.62, 0.66, 0.68, 0.72, 0.74, 0.78, 0.85, 0.92, 1]) {
      if (entsorgt) return;
      fortschritt = p;
      zeichneEinmal();
      // Zwischen den Bildern Luft lassen, damit die Seite bedienbar bleibt
      await new Promise((weiter) => setTimeout(weiter));
    }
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

  resize();

  return {
    setProgress,
    setPointer,
    resize,
    setActive,
    vorbereiten,
    dispose,
  };
}
