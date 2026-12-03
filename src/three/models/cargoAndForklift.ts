import * as THREE from 'three';
import { SceneMaterials } from '../materials';

export interface CargoPalletHandle {
  group: THREE.Group;
  code: string;
  weightKg: number;
}

export interface ForkliftModelHandle {
  group: THREE.Group;
  forkAttachPoint: THREE.Group;
  setForkHeight: (meters: number) => void;
  driveForward: (signedForwardMeters: number, steerAngle?: number) => void;
  dispose: () => void;
}

export interface SharedCargoGeometries {
  runnerGeo: THREE.BoxGeometry;
  blockGeo: THREE.BoxGeometry;
  deckGeo: THREE.BoxGeometry;
  boxTallGeo: THREE.BoxGeometry;
  boxMidGeo: THREE.BoxGeometry;
  boxWideGeo: THREE.BoxGeometry;
  strapGeo: THREE.BoxGeometry;
  dispose: () => void;
}

export function createSharedCargoGeometries(): SharedCargoGeometries {
  const runnerGeo = new THREE.BoxGeometry(1.18, 0.025, 0.1);
  const blockGeo = new THREE.BoxGeometry(0.12, 0.085, 0.1);
  const deckGeo = new THREE.BoxGeometry(0.16, 0.024, 0.98);
  const boxTallGeo = new THREE.BoxGeometry(0.54, 0.58, 0.44);
  const boxMidGeo = new THREE.BoxGeometry(0.54, 0.48, 0.44);
  const boxWideGeo = new THREE.BoxGeometry(1.08, 0.5, 0.88);
  const strapGeo = new THREE.BoxGeometry(1.11, 0.52, 0.02);

  return {
    runnerGeo,
    blockGeo,
    deckGeo,
    boxTallGeo,
    boxMidGeo,
    boxWideGeo,
    strapGeo,
    dispose: () => {
      runnerGeo.dispose();
      blockGeo.dispose();
      deckGeo.dispose();
      boxTallGeo.dispose();
      boxMidGeo.dispose();
      boxWideGeo.dispose();
      strapGeo.dispose();
    },
  };
}

export function createCargoPalletUnit(
  index: number,
  shared: SharedCargoGeometries,
  materials: SceneMaterials,
): CargoPalletHandle {
  const group = new THREE.Group();
  group.name = `CargoPallet_${index + 1}`;

  // 3 bottom stringers
  for (const zPos of [-0.42, 0, 0.42]) {
    const runner = new THREE.Mesh(shared.runnerGeo, materials.palletWood);
    runner.position.set(0, 0.0125, zPos);
    runner.castShadow = true;
    runner.receiveShadow = true;
    group.add(runner);

    // 3 spacer blocks per stringer
    for (const xPos of [-0.5, 0, 0.5]) {
      const block = new THREE.Mesh(shared.blockGeo, materials.palletWood);
      block.position.set(xPos, 0.0675, zPos);
      block.castShadow = true;
      group.add(block);
    }
  }

  // 5 top deck planks (top sits at y = 0.134)
  for (let p = 0; p < 5; p++) {
    const xPos = -0.48 + p * 0.24;
    const deck = new THREE.Mesh(shared.deckGeo, materials.palletWood);
    deck.position.set(xPos, 0.122, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);
  }

  const baseY = 0.134;
  const boxMaterials = [materials.cargoKraft, materials.cargoLight, materials.cargoPriority];

  // Lower tier: 4 boxes (2x2) or 1 wide base crate depending on index
  if (index % 3 === 0) {
    const wideLower = new THREE.Mesh(shared.boxWideGeo, boxMaterials[index % 3]);
    wideLower.position.set(0, baseY + 0.25, 0);
    wideLower.castShadow = true;
    wideLower.receiveShadow = true;
    group.add(wideLower);

    // Poly straps
    for (const sz of [-0.28, 0.28]) {
      const strap = new THREE.Mesh(shared.strapGeo, materials.cargoStrap);
      strap.position.set(0, baseY + 0.25, sz);
      group.add(strap);
    }

    // Upper tier: 4 smaller cartons
    for (const bx of [-0.275, 0.275]) {
      for (const bz of [-0.225, 0.225]) {
        const upperMat = boxMaterials[(index + (bx > 0 ? 1 : 0)) % 3];
        const box = new THREE.Mesh(shared.boxMidGeo, upperMat);
        box.position.set(bx, baseY + 0.5 + 0.24, bz);
        box.castShadow = true;
        box.receiveShadow = true;
        group.add(box);
      }
    }
  } else {
    // 2x2 lower tier + 2x2 upper tier
    for (const bx of [-0.28, 0.28]) {
      for (const bz of [-0.23, 0.23]) {
        const lowerMat = boxMaterials[(index + (bz > 0 ? 1 : 0)) % 3];
        const boxLower = new THREE.Mesh(shared.boxTallGeo, lowerMat);
        boxLower.position.set(bx, baseY + 0.29, bz);
        boxLower.castShadow = true;
        boxLower.receiveShadow = true;
        group.add(boxLower);

        const upperMat = boxMaterials[(index + (bx > 0 ? 2 : 0)) % 3];
        const boxUpper = new THREE.Mesh(shared.boxMidGeo, upperMat);
        boxUpper.position.set(bx, baseY + 0.58 + 0.24, bz);
        boxUpper.castShadow = true;
        boxUpper.receiveShadow = true;
        group.add(boxUpper);
      }
    }
  }

  const code = `PLT-${String(index + 1).padStart(2, '0')}`;
  const weightKg = 1140 + ((index * 135) % 380);

  return { group, code, weightKg };
}

