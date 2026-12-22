import {
  ACESFilmicToneMapping,
  BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Material,
  Mesh,
  PCFShadowMap,
  Scene,
  Texture,
  WebGLRenderer,
} from 'three';
import { createCameraRig } from './camera';
import { createFigures } from './figures';
import { createIsland } from './island';
import { clamp, getNightFactor, lerp, smoothstep } from './palette';
import { createCircularPath } from './path';
import { createSalon } from './salon';

export interface StoryScene {
  setProgress(p: number): void;
  setPointer(x: number, y: number): void;
  resize(): void;
  setActive(on: boolean): void;
  dispose(): void;
}

export function createStoryScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; onReady?: () => void },
): StoryScene {
  const reducedMotion = Boolean(opts.reducedMotion);

  // WebGL-Fähigkeit prüfen und bei Bedarf sauber abbrechen
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    throw new Error(
      `WebGL wird nicht unterstützt: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (!renderer.getContext()) {
    renderer.dispose();
    throw new Error('WebGL-Kontext konnte nicht erstellt werden.');
  }

  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new Scene();

  // Beleuchtung: 1 schattenwerfendes Richtungslicht + Umgebungslicht (+ max. 3 Punktlichter in Objekten)
  const hemiLight = new HemisphereLight('#fbfaf3', '#b8aa90', 1.15);
  scene.add(hemiLight);

  const sunLight = new DirectionalLight('#fff6e5', 2.1);
  sunLight.position.set(7.5, 11.5, 6.2);
  sunLight.castShadow = true;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 28;
  const shadowExtent = 6.4;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  // Diorama-Komponenten aufbauen
  const island = createIsland();
  const salon = createSalon();
  const pathRig = createCircularPath(salon.doorStepWorld);
  const figures = createFigures(pathRig, salon.doorInsideWorld);
  const cameraRig = createCameraRig();

  scene.add(island.group);
  scene.add(salon.group);
  scene.add(pathRig.group);
  scene.add(figures.group);

  // Farbziele für Lichtstimmungen
  const daySunColor = new Color('#fff5e2');
  const nightSunColor = new Color('#6d928f');
  const morningSunColor = new Color('#ffe7bf');

  const daySkyColor = new Color('#fbfaf3');
  const nightSkyColor = new Color('#1c3f3d');
  const dayGroundColor = new Color('#b8aa90');
  const nightGroundColor = new Color('#0c2625');
  const tmpColor = new Color();

  // Zustandsvariablen
  let targetP = 0;
  let currentP = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let currentPointerX = 0;
  let currentPointerY = 0;
  let viewWidth = 1;
  let viewHeight = 1;
  let active = !reducedMotion;
  let disposed = false;
  let rafId = 0;
  let lastTimeMs = performance.now();
  let elapsedSec = 0;

  function applyShadowSize(isMobile: boolean): void {
    const size = isMobile ? 1024 : 2048;
    if (sunLight.shadow.mapSize.width !== size) {
      sunLight.shadow.mapSize.set(size, size);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
  }

  function resize(): void {
    if (disposed) return;
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    viewWidth = w;
    viewHeight = h;

    const isMobile = w < 768;
    const maxDpr = isMobile ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    applyShadowSize(isMobile);

    cameraRig.update(
      currentP,
      currentPointerX,
      currentPointerY,
      viewWidth,
      viewHeight,
      reducedMotion,
    );
    if (reducedMotion) {
      renderFrame(currentP, 0);
    }
  }

  function updateAtmosphere(p: number): void {
    const night = getNightFactor(p);
    const morningMix = smoothstep(0.79, 0.9, p);

    // Sonne wandert sanft von Mittag (Wunsch) -> Abend/Mond (Konflikt..Plan) -> Morgen (Ergebnis)
    const sunX = lerp(7.5, -5.8, morningMix);
    const sunY = lerp(lerp(11.5, 9.2, night), 8.6, morningMix);
    const sunZ = lerp(6.2, 6.8, morningMix);
    sunLight.position.set(sunX, sunY, sunZ);

    tmpColor.copy(daySunColor).lerp(morningSunColor, morningMix);
    sunLight.color.copy(tmpColor).lerp(nightSunColor, night);
    sunLight.intensity = lerp(2.15, 0.52, night);

    hemiLight.color.copy(daySkyColor).lerp(nightSkyColor, night);
    hemiLight.groundColor.copy(dayGroundColor).lerp(nightGroundColor, night);
    hemiLight.intensity = lerp(1.18, 0.58, night);

    // Ladenbeleuchtung & offene Tür
    const dayOpenness = (1 - smoothstep(0.16, 0.22, p)) * 0.65;
    const morningOpenness = smoothstep(0.80, 0.86, p);
    const salonOpenness = Math.max(dayOpenness, morningOpenness);
    const doorOpen = smoothstep(0.81, 0.89, p);

    salon.update(salonOpenness, doorOpen, elapsedSec);
    island.update(night, elapsedSec);
  }

  function renderFrame(p: number, timeSec: number): void {
    if (disposed) return;
    updateAtmosphere(p);
    pathRig.update(p, timeSec);
    figures.update(p, timeSec, reducedMotion);
    cameraRig.update(
      p,
      currentPointerX,
      currentPointerY,
      viewWidth,
      viewHeight,
      reducedMotion,
    );
    renderer.render(scene, cameraRig.camera);
  }

  function tick(nowMs: number): void {
    if (disposed || !active || reducedMotion) return;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
    lastTimeMs = nowMs;
    elapsedSec += dt;

    // Weiche Dämpfung für Scroll-Fortschritt und Parallaxe
    const damp = 1 - Math.exp(-8.5 * dt);
    currentP += (targetP - currentP) * damp;
    if (Math.abs(targetP - currentP) < 0.0001) currentP = targetP;

    const pDamp = 1 - Math.exp(-7.0 * dt);
    currentPointerX += (targetPointerX - currentPointerX) * pDamp;
    currentPointerY += (targetPointerY - currentPointerY) * pDamp;

    renderFrame(currentP, elapsedSec);
    rafId = window.requestAnimationFrame(tick);
  }

  // Initialisierung
  resize();
  renderFrame(currentP, 0);
  opts.onReady?.();

  if (active && !reducedMotion) {
    lastTimeMs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  return {
    setProgress(p: number) {
      if (disposed) return;
      targetP = clamp(Number.isFinite(p) ? p : 0, 0, 1);
      if (reducedMotion) {
        currentP = targetP;
        renderFrame(currentP, 0);
      }
    },
    setPointer(x: number, y: number) {
      if (disposed || reducedMotion) return;
      targetPointerX = clamp(Number.isFinite(x) ? x : 0, -1, 1);
      targetPointerY = clamp(Number.isFinite(y) ? y : 0, -1, 1);
    },
    resize,
    setActive(on: boolean) {
      if (disposed || reducedMotion) return;
      const next = Boolean(on);
      if (next === active) return;
      active = next;
      if (active) {
        lastTimeMs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      active = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }

      const disposedGeometries = new Set<BufferGeometry>();
      const disposedMaterials = new Set<Material>();
      const disposedTextures = new Set<Texture>();

      scene.traverse((obj) => {
        if (obj instanceof InstancedMesh) {
          if (!disposedGeometries.has(obj.geometry)) {
            disposedGeometries.add(obj.geometry);
            obj.geometry.dispose();
          }
          obj.dispose();
        } else if (obj instanceof Mesh) {
          if (!disposedGeometries.has(obj.geometry)) {
            disposedGeometries.add(obj.geometry);
            obj.geometry.dispose();
          }
        }

        const mat = (obj as Mesh).material;
        if (mat) {
          const mats = Array.isArray(mat) ? mat : [mat];
          for (const m of mats) {
            if (disposedMaterials.has(m)) continue;
            disposedMaterials.add(m);
            const mapTex = (m as unknown as { map?: Texture | null }).map;
            if (mapTex && !disposedTextures.has(mapTex)) {
              disposedTextures.add(mapTex);
              mapTex.dispose();
            }
            m.dispose();
          }
        }
      });

      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
      }
      renderer.dispose();
    },
  };
}
