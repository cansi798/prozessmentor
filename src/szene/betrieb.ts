/** Ein Betrieb als Miniatur: oben das Durcheinander, danach eine gerade Strecke. `lage` steuert alles, die Zeit läuft weiter. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { stationen, gerade, stockend, bremser } from './strecke';

const F = { blau: '#2437e6', tief: '#1622a8', tinte: '#12143f', rosa: '#ffbfd3', pink: '#e23a7c', mint: '#bff0d6', gelb: '#ffdd33', koralle: '#ff5c49', weiss: '#ffffff' };
export interface Lage { /** 0 wirr … 1 gerade */ ordnung: number; /** 0 da … 1 weg, wandert über die Stationen */ raus: number; /** Hinsehen: 0…1 */ blick: number }

const farbe = (c: string) => new THREE.MeshLambertMaterial({ color: c });
const M = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, farbe(v)])) as Record<keyof typeof F, THREE.MeshLambertMaterial>;

function teil(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o;
}
const kasten = (b: number, h: number, t: number, r = 0.06) => new RoundedBoxGeometry(b, h, t, 2, Math.min(r, b / 2.1, h / 2.1, t / 2.1));

/** Sockel in der Form des Zeichens, liegend */
function sockel(art: string): THREE.Mesh {
  const s = new THREE.Shape(), r = 1.18;
  if (art === 'tun') s.absarc(0, 0, r, 0, Math.PI * 2);
  else if (art === 'warten') { s.moveTo(-r * 0.85, -r); s.lineTo(0, -r); s.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(-r * 0.85, r); s.closePath(); }
  else if (art === 'liegen') { s.moveTo(0, r * 1.35); s.lineTo(r * 1.35, -r * 0.95); s.lineTo(-r * 1.35, -r * 0.95); s.closePath(); }
  else { s.moveTo(-r * 1.1, -r * 0.55); s.lineTo(0.1, -r * 0.55); s.lineTo(0.1, -r * 1.1); s.lineTo(r * 1.25, 0); s.lineTo(0.1, r * 1.1); s.lineTo(0.1, r * 0.55); s.lineTo(-r * 1.1, r * 0.55); s.closePath(); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 40 });
  g.rotateX(-Math.PI / 2);
  return teil(g, art === 'tun' ? M.weiss : art === 'warten' ? M.koralle : art === 'liegen' ? M.pink : M.tinte);
}

