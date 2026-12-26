import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMusicEngine, musicEngine } from './musicEngine';

function createMockAudioParam(initialValue = 0) {
  return {
    value: initialValue,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  };
}

function createMockMusicAudioContext(initialState: AudioContextState = 'running') {
  const makeOscillator = () => ({
    type: 'sine' as OscillatorType,
    frequency: createMockAudioParam(440),
    detune: createMockAudioParam(0),
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });

  const makeBufferSource = () => ({
    buffer: null as AudioBuffer | null,
    loop: false,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  });

  const makeGain = () => ({
    gain: createMockAudioParam(1),
    connect: vi.fn(),
  });

  const makeFilter = () => ({
    type: 'lowpass' as BiquadFilterType,
    frequency: createMockAudioParam(1000),
    Q: createMockAudioParam(1),
    connect: vi.fn(),
  });

  const makeCompressor = () => ({
    threshold: createMockAudioParam(-16),
    knee: createMockAudioParam(14),
    ratio: createMockAudioParam(6),
    attack: createMockAudioParam(0.005),
    release: createMockAudioParam(0.18),
    connect: vi.fn(),
  });

  const oscillators: Array<ReturnType<typeof makeOscillator>> = [];
  const bufferSources: Array<ReturnType<typeof makeBufferSource>> = [];
  const gains: Array<ReturnType<typeof makeGain>> = [];
  const filters: Array<ReturnType<typeof makeFilter>> = [];
  const compressors: Array<ReturnType<typeof makeCompressor>> = [];

  const ctx = {
    state: initialState,
    currentTime: 1.0,
    sampleRate: 44100,
    destination: { id: 'mock-destination' },
    resume: vi.fn(() => {
      ctx.state = 'running';
      return Promise.resolve();
    }),
    suspend: vi.fn(() => {
      ctx.state = 'suspended';
      return Promise.resolve();
    }),
    close: vi.fn(() => Promise.resolve()),
    createOscillator: vi.fn(() => {
      const node = makeOscillator();
      oscillators.push(node);
      return node;
    }),
    createBufferSource: vi.fn(() => {
      const node = makeBufferSource();
      bufferSources.push(node);
      return node;
    }),
    createGain: vi.fn(() => {
      const node = makeGain();
      gains.push(node);
      return node;
    }),
    createBiquadFilter: vi.fn(() => {
      const node = makeFilter();
      filters.push(node);
      return node;
    }),
    createDynamicsCompressor: vi.fn(() => {
      const node = makeCompressor();
      compressors.push(node);
      return node;
    }),
    createBuffer: vi.fn((_channels: number, length: number) => {
      const channelData = new Float32Array(length);
      return {
        length,
        getChannelData: vi.fn(() => channelData),
      };
    }),
    _nodes: { oscillators, bufferSources, gains, filters, compressors },
  };

  return ctx;
}

