import { PerspectiveCamera, Vector3 } from 'three';
import {
  clamp,
  easeInOutCubic,
  inverseLerp,
  lerp,
  smootherstep,
  smoothstep,
} from './mathe';
import {
  ENDBILD_KAMERA_POS,
  KUGEL_RADIUS_BAHN,
  kugelPositionAufBahn,
  LUECKE_ENDE,
  LUECKE_START,
  sampleBahn,
  SKULPTUR_MITTE_Y,
} from './pfad';

export interface KameraRig {
  camera: PerspectiveCamera;
  aktualisiere: (
    p: number,
    pointerX: number,
    pointerY: number,
    breite: number,
    hoehe: number,
  ) => void;
}

/**
 * Film-Kamera für alle 5 Szenen mit streng eingehaltenen Ruhezonen über camera.setViewOffset:
 * - Querformat (1440×900): Motiv stets bei x >= 47 % (nie hinter dem 2. Knopf), Lupe unter Kopfzeile (y >= 12 %)
 * - Hochformat (390×844): oben 0–37 % frei hinter Text, Lupe unter y 38 %, Motiv im Band y 37–75 %
 * - Szene 2: Seitliche Frontalansicht auf Schienenhöhe (links -> Lücke -> rechts, wie handwerk-offen.webp)
 * - Endbild (p = 1): Exakte frontale Anamorphose-Achse (0, SKULPTUR_MITTE_Y, 20)
 */
