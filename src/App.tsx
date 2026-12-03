import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlOverlay } from './components/ControlOverlay';
import { OperationsSceneEngine } from './three/OperationsScene';
import {
  CameraPresetId,
  ContainerFinishId,
  OperationMode,
  OperationsTelemetry,
} from './types/scene';

const INITIAL_TELEMETRY: OperationsTelemetry = {
  phaseLabel: 'Iniciando operaciones',
  loadedPallets: 6,
  totalPallets: 10,
  cargoWeightKg: 7650,
  doorsOpenPct: 100,
  scannerActive: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OperationsSceneEngine | null>(null);

  const [telemetry, setTelemetry] = useState<OperationsTelemetry>(INITIAL_TELEMETRY);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [mode, setMode] = useState<OperationMode>('auto-cycle');
  const [cutaway, setCutaway] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('isometric');
  const [finishId, setFinishId] = useState<ContainerFinishId>('wiseships-silver');
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: OperationsSceneEngine | null = null;
    try {
      engine = new OperationsSceneEngine(mount, {
        onTelemetry: (next) => setTelemetry(next),
        onContextLostChange: (lost) => setWebglUnavailable(lost),
      });
      engine.setPlaying(isPlaying);
      engineRef.current = engine;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
    // Intentionally run once on mount; UI controls talk to engineRef directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      engineRef.current?.setPlaying(next);
      return next;
    });
  }, []);

  const handleSelectMode = useCallback((nextMode: OperationMode) => {
    setMode(nextMode);
    engineRef.current?.setMode(nextMode);
    if (nextMode === 'auto-cycle' || nextMode === 'loading') {
      setIsPlaying(true);
      engineRef.current?.setPlaying(true);
    }
  }, []);

  const handleChangeCutaway = useCallback((val: number) => {
    setCutaway(val);
    engineRef.current?.setCutaway(val);
  }, []);

  const handleSelectCamera = useCallback((preset: CameraPresetId) => {
    setCameraPreset(preset);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleSelectFinish = useCallback((nextFinish: ContainerFinishId) => {
    setFinishId(nextFinish);
    engineRef.current?.setFinish(nextFinish);
  }, []);

  const handleToggleDock = useCallback(() => {
    setDockOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#f3f6fa]">
      <div
        ref={canvasMountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Escena 3D interactiva de contenedor logístico en operaciones"
      />

      {webglUnavailable && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#f3f6fa] p-6">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">
              Vista 3D temporalmente suspendida
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              El contexto WebGL no está disponible en este momento. Recarga la página para
              restaurar la animación de operaciones del contenedor.
            </p>
          </div>
        </div>
      )}

      <ControlOverlay
        telemetry={telemetry}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        mode={mode}
        onSelectMode={handleSelectMode}
        cutaway={cutaway}
        onChangeCutaway={handleChangeCutaway}
        cameraPreset={cameraPreset}
        onSelectCamera={handleSelectCamera}
        finishId={finishId}
        onSelectFinish={handleSelectFinish}
        dockOpen={dockOpen}
        onToggleDock={handleToggleDock}
      />
    </main>
  );
}