function ding(art: string): { gruppe: THREE.Group; zeiger?: THREE.Object3D } {
  const g = new THREE.Group(); let zeiger: THREE.Object3D | undefined;
  if (art === 'telefon') {
    const h = teil(kasten(0.72, 1.35, 0.13, 0.12), M.tinte, 0, 0.78); h.add(teil(kasten(0.6, 1.14, 0.04, 0.05), M.mint, 0, 0, 0.07));
    h.add(teil(kasten(0.4, 0.2, 0.05), M.weiss, -0.04, 0.28, 0.1), teil(kasten(0.4, 0.2, 0.05), M.blau, 0.05, 0, 0.1));
    h.rotation.x = -0.14; g.add(h, teil(kasten(0.9, 0.12, 0.5), M.rosa, 0, 0.06));
  } else if (art === 'rechner') {
    g.add(teil(kasten(1.35, 0.1, 0.8), M.mint, 0, 0.62)); for (const x of [-0.58, 0.58]) g.add(teil(kasten(0.1, 0.6, 0.7), M.tinte, x, 0.3));
    const s = teil(kasten(0.86, 0.58, 0.06), M.tinte, 0, 1.02, -0.16); s.add(teil(kasten(0.74, 0.46, 0.03, 0.02), M.weiss, 0, 0, 0.035)); s.rotation.x = -0.16;
    for (let i = 0; i < 3; i++) s.add(teil(kasten(0.5 - i * 0.12, 0.06, 0.02, 0.01), i ? M.pink : M.blau, -0.06 - i * 0.05, 0.12 - i * 0.12, 0.06));
    g.add(s, teil(kasten(0.86, 0.04, 0.42, 0.02), M.tinte, 0, 0.69, 0.14));
  } else if (art === 'bank') {
    g.add(teil(kasten(1.5, 0.16, 0.8), M.koralle, 0, 0.62)); for (const x of [-0.6, 0.6]) g.add(teil(kasten(0.16, 0.56, 0.7), M.tinte, x, 0.28));
    const stiel = teil(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 12), M.rosa, -0.2, 0.78, 0.05); stiel.rotation.z = Math.PI / 2 - 0.12;
    g.add(stiel, teil(kasten(0.2, 0.24, 0.42), M.tinte, 0.2, 0.83, 0.05), teil(new THREE.CylinderGeometry(0.17, 0.15, 0.34, 20), M.mint, -0.52, 0.87, -0.16), teil(kasten(0.1, 1.1, 0.1), M.weiss, 0.62, 1.1, -0.3), teil(kasten(0.6, 0.3, 0.08), M.weiss, 0.36, 1.55, -0.3));
  } else if (art === 'drucker') {
    g.add(teil(kasten(1.2, 0.6, 0.85, 0.1), M.mint, 0, 0.34), teil(kasten(1.0, 0.1, 0.6), M.tinte, 0, 0.68));
    const b = teil(kasten(0.66, 0.85, 0.03, 0.01), M.weiss, 0, 1.05, -0.1); b.rotation.x = -0.2; for (let i = 0; i < 3; i++) b.add(teil(kasten(i === 2 ? 0.22 : 0.42, 0.06, 0.02, 0.01), i === 2 ? M.koralle : M.blau, i === 2 ? 0.1 : 0, 0.24 - i * 0.16, 0.025)); g.add(b);
  } else if (art === 'stapel') {
    let y = 0; const f = [M.weiss, M.rosa, M.weiss, M.mint, M.weiss, M.koralle, M.weiss, M.weiss, M.rosa, M.weiss];
    f.forEach((m, i) => { const h = i % 3 === 0 ? 0.24 : 0.12; const p = teil(kasten(1.0 - (i % 2) * 0.12, h, 0.76, 0.02), m, Math.sin(i * 2.1) * 0.1 + i * 0.012, y + h / 2, Math.cos(i * 1.7) * 0.08); p.rotation.y = Math.sin(i * 3.3) * 0.28; y += h; g.add(p); });
  } else if (art === 'uhr') {
    g.add(teil(new THREE.CylinderGeometry(0.07, 0.07, 1, 12), M.tinte, 0, 0.5), teil(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 24), M.tinte, 0, 0.05));
    const k = new THREE.Group(); k.position.y = 1.25; k.rotation.x = Math.PI / 2 - 0.2; k.add(teil(new THREE.CylinderGeometry(0.6, 0.6, 0.18, 40), M.tinte), teil(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 40), M.weiss, 0, 0.09));
    zeiger = new THREE.Group(); zeiger.position.y = 0.14; zeiger.add(teil(kasten(0.07, 0.04, 0.42, 0.02), M.koralle, 0, 0, -0.18)); k.add(zeiger, teil(kasten(0.08, 0.04, 0.28, 0.02), M.tinte, 0.1, 0.125, 0)); g.add(k);
  } else {
    g.add(teil(kasten(1.2, 0.1, 0.75), M.rosa, -0.1, 0.3), teil(kasten(0.07, 0.8, 0.6), M.rosa, -0.68, 0.7));
    for (const [x, z] of [[-0.45, 0.32], [0.3, 0.32], [-0.45, -0.32], [0.3, -0.32]]) { const r = teil(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), M.weiss, x, 0.14, z); r.rotation.x = Math.PI / 2; g.add(r); }
    for (let i = 0; i < 4; i++) { const p = teil(kasten(0.72, 0.16, 0.58, 0.02), [M.weiss, M.mint, M.weiss, M.koralle][i], -0.08, 0.43 + i * 0.16, 0); p.rotation.y = i * 0.17 - 0.2; g.add(p); }
  }
  return { gruppe: g, zeiger };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const klemm = (v: number) => Math.min(Math.max(v, 0), 1);
const weich = (v: number) => { v = klemm(v); return v * v * (3 - 2 * v); };

