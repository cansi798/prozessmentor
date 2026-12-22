import {
  CanvasTexture,
  Color,
  DataTexture,
  MeshBasicMaterial,
  Mesh,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  SRGBColorSpace,
  Texture,
  UnsignedByteType,
  WebGLRenderer,
} from 'three';
import { COLORS, clamp } from './palette';

/** Erzeugt eine prozedurale Holzmaserungs-Textur ohne Text für den runden Sockelrand */
export function createWoodGrainTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = COLORS.woodLight;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Feine horizontale Jahresringe & leichte Farbnuancen
    for (let y = 0; y < canvas.height; y += 2) {
      const wave = Math.sin(y * 0.22) * 0.5 + Math.sin(y * 0.07) * 0.5;
      const alpha = 0.04 + Math.abs(wave) * 0.07;
      ctx.fillStyle = wave > 0 ? `rgba(105, 78, 56, ${alpha})` : `rgba(251, 250, 243, ${alpha * 0.7})`;
      ctx.fillRect(0, y, canvas.width, 1.5);
    }

    // Feine längliche Faserstreifen entlang des Umfangs
    for (let i = 0; i < 90; i++) {
      const x = ((i * 73) % 512);
      const y = ((i * 29) % 120) + 2;
      const len = 36 + (i % 5) * 18;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(105, 78, 56, 0.08)' : 'rgba(181, 146, 103, 0.1)';
      ctx.fillRect(x, y, len, 1.2);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Erzeugt eine prozedurale Spiralstreifen-Textur ohne Text für die Barbierstange */
export function createBarberPoleTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = COLORS.petrol;
    // Schräge Bänder über Kachelgrenzen hinweg
    for (let offset = -128; offset < 256; offset += 42) {
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + 18, 0);
      ctx.lineTo(offset + 18 + 128, 128);
      ctx.lineTo(offset + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Erzeugt einen weichen radialen Lichthof für Laternen- und Fenster-Sprites */
export function createSoftGlowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 223, 164, 0.95)');
    grad.addColorStop(0.28, 'rgba(255, 196, 107, 0.55)');
    grad.addColorStop(0.65, 'rgba(255, 196, 107, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 196, 107, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** Erzeugt eine rein radiale, weiche Schatten-Textur ohne Text */
export function createSoftShadowTexture(): DataTexture {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const alpha = Math.pow(clamp(1 - dist, 0, 1), 2.1);
      const idx = (y * size + x) * 4;
      data[idx] = 19;
      data[idx + 1] = 46;
      data[idx + 2] = 45;
      data[idx + 3] = Math.round(alpha * 62);
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.needsUpdate = true;
  return tex;
}

/** Erzeugt eine kompakte prozedurale Studio-Environment-Map per PMREMGenerator */
export function createStudioEnvironment(renderer: WebGLRenderer): Texture {
  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new Scene();
  envScene.background = new Color('#dcd8c9');

  const panelGeo = new PlaneGeometry(12, 12);
  const topMat = new MeshBasicMaterial({ color: '#fbfaf3' });
  const warmMat = new MeshBasicMaterial({ color: '#ffe5bd' });
  const coolMat = new MeshBasicMaterial({ color: '#9ab9b4' });
  const groundMat = new MeshBasicMaterial({ color: '#5f6f6a' });

  const topPanel = new Mesh(panelGeo, topMat);
  topPanel.position.set(0, 6, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  const warmPanel = new Mesh(panelGeo, warmMat);
  warmPanel.position.set(6, 2, 4);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const coolPanel = new Mesh(panelGeo, coolMat);
  coolPanel.position.set(-6, 2.5, -3);
  coolPanel.lookAt(0, 0, 0);
  envScene.add(coolPanel);

  const groundPanel = new Mesh(panelGeo, groundMat);
  groundPanel.position.set(0, -6, 0);
  groundPanel.rotation.x = -Math.PI / 2;
  envScene.add(groundPanel);

  const renderTarget = pmrem.fromScene(envScene, 0.04);

  panelGeo.dispose();
  topMat.dispose();
  warmMat.dispose();
  coolMat.dispose();
  groundMat.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}
