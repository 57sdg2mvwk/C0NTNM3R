import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import {
  CameraPresetId,
  CONTAINER_FINISHES,
  ContainerFinishId,
  OperationMode,
  OperationsTelemetry,
} from '../types/scene';

interface ControlOverlayProps {
  telemetry: OperationsTelemetry;
  isPlaying: boolean;
  onTogglePlay: () => void;
  mode: OperationMode;
  onSelectMode: (mode: OperationMode) => void;
  cutaway: number;
  onChangeCutaway: (value: number) => void;
  cameraPreset: CameraPresetId;
  onSelectCamera: (preset: CameraPresetId) => void;
  finishId: ContainerFinishId;
  onSelectFinish: (finish: ContainerFinishId) => void;
  dockOpen: boolean;
  onToggleDock: () => void;
}

const MODE_OPTIONS: { id: OperationMode; label: string }[] = [
  { id: 'auto-cycle', label: 'Ciclo' },
  { id: 'loading', label: 'Carga' },
  { id: 'doors-open', label: 'Abierto' },
  { id: 'sealed', label: 'Sellado' },
];

const CAMERA_OPTIONS: { id: CameraPresetId; label: string }[] = [
  { id: 'isometric', label: 'Isométrica' },
  { id: 'rear-doors', label: 'Puertas' },
  { id: 'side-profile', label: 'Lateral' },
  { id: 'top-plan', label: 'Superior' },
];

export function ControlOverlay({
  telemetry,
  isPlaying,
  onTogglePlay,
  mode,
  onSelectMode,
  cutaway,
  onChangeCutaway,
  cameraPreset,
  onSelectCamera,
  finishId,
  onSelectFinish,
  dockOpen,
  onToggleDock,
}: ControlOverlayProps) {
  const cutawayPct = Math.round(cutaway * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      {/* Top-Left Minimal Spec Header (Unboxed typography, zero pills, zero pulsing dots) */}
      <header className="pointer-events-auto absolute top-5 left-6 max-w-xl">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Wiseships · Operaciones 3D
          </h1>
          <span className="text-xs font-medium text-slate-500 font-mono-tabular whitespace-nowrap">
            WSHU 482910 4 · 40&apos; HC
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
          <span className="font-medium text-slate-800">{telemetry.phaseLabel}</span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="font-mono-tabular">
            {telemetry.loadedPallets}/{telemetry.totalPallets} pallets
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="font-mono-tabular">
            {telemetry.cargoWeightKg.toLocaleString('es-MX')} kg
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="font-mono-tabular">Puertas {telemetry.doorsOpenPct}%</span>
        </div>
      </header>

      {/* Bottom Collapsible Control Dock */}
      <div
        className="pointer-events-auto fixed left-1/2 bottom-5 w-[min(940px,94vw)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          transform: dockOpen
            ? 'translate(-50%, 0)'
            : 'translate(-50%, calc(100% + 20px))',
        }}
      >
        {/* Collapse / Expand Handle */}
        <div className="mb-2 flex justify-center">
          <button
            type="button"
            onClick={onToggleDock}
            aria-expanded={dockOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            style={{
              transform: dockOpen ? 'translateY(0)' : 'translateY(-44px)',
            }}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Ocultar controles</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Mostrar controles</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel (Solid high-alpha surface, NO backdrop-filter over WebGL) */}
        <div className="rounded-xl border border-slate-200/90 bg-white/96 p-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            {/* Play/Pause + Operation Mode */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                disabled={mode === 'doors-open' || mode === 'sealed'}
                aria-label={isPlaying ? 'Pausar animación' : 'Reanudar animación'}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Reanudar</span>
                  </>
                )}
              </button>

              <div
                role="group"
                aria-label="Modo de operación"
                className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
              >
                {MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectMode(opt.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cutaway / Interior Inspection Slider */}
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="cutaway-slider"
                className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0"
              >
                Vista interior
              </label>
              <input
                id="cutaway-slider"
                type="range"
                min={0}
                max={100}
                value={cutawayPct}
                onChange={(e) => onChangeCutaway(Number(e.target.value) / 100)}
                className="ops-slider w-24 sm:w-28"
              />
              <span className="w-9 text-right text-xs font-medium text-slate-700 font-mono-tabular">
                {cutawayPct}%
              </span>
            </div>

            {/* Camera Presets */}
            <div
              role="group"
              aria-label="Vistas de cámara"
              className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
            >
              {CAMERA_OPTIONS.map((cam) => {
                const active = cameraPreset === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCamera(cam.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>

            {/* Container Finish Swatches */}
            <div
              role="group"
              aria-label="Acabado del contenedor"
              className="flex items-center gap-1.5"
            >
              {CONTAINER_FINISHES.map((fin) => {
                const active = finishId === fin.id;
                return (
                  <button
                    key={fin.id}
                    type="button"
                    title={fin.label}
                    aria-label={fin.label}
                    aria-pressed={active}
                    onClick={() => onSelectFinish(fin.id)}
                    className={`h-6 w-6 rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      active
                        ? 'scale-110 border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: fin.swatchHex }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
