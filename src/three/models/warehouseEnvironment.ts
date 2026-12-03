import * as THREE from 'three';
import { SceneMaterials } from '../materials';

export interface WarehouseEnvironmentHandle {
  group: THREE.Group;
  setDockSafe: (isSafe: boolean) => void;
  dispose: () => void;
}

export function createWarehouseEnvironment(materials: SceneMaterials): WarehouseEnvironmentHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = 'EnterpriseWarehouseEnvironment';

  // Warehouse footprint begins at X = 2.48 (dock wall threshold) to X = 13.35, back wall at Z = -4.95
  const wallStartX = 2.48;
  const wallEndX = 13.35;
  const wallLen = wallEndX - wallStartX; // 10.87m
  const wallCenterX = (wallStartX + wallEndX) / 2; // 7.915m
  const backWallZ = -4.95;
  const wallHeight = 5.2;

  // ============================================================================
  // 1. REAR ARCHITECTURAL WAREHOUSE WALL, CLERESTORY GLAZING & CORPORATE SIGNAGE
  // ============================================================================
  const dadoWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallLen, 1.15, 0.24)),
    materials.dockPlinthEdge,
  );
  dadoWall.position.set(wallCenterX, 0.575, backWallZ);
  dadoWall.receiveShadow = true;
  dadoWall.castShadow = true;
  group.add(dadoWall);

  const midCladding = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallLen, 2.2, 0.18)),
    materials.warehouseWall,
  );
  midCladding.position.set(wallCenterX, 1.15 + 1.1, backWallZ);
  midCladding.receiveShadow = true;
  group.add(midCladding);

  const upperFasciaWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallLen, 1.12, 0.2)),
    materials.warehouseWall,
  );
  upperFasciaWall.position.set(wallCenterX, 4.08 + 0.56, backWallZ);
  upperFasciaWall.castShadow = true;
  group.add(upperFasciaWall);

  // Continuous Clerestory Daylight Windows (Y = 3.35 .. 4.08)
  const clerestoryGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallLen - 0.18, 0.73, 0.06)),
    materials.warehouseGlass,
  );
  clerestoryGlass.position.set(wallCenterX, 3.715, backWallZ);
  group.add(clerestoryGlass);

  // Window mullions & horizontal sills
  const sillGeo = trackGeo(new THREE.BoxGeometry(wallLen, 0.07, 0.24));
  for (const sy of [3.35, 4.08]) {
    const sill = new THREE.Mesh(sillGeo, materials.warehouseBeam);
    sill.position.set(wallCenterX, sy, backWallZ);
    group.add(sill);
  }
  const mullionGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.1));
  for (let mx = wallStartX + 0.9; mx < wallEndX - 0.5; mx += 0.9) {
    const mullion = new THREE.Mesh(mullionGeo, materials.warehouseBeam);
    mullion.position.set(mx, 3.715, backWallZ);
    group.add(mullion);
  }

  // Structural Steel H-Columns along Rear Wall
  const colPositionsX = [2.48, 5.2, 7.92, 10.64, 13.32];
  const wallColGeo = trackGeo(new THREE.BoxGeometry(0.24, wallHeight, 0.28));
  const wallColBaseGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.08, 0.38));
  for (const cx of colPositionsX) {
    const col = new THREE.Mesh(wallColGeo, materials.warehouseBeam);
    col.position.set(cx, wallHeight / 2, backWallZ + 0.06);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    const base = new THREE.Mesh(wallColBaseGeo, materials.forkliftSlate);
    base.position.set(cx, 0.04, backWallZ + 0.06);
    group.add(base);
  }

  // Grand Corporate Illuminated Signboard ("WISESHIPS LOGISTICS · ANDÉN 04")
  const signBackplate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.1, 1.18, 0.12)),
    materials.forkliftSlate,
  );
  signBackplate.position.set(7.92, 4.56, backWallZ + 0.18);
  signBackplate.castShadow = true;
  group.add(signBackplate);

  const signFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.94, 1.04)),
    materials.warehouseSign,
  );
  signFace.position.set(7.92, 4.56, backWallZ + 0.245);
  group.add(signFace);

  // ============================================================================
  // 2. DOCK THRESHOLD PORTAL, SHELTER CANOPY & LIVE TRAFFIC SIGNAL BEACONS
  //    Opening spans Z = -2.56 .. +2.56 (5.12m clear) so 266° doors never touch!
  // ============================================================================
  const portalX = wallStartX; // 2.48
  const portalHalfZ = 2.68;

  // Solid corner return wall on rear side (Z = -4.95 .. -2.68)
  const returnWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, wallHeight, 2.28)),
    materials.warehouseWall,
  );
  returnWall.position.set(portalX, wallHeight / 2, -3.81);
  returnWall.castShadow = true;
  returnWall.receiveShadow = true;
  group.add(returnWall);

  // Safety fire-station cabinet mounted inside rear dock corner
  const fireCabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.72, 0.44)),
    materials.rackBeamOrange,
  );
  fireCabinet.position.set(portalX + 0.16, 1.38, -3.65);
  group.add(fireCabinet);

  // Portal jamb steel columns (clear opening Z: -2.56 .. +2.56)
  const jambColRear = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, wallHeight, 0.24)),
    materials.warehouseBeam,
  );
  jambColRear.position.set(portalX, wallHeight / 2, -portalHalfZ);
  jambColRear.castShadow = true;
  group.add(jambColRear);

  // Near cutaway pier column (clean architectural height 4.15m so front camera stays crisp)
  const jambColNear = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 4.15, 0.24)),
    materials.warehouseBeam,
  );
  jambColNear.position.set(portalX, 2.075, portalHalfZ);
  jambColNear.castShadow = true;
  group.add(jambColNear);

  // Near architectural cutaway knee-curb
  const nearCurb = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.36, 0.95)),
    materials.dockPlinthEdge,
  );
  nearCurb.position.set(portalX, 0.18, portalHalfZ + 0.54);
  group.add(nearCurb);

  // Overhead dock header lintel & sectional overhead door housing (Y = 3.45 .. 5.20)
  const dockHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 1.75, portalHalfZ * 2 - 0.24)),
    materials.warehouseWall,
  );
  dockHeader.position.set(portalX, 4.325, 0);
  dockHeader.castShadow = true;
  group.add(dockHeader);

  const headerBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.24, portalHalfZ * 2 + 0.24)),
    materials.warehouseBeam,
  );
  headerBeam.position.set(portalX, 3.45, 0);
  headerBeam.castShadow = true;
  group.add(headerBeam);

  // Rolled-up sectional dock door drum & bottom slat edge (X = 2.66 inside warehouse)
  const rollDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 4.88, 18)),
    materials.galvanizedHardware,
  );
  rollDrum.rotation.x = Math.PI / 2;
  rollDrum.position.set(portalX + 0.26, 3.68, 0);
  group.add(rollDrum);

  const doorBottomSlat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.22, 4.86)),
    materials.warehouseWall,
  );
  doorBottomSlat.position.set(portalX + 0.16, 3.36, 0);
  group.add(doorBottomSlat);

  // Overhead dock weather shelter canopy hood above container roof (Y = 3.16..3.45, safely above 2.97m roof)
  const shelterTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.12, 2.86)),
    materials.rubberGasket,
  );
  shelterTop.position.set(portalX - 0.18, 3.24, 0);
  shelterTop.rotation.z = 0.08;
  shelterTop.castShadow = true;
  group.add(shelterTop);

  // Hazard chevron jamb markers on portal inner sides
  const hazardJambGeo = trackGeo(new THREE.BoxGeometry(0.29, 3.28, 0.08));
  for (const zSign of [-1, 1]) {
    const hazardTrim = new THREE.Mesh(hazardJambGeo, materials.hazardStripe);
    hazardTrim.position.set(portalX, 1.64, zSign * (portalHalfZ - 0.14));
    group.add(hazardTrim);
  }

  // Dock Traffic Signal Light Boxes (Green = Safe to load / Red = Doors sealed)
  const greenLensGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 18));
  const redLensGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 18));
  const signalBoxGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.18));

  for (const zSign of [-1, 1]) {
    const sigGroup = new THREE.Group();
    sigGroup.position.set(portalX + 0.19, 2.52, zSign * (portalHalfZ - 0.02));
    group.add(sigGroup);

    const box = new THREE.Mesh(signalBoxGeo, materials.forkliftSlate);
    box.castShadow = true;
    sigGroup.add(box);

    const redLens = new THREE.Mesh(redLensGeo, materials.dockSignalRed);
    redLens.rotation.z = Math.PI / 2;
    redLens.position.set(0.065, 0.095, 0);
    sigGroup.add(redLens);

    const greenLens = new THREE.Mesh(greenLensGeo, materials.dockSignalGreen);
    greenLens.rotation.z = Math.PI / 2;
    greenLens.position.set(0.065, -0.095, 0);
    sigGroup.add(greenLens);
  }

  // ============================================================================
  // 3. ARCHITECTURAL STEEL ROOF TRUSSES & HIGH-BAY LED LUMINAIRES (Z = -4.95..-1.65)
  // ============================================================================
  const trussSpanZ = 3.35;
  const trussCenterZ = -3.3;
  const topChordGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.14, trussSpanZ));
  const bottomChordGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.12, trussSpanZ));
  const strutGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.52, 0.08));

  for (const tx of colPositionsX) {
    const topChord = new THREE.Mesh(topChordGeo, materials.warehouseBeam);
    topChord.position.set(tx, 5.13, trussCenterZ);
    topChord.castShadow = true;
    group.add(topChord);

    const bottomChord = new THREE.Mesh(bottomChordGeo, materials.warehouseBeam);
    bottomChord.position.set(tx, 4.72, trussCenterZ);
    group.add(bottomChord);

    for (let sz = -4.6; sz <= -1.9; sz += 0.68) {
      const strut = new THREE.Mesh(strutGeo, materials.warehouseBeam);
      strut.position.set(tx, 4.92, sz);
      strut.rotation.x = sz % 1.36 < 0.7 ? 0.32 : -0.32;
      group.add(strut);
    }
  }

  // Longitudinal steel purlins + High-Bay LED Lights
  const purlinGeo = trackGeo(new THREE.BoxGeometry(wallLen, 0.1, 0.1));
  for (const pz of [-4.15, -3.05, -1.95]) {
    const purlin = new THREE.Mesh(purlinGeo, materials.warehouseBeam);
    purlin.position.set(wallCenterX, 5.06, pz);
    group.add(purlin);
  }

  const ledBodyGeo = trackGeo(new THREE.BoxGeometry(0.74, 0.08, 0.42));
  const ledLensGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.025, 0.36));
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8));
  for (const lx of [3.9, 6.6, 9.3, 12.0]) {
    const ledBody = new THREE.Mesh(ledBodyGeo, materials.forkliftSlate);
    ledBody.position.set(lx, 4.76, -3.05);
    group.add(ledBody);

    const ledLens = new THREE.Mesh(ledLensGeo, materials.headlightLens);
    ledLens.position.set(lx, 4.715, -3.05);
    group.add(ledLens);

    const stem = new THREE.Mesh(stemGeo, materials.galvanizedHardware);
    stem.position.set(lx, 4.92, -3.05);
    group.add(stem);
  }

  // ============================================================================
  // 4. HEAVY-DUTY 3-BAY SELECTIVE PALLET RACKING (Z = -4.22, X = 5.45 .. 12.65)
  //    Safe clearance from staging pallets (Z = -2.7) and maneuvering apron!
  // ============================================================================
  const rackZ = -4.22;
  const rackDepth = 0.92;
  const rackHeight = 4.18;
  const bayXs = [5.45, 7.85, 10.25, 12.65]; // 3 bays x 2.40m

  const uprightPostGeo = trackGeo(new THREE.BoxGeometry(0.09, rackHeight, 0.09));
  const rackFootGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.04, 0.16));
  const rackBraceGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.04, rackDepth));

  for (const ux of bayXs) {
    for (const zOff of [-rackDepth / 2, rackDepth / 2]) {
      const post = new THREE.Mesh(uprightPostGeo, materials.rackUpright);
      post.position.set(ux, rackHeight / 2, rackZ + zOff);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);

      const foot = new THREE.Mesh(rackFootGeo, materials.safetyAmber);
      foot.position.set(ux, 0.02, rackZ + zOff);
      group.add(foot);
    }

    for (let by = 0.45; by <= 3.75; by += 0.66) {
      const brace = new THREE.Mesh(rackBraceGeo, materials.rackUpright);
      brace.position.set(ux, by, rackZ);
      group.add(brace);
    }
  }

  // Safety yellow rack-end floor protectors
  const rackGuardGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 12));
  const rackGuardBarGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.08, rackDepth + 0.16));
  for (const gx of [5.26, 12.84]) {
    for (const zOff of [-rackDepth / 2 - 0.04, rackDepth / 2 + 0.04]) {
      const gPost = new THREE.Mesh(rackGuardGeo, materials.safetyAmber);
      gPost.position.set(gx, 0.225, rackZ + zOff);
      group.add(gPost);
    }
    const gBar = new THREE.Mesh(rackGuardBarGeo, materials.safetyAmber);
    gBar.position.set(gx, 0.36, rackZ);
    group.add(gBar);
  }

  // Horizontal Orange Step Beams & Steel Wire Decks (3 tiers)
  const tierHeights = [0.22, 1.56, 2.9];
  const beamGeo = trackGeo(new THREE.BoxGeometry(2.34, 0.11, 0.06));
  const deckPlateGeo = trackGeo(new THREE.BoxGeometry(2.28, 0.03, rackDepth - 0.08));

  for (let b = 0; b < 3; b++) {
    const bayMidX = (bayXs[b] + bayXs[b + 1]) / 2;
    for (const ty of tierHeights) {
      for (const zOff of [-rackDepth / 2, rackDepth / 2]) {
        const beam = new THREE.Mesh(beamGeo, materials.rackBeamOrange);
        beam.position.set(bayMidX, ty, rackZ + zOff);
        beam.castShadow = true;
        group.add(beam);
      }
      const deck = new THREE.Mesh(deckPlateGeo, materials.galvanizedHardware);
      deck.position.set(bayMidX, ty + 0.045, rackZ);
      deck.receiveShadow = true;
      group.add(deck);
    }
  }

  // Rack Inventory: Shrink-Wrapped Pallets on Tier 1 & Tier 3
  const rackPalletGeo = trackGeo(new THREE.BoxGeometry(0.98, 0.12, 0.82));
  const rackCargoGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.82, 0.76));
  const rackWrapGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.85, 0.79));
  const rackBoxMats = [materials.cargoKraft, materials.cargoLight, materials.cargoPriority];

  const rackPalletPositions: { x: number; y: number; matIdx: number }[] = [
    { x: 6.08, y: 0.28, matIdx: 0 },
    { x: 7.22, y: 0.28, matIdx: 1 },
    { x: 8.48, y: 0.28, matIdx: 2 },
    { x: 9.62, y: 0.28, matIdx: 0 },
    { x: 10.88, y: 0.28, matIdx: 1 },
    { x: 12.02, y: 0.28, matIdx: 0 },
    { x: 6.08, y: 2.96, matIdx: 2 },
    { x: 7.22, y: 2.96, matIdx: 0 },
    { x: 8.48, y: 2.96, matIdx: 1 },
    { x: 10.88, y: 2.96, matIdx: 2 },
    { x: 12.02, y: 2.96, matIdx: 1 },
  ];

  for (const rp of rackPalletPositions) {
    const woodBase = new THREE.Mesh(rackPalletGeo, materials.palletWood);
    woodBase.position.set(rp.x, rp.y + 0.06, rackZ);
    woodBase.castShadow = true;
    group.add(woodBase);

    const cargo = new THREE.Mesh(rackCargoGeo, rackBoxMats[rp.matIdx]);
    cargo.position.set(rp.x, rp.y + 0.53, rackZ);
    cargo.castShadow = true;
    cargo.receiveShadow = true;
    group.add(cargo);

    const wrap = new THREE.Mesh(rackWrapGeo, materials.shrinkWrap);
    wrap.position.set(rp.x, rp.y + 0.53, rackZ);
    group.add(wrap);
  }

  // Tier 2: Instanced Blue Logistics Totes (24 totes in 1 draw call)
  const toteGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.62));
  const toteCount = 24;
  const toteMesh = new THREE.InstancedMesh(toteGeo, materials.toteBlue, toteCount);
  toteMesh.castShadow = true;
  toteMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let tIdx = 0;
  for (let b = 0; b < 3; b++) {
    const startX = bayXs[b] + 0.36;
    for (let slot = 0; slot < 4; slot++) {
      for (let stack = 0; stack < 2; stack++) {
        dummy.position.set(startX + slot * 0.56, 1.62 + 0.17 + stack * 0.35, rackZ);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        toteMesh.setMatrixAt(tIdx++, dummy.matrix);
      }
    }
  }
  toteMesh.instanceMatrix.needsUpdate = true;
  toteMesh.computeBoundingSphere();
  group.add(toteMesh);

  // ============================================================================
  // 5. MOTORIZED STAGING FEED ROLLER CONVEYORS (X = 11.42 .. 13.25)
  //    Feeds all 4 staging lanes (Z = -2.7, -0.9, +0.9, +2.7)
  // ============================================================================
  const laneZs = [-2.7, -0.9, 0.9, 2.7];
  const convStartX = 11.42;
  const convEndX = 13.24;
  const convLen = convEndX - convStartX; // 1.82m
  const convMidX = (convStartX + convEndX) / 2;
  const convHeight = 0.42;

  const railGeo = trackGeo(new THREE.BoxGeometry(convLen, 0.12, 0.05));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.06, convHeight - 0.04, 0.06));

  for (const lz of laneZs) {
    for (const zSide of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(railGeo, materials.gantryFrame);
      rail.position.set(convMidX, convHeight, lz + zSide);
      rail.castShadow = true;
      group.add(rail);

      for (const lx of [convStartX + 0.16, convEndX - 0.16]) {
        const leg = new THREE.Mesh(legGeo, materials.forkliftSlate);
        leg.position.set(lx, (convHeight - 0.04) / 2, lz + zSide);
        group.add(leg);
      }
    }
  }

  // Instanced Brushed Stainless Steel Conveyor Rollers (4 lanes x 9 rollers = 36 rollers)
  const rollerGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.98, 12));
  const rollersPerLane = 9;
  const rollerMesh = new THREE.InstancedMesh(
    rollerGeo,
    materials.conveyorRoller,
    laneZs.length * rollersPerLane,
  );
  rollerMesh.castShadow = true;
  rollerMesh.receiveShadow = true;
  let rIdx = 0;
  for (const lz of laneZs) {
    for (let r = 0; r < rollersPerLane; r++) {
      const rx = convStartX + 0.11 + r * 0.2;
      dummy.position.set(rx, convHeight + 0.035, lz);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      rollerMesh.setMatrixAt(rIdx++, dummy.matrix);
    }
  }
  rollerMesh.instanceMatrix.needsUpdate = true;
  rollerMesh.computeBoundingSphere();
  group.add(rollerMesh);

  // Reserve inbound cartons waiting cleanly on conveyor spurs
  const feedBoxGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.56, 0.78));
  const feedReserveZs = [-2.7, 0.9];
  feedReserveZs.forEach((fz, idx) => {
    const box = new THREE.Mesh(feedBoxGeo, idx === 0 ? materials.cargoLight : materials.cargoPriority);
    box.position.set(convEndX - 0.48, convHeight + 0.07 + 0.28, fz);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);
  });

  const setDockSafe = (isSafe: boolean) => {
    materials.dockSignalGreen.color.setHex(isSafe ? 0x10b981 : 0x1e293b);
    materials.dockSignalRed.color.setHex(isSafe ? 0x475569 : 0xef4444);
  };

  const dispose = () => {
    disposableGeometries.forEach((g) => g.dispose());
  };

  return {
    group,
    setDockSafe,
    dispose,
  };
}
