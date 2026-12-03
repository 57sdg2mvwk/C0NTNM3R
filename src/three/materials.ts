import * as THREE from 'three';
import { ContainerFinishOption } from '../types/scene';
import {
  createAsphaltBumpTexture,
  createBayFloorTexture,
  createCargoBoxTexture,
  createContactShadowTexture,
  createContainerDoorTexture,
  createContainerFloorTexture,
  createContainerSideTexture,
  createHazardStripeTexture,
  createHeadlightPoolTexture,
  createHighwayGantrySignTexture,
  createHighwayRoadTexture,
  createScannerDisplayTexture,
  createSteelBumpTexture,
  createTireTreadBumpTexture,
  createTrailerSkirtTexture,
  createTruckCabTexture,
  createWarehouseSignTexture,
  createWoodPalletTexture,
  ScannerScreenHandle,
} from './textures';

export interface SceneMaterials {
  containerWallSide: THREE.MeshPhysicalMaterial;
  containerWallNear: THREE.MeshPhysicalMaterial;
  containerWallPlain: THREE.MeshPhysicalMaterial;
  containerRoof: THREE.MeshPhysicalMaterial;
  containerFrame: THREE.MeshStandardMaterial;
  containerCornerCasting: THREE.MeshStandardMaterial;
  containerFloorWood: THREE.MeshStandardMaterial;
  containerDoor: THREE.MeshPhysicalMaterial;
  galvanizedHardware: THREE.MeshStandardMaterial;
  rubberGasket: THREE.MeshStandardMaterial;
  securitySeal: THREE.MeshStandardMaterial;
  palletWood: THREE.MeshStandardMaterial;
  cargoKraft: THREE.MeshStandardMaterial;
  cargoLight: THREE.MeshStandardMaterial;
  cargoPriority: THREE.MeshStandardMaterial;
  cargoStrap: THREE.MeshStandardMaterial;
  forkliftBody: THREE.MeshPhysicalMaterial;
  forkliftSlate: THREE.MeshStandardMaterial;
  forkliftForkSteel: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  dockPlinthSurface: THREE.MeshPhysicalMaterial;
  dockPlinthEdge: THREE.MeshStandardMaterial;
  dockRampSteel: THREE.MeshStandardMaterial;
  safetyAmber: THREE.MeshStandardMaterial;
  gantryFrame: THREE.MeshStandardMaterial;
  scannerScreen: THREE.MeshBasicMaterial;
  scannerBeam: THREE.MeshBasicMaterial;
  operatorSuitNavy: THREE.MeshStandardMaterial;
  operatorShirt: THREE.MeshStandardMaterial;
  operatorVestBlue: THREE.MeshStandardMaterial;
  operatorVestEmerald: THREE.MeshStandardMaterial;
  operatorHelmet: THREE.MeshPhysicalMaterial;
  operatorSkin: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  warehouseWall: THREE.MeshStandardMaterial;
  warehouseBeam: THREE.MeshStandardMaterial;
  warehouseGlass: THREE.MeshPhysicalMaterial;
  warehouseSign: THREE.MeshBasicMaterial;
  rackUpright: THREE.MeshStandardMaterial;
  rackBeamOrange: THREE.MeshStandardMaterial;
  toteBlue: THREE.MeshPhysicalMaterial;
  conveyorRoller: THREE.MeshStandardMaterial;
  hazardStripe: THREE.MeshStandardMaterial;
  dockSignalGreen: THREE.MeshBasicMaterial;
  dockSignalRed: THREE.MeshBasicMaterial;
  shrinkWrap: THREE.MeshPhysicalMaterial;
  headlightLens: THREE.MeshBasicMaterial;
  headlightBeam: THREE.MeshBasicMaterial;
  highwayAsphalt: THREE.MeshStandardMaterial;
  highwayTerrain: THREE.MeshStandardMaterial;
  highwayGantrySign: THREE.MeshBasicMaterial;
  truckCabBody: THREE.MeshPhysicalMaterial;
  truckCabLivery: THREE.MeshPhysicalMaterial;
  truckWindshield: THREE.MeshPhysicalMaterial;
  truckChrome: THREE.MeshStandardMaterial;
  tailLightRed: THREE.MeshBasicMaterial;
  foliagePine: THREE.MeshStandardMaterial;
  trunkBark: THREE.MeshStandardMaterial;
  trailerSkirt: THREE.MeshPhysicalMaterial;
  distantSilhouette: THREE.MeshStandardMaterial;
  scannerScreenHandle: ScannerScreenHandle;
  applyFinish: (finish: ContainerFinishOption) => void;
  dispose: () => void;
}

