import { Activity, ArrowLeft, Box, RotateCcw, Swords } from 'lucide-react';
import { SceneViewport } from './three/SceneViewport';
import { useGameStore } from './store/gameStore';

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const showWireframe = useGameStore((s) => s.showWireframe);
  const showStats = useGameStore((s) => s.showStats);
  const telemetry = useGameStore((s) => s.telemetry);
  const setPhase = useGameStore((s) => s.setPhase);
  const toggleWireframe = useGameStore((s) => s.toggleWireframe);
  const toggleStats = useGameStore((s) => s.toggleStats);
  const requestCameraReset = useGameStore((s) => s.requestCameraReset);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0c090a] text-[#f5efe6]">
      <SceneViewport />

      {phase === 'title' ? (
        <div
          className="pointer-events-none fixed inset-0 flex flex-col justify-between p-6 sm:p-10"
          style={{
            paddingTop: 'calc(var(--sat) + 1.5rem)',
            paddingBottom: 'calc(var(--sab) + 2rem)',
            paddingLeft: 'calc(var(--sal) + 1.5rem)',
            paddingRight: 'calc(var(--sar) + 1.5rem)',
          }}
        >
          <header className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-900/60 bg-[#171113]/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
              <Swords className="h-3.5 w-3.5 text-red-500" />
              Sourdough Studios · 3D Engine Ready
            </span>
          </header>

          <section className="pointer-events-auto mx-auto flex w-full max-w-lg flex-col items-center text-center">
            <h1 className="text-4xl font-black uppercase tracking-[0.14em] text-[#f5efe6] drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] sm:text-6xl">
              Blood <span className="text-red-500">&amp;</span> Guts
            </h1>
            <p className="mt-3 max-w-md text-sm text-[#c7bdb4] sm:text-base">
              Three.js 3D foundation with 100% scratch-built procedural models, ready for web now and iOS Capacitor later.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPhase('arena')}
                className="crimson-cta inline-flex min-h-[48px] items-center gap-2.5 rounded-xl px-7 text-sm font-bold uppercase tracking-[0.14em] text-white transition"
              >
                <Swords className="h-4 w-4" />
                Enter 3D Arena
              </button>
            </div>
          </section>
        </div>
      ) : (
        <div
          className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 sm:p-6"
          style={{
            paddingTop: 'calc(var(--sat) + 1rem)',
            paddingBottom: 'calc(var(--sab) + 1rem)',
            paddingLeft: 'calc(var(--sal) + 1rem)',
            paddingRight: 'calc(var(--sar) + 1rem)',
          }}
        >
          {/* Top HUD Bar */}
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => setPhase('title')}
              className="iron-panel pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold uppercase tracking-[0.12em] text-[#f5efe6] hover:border-red-500/50"
            >
              <ArrowLeft className="h-4 w-4 text-red-400" />
              Title
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleWireframe}
                aria-pressed={showWireframe}
                className={`iron-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold uppercase tracking-wider transition ${
                  showWireframe ? 'border-red-500 text-red-300' : 'text-[#d8cec4]'
                }`}
              >
                <Box className="h-4 w-4" />
                <span className="hidden sm:inline">Wireframe</span>
              </button>

              <button
                type="button"
                onClick={toggleStats}
                aria-pressed={showStats}
                className={`iron-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold uppercase tracking-wider transition ${
                  showStats ? 'border-red-500 text-red-300' : 'text-[#d8cec4]'
                }`}
              >
                <Activity className="h-4 w-4" />
                <span className="hidden sm:inline">Stats</span>
              </button>

              <button
                type="button"
                onClick={requestCameraReset}
                className="iron-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold uppercase tracking-wider text-[#d8cec4] hover:border-red-500/50"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Reset Cam</span>
              </button>
            </div>
          </div>

          {/* Bottom Bar: Telemetry & Orbit Hint */}
          <div className="flex items-end justify-between gap-3">
            {showStats ? (
              <div className="iron-panel rounded-xl px-3.5 py-2 font-mono text-xs text-[#d8cec4]">
                <span className="text-red-400 font-bold">{telemetry.fps}</span> FPS
                <span className="mx-2 text-[#6b625c]">|</span>
                <span>{telemetry.drawCalls}</span> draws
                <span className="mx-2 text-[#6b625c]">|</span>
                <span>{telemetry.triangles.toLocaleString()}</span> tris
              </div>
            ) : (
              <div />
            )}

            <div className="iron-panel hidden rounded-xl px-3.5 py-2 text-xs text-[#a89f96] sm:block">
              Drag to orbit · Scroll to zoom
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
