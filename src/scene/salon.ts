import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  Vector3,
} from 'three';
import { createGableRoofGeometry, createRoundedBox } from './geometry';
import { COLORS, clamp, lerp } from './palette';

export interface SalonRig {
  group: Group;
  doorStepWorld: Vector3;
  doorInsideWorld: Vector3;
  salonLight: PointLight;
  update(openness: number, doorOpenFactor: number, timeSec: number): void;
}

export function createSalon(): SalonRig {
  const group = new Group();
  group.name = 'SalonGebaeude';
  group.position.set(-1.15, 0, -1.52);
  group.rotation.y = 0.36;

  // Materialien
  const wallMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.88,
    metalness: 0.0,
  });
  const plinthMat = new MeshStandardMaterial({
    color: COLORS.stoneEdge,
    roughness: 0.85,
    metalness: 0.02,
  });
  const roofMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.68,
    metalness: 0.08,
  });
  const woodMat = new MeshStandardMaterial({
    color: COLORS.woodMid,
    roughness: 0.72,
    metalness: 0.02,
  });
  const woodLightMat = new MeshStandardMaterial({
    color: COLORS.woodLight,
    roughness: 0.74,
    metalness: 0.02,
  });
  const petrolMat = new MeshStandardMaterial({
    color: COLORS.petrol,
    roughness: 0.52,
    metalness: 0.06,
  });
  const paperMat = new MeshStandardMaterial({
    color: COLORS.paper,
    roughness: 0.82,
    metalness: 0.0,
  });
  const inkMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.55,
    metalness: 0.16,
  });
  const brassMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.35,
    metalness: 0.65,
  });

  // Innenraum-Materialien, die je nach Öffnung warm leuchten oder dunkel bleiben
  const interiorBackMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lamp,
    emissiveIntensity: 0.55,
    roughness: 0.8,
  });
  const windowGlassMat = new MeshStandardMaterial({
    color: COLORS.glassDark,
    emissive: COLORS.lampWarm,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.52,
  });

  // 1. Sockel & Hauptkörper (mit Aussparung bzw. vorgesetzter Fassade für echtes Innenleben)
  const baseSlab = new Mesh(createRoundedBox(2.48, 0.16, 1.88, 0.035, 2), plinthMat);
  baseSlab.position.set(0, 0.08, 0);
  baseSlab.castShadow = true;
  baseSlab.receiveShadow = true;
  group.add(baseSlab);

  // Hinterer & seitlicher Baukörper (lässt vorn Platz für Schaufenster- und Türtiefe)
  const rearBody = new Mesh(createRoundedBox(2.36, 1.48, 1.24, 0.045, 3), wallMat);
  rearBody.position.set(0, 0.88, -0.26);
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  group.add(rearBody);

  // Vordere Fassadenpfeiler (links, Mitte zwischen Fenster & Tür, rechts, Sturz oben)
  const leftPier = new Mesh(createRoundedBox(0.24, 1.48, 0.56, 0.03, 2), wallMat);
  leftPier.position.set(-1.06, 0.88, 0.61);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  group.add(leftPier);

  const midPier = new Mesh(createRoundedBox(0.22, 1.48, 0.56, 0.03, 2), wallMat);
  midPier.position.set(0.18, 0.88, 0.61);
  midPier.castShadow = true;
  midPier.receiveShadow = true;
  group.add(midPier);

  const rightPier = new Mesh(createRoundedBox(0.24, 1.48, 0.56, 0.03, 2), wallMat);
  rightPier.position.set(1.06, 0.88, 0.61);
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  group.add(rightPier);

  const topFrieze = new Mesh(createRoundedBox(2.36, 0.34, 0.56, 0.03, 2), wallMat);
  topFrieze.position.set(0, 1.45, 0.61);
  topFrieze.castShadow = true;
  topFrieze.receiveShadow = true;
  group.add(topFrieze);

  // Brüstung unter dem Schaufenster
  const windowApron = new Mesh(createRoundedBox(1.04, 0.28, 0.54, 0.025, 2), wallMat);
  windowApron.position.set(-0.44, 0.28, 0.61);
  windowApron.castShadow = true;
  windowApron.receiveShadow = true;
  group.add(windowApron);

  // Warme Holz-Fensterbank
  const windowSill = new Mesh(createRoundedBox(1.12, 0.06, 0.64, 0.015, 2), woodMat);
  windowSill.position.set(-0.44, 0.43, 0.63);
  windowSill.castShadow = true;
  group.add(windowSill);

  // Innenraum-Rückwand (leuchtend hinter Fenster & offener Tür)
  const interiorBack = new Mesh(createRoundedBox(2.04, 1.18, 0.08, 0.02, 1), interiorBackMat);
  interiorBack.position.set(0, 0.74, 0.36);
  group.add(interiorBack);

  const interiorFloor = new Mesh(createRoundedBox(2.04, 0.06, 0.54, 0.01, 1), woodLightMat);
  interiorFloor.position.set(0, 0.17, 0.60);
  interiorFloor.receiveShadow = true;
  group.add(interiorFloor);

  // Kleine Inneneinrichtung im Schaufenster (Theke, Spiegelrahmen, Hocker)
  const counter = new Mesh(createRoundedBox(0.58, 0.34, 0.22, 0.02, 2), woodMat);
  counter.position.set(-0.56, 0.36, 0.56);
  group.add(counter);

  const mirrorFrame = new Mesh(createRoundedBox(0.32, 0.48, 0.04, 0.02, 2), brassMat);
  mirrorFrame.position.set(-0.22, 0.82, 0.42);
  group.add(mirrorFrame);

  const vase = new Mesh(new CylinderGeometry(0.035, 0.048, 0.12, 12), petrolMat);
  vase.position.set(-0.52, 0.59, 0.56);
  group.add(vase);

  // Schaufenster-Rahmen in Petrol + Glasscheibe
  const frameTop = new Mesh(createRoundedBox(1.04, 0.055, 0.08, 0.015, 2), petrolMat);
  frameTop.position.set(-0.44, 1.26, 0.85);
  group.add(frameTop);
  for (const fx of [-0.93, 0.05]) {
    const frameSide = new Mesh(createRoundedBox(0.055, 0.84, 0.08, 0.015, 2), petrolMat);
    frameSide.position.set(fx, 0.85, 0.85);
    group.add(frameSide);
  }
  const glassPane = new Mesh(createRoundedBox(0.94, 0.78, 0.02, 0.005, 1), windowGlassMat);
  glassPane.position.set(-0.44, 0.85, 0.83);
  group.add(glassPane);

  // 2. Eingangstür mit Scharnier-Pivot (öffnet nach innen in Kapitel 5)
  const doorStep = new Mesh(createRoundedBox(0.76, 0.07, 0.34, 0.02, 2), plinthMat);
  doorStep.position.set(0.62, 0.035, 1.03);
  doorStep.castShadow = true;
  doorStep.receiveShadow = true;
  group.add(doorStep);

  // Türrahmen in Petrol
  const doorFrameTop = new Mesh(createRoundedBox(0.7, 0.055, 0.1, 0.015, 2), petrolMat);
  doorFrameTop.position.set(0.62, 1.26, 0.85);
  group.add(doorFrameTop);
  for (const dx of [0.3, 0.94]) {
    const doorJamb = new Mesh(createRoundedBox(0.055, 1.12, 0.1, 0.015, 2), petrolMat);
    doorJamb.position.set(dx, 0.72, 0.85);
    group.add(doorJamb);
  }

  // Türblatt um rechte Angel drehbar
  const doorPivot = new Group();
  doorPivot.position.set(0.9, 0.16, 0.84);
  group.add(doorPivot);

  const doorLeaf = new Mesh(createRoundedBox(0.56, 1.06, 0.055, 0.016, 2), woodMat);
  doorLeaf.position.set(-0.28, 0.53, 0);
  doorLeaf.castShadow = true;
  doorPivot.add(doorLeaf);

  const doorWindow = new Mesh(createRoundedBox(0.32, 0.44, 0.068, 0.012, 1), windowGlassMat);
  doorWindow.position.set(-0.28, 0.72, 0);
  doorPivot.add(doorWindow);

  const doorHandle = new Mesh(createRoundedBox(0.035, 0.12, 0.09, 0.01, 2), brassMat);
  doorHandle.position.set(-0.48, 0.5, 0.02);
  doorPivot.add(doorHandle);

  // 3. Gestreifte Markise (Papier #fbfaf3 & Petrol #007269)
  const awningGroup = new Group();
  awningGroup.position.set(0, 1.46, 0.91);
  awningGroup.rotation.x = 0.38;
  group.add(awningGroup);

  const stripeCount = 11;
  const stripeW = 2.26 / stripeCount;
  const stripeGeo = createRoundedBox(stripeW * 0.98, 0.055, 0.68, 0.016, 2);
  const valanceGeo = new CylinderGeometry(stripeW * 0.48, stripeW * 0.48, 0.055, 12);

  for (let i = 0; i < stripeCount; i++) {
    const sx = -1.13 + stripeW * (i + 0.5);
    const mat = i % 2 === 0 ? petrolMat : paperMat;
    const slat = new Mesh(stripeGeo, mat);
    slat.position.set(sx, 0, 0.31);
    slat.castShadow = true;
    slat.receiveShadow = true;
    awningGroup.add(slat);

    const scallop = new Mesh(valanceGeo, mat);
    scallop.position.set(sx, -0.015, 0.64);
    scallop.rotation.z = Math.PI / 2;
    scallop.rotation.y = Math.PI / 2;
    scallop.castShadow = true;
    awningGroup.add(scallop);
  }

  // 4. Satteldach + Gesims + kleiner Schornstein
  const cornice = new Mesh(createRoundedBox(2.56, 0.09, 1.98, 0.025, 2), woodLightMat);
  cornice.position.set(0, 1.65, -0.02);
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  group.add(cornice);

  // Giebel-Füllung in Wandfarbe (verdeckt Übergang unter Dach)
  const gableFillGeo = createGableRoofGeometry(2.36, 0.82, 1.78, 0.02);
  const gableFill = new Mesh(gableFillGeo, wallMat);
  gableFill.position.set(0, 1.68, -0.02);
  gableFill.castShadow = true;
  group.add(gableFill);

  // Kleines rundes Giebelfenster (Architektur-Detail ohne Text)
  const oculusFrame = new Mesh(new CylinderGeometry(0.16, 0.16, 0.05, 24), petrolMat);
  oculusFrame.rotation.x = Math.PI / 2;
  oculusFrame.position.set(0, 1.98, 0.87);
  group.add(oculusFrame);

  const oculusPane = new Mesh(new CylinderGeometry(0.115, 0.115, 0.06, 20), windowGlassMat);
  oculusPane.rotation.x = Math.PI / 2;
  oculusPane.position.set(0, 1.98, 0.875);
  group.add(oculusPane);

  // Zwei Dachflächen mit Überstand
  const roofSlopeGeo = createRoundedBox(1.52, 0.09, 2.08, 0.025, 2);
  const roofLeft = new Mesh(roofSlopeGeo, roofMat);
  roofLeft.position.set(-0.67, 2.09, -0.02);
  roofLeft.rotation.z = 0.61;
  roofLeft.castShadow = true;
  roofLeft.receiveShadow = true;
  group.add(roofLeft);

  const roofRight = new Mesh(roofSlopeGeo, roofMat);
  roofRight.position.set(0.67, 2.09, -0.02);
  roofRight.rotation.z = -0.61;
  roofRight.castShadow = true;
  roofRight.receiveShadow = true;
  group.add(roofRight);

  // Firstbalken
  const ridgeBeam = new Mesh(createRoundedBox(0.14, 0.1, 2.12, 0.03, 2), woodMat);
  ridgeBeam.position.set(0, 2.52, -0.02);
  ridgeBeam.castShadow = true;
  group.add(ridgeBeam);

  // Kleiner Schornstein hinten links
  const chimney = new Mesh(createRoundedBox(0.24, 0.46, 0.24, 0.02, 2), plinthMat);
  chimney.position.set(-0.55, 2.48, -0.52);
  chimney.castShadow = true;
  group.add(chimney);

  const chimneyCap = new Mesh(createRoundedBox(0.28, 0.06, 0.28, 0.015, 2), inkMat);
  chimneyCap.position.set(-0.55, 2.72, -0.52);
  group.add(chimneyCap);

  // 5. Ladenschild ohne Text (Ausleger an der rechten Ecke)
  const signGroup = new Group();
  signGroup.position.set(1.18, 1.38, 0.56);
  group.add(signGroup);

  const bracketArm = new Mesh(createRoundedBox(0.42, 0.035, 0.035, 0.01, 2), inkMat);
  bracketArm.position.set(0.2, 0.12, 0);
  bracketArm.castShadow = true;
  signGroup.add(bracketArm);

  const bracketBrace = new Mesh(createRoundedBox(0.28, 0.025, 0.025, 0.008, 1), inkMat);
  bracketBrace.position.set(0.1, 0.04, 0);
  bracketBrace.rotation.z = 0.65;
  signGroup.add(bracketBrace);

  const signBoard = new Mesh(createRoundedBox(0.32, 0.24, 0.04, 0.02, 2), petrolMat);
  signBoard.position.set(0.24, -0.04, 0);
  signBoard.castShadow = true;
  signGroup.add(signBoard);

  // Dezente schmale Messing-Zierlinie auf dem Schild (kein Text)
  const signRim = new Mesh(createRoundedBox(0.24, 0.022, 0.048, 0.006, 1), brassMat);
  signRim.position.set(0.24, -0.04, 0);
  signGroup.add(signRim);

  // 6. Warmes Innen-/Türlicht (Punktlicht #3 im Budget)
  const salonLight = new PointLight(COLORS.lampWarm, 0.5, 5.5, 1.6);
  salonLight.position.set(0.24, 0.85, 0.72);
  group.add(salonLight);

  // Weltkoordinaten der Türschwelle und des Innenraums berechnen
  group.updateMatrixWorld(true);
  const doorStepWorld = new Vector3(0.62, 0.07, 1.16).applyMatrix4(group.matrixWorld);
  const doorInsideWorld = new Vector3(0.56, 0.14, 0.52).applyMatrix4(group.matrixWorld);

  return {
    group,
    doorStepWorld,
    doorInsideWorld,
    salonLight,
    update(openness: number, doorOpenFactor: number, timeSec: number) {
      const openGlow = clamp(openness, 0, 1);
      const breath = 1 + Math.sin(timeSec * 1.4) * 0.03;

      // Tür öffnet nach innen
      doorPivot.rotation.y = clamp(doorOpenFactor, 0, 1) * 1.38;

      // Schaufenster & Innenraum: Tag/Offen warm, Nacht/Geschlossen aus
      interiorBackMat.emissiveIntensity = lerp(0.01, 1.25 * breath, openGlow);
      windowGlassMat.emissiveIntensity = lerp(0.0, 0.7 * breath, openGlow);
      windowGlassMat.opacity = lerp(0.86, 0.38, openGlow);
      salonLight.intensity = lerp(0.0, 3.2 * breath, openGlow);
    },
  };
}
