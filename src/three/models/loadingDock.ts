import * as THREE from 'three';
import { SceneMaterials } from '../materials';
import { createOperatorCharacter } from './operatorCharacter';

export interface LoadingDockHandle {
  group: THREE.Group;
  containerCenterX: number;
  rampStartX: number;
  rampEndX: number;
  scannerX: number;
  getFloorHeightAtX: (x: number, containerFloorY: number) => number;
  updateOperatorsAndScanner: (elapsed: number, scanIntensity: number) => void;
  dispose: () => void;
}

export function createLoadingDockModel(materials: SceneMaterials): LoadingDockHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = 'LoadingBayOperationsDock';

  const containerCenterX = -3.8;
  const rampStartX = 2.28; // meets container door sill
  const rampEndX = 3.85; // meets bay floor
  const scannerX = 4.65;

  // 1. Clean Architectural Loading Bay Plinth (top surface at y = 0, spans X: -11.5..+13.5)
  const plinthWidth = 25.0;
  const plinthDepth = 10.4;
  const plinthHeight = 0.24;
  const plinthCenterX = 1.0;

  const plinthTopGeo = trackGeo(new THREE.PlaneGeometry(plinthWidth - 0.1, plinthDepth - 0.1));
  const plinthTop = new THREE.Mesh(plinthTopGeo, materials.dockPlinthSurface);
  plinthTop.rotation.x = -Math.PI / 2;
  plinthTop.position.set(plinthCenterX, 0.001, 0);
  plinthTop.receiveShadow = true;
  group.add(plinthTop);

  const plinthBodyGeo = trackGeo(new THREE.BoxGeometry(plinthWidth, plinthHeight, plinthDepth));
  const plinthBody = new THREE.Mesh(plinthBodyGeo, materials.dockPlinthEdge);
  plinthBody.position.set(plinthCenterX, -plinthHeight / 2 - 0.002, 0);
  plinthBody.receiveShadow = true;
  group.add(plinthBody);

  // 2. Hydraulic Steel Dock Leveler Ramp (bridges container floor y=0.18 to plinth y=0.0)
  const rampLen = rampEndX - rampStartX;
  const rampThickness = 0.04;
  const rampGeo = trackGeo(new THREE.BoxGeometry(rampLen + 0.08, rampThickness, 2.24));
  const rampMesh = new THREE.Mesh(rampGeo, materials.dockRampSteel);
  const rampSlope = Math.atan2(0.18, rampLen);
  rampMesh.position.set((rampStartX + rampEndX) / 2, 0.09 - rampThickness / 2, 0);
  rampMesh.rotation.z = -rampSlope;
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  group.add(rampMesh);

  // Yellow safety curbs along ramp sides
  const curbGeo = trackGeo(new THREE.BoxGeometry(rampLen, 0.06, 0.07));
  for (const zSign of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, materials.safetyAmber);
    curb.position.set((rampStartX + rampEndX) / 2, 0.1, zSign * 1.12);
    curb.rotation.z = -rampSlope;
    group.add(curb);
  }

  // 3. Safety Bollards flanking container bay and scanner arch
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.92, 16));
  const bollardCapGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 16));
  const bollardPositions: [number, number][] = [
    [3.75, -1.65],
    [3.75, 1.65],
    [4.45, -2.05],
    [4.45, 2.05],
  ];
  for (const [bx, bz] of bollardPositions) {
    const bollard = new THREE.Mesh(bollardGeo, materials.safetyAmber);
    bollard.position.set(bx, 0.46, bz);
    bollard.castShadow = true;
    const cap = new THREE.Mesh(bollardCapGeo, materials.forkliftSlate);
    cap.position.set(bx, 0.84, bz);
    group.add(bollard, cap);
  }

  // 3a. Threshold Safety LED Strip (synced with dockSignalGreen) + Safety Corner Chocks
  const ledStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.008, 2.4)),
    materials.dockSignalGreen,
  );
  ledStrip.position.set(2.48, 0.004, 0);
  group.add(ledStrip);

  const chockGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.12, 0.22));
  for (const zSign of [-1, 1]) {
    const chock = new THREE.Mesh(chockGeo, materials.safetyAmber);
    chock.position.set(1.98, 0.06, zSign * 1.38);
    chock.castShadow = true;
    group.add(chock);
  }

  // 3b. Staging Pallet Floor Guide Rails & Rear Stops (X = 10.4, Z = -2.7, -0.9, +0.9, +2.7)
  const guideRailGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.02, 0.06));
  const backStopGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.12, 1.14));
  for (const sz of [-2.7, -0.9, 0.9, 2.7]) {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(guideRailGeo, materials.safetyAmber);
      rail.position.set(10.4, 0.01, sz + side * 0.56);
      group.add(rail);
    }
    const stop = new THREE.Mesh(backStopGeo, materials.forkliftSlate);
    stop.position.set(11.12, 0.06, sz);
    stop.castShadow = true;
    group.add(stop);
  }

  // 4. RFID / Optical Barcode Scanner Arch (modern upgrade of Image 1's inspection gates)
  const archGroup = new THREE.Group();
  archGroup.position.set(scannerX, 0, 0);
  group.add(archGroup);

  const colHeight = 3.28;
  const colSpanZ = 3.35;
  const colGeo = trackGeo(new THREE.BoxGeometry(0.22, colHeight, 0.22));
  const basePlateGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.05, 0.42));

  for (const zSign of [-1, 1]) {
    const col = new THREE.Mesh(colGeo, materials.gantryFrame);
    col.position.set(0, colHeight / 2, zSign * (colSpanZ / 2));
    col.castShadow = true;
    col.receiveShadow = true;
    archGroup.add(col);

    const base = new THREE.Mesh(basePlateGeo, materials.forkliftSlate);
    base.position.set(0, 0.025, zSign * (colSpanZ / 2));
    archGroup.add(base);

    // Optical sensor pods on inner side of columns
    const pod = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.36, 0.08)),
      materials.galvanizedHardware,
    );
    pod.position.set(0, 1.35, zSign * (colSpanZ / 2 - 0.13));
    archGroup.add(pod);
  }

  // Overhead gantry crossbeam
  const beamGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.28, colSpanZ + 0.24));
  const topBeam = new THREE.Mesh(beamGeo, materials.gantryFrame);
  topBeam.position.set(0, colHeight + 0.14, 0);
  topBeam.castShadow = true;
  archGroup.add(topBeam);

  // Live Overhead LCD Telemetry Display housing (facing +Z camera & +X dock)
  const screenHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.78, 1.56)),
    materials.forkliftSlate,
  );
  screenHousing.position.set(0, colHeight + 0.68, 0);
  screenHousing.castShadow = true;
  archGroup.add(screenHousing);

  const screenFaceFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.44, 0.68)),
    materials.scannerScreen,
  );
  screenFaceFront.position.set(0.125, colHeight + 0.68, 0);
  screenFaceFront.rotation.y = Math.PI / 2;
  archGroup.add(screenFaceFront);

  // Second screen angled toward +Z front camera view on the side of the housing
  const sideMonitorHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.74, 0.12)),
    materials.forkliftSlate,
  );
  sideMonitorHousing.position.set(0, colHeight + 0.68, 0.95);
  sideMonitorHousing.castShadow = true;
  archGroup.add(sideMonitorHousing);

  const sideMonitorScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.32, 0.64)),
    materials.scannerScreen,
  );
  sideMonitorScreen.position.set(0, colHeight + 0.68, 1.015);
  archGroup.add(sideMonitorScreen);

  // Volumetric laser scan sheet inside arch
  const laserSheetGeo = trackGeo(new THREE.PlaneGeometry(colSpanZ - 0.35, colHeight - 0.1));
  const laserSheet = new THREE.Mesh(laserSheetGeo, materials.scannerBeam);
  laserSheet.rotation.y = Math.PI / 2;
  laserSheet.position.set(0, colHeight / 2, 0);
  archGroup.add(laserSheet);

  // 5. Two Sculpted Dock Crew Operators (positioned along green pedestrian safety lane)
  const supervisor = createOperatorCharacter(materials, {
    pose: 'standing',
    vestMaterial: materials.operatorVestEmerald,
    prop: 'tablet',
    hairColor: 0x2c221e,
  });
  supervisor.group.position.set(5.15, 0, 3.88);
  supervisor.group.rotation.y = -Math.PI * 0.72;
  group.add(supervisor.group);

  const dispatcher = createOperatorCharacter(materials, {
    pose: 'standing',
    vestMaterial: materials.operatorVestBlue,
    prop: 'clipboard',
    hairColor: 0x3b2f2a,
  });
  dispatcher.group.position.set(11.65, 0, 3.88);
  dispatcher.group.rotation.y = -Math.PI * 0.76;
  group.add(dispatcher.group);

  const getFloorHeightAtX = (x: number, containerFloorY: number): number => {
    if (x <= rampStartX) return containerFloorY;
    if (x >= rampEndX) return 0;
    const t = (rampEndX - x) / (rampEndX - rampStartX);
    return t * containerFloorY;
  };

  const updateOperatorsAndScanner = (elapsed: number, scanIntensity: number) => {
    materials.scannerBeam.opacity = THREE.MathUtils.clamp(scanIntensity, 0, 1) * 0.36;

    // Subtle natural breathing, tablet check & scan-watching motion
    supervisor.torsoPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.02;
    supervisor.headPivot.rotation.y = Math.sin(elapsed * 0.85) * 0.22;
    supervisor.headPivot.rotation.x = 0.14 - scanIntensity * 0.14 + Math.sin(elapsed * 1.3) * 0.03;
    supervisor.rightArmPivot.rotation.x = -0.45 + Math.sin(elapsed * 1.2) * 0.05;

    dispatcher.torsoPivot.rotation.x = Math.cos(elapsed * 0.95) * 0.02;
    dispatcher.headPivot.rotation.y = Math.cos(elapsed * 0.75) * 0.24;
    dispatcher.headPivot.rotation.x = 0.1 + Math.sin(elapsed * 1.1) * 0.03;
    dispatcher.rightArmPivot.rotation.x = -0.12 + Math.sin(elapsed * 1.4) * 0.12;
  };

  const dispose = () => {
    supervisor.dispose();
    dispatcher.dispose();
    disposableGeometries.forEach((g) => g.dispose());
  };

  return {
    group,
    containerCenterX,
    rampStartX,
    rampEndX,
    scannerX,
    getFloorHeightAtX,
    updateOperatorsAndScanner,
    dispose,
  };
}
