import { useEffect, useRef, useState } from 'react';
import { OperationsSceneEngine } from './three/OperationsScene';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: OperationsSceneEngine | null = null;
    try {
      engine = new OperationsSceneEngine(mount, {
        onContextLostChange: (lost) => setWebglUnavailable(lost),
      });
      engine.setMode('auto-cycle');
      engine.setPlaying(true);
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      engine?.dispose();
    };
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#f3f6fa]">
      <div
        ref={canvasMountRef}
        className="h-full w-full"
        aria-label="Animación 3D de operaciones de carga en contenedor logístico"
      />

      {webglUnavailable && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f3f6fa]" />
      )}
    </main>
  );
}
