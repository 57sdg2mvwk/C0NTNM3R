export type ContainerFinishId =
  | 'wiseships-silver'
  | 'ocean-navy'
  | 'cargo-oxide'
  | 'graphite-slate';

export type OperationMode = 'auto-cycle' | 'loading' | 'doors-open' | 'sealed';

export type CameraPresetId = 'isometric' | 'rear-doors' | 'side-profile' | 'top-plan';

export interface ContainerFinishOption {
  id: ContainerFinishId;
  label: string;
  swatchHex: string;
  bodyColor: number;
  frameColor: number;
  accentColor: number;
  logoPrimary: string;
  logoText: string;
  metalness: number;
  roughness: number;
}

export interface OperationsTelemetry {
  phaseLabel: string;
  loadedPallets: number;
  totalPallets: number;
  cargoWeightKg: number;
  doorsOpenPct: number;
  scannerActive: boolean;
}

export const CONTAINER_FINISHES: ContainerFinishOption[] = [
  {
    id: 'wiseships-silver',
    label: 'Wiseships Plata',
    swatchHex: '#DCE3EC',
    bodyColor: 0xe6ebf2,
    frameColor: 0xcbd4e0,
    accentColor: 0x2563eb,
    logoPrimary: '#334155',
    logoText: '#334155',
    metalness: 0.48,
    roughness: 0.36,
  },
  {
    id: 'ocean-navy',
    label: 'Azul Naviero',
    swatchHex: '#1E3A5F',
    bodyColor: 0x1d3b61,
    frameColor: 0x162d4a,
    accentColor: 0x38bdf8,
    logoPrimary: '#f8fafc',
    logoText: '#f8fafc',
    metalness: 0.32,
    roughness: 0.44,
  },
  {
    id: 'cargo-oxide',
    label: 'Óxido Carga',
    swatchHex: '#A64B32',
    bodyColor: 0xa64b32,
    frameColor: 0x873a25,
    accentColor: 0xfbbf24,
    logoPrimary: '#f8fafc',
    logoText: '#f8fafc',
    metalness: 0.25,
    roughness: 0.52,
  },
  {
    id: 'graphite-slate',
    label: 'Grafito',
    swatchHex: '#334155',
    bodyColor: 0x334155,
    frameColor: 0x1e293b,
    accentColor: 0x3b82f6,
    logoPrimary: '#e2e8f0',
    logoText: '#f1f5f9',
    metalness: 0.42,
    roughness: 0.38,
  },
];
