import * as THREE from 'three';
import { SceneMaterials } from '../materials';
import { createOperatorCharacter } from './operatorCharacter';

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
  shrinkWrapGeo: THREE.BoxGeometry;
  dispose: () => void;
}

export function createSharedCargoGeometries(): SharedCargoGeometries {
  const runnerGeo = new THREE.BoxGeometry(1.16, 0.025, 0.095);
  const blockGeo = new THREE.BoxGeometry(0.12, 0.085, 0.095);
  const deckGeo = new THREE.BoxGeometry(0.16, 0.024, 0.92);
  const boxTallGeo = new THREE.BoxGeometry(0.52, 0.58, 0.42);
  const boxMidGeo = new THREE.BoxGeometry(0.52, 0.48, 0.42);
  const boxWideGeo = new THREE.BoxGeometry(1.06, 0.5, 0.84);
  const strapGeo = new THREE.BoxGeometry(1.09, 0.52, 0.02);
  const shrinkWrapGeo = new THREE.BoxGeometry(1.09, 0.98, 0.88);

  return {
    runnerGeo,
    blockGeo,
    deckGeo,
    boxTallGeo,
    boxMidGeo,
    boxWideGeo,
    strapGeo,
    shrinkWrapGeo,
    dispose: () => {
      runnerGeo.dispose();
      blockGeo.dispose();
      deckGeo.dispose();
      boxTallGeo.dispose();
      boxMidGeo.dispose();
      boxWideGeo.dispose();
      strapGeo.dispose();
      shrinkWrapGeo.dispose();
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
  for (const zPos of [-0.39, 0, 0.39]) {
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

  // Glossy protective stretch-wrap sleeve on alternating pallets
  if (index % 2 === 1) {
    const wrap = new THREE.Mesh(shared.shrinkWrapGeo, materials.shrinkWrap);
    wrap.position.set(0, baseY + 0.51, 0);
    group.add(wrap);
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

  // Sculpted container-stuffing forklift counterweight & chassis with carved wheel arches
  // Total body width = 0.72m (Z: -0.36..+0.36) so wheels sit cleanly outside/inside arches with zero clipping
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.84, 0.54);
  bodyShape.lineTo(-0.34, 0.54);
  bodyShape.lineTo(-0.28, 0.24);
  bodyShape.lineTo(0.46, 0.24);
  bodyShape.lineTo(0.54, 0.48);
  bodyShape.lineTo(0.98, 0.48);
  bodyShape.lineTo(1.12, 0.66);
  bodyShape.lineTo(1.05, 0.98);
  bodyShape.lineTo(0.42, 0.98);
  bodyShape.lineTo(0.28, 0.62);
  bodyShape.lineTo(-0.54, 0.62);
  bodyShape.lineTo(-0.68, 0.9);
  bodyShape.lineTo(-0.84, 0.9);
  bodyShape.closePath();

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    }),
  );
  bodyGeo.translate(0, 0, -0.34);

  const chassisBody = new THREE.Mesh(bodyGeo, materials.forkliftBody);
  chassisBody.castShadow = true;
  chassisBody.receiveShadow = true;
  group.add(chassisBody);

  // Dark lower chassis belly & counterweight skirt strictly between axle clearances (never touching tires)
  const centerSkirt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.14, 0.7)),
    materials.forkliftSlate,
  );
  centerSkirt.position.set(0.09, 0.21, 0);
  centerSkirt.castShadow = true;
  group.add(centerSkirt);

  const rearLowerWeight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.22, 0.68)),
    materials.forkliftSlate,
  );
  rearLowerWeight.position.set(0.99, 0.35, 0);
  rearLowerWeight.castShadow = true;
  group.add(rearLowerWeight);

  // Drive & steer axle shafts bridging chassis to wheels cleanly
  const frontAxleShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 12)),
    materials.forkliftSlate,
  );
  frontAxleShaft.rotation.x = Math.PI / 2;
  frontAxleShaft.position.set(-0.58, 0.24, 0);
  group.add(frontAxleShaft);

  const rearAxleShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 12)),
    materials.forkliftSlate,
  );
  rearAxleShaft.rotation.x = Math.PI / 2;
  rearAxleShaft.position.set(0.74, 0.19, 0);
  group.add(rearAxleShaft);

  // 4 Industrial Tires + Alloy Hubs + Lug Caps (total width = 0.95m -> outer edge ±0.475m, clears container door posts cleanly)
  const frontRadius = 0.24;
  const rearRadius = 0.19;
  const frontTireGeo = trackGeo(new THREE.CylinderGeometry(frontRadius, frontRadius, 0.15, 24));
  frontTireGeo.rotateX(Math.PI / 2);
  const frontRimGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.156, 18));
  frontRimGeo.rotateX(Math.PI / 2);
  const frontCapGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.168, 12));
  frontCapGeo.rotateX(Math.PI / 2);
  const spokeBarGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.028, 0.162));

  const rearTireGeo = trackGeo(new THREE.CylinderGeometry(rearRadius, rearRadius, 0.125, 20));
  rearTireGeo.rotateX(Math.PI / 2);
  const rearRimGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.132, 16));
  rearRimGeo.rotateX(Math.PI / 2);
  const rearCapGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.142, 12));
  rearCapGeo.rotateX(Math.PI / 2);
  const rearSpokeGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.024, 0.138));

  const wheels: THREE.Group[] = [];
  const rearSteerPivots: THREE.Group[] = [];

  for (const zSign of [-1, 1]) {
    // Front drive wheel (x = -0.58, y = 0.24, z = ±0.40 -> outer edge ±0.475)
    const fwGroup = new THREE.Group();
    fwGroup.position.set(-0.58, frontRadius, zSign * 0.4);
    const ft = new THREE.Mesh(frontTireGeo, materials.tireRubber);
    ft.castShadow = true;
    const fr = new THREE.Mesh(frontRimGeo, materials.galvanizedHardware);
    const fc = new THREE.Mesh(frontCapGeo, materials.forkliftSlate);
    const fs1 = new THREE.Mesh(spokeBarGeo, materials.forkliftSlate);
    const fs2 = new THREE.Mesh(spokeBarGeo, materials.forkliftSlate);
    fs2.rotation.z = Math.PI / 2;
    fwGroup.add(ft, fr, fc, fs1, fs2);
    group.add(fwGroup);
    wheels.push(fwGroup);

    // Rear steer wheel (x = +0.74, y = 0.19, z = ±0.37 -> outer edge ±0.432)
    const steerPivot = new THREE.Group();
    steerPivot.position.set(0.74, rearRadius, zSign * 0.37);
    const rwGroup = new THREE.Group();
    const rt = new THREE.Mesh(rearTireGeo, materials.tireRubber);
    rt.castShadow = true;
    const rr = new THREE.Mesh(rearRimGeo, materials.galvanizedHardware);
    const rc = new THREE.Mesh(rearCapGeo, materials.forkliftSlate);
    const rs1 = new THREE.Mesh(rearSpokeGeo, materials.forkliftSlate);
    const rs2 = new THREE.Mesh(rearSpokeGeo, materials.forkliftSlate);
    rs2.rotation.z = Math.PI / 2;
    rwGroup.add(rt, rr, rc, rs1, rs2);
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

  // ROPS Safety Cage Pillars & Overhead Slats (aligned cleanly to 0.72m wide body)
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.055, 1.15, 0.055));
  for (const zSign of [-1, 1]) {
    const frontPillar = new THREE.Mesh(pillarGeo, materials.forkliftSlate);
    frontPillar.position.set(-0.56, 1.44, zSign * 0.34);
    frontPillar.rotation.z = -0.14;
    frontPillar.castShadow = true;
    group.add(frontPillar);

    const rearPillar = new THREE.Mesh(pillarGeo, materials.forkliftSlate);
    rearPillar.position.set(0.46, 1.46, zSign * 0.34);
    rearPillar.rotation.z = 0.08;
    rearPillar.castShadow = true;
    group.add(rearPillar);

    const sideHeader = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.0, 0.055, 0.055)),
      materials.forkliftSlate,
    );
    sideHeader.position.set(-0.04, 2.0, zSign * 0.34);
    sideHeader.castShadow = true;
    group.add(sideHeader);
  }

  for (let s = 0; s < 5; s++) {
    const slat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.032, 0.7)),
      materials.forkliftSlate,
    );
    slat.position.set(-0.4 + s * 0.2, 2.02, 0);
    group.add(slat);
  }

  // Amber rear safety beacon + hazard counterweight bumper + front LED headlights + mirrors
  const beacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 12)),
    materials.safetyAmber,
  );
  beacon.position.set(0.42, 2.08, 0);
  group.add(beacon);

  const rearBumper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.68)),
    materials.hazardStripe,
  );
  rearBumper.position.set(1.13, 0.36, 0);
  group.add(rearBumper);

  const lightHousingGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.075, 0.1));
  const lightLensGeo = trackGeo(new THREE.PlaneGeometry(0.08, 0.06));
  const mirrorGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.11, 0.07));
  for (const zSign of [-1, 1]) {
    const lamp = new THREE.Mesh(lightHousingGeo, materials.forkliftSlate);
    lamp.position.set(-0.56, 1.72, zSign * 0.36);
    const lens = new THREE.Mesh(lightLensGeo, materials.headlightLens);
    lens.position.set(-0.602, 1.72, zSign * 0.36);
    lens.rotation.y = -Math.PI / 2;
    group.add(lamp, lens);

    const mirror = new THREE.Mesh(mirrorGeo, materials.forkliftSlate);
    mirror.position.set(-0.54, 1.54, zSign * 0.41);
    mirror.rotation.y = zSign * 0.25;
    group.add(mirror);
  }

  // Sculpted Seated Operator facing -X toward mast & steering wheel
  const driver = createOperatorCharacter(materials, {
    pose: 'seated',
    vestMaterial: materials.operatorVestBlue,
    hairColor: 0x241c18,
  });
  driver.group.position.set(0.08, 0.72, 0);
  driver.group.rotation.y = -Math.PI / 2;
  group.add(driver.group);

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

    // Flexible hydraulic mast hoses
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 0.18, zSign * 0.16),
      new THREE.Vector3(0.04, 1.05, zSign * 0.18),
      new THREE.Vector3(-0.02, 1.88, zSign * 0.14),
      new THREE.Vector3(-0.06, 1.68, zSign * 0.12),
    ]);
    const hoseGeo = trackGeo(new THREE.TubeGeometry(hoseCurve, 16, 0.014, 8, false));
    const hose = new THREE.Mesh(hoseGeo, materials.rubberGasket);
    mastGroup.add(hose);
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
    const frontAngle = signedForwardMeters / frontRadius;
    const rearAngle = signedForwardMeters / rearRadius;
    wheels[0].rotation.z += frontAngle;
    wheels[2].rotation.z += frontAngle;
    wheels[1].rotation.z += rearAngle;
    wheels[3].rotation.z += rearAngle;

    rearSteerPivots.forEach((p) => {
      p.rotation.y = THREE.MathUtils.clamp(steerAngle, -0.52, 0.52);
    });
  };

  const dispose = () => {
    driver.dispose();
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