describe('musicEngine', () => {
  const originalAudioContext = (globalThis as Record<string, unknown>).AudioContext;
  const originalWebkitAudioContext = (globalThis as Record<string, unknown>).webkitAudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
    delete (globalThis as Record<string, unknown>).AudioContext;
    delete (globalThis as Record<string, unknown>).webkitAudioContext;
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalAudioContext !== undefined) {
      (globalThis as Record<string, unknown>).AudioContext = originalAudioContext;
    } else {
      delete (globalThis as Record<string, unknown>).AudioContext;
    }
    if (originalWebkitAudioContext !== undefined) {
      (globalThis as Record<string, unknown>).webkitAudioContext = originalWebkitAudioContext;
    } else {
      delete (globalThis as Record<string, unknown>).webkitAudioContext;
    }
    vi.restoreAllMocks();
  });

  it('no-ops safely when AudioContext is unavailable in jsdom / SSR', () => {
    const engine = createMusicEngine({ autoAttachUnlockListeners: false });
    expect(engine.getVolume()).toBe(0.55);
    expect(engine.isMuted()).toBe(false);

    expect(() => {
      engine.unlock();
      engine.setContext({ state: 'title' });
      engine.setContext({ state: 'battle', flowCount: 4, lastHitTension: true });
      engine.setContext({ state: 'boss', bossPhase: 2 });
      engine.setContext({ state: 'victory' });
      engine.setContext({ state: 'defeat' });
      engine.setVolume(0.75);
      engine.setMuted(true);
      engine.setMuted(false);
      engine.dispose();
    }).not.toThrow();

    expect(engine.getVolume()).toBe(0.75);
  });

  it('exports singleton musicEngine with full expected API', () => {
    expect(typeof musicEngine.unlock).toBe('function');
    expect(typeof musicEngine.setContext).toBe('function');
    expect(typeof musicEngine.setTrack).toBe('function');
    expect(typeof musicEngine.getContext).toBe('function');
    expect(typeof musicEngine.setVolume).toBe('function');
    expect(typeof musicEngine.getVolume).toBe('function');
    expect(typeof musicEngine.setMuted).toBe('function');
    expect(typeof musicEngine.isMuted).toBe('function');
    expect(typeof musicEngine.setDucked).toBe('function');
    expect(typeof musicEngine.isDucked).toBe('function');
    expect(typeof musicEngine.dispose).toBe('function');
  });

  it('synthesizes all 3 adaptive themes (title, battle + flow/lastHit, boss P1/P2) with zero raw square waves', () => {
    const mockCtx = createMockMusicAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createMusicEngine({
      autoAttachUnlockListeners: false,
      schedulerIntervalMs: 50,
    });
    engine.unlock();

    // Master Gain -> DynamicsCompressor -> destination
    expect(mockCtx._nodes.compressors.length).toBe(1);
    expect(mockCtx._nodes.compressors[0].connect).toHaveBeenCalledWith(mockCtx.destination);

    // 1. Title theme (advance across 4 bars so Koto, Shakuhachi, and 4th-bar Furin wind-chime all fire)
    engine.setContext({ state: 'title' });
    for (let i = 0; i < 65; i++) {
      mockCtx.currentTime += 0.18;
      vi.advanceTimersByTime(60);
    }
    const afterTitle = mockCtx._nodes.oscillators.length;
    expect(afterTitle).toBeGreaterThan(20);
    // Verify high crystalline Furin wind-chime frequencies (>= 2300 Hz) fired on bar 4
    const furinScheduled = mockCtx._nodes.oscillators.some((osc) =>
      osc.frequency.setValueAtTime.mock.calls.some(([freq]) => typeof freq === 'number' && freq >= 2300)
    );
    expect(furinScheduled).toBe(true);

    // 2. Battle theme with Flow >= 3 + LAST HIT double-time Taiko
    engine.setContext({ state: 'battle', flowCount: 5, lastHitTension: true });
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(100);
    const afterBattle = mockCtx._nodes.oscillators.length;
    expect(afterBattle).toBeGreaterThan(afterTitle);

    // 3. Tournament ceremonial crescendo: R1 Quarterfinal -> R2 Semifinal -> R3 Grand Final
    engine.setTrack('battle', { flowCount: 1, isTournament: true, tournamentRound: 1 });
    expect(engine.getContext().isTournament).toBe(true);
    expect(engine.getContext().tournamentRound).toBe(1);
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(100);
    const afterTournamentR1 = mockCtx._nodes.oscillators.length;
    expect(afterTournamentR1).toBeGreaterThan(afterBattle);

    engine.setTrack('battle', { flowCount: 1, isTournament: true, tournamentRound: 2 });
    expect(engine.getContext().tournamentRound).toBe(2);
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(100);
    const afterTournamentR2 = mockCtx._nodes.oscillators.length;
    expect(afterTournamentR2).toBeGreaterThan(afterTournamentR1);

    engine.setTrack('battle', { flowCount: 1, isTournament: true, tournamentRound: 3 });
    expect(engine.getContext().tournamentRound).toBe(3);
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(100);
    const afterTournamentFinal = mockCtx._nodes.oscillators.length;
    expect(afterTournamentFinal).toBeGreaterThan(afterTournamentR2);

    // 4. Shadow King Boss Phase 2 Rage
    engine.setContext({ state: 'boss', bossPhase: 2 });
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(100);
    const afterBoss = mockCtx._nodes.oscillators.length;
    expect(afterBoss).toBeGreaterThan(afterTournamentFinal);

    // Zero raw square waves anywhere
    expect(mockCtx._nodes.oscillators.filter((o) => o.type === 'square').length).toBe(0);

    engine.dispose();
    expect(mockCtx.close).toHaveBeenCalledTimes(1);
  });

  it('auto-suspends on visibilitychange hidden and resumes on visible', () => {
    const mockCtx = createMockMusicAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createMusicEngine({ autoAttachUnlockListeners: false });
    engine.unlock();

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(mockCtx.suspend).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(mockCtx.resume).toHaveBeenCalledTimes(1);

    engine.dispose();
  });

  it('clamps volume to [0, 1] and stops scheduling when muted', () => {
    const mockCtx = createMockMusicAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createMusicEngine({ autoAttachUnlockListeners: false });
    engine.unlock();

    engine.setVolume(1.5);
    expect(engine.getVolume()).toBe(1);
    engine.setVolume(-0.2);
    expect(engine.getVolume()).toBe(0);
    engine.setVolume(0.6);
    expect(engine.getVolume()).toBe(0.6);

    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    const oscBefore = mockCtx._nodes.oscillators.length;
    mockCtx.currentTime += 0.5;
    vi.advanceTimersByTime(200);
    expect(mockCtx._nodes.oscillators.length).toBe(oscBefore);

    engine.dispose();
  });

  it('smoothly ducks music gain to ~35% on Pause and glides back to 100% on Resume', () => {
    const mockCtx = createMockMusicAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createMusicEngine({ autoAttachUnlockListeners: false });
    engine.unlock();
    engine.setVolume(1.0);

    expect(engine.isDucked()).toBe(false);
    const masterGain = mockCtx._nodes.gains[0];

    engine.setDucked(true);
    expect(engine.isDucked()).toBe(true);
    expect(masterGain.gain.setTargetAtTime).toHaveBeenLastCalledWith(
      expect.closeTo(0.42 * 0.35, 4),
      mockCtx.currentTime,
      0.06
    );

    engine.setDucked(false);
    expect(engine.isDucked()).toBe(false);
    expect(masterGain.gain.setTargetAtTime).toHaveBeenLastCalledWith(
      expect.closeTo(0.42, 4),
      mockCtx.currentTime,
      0.06
    );

    engine.dispose();
  });
});
