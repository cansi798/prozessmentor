import {
  CanvasTexture,
  Color,
  CubeReflectionMapping,
  CubeTexture,
  DataTexture,
  DataUtils,
  FrontSide,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  Texture,
} from 'three';
import { erstelleZufall, FARBEN, naechsterTakt } from './mathe';

export interface KugelMaterialUniforms {
  uKugelGlut: { value: number };
}

export interface BahnMaterialien {
  envMap: Texture;
  lack: MeshPhysicalMaterial;
  sockelLack: MeshPhysicalMaterial;
  messing: MeshStandardMaterial;
  messingDunkel: MeshStandardMaterial;
  elfenbein: MeshStandardMaterial;
  stuetze: MeshPhysicalMaterial;
  boden: MeshStandardMaterial;
  kugelHero: MeshPhysicalMaterial;
  kugelHeroUniforms: KugelMaterialUniforms;
  kugelKette: MeshPhysicalMaterial;
  kugelKetteUniforms: KugelMaterialUniforms;
  erstelleKugelMaterial: () => { mat: MeshPhysicalMaterial; uniforms: KugelMaterialUniforms };
  bruchInnen: MeshPhysicalMaterial;
  bruchGlut: MeshPhysicalMaterial;
  reliefPlatte: MeshPhysicalMaterial;
  reliefSymbol: MeshPhysicalMaterial;
  lupeGlas: MeshPhysicalMaterial;
  glowTextur: Texture;
  coronaGlowTextur: Texture;
  funkenTextur: Texture;
  dispose: () => void;
}

function erstelleCanvas(breite: number, hoehe: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = breite;
  c.height = hoehe;
  const ctx = c.getContext('2d');
  if (!ctx) {
    throw new Error('2D-Canvas-Kontext für prozedurale Texturen fehlt.');
  }
  return [c, ctx];
}

/**
 * Prozedurale, nahtlos weiche HDR-Studio-Environment-Map (FloatType Equirectangular -> PMREM).
 * Keine harten Box-Kanten, keine T-Reflexe, keine harte Horizontlinie auf polierten Kugeln!
 * Orientiert an der Lichtführung von handwerk-offen.webp und schritt-3.webp:
 * - Tiefdunkler Studio-Raum für satte dunkle Kanten auf Gold und fast schwarzem Petrol-Lack
 * - Ein kleiner scharfer Glanzpunkt (Softbox-Highlight)
 * - Weiche goldwarme Lichtstreifen für Messing-Rundstäbe
 * - Schmaler, präziser Petrol-Rim-Streifen für scharfe Lack-Glanzkanten
 */
/**
 * Analytische HDR-Studio-PMREM-Cubemap (HalfFloat, vorgefilterte Mip-Stufen 64..2).
 * Spart PMREMGenerator-Shader-Übersetzung und GPU-Faltung komplett ein (~4 ms statt ~400–1000 ms).
 */
