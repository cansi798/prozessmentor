import {
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { BusinessDoorway } from './businesses';
import { createRoundedBox, mergeStaticGeometries } from './geometry';
import type { PathRig } from './path';
import { COLORS, clamp, easeInOutCubic, lerp, smoothstep } from './palette';
import { createSoftGlowTexture, createSoftShadowTexture } from './textures';

export interface FiguresRig {
  group: Group;
  mentorLight: PointLight;
  update(p: number, timeSec: number, reducedMotion: boolean): void;
}

interface CharacterMeshRig {
  root: Group;
  torsoPivot: Group;
  headPivot: Group;
  shoeLPivot: Group;
  shoeRPivot: Group;
  armLPivot: Group;
  armRPivot: Group;
  bagPivot?: Group;
  contactMat: MeshBasicMaterial;
}

interface CharacterBuildOpts {
  coatColor: string;
  scarfColor: string;
  hairColor: string;
  heightScale: number;
  hasBag: boolean;
  hasBun: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
}

/** Gedrechselter Mantel-Körper im Schichtmodell-Stil */
function createTurnedCoatGeometry(
  baseRadius: number,
  shoulderRadius: number,
  height: number,
): LatheGeometry {
  const pts = [
    new Vector2(0.001, 0),
    new Vector2(baseRadius, 0),
    new Vector2(baseRadius * 1.02, height * 0.08),
    new Vector2(baseRadius * 0.86, height * 0.42),
    new Vector2(shoulderRadius * 0.84, height * 0.72),
    new Vector2(shoulderRadius, height * 0.9),
    new Vector2(shoulderRadius * 0.68, height * 0.99),
    new Vector2(0.001, height),
  ];
  return new LatheGeometry(pts, 22);
}

/** Einschaltflackern für Mentor-Laterne */
function getMentorFlicker(p: number, start: number, end: number): number {
  if (p <= start) return 0;
  if (p >= end) return 1;
  const t = (p - start) / (end - start);
  if (t < 0.28) return smoothstep(0, 0.28, t) * 0.75;
  if (t < 0.45) return lerp(0.75, 0.28, (t - 0.28) / 0.17);
  if (t < 0.72) return lerp(0.28, 0.98, (t - 0.45) / 0.27);
  return lerp(0.98, 1.0, (t - 0.72) / 0.28);
}

export function createFigures(pathRig: PathRig, doorways: BusinessDoorway[]): FiguresRig {
  const group = new Group();
  group.name = 'Figuren';

  const glowTex = createSoftGlowTexture();
  const shadowTex = createSoftShadowTexture();

  const skinMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.64,
    metalness: 0.0,
  });
  const inkMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.54,
    metalness: 0.14,
  });
  const brassMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.32,
    metalness: 0.68,
  });

  // Gemeinsame Geometrien für alle Figuren (Mantel + Kragen zusammengeführt)
  const shoeGeo = createRoundedBox(0.065, 0.048, 0.115, 0.016, 1);
  const armGeo = new CapsuleGeometry(0.028, 0.18, 4, 8);
  const handGeo = new SphereGeometry(0.026, 8, 6);
  const headGeo = new SphereGeometry(0.092, 14, 10);
  const hairCapGeo = new SphereGeometry(0.097, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.64);
  const bunGeo = new SphereGeometry(0.042, 10, 8);
  const coatRaw = createTurnedCoatGeometry(0.145, 0.108, 0.51);
  const collarRaw = new CylinderGeometry(0.09, 0.106, 0.046, 14);
  const coatWithCollarGeo = mergeStaticGeometries([
    { geometry: coatRaw },
    { geometry: collarRaw, matrix: new Matrix4().makeTranslation(0, 0.5, 0) },
  ]);
  coatRaw.dispose();
  collarRaw.dispose();

  function buildFigure(opts: CharacterBuildOpts): CharacterMeshRig {
    const root = new Group();
    root.scale.setScalar(opts.heightScale);

    const coatMat = new MeshStandardMaterial({
      color: opts.coatColor,
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      roughness: opts.roughness ?? 0.7,
      metalness: 0.03,
    });
    const scarfMat = new MeshStandardMaterial({
      color: opts.scarfColor,
      roughness: 0.74,
      metalness: 0.02,
    });
    const hairMat = new MeshStandardMaterial({
      color: opts.hairColor,
      roughness: 0.74,
      metalness: 0.02,
    });

    const contactMat = new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const contact = new Mesh(new PlaneGeometry(0.46, 0.46), contactMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.008;
    root.add(contact);

    const shoeLPivot = new Group();
    shoeLPivot.position.set(-0.052, 0.07, 0);
    const shoeL = new Mesh(shoeGeo, inkMat);
    shoeL.position.set(0, -0.044, 0.015);
    shoeLPivot.add(shoeL);
    root.add(shoeLPivot);

    const shoeRPivot = new Group();
    shoeRPivot.position.set(0.052, 0.07, 0);
    const shoeR = new Mesh(shoeGeo, inkMat);
    shoeR.position.set(0, -0.044, 0.015);
    shoeRPivot.add(shoeR);
    root.add(shoeRPivot);

    const torsoPivot = new Group();
    torsoPivot.position.y = 0.055;
    root.add(torsoPivot);

    const body = new Mesh(coatWithCollarGeo, coatMat);
    body.castShadow = true;
    body.receiveShadow = true;
    torsoPivot.add(body);

    const scarf = new Mesh(new CylinderGeometry(0.088, 0.1, 0.064, 14), scarfMat);
    scarf.position.y = 0.53;
    torsoPivot.add(scarf);

    const headPivot = new Group();
    headPivot.position.y = 0.575;
    torsoPivot.add(headPivot);

    const head = new Mesh(headGeo, skinMat);
    head.position.y = 0.078;
    headPivot.add(head);

    const hair = new Mesh(hairCapGeo, hairMat);
    hair.position.y = 0.086;
    hair.rotation.x = -0.3;
    headPivot.add(hair);

    if (opts.hasBun) {
      const bun = new Mesh(bunGeo, hairMat);
      bun.position.set(0, 0.08, -0.094);
      headPivot.add(bun);
    }

    const armLPivot = new Group();
    armLPivot.position.set(-0.122, 0.47, 0);
    const armL = new Mesh(armGeo, coatMat);
    armL.position.y = -0.1;
    armLPivot.add(armL);
    const handL = new Mesh(handGeo, skinMat);
    handL.position.y = -0.215;
    armLPivot.add(handL);
    torsoPivot.add(armLPivot);

    const armRPivot = new Group();
    armRPivot.position.set(0.122, 0.47, 0);
    const armR = new Mesh(armGeo, coatMat);
    armR.position.y = -0.1;
    armRPivot.add(armR);
    const handR = new Mesh(handGeo, skinMat);
    handR.position.y = -0.215;
    armRPivot.add(handR);
    torsoPivot.add(armRPivot);

    let bagPivot: Group | undefined;
    if (opts.hasBag) {
      bagPivot = new Group();
      bagPivot.position.set(-0.128, 0.42, 0.01);
      const strap = new Mesh(createRoundedBox(0.016, 0.16, 0.024, 0.004, 1), hairMat);
      strap.position.y = -0.08;
      bagPivot.add(strap);
      const bag = new Mesh(createRoundedBox(0.048, 0.115, 0.105, 0.012, 2), scarfMat);
      bag.position.set(-0.012, -0.17, 0);
      bagPivot.add(bag);
      torsoPivot.add(bagPivot);
    }

    group.add(root);
    return {
      root,
      torsoPivot,
      headPivot,
      shoeLPivot,
      shoeRPivot,
      armLPivot,
      armRPivot,
      bagPivot,
      contactMat,
    };
  }

  // 1. HAUPTFIGUR (Elfenbein-Mantel, trägt Handy & Geschichte)
  const main = buildFigure({
    coatColor: COLORS.coatCustomer,
    scarfColor: COLORS.woodMid,
    hairColor: COLORS.hairCustomer,
    heightScale: 1.0,
    hasBag: true,
    hasBun: true,
  });
  main.root.name = 'Hauptfigur';

  // Handy in der rechten Hand der Hauptfigur
  const phoneGroup = new Group();
  phoneGroup.position.set(0, -0.22, 0.045);
  main.armRPivot.add(phoneGroup);

  const phoneBody = new Mesh(createRoundedBox(0.058, 0.102, 0.016, 0.005, 1), inkMat);
  phoneBody.rotation.set(-0.4, -0.25, 0);
  phoneGroup.add(phoneBody);

  const phoneScreenMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lampWarm,
    emissiveIntensity: 0,
    roughness: 0.18,
  });
  const phoneScreen = new Mesh(createRoundedBox(0.048, 0.086, 0.009, 0.003, 1), phoneScreenMat);
  phoneScreen.position.z = -0.006;
  phoneScreen.rotation.set(-0.4, -0.25, 0);
  phoneGroup.add(phoneScreen);

  const phoneHaloMat = new SpriteMaterial({
    map: glowTex,
    color: COLORS.lampWarm,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const phoneHalo = new Sprite(phoneHaloMat);
  phoneHalo.scale.set(0.48, 0.48, 1);
  phoneHalo.position.set(0, 0.02, 0.02);
  phoneGroup.add(phoneHalo);

  // 2–4. WEITERE KUNDEN (verschiedene Haltungen und Paletten-Farbtöne)
  const guest2 = buildFigure({
    coatColor: '#dcd3bf',
    scarfColor: COLORS.ink,
    hairColor: COLORS.woodDark,
    heightScale: 0.96,
    hasBag: false,
    hasBun: false,
  });
  guest2.root.name = 'Kunde2';

  const guest3 = buildFigure({
    coatColor: '#244745',
    scarfColor: COLORS.paperWarm,
    hairColor: COLORS.hairCustomer,
    heightScale: 0.94,
    hasBag: true,
    hasBun: true,
  });
  guest3.root.name = 'Kundin3';

  const guest4 = buildFigure({
    coatColor: '#b99368',
    scarfColor: COLORS.paper,
    hairColor: COLORS.ink,
    heightScale: 1.02,
    hasBag: false,
    hasBun: false,
  });
  guest4.root.name = 'Kunde4';

  // 5. MENTOR IN PETROL #007269
  const mentor = buildFigure({
    coatColor: COLORS.coatMentor,
    scarfColor: COLORS.ink,
    hairColor: COLORS.hairMentor,
    heightScale: 1.08,
    hasBag: false,
    hasBun: false,
    emissive: '#004843',
    emissiveIntensity: 0.18,
    roughness: 0.42,
  });
  mentor.root.name = 'Mentor';

  // Tragbare Mentor-Laterne
  const mentorLantern = new Group();
  mentorLantern.name = 'MentorLaterne';

  const lBase = new Mesh(new CylinderGeometry(0.075, 0.088, 0.04, 12), inkMat);
  lBase.position.y = 0.02;
  mentorLantern.add(lBase);

  const lGlassMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lamp,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const lGlass = new Mesh(new CylinderGeometry(0.06, 0.06, 0.15, 12), lGlassMat);
  lGlass.position.y = 0.115;
  mentorLantern.add(lGlass);

  const lTop = new Mesh(new CylinderGeometry(0.02, 0.086, 0.06, 12), inkMat);
  lTop.position.y = 0.215;
  mentorLantern.add(lTop);

  const lHandle = new Mesh(new CylinderGeometry(0.008, 0.008, 0.07, 8), brassMat);
  lHandle.position.y = 0.26;
  mentorLantern.add(lHandle);

  const mentorHaloMat = new SpriteMaterial({
    map: glowTex,
    color: COLORS.lamp,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const mentorHalo = new Sprite(mentorHaloMat);
  mentorHalo.position.set(0, 0.13, 0);
  mentorHalo.scale.set(1.25, 1.25, 1);
  mentorLantern.add(mentorHalo);

  const mentorLight = new PointLight(COLORS.lamp, 0, 5.8, 1.55);
  mentorLight.position.set(0, 0.24, 0);
  mentorLantern.add(mentorLight);
  group.add(mentorLantern);

  const doorwayMap = new Map(doorways.map((d) => [d.id, d]));
  const hwIn = doorwayMap.get('handwerk')?.insideWorld ?? new Vector3(0.41, 0.12, -2.4);
  const buIn = doorwayMap.get('buero')?.insideWorld ?? new Vector3(1.88, 0.12, -2.0);
  const koIn = doorwayMap.get('kosmetik')?.insideWorld ?? new Vector3(-1.16, 0.12, -2.0);
  const onIn = doorwayMap.get('onlineshop')?.insideWorld ?? new Vector3(-2.6, 0.12, -0.75);

  const tmpPos = new Vector3();
  const tmpTan = new Vector3();
  const tanPrev = new Vector3();
  const tanNext = new Vector3();

  const mentorStart = new Vector3(2.05, 0, 1.15);
  const mentorStand = new Vector3(1.42, 0, 2.08);
  const mentorEvening = new Vector3(1.75, 0, 1.72);
  const lanternSpot = new Vector3(0.86, 0.015, 2.32);

  function animateWalkingOnCurve(
    rig: CharacterMeshRig,
    u: number,
    walkAmp: number,
    dirSign: number,
    timeSec: number,
    reducedMotion: boolean,
    nightVis: number,
    phaseOffset: number,
    lookAtPoint?: Vector3,
    enterDoor?: { t: number; inside: Vector3 },
  ): void {
    const uMod = ((u % 1) + 1) % 1;
    const pos = pathRig.curve.getPointAt(uMod);
    const tan = pathRig.curve.getTangentAt(uMod).normalize();
    tmpPos.copy(pos);

    pathRig.curve.getTangentAt((uMod + 0.98) % 1, tanPrev);
    pathRig.curve.getTangentAt((uMod + 0.02) % 1, tanNext);
    const curveTurn = (tanPrev.x * tanNext.z - tanPrev.z * tanNext.x) * 3.8;

    if (enterDoor && enterDoor.t > 0) {
      tmpPos.lerp(enterDoor.inside, enterDoor.t);
    }

    const stridePhase = u * 80 + phaseOffset;
    const strideSin = Math.sin(stridePhase) * walkAmp;
    const bob = Math.abs(Math.sin(stridePhase)) * 0.026 * walkAmp;
    const standFactor = 1 - clamp(walkAmp * 2.5, 0, 1);
    const breath = reducedMotion
      ? 0
      : Math.sin(timeSec * 2.1 + phaseOffset) * 0.008 * standFactor;

    rig.root.position.set(tmpPos.x, 0.032 + bob, tmpPos.z);
    rig.torsoPivot.position.y = 0.055 + breath;
    rig.torsoPivot.rotation.z = clamp(curveTurn * walkAmp * dirSign, -0.14, 0.14);
    rig.torsoPivot.rotation.x = walkAmp * 0.065;

    rig.shoeLPivot.rotation.x = strideSin * 0.56;
    rig.shoeRPivot.rotation.x = -strideSin * 0.56;
    rig.armLPivot.rotation.x = -strideSin * 0.44;
    rig.armRPivot.rotation.x = strideSin * 0.44;
    if (rig.bagPivot) {
      rig.bagPivot.rotation.x = -strideSin * 0.26;
      rig.bagPivot.rotation.z =
        -curveTurn * walkAmp * 0.14 + (reducedMotion ? 0 : Math.sin(timeSec * 1.5) * 0.02);
    }

    if (lookAtPoint) {
      tmpTan.copy(lookAtPoint).sub(tmpPos).normalize();
    } else {
      tmpTan.copy(tan).multiplyScalar(dirSign);
    }
    rig.root.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
    rig.contactMat.opacity = lerp(0.65, 0.25, nightVis);
  }

  return {
    group,
    mentorLight,
    update(p: number, timeSec: number, reducedMotion: boolean) {
      const nightVis = smoothstep(0.18, 0.24, p) * (1 - smoothstep(0.78, 0.85, p));

      // --- 1. HAUPTFIGUR (Handwerk -> vor Lücke -> über geschlossenen Weg zurück in Handwerk) ---
      let custU = pathRig.customerStopU;
      let walkAmp = 0;
      if (p < 0.22) {
        const wt = clamp(p / 0.22, 0, 1);
        custU = lerp(0.02, pathRig.customerStopU, easeInOutCubic(wt));
        walkAmp = Math.sin(wt * Math.PI);
      } else if (p > 0.81) {
        const wt = clamp((p - 0.81) / 0.16, 0, 1);
        custU = lerp(pathRig.customerStopU, 0.995, easeInOutCubic(wt));
        walkAmp = Math.sin(wt * Math.PI);
      }

      const mainEnterT = p > 0.94 ? easeInOutCubic(clamp((p - 0.94) / 0.055, 0, 1)) : 0;
      animateWalkingOnCurve(
        main,
        custU,
        walkAmp,
        1,
        timeSec,
        reducedMotion,
        nightVis,
        0,
        p >= 0.22 && p <= 0.81 ? pathRig.gapCenter : undefined,
        { t: mainEnterT, inside: hwIn },
      );

      // Handy-Sequenz in Kapitel 2 (.20..0.41): heben, leuchten, enttäuscht senken
      const phoneRise = smoothstep(0.2, 0.265, p);
      const phoneDrop = smoothstep(0.335, 0.405, p);
      const phonePresence = phoneRise * (1 - smoothstep(0.405, 0.44, p));
      const phoneRaisedAmt = phoneRise * (1 - phoneDrop * 0.88);
      const disappointedAmt = phoneDrop * (1 - smoothstep(0.41, 0.48, p));

      const profileTurn = phoneRise * (1 - smoothstep(0.4, 0.47, p));
      main.root.rotation.y -= profileTurn * 0.65;

      const phoneArmPitch = -phoneRaisedAmt * 1.18;
      main.armRPivot.rotation.x = lerp(main.armRPivot.rotation.x, phoneArmPitch, phonePresence);
      main.armRPivot.rotation.z = phonePresence * 0.16;

      phoneGroup.visible = phonePresence > 0.02;
      const screenGlow = phonePresence * (1 - phoneDrop * 0.85);
      phoneScreenMat.emissiveIntensity = screenGlow * 3.8;
      phoneHaloMat.opacity = screenGlow * 0.52;

      let headYaw = 0;
      let headPitch = 0;
      if (p < 0.15) {
        headYaw = (1 - smoothstep(0.03, 0.12, p)) * -0.4;
      } else if (p < 0.42) {
        headYaw = profileTurn * 0.34;
        headPitch = phoneRaisedAmt * 0.14 + disappointedAmt * 0.28;
      } else if (p < 0.58) {
        headYaw = smoothstep(0.42, 0.49, p) * (1 - smoothstep(0.55, 0.6, p)) * -0.46;
      } else if (p < 0.81) {
        headPitch = 0.18;
        headYaw = lerp(-0.18, 0.24, smoothstep(0.59, 0.75, p));
      } else {
        headPitch = -0.04;
        headYaw = Math.sin(clamp((p - 0.82) / 0.15, 0, 1) * Math.PI) * 0.16;
      }
      main.headPivot.rotation.set(headPitch, headYaw, 0);

      // --- 2. KUNDE 2 (Büro -> nahe Hauptfigur -> zurück ins Büro) ---
      let g2U = 0.402;
      let g2Amp = 0;
      if (p < 0.24) {
        const wt = clamp((p - 0.01) / 0.23, 0, 1);
        g2U = lerp(0.115, 0.402, easeInOutCubic(wt));
        g2Amp = Math.sin(wt * Math.PI);
      } else if (p > 0.82) {
        const wt = clamp((p - 0.82) / 0.15, 0, 1);
        g2U = lerp(0.402, 1.115, easeInOutCubic(wt));
        g2Amp = Math.sin(wt * Math.PI);
      }
      const g2EnterT = p > 0.945 ? easeInOutCubic(clamp((p - 0.945) / 0.05, 0, 1)) : 0;
      animateWalkingOnCurve(
        guest2,
        g2U,
        g2Amp,
        1,
        timeSec,
        reducedMotion,
        nightVis,
        1.7,
        p >= 0.24 && p <= 0.82 ? pathRig.gapCenter : undefined,
        { t: g2EnterT, inside: buIn },
      );
      guest2.headPivot.rotation.y = p > 0.45 && p < 0.78 ? -0.18 : 0;

      // --- 3. KUNDIN 3 (Kosmetik -> linke Seite der Lücke -> zurück in Kosmetik) ---
      let g3U = 0.585;
      let g3Amp = 0;
      let g3Dir = -1;
      if (p < 0.23) {
        const wt = clamp((p - 0.02) / 0.21, 0, 1);
        g3U = lerp(0.91, 0.585, easeInOutCubic(wt));
        g3Amp = Math.sin(wt * Math.PI);
        g3Dir = -1;
      } else if (p > 0.83) {
        const wt = clamp((p - 0.83) / 0.14, 0, 1);
        g3U = lerp(0.585, 0.91, easeInOutCubic(wt));
        g3Amp = Math.sin(wt * Math.PI);
        g3Dir = 1;
      }
      const g3EnterT = p > 0.945 ? easeInOutCubic(clamp((p - 0.945) / 0.05, 0, 1)) : 0;
      animateWalkingOnCurve(
        guest3,
        g3U,
        g3Amp,
        g3Dir,
        timeSec,
        reducedMotion,
        nightVis,
        3.1,
        p >= 0.23 && p <= 0.83 ? pathRig.gapCenter : undefined,
        { t: g3EnterT, inside: koIn },
      );

      // --- 4. KUNDE 4 (Friseur -> rechte Piazza -> über geschlossenen Weg zu Onlineshop) ---
      let g4U = 0.34;
      let g4Amp = 0;
      if (p < 0.25) {
        const wt = clamp(p / 0.25, 0, 1);
        g4U = lerp(0.20, 0.34, easeInOutCubic(wt));
        g4Amp = Math.sin(wt * Math.PI);
      } else if (p > 0.815) {
        const wt = clamp((p - 0.815) / 0.16, 0, 1);
        g4U = lerp(0.34, 0.825, easeInOutCubic(wt));
        g4Amp = Math.sin(wt * Math.PI);
      }
      const g4EnterT = p > 0.95 ? easeInOutCubic(clamp((p - 0.95) / 0.045, 0, 1)) : 0;
      animateWalkingOnCurve(
        guest4,
        g4U,
        g4Amp,
        1,
        timeSec,
        reducedMotion,
        nightVis,
        4.4,
        p >= 0.25 && p <= 0.815 ? pathRig.gapCenter : undefined,
        { t: g4EnterT, inside: onIn },
      );

      // --- 5. MENTOR IN PETROL #007269 ---
      const mentorAppear = smoothstep(0.38, 0.435, p);
      if (mentorAppear <= 0.01) {
        mentor.root.visible = false;
        mentorLantern.visible = false;
        mentorLight.intensity = 0;
        mentorHaloMat.opacity = 0;
      } else {
        mentor.root.visible = true;
        const walkInT = clamp((p - 0.385) / 0.1, 0, 1);
        const walkIn = easeInOutCubic(walkInT);
        const stepAsideT = clamp((p - 0.82) / 0.1, 0, 1);
        const stepAside = easeInOutCubic(stepAsideT);

        const mx = lerp(lerp(mentorStart.x, mentorStand.x, walkIn), mentorEvening.x, stepAside);
        const mz = lerp(lerp(mentorStart.z, mentorStand.z, walkIn), mentorEvening.z, stepAside);

        const mWalkAmp =
          Math.sin(walkInT * Math.PI) * (walkInT > 0 && walkInT < 1 ? 1 : 0) +
          Math.sin(stepAsideT * Math.PI) * (stepAsideT > 0 && stepAsideT < 1 ? 1 : 0);
        const mStride = (walkIn + stepAside) * 16;
        const mStrideSin = Math.sin(mStride) * mWalkAmp;
        const mBob = Math.abs(Math.sin(mStride)) * 0.024 * mWalkAmp;
        const mBreath = reducedMotion ? 0 : Math.sin(timeSec * 1.9 + 1.1) * 0.008 * (1 - mWalkAmp);

        mentor.root.position.set(mx, 0.015 + mBob, mz);
        mentor.root.scale.setScalar(lerp(0.72, 1.08, mentorAppear));
        mentor.torsoPivot.position.y = 0.055 + mBreath;
        mentor.torsoPivot.rotation.x = mWalkAmp * 0.06;

        mentor.shoeLPivot.rotation.x = mStrideSin * 0.52;
        mentor.shoeRPivot.rotation.x = -mStrideSin * 0.52;
        mentor.armLPivot.rotation.x = -mStrideSin * 0.4;

        const placeT = easeInOutCubic(clamp((p - 0.44) / 0.075, 0, 1));
        const reachOut = Math.sin(placeT * Math.PI) * 0.65;
        mentor.armRPivot.rotation.x = mStrideSin * 0.4 - reachOut;

        const lookTarget = p > 0.84 ? main.root.position : pathRig.gapCenter;
        mentor.root.rotation.y = Math.atan2(lookTarget.x - mx, lookTarget.z - mz);
        mentor.headPivot.rotation.x = p > 0.45 && p < 0.78 ? 0.14 : 0;
        mentor.contactMat.opacity = lerp(0.65, 0.25, nightVis);

        const lanternLift = lerp(0.38, 0, placeT);
        const lanternX = lerp(mx - 0.16, lanternSpot.x, placeT);
        const lanternZ = lerp(mz + 0.18, lanternSpot.z, placeT);

        mentorLantern.visible = placeT > 0.02;
        mentorLantern.position.set(lanternX, lanternSpot.y + lanternLift, lanternZ);
        mentorLantern.scale.setScalar(lerp(0.6, 1.0, placeT));

        const turnOnFlicker = getMentorFlicker(p, 0.45, 0.505);
        const turnOff = 1 - smoothstep(0.79, 0.86, p);
        const lanternGlow = clamp(turnOnFlicker * turnOff, 0, 1);
        const shimmer = reducedMotion ? 1 : 1 + Math.sin(timeSec * 3.1) * 0.04;

        lGlassMat.emissiveIntensity = lanternGlow * 2.6 * shimmer;
        mentorLight.intensity = lanternGlow * 4.5 * shimmer;
        mentorHaloMat.opacity = lanternGlow * 0.58 * shimmer;
      }
    },
  };
}
