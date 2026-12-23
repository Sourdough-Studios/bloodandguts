import { create } from 'zustand';

export type GamePhase = 'title' | 'arena';

export interface RenderTelemetry {
  fps: number;
  drawCalls: number;
  triangles: number;
}

interface GameState {
  phase: GamePhase;
  showWireframe: boolean;
  showStats: boolean;
  cameraResetNonce: number;
  telemetry: RenderTelemetry;
  setPhase: (phase: GamePhase) => void;
  toggleWireframe: () => void;
  toggleStats: () => void;
  requestCameraReset: () => void;
  setTelemetry: (telemetry: RenderTelemetry) => void;
}

export const useGameStore = create<GameState>((set) => ({
  phase: 'title',
  showWireframe: false,
  showStats: true,
  cameraResetNonce: 0,
  telemetry: { fps: 0, drawCalls: 0, triangles: 0 },
  setPhase: (phase) => set({ phase }),
  toggleWireframe: () => set((s) => ({ showWireframe: !s.showWireframe })),
  toggleStats: () => set((s) => ({ showStats: !s.showStats })),
  requestCameraReset: () => set((s) => ({ cameraResetNonce: s.cameraResetNonce + 1 })),
  setTelemetry: (telemetry) => set({ telemetry }),
}));
