import * as THREE from 'three';
import { SceneMaterials } from '../materials';

export interface HighwayRouteHandle {
  group: THREE.Group;
  containerMount: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  resetScroll: () => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

export function createHighwayRouteScene(materials: SceneMaterials): HighwayRouteHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = 'HighwayEnRouteScene';

  // ============================================================================
  // 1. EXPANSIVE ARCHITECTURAL TERRAIN & DIVIDED HIGHWAY CORRIDOR
  // ============================================================================
  const terrain = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(240, 180)),
    materials.highwayTerrain,
  );
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(0, -0.02, 0);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Road deck slab (height 0.04m, top flush at y = 0)
  const roadLength = 240;
  const roadWidth = 11.4;
  const roadSurface = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roadLength, roadWidth)),
    materials.highwayAsphalt,
  );
  roadSurface.rotation.x = -Math.PI / 2;
  roadSurface.position.set(0, 0.002, 0);
  roadSurface.receiveShadow = true;
  group.add(roadSurface);

  // Gravel/concrete highway shoulders
  const shoulderGeo = trackGeo(new THREE.BoxGeometry(roadLength, 0.04, 1.4));
  for (const zSign of [-1, 1]) {
    const shoulder = new THREE.Mesh(shoulderGeo, materials.dockPlinthEdge);
    shoulder.position.set(0, -0.012, zSign * (roadWidth / 2 + 0.7));
    shoulder.receiveShadow = true;
    group.add(shoulder);
  }

  // Continuous galvanized W-beam highway guardrails along both shoulders
  const railBeamGeo = trackGeo(new THREE.BoxGeometry(200, 0.24, 0.06));
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(railBeamGeo, materials.galvanizedHardware);
    rail.position.set(0, 0.62, zSign * 6.05);
    rail.castShadow = true;
    group.add(rail);
  }

  // Scrolling Guardrail Posts (InstancedMesh)
  const postCount = 56; // 28 per side across [-70, +70] every 5m
  const guardPostGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.74, 0.09));
  const guardPostsMesh = new THREE.InstancedMesh(guardPostGeo, materials.forkliftSlate, postCount);
  guardPostsMesh.frustumCulled = false;
  guardPostsMesh.castShadow = true;
  group.add(guardPostsMesh);

  const postPositions: { x: number; z: number }[] = [];
  for (let i = 0; i < 28; i++) {
    const x = -70 + i * 5;
    postPositions.push({ x, z: -6.08 }, { x, z: 6.08 });
  }

  // ============================================================================
  // 2. SEMI-TRUCK TRACTOR + 40FT CONTAINER CHASSIS RIG (DRIVING TOWARD -X)
  // ============================================================================
  const truckRig = new THREE.Group();
  truckRig.position.set(0, 0, -2.75); // Right-hand travel lane for -X heading
  group.add(truckRig);

  const suspensionGroup = new THREE.Group();
  truckRig.add(suspensionGroup);

  // Container Mount Pivot (exact twist-lock deck alignment for 40ft ISO container)
  const containerMount = new THREE.Group();
  containerMount.position.set(0, 1.08, 0);
  suspensionGroup.add(containerMount);

  // Contact shadow directly beneath tractor + 40ft chassis
  const truckShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(20.5, 4.4)),
    materials.contactShadow,
  );
  truckShadow.rotation.x = -Math.PI / 2;
  truckShadow.position.set(-2.2, 0.012, 0);
  truckRig.add(truckShadow);

  // Reusable Wheel Builder (radius = 0.50m, grounded cleanly at y = 0)
  const wheelRadius = 0.5;
  const tireGeo = trackGeo(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 24));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.355, 20));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 14));
  const ventSlotGeo = trackGeo(new THREE.BoxGeometry(0.39, 0.042, 0.362));
  const spinningWheels: THREE.Group[] = [];

  const addAxleWheels = (
    parent: THREE.Group,
    x: number,
    isDual: boolean,
    trackHalfZ = 1.02,
  ) => {
    for (const zSign of [-1, 1]) {
      const offsets = isDual ? [zSign * (trackHalfZ - 0.18), zSign * (trackHalfZ + 0.18)] : [zSign * trackHalfZ];
      for (const wz of offsets) {
        const wGroup = new THREE.Group();
        wGroup.position.set(x, wheelRadius, wz);

        const tire = new THREE.Mesh(tireGeo, materials.tireRubber);
        tire.rotation.x = Math.PI / 2;
        tire.castShadow = true;
        wGroup.add(tire);

        const rim = new THREE.Mesh(rimGeo, materials.truckChrome);
        rim.rotation.x = Math.PI / 2;
        wGroup.add(rim);

        const hub = new THREE.Mesh(hubGeo, materials.forkliftSlate);
        hub.rotation.x = Math.PI / 2;
        wGroup.add(hub);

        // 6-hole Alcoa-style alloy wheel ventilation slots for crisp rotation visibility
        for (let k = 0; k < 3; k++) {
          const vent = new THREE.Mesh(ventSlotGeo, materials.forkliftSlate);
          vent.rotation.z = (k * Math.PI) / 3;
          wGroup.add(vent);
        }

        parent.add(wGroup);
        spinningWheels.push(wGroup);
      }
    }
  };

  // --- 40ft Skeletal Container Chassis Trailer (X: -6.25 .. +6.30) ---
  const chassisRailGeo = trackGeo(new THREE.BoxGeometry(12.5, 0.22, 0.14));
  for (const zSign of [-1, 1]) {
    const rail = new THREE.Mesh(chassisRailGeo, materials.forkliftSlate);
    rail.position.set(0.02, 1.04, zSign * 0.54);
    rail.castShadow = true;
    rail.receiveShadow = true;
    suspensionGroup.add(rail);
  }

  // Front & rear twist-lock bolsters supporting container corners
  const bolsterGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, 2.46));
  for (const bx of [-6.0, 0, 6.0]) {
    const bolster = new THREE.Mesh(bolsterGeo, materials.forkliftSlate);
    bolster.position.set(bx, 1.09, 0);
    bolster.castShadow = true;
    suspensionGroup.add(bolster);
  }

  // Twist-lock corner pins
  const twistLockGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.22));
  for (const bx of [-6.0, 6.0]) {
    for (const bz of [-1.13, 1.13]) {
      const lock = new THREE.Mesh(twistLockGeo, materials.safetyAmber);
      lock.position.set(bx, 1.14, bz);
      suspensionGroup.add(lock);
    }
  }

  // Retracted trailer landing gear legs
  const legGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.52, 0.14));
  for (const zSign of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, materials.forkliftSlate);
    leg.position.set(-3.45, 0.72, zSign * 0.72);
    suspensionGroup.add(leg);
  }

  // Corporate Aerodynamic Trailer Side Skirts with WISESHIPS DEDICATED FLEET & DOT tape
  const skirtPanelGeo = trackGeo(new THREE.BoxGeometry(4.6, 0.56, 0.05));
  const skirtFaceGeo = trackGeo(new THREE.PlaneGeometry(4.56, 0.54));
  const markerLampGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.045, 0.03));
  for (const zSign of [-1, 1]) {
    const skirtCore = new THREE.Mesh(skirtPanelGeo, materials.forkliftSlate);
    skirtCore.position.set(-0.35, 0.68, zSign * 1.15);
    skirtCore.castShadow = true;
    suspensionGroup.add(skirtCore);

    const skirtFace = new THREE.Mesh(skirtFaceGeo, materials.trailerSkirt);
    skirtFace.position.set(-0.35, 0.68, zSign * 1.178);
    if (zSign === -1) skirtFace.rotation.y = Math.PI;
    suspensionGroup.add(skirtFace);

    for (const mx of [-2.3, 0.0, 2.2, 5.85]) {
      const marker = new THREE.Mesh(markerLampGeo, materials.safetyAmber);
      marker.position.set(mx, 1.03, zSign * 1.16);
      suspensionGroup.add(marker);
    }
  }

  // Tri-Axle Trailer Bogie (mounted on truckRig so tires stay 100% grounded on asphalt)
  const axleBeamGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 2.04, 10));
  for (const ax of [3.3, 4.45, 5.6]) {
    const beam = new THREE.Mesh(axleBeamGeo, materials.forkliftSlate);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(ax, wheelRadius, 0);
    truckRig.add(beam);
    addAxleWheels(truckRig, ax, true, 0.98);
  }

  // Trailer bogie top fender guards
  const trailerFenderGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.06, 0.54));
  for (const zSign of [-1, 1]) {
    const tf = new THREE.Mesh(trailerFenderGeo, materials.rubberGasket);
    tf.position.set(4.45, 1.05, zSign * 0.98);
    suspensionGroup.add(tf);
  }

  // Rear ICC Underride Bumper + Hazard Stripes + Red LED Tail Lights
  const rearBumper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.22, 2.42)),
    materials.hazardStripe,
  );
  rearBumper.position.set(6.28, 0.62, 0);
  rearBumper.castShadow = true;
  suspensionGroup.add(rearBumper);

  const tailLightGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.11, 0.28));
  for (const zSign of [-1, 1]) {
    const light = new THREE.Mesh(tailLightGeo, materials.tailLightRed);
    light.position.set(6.35, 0.96, zSign * 0.94);
    suspensionGroup.add(light);
  }

  // Mudflaps behind rear axle
  const mudflapGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.48, 0.54));
  for (const zSign of [-1, 1]) {
    const flap = new THREE.Mesh(mudflapGeo, materials.rubberGasket);
    flap.position.set(6.18, 0.44, zSign * 0.98);
    suspensionGroup.add(flap);
  }

  // --- Corporate Semi-Truck Tractor (X: -5.05 .. -10.55) ---
  // Fifth wheel plate + tractor deck catwalk connecting tractor to trailer
  const fifthWheel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.1, 18)),
    materials.forkliftSlate,
  );
  fifthWheel.position.set(-5.65, 0.96, 0);
  suspensionGroup.add(fifthWheel);

  const catwalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.04, 0.9)),
    materials.galvanizedHardware,
  );
  catwalk.position.set(-5.85, 0.97, 0);
  suspensionGroup.add(catwalk);

  // Pneumatic & electrical umbilical lines bridging cab back to container chassis
  const hoseColors = [materials.tailLightRed, materials.cargoStrap, materials.rubberGasket];
  [-0.14, 0, 0.14].forEach((hz, idx) => {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.32, 2.22, hz),
      new THREE.Vector3(-6.12, 1.55, hz * 1.4),
      new THREE.Vector3(-6.02, 1.24, hz),
    ]);
    const hose = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(hoseCurve, 12, 0.018, 8, false)),
      hoseColors[idx],
    );
    suspensionGroup.add(hose);
  });

  // Tractor heavy frame rails
  const tractorFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.45, 0.22, 0.94)),
    materials.forkliftSlate,
  );
  tractorFrame.position.set(-7.62, 0.84, 0);
  tractorFrame.castShadow = true;
  suspensionGroup.add(tractorFrame);

  // Steer axle & Tandem Drive Axles (grounded on truckRig)
  addAxleWheels(truckRig, -9.15, false, 1.04);
  addAxleWheels(truckRig, -6.22, true, 0.98);
  addAxleWheels(truckRig, -5.08, true, 0.98);

  // Rear drive fender covers
  const fenderGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.08, 0.56));
  for (const zSign of [-1, 1]) {
    const fender = new THREE.Mesh(fenderGeo, materials.rubberGasket);
    fender.position.set(-5.65, 1.08, zSign * 0.98);
    suspensionGroup.add(fender);
  }

  // Polished aluminum diesel fuel tanks & aerodynamic sleeper side fairings
  const fuelTankGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 1.45, 18));
  const cabFairingSkirtGeo = trackGeo(new THREE.BoxGeometry(1.62, 0.54, 0.06));
  for (const zSign of [-1, 1]) {
    const tank = new THREE.Mesh(fuelTankGeo, materials.truckChrome);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(-7.55, 0.72, zSign * 0.98);
    tank.castShadow = true;
    suspensionGroup.add(tank);

    // Aerodynamic sleeper side fairing covering fuel-tank bay cleanly ahead of drive tires
    const cabFairing = new THREE.Mesh(cabFairingSkirtGeo, materials.truckCabBody);
    cabFairing.position.set(-7.64, 0.78, zSign * 1.12);
    cabFairing.castShadow = true;
    suspensionGroup.add(cabFairing);
  }

  // Sculpted Aerodynamic Cab + Sleeper Main Body with clean Steer Wheel Arch cutout
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-10.35, 1.06);
  cabShape.lineTo(-10.32, 1.72);
  cabShape.lineTo(-8.74, 1.98);
  cabShape.lineTo(-8.12, 3.16);
  cabShape.lineTo(-6.34, 3.24);
  cabShape.lineTo(-6.34, 1.06);
  cabShape.lineTo(-8.52, 1.06);
  cabShape.lineTo(-8.62, 1.24);
  cabShape.lineTo(-9.68, 1.24);
  cabShape.lineTo(-9.78, 1.06);
  cabShape.closePath();

  const cabGeo = trackGeo(
    new THREE.ExtrudeGeometry(cabShape, {
      depth: 2.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
    }),
  );
  cabGeo.translate(0, 0, -1.08);
  const cabMesh = new THREE.Mesh(cabGeo, materials.truckCabBody);
  cabMesh.castShadow = true;
  cabMesh.receiveShadow = true;
  suspensionGroup.add(cabMesh);

  // Corporate Wiseships Cab Door Livery Panels on both sides
  const liveryPanelGeo = trackGeo(new THREE.PlaneGeometry(2.24, 1.12));
  for (const zSign of [-1, 1]) {
    const livery = new THREE.Mesh(liveryPanelGeo, materials.truckCabLivery);
    livery.position.set(-7.52, 1.58, zSign * 1.158);
    if (zSign === -1) livery.rotation.y = Math.PI;
    suspensionGroup.add(livery);
  }

  // Aerodynamic Roof Wind Deflector Fairing rising smoothly to match 40HC container height (4.05m)
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(-8.08, 3.18);
  fairingShape.quadraticCurveTo(-7.1, 3.92, -6.34, 3.98);
  fairingShape.lineTo(-6.34, 3.22);
  fairingShape.closePath();
  const fairingGeo = trackGeo(
    new THREE.ExtrudeGeometry(fairingShape, {
      depth: 1.92,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  fairingGeo.translate(0, 0, -0.96);
  const fairingMesh = new THREE.Mesh(fairingGeo, materials.truckCabBody);
  fairingMesh.castShadow = true;
  suspensionGroup.add(fairingMesh);

  // Cab-to-Container Side Aero Extenders closing aerodynamic gap behind sleeper
  const cabExtenderGeo = trackGeo(new THREE.BoxGeometry(0.38, 2.72, 0.06));
  for (const zSign of [-1, 1]) {
    const ext = new THREE.Mesh(cabExtenderGeo, materials.truckCabBody);
    ext.position.set(-6.18, 2.48, zSign * 1.1);
    ext.castShadow = true;
    suspensionGroup.add(ext);
  }

  // Wrap-around Tinted Windshield & Side Cab Windows
  const windshieldGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.94, 1.98));
  const windshield = new THREE.Mesh(windshieldGeo, materials.truckWindshield);
  windshield.position.set(-8.44, 2.55, 0);
  windshield.rotation.z = -0.49;
  suspensionGroup.add(windshield);

  const sideWinGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.66, 2.24));
  const sideWin = new THREE.Mesh(sideWinGeo, materials.truckWindshield);
  sideWin.position.set(-7.75, 2.54, 0);
  suspensionGroup.add(sideWin);

  // Front Aero Bumper, Lower Air Dam, Fog Lamps, Chrome Grille & Wiseships Emblem
  const frontBumper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.44, 2.34)),
    materials.forkliftSlate,
  );
  frontBumper.position.set(-10.36, 0.72, 0);
  frontBumper.castShadow = true;
  suspensionGroup.add(frontBumper);

  const airDam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.14, 2.26)),
    materials.rubberGasket,
  );
  airDam.position.set(-10.42, 0.44, 0);
  suspensionGroup.add(airDam);

  const grilleFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.68, 1.24)),
    materials.truckChrome,
  );
  grilleFrame.position.set(-10.38, 1.38, 0);
  suspensionGroup.add(grilleFrame);

  const grilleCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.09, 0.56, 1.08)),
    materials.forkliftSlate,
  );
  grilleCore.position.set(-10.39, 1.38, 0);
  suspensionGroup.add(grilleCore);

  // Horizontal chrome grille slats + center Wiseships grille badge
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.035, 1.04));
  for (let sy = 1.18; sy <= 1.58; sy += 0.1) {
    const slat = new THREE.Mesh(slatGeo, materials.truckChrome);
    slat.position.set(-10.395, sy, 0);
    suspensionGroup.add(slat);
  }
  const grilleEmblem = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.13, 0.18, 0.18)),
    materials.truckChrome,
  );
  grilleEmblem.position.set(-10.41, 1.38, 0);
  suspensionGroup.add(grilleEmblem);

  // Glowing LED Headlights, Fog Lamps, Feathered Ground Light Pools & Roof Clearance Lights
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.18, 0.34));
  const fogLampGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.09, 0.18));
  const beamConeGeo = trackGeo(new THREE.PlaneGeometry(7.2, 2.2));
  for (const zSign of [-1, 1]) {
    const lamp = new THREE.Mesh(headlightGeo, materials.headlightLens);
    lamp.position.set(-10.36, 1.08, zSign * 0.86);
    suspensionGroup.add(lamp);

    const fog = new THREE.Mesh(fogLampGeo, materials.headlightLens);
    fog.position.set(-10.5, 0.68, zSign * 0.86);
    suspensionGroup.add(fog);

    const beam = new THREE.Mesh(beamConeGeo, materials.headlightBeam);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(-13.9, 0.025, zSign * 0.84);
    truckRig.add(beam);
  }

  // Aero Sun Visor, Dual Windshield Wipers & Chrome Roof Air Horns
  const visor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.06, 2.04)),
    materials.forkliftSlate,
  );
  visor.position.set(-8.24, 3.08, 0);
  visor.rotation.z = 0.25;
  suspensionGroup.add(visor);

  const wiperGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.44, 0.025));
  for (const wz of [-0.45, 0.45]) {
    const wiper = new THREE.Mesh(wiperGeo, materials.rubberGasket);
    wiper.position.set(-8.63, 2.18, wz);
    wiper.rotation.z = -0.49;
    wiper.rotation.x = 0.22;
    suspensionGroup.add(wiper);
  }

  const hornGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.018, 0.48, 10));
  for (const zSign of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, materials.truckChrome);
    horn.rotation.z = Math.PI / 2;
    horn.position.set(-7.82, 3.28, zSign * 0.68);
    suspensionGroup.add(horn);
  }

  // Cab Side Entry Steps & Chrome Grab Handles
  const stepGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.05, 0.16));
  const grabGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.72, 8));
  for (const zSign of [-1, 1]) {
    const step = new THREE.Mesh(stepGeo, materials.truckChrome);
    step.position.set(-8.2, 0.62, zSign * 1.12);
    suspensionGroup.add(step);

    const grab = new THREE.Mesh(grabGeo, materials.truckChrome);
    grab.position.set(-7.9, 1.85, zSign * 1.17);
    suspensionGroup.add(grab);
  }

  const markerGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.05, 0.1));
  for (const mz of [-0.55, 0, 0.55]) {
    const marker = new THREE.Mesh(markerGeo, materials.safetyAmber);
    marker.position.set(-8.12, 3.22, mz);
    suspensionGroup.add(marker);
  }

  // Dual Vertical Chrome Exhaust Stacks behind cab
  const stackGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 12));
  for (const zSign of [-1, 1]) {
    const stack = new THREE.Mesh(stackGeo, materials.truckChrome);
    stack.position.set(-6.18, 2.48, zSign * 1.04);
    stack.castShadow = true;
    suspensionGroup.add(stack);
  }

  // Aerodynamic West-Coast Side Mirrors
  const mirrorArmGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.24));
  const mirrorGlassGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.38, 0.16));
  for (const zSign of [-1, 1]) {
    const arm = new THREE.Mesh(mirrorArmGeo, materials.forkliftSlate);
    arm.position.set(-8.38, 2.42, zSign * 1.18);
    suspensionGroup.add(arm);

    const mirror = new THREE.Mesh(mirrorGlassGeo, materials.truckChrome);
    mirror.position.set(-8.44, 2.38, zSign * 1.32);
    suspensionGroup.add(mirror);
  }

  // Distant Atmospheric Horizon Ridges & Corporate Logistics Port Skyline along Z = -44
  const ridgeGeo = trackGeo(new THREE.ConeGeometry(18, 7.5, 5));
  for (const rx of [-58, -22, 16, 52]) {
    const ridge = new THREE.Mesh(ridgeGeo, materials.distantSilhouette);
    ridge.position.set(rx, 3.4, -48);
    ridge.scale.set(1.6, 1, 0.65);
    ridge.rotation.y = rx * 0.05;
    group.add(ridge);
  }

  // Distant industrial distribution warehouses & port cranes on far horizon
  const distHubGeo = trackGeo(new THREE.BoxGeometry(16, 4.2, 7));
  const craneTowerGeo = trackGeo(new THREE.BoxGeometry(1.1, 13.5, 1.1));
  const craneBoomGeo = trackGeo(new THREE.BoxGeometry(11.5, 0.75, 1.2));
  for (const hx of [-36, 12]) {
    const hub = new THREE.Mesh(distHubGeo, materials.distantSilhouette);
    hub.position.set(hx, 2.0, -37);
    group.add(hub);
  }
  for (const cx of [-10, 26]) {
    const tower = new THREE.Mesh(craneTowerGeo, materials.distantSilhouette);
    tower.position.set(cx, 6.75, -39);
    const boom = new THREE.Mesh(craneBoomGeo, materials.distantSilhouette);
    boom.position.set(cx - 1.5, 11.4, -39);
    group.add(tower, boom);
  }

  // Reflective Road Cat-Eye Studs along center highway divider (36 studs wrapping [-72..+72])
  const studCount = 36;
  const studGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.025, 0.12));
  const studInst = new THREE.InstancedMesh(studGeo, materials.safetyAmber, studCount);
  studInst.frustumCulled = false;
  group.add(studInst);
  const studXs: number[] = [];
  for (let i = 0; i < studCount; i++) {
    studXs.push(-72 + i * 4);
  }

  // Opposing-Lane Passing Express Delivery Truck (Z = +2.85, rushing toward +X for real speed depth)
  const oncomingGroup = new THREE.Group();
  oncomingGroup.position.set(-72, 0, 2.85);
  group.add(oncomingGroup);

  const ocShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.6, 3.0)),
    materials.contactShadow,
  );
  ocShadow.rotation.x = -Math.PI / 2;
  ocShadow.position.set(0, 0.015, 0);
  oncomingGroup.add(ocShadow);

  const ocFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.1, 0.28, 1.88)),
    materials.forkliftSlate,
  );
  ocFrame.position.set(-0.05, 0.74, 0);
  ocFrame.castShadow = true;
  oncomingGroup.add(ocFrame);

  const ocCargo = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.2, 2.35, 2.24)),
    materials.warehouseWall,
  );
  ocCargo.position.set(-1.1, 2.02, 0);
  ocCargo.castShadow = true;
  oncomingGroup.add(ocCargo);

  const ocCab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 1.95, 2.12)),
    materials.truckCabBody,
  );
  ocCab.position.set(2.55, 1.62, 0);
  ocCab.castShadow = true;
  oncomingGroup.add(ocCab);

  const ocWind = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.72, 1.94)),
    materials.truckWindshield,
  );
  ocWind.position.set(3.48, 2.02, 0);
  oncomingGroup.add(ocWind);

  const ocLightGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.28));
  for (const zSign of [-1, 1]) {
    const ocHead = new THREE.Mesh(ocLightGeo, materials.headlightLens);
    ocHead.position.set(3.51, 1.02, zSign * 0.82);
    oncomingGroup.add(ocHead);

    const ocTail = new THREE.Mesh(ocLightGeo, materials.tailLightRed);
    ocTail.position.set(-3.72, 1.05, zSign * 0.86);
    oncomingGroup.add(ocTail);
  }
  const ocWheelGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16));
  ocWheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-2.4, 2.4]) {
    for (const zSign of [-1, 1]) {
      const w = new THREE.Mesh(ocWheelGeo, materials.tireRubber);
      w.position.set(wx, 0.42, zSign * 0.96);
      oncomingGroup.add(w);
    }
  }

  // ============================================================================
  // 3. TREADMILL HIGHWAY SCENERY (LIGHT POLES, TREES & OVERHEAD ROUTE GANTRY)
  // ============================================================================
  // A. Modern Highway Streetlight Poles along Z = -6.5 (10 poles spaced 16m)
  const poleCount = 10;
  const poleMastGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.11, 6.2, 10));
  const poleArmGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.09, 1.8));
  const poleLampGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.44));

  const poleMastInst = new THREE.InstancedMesh(poleMastGeo, materials.galvanizedHardware, poleCount);
  const poleArmInst = new THREE.InstancedMesh(poleArmGeo, materials.galvanizedHardware, poleCount);
  const poleLampInst = new THREE.InstancedMesh(poleLampGeo, materials.headlightLens, poleCount);
  poleMastInst.frustumCulled = false;
  poleArmInst.frustumCulled = false;
  poleLampInst.frustumCulled = false;
  poleMastInst.castShadow = true;
  group.add(poleMastInst, poleArmInst, poleLampInst);

  const poleXs: number[] = [];
  for (let i = 0; i < poleCount; i++) {
    poleXs.push(-80 + i * 16);
  }

  // B. Stylized Multi-Tier Pines along both roadsides (28 trees in 3 InstancedMeshes)
  const treeCount = 28;
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 1.3, 8));
  const treeCrownLowerGeo = trackGeo(new THREE.ConeGeometry(1.18, 2.4, 9));
  const treeCrownUpperGeo = trackGeo(new THREE.ConeGeometry(0.86, 1.9, 9));

  const treeTrunkInst = new THREE.InstancedMesh(treeTrunkGeo, materials.trunkBark, treeCount);
  const treeLowerInst = new THREE.InstancedMesh(treeCrownLowerGeo, materials.foliagePine, treeCount);
  const treeUpperInst = new THREE.InstancedMesh(treeCrownUpperGeo, materials.foliagePine, treeCount);
  treeTrunkInst.frustumCulled = false;
  treeLowerInst.frustumCulled = false;
  treeUpperInst.frustumCulled = false;
  treeLowerInst.castShadow = true;
  treeUpperInst.castShadow = true;
  group.add(treeTrunkInst, treeLowerInst, treeUpperInst);

  const trees: { x: number; z: number; scale: number }[] = [];
  const pinePalette = [0x2d6a4f, 0x3b7a57, 0x245c43, 0x40826d];
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -74 + (i * 150) / treeCount + Math.sin(i * 3.1) * 1.4;
    const z = side * (9.2 + ((i * 2.3) % 7.5));
    const scale = 0.85 + ((i * 7) % 5) * 0.08;
    trees.push({ x, z, scale });

    _tint.setHex(pinePalette[i % pinePalette.length]);
    treeLowerInst.setColorAt(i, _tint);
    treeUpperInst.setColorAt(i, _tint);
  }
  if (treeLowerInst.instanceColor) treeLowerInst.instanceColor.needsUpdate = true;
  if (treeUpperInst.instanceColor) treeUpperInst.instanceColor.needsUpdate = true;

  // C. Overhead Highway Route Gantry Sign ("CORREDOR LOGÍSTICO · RUTA 04")
  const gantryGroup = new THREE.Group();
  const gantrySpanZ = 13.4;
  const gLegGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 5.8, 12));
  for (const zSign of [-1, 1]) {
    const leg = new THREE.Mesh(gLegGeo, materials.galvanizedHardware);
    leg.position.set(0, 2.9, zSign * (gantrySpanZ / 2));
    leg.castShadow = true;
    gantryGroup.add(leg);
  }
  const gCrossBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.34, gantrySpanZ + 0.5)),
    materials.galvanizedHardware,
  );
  gCrossBeam.position.set(0, 5.75, 0);
  gCrossBeam.castShadow = true;
  gantryGroup.add(gCrossBeam);

  const gSignBacking = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 1.38, 5.44)),
    materials.forkliftSlate,
  );
  gSignBacking.position.set(0, 5.78, -2.55);
  gSignBacking.castShadow = true;
  gantryGroup.add(gSignBacking);

  const gSignPlate = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.32, 1.28)),
    materials.highwayGantrySign,
  );
  gSignPlate.rotation.y = -Math.PI / 2;
  gSignPlate.position.set(-0.085, 5.78, -2.55);
  gantryGroup.add(gSignPlate);

  gantryGroup.position.set(-34, 0, 0);
  group.add(gantryGroup);

  // ============================================================================
  // 4. CONTINUOUS HIGHWAY TREADMILL & VEHICLE KINEMATICS UPDATE
  // ============================================================================
  const highwaySpeed = 24.0; // m/s (~86 km/h crisp highway cruise)
  const roadTex = materials.highwayAsphalt.map!;

  const syncInstancedScenery = () => {
    for (let i = 0; i < postPositions.length; i++) {
      _dummy.position.set(postPositions[i].x, 0.37, postPositions[i].z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      guardPostsMesh.setMatrixAt(i, _dummy.matrix);
    }
    guardPostsMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < poleXs.length; i++) {
      const px = poleXs[i];
      _dummy.position.set(px, 3.1, -6.55);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleMastInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px, 6.15, -5.7);
      _dummy.updateMatrix();
      poleArmInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px, 6.08, -4.95);
      _dummy.updateMatrix();
      poleLampInst.setMatrixAt(i, _dummy.matrix);
    }
    poleMastInst.instanceMatrix.needsUpdate = true;
    poleArmInst.instanceMatrix.needsUpdate = true;
    poleLampInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const s = tr.scale;
      _dummy.position.set(tr.x, 0.65 * s, tr.z);
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      treeTrunkInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tr.x, 2.0 * s, tr.z);
      _dummy.updateMatrix();
      treeLowerInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tr.x, 3.25 * s, tr.z);
      _dummy.updateMatrix();
      treeUpperInst.setMatrixAt(i, _dummy.matrix);
    }
    for (let i = 0; i < studXs.length; i++) {
      _dummy.position.set(studXs[i], 0.014, 0);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      studInst.setMatrixAt(i, _dummy.matrix);
    }
    studInst.instanceMatrix.needsUpdate = true;

    treeTrunkInst.instanceMatrix.needsUpdate = true;
    treeLowerInst.instanceMatrix.needsUpdate = true;
    treeUpperInst.instanceMatrix.needsUpdate = true;
  };

  syncInstancedScenery();

  const update = (delta: number, elapsed: number) => {
    const travel = highwaySpeed * delta;

    // 1. Scroll asphalt texture toward +X (16 repeats across 240m -> 15m per repeat)
    roadTex.offset.x = (roadTex.offset.x - travel / 15.0) % 1;

    // 2. Spin all 14 truck & trailer wheels smoothly forward toward -X
    const wheelStep = travel / wheelRadius;
    for (let i = 0; i < spinningWheels.length; i++) {
      spinningWheels[i].rotation.z += wheelStep;
    }

    // 3. Subtle realistic heavy-truck air suspension heave & pitch on highway joints
    suspensionGroup.position.y =
      Math.sin(elapsed * 7.8) * 0.008 + Math.sin(elapsed * 14.5) * 0.003;
    suspensionGroup.rotation.z = Math.sin(elapsed * 5.2) * 0.0018;

    // 4. Scroll roadside guardrail posts, streetlight poles, trees, cat-eyes & overhead gantry toward +X
    for (let i = 0; i < postPositions.length; i++) {
      postPositions[i].x += travel;
      if (postPositions[i].x > 70) postPositions[i].x -= 140;
    }
    for (let i = 0; i < poleXs.length; i++) {
      poleXs[i] += travel;
      if (poleXs[i] > 80) poleXs[i] -= 160;
    }
    for (let i = 0; i < trees.length; i++) {
      trees[i].x += travel;
      if (trees[i].x > 76) trees[i].x -= 150;
    }
    for (let i = 0; i < studXs.length; i++) {
      studXs[i] += travel;
      if (studXs[i] > 72) studXs[i] -= 144;
    }

    gantryGroup.position.x += travel;
    if (gantryGroup.position.x > 85) {
      gantryGroup.position.x = -95;
    }

    // Oncoming traffic rushing past in opposite lane (+X relative speed)
    oncomingGroup.position.x += highwaySpeed * 1.95 * delta;
    if (oncomingGroup.position.x > 90) {
      oncomingGroup.position.x = -125;
    }

    syncInstancedScenery();
  };

  const resetScroll = () => {
    gantryGroup.position.x = -34;
    oncomingGroup.position.x = -68;
    roadTex.offset.x = 0;
  };

  const dispose = () => {
    disposableGeometries.forEach((g) => g.dispose());
  };

  return {
    group,
    containerMount,
    update,
    resetScroll,
    dispose,
  };
}