export function erstelleKameraRig(): KameraRig {
  const camera = new PerspectiveCamera(34, 16 / 10, 0.15, 75);

  const bruchA = sampleBahn(LUECKE_START).pos.clone();
  const bruchB = sampleBahn(LUECKE_ENDE).pos.clone();
  const lueckeMitte = new Vector3().addVectors(bruchA, bruchB).multiplyScalar(0.5);
  const kroneMitte = sampleBahn((LUECKE_START + LUECKE_ENDE) * 0.5).pos.clone();

  const posS1 = new Vector3();
  const zielS1 = new Vector3();
  const posS2 = new Vector3();
  const zielS2 = new Vector3();
  const posS3 = new Vector3();
  const zielS3 = new Vector3();
  const posS4 = new Vector3();
  const zielS4 = new Vector3();
  const posS5 = new Vector3();
  const zielS5 = new Vector3();

  const gesamtPos = new Vector3();
  const gesamtZiel = new Vector3();
  const basisPos = new Vector3();
  const basisZiel = new Vector3();
  const rechtVek = new Vector3();
  const obenVek = new Vector3();
  const blickVek = new Vector3();
  const weltOben = new Vector3(0, 1, 0);

  // Szene 2: Seitlich auf Schienenhöhe direkt vor der oberen Lücke (wie handwerk-offen.webp!):
  // Abstand sauber bemessen, damit linker Stamm am Desktop streng >= 47 % (nie hinter 2. Knopf) bleibt!
  const s2StartPos = new Vector3(0.22, 6.00, 8.6);
  const s2EndePos = new Vector3(0.26, 5.80, 9.0);
  const s2StartZiel = new Vector3(lueckeMitte.x + 0.05, 5.10, lueckeMitte.z);
  const s2EndeZiel = new Vector3(lueckeMitte.x + 0.05, 4.90, lueckeMitte.z);

  // Szene 3: Lupe fährt links-oben entlang und hält über der Lücke; Kamera zentriert sauber unterhalb der Kopfzeile
  const s3StartPos = new Vector3(0.15, 6.25, 9.8);
  const s3EndePos = new Vector3(0.25, 6.20, 9.6);
  const s3StartZiel = new Vector3(lueckeMitte.x - 0.08, 5.50, lueckeMitte.z);
  const s3EndeZiel = new Vector3(lueckeMitte.x + 0.04, 5.42, lueckeMitte.z);

  // Szene 4: Leicht erhöhte Frontperspektive auf die 3 Reliefstücke -> Sprechblase, Kalenderblatt & Haken frontal lesbar!
  const s4StartPos = new Vector3(0.25, 7.65, 9.1);
  const s4EndePos = new Vector3(0.32, 7.25, 9.4);
  const s4StartZiel = new Vector3(kroneMitte.x, kroneMitte.y - 0.32, kroneMitte.z - 0.2);
  const s4EndeZiel = new Vector3(kroneMitte.x + 0.05, kroneMitte.y - 0.42, kroneMitte.z - 0.2);

  const endZiel = new Vector3(0, SKULPTUR_MITTE_Y, 0);

  const berechneSzene1 = (p1: number, hochformat: boolean): number => {
    const t = Math.pow(clamp(p1 / 0.218, 0, 1), 1.12);
    const sBall = lerp(0.06, LUECKE_START - 0.015, t);
    const { punkt, mitte } = kugelPositionAufBahn(sBall, KUGEL_RADIUS_BAHN);
    const voraus = sampleBahn(Math.min(LUECKE_START - 0.01, sBall + 0.075));

    if (hochformat) {
      // Handy Szene 1: schräge 3/4-Verfolgung am aufsteigenden Stamm von links-vorn ->
      // der gesamte obere Bogen bleibt sicher unter y = 39 % (nie hinter dem Kopftext!)
      // und gleitet fließend in die Lücken-Kamera von Szene 2 über.
      posS1.set(
        lerp(-3.85, -2.05, t),
        lerp(5.15, 5.95, t),
        lerp(12.55, 11.75, t),
      );
      zielS1.set(
        lerp(-1.45, -0.75, t),
        lerp(4.55, 5.10, t),
        lerp(0.55, 0.90, t),
      );
      return 56;
    }

    // Desktop Szene 1: Dynamische Verfolgung dicht hinter & leicht über der schlanken goldenen Kugel
    posS1
      .copy(mitte)
      .addScaledVector(punkt.tangent, -3.05)
      .addScaledVector(punkt.normalAchse, 2.75)
      .addScaledVector(punkt.breiteAchse, -0.82);

    const bogenLift = smoothstep(0.24, 0.44, sBall);
    posS1.z = Math.max(posS1.z, mitte.z + lerp(1.75, 3.15, bogenLift));
    posS1.y = Math.max(1.90, posS1.y + lerp(0.35, 0.95, bogenLift));

    zielS1.copy(mitte).lerp(voraus.pos, 0.36);
    return 38;
  };

  const aktualisiere = (
    pRoh: number,
    pointerX: number,
    pointerY: number,
    breite: number,
    hoehe: number,
  ): void => {
    const p = clamp(pRoh, 0, 1);
    const aspect = Math.max(0.25, breite / Math.max(1, hoehe));
    const hochformat = aspect <= 1.0;

    // 1. Einzelne Szenen-Kameras auswerten
    const fovS1 = berechneSzene1(Math.min(p, 0.20), hochformat);

    const t2 = easeInOutCubic(inverseLerp(0.20, 0.40, p));
    posS2.lerpVectors(s2StartPos, s2EndePos, t2);
    zielS2.lerpVectors(s2StartZiel, s2EndeZiel, t2);
    const fovS2 = hochformat ? 50 : 34;

    const t3 = easeInOutCubic(inverseLerp(0.40, 0.60, p));
    posS3.lerpVectors(s3StartPos, s3EndePos, t3);
    zielS3.lerpVectors(s3StartZiel, s3EndeZiel, t3);
    const fovS3 = hochformat ? 54 : 35;

    const t4 = easeInOutCubic(inverseLerp(0.60, 0.80, p));
    posS4.lerpVectors(s4StartPos, s4EndePos, t4);
    zielS4.lerpVectors(s4StartZiel, s4EndeZiel, t4);
    const fovS4 = hochformat ? 54 : 33;

    // Im Hochformat Szenen 2–4 sauber skalieren, damit links/rechts beide Enden voll sichtbar & y in 38–75 % bleibt
    if (hochformat) {
      const zieheZurueck = (pos: Vector3, ziel: Vector3, faktor: number): void => {
        pos.sub(ziel).multiplyScalar(faktor).add(ziel);
      };
      zieheZurueck(posS2, zielS2, 1.32);
      zieheZurueck(posS3, zielS3, 1.36);
      zieheZurueck(posS4, zielS4, 1.34);
    }

    // Szene 5: Zuerst räumlicher 3/4-Blick auf die Skulptur im Rundlauf (p 0.80..0.90),
    // dann ruhiges Einschwenken in die exakte Frontalachse (0, SKULPTUR_MITTE_Y, 20.0)!
    const t5 = smootherstep(0.80, 0.985, p);
    // Erst leicht nach rechts schwenken (zeigt 3D-Tiefe der Achterbahn bei p=0.88!), dann auf 0° einrasten
    const schwenkBogen = Math.sin(t5 * Math.PI) * 0.46;
    const s5Radius = lerp(hochformat ? 14.5 : 13.2, ENDBILD_KAMERA_POS.z, t5);
    const s5Hoehe = lerp(5.4, ENDBILD_KAMERA_POS.y, t5);
    posS5.set(
      Math.sin(schwenkBogen) * s5Radius,
      s5Hoehe,
      Math.cos(schwenkBogen) * s5Radius,
    );
    if (p >= 0.985) {
      posS5.copy(ENDBILD_KAMERA_POS);
    }
    zielS5.lerpVectors(s4EndeZiel, endZiel, smootherstep(0.80, 0.94, p));

    const endFovDesktop = 29.5;
    const endFovHoch = 54.0;
    const fovS5 = lerp(fovS4, hochformat ? endFovHoch : endFovDesktop, t5);

    // 2. Glatte Szenen-Überblendungen
    const w12 = smootherstep(0.185, 0.228, p);
    const w23 = smootherstep(0.388, 0.432, p);
    const w34 = smootherstep(0.588, 0.628, p);
    const w45 = smootherstep(0.785, 0.825, p);

    gesamtPos.copy(posS1).lerp(posS2, w12).lerp(posS3, w23).lerp(posS4, w34).lerp(posS5, w45);
    gesamtZiel.copy(zielS1).lerp(zielS2, w12).lerp(zielS3, w23).lerp(zielS4, w34).lerp(zielS5, w45);
    let fov = lerp(lerp(lerp(lerp(fovS1, fovS2, w12), fovS3, w23), fovS4, w34), fovS5, w45);

    // 3. Dezente Zeiger-Parallaxe (bei (0, 0) exakt 0 Abweichung für 100 % Anamorphose)
    const endRuhe = 1 - smoothstep(0.92, 1.0, p) * 0.82;
    const parStaerke = (hochformat ? 0.10 : 0.24) * endRuhe;
    basisPos.copy(gesamtPos);
    basisZiel.copy(gesamtZiel);

    blickVek.subVectors(basisZiel, basisPos).normalize();
    rechtVek.crossVectors(blickVek, weltOben).normalize();
    obenVek.crossVectors(rechtVek, blickVek).normalize();

    gesamtPos
      .addScaledVector(rechtVek, clamp(pointerX, -1, 1) * parStaerke)
      .addScaledVector(obenVek, -clamp(pointerY, -1, 1) * parStaerke * 0.60);

    camera.position.copy(gesamtPos);
    camera.lookAt(gesamtZiel);

    // 4. Strenge Bildaufteilung über camera.setViewOffset:
    // - Querformat: Motiv konsequent rechts ab x >= 47 % (nie hinter 2. Knopf!), Lupe unter Kopfzeile (y >= 12 %)
    // - Hochformat: oben 0–37 % frei, Lupe unter y 38 %, Motiv sauber in y 38–75 %
    let cx: number;
    let cy: number;
    if (hochformat) {
      cx = 0.50;
      const s1W = 1 - w12;
      const s2W = w12 * (1 - w23);
      const s3W = w23 * (1 - w34);
      const s4W = w34 * (1 - w45);
      const s5W = w45;
      // Szene 1 (cy=0.61) hält Bogen unter y = 39 % und Kugel über dem unteren Spruch;
      // Szene 3 leicht tiefer (cy=0.585), damit die Lupe sicher unter y = 38 % bleibt!
      cy = s1W * 0.61 + s2W * 0.56 + s3W * 0.585 + s4W * 0.565 + s5W * 0.54;
      const schmalKorrektur = clamp(0.462 / aspect, 0.92, 1.15);
      fov = clamp(fov * Math.sqrt(schmalKorrektur), 46, 66);
    } else {
      const s1W = 1 - w12;
      const s2W = w12 * (1 - w23);
      const s3W = w23 * (1 - w34);
      const s4W = w34 * (1 - w45);
      const s5W = w45;
      // Konsequent rechts zentriert (x = 74..77 %) -> garantiert x >= 47 % in JEDER Szene (nie hinter 2. Knopf!)
      cx = s1W * 0.77 + s2W * 0.772 + s3W * 0.752 + s4W * 0.752 + s5W * 0.735;
      // Szene 3 & 4 leicht tiefer (cy = 0.51..0.48), damit die Lupe klar unter der Kopfzeile (y >= 12 %) liegt!
      cy = s1W * 0.47 + s2W * 0.46 + s3W * 0.51 + s4W * 0.485 + s5W * 0.46;
      if (aspect < 1.35) {
        fov *= 1.35 / aspect;
      }
    }

    camera.fov = fov;
    const offsetX = (0.5 - cx) * breite;
    const offsetY = (0.5 - cy) * hoehe;
    camera.setViewOffset(breite, hoehe, offsetX, offsetY, breite, hoehe);
  };

  return { camera, aktualisiere };
}