export function betrieb(leinwand: HTMLCanvasElement, schilder: HTMLElement[]) {
  const klein = matchMedia('(max-width: 767px)').matches;
  const r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, klein ? 1.75 : 2));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene(), kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  szene.add(new THREE.HemisphereLight('#ffffff', '#a9b2ff', 1.9));
  const sonne = new THREE.DirectionalLight('#ffffff', 1.75); sonne.position.set(-5, 12, 6); sonne.castShadow = true;
  sonne.shadow.mapSize.setScalar(klein ? 1024 : 2048); sonne.shadow.radius = 3; sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.03;
  Object.assign(sonne.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 30 }); szene.add(sonne);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#0b1590', opacity: 0.55 })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; szene.add(boden);

  const orte = stationen.map((s) => {
    const g = new THREE.Group(), kipp = new THREE.Group(), d = ding(s.ding); d.gruppe.position.y = 0.44; d.gruppe.rotation.y = 0.5;
    kipp.add(sockel(s.art), d.gruppe); g.add(kipp); szene.add(g); return { s, g, kipp, zeiger: d.zeiger, d: d.gruppe };
  });

  // Weg: ein Band, das in jedem Bild neu über die Stationen gelegt wird
  const N = klein ? 110 : 180, punkte = stationen.map(() => new THREE.Vector3()), kurve = new THREE.CatmullRomCurve3(punkte, false, 'centripetal');
  const band = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 4 * 3), idx: number[] = [];
  for (let i = 0; i < N; i++) for (const [a, b] of [[0, 1], [1, 2], [3, 0]]) { const p = i * 4; idx.push(p + a, p + b, p + 4 + a, p + b, p + 4 + b, p + 4 + a); }
  band.setAttribute('position', new THREE.BufferAttribute(pos, 3)); band.setIndex(idx);
  const bandMat = M.weiss.clone(); bandMat.side = THREE.DoubleSide; const weg = new THREE.Mesh(band, bandMat); weg.receiveShadow = true; weg.frustumCulled = false; szene.add(weg);

  // Auftrag: gelbe Würfel
  const W = 7, wuerfel = Array.from({ length: W }, () => { const w = teil(kasten(0.62, 0.62, 0.62, 0.09), M.gelb); szene.add(w); return w; });
  // Zettel: liegen herum, fliegen beim Aufräumen davon
  const Z = klein ? 46 : 90, blatt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.015, 0.62), farbe('#ffffff'), Z); blatt.castShadow = blatt.receiveShadow = true; blatt.frustumCulled = false; szene.add(blatt);
  const zufall = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const halte = stationen.filter((s) => !s.bleibt);
  const zettel = Array.from({ length: Z }, (_, i) => { const h = halte[i % halte.length].wirr, a = zufall(i) * 6.28, e = 1.1 + zufall(i + 50) * 2.1;
    blatt.setColorAt(i, new THREE.Color([F.weiss, F.weiss, F.rosa, F.mint][i % 4])); return { x: h[0] + Math.cos(a) * e, z: h[1] + Math.sin(a) * e, dreh: zufall(i + 9) * 6.28, ab: zufall(i + 77) * 0.45, fx: (zufall(i + 5) - 0.3) * 9, fz: (zufall(i + 6) - 0.7) * 9 }; });

  const lage: Lage = { ordnung: 0, raus: 0, blick: 0 };
  let phase = 0.05, breite = 1, hoehe = 1, mausX = 0, mausZ = 0; const v = new THREE.Vector3(), t1 = new THREE.Vector3(), o = new THREE.Object3D();
  const letzte = { station: -1 };

  function groesse() {
    breite = leinwand.clientWidth; hoehe = leinwand.clientHeight; r.setSize(breite, hoehe, false);
  }
  const mitte = new THREE.Vector3();
  function bild(dt: number, zeit: number) {
    const k = weich(lage.ordnung);
    // Kamera: Übersicht über das Durcheinander, dann schräg an die gerade Strecke heran
    const az = mix(0.72, 0.5, k) + mausX * 0.08, hoch = mix(0.74, 0.62, k); mitte.set(0, mix(0.95, 0.8, k), 0);
    kamera.position.set(Math.sin(az) * Math.cos(hoch) * 30, Math.sin(hoch) * 30, Math.cos(az) * Math.cos(hoch) * 30).add(mitte); kamera.lookAt(mitte);
    const hochkant = breite < hoehe * 1.25; const sicht = hochkant ? mix(18, 15.6, k) : mix(16.4, 15.2, k), hoehenSicht = mix(11.6, 9.2, k);
    let b = sicht / 2, h = b * hoehe / breite; if (h < hoehenSicht / 2) { h = hoehenSicht / 2; b = h * breite / hoehe; }
    kamera.left = -b; kamera.right = b; kamera.top = h; kamera.bottom = -h; kamera.updateProjectionMatrix();

    orte.forEach((ort, i) => {
      const { s, g, kipp } = ort, x = mix(s.wirr[0], gerade[i][0], k), z = mix(s.wirr[1], gerade[i][1], k);
      g.position.set(x, 0, z); punkte[i].set(x, 0.62, z);
      g.rotation.y = mix(zufall(i + 31) * 0.8 - 0.4, 0, k) + (s.art === 'weg' ? -1.57 : 0);
      if (!s.bleibt) {
        const reihe = bremser.indexOf(i), a = klemm(lage.raus * 2.1 - reihe * 0.24);
        // Erst ein Satz nach oben, dann kippt die Station weg und fällt durch den Boden
        const sprung = Math.sin(klemm(a * 2) * Math.PI) * 1.1; kipp.position.y = sprung - weich((a - 0.35) / 0.65) * 5.2; kipp.rotation.z = weich((a - 0.25) / 0.75) * (i % 2 ? 1.5 : -1.5);
        const sc = 1 - weich((a - 0.6) / 0.4); kipp.scale.setScalar(Math.max(sc, 0.001)); g.visible = sc > 0.01;
        if (lage.blick && a === 0) { const p = Math.max(0, Math.sin(lage.blick * 9 - reihe * 0.9)); kipp.position.y += p * 0.42; }
        if (ort.zeiger) ort.zeiger.rotation.y = -zeit * 2.6;
      } else { const p = Math.max(0, Math.sin(klemm((lage.ordnung - 0.75) * 4) * Math.PI)); ort.d.scale.set(1 + p * 0.1, 1 - p * 0.16, 1 + p * 0.1); }
    });
    kurve.updateArcLengths();
    // Band
    for (let i = 0; i <= N; i++) { const u = i / N; kurve.getPoint(u, v); kurve.getTangent(u, t1); const l = Math.hypot(t1.x, t1.z) || 1, nx = (-t1.z / l) * 0.42, nz = (t1.x / l) * 0.42, j = i * 12;
      pos.set([v.x - nx, 0.5, v.z - nz, v.x + nx, 0.5, v.z + nz, v.x + nx, 0.42, v.z + nz, v.x - nx, 0.42, v.z - nz], j); }
    band.attributes.position.needsUpdate = true; band.computeVertexNormals();

    // Würfel: heute stockend, danach gleichmäßig
    phase += dt * mix(0.05, 0.16, k);
    let davor = 2; const reihe = wuerfel.map((w, i) => ({ w, p: (phase + i / W) % 1 })).sort((a, b2) => b2.p - a.p);
    reihe.forEach(({ w, p }, n) => {
      const u0 = mix(stockend(p), p, k), u = Math.max(Math.min(u0, davor - 0.052), 0); davor = u; kurve.getPoint(u, v); kurve.getTangent(u, t1);
      const rand = weich(Math.min(p, 1 - p) * 18), hopp = Math.abs(Math.sin(u * 8 * Math.PI)) * mix(0.16, 0.05, k);
      // Auf einer Station steht der Auftrag vor dem Gerät, nicht darin
      const naehe = 1 - Math.min(Math.abs(u * 8 - Math.round(u * 8)) * 3.2, 1), l = Math.hypot(t1.x, t1.z) || 1;
      w.position.set(v.x + (-t1.z / l) * 0, 0.84 + hopp, v.z + naehe * 0.95 * 1); w.position.x += naehe * 0.42; w.rotation.y = Math.atan2(t1.x, t1.z); w.scale.setScalar(Math.max(rand, 0.001));
      if (n === 0) letzte.station = Math.round(u * 8);
    });
    // Zettel
    for (let i = 0; i < Z; i++) { const q = zettel[i], a = weich((lage.raus * 1.45 - q.ab)), flug = a * 1;
      o.position.set(q.x + q.fx * flug, 0.03 + (i % 5) * 0.012 + Math.sin(flug * 1.57) * 9, q.z + q.fz * flug); o.rotation.set(flug * (3 + q.ab * 9), q.dreh + flug * 5, flug * 4); o.scale.setScalar(flug > 0.985 ? 0.0001 : 1 - flug * 0.25); o.updateMatrix(); blatt.setMatrixAt(i, o.matrix); }
    blatt.instanceMatrix.needsUpdate = true; blatt.visible = lage.raus < 1;
    r.render(szene, kamera);

    schilder.forEach((el, i) => { const s = stationen[i], g = orte[i]; v.set(g.g.position.x, 2.62 + (s.bleibt ? 0 : Math.min(g.kipp.position.y, 0.5)), g.g.position.z).project(kamera);
      // Am Handy: heute nur die Bremser beschriften, danach nur, was bleibt
      const zeigen = s.bleibt ? (klein ? (lage.ordnung - 0.5) * 2 : 1) : 1 - klemm(lage.raus * 2.1 - bremser.indexOf(i) * 0.24) * 4;
      el.style.opacity = String(klemm(zeigen)); el.style.transform = `translate(${((v.x + 1) / 2 * breite).toFixed(1)}px,${((1 - v.y) / 2 * hoehe).toFixed(1)}px) translate(-50%,-100%)`; });
  }
  groesse();
  return { lage, bild, groesse, maus: (x: number, z: number) => { mausX += (x - mausX) * 0.06; mausZ = z; }, warm: () => r.compileAsync(szene, kamera), weg: () => r.dispose() };
}