async function erstelleStudioEnvMap(): Promise<{
  texture: CubeTexture;
  dispose: () => void;
}> {
  const winkelDiff = (a: number, b: number): number => {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  const gauss = (d: number, sigma: number): number => Math.exp(-(d * d) / (2 * sigma * sigma));

  const baueStufe = async (groesse: number, rauheit: number): Promise<DataTexture[]> => {
    const blur = rauheit * rauheit * 0.92;
    const blur2 = blur * blur;

    // Energieerhaltende Faltung jeder Gauß-Lichtquelle mit der Rauheitskeule
    const sKey = Math.hypot(0.13, blur);
    const eKey = (0.13 * 0.13) / (sKey * sKey);
    const sKern = Math.hypot(0.055, blur);
    const eKern = (0.055 * 0.055) / (sKern * sKern);
    const invKey2 = -1 / (2 * sKey * sKey);
    const invKern2 = -1 / (2 * sKern * sKern);

    const sBandP = Math.hypot(0.52, blur);
    const sBandT = Math.hypot(0.24, blur);
    const eBand = (0.52 * 0.24) / (sBandP * sBandT);

    const sRimP = Math.hypot(0.16, blur);
    const sRimT = Math.hypot(0.46, blur);
    const eRim = (0.16 * 0.46) / (sRimP * sRimT);

    const sSekP = Math.hypot(0.24, blur);
    const sSekT = Math.hypot(0.20, blur);
    const eSek = (0.24 * 0.20) / (sSekP * sSekT);

    const sBodenT = Math.hypot(0.26, blur);
    const eBoden = 0.26 / sBodenT;
    const bodenMod = Math.exp(-2 * blur2);

    const seiten: DataTexture[] = [];
    for (let face = 0; face < 6; face++) {
      const daten = new Uint16Array(groesse * groesse * 4);
      const einsHalf = DataUtils.toHalfFloat(1.0);

      for (let y = 0; y < groesse; y++) {
        const v = ((y + 0.5) / groesse) * 2 - 1;
        for (let x = 0; x < groesse; x++) {
          const u = ((x + 0.5) / groesse) * 2 - 1;
          let dx: number, dy: number, dz: number;
          switch (face) {
            case 0: dx = 1; dy = -v; dz = -u; break;
            case 1: dx = -1; dy = -v; dz = u; break;
            case 2: dx = u; dy = 1; dz = v; break;
            case 3: dx = u; dy = -1; dz = -v; break;
            case 4: dx = u; dy = -v; dz = 1; break;
            default: dx = -u; dy = -v; dz = -1; break;
          }
          const invLen = 1 / Math.hypot(dx, dy, dz);
          dx *= invLen;
          dy *= invLen;
          dz *= invLen;

          // DataTexture hat flipY=false -> equirectUv(dir).y = asin(dy)/PI + 0.5 entspricht theta = -asin(dy)
          const theta = -Math.asin(Math.max(-1, Math.min(1, dy)));
          const cosTheta = Math.max(0.25, Math.cos(theta));
          const phi = Math.atan2(dz, dx);

          const obenFaktor = 0.5 + 0.5 * Math.sin(theta);
          let r = 0.005 + obenFaktor * 0.010;
          let g = 0.016 + obenFaktor * 0.026;
          let b = 0.016 + obenFaktor * 0.024;

          const dKeyPhi = winkelDiff(phi, 0.42) * cosTheta;
          const dKeyTheta = theta - 0.72;
          const d2 = dKeyPhi * dKeyPhi + dKeyTheta * dKeyTheta;
          const keyLicht = Math.exp(d2 * invKey2) * 2.8 * eKey + Math.exp(d2 * invKern2) * 7.5 * eKern;
          r += keyLicht * 1.0;
          g += keyLicht * 0.92;
          b += keyLicht * 0.78;

          const warmBand = gauss(winkelDiff(phi, 1.38), sBandP) * gauss(theta - 0.28, sBandT) * eBand;
          r += warmBand * 2.55;
          g += warmBand * 1.88;
          b += warmBand * 0.96;

          const rim = gauss(winkelDiff(phi, -1.85), sRimP) * gauss(theta - 0.22, sRimT) * eRim;
          r += rim * 0.24;
          g += rim * 0.92;
          b += rim * 0.88;

          const sek = gauss(winkelDiff(phi, -0.78), sSekP) * gauss(theta - 0.18, sSekT) * eSek;
          r += sek * 0.95;
          g += sek * 0.72;
          b += sek * 0.42;

          const schieneReflex =
            gauss(theta + 0.42, sBodenT) * eBoden * (0.45 + 0.55 * bodenMod * Math.cos(phi * 2.0));
          r += schieneReflex * 0.68;
          g += schieneReflex * 0.34;
          b += schieneReflex * 0.08;

          const idx = (y * groesse + x) * 4;
          daten[idx + 0] = DataUtils.toHalfFloat(r);
          daten[idx + 1] = DataUtils.toHalfFloat(g);
          daten[idx + 2] = DataUtils.toHalfFloat(b);
          daten[idx + 3] = einsHalf;
        }
      }

      const tex = new DataTexture(daten, groesse, groesse, RGBAFormat, HalfFloatType);
      tex.needsUpdate = true;
      seiten.push(tex);
      if (groesse >= 64 && face === 2) {
        await naechsterTakt();
      }
    }
    return seiten;
  };

  // Basisstufe 64×64 (lod=0) + 5 Mip-Stufen 32, 16, 8, 4, 2 -> ENVMAP_MAX_LOD = 4
  const maxLod = 4;
  const basisSeiten = await baueStufe(64, 0);
  await naechsterTakt();
  const cube = new CubeTexture(basisSeiten);
  cube.type = HalfFloatType;
  cube.format = RGBAFormat;
  cube.mapping = CubeReflectionMapping;
  cube.minFilter = LinearMipmapLinearFilter;
  cube.magFilter = LinearFilter;
  cube.generateMipmaps = false;
  cube.flipY = false;

  const alleSeiten: DataTexture[] = [...basisSeiten];
  const mips: Array<{ image: DataTexture[]; width: number; height: number }> = [];
  for (let lod = 1; lod <= 5; lod++) {
    const gr = 64 >> lod;
    const rauheit = 1 - Math.sqrt(Math.max(0, 1 - Math.min(1, lod / maxLod)));
    const seiten = await baueStufe(gr, rauheit);
    alleSeiten.push(...seiten);
    // Three.js liest mipmaps[j].image[i].image beim Upload und mipmaps[0].width für ENVMAP_SIZE
    mips.push({
      image: seiten,
      width: lod === 1 ? 64 : gr,
      height: lod === 1 ? 64 : gr,
    });
  }

  cube.mipmaps = mips as unknown as CubeTexture['mipmaps'];
  (cube as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true;
  cube.needsUpdate = true;

  return {
    texture: cube,
    dispose: () => {
      cube.dispose();
      for (const t of alleSeiten) t.dispose();
    },
  };
}

/** Gebürstete Metall-Textur (Rauheit + feines Längs-Mikro-Relief für Messing). */
function erstelleGebuersteteTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(256, 256);
  const rand = erstelleZufall(1407);
  ctx.fillStyle = '#484848';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const wert = Math.round(62 + (rand() - 0.5) * 28);
    ctx.fillStyle = `rgb(${wert},${wert},${wert})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 480; i++) {
    const y = Math.floor(rand() * 256);
    const x = Math.floor(rand() * 256);
    const w = 36 + Math.floor(rand() * 150);
    const hell = Math.round(44 + rand() * 72);
    ctx.fillStyle = `rgba(${hell},${hell},${hell},0.34)`;
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

/** Ultrafeine Politur-Mikrostruktur für die goldene Kugel (lässt Rotation subtil spürbar werden). */
function erstelleKugelPoliturTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(256, 128);
  const rand = erstelleZufall(9021);
  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y++) {
    const welle = Math.sin((y / 128) * Math.PI * 10) * 4;
    const v = Math.round(22 + welle + (rand() - 0.5) * 6);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  for (let k = 0; k < 3; k++) {
    const x0 = Math.round((k / 3) * 256 + 22);
    const grad = ctx.createLinearGradient(x0 - 18, 0, x0 + 18, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, 'rgba(56,56,56,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x0 - 18, 0, 36, 128);
  }

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  return tex;
}

/** Feiner Elfenbeinstein mit dezenter mineralischer Maserung (#fbfaf3). */
function erstelleElfenbeinTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(256, 256);
  const rand = erstelleZufall(31415);
  ctx.fillStyle = '#f3efe2';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 65; i++) {
    const y = rand() * 256;
    ctx.strokeStyle = `rgba(186, 176, 152, ${(0.08 + rand() * 0.14).toFixed(3)})`;
    ctx.lineWidth = 0.8 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 32; x <= 256; x += 32) {
      ctx.lineTo(x, y + (rand() - 0.5) * 9);
    }
    ctx.stroke();
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  return tex;
}

/** Radialer Übergang für den spiegelnden Boden: innen dunkel-spiegelnd, am Rand sanft 0 Alpha. */
function erstelleBodenAlphaTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.30, '#cfcfcf');
  grad.addColorStop(0.56, '#444444');
  grad.addColorStop(0.78, '#080808');
  grad.addColorStop(1.0, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new CanvasTexture(canvas);
}

/** Feine Schiefer-Rauheitskarte für den dunklen spiegelnden Boden. */
function erstelleBodenRauheitTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(128, 128);
  const rand = erstelleZufall(7771);
  ctx.fillStyle = '#2a2a2a';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 320; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const r = 1 + rand() * 7;
    const v = Math.round(28 + rand() * 32);
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Weiche radiale Licht-Halo-Textur für Funken, Staub und Bodenreflex. */
function erstelleGlowTextur(kern: number): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 244, 214, 1.0)');
  grad.addColorStop(kern, 'rgba(255, 198, 102, 0.68)');
  grad.addColorStop(0.55, 'rgba(232, 146, 36, 0.20)');
  grad.addColorStop(1.0, 'rgba(232, 146, 36, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Corona-Glow-Textur für reines warmes Gold UM die Kugel herum (kein rotbrauner Hof!):
 * Innen transparent (0 Alpha), damit die tiefen dunklen Reflexionen der Kugel nicht milchig werden.
 */
function erstelleCoronaGlowTextur(): CanvasTexture {
  const [canvas, ctx] = erstelleCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 206, 92, 0.0)');
  grad.addColorStop(0.28, 'rgba(255, 206, 92, 0.0)');
  grad.addColorStop(0.42, 'rgba(255, 208, 96, 0.56)');
  grad.addColorStop(0.66, 'rgba(244, 174, 54, 0.20)');
  grad.addColorStop(1.0, 'rgba(235, 155, 38, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/**
 * Hochrealistisches Bernsteinglas- / Poliertes-Gold-Material (Maßstab: handwerk-offen.webp & schritt-3.webp):
 * - Tiefe dunkle Fresnel-Kanten & dunkle obere Reflexionszone (kein weißer Bullseye-Fleck in der Mitte!)
 * - Warme konzentrierte Bernsteinglut-Kaustik im unteren inneren Kern (wie echtes beleuchtetes Bernsteinglas)
 * - Kleiner, messerscharfer Glanzpunkt oben links
 */
function baueBernsteinGoldMaterial(
  politurTex: Texture,
): { mat: MeshPhysicalMaterial; uniforms: KugelMaterialUniforms } {
  const uniforms: KugelMaterialUniforms = {
    uKugelGlut: { value: 1.0 },
  };

  const mat = new MeshPhysicalMaterial({
    color: '#b86d12',
    metalness: 0.95,
    roughness: 0.08,
    roughnessMap: politurTex,
    bumpMap: politurTex,
    bumpScale: 0.0015,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    emissive: new Color('#000000'),
    emissiveIntensity: 0.0,
    envMapIntensity: 1.25,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uKugelGlut = uniforms.uKugelGlut;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uKugelGlut;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        // Bernsteinglas & poliertes Gold mit Tiefe (Referenz: handwerk-offen.webp / schritt-3.webp)
        vec3 nAns = normalize(normal);
        vec3 vAns = normalize(vViewPosition);
        float ndv = clamp(dot(nAns, vAns), 0.0, 1.0);

        // 1. Tiefe dunkle Fresnel-Kanten & satter dunkler Kontrast in der oberen Kugelschale
        float kantenTiefe = mix(0.18, 1.0, smoothstep(0.0, 0.58, ndv));
        float obenTiefe = mix(0.54, 1.02, clamp(-nAns.y * 0.5 + 0.5, 0.0, 1.0));
        outgoingLight *= kantenTiefe * obenTiefe;

        // 2. Satte Bernsteinglas-Kaustik im unteren inneren Kern (wie handwerk-offen.webp -> kein blasses Weiß!)
        // Bewusst ohne Blauanteil im Haupt-Bernstein, damit ACES die Goldsättigung voll bewahrt!
        vec3 kaustikZentrum = normalize(vec3(0.04, -0.54, 0.84));
        float kaustikN = clamp(dot(nAns, kaustikZentrum), 0.0, 1.0);
        float tiefGlut = pow(ndv, 1.50) * clamp(-nAns.y * 0.72 + 0.42, 0.0, 1.0);
        float kernFeuer = pow(kaustikN, 8.5) * smoothstep(0.16, 0.74, ndv);

        vec3 orangeBraun = vec3(0.42, 0.11, 0.005);
        vec3 sattGold = vec3(0.98, 0.40, 0.012);
        vec3 kernLicht = vec3(1.0, 0.82, 0.28);

        vec3 glut = orangeBraun * tiefGlut * 0.55
                  + sattGold * pow(kaustikN, 2.8) * smoothstep(0.08, 0.62, ndv) * 0.78
                  + kernLicht * kernFeuer * 0.68;
        outgoingLight += glut * uKugelGlut;

        // 3. Kleiner, messerscharfer Glanzpunkt oben links (Softbox-Spitzlicht wie in handwerk-offen.webp)
        vec3 spitzDir = normalize(vec3(-0.34, 0.62, 0.71));
        vec3 halbVek = normalize(spitzDir + vAns);
        float spitz = pow(clamp(dot(nAns, halbVek), 0.0, 1.0), 170.0);
        outgoingLight += vec3(1.0, 0.94, 0.78) * spitz * (0.95 + 0.35 * uKugelGlut);

        // 4. Feine warme Gold-Brechungskontur ganz am unteren Rand
        float unterRim = pow(1.0 - ndv, 3.0) * smoothstep(-0.20, -0.78, nAns.y);
        outgoingLight += vec3(1.0, 0.62, 0.10) * unterRim * uKugelGlut * 0.52;

        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'bernstein-gold-kugel-v3';

  return { mat, uniforms };
}

export async function erstelleMaterialien(): Promise<BahnMaterialien> {
  const studioEnv = await erstelleStudioEnvMap();
  await naechsterTakt();
  const gebuerstetTex = erstelleGebuersteteTextur();
  const kugelPoliturTex = erstelleKugelPoliturTextur();
  const elfenbeinTex = erstelleElfenbeinTextur();
  const bodenAlphaTex = erstelleBodenAlphaTextur();
  const bodenRauheitTex = erstelleBodenRauheitTextur();
  const glowTextur = erstelleGlowTextur(0.22);
  const coronaGlowTextur = erstelleCoronaGlowTextur();
  const funkenTextur = erstelleGlowTextur(0.36);
  await naechsterTakt();

  // Tiefes, fast schwarzes Petrol mit scharfen Glanzkanten (wie Podeste in handwerk-offen.webp)
  const lack = new MeshPhysicalMaterial({
    color: '#023532',
    metalness: 0.18,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.035,
    reflectivity: 0.98,
    envMapIntensity: 1.15,
  });

  // Tiefdunkler seidenmatter Petrol-Lack für den Sockel
  const sockelLack = new MeshPhysicalMaterial({
    color: '#032b29',
    metalness: 0.14,
    roughness: 0.24,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    reflectivity: 0.72,
    envMapIntensity: 0.75,
  });

  // Gebürstetes Messing: teilt sich das Shader-Programm mit messingDunkel (spart 2 Physical-Shader)
  const messing = new MeshStandardMaterial({
    color: '#dfb560',
    metalness: 0.96,
    roughness: 0.20,
    roughnessMap: gebuerstetTex,
    bumpMap: gebuerstetTex,
    bumpScale: 0.004,
    envMapIntensity: 1.48,
  });

  // Etwas dunkleres gebürstetes Messing für Querstege, Halterungen & Sockelring
  const messingDunkel = new MeshStandardMaterial({
    color: '#b88f42',
    metalness: 0.92,
    roughness: 0.28,
    roughnessMap: gebuerstetTex,
    bumpMap: gebuerstetTex,
    bumpScale: 0.0015,
    envMapIntensity: 1.22,
  });

  // Elfenbeinstein für den runden Museumssockel
  const elfenbein = new MeshStandardMaterial({
    color: '#dcd6c4',
    map: elfenbeinTex,
    metalness: 0.02,
    roughness: 0.50,
    envMapIntensity: 0.55,
  });

  // Feine dunkle Museumstützen
  const stuetze = new MeshPhysicalMaterial({
    color: '#1b2b29',
    metalness: 0.82,
    roughness: 0.32,
    clearcoat: 0.28,
    envMapIntensity: 0.82,
  });

  // Spiegelnder dunkler Boden: tiefes Nachtpetrol, weich in #0c2625 auslaufend
  const boden = new MeshStandardMaterial({
    color: '#051615',
    metalness: 0.08,
    roughness: 0.20,
    roughnessMap: bodenRauheitTex,
    alphaMap: bodenAlphaTex,
    transparent: true,
    envMapIntensity: 0.26,
    depthWrite: false,
  });

  // Polierte Gold-/Bernsteinglas-Hauptkugel & Kugelkette
  const heroPair = baueBernsteinGoldMaterial(kugelPoliturTex);
  const kettePair = baueBernsteinGoldMaterial(kugelPoliturTex);

  // Dunkle innere Bruchfläche (nie flache orange Pappe!)
  const bruchInnen = new MeshPhysicalMaterial({
    color: '#051211',
    metalness: 0.45,
    roughness: 0.48,
    clearcoat: 0.2,
    envMapIntensity: 0.45,
  });

  // Nur die Kanten der Bruchstelle glühen bernsteinfarben auf!
  const bruchGlut = new MeshPhysicalMaterial({
    color: '#2a1b08',
    metalness: 0.72,
    roughness: 0.26,
    emissive: new Color('#ff8e1a'),
    emissiveIntensity: 0.0,
    clearcoat: 0.35,
    envMapIntensity: 0.75,
  });

  // Tiefdunkle eingelassene Relief-Trägerplatte auf den 3 Schienenstücken
  const reliefPlatte = new MeshPhysicalMaterial({
    color: '#031d1b',
    metalness: 0.18,
    roughness: 0.26,
    clearcoat: 0.85,
    clearcoatRoughness: 0.10,
    envMapIntensity: 0.65,
  });

  // Flaches, gut lesbares Relief-Symbol in warmem Elfenbein-Messing
  const reliefSymbol = new MeshPhysicalMaterial({
    color: '#f2e8cf',
    metalness: 0.48,
    roughness: 0.22,
    clearcoat: 0.48,
    clearcoatRoughness: 0.14,
    emissive: new Color('#e8b256'),
    emissiveIntensity: 0.22,
    envMapIntensity: 0.92,
  });

  // Kristallklare Glaslinse der Lupe (FrontSide teilt Programm mit lack)
  const lupeGlas = new MeshPhysicalMaterial({
    color: '#d8ecea',
    metalness: 0.04,
    roughness: 0.07,
    clearcoat: 0.75,
    clearcoatRoughness: 0.08,
    reflectivity: 0.85,
    ior: 1.48,
    transparent: true,
    opacity: 0.18,
    envMapIntensity: 1.05,
    depthWrite: false,
    side: FrontSide,
  });

  const alleTexturen = [
    gebuerstetTex,
    kugelPoliturTex,
    elfenbeinTex,
    bodenAlphaTex,
    bodenRauheitTex,
    glowTextur,
    coronaGlowTextur,
    funkenTextur,
  ];
  const alleMaterialien: Array<MeshPhysicalMaterial | MeshStandardMaterial> = [
    lack,
    sockelLack,
    messing,
    messingDunkel,
    elfenbein,
    stuetze,
    boden,
    heroPair.mat,
    kettePair.mat,
    bruchInnen,
    bruchGlut,
    reliefPlatte,
    reliefSymbol,
    lupeGlas,
  ];

  const erstelleKugelMaterial = (): { mat: MeshPhysicalMaterial; uniforms: KugelMaterialUniforms } => {
    const paar = baueBernsteinGoldMaterial(kugelPoliturTex);
    paar.mat.transparent = true;
    alleMaterialien.push(paar.mat);
    return paar;
  };

  void FARBEN;

  return {
    envMap: studioEnv.texture,
    lack,
    sockelLack,
    messing,
    messingDunkel,
    elfenbein,
    stuetze,
    boden,
    kugelHero: heroPair.mat,
    kugelHeroUniforms: heroPair.uniforms,
    kugelKette: kettePair.mat,
    kugelKetteUniforms: kettePair.uniforms,
    erstelleKugelMaterial,
    bruchInnen,
    bruchGlut,
    reliefPlatte,
    reliefSymbol,
    lupeGlas,
    glowTextur,
    coronaGlowTextur,
    funkenTextur,
    dispose: () => {
      studioEnv.dispose();
      for (const t of alleTexturen) t.dispose();
      for (const m of alleMaterialien) m.dispose();
    },
  };
}
