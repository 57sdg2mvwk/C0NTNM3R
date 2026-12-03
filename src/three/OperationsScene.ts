import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CameraPresetId,
  CONTAINER_FINISHES,
  ContainerFinishId,
  OperationMode,
  OperationsTelemetry,
} from '../types/scene';
import { createSceneMaterials } from './materials';
import {
  CargoPalletHandle,
  createCargoPalletUnit,
  createForkliftModel,
  createSharedCargoGeometries,
} from './models/cargoAndForklift';
import { createContainerModel } from './models/container';
import { createHighwayRouteScene } from './models/highwayRouteScene';
import { createLoadingDockModel } from './models/loadingDock';
import { createWarehouseEnvironment } from './models/warehouseEnvironment';

interface CameraPreset {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  isometric: {
    position: new THREE.Vector3(14.2, 8.8, 17.8),
    target: new THREE.Vector3(1.1, 1.75, -0.6),
  },
  'rear-doors': {
    position: new THREE.Vector3(11.8, 3.6, 5.2),
    target: new THREE.Vector3(1.4, 1.45, 0),
  },
  'side-profile': {
    position: new THREE.Vector3(-0.2, 3.4, 17.4),
    target: new THREE.Vector3(-0.2, 1.4, 0),
  },
  'top-plan': {
    position: new THREE.Vector3(0.8, 20.5, 4.6),
    target: new THREE.Vector3(0.8, 0.6, 0),
  },
};

// Container center = -3.8 -> spans X: -9.895 .. +2.295 (Z=±0.50 keeps forklift & pallets clear of ±1.06m door posts)
const CONTAINER_BAY_SLOTS: { x: number; z: number }[] = [
  { x: -8.8, z: -0.5 },
  { x: -8.8, z: 0.5 },
  { x: -7.15, z: -0.5 },
  { x: -7.15, z: 0.5 },
  { x: -5.5, z: -0.5 },
  { x: -5.5, z: 0.5 },
  { x: -3.85, z: -0.5 },
  { x: -3.85, z: 0.5 },
  { x: -2.2, z: -0.5 },
  { x: -2.2, z: 0.5 },
];

// Dedicated staging bays on right dock apron (zero overlap with maneuvering zone)
const STAGING_SLOTS: { x: number; z: number }[] = [
  { x: 10.4, z: -2.7 },
  { x: 10.4, z: -0.9 },
  { x: 10.4, z: 0.9 },
  { x: 10.4, z: 2.7 },
];

