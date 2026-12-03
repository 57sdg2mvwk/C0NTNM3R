import * as THREE from 'three';
import { SceneMaterials } from '../materials';

export interface ContainerModelHandle {
  group: THREE.Group;
  floorTopY: number;
  doorThresholdX: number;
  setDoorState: (openRatio: number, lockProgress: number, sealEngaged: boolean) => void;
  setCutaway: (amount: number) => void;
  dispose: () => void;
}

/**
 * Generates a 3D trapezoidal corrugated steel panel lying in XY (width along X, height along Y),
 * extruded slightly in Z for front/back thickness, with planar UVs [0..1] for crisp branding textures.
 */
function createCorrugatedPanelGeometry(
  width: number,
  height: number,
  cycles: number,
  ribDepth: number,
  thickness: number,
): THREE.BufferGeometry {
  const halfW = width / 2;
  const halfH = height / 2;
  const stepsPerCycle = 4; // flat valley, slope up, flat crest, slope down
  const totalCols = cycles * stepsPerCycle;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getZ = (col: number) => {
    const phase = col % stepsPerCycle;
    if (phase === 0) return -ribDepth * 0.5;
    if (phase === 1) return ribDepth * 0.5;
    if (phase === 2) return ribDepth * 0.5;
    return -ribDepth * 0.5;
  };

  // Front face (+Z) and Back face (-Z)
  for (let side = 0; side < 2; side++) {
    const zOffset = side === 0 ? thickness * 0.5 : -thickness * 0.5;
    const baseVertex = positions.length / 3;

    for (let row = 0; row <= 1; row++) {
      const y = row === 0 ? -halfH : halfH;
      const v = row;
      for (let col = 0; col <= totalCols; col++) {
        const t = col / totalCols;
        const x = -halfW + t * width;
        const z = getZ(col) + zOffset;
        positions.push(x, y, z);
        uvs.push(side === 0 ? t : 1 - t, v);
      }
    }

    const rowStride = totalCols + 1;
    for (let col = 0; col < totalCols; col++) {
      const a = baseVertex + col;
      const b = baseVertex + col + 1;
      const c = baseVertex + rowStride + col;
      const d = baseVertex + rowStride + col + 1;
      if (side === 0) {
        indices.push(a, b, d, a, d, c);
      } else {
        indices.push(a, d, b, a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createContainerModel(materials: SceneMaterials): ContainerModelHandle {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.name = 'ISO40HCContainer';

  // Standard 40' High-Cube ISO dimensions (1 unit = 1m)
  const L = 12.19;
  const W = 2.44;
  const H = 2.89;
  const baseElevation = 0.08; // Twist-lock pad height above bay plinth
  const halfL = L / 2;
  const halfW = W / 2;
  const floorTopY = baseElevation + 0.1; // 0.18m interior floor surface

  // 1. Structural Chassis & Frame Group (always solid)
  const frameGroup = new THREE.Group();
  group.add(frameGroup);

  const railThickness = 0.14;
  const postSize = 0.16;

  // Longitudinal bottom side rails
  const longRailGeo = trackGeo(new THREE.BoxGeometry(L - 0.32, railThickness, railThickness));
  for (const zSign of [-1, 1]) {
    const bottomRail = new THREE.Mesh(longRailGeo, materials.containerFrame);
    bottomRail.position.set(0, baseElevation + railThickness / 2, zSign * (halfW - railThickness / 2));
    bottomRail.castShadow = true;
    bottomRail.receiveShadow = true;
    frameGroup.add(bottomRail);

    const topRail = new THREE.Mesh(longRailGeo, materials.containerFrame);
    topRail.position.set(0, baseElevation + H - railThickness / 2, zSign * (halfW - railThickness / 2));
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    frameGroup.add(topRail);
  }

  // Forklift pockets along bottom rail
  const pocketGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.1, 0.16));
  for (const zSign of [-1, 1]) {
    for (const px of [-1.05, 1.05]) {
      const pocket = new THREE.Mesh(pocketGeo, materials.rubberGasket);
      pocket.position.set(px, baseElevation + 0.06, zSign * (halfW - 0.065));
      frameGroup.add(pocket);
    }
  }

  // 4 Vertical corner posts
  const postGeo = trackGeo(new THREE.BoxGeometry(postSize, H - 0.32, postSize));
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, materials.containerFrame);
      post.position.set(
        xSign * (halfL - postSize / 2),
        baseElevation + H / 2,
        zSign * (halfW - postSize / 2),
      );
      post.castShadow = true;
      post.receiveShadow = true;
      frameGroup.add(post);
    }
  }

  // Transverse headers and sills (front and rear)
  const endHeaderGeo = trackGeo(new THREE.BoxGeometry(postSize, railThickness, W - 0.32));
  for (const xSign of [-1, 1]) {
    const sill = new THREE.Mesh(endHeaderGeo, materials.containerFrame);
    sill.position.set(xSign * (halfL - postSize / 2), baseElevation + railThickness / 2, 0);
    sill.castShadow = true;
    sill.receiveShadow = true;
    frameGroup.add(sill);

    const header = new THREE.Mesh(endHeaderGeo, materials.containerFrame);
    header.position.set(xSign * (halfL - postSize / 2), baseElevation + H - railThickness / 2, 0);
    header.castShadow = true;
    header.receiveShadow = true;
    frameGroup.add(header);
  }

  // 8 ISO Corner Castings + twist-lock aperture blocks
  const castingGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
  const holeGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.19));
  const padGeo = trackGeo(new THREE.BoxGeometry(0.24, baseElevation, 0.24));
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      // Ground twist-lock pad
      const pad = new THREE.Mesh(padGeo, materials.forkliftSlate);
      pad.position.set(
        xSign * (halfL - 0.09),
        baseElevation / 2,
        zSign * (halfW - 0.09),
      );
      pad.castShadow = true;
      pad.receiveShadow = true;
      frameGroup.add(pad);

      for (const yPos of [baseElevation + 0.09, baseElevation + H - 0.09]) {
        const casting = new THREE.Mesh(castingGeo, materials.containerCornerCasting);
        casting.position.set(
          xSign * (halfL - 0.09),
          yPos,
          zSign * (halfW - 0.09),
        );
        casting.castShadow = true;
        frameGroup.add(casting);

        const hole = new THREE.Mesh(holeGeo, materials.rubberGasket);
        hole.position.copy(casting.position);
        frameGroup.add(hole);
      }
    }
  }

  // Hardwood Interior Plank Floor
  const floorGeo = trackGeo(new THREE.BoxGeometry(L - 0.28, 0.05, W - 0.22));
  const floorMesh = new THREE.Mesh(floorGeo, materials.containerFloorWood);
  floorMesh.position.set(0, floorTopY - 0.025, 0);
  floorMesh.receiveShadow = true;
  frameGroup.add(floorMesh);

  // Interior galvanized steel scuff kickboards & lashing rings
  const kickGeo = trackGeo(new THREE.BoxGeometry(L - 0.38, 0.16, 0.02));
  const ringGeo = trackGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12));
  for (const zSign of [-1, 1]) {
    const kick = new THREE.Mesh(kickGeo, materials.galvanizedHardware);
    kick.position.set(0, floorTopY + 0.08, zSign * (halfW - 0.12));
    frameGroup.add(kick);

    for (let lx = -5.0; lx <= 5.0; lx += 2.0) {
      const ring = new THREE.Mesh(ringGeo, materials.galvanizedHardware);
      ring.position.set(lx, floorTopY + 0.04, zSign * (halfW - 0.135));
      ring.rotation.y = Math.PI / 2;
      frameGroup.add(ring);
    }
  }

  // Exterior air-ventilation louvers on upper side rails
  const ventGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.03));
  for (const zSign of [-1, 1]) {
    for (const vx of [-4.6, 4.6]) {
      const vent = new THREE.Mesh(ventGeo, materials.containerCornerCasting);
      vent.position.set(vx, baseElevation + H - 0.36, zSign * (halfW - 0.01));
      frameGroup.add(vent);
    }
  }

  // Interior LED bay strip + gentle warm interior fill light
  const ledBarGeo = trackGeo(new THREE.BoxGeometry(8.5, 0.03, 0.1));
  const ledBar = new THREE.Mesh(ledBarGeo, materials.headlightLens);
  ledBar.position.set(0, baseElevation + H - 0.14, 0);
  frameGroup.add(ledBar);

  const interiorLight = new THREE.PointLight(0xf8fafc, 2.2, 9.5, 1.4);
  interiorLight.position.set(2.2, baseElevation + H - 0.35, 0);
  frameGroup.add(interiorLight);

  // 2. Corrugated Side Walls (+Z foreground wall, -Z rear wall, -X front bulkhead)
  const sideSpan = L - 0.34;
  const wallHeight = H - 0.3;
  const sidePanelGeo = trackGeo(
    createCorrugatedPanelGeometry(sideSpan, wallHeight, 34, 0.042, 0.016),
  );

  // Back wall (-Z)
  const backWall = new THREE.Mesh(sidePanelGeo, materials.containerWallSide);
  backWall.position.set(0, baseElevation + H / 2, -(halfW - 0.06));
  backWall.rotation.y = Math.PI;
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Front-facing side wall (+Z) - supports smooth cutaway inspection
  const nearSideWallGroup = new THREE.Group();
  const nearWall = new THREE.Mesh(sidePanelGeo, materials.containerWallNear);
  nearWall.position.set(0, baseElevation + H / 2, halfW - 0.06);
  nearWall.castShadow = true;
  nearWall.receiveShadow = true;
  nearSideWallGroup.add(nearWall);
  group.add(nearSideWallGroup);

  // Front closed bulkhead (-X) - always solid
  const bulkheadGeo = trackGeo(
    createCorrugatedPanelGeometry(W - 0.34, wallHeight, 7, 0.038, 0.016),
  );
  const bulkhead = new THREE.Mesh(bulkheadGeo, materials.containerWallPlain);
  bulkhead.rotation.y = -Math.PI / 2;
  bulkhead.position.set(-(halfL - 0.06), baseElevation + H / 2, 0);
  bulkhead.castShadow = true;
  bulkhead.receiveShadow = true;
  group.add(bulkhead);

  // 3. Corrugated Roof Group (separable for cutaway/exploded view)
  const roofGroup = new THREE.Group();
  const roofGeo = trackGeo(
    createCorrugatedPanelGeometry(sideSpan, W - 0.28, 34, 0.03, 0.016),
  );
  const roofMesh = new THREE.Mesh(roofGeo, materials.containerRoof);
  roofMesh.rotation.x = -Math.PI / 2;
  roofMesh.position.set(0, baseElevation + H - 0.065, 0);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roofGroup.add(roofMesh);
  group.add(roofGroup);

  // 4. Articulated Rear Cargo Doors (+X end) with external wrap-around hinge pivots
  const doorHeight = H - 0.3;
  const doorWidth = 1.05;
  const doorPanelGeo = trackGeo(new THREE.BoxGeometry(0.05, doorHeight, doorWidth));
  const doorRibGeo = trackGeo(new THREE.BoxGeometry(0.022, doorHeight - 0.24, 0.09));
  const gasketGeo = trackGeo(new THREE.BoxGeometry(0.06, doorHeight + 0.02, 0.024));
  const lockRodGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, doorHeight - 0.08, 10));
  const handleGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.04, 0.22));
  const hingePinGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10));
  const hingeStrapGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.055, 0.34));

  interface DoorAssembly {
    pivot: THREE.Group;
    lockRods: THREE.Group[];
    handles: THREE.Group[];
    sideSign: -1 | 1;
  }

  const createDoor = (sideSign: -1 | 1): DoorAssembly => {
    // Hinge pin sits outside rear corner post so door folds cleanly outside side wall at 266°
    const pivot = new THREE.Group();
    pivot.position.set(halfL - 0.03, baseElevation + H / 2, sideSign * (halfW + 0.025));

    const leafOffsetX = -0.05;
    const leafOffsetZ = -sideSign * (halfW + 0.025 - 0.535); // centers leaf at worldZ = sideSign * 0.535

    const doorPanel = new THREE.Mesh(doorPanelGeo, materials.containerDoor);
    doorPanel.position.set(leafOffsetX, 0, leafOffsetZ);
    doorPanel.castShadow = true;
    doorPanel.receiveShadow = true;
    pivot.add(doorPanel);

    // Corrugation ribs on door exterior
    for (const rOffset of [-0.28, 0.0, 0.28]) {
      const rib = new THREE.Mesh(doorRibGeo, materials.containerDoor);
      rib.position.set(leafOffsetX + 0.026, 0, leafOffsetZ + rOffset);
      rib.castShadow = true;
      pivot.add(rib);
    }

    // Center vertical rubber gasket
    const gasket = new THREE.Mesh(gasketGeo, materials.rubberGasket);
    gasket.position.set(leafOffsetX, 0, leafOffsetZ - sideSign * (doorWidth / 2));
    pivot.add(gasket);

    // 3 External Hinges & Straps bridging pin to door panel
    for (const hy of [-0.95, 0, 0.95]) {
      const pin = new THREE.Mesh(hingePinGeo, materials.containerFrame);
      pin.position.set(0, hy, 0);
      pivot.add(pin);

      const strap = new THREE.Mesh(hingeStrapGeo, materials.containerFrame);
      strap.position.set(leafOffsetX + 0.025, hy, -sideSign * 0.16);
      pivot.add(strap);
    }

    // 2 Galvanized Vertical Locking Bars + Handles
    const lockRods: THREE.Group[] = [];
    const handles: THREE.Group[] = [];
    for (const barZOffset of [-0.24, 0.22]) {
      const rodGroup = new THREE.Group();
      rodGroup.position.set(leafOffsetX + 0.052, 0, leafOffsetZ + barZOffset);

      const rod = new THREE.Mesh(lockRodGeo, materials.galvanizedHardware);
      rod.castShadow = true;
      rodGroup.add(rod);

      const handlePivot = new THREE.Group();
      handlePivot.position.set(0.02, -0.58, 0);
      const handleMesh = new THREE.Mesh(handleGeo, materials.galvanizedHardware);
      handleMesh.position.set(0.01, 0, -sideSign * 0.09);
      handlePivot.add(handleMesh);
      rodGroup.add(handlePivot);

      pivot.add(rodGroup);
      lockRods.push(rodGroup);
      handles.push(handlePivot);
    }

    group.add(pivot);
    return { pivot, lockRods, handles, sideSign };
  };

  const leftDoor = createDoor(-1); // -Z side
  const rightDoor = createDoor(1); // +Z side

  // Customs security seal attached to right door inner latch
  const sealGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.12, 0.05));
  const securitySealMesh = new THREE.Mesh(sealGeo, materials.securitySeal);
  securitySealMesh.position.set(0.025, -0.58, -(halfW + 0.025 - 0.15));
  rightDoor.pivot.add(securitySealMesh);

  // Subtle radial contact shadow plane directly beneath container
  const shadowPlaneGeo = trackGeo(new THREE.PlaneGeometry(13.6, 3.8));
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, materials.contactShadow);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.005, 0);
  group.add(shadowPlane);

  const setDoorState = (openRatio: number, lockProgress: number, sealEngaged: boolean) => {
    const clampedOpen = THREE.MathUtils.clamp(openRatio, 0, 1);
    const maxAngle = THREE.MathUtils.degToRad(266);

    // Left door (-Z) swings outward toward -Z and folds flat along side wall
    leftDoor.pivot.rotation.y = clampedOpen * maxAngle;
    // Right door (+Z) swings outward toward +Z and folds flat along side wall
    rightDoor.pivot.rotation.y = -clampedOpen * maxAngle;

    // Locking handles rotate outward when unlocked
    const handleAngle = (1 - THREE.MathUtils.clamp(lockProgress, 0, 1)) * 0.95;
    leftDoor.handles.forEach((h) => {
      h.rotation.y = -handleAngle;
    });
    rightDoor.handles.forEach((h) => {
      h.rotation.y = handleAngle;
    });

    securitySealMesh.visible = sealEngaged;
  };

  const setCutaway = (amount: number) => {
    const t = THREE.MathUtils.clamp(amount, 0, 1);

    // Lift roof smoothly for inspection
    roofGroup.position.y = t * 2.1;

    if (t <= 0.01) {
      materials.containerRoof.transparent = false;
      materials.containerRoof.opacity = 1;
      materials.containerRoof.depthWrite = true;

      materials.containerWallNear.transparent = false;
      materials.containerWallNear.opacity = 1;
      materials.containerWallNear.depthWrite = true;

      nearSideWallGroup.visible = true;
      nearSideWallGroup.position.y = 0;
      roofGroup.visible = true;
    } else {
      materials.containerRoof.transparent = true;
      materials.containerRoof.opacity = THREE.MathUtils.lerp(1, 0.08, t);
      materials.containerRoof.depthWrite = false;
      roofGroup.visible = t < 0.85;

      materials.containerWallNear.transparent = true;
      materials.containerWallNear.opacity = THREE.MathUtils.lerp(1, 0.05, t);
      materials.containerWallNear.depthWrite = false;
      nearSideWallGroup.position.y = t * 1.4;
      nearSideWallGroup.visible = t < 0.75;
    }
  };

  const dispose = () => {
    disposableGeometries.forEach((g) => g.dispose());
  };

  return {
    group,
    floorTopY,
    doorThresholdX: halfL,
    setDoorState,
    setCutaway,
    dispose,
  };
}