export function createSceneMaterials(
  initialFinish: ContainerFinishOption,
  maxAnisotropy: number,
): SceneMaterials {
  const disposableTextures: THREE.Texture[] = [];

  let currentSideTex = createContainerSideTexture(initialFinish, maxAnisotropy);
  let currentDoorTex = createContainerDoorTexture(initialFinish, maxAnisotropy);
  const steelBumpTex = createSteelBumpTexture(maxAnisotropy);
  const floorWoodTex = createContainerFloorTexture(maxAnisotropy);
  const palletWoodTex = createWoodPalletTexture(maxAnisotropy);
  const cargoKraftTex = createCargoBoxTexture('kraft', maxAnisotropy);
  const cargoLightTex = createCargoBoxTexture('light', maxAnisotropy);
  const cargoPriorityTex = createCargoBoxTexture('priority', maxAnisotropy);
  const bayFloorTex = createBayFloorTexture(maxAnisotropy);
  const contactShadowTex = createContactShadowTexture();
  const warehouseSignTex = createWarehouseSignTexture(maxAnisotropy);
  const hazardStripeTex = createHazardStripeTexture(maxAnisotropy);
  const highwayRoadTex = createHighwayRoadTexture(maxAnisotropy);
  const highwayGantrySignTex = createHighwayGantrySignTexture(maxAnisotropy);
  const truckCabTex = createTruckCabTexture(maxAnisotropy);
  const asphaltBumpTex = createAsphaltBumpTexture(maxAnisotropy);
  const tireTreadTex = createTireTreadBumpTexture(maxAnisotropy);
  const headlightPoolTex = createHeadlightPoolTexture();
  const trailerSkirtTex = createTrailerSkirtTexture(maxAnisotropy);
  const scannerScreenHandle = createScannerDisplayTexture(maxAnisotropy);

  disposableTextures.push(
    steelBumpTex,
    floorWoodTex,
    palletWoodTex,
    cargoKraftTex,
    cargoLightTex,
    cargoPriorityTex,
    bayFloorTex,
    contactShadowTex,
    warehouseSignTex,
    hazardStripeTex,
    highwayRoadTex,
    highwayGantrySignTex,
    truckCabTex,
    asphaltBumpTex,
    tireTreadTex,
    headlightPoolTex,
    trailerSkirtTex,
    scannerScreenHandle.texture,
  );

  // Corrugated steel back side wall (always opaque)
  const containerWallSide = new THREE.MeshPhysicalMaterial({
    map: currentSideTex,
    bumpMap: steelBumpTex,
    bumpScale: 0.004,
    metalness: initialFinish.metalness,
    roughness: initialFinish.roughness,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });

  // Near (+Z) corrugated steel wall (supports smooth cutaway fade)
  const containerWallNear = new THREE.MeshPhysicalMaterial({
    map: currentSideTex,
    bumpMap: steelBumpTex,
    bumpScale: 0.004,
    metalness: initialFinish.metalness,
    roughness: initialFinish.roughness,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    transparent: false,
    opacity: 1,
  });

  // Plain corrugated front bulkhead (always opaque)
  const containerWallPlain = new THREE.MeshPhysicalMaterial({
    color: initialFinish.bodyColor,
    bumpMap: steelBumpTex,
    bumpScale: 0.004,
    metalness: initialFinish.metalness,
    roughness: initialFinish.roughness,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
  });

  // Corrugated roof (supports smooth cutaway fade/lift)
  const containerRoof = new THREE.MeshPhysicalMaterial({
    color: initialFinish.bodyColor,
    bumpMap: steelBumpTex,
    bumpScale: 0.004,
    metalness: initialFinish.metalness,
    roughness: initialFinish.roughness,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    transparent: false,
    opacity: 1,
  });

  const containerFrame = new THREE.MeshStandardMaterial({
    color: initialFinish.frameColor,
    metalness: 0.55,
    roughness: 0.34,
  });

  const containerCornerCasting = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.82,
    roughness: 0.32,
  });

  const containerFloorWood = new THREE.MeshStandardMaterial({
    map: floorWoodTex,
    roughness: 0.85,
    metalness: 0.04,
  });

  const containerDoor = new THREE.MeshPhysicalMaterial({
    map: currentDoorTex,
    bumpMap: steelBumpTex,
    bumpScale: 0.004,
    metalness: initialFinish.metalness,
    roughness: initialFinish.roughness,
    clearcoat: 0.22,
    clearcoatRoughness: 0.42,
  });

  const galvanizedHardware = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.24,
  });

  const rubberGasket = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.05,
    roughness: 0.92,
  });

  const securitySeal = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    metalness: 0.15,
    roughness: 0.35,
  });

  const palletWood = new THREE.MeshStandardMaterial({
    map: palletWoodTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const cargoKraft = new THREE.MeshStandardMaterial({
    map: cargoKraftTex,
    roughness: 0.9,
    metalness: 0.02,
  });

  const cargoLight = new THREE.MeshStandardMaterial({
    map: cargoLightTex,
    roughness: 0.86,
    metalness: 0.03,
  });

  const cargoPriority = new THREE.MeshStandardMaterial({
    map: cargoPriorityTex,
    roughness: 0.82,
    metalness: 0.05,
  });

  const cargoStrap = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.4,
    metalness: 0.15,
  });

  const forkliftBody = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    metalness: 0.35,
    roughness: 0.32,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });

  const forkliftSlate = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.45,
  });

  const forkliftForkSteel = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.88,
    roughness: 0.28,
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    color: 0x171c24,
    bumpMap: tireTreadTex,
    bumpScale: 0.012,
    metalness: 0.04,
    roughness: 0.9,
  });

  const dockPlinthSurface = new THREE.MeshPhysicalMaterial({
    map: bayFloorTex,
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
  });

  const dockPlinthEdge = new THREE.MeshStandardMaterial({
    color: 0xdbe3ed,
    roughness: 0.55,
    metalness: 0.12,
  });

  const dockRampSteel = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.72,
    roughness: 0.42,
  });

  const safetyAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.2,
    roughness: 0.4,
  });

  const gantryFrame = new THREE.MeshStandardMaterial({
    color: 0x273549,
    metalness: 0.65,
    roughness: 0.34,
  });

  const scannerScreen = new THREE.MeshBasicMaterial({
    map: scannerScreenHandle.texture,
  });

  const scannerBeam = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const operatorSuitNavy = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.05,
  });

  const operatorShirt = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.78,
    metalness: 0.02,
  });

  const operatorVestBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.65,
    metalness: 0.05,
  });

  const operatorVestEmerald = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.65,
    metalness: 0.05,
  });

  const operatorHelmet = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.08,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  });

  const operatorSkin = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.75,
    metalness: 0.02,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.48,
  });

  const warehouseWall = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.08,
  });

  const warehouseBeam = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });

  const warehouseGlass = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });

  const warehouseSign = new THREE.MeshBasicMaterial({
    map: warehouseSignTex,
  });

  const rackUpright = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.45,
    metalness: 0.55,
  });

  const rackBeamOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.38,
    metalness: 0.35,
  });

  const toteBlue = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.38,
    metalness: 0.06,
    clearcoat: 0.35,
  });

  const conveyorRoller = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.92,
  });

  const hazardStripe = new THREE.MeshStandardMaterial({
    map: hazardStripeTex,
    roughness: 0.55,
    metalness: 0.1,
  });

  const dockSignalGreen = new THREE.MeshBasicMaterial({
    color: 0x10b981,
  });

  const dockSignalRed = new THREE.MeshBasicMaterial({
    color: 0x475569,
  });

  const shrinkWrap = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });

  const headlightLens = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
  });

  const headlightBeam = new THREE.MeshBasicMaterial({
    map: headlightPoolTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const highwayAsphalt = new THREE.MeshStandardMaterial({
    map: highwayRoadTex,
    bumpMap: asphaltBumpTex,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.05,
  });

  const highwayTerrain = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    roughness: 0.94,
    metalness: 0.01,
  });

  const highwayGantrySign = new THREE.MeshBasicMaterial({
    map: highwayGantrySignTex,
  });

  const truckCabBody = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.24,
    metalness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const truckCabLivery = new THREE.MeshPhysicalMaterial({
    map: truckCabTex,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const truckWindshield = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const truckChrome = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.95,
  });

  const tailLightRed = new THREE.MeshBasicMaterial({
    color: 0xef4444,
  });

  const foliagePine = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f,
    roughness: 0.85,
    metalness: 0.02,
  });

  const trunkBark = new THREE.MeshStandardMaterial({
    color: 0x6b4f3a,
    roughness: 0.92,
    metalness: 0.02,
  });

  const trailerSkirt = new THREE.MeshPhysicalMaterial({
    map: trailerSkirtTex,
    roughness: 0.28,
    metalness: 0.18,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });

  const distantSilhouette = new THREE.MeshStandardMaterial({
    color: 0xdbe4ef,
    roughness: 0.92,
    metalness: 0.05,
  });

  const allMaterials: THREE.Material[] = [
    containerWallSide,
    containerWallNear,
    containerWallPlain,
    containerRoof,
    containerFrame,
    containerCornerCasting,
    containerFloorWood,
    containerDoor,
    galvanizedHardware,
    rubberGasket,
    securitySeal,
    palletWood,
    cargoKraft,
    cargoLight,
    cargoPriority,
    cargoStrap,
    forkliftBody,
    forkliftSlate,
    forkliftForkSteel,
    tireRubber,
    dockPlinthSurface,
    dockPlinthEdge,
    dockRampSteel,
    safetyAmber,
    gantryFrame,
    scannerScreen,
    scannerBeam,
    operatorSuitNavy,
    operatorShirt,
    operatorVestBlue,
    operatorVestEmerald,
    operatorHelmet,
    operatorSkin,
    contactShadow,
    warehouseWall,
    warehouseBeam,
    warehouseGlass,
    warehouseSign,
    rackUpright,
    rackBeamOrange,
    toteBlue,
    conveyorRoller,
    hazardStripe,
    dockSignalGreen,
    dockSignalRed,
    shrinkWrap,
    headlightLens,
    headlightBeam,
    highwayAsphalt,
    highwayTerrain,
    highwayGantrySign,
    truckCabBody,
    truckCabLivery,
    truckWindshield,
    truckChrome,
    tailLightRed,
    foliagePine,
    trunkBark,
    trailerSkirt,
    distantSilhouette,
  ];

  const applyFinish = (finish: ContainerFinishOption) => {
    const nextSideTex = createContainerSideTexture(finish, maxAnisotropy);
    const nextDoorTex = createContainerDoorTexture(finish, maxAnisotropy);

    containerWallSide.map = nextSideTex;
    containerWallSide.metalness = finish.metalness;
    containerWallSide.roughness = finish.roughness;
    containerWallSide.needsUpdate = true;

    containerWallNear.map = nextSideTex;
    containerWallNear.metalness = finish.metalness;
    containerWallNear.roughness = finish.roughness;
    containerWallNear.needsUpdate = true;

    containerDoor.map = nextDoorTex;
    containerDoor.metalness = finish.metalness;
    containerDoor.roughness = finish.roughness;
    containerDoor.needsUpdate = true;

    containerWallPlain.color.setHex(finish.bodyColor);
    containerWallPlain.metalness = finish.metalness;
    containerWallPlain.roughness = finish.roughness;
    containerWallPlain.needsUpdate = true;

    containerRoof.color.setHex(finish.bodyColor);
    containerRoof.metalness = finish.metalness;
    containerRoof.roughness = finish.roughness;
    containerRoof.needsUpdate = true;

    containerFrame.color.setHex(finish.frameColor);

    currentSideTex.dispose();
    currentDoorTex.dispose();
    currentSideTex = nextSideTex;
    currentDoorTex = nextDoorTex;
  };

  const dispose = () => {
    currentSideTex.dispose();
    currentDoorTex.dispose();
    disposableTextures.forEach((t) => t.dispose());
    allMaterials.forEach((m) => m.dispose());
  };

  return {
    containerWallSide,
    containerWallNear,
    containerWallPlain,
    containerRoof,
    containerFrame,
    containerCornerCasting,
    containerFloorWood,
    containerDoor,
    galvanizedHardware,
    rubberGasket,
    securitySeal,
    palletWood,
    cargoKraft,
    cargoLight,
    cargoPriority,
    cargoStrap,
    forkliftBody,
    forkliftSlate,
    forkliftForkSteel,
    tireRubber,
    dockPlinthSurface,
    dockPlinthEdge,
    dockRampSteel,
    safetyAmber,
    gantryFrame,
    scannerScreen,
    scannerBeam,
    operatorSuitNavy,
    operatorShirt,
    operatorVestBlue,
    operatorVestEmerald,
    operatorHelmet,
    operatorSkin,
    contactShadow,
    warehouseWall,
    warehouseBeam,
    warehouseGlass,
    warehouseSign,
    rackUpright,
    rackBeamOrange,
    toteBlue,
    conveyorRoller,
    hazardStripe,
    dockSignalGreen,
    dockSignalRed,
    shrinkWrap,
    headlightLens,
    headlightBeam,
    highwayAsphalt,
    highwayTerrain,
    highwayGantrySign,
    truckCabBody,
    truckCabLivery,
    truckWindshield,
    truckChrome,
    tailLightRed,
    foliagePine,
    trunkBark,
    trailerSkirt,
    distantSilhouette,
    scannerScreenHandle,
    applyFinish,
    dispose,
  };
}