const _prevForkliftPos = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetCamLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class OperationsSceneEngine {
  private containerEl: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private envRT: THREE.WebGLRenderTarget;

  private materials: ReturnType<typeof createSceneMaterials>;
  private warehouseGroup: THREE.Group;
  private containerModel: ReturnType<typeof createContainerModel>;
  private dockModel: ReturnType<typeof createLoadingDockModel>;
  private warehouseEnv: ReturnType<typeof createWarehouseEnvironment>;
  private highwayRoute: ReturnType<typeof createHighwayRouteScene>;
  private forklift: ReturnType<typeof createForkliftModel>;
  private sharedCargoGeos: ReturnType<typeof createSharedCargoGeometries>;
  private pallets: CargoPalletHandle[] = [];
  private keyLight!: THREE.DirectionalLight;
  private dissolveEl: HTMLDivElement;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private simTime = 1.05;
  private isPlaying = true;
  private mode: OperationMode = 'auto-cycle';
  private cutawayTarget = 0;
  private cutawayCurrent = 0;

  private doorsOpenCurrent = 0.85;
  private lockProgressCurrent = 0;
  private prevForkliftYaw = Math.PI;
  private steerAngleCurrent = 0;
  private isHighwayAct = false;
  private userOrbitedInAct = false;

  private cameraTransitionActive = false;
  private activeCameraPreset: CameraPresetId = 'isometric';

  private onTelemetry?: (t: OperationsTelemetry) => void;
  private onContextLostChange?: (lost: boolean) => void;
  private lastTelemetryTime = -1;

  constructor(
    containerEl: HTMLElement,
    options?: {
      onTelemetry?: (t: OperationsTelemetry) => void;
      onContextLostChange?: (lost: boolean) => void;
    },
  ) {
    this.containerEl = containerEl;
    this.onTelemetry = options?.onTelemetry;
    this.onContextLostChange = options?.onContextLostChange;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(containerEl.clientWidth, 1);
    const height = Math.max(containerEl.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(this.renderer.domElement);

    // Subtle non-interactive studio cross-dissolve layer between Warehouse and Highway scenes
    this.dissolveEl = document.createElement('div');
    this.dissolveEl.style.cssText =
      'position:absolute;inset:0;pointer-events:none;background:#f3f6fa;opacity:0;';
    containerEl.appendChild(this.dissolveEl);

    this.scene = new THREE.Scene();
    const bgHex = 0xf3f6fa;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.Fog(bgHex, 42, 95);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 180);
    this.camera.position.copy(CAMERA_PRESETS.isometric.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(CAMERA_PRESETS.isometric.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 42;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      this.userOrbitedInAct = true;
    });

    this.setupLighting();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createSceneMaterials(CONTAINER_FINISHES[0], maxAniso);

    this.warehouseGroup = new THREE.Group();
    this.scene.add(this.warehouseGroup);

    this.dockModel = createLoadingDockModel(this.materials);
    this.warehouseGroup.add(this.dockModel.group);

    this.warehouseEnv = createWarehouseEnvironment(this.materials);
    this.warehouseGroup.add(this.warehouseEnv.group);

    this.containerModel = createContainerModel(this.materials);
    this.containerModel.group.position.set(this.dockModel.containerCenterX, 0, 0);
    this.scene.add(this.containerModel.group);

    this.forklift = createForkliftModel(this.materials);
    this.warehouseGroup.add(this.forklift.group);

    this.highwayRoute = createHighwayRouteScene(this.materials);
    this.highwayRoute.group.visible = false;
    this.scene.add(this.highwayRoute.group);

    this.sharedCargoGeos = createSharedCargoGeometries();
    for (let i = 0; i < 10; i++) {
      const pallet = createCargoPalletUnit(i, this.sharedCargoGeos, this.materials);
      this.pallets.push(pallet);
      this.warehouseGroup.add(pallet.group);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.lastTimestamp = performance.now();
    this.updateSceneKinematics(0.016, this.lastTimestamp * 0.001);
    this.tick();
  }

  private setupLighting() {
    const hemi = new THREE.HemisphereLight(0xf4f8ff, 0x94a3b8, 0.9);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff6e9, 1.72);
    this.keyLight.position.set(12, 18, 14);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 56;
    const d = 17;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0xcbe2ff, 1.02);
    rimLight.position.set(-14, 9, -11);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xffffff, 2.5, 16, 5);
      softboxTop.position.set(1, 9.0, 2);
      softboxTop.lookAt(1, 1.2, 0);
      this.scene.add(softboxTop);
    }
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
  }

  public setMode(mode: OperationMode) {
    this.mode = mode;
    if (mode === 'loading' && (this.simTime < 1.0 || this.simTime > 11.4)) {
      this.simTime = 1.05;
    }
  }

  public setFinish(finishId: ContainerFinishId) {
    const found = CONTAINER_FINISHES.find((f) => f.id === finishId);
    if (found) {
      this.materials.applyFinish(found);
    }
  }

  public setCutaway(amount: number) {
    this.cutawayTarget = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setCameraPreset(preset: CameraPresetId) {
    this.activeCameraPreset = preset;
    this.cameraTransitionActive = true;
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.containerEl.clientWidth, 1);
    const height = Math.max(this.containerEl.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostChange?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLostChange?.(false);
  };

  private updateSceneKinematics(delta: number, elapsedSec: number) {
    const tripDuration = 2.6;
    const loadStart = 1.0;
    const loadEnd = loadStart + 4 * tripDuration; // 11.4s
    const highwayStart = 13.35;
    const highwayEnd = 20.625;
    const cycleTotal = 21.0;

    if (this.isPlaying) {
      if (this.mode === 'auto-cycle') {
        this.simTime = (this.simTime + delta) % cycleTotal;
      } else if (this.mode === 'loading') {
        const span = loadEnd - loadStart;
        const offset = Math.max(0, this.simTime - loadStart);
        this.simTime = loadStart + ((offset + delta) % span);
      }
    }

    // Studio cross-dissolve opacity around scene cuts (13.35s -> highway, 20.625s -> warehouse)
    let dissolveOpacity = 0;
    if (this.mode === 'auto-cycle') {
      if (this.simTime >= 12.95 && this.simTime <= 13.75) {
        const p = (this.simTime - 12.95) / 0.8;
        dissolveOpacity = Math.sin(p * Math.PI);
      } else if (this.simTime >= 20.25 && this.simTime <= 21.0) {
        const p = (this.simTime - 20.25) / 0.75;
        dissolveOpacity = Math.sin(p * Math.PI);
      }
    }
    this.dissolveEl.style.opacity = dissolveOpacity.toFixed(3);

    const nextHighwayAct =
      this.mode === 'auto-cycle' && this.simTime >= highwayStart && this.simTime < highwayEnd;

    if (nextHighwayAct !== this.isHighwayAct) {
      this.isHighwayAct = nextHighwayAct;
      this.userOrbitedInAct = false;
      this.cameraTransitionActive = false;

      if (this.isHighwayAct) {
        // Switch cleanly to Act 2: Sealed Container Mounted on Semi-Truck En Route
        this.warehouseGroup.visible = false;
        this.highwayRoute.group.visible = true;
        this.highwayRoute.resetScroll();

        this.highwayRoute.containerMount.add(this.containerModel.group);
        this.containerModel.group.position.set(0, 0, 0);
        this.containerModel.group.rotation.set(0, 0, 0);
        this.doorsOpenCurrent = 0;
        this.lockProgressCurrent = 1;
        this.containerModel.setDoorState(0, 1, true);
        this.containerModel.setCutaway(0);

        for (let i = 0; i < this.pallets.length; i++) {
          this.pallets[i].group.visible = false;
        }

        this.keyLight.position.set(-14, 19, 14);
        this.keyLight.target.position.set(-2, 1, -2.5);
        this.camera.position.set(-15.0, 5.1, 12.2);
        this.controls.target.set(-2.0, 1.9, -2.5);
      } else {
        // Return cleanly to Act 1: Warehouse Loading Bay
        this.highwayRoute.group.visible = false;
        this.warehouseGroup.visible = true;

        this.scene.add(this.containerModel.group);
        this.containerModel.group.position.set(this.dockModel.containerCenterX, 0, 0);
        this.containerModel.group.rotation.set(0, 0, 0);
        this.doorsOpenCurrent = 0;
        this.lockProgressCurrent = 1;
        this.containerModel.setDoorState(0, 1, true);

        for (let i = 0; i < this.pallets.length; i++) {
          this.pallets[i].group.visible = true;
        }

        this.keyLight.position.set(12, 18, 14);
        this.keyLight.target.position.set(1, 0, 0);
        this.camera.position.copy(CAMERA_PRESETS.isometric.position);
        this.controls.target.copy(CAMERA_PRESETS.isometric.target);
      }
    }

    // Active Act 2 Update: Highway En Route
    if (this.isHighwayAct) {
      this.highwayRoute.update(delta, elapsedSec);

      if (!this.userOrbitedInAct && !this.cameraTransitionActive) {
        const uRoute = THREE.MathUtils.clamp(
          (this.simTime - highwayStart) / (highwayEnd - highwayStart),
          0,
          1,
        );
        // Subtle cinematic drone tracking drift from front-3/4 cab angle toward sweeping side-3/4 angle
        _targetCamPos.set(
          THREE.MathUtils.lerp(-15.2, -10.8, uRoute),
          THREE.MathUtils.lerp(5.1, 4.45, uRoute),
          THREE.MathUtils.lerp(12.2, 13.6, uRoute),
        );
        _targetCamLook.set(
          THREE.MathUtils.lerp(-2.2, -1.6, uRoute),
          1.9,
          -2.55,
        );
        this.camera.position.lerp(_targetCamPos, Math.min(1, delta * 3.5));
        this.controls.target.lerp(_targetCamLook, Math.min(1, delta * 3.5));
      }

      this.controls.update();
      return;
    }

    let targetDoorsOpen = 1;
    let targetLockProgress = 0;
    let sealEngaged = false;
    let phaseLabel = 'Carga en curso';
    let loadedCount = 6;
    let activePalletIndex = -1;
    let scanIntensity = 0;

    // Forklift defaults (parked cleanly in ready apron facing staging bay)
    let forkliftX = 6.7;
    let forkliftZ = 0;
    let forkliftYaw = Math.PI;
    let forkHeight = 0.04;
    let carriedPalletIdx = -1;

    if (this.mode === 'doors-open') {
      targetDoorsOpen = 1;
      targetLockProgress = 0;
      sealEngaged = false;
      phaseLabel = 'Puertas abiertas · Inspección';
      loadedCount = 8;
      forkliftX = 6.7;
      forkliftZ = 2.35;
      forkliftYaw = -Math.PI * 0.25;
      forkHeight = 0.06;
    } else if (this.mode === 'sealed') {
      targetDoorsOpen = 0;
      targetLockProgress = 1;
      sealEngaged = true;
      phaseLabel = 'Sellado y listo para despacho';
      loadedCount = 10;
      forkliftX = 6.8;
      forkliftZ = 2.65;
      forkliftYaw = -Math.PI * 0.35;
      forkHeight = 0.04;
    } else {
      const t = this.simTime;

      if (t < loadStart) {
        // Opening doors rapidly & smoothly
        const p = THREE.MathUtils.smoothstep(t, 0.15, 0.95);
        targetLockProgress = 1 - THREE.MathUtils.smoothstep(t, 0, 0.35);
        targetDoorsOpen = p;
        phaseLabel = 'Apertura de contenedor';
        loadedCount = 6;
        forkliftX = 6.75;
        forkliftZ = 0;
        forkliftYaw = Math.PI;
      } else if (t < loadEnd) {
        targetDoorsOpen = 1;
        targetLockProgress = 0;

        const tripIdx = Math.min(3, Math.floor((t - loadStart) / tripDuration));
        const u = ((t - loadStart) % tripDuration) / tripDuration;
        const palletIdx = 6 + tripIdx;
        activePalletIndex = palletIdx;
        const stageSlot = STAGING_SLOTS[tripIdx];
        const baySlot = CONTAINER_BAY_SLOTS[palletIdx];

        // Exact fork attachment offset: attachPoint is at localX = -1.64
        const attachDist = 1.64;
        const pickupX = stageSlot.x - attachDist; // 8.76 when facing +X (yaw = PI)
        const dropoffX = baySlot.x + attachDist; // when facing -X (yaw = 0)
        const readyX = 6.75;
        const archApproachX = 6.35;

        if (u < 0.2) {
          // 1. Drive forward & steer smoothly from ready apron (6.7, 0) to staging pallet (8.76, stageZ)
          const k = THREE.MathUtils.smoothstep(u, 0.0, 0.2);
          const zProgress = THREE.MathUtils.smoothstep(k, 0.0, 0.72);
          forkliftX = THREE.MathUtils.lerp(readyX, pickupX, k);
          forkliftZ = THREE.MathUtils.lerp(0, stageSlot.z, zProgress);

          // Exact analytical tangent heading along curved approach
          const vx = pickupX - readyX;
          let vz = 0;
          if (k < 0.72) {
            const s = k / 0.72;
            vz = (stageSlot.z / 0.72) * (6 * s * (1 - s));
          }
          forkliftYaw = Math.atan2(vz, -vx);
          forkHeight = 0.01; // Forks aligned directly inside pallet fork pocket
          loadedCount = palletIdx;
          phaseLabel = `Alineando con ${this.pallets[palletIdx].code}`;
        } else if (u < 0.26) {
          // 2. Lift pallet cleanly off staging floor
          const liftK = THREE.MathUtils.smoothstep(u, 0.2, 0.26);
          forkliftX = pickupX;
          forkliftZ = stageSlot.z;
          forkliftYaw = Math.PI;
          forkHeight = THREE.MathUtils.lerp(0.01, 0.2, liftK);
          if (u >= 0.21) carriedPalletIdx = palletIdx;
          loadedCount = palletIdx;
          phaseLabel = `Cargando ${this.pallets[palletIdx].code}`;
        } else if (u < 0.34) {
          // 3. Reverse straight back out of staging rack to open maneuvering apron (X = 7.0)
          const revK = THREE.MathUtils.smoothstep(u, 0.26, 0.34);
          forkliftX = THREE.MathUtils.lerp(pickupX, 7.0, revK);
          forkliftZ = stageSlot.z;
          forkliftYaw = Math.PI;
          forkHeight = 0.2;
          carriedPalletIdx = palletIdx;
          loadedCount = palletIdx;
          phaseLabel = `Maniobra en bahía · ${this.pallets[palletIdx].code}`;
        } else if (u < 0.5) {
          // 4. Smooth 180-degree turn on wide apron (X: 7.0 -> 5.9) & align to container lane baySlot.z
          const turnK = THREE.MathUtils.smoothstep(u, 0.34, 0.5);
          // Turn inward through center Z=0 so swept nose stays clear of edges, arch, and staging bays
          const turnSign = stageSlot.z >= 0 ? 1 : -1;
          forkliftX =
            THREE.MathUtils.lerp(7.0, archApproachX, turnK) -
            Math.sin(Math.PI * turnK) * 0.25;
          forkliftZ = THREE.MathUtils.lerp(stageSlot.z, baySlot.z, turnK);
          forkliftYaw = Math.PI + turnSign * Math.PI * turnK;
          forkHeight = 0.2;
          carriedPalletIdx = palletIdx;
          loadedCount = palletIdx;
          phaseLabel = `Alineando a rampa · ${this.pallets[palletIdx].code}`;
        } else if (u < 0.72) {
          // 5. Drive straight forward through RFID Scanner Arch, up dock ramp, into exact container bay
          const driveK = THREE.MathUtils.smoothstep(u, 0.5, 0.72);
          forkliftX = THREE.MathUtils.lerp(archApproachX, dropoffX, driveK);
          forkliftZ = baySlot.z; // Lane-locked: zero wall or adjacent pallet collision
          forkliftYaw = 0;
          forkHeight = 0.2;
          carriedPalletIdx = palletIdx;
          loadedCount = palletIdx;

          const palletWorldX = forkliftX - attachDist;
          const distToArch = Math.abs(palletWorldX - this.dockModel.scannerX);
          if (distToArch < 1.05) {
            scanIntensity = 1 - distToArch / 1.05;
            phaseLabel = `Escaneo RFID · ${this.pallets[palletIdx].code}`;
          } else {
            phaseLabel = `Estibando ${this.pallets[palletIdx].code}`;
          }
        } else if (u < 0.78) {
          // 6. Lower pallet smoothly onto container floor (y = 0.18) and release
          const dropK = THREE.MathUtils.smoothstep(u, 0.72, 0.78);
          forkliftX = dropoffX;
          forkliftZ = baySlot.z;
          forkliftYaw = 0;
          forkHeight = THREE.MathUtils.lerp(0.2, 0.0, dropK);
          if (u < 0.76) {
            carriedPalletIdx = palletIdx;
            loadedCount = palletIdx;
          } else {
            loadedCount = palletIdx + 1;
          }
          phaseLabel = `Depositando ${this.pallets[palletIdx].code}`;
        } else if (u < 0.92) {
          // 7. Reverse straight back out of container down ramp in same Z lane until past scanner arch
          const exitK = THREE.MathUtils.smoothstep(u, 0.78, 0.92);
          forkliftX = THREE.MathUtils.lerp(dropoffX, archApproachX, exitK);
          forkliftZ = baySlot.z;
          forkliftYaw = 0;
          forkHeight = 0.04;
          loadedCount = palletIdx + 1;
          phaseLabel = 'Saliendo del contenedor';
        } else {
          // 8. Turn cleanly inward on apron back to ready stance (6.7, 0, yaw = PI)
          const resetK = THREE.MathUtils.smoothstep(u, 0.92, 1.0);
          forkliftX =
            THREE.MathUtils.lerp(archApproachX, readyX, resetK) +
            Math.sin(Math.PI * resetK) * 0.35;
          forkliftZ = THREE.MathUtils.lerp(baySlot.z, 0, resetK);
          const turnDir = baySlot.z >= 0 ? -1 : 1;
          forkliftYaw = turnDir * Math.PI * resetK;
          forkHeight = 0.04;
          loadedCount = palletIdx + 1;
          phaseLabel = 'Retorno a zona de carga';
        }
      } else if (t < 12.8) {
        // Closing & sealing container doors smoothly
        const p = THREE.MathUtils.smoothstep(t, loadEnd + 0.05, loadEnd + 0.95);
        targetDoorsOpen = 1 - p;
        targetLockProgress = THREE.MathUtils.smoothstep(t, loadEnd + 0.8, loadEnd + 1.25);
        sealEngaged = t > loadEnd + 1.1;
        loadedCount = 10;
        forkliftX = 6.75;
        forkliftZ = 0;
        forkliftYaw = Math.PI;
        phaseLabel = 'Cierre y sellado aduanal';
      } else {
        // Dispatch-ready beat right before highway departure
        targetDoorsOpen = 0;
        targetLockProgress = 1;
        sealEngaged = true;
        loadedCount = 10;
        forkliftX = 6.75;
        forkliftZ = 0;
        forkliftYaw = Math.PI;
        phaseLabel = 'Contenedor listo para despacho';
      }
    }

    // Smoothly damp articulated container doors, locks & cutaway
    this.doorsOpenCurrent = THREE.MathUtils.damp(this.doorsOpenCurrent, targetDoorsOpen, 12, delta);
    this.lockProgressCurrent = THREE.MathUtils.damp(this.lockProgressCurrent, targetLockProgress, 12, delta);
    this.cutawayCurrent = THREE.MathUtils.damp(this.cutawayCurrent, this.cutawayTarget, 8, delta);

    this.containerModel.setDoorState(
      this.doorsOpenCurrent,
      this.lockProgressCurrent,
      sealEngaged && this.doorsOpenCurrent < 0.03,
    );
    this.containerModel.setCutaway(this.cutawayCurrent);
    this.warehouseEnv.setDockSafe(this.doorsOpenCurrent > 0.72 && !sealEngaged);

    // Position forklift using exact front & rear axle floor contact (zero ramp sinking/floating)
    _prevForkliftPos.copy(this.forklift.group.position);
    const cosYaw = Math.cos(forkliftYaw);
    const frontAxleX = forkliftX - 0.58 * cosYaw;
    const rearAxleX = forkliftX + 0.74 * cosYaw;
    const frontGroundY = this.dockModel.getFloorHeightAtX(frontAxleX, this.containerModel.floorTopY);
    const rearGroundY = this.dockModel.getFloorHeightAtX(rearAxleX, this.containerModel.floorTopY);
    const floorY = THREE.MathUtils.lerp(frontGroundY, rearGroundY, 0.58 / 1.32);

    this.forklift.group.position.set(forkliftX, floorY, forkliftZ);
    this.forklift.group.rotation.y = forkliftYaw;

    // Exact chassis pitch matching both front (-0.58) and rear (+0.74) axle contacts
    const exactPitch = -Math.atan2(frontGroundY - rearGroundY, 1.32);
    this.forklift.group.rotation.z = exactPitch;
    this.forklift.setForkHeight(forkHeight);

    // Compute exact local forward displacement & delta-normalized rear steering
    const dx = forkliftX - _prevForkliftPos.x;
    const dz = forkliftZ - _prevForkliftPos.z;
    const forwardX = -cosYaw;
    const forwardZ = Math.sin(forkliftYaw);
    const signedForwardDist = dx * forwardX + dz * forwardZ;

    let dYaw = forkliftYaw - this.prevForkliftYaw;
    if (dYaw > Math.PI) dYaw -= Math.PI * 2;
    if (dYaw < -Math.PI) dYaw += Math.PI * 2;
    this.prevForkliftYaw = forkliftYaw;

    const yawRate = dYaw / Math.max(delta, 0.001);
    const moving = Math.abs(signedForwardDist) > 0.0004;
    const targetSteer = moving ? THREE.MathUtils.clamp(yawRate * 0.22, -0.45, 0.45) : 0;
    this.steerAngleCurrent = THREE.MathUtils.damp(this.steerAngleCurrent, targetSteer, 12, delta);
    this.forklift.driveForward(signedForwardDist, this.steerAngleCurrent);

    // Position all 10 pallets cleanly (in container bay, on forks, or on staging pads)
    const floorTop = this.containerModel.floorTopY;
    for (let i = 0; i < 10; i++) {
      const pallet = this.pallets[i];
      if (i === carriedPalletIdx) {
        if (pallet.group.parent !== this.forklift.forkAttachPoint) {
          this.forklift.forkAttachPoint.add(pallet.group);
        }
        pallet.group.position.set(0, 0, 0);
        pallet.group.rotation.set(0, 0, 0);
      } else {
        if (pallet.group.parent !== this.warehouseGroup) {
          this.warehouseGroup.add(pallet.group);
        }
        if (i < loadedCount) {
          const slot = CONTAINER_BAY_SLOTS[i];
          pallet.group.position.set(slot.x, floorTop, slot.z);
          pallet.group.rotation.set(0, 0, 0);
        } else {
          const stIdx = Math.max(0, i - 6);
          const stage = STAGING_SLOTS[stIdx];
          pallet.group.position.set(stage.x, 0, stage.z);
          pallet.group.rotation.set(0, 0, 0);
        }
      }
    }

    // Update 3D scanner gantry LCD & dock operators
    this.dockModel.updateOperatorsAndScanner(elapsedSec, scanIntensity);
    const activeCode =
      activePalletIndex >= 0
        ? this.pallets[activePalletIndex].code
        : sealEngaged
          ? 'WSHU-482910'
          : 'LISTO';
    this.materials.scannerScreenHandle.update({
      status: sealEngaged ? 'DESPACHO OK' : phaseLabel.toUpperCase().slice(0, 20),
      palletCode: activeCode,
      loaded: loadedCount,
      total: 10,
      verified: sealEngaged || scanIntensity > 0.25,
    });

    // Smooth camera preset transitions
    if (this.cameraTransitionActive) {
      const preset = CAMERA_PRESETS[this.activeCameraPreset];
      _targetCamPos.copy(preset.position);
      _targetCamLook.copy(preset.target);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, 5.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, 5.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, 5.5, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _targetCamLook.x, 5.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _targetCamLook.y, 5.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _targetCamLook.z, 5.5, delta);

      if (
        this.camera.position.distanceTo(_targetCamPos) < 0.04 &&
        this.controls.target.distanceTo(_targetCamLook) < 0.04
      ) {
        this.cameraTransitionActive = false;
      }
    }

    this.controls.update();

    if (this.onTelemetry && elapsedSec - this.lastTelemetryTime > 0.1) {
      this.lastTelemetryTime = elapsedSec;
      let totalWeight = 0;
      for (let i = 0; i < loadedCount; i++) {
        totalWeight += this.pallets[i].weightKg;
      }
      this.onTelemetry({
        phaseLabel,
        loadedPallets: loadedCount,
        totalPallets: 10,
        cargoWeightKg: totalWeight,
        doorsOpenPct: Math.round(this.doorsOpenCurrent * 100),
        scannerActive: scanIntensity > 0.15,
      });
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const delta = Math.min((now - this.lastTimestamp) * 0.001, 0.1);
    this.lastTimestamp = now;

    this.updateSceneKinematics(delta, now * 0.001);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.containerModel.dispose();
    this.dockModel.dispose();
    this.warehouseEnv.dispose();
    this.highwayRoute.dispose();
    this.forklift.dispose();
    this.sharedCargoGeos.dispose();
    this.materials.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (this.dissolveEl.parentNode === this.containerEl) {
      this.containerEl.removeChild(this.dissolveEl);
    }
    if (this.renderer.domElement.parentNode === this.containerEl) {
      this.containerEl.removeChild(this.renderer.domElement);
    }
  }
}