export function createForkliftModel(materials: SceneMaterials): ForkliftModelHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = 'ElectricForklift';

  // Extruded counterweight & chassis side profile (length along X, facing -X toward container)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.85, 0.22);
  bodyShape.lineTo(0.85, 0.22);
  bodyShape.quadraticCurveTo(1.12, 0.24, 1.15, 0.62);
  bodyShape.lineTo(1.06, 0.98);
  bodyShape.lineTo(0.42, 0.98);
  bodyShape.lineTo(0.28, 0.62);
  bodyShape.lineTo(-0.55, 0.62);
  bodyShape.lineTo(-0.68, 0.92);
  bodyShape.lineTo(-0.85, 0.92);
  bodyShape.closePath();

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.06,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
  );
  bodyGeo.translate(0, 0, -0.53);

  const chassisBody = new THREE.Mesh(bodyGeo, materials.forkliftBody);
  chassisBody.castShadow = true;
  chassisBody.receiveShadow = true;
  group.add(chassisBody);

  // Dark lower skirt / counterweight bumper
  const skirtGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.18, 1.02));
  const skirt = new THREE.Mesh(skirtGeo, materials.forkliftSlate);
  skirt.position.set(0.14, 0.22, 0);
  skirt.castShadow = true;
  group.add(skirt);

  // 4 Industrial Tires + Alloy Hubs
  const frontTireGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 24));
  frontTireGeo.rotateX(Math.PI / 2);
  const frontHubGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.21, 16));
  frontHubGeo.rotateX(Math.PI / 2);

  const rearTireGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.16, 20));
  rearTireGeo.rotateX(Math.PI / 2);
  const rearHubGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.17, 16));
  rearHubGeo.rotateX(Math.PI / 2);

  const wheels: THREE.Group[] = [];
  const rearSteerPivots: THREE.Group[] = [];

  for (const zSign of [-1, 1]) {
    // Front drive wheel (near mast at x = -0.62)
    const fwGroup = new THREE.Group();
    fwGroup.position.set(-0.62, 0.26, zSign * 0.53);
    const ft = new THREE.Mesh(frontTireGeo, materials.tireRubber);
    ft.castShadow = true;
    const fh = new THREE.Mesh(frontHubGeo, materials.galvanizedHardware);
    fwGroup.add(ft, fh);
    group.add(fwGroup);
    wheels.push(fwGroup);

    // Rear steer wheel (at x = +0.76)
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0.76, 0.21, zSign * 0.48);
    const rwGroup = new THREE.Group();
    const rt = new THREE.Mesh(rearTireGeo, materials.tireRubber);
    rt.castShadow = true;
    const rh = new THREE.Mesh(rearHubGeo, materials.galvanizedHardware);
    rwGroup.add(rt, rh);
    steerPivot.add(rwGroup);
    group.add(steerPivot);
    wheels.push(rwGroup);
    rearSteerPivots.push(steerPivot);
  }

  // Operator Seat & Steering Column
  const seatBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.4)),
    materials.forkliftSlate,
  );
  seatBase.position.set(0.08, 0.68, 0);
  const seatBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.42, 0.38)),
    materials.forkliftSlate,
  );
  seatBack.position.set(0.24, 0.88, 0);
  group.add(seatBase, seatBack);

  const steerCol = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.035, 0.46, 10)),
    materials.forkliftSlate,
  );
  steerCol.position.set(-0.36, 0.94, 0);
  steerCol.rotation.z = -0.35;
  const steerWheel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.13, 0.02, 8, 20)),
    materials.tireRubber,
  );
  steerWheel.position.set(-0.28, 1.14, 0);
  steerWheel.rotation.y = Math.PI / 2;
  steerWheel.rotation.x = 1.15;
  group.add(steerCol, steerWheel);

  // ROPS Safety Cage Pillars & Overhead Slats
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.15, 0.06));
  for (const zSign of [-1, 1]) {
    const frontPillar = new THREE.Mesh(pillarGeo, materials.forkliftSlate);
    frontPillar.position.set(-0.56, 1.44, zSign * 0.45);
    frontPillar.rotation.z = -0.14;
    frontPillar.castShadow = true;
    group.add(frontPillar);

    const rearPillar = new THREE.Mesh(pillarGeo, materials.forkliftSlate);
    rearPillar.position.set(0.46, 1.46, zSign * 0.45);
    rearPillar.rotation.z = 0.08;
    rearPillar.castShadow = true;
    group.add(rearPillar);

    const sideHeader = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.0, 0.06, 0.06)),
      materials.forkliftSlate,
    );
    sideHeader.position.set(-0.04, 2.0, zSign * 0.45);
    sideHeader.castShadow = true;
    group.add(sideHeader);
  }

  for (let s = 0; s < 5; s++) {
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.035, 0.92)),
      materials.forkliftSlate,
    );
    slat.position.set(-0.4 + s * 0.2, 2.02, 0);
    group.add(slat);
  }

  // Amber rear safety beacon
  const beacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 12)),
    materials.safetyAmber,
  );
  beacon.position.set(0.42, 2.08, 0);
  group.add(beacon);

  // Stylized Seated Operator (matching Image 1 aesthetic)
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0.06, 0.72, 0);
  const torso = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.44, 0.34)),
    materials.operatorVestBlue,
  );
  torso.position.set(0.04, 0.24, 0);
  torso.castShadow = true;
  const thighs = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.32)),
    materials.operatorSuitNavy,
  );
  thighs.position.set(-0.1, 0.05, 0);
  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 16, 16)),
    materials.operatorSkin,
  );
  head.position.set(0.02, 0.56, 0);
  const helmet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.128, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    materials.operatorHelmet,
  );
  helmet.position.set(0.02, 0.58, 0);
  helmet.castShadow = true;
  const armGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.08));
  for (const zSign of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, materials.operatorShirt);
    arm.position.set(-0.14, 0.36, zSign * 0.18);
    arm.rotation.z = 0.25;
    driverGroup.add(arm);
  }
  driverGroup.add(torso, thighs, head, helmet);
  group.add(driverGroup);

  // Hydraulic Mast Assembly (at front x = -0.94)
  const mastGroup = new THREE.Group();
  mastGroup.position.set(-0.94, 0.22, 0);
  group.add(mastGroup);

  const mastRailGeo = trackGeo(new THREE.BoxGeometry(0.08, 2.05, 0.08));
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(mastRailGeo, materials.forkliftSlate);
    rail.position.set(0, 1.02, zSign * 0.36);
    rail.castShadow = true;
    mastGroup.add(rail);
  }
  const mastCross = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.07, 0.08, 0.78)),
    materials.forkliftSlate,
  );
  mastCross.position.set(0, 2.02, 0);
  const liftCylinder = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 12)),
    materials.galvanizedHardware,
  );
  liftCylinder.position.set(0.03, 0.95, 0);
  mastGroup.add(mastCross, liftCylinder);

  // Movable Fork Carriage & Dual Forged Steel Forks
  const forkCarriage = new THREE.Group();
  forkCarriage.position.set(-0.08, 0.06, 0);
  mastGroup.add(forkCarriage);

  const backrest = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.05, 0.65, 0.86)),
    materials.forkliftSlate,
  );
  backrest.position.set(0, 0.32, 0);
  backrest.castShadow = true;
  forkCarriage.add(backrest);

  const forkVerticalGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.38, 0.11));
  const forkBladeGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.038, 0.11));
  for (const zSign of [-1, 1]) {
    const fv = new THREE.Mesh(forkVerticalGeo, materials.forkliftForkSteel);
    fv.position.set(-0.04, 0.19, zSign * 0.24);
    const fb = new THREE.Mesh(forkBladeGeo, materials.forkliftForkSteel);
    fb.position.set(-0.6, 0.019, zSign * 0.24);
    fb.castShadow = true;
    fb.receiveShadow = true;
    forkCarriage.add(fv, fb);
  }

  // Attachment point for carried cargo pallet (calibrated so forkHeight=0.03 rests pallet flush on ground)
  const forkAttachPoint = new THREE.Group();
  forkAttachPoint.position.set(-0.7, -0.025, 0);
  forkCarriage.add(forkAttachPoint);

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.6, 1.7)),
    materials.contactShadow,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0.1, 0.008, 0);
  group.add(shadowPlane);

  const setForkHeight = (meters: number) => {
    const h = THREE.MathUtils.clamp(meters, 0.0, 1.4);
    // mastGroup sits at y=0.22; forkCarriage world Y = 0.03 + h so forks slide cleanly inside pallet pockets (0.03..0.068)
    forkCarriage.position.y = 0.03 + h - 0.22;
  };

  const driveForward = (signedForwardMeters: number, steerAngle = 0) => {
    const frontAngle = signedForwardMeters / 0.26;
    const rearAngle = signedForwardMeters / 0.21;
    wheels[0].rotation.z += frontAngle;
    wheels[2].rotation.z += frontAngle;
    wheels[1].rotation.z += rearAngle;
    wheels[3].rotation.z += rearAngle;

    rearSteerPivots.forEach((p) => {
      p.rotation.y = THREE.MathUtils.clamp(steerAngle, -0.65, 0.65);
    });
  };

  const dispose = () => {
    disposableGeometries.forEach((g) => g.dispose());
  };

  return {
    group,
    forkAttachPoint,
    setForkHeight,
    driveForward,
    dispose,
  };
}
