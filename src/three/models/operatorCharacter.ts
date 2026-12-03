import * as THREE from 'three';
import { SceneMaterials } from '../materials';

export interface OperatorCharacterHandle {
  group: THREE.Group;
  headPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  torsoPivot: THREE.Group;
  dispose: () => void;
}

export interface OperatorBuildOptions {
  pose: 'standing' | 'seated';
  vestMaterial: THREE.Material;
  prop?: 'tablet' | 'clipboard' | 'none';
  hairColor?: number;
  skinTone?: number;
}

/**
 * Builds a smooth, multi-part articulated industrial logistics character
 * using CapsuleGeometry, CylinderGeometry, SphereGeometry, and beveled ExtrudeGeometry
 * with natural anatomical proportions and bottom-center ground pivot (y = 0).
 */
export function createOperatorCharacter(
  materials: SceneMaterials,
  options: OperatorBuildOptions,
): OperatorCharacterHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  const group = new THREE.Group();
  group.name = options.pose === 'seated' ? 'SeatedForkliftOperator' : 'DockOperator';

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: options.hairColor ?? 0x2b211a,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const skinMat = options.skinTone
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: options.skinTone,
          roughness: 0.72,
          metalness: 0.02,
        }),
      )
    : materials.operatorSkin;

  // --- 1. Lower Body (Legs & Sculpted Work Boots) ---
  const hipPivot = new THREE.Group();
  group.add(hipPivot);

  const bootUpperGeo = trackGeo(new THREE.CapsuleGeometry(0.055, 0.09, 6, 12));
  const bootSoleGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.028, 0.21));
  const shoeToeGeo = trackGeo(new THREE.SphereGeometry(0.058, 12, 10));

  if (options.pose === 'standing') {
    const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.28, 8, 14));
    const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.056, 0.28, 8, 14));

    for (const side of [-1, 1]) {
      const legX = side * 0.105;

      // Thigh
      const thigh = new THREE.Mesh(thighGeo, materials.operatorSuitNavy);
      thigh.position.set(legX, 0.64, 0);
      thigh.castShadow = true;
      thigh.receiveShadow = true;
      hipPivot.add(thigh);

      // Shin
      const shin = new THREE.Mesh(shinGeo, materials.operatorSuitNavy);
      shin.position.set(legX, 0.30, 0.01);
      shin.castShadow = true;
      shin.receiveShadow = true;
      hipPivot.add(shin);

      // Sculpted work boot
      const bootGroup = new THREE.Group();
      bootGroup.position.set(legX, 0.014, 0.045);

      const sole = new THREE.Mesh(bootSoleGeo, materials.rubberGasket);
      sole.position.set(0, 0, 0);
      sole.castShadow = true;

      const ankle = new THREE.Mesh(bootUpperGeo, materials.forkliftSlate);
      ankle.position.set(0, 0.06, -0.035);
      ankle.castShadow = true;

      const toe = new THREE.Mesh(shoeToeGeo, materials.forkliftSlate);
      toe.scale.set(0.95, 0.65, 1.3);
      toe.position.set(0, 0.042, 0.045);
      toe.castShadow = true;

      bootGroup.add(sole, ankle, toe);
      hipPivot.add(bootGroup);
    }
  } else {
    // Seated pose (hips at y = 0.06 above seat cushion, knees bent forward toward -X in local forklift coords;
    // character faces +Z in own local space, so legs extend forward along +Z)
    const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.066, 0.26, 8, 14));
    const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.054, 0.26, 8, 14));

    for (const side of [-1, 1]) {
      const legX = side * 0.105;

      const thigh = new THREE.Mesh(thighGeo, materials.operatorSuitNavy);
      thigh.rotation.x = Math.PI / 2 - 0.08;
      thigh.position.set(legX, 0.07, 0.17);
      thigh.castShadow = true;
      hipPivot.add(thigh);

      const shin = new THREE.Mesh(shinGeo, materials.operatorSuitNavy);
      shin.rotation.x = 0.15;
      shin.position.set(legX, -0.10, 0.34);
      shin.castShadow = true;
      hipPivot.add(shin);

      const boot = new THREE.Mesh(bootSoleGeo, materials.forkliftSlate);
      boot.position.set(legX, -0.26, 0.38);
      hipPivot.add(boot);
    }
  }

  // --- 2. Pelvis & Torso (Contoured Shirt + High-Vis Safety Vest with Reflective Bands) ---
  const baseTorsoY = options.pose === 'standing' ? 0.84 : 0.08;
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, baseTorsoY, 0);
  group.add(torsoPivot);

  // Pelvis belt transition
  const pelvis = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.145, 0.15, 0.12, 16)),
    materials.operatorSuitNavy,
  );
  pelvis.scale.set(1.15, 1, 0.78);
  pelvis.position.set(0, 0.04, 0);
  pelvis.castShadow = true;
  torsoPivot.add(pelvis);

  // Belt buckle detail
  const beltBuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.036, 0.025)),
    materials.galvanizedHardware,
  );
  beltBuckle.position.set(0, 0.06, 0.118);
  torsoPivot.add(beltBuckle);

  // Inner shirt torso (smooth rounded capsule scaled anatomically)
  const chestInner = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.148, 0.24, 10, 18)),
    materials.operatorShirt,
  );
  chestInner.scale.set(1.18, 1, 0.76);
  chestInner.position.set(0, 0.28, 0);
  chestInner.castShadow = true;
  chestInner.receiveShadow = true;
  torsoPivot.add(chestInner);

  // Tailored High-Vis Vest body (slightly proud of shirt)
  const vestBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.165, 0.152, 0.38, 18)),
    options.vestMaterial,
  );
  vestBody.scale.set(1.14, 1, 0.78);
  vestBody.position.set(0, 0.27, 0);
  vestBody.castShadow = true;
  vestBody.receiveShadow = true;
  torsoPivot.add(vestBody);

  // Vest shoulder straps & crisp collar opening
  const strapGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.06, 0.22));
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(strapGeo, options.vestMaterial);
    strap.position.set(side * 0.105, 0.455, 0);
    strap.rotation.z = -side * 0.12;
    strap.castShadow = true;
    torsoPivot.add(strap);
  }

  // Dual horizontal reflective safety stripes + chest radio clip
  for (const bandY of [0.16, 0.28]) {
    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.167, 0.164, 0.035, 18)),
      materials.operatorShirt,
    );
    band.scale.set(1.15, 1, 0.795);
    band.position.set(0, bandY, 0);
    torsoPivot.add(band);
  }

  // Vertical shoulder reflective strips
  const vStripeGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.17, 0.245));
  for (const side of [-1, 1]) {
    const vs = new THREE.Mesh(vStripeGeo, materials.operatorShirt);
    vs.position.set(side * 0.105, 0.39, 0);
    torsoPivot.add(vs);
  }

  // Chest ID badge / radio transceiver
  const badge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 0.065, 0.02)),
    materials.forkliftSlate,
  );
  badge.position.set(-0.09, 0.37, 0.128);
  torsoPivot.add(badge);

  // --- 3. Articulated Arms, Elbows, Hands & Props ---
  const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.056, 12, 12));
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.18, 6, 12));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.17, 6, 12));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.044, 12, 10));

  const buildArm = (side: -1 | 1, armRole: 'tablet' | 'clipboard' | 'wheel' | 'idle') => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.215, 0.43, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, materials.operatorShirt);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, materials.operatorShirt);
    upperArm.position.set(side * 0.01, -0.11, 0);
    upperArm.rotation.z = side * 0.1;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(side * 0.02, -0.22, 0);
    armPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(0, -0.10, 0);
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.scale.set(0.9, 1.15, 0.8);
    hand.position.set(0, -0.22, 0);
    hand.castShadow = true;
    elbowPivot.add(hand);

    if (armRole === 'wheel') {
      armPivot.rotation.x = -0.82;
      armPivot.rotation.z = -side * 0.12;
      elbowPivot.rotation.x = -0.58;
      elbowPivot.rotation.y = -side * 0.25;
    } else if (armRole === 'tablet' && side === 1) {
      armPivot.rotation.x = -0.45;
      elbowPivot.rotation.x = -0.95;
      elbowPivot.rotation.y = -0.35;

      // Ruggedized RFID Handheld Scanner Tablet
      const tabletBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.022, 0.23)),
        materials.forkliftSlate,
      );
      tabletBody.position.set(-0.04, -0.22, 0.09);
      tabletBody.rotation.x = 0.25;
      tabletBody.castShadow = true;

      const tabletScreen = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.145, 0.185)),
        materials.scannerScreen,
      );
      tabletScreen.position.set(-0.04, -0.207, 0.09);
      tabletScreen.rotation.x = -Math.PI / 2 + 0.25;

      elbowPivot.add(tabletBody, tabletScreen);
    } else if (armRole === 'clipboard' && side === -1) {
      armPivot.rotation.x = -0.32;
      elbowPivot.rotation.x = -0.85;
      elbowPivot.rotation.y = 0.22;

      const clipboard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.19, 0.015, 0.25)),
        materials.palletWood,
      );
      clipboard.position.set(0.03, -0.22, 0.09);
      clipboard.rotation.x = 0.18;

      const paper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.006, 0.21)),
        materials.operatorShirt,
      );
      paper.position.set(0.03, -0.21, 0.09);
      paper.rotation.x = 0.18;

      elbowPivot.add(clipboard, paper);
    } else {
      armPivot.rotation.x = -0.06;
      armPivot.rotation.z = side * 0.08;
      elbowPivot.rotation.x = -0.22;
    }

    torsoPivot.add(armPivot);
    return armPivot;
  };

  const leftArmRole =
    options.pose === 'seated' ? 'wheel' : options.prop === 'clipboard' ? 'clipboard' : 'idle';
  const rightArmRole =
    options.pose === 'seated' ? 'wheel' : options.prop === 'tablet' ? 'tablet' : 'idle';

  const leftArmPivot = buildArm(-1, leftArmRole);
  const rightArmPivot = buildArm(1, rightArmRole);

  // --- 4. Neck, Sculpted Head, Hair & Multi-Part Safety Helmet ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.49, 0);
  torsoPivot.add(headPivot);

  // Neck
  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.09, 12)),
    skinMat,
  );
  neck.position.set(0, 0.03, 0);
  headPivot.add(neck);

  // Head cranium + jawline contour
  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.118, 20, 18)),
    skinMat,
  );
  headMesh.scale.set(0.94, 1.06, 0.98);
  headMesh.position.set(0, 0.155, 0.01);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  // Subtle nose bridge & ears for recognizable clean silhouette
  const nose = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.014, 0.022, 4, 8)),
    skinMat,
  );
  nose.position.set(0, 0.145, 0.118);
  nose.rotation.x = -0.25;
  headPivot.add(nose);

  const earGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 10));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.55, 1.1, 0.75);
    ear.position.set(side * 0.11, 0.15, 0.0);
    headPivot.add(ear);
  }

  // Hair cap at back/sides under helmet
  const hairBack = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.119, 16, 12, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.44)),
    hairMat,
  );
  hairBack.scale.set(0.95, 1.04, 0.98);
  hairBack.position.set(0, 0.158, -0.008);
  headPivot.add(hairBack);

  // Multi-part Industrial Safety Helmet (Dome + Center Crest Rib + Front Visor Brim + Rear Suspension)
  const helmetGroup = new THREE.Group();
  helmetGroup.position.set(0, 0.185, 0.008);
  helmetGroup.rotation.x = -0.08;

  const helmetDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.136, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    materials.operatorHelmet,
  );
  helmetDome.scale.set(0.96, 1.02, 1.04);
  helmetDome.castShadow = true;
  helmetGroup.add(helmetDome);

  // Top reinforcement ridge
  const crest = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.018, 0.15, 6, 10)),
    materials.operatorHelmet,
  );
  crest.rotation.x = Math.PI / 2;
  crest.position.set(0, 0.13, -0.01);
  helmetGroup.add(crest);

  // Front curved visor brim
  const brim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.145, 0.152, 0.016, 20, 1, false, -Math.PI * 0.36, Math.PI * 0.72)),
    materials.operatorHelmet,
  );
  brim.position.set(0, 0.006, 0.032);
  brim.rotation.x = 0.08;
  brim.castShadow = true;
  helmetGroup.add(brim);

  // Blue corporate accent band on helmet front
  const helmetStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.022, 0.015)),
    materials.forkliftBody,
  );
  helmetStripe.position.set(0, 0.055, 0.136);
  helmetGroup.add(helmetStripe);

  headPivot.add(helmetGroup);

  // Ground contact shadow for standing crew
  if (options.pose === 'standing') {
    const shadow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.82, 0.82)),
      materials.contactShadow,
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.006, 0);
    group.add(shadow);
  }

  const dispose = () => {
    disposableGeometries.forEach((g) => g.dispose());
    disposableMaterials.forEach((m) => m.dispose());
  };

  return {
    group,
    headPivot,
    rightArmPivot,
    leftArmPivot,
    torsoPivot,
    dispose,
  };
}
