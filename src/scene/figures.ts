import {
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { createRoundedBox } from './geometry';
import type { PathRig } from './path';
import { COLORS, clamp, easeInOutCubic, lerp, smoothstep } from './palette';

export interface FiguresRig {
  group: Group;
  mentorLight: PointLight;
  update(p: number, timeSec: number, reducedMotion: boolean): void;
}

/** Erzeugt eine gedrechselte Spielfiguren-Silhouette (Schichtmodell-Ästhetik) */
function createTurnedBodyGeometry(baseRadius: number, shoulderRadius: number, height: number): LatheGeometry {
  const pts = [
    new Vector2(0.001, 0),
    new Vector2(baseRadius, 0),
    new Vector2(baseRadius * 1.02, height * 0.08),
    new Vector2(baseRadius * 0.88, height * 0.38),
    new Vector2(shoulderRadius * 0.85, height * 0.68),
    new Vector2(shoulderRadius, height * 0.88),
    new Vector2(shoulderRadius * 0.68, height * 0.98),
    new Vector2(0.001, height),
  ];
  return new LatheGeometry(pts, 24);
}

export function createFigures(pathRig: PathRig, doorInsideWorld: Vector3): FiguresRig {
  const group = new Group();
  group.name = 'Figuren';

  // Materialien
  const customerCoatMat = new MeshStandardMaterial({
    color: COLORS.coatCustomer,
    roughness: 0.72,
    metalness: 0.02,
  });
  const customerScarfMat = new MeshStandardMaterial({
    color: COLORS.woodMid,
    roughness: 0.76,
    metalness: 0.02,
  });
  const skinMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    roughness: 0.65,
    metalness: 0.0,
  });
  const hairCustomerMat = new MeshStandardMaterial({
    color: COLORS.hairCustomer,
    roughness: 0.74,
    metalness: 0.02,
  });
  const mentorCoatMat = new MeshStandardMaterial({
    color: COLORS.coatMentor,
    roughness: 0.56,
    metalness: 0.04,
  });
  const inkMat = new MeshStandardMaterial({
    color: COLORS.ink,
    roughness: 0.55,
    metalness: 0.14,
  });
  const hairMentorMat = new MeshStandardMaterial({
    color: COLORS.hairMentor,
    roughness: 0.74,
    metalness: 0.02,
  });
  const brassMat = new MeshStandardMaterial({
    color: COLORS.brass,
    roughness: 0.35,
    metalness: 0.65,
  });

  // 1. KUNDIN
  const customer = new Group();
  customer.name = 'Kundin';

  const custBaseFoot = new Mesh(new CylinderGeometry(0.11, 0.12, 0.04, 18), inkMat);
  custBaseFoot.position.y = 0.02;
  custBaseFoot.castShadow = true;
  customer.add(custBaseFoot);

  const custBody = new Mesh(createTurnedBodyGeometry(0.145, 0.105, 0.52), customerCoatMat);
  custBody.position.y = 0.03;
  custBody.castShadow = true;
  custBody.receiveShadow = true;
  customer.add(custBody);

  // Dezenter Schal / Kragen für Kontrast auf Papier & Nacht
  const scarf = new Mesh(new CylinderGeometry(0.088, 0.102, 0.075, 18), customerScarfMat);
  scarf.position.y = 0.54;
  scarf.castShadow = true;
  customer.add(scarf);

  const custHead = new Mesh(new SphereGeometry(0.092, 20, 16), skinMat);
  custHead.position.y = 0.67;
  custHead.castShadow = true;
  customer.add(custHead);

  // Haar-Kappe + kleiner Knoten hinten
  const hairCap = new Mesh(new SphereGeometry(0.096, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairCustomerMat);
  hairCap.position.y = 0.678;
  hairCap.rotation.x = -0.35;
  hairCap.castShadow = true;
  customer.add(hairCap);

  const hairBun = new Mesh(new SphereGeometry(0.042, 14, 12), hairCustomerMat);
  hairBun.position.set(0, 0.67, -0.092);
  hairBun.castShadow = true;
  customer.add(hairBun);

  // Kleine Umhängetasche
  const bag = new Mesh(createRoundedBox(0.045, 0.11, 0.1, 0.012, 2), customerScarfMat);
  bag.position.set(-0.13, 0.31, 0.02);
  bag.castShadow = true;
  customer.add(bag);

  // Arm + Handy für Kapitel 2 (leicht seitlich-vorn gehalten, damit das Leuchten sichtbar bleibt)
  const phonePivot = new Group();
  phonePivot.position.set(0.11, 0.45, 0.06);
  customer.add(phonePivot);

  const phoneBody = new Mesh(createRoundedBox(0.056, 0.10, 0.016, 0.005, 1), inkMat);
  phoneBody.position.set(0.02, 0.045, 0.105);
  phoneBody.rotation.set(-0.48, -0.32, 0);
  phonePivot.add(phoneBody);

  const phoneScreenMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lampWarm,
    emissiveIntensity: 0,
    roughness: 0.18,
  });
  const phoneScreen = new Mesh(createRoundedBox(0.046, 0.086, 0.009, 0.003, 1), phoneScreenMat);
  phoneScreen.position.set(0.017, 0.048, 0.096);
  phoneScreen.rotation.set(-0.48, -0.32, 0);
  phonePivot.add(phoneScreen);

  group.add(customer);

  // 2. MENTOR IN PETROL
  const mentor = new Group();
  mentor.name = 'Mentor';

  const mentorFoot = new Mesh(new CylinderGeometry(0.115, 0.125, 0.045, 18), inkMat);
  mentorFoot.position.y = 0.022;
  mentorFoot.castShadow = true;
  mentor.add(mentorFoot);

  const mentorBody = new Mesh(createTurnedBodyGeometry(0.145, 0.12, 0.58), mentorCoatMat);
  mentorBody.position.y = 0.035;
  mentorBody.castShadow = true;
  mentorBody.receiveShadow = true;
  mentor.add(mentorBody);

  const mentorCollar = new Mesh(new CylinderGeometry(0.095, 0.11, 0.06, 18), inkMat);
  mentorCollar.position.y = 0.60;
  mentor.add(mentorCollar);

  const mentorHead = new Mesh(new SphereGeometry(0.095, 20, 16), skinMat);
  mentorHead.position.y = 0.735;
  mentorHead.castShadow = true;
  mentor.add(mentorHead);

  const mentorHair = new Mesh(new SphereGeometry(0.098, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMentorMat);
  mentorHair.position.y = 0.745;
  mentorHair.rotation.x = -0.22;
  mentor.add(mentorHair);

  group.add(mentor);

  // 3. TRAGBARE MENTOR-LATERNE AN DER LÜCKE
  const mentorLantern = new Group();
  mentorLantern.name = 'MentorLaterne';

  const lBase = new Mesh(new CylinderGeometry(0.075, 0.088, 0.04, 16), inkMat);
  lBase.position.y = 0.02;
  lBase.castShadow = true;
  mentorLantern.add(lBase);

  const lGlassMat = new MeshStandardMaterial({
    color: COLORS.paperWarm,
    emissive: COLORS.lamp,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const lGlass = new Mesh(new CylinderGeometry(0.06, 0.06, 0.15, 16), lGlassMat);
  lGlass.position.y = 0.115;
  mentorLantern.add(lGlass);

  const lTop = new Mesh(new CylinderGeometry(0.02, 0.086, 0.06, 16), inkMat);
  lTop.position.y = 0.215;
  lTop.castShadow = true;
  mentorLantern.add(lTop);

  const lHandle = new Mesh(new CylinderGeometry(0.008, 0.008, 0.07, 8), brassMat);
  lHandle.position.y = 0.26;
  mentorLantern.add(lHandle);

  const mentorLight = new PointLight(COLORS.lamp, 0, 5.2, 1.7);
  mentorLight.position.set(0, 0.24, 0);
  mentorLantern.add(mentorLight);

  group.add(mentorLantern);

  // Hilfsvektoren ohne Allokation pro Frame
  const tmpPos = new Vector3();
  const tmpTan = new Vector3();
  const mentorStart = new Vector3(1.65, 0, 1.15);
  const mentorStand = new Vector3(1.38, 0, 2.02);
  const mentorEvening = new Vector3(1.52, 0, 1.65);
  const lanternSpot = new Vector3(0.86, 0.015, 2.24);

  return {
    group,
    mentorLight,
    update(p: number, timeSec: number, reducedMotion: boolean) {
      // --- Kundin entlang des Rundwegs bewegen ---
      let custU = pathRig.customerStopU;
      let isWalking = false;

      if (p < 0.23) {
        const walkOut = easeInOutCubic(clamp(p / 0.23, 0, 1));
        custU = lerp(0.055, pathRig.customerStopU, walkOut);
        isWalking = walkOut > 0.01 && walkOut < 0.99;
      } else if (p <= 0.81) {
        custU = pathRig.customerStopU;
      } else {
        const walkBack = easeInOutCubic(clamp((p - 0.81) / 0.16, 0, 1));
        custU = lerp(pathRig.customerStopU, 0.995, walkBack);
        isWalking = walkBack > 0.01 && walkBack < 0.99;
      }

      const posOnCurve = pathRig.curve.getPointAt(custU % 1);
      const tanOnCurve = pathRig.curve.getTangentAt(custU % 1).normalize();
      tmpPos.copy(posOnCurve);

      // In Kapitel 5 am Ende sanft über die Türschwelle in den hellen Laden eintreten
      if (p > 0.94) {
        const enterT = easeInOutCubic(clamp((p - 0.94) / 0.055, 0, 1));
        tmpPos.lerp(doorInsideWorld, enterT);
      }

      const bob = isWalking ? Math.abs(Math.sin(p * 110)) * 0.022 : 0;
      const idleBreath = reducedMotion ? 0 : Math.sin(timeSec * 2.0) * 0.005;
      customer.position.set(tmpPos.x, 0.052 + bob + idleBreath, tmpPos.z);

      // Blickrichtung: entlang der Tangente, am Lücken-Stopp leicht in die Lücke
      tmpTan.copy(tanOnCurve);
      if (p >= 0.23 && p <= 0.81) {
        tmpTan.copy(pathRig.gapCenter).sub(tmpPos).normalize();
      }
      const targetYaw = Math.atan2(tmpTan.x, tmpTan.z);
      customer.rotation.y = targetYaw;

      // Handy-Beleuchtung in Kapitel 2 (.2–.4)
      const phoneActive = smoothstep(0.20, 0.25, p) * (1 - smoothstep(0.39, 0.44, p));
      // Im Konflikt-Kapitel leicht im Dreiviertelprofil zur Kamera & Lücke drehen, damit das Handy leuchtet
      customer.rotation.y = targetYaw - phoneActive * 0.72;
      phonePivot.visible = phoneActive > 0.02;
      phonePivot.rotation.x = lerp(0.5, -0.12, phoneActive);
      phoneScreenMat.emissiveIntensity = phoneActive * 3.8;

      // --- Mentor & Laterne ab Kapitel 3 (.4–.6) ---
      const mentorAppear = smoothstep(0.38, 0.44, p);
      if (mentorAppear <= 0.01) {
        mentor.visible = false;
        mentorLantern.visible = false;
        mentorLight.intensity = 0;
      } else {
        mentor.visible = true;
        const walkIn = easeInOutCubic(clamp((p - 0.39) / 0.09, 0, 1));
        const stepAside = easeInOutCubic(clamp((p - 0.82) / 0.10, 0, 1));

        const mx = lerp(lerp(mentorStart.x, mentorStand.x, walkIn), mentorEvening.x, stepAside);
        const mz = lerp(lerp(mentorStart.z, mentorStand.z, walkIn), mentorEvening.z, stepAside);
        const mentorBob = walkIn > 0.02 && walkIn < 0.98 ? Math.abs(Math.sin(p * 120)) * 0.018 : 0;

        mentor.position.set(mx, 0.015 + mentorBob, mz);
        mentor.scale.setScalar(lerp(0.65, 1.0, mentorAppear));

        // Mentor blickt zur Lücke, im Ergebnis-Kapitel zur zurückkehrenden Kundin
        const lookTarget = p > 0.84 ? customer.position : pathRig.gapCenter;
        const lookYaw = Math.atan2(lookTarget.x - mx, lookTarget.z - mz);
        mentor.rotation.y = lookYaw;

        // Laterne wird vom Mentor an die Lücke gestellt (ab p ~ 0.45)
        const placeT = easeInOutCubic(clamp((p - 0.44) / 0.07, 0, 1));
        const lanternLift = lerp(0.36, 0, placeT);
        const lanternX = lerp(mx - 0.15, lanternSpot.x, placeT);
        const lanternZ = lerp(mz + 0.15, lanternSpot.z, placeT);

        mentorLantern.visible = placeT > 0.02;
        mentorLantern.position.set(lanternX, lanternSpot.y + lanternLift, lanternZ);
        mentorLantern.scale.setScalar(lerp(0.6, 1.0, placeT));

        const lanternGlow =
          smoothstep(0.45, 0.51, p) * (1 - smoothstep(0.79, 0.86, p));
        const flicker = reducedMotion ? 1 : 1 + Math.sin(timeSec * 3.1) * 0.04;
        lGlassMat.emissiveIntensity = lanternGlow * 2.5 * flicker;
        mentorLight.intensity = lanternGlow * 4.2 * flicker;
      }
    },
  };
}
