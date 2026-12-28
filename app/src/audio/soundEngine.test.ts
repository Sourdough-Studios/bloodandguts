import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSoundEngine, soundEngine } from './soundEngine';

function createMockAudioParam(initialValue = 0) {
  return {
    value: initialValue,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  };
}

function createMockAudioContext(initialState: AudioContextState = 'running') {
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
    threshold: createMockAudioParam(-24),
    knee: createMockAudioParam(30),
    ratio: createMockAudioParam(12),
    attack: createMockAudioParam(0.003),
    release: createMockAudioParam(0.25),
    connect: vi.fn(),
  });

  const makeConvolver = () => ({
    buffer: null as AudioBuffer | null,
    connect: vi.fn(),
  });

  const oscillators: Array<ReturnType<typeof makeOscillator>> = [];
  const bufferSources: Array<ReturnType<typeof makeBufferSource>> = [];
  const gains: Array<ReturnType<typeof makeGain>> = [];
  const filters: Array<ReturnType<typeof makeFilter>> = [];
  const compressors: Array<ReturnType<typeof makeCompressor>> = [];
  const convolvers: Array<ReturnType<typeof makeConvolver>> = [];

  const ctx = {
    state: initialState,
    currentTime: 1.5,
    sampleRate: 44100,
    destination: { id: 'mock-destination' },
    resume: vi.fn(() => {
      ctx.state = 'running';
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
    createConvolver: vi.fn(() => {
      const node = makeConvolver();
      convolvers.push(node);
      return node;
    }),
    createBuffer: vi.fn((_channels: number, length: number) => {
      const channelData = new Float32Array(length);
      return {
        length,
        getChannelData: vi.fn(() => channelData),
      };
    }),
    _nodes: { oscillators, bufferSources, gains, filters, compressors, convolvers },
  };

  return ctx;
}

describe('soundEngine', () => {
  const originalAudioContext = (globalThis as Record<string, unknown>).AudioContext;
  const originalWebkitAudioContext = (globalThis as Record<string, unknown>).webkitAudioContext;

  beforeEach(() => {
    delete (globalThis as Record<string, unknown>).AudioContext;
    delete (globalThis as Record<string, unknown>).webkitAudioContext;
  });

  afterEach(() => {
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

  it('falls back safely when AudioContext is unavailable or throws in headless environments', () => {
    const engine = createSoundEngine({ autoAttachUnlockListeners: false });

    expect(engine.isMuted()).toBe(false);
    expect(() => {
      engine.unlock();
      engine.playBattleStart();
      engine.playCountdownTick(3);
      engine.playCountdownTick(0);
      engine.playBladeUnsheathe();
      engine.playFootstep(true);
      engine.playBowDraw();
      engine.playGrenadeBounce();
      engine.playFuseTick(true);
      engine.playArmorImpact('golden_crown', true);
      engine.playSpecialTelegraph('gold_shot');
      engine.playSpecialResolve('lava_rise');
      engine.playGoldBeamCorridor();
      engine.playAirBurnVortex();
      engine.playBossShockwaveRing();
      engine.playWeaponAttack('sword');
      engine.playWeaponAttack('shurikens');
      engine.playDash();
      engine.playDashStrike();
      engine.playWeaponClash();
      engine.playClashGrind();
      engine.playPerfectParry();
      engine.playParryRiposte();
      engine.playHeavyCharge();
      engine.playGuardBlock();
      engine.playGuardBreak();
      engine.playFlowUp(3);
      engine.playBossIntroRoar();
      engine.playBossRage();
      engine.playLastHitHeartbeat();
      engine.playHit(false, 2, 5);
      engine.playKoGroundThud();
      engine.playSpiritOrbSpawn();
      engine.playSpiritOrbPickup();
      engine.playSpiritSurge();
      engine.playMultiKill(3);
      engine.playEquipClang();
      engine.playPillarImpact();
      engine.playWallSlam();
      engine.playZenOverdrive();
      engine.playLastBreath();
      engine.playProjectileDeflect();
      engine.playArmorLightning();
      engine.playFireballLaunch();
      engine.playBossJumpLaunch();
      engine.playBossJumpSlam();
      engine.playDungeonGateOpen();
      engine.playDungeonAdvance();
      engine.playStormCast();
      engine.playSmokeBomb();
      engine.playHit(true);
      engine.playExplosion();
      engine.playSpecialCast('lava_rise');
      engine.playSpecialWarning();
      engine.playPotionDrink();
      engine.playPotionCounter();
      engine.playKO();
      engine.playVictory();
      engine.playDefeat();
      engine.playUiClick();
      engine.playUnmuteChime();
      engine.playDenied();
      engine.playPurchase();
      engine.setMuted(true);
      engine.setMuted(false);
      engine.dispose();
    }).not.toThrow();

    // Throwing AudioContext constructor should also fail silently with zero console errors
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => {
      throw new Error('NotAllowedError');
    });
    const guarded = createSoundEngine({ autoAttachUnlockListeners: false });
    expect(() => {
      guarded.unlock();
      guarded.playUiClick();
      guarded.dispose();
    }).not.toThrow();
  });

  it('exports a singleton soundEngine with the full expected API', () => {
    expect(typeof soundEngine.unlock).toBe('function');
    expect(typeof soundEngine.setMuted).toBe('function');
    expect(typeof soundEngine.isMuted).toBe('function');
    expect(typeof soundEngine.setVolume).toBe('function');
    expect(typeof soundEngine.getVolume).toBe('function');
    expect(typeof soundEngine.playBattleStart).toBe('function');
    expect(typeof soundEngine.playCountdownTick).toBe('function');
    expect(typeof soundEngine.playBladeUnsheathe).toBe('function');
    expect(typeof soundEngine.playFootstep).toBe('function');
    expect(typeof soundEngine.playBowDraw).toBe('function');
    expect(typeof soundEngine.playGrenadeBounce).toBe('function');
    expect(typeof soundEngine.playFuseTick).toBe('function');
    expect(typeof soundEngine.playArmorImpact).toBe('function');
    expect(typeof soundEngine.playSpecialTelegraph).toBe('function');
    expect(typeof soundEngine.playSpecialResolve).toBe('function');
    expect(typeof soundEngine.playGoldBeamCorridor).toBe('function');
    expect(typeof soundEngine.playAirBurnVortex).toBe('function');
    expect(typeof soundEngine.playBossShockwaveRing).toBe('function');
    expect(typeof soundEngine.playWeaponAttack).toBe('function');
    expect(typeof soundEngine.playDash).toBe('function');
    expect(typeof soundEngine.playDashStrike).toBe('function');
    expect(typeof soundEngine.playWeaponClash).toBe('function');
    expect(typeof soundEngine.playClashGrind).toBe('function');
    expect(typeof soundEngine.playPerfectParry).toBe('function');
    expect(typeof soundEngine.playParryRiposte).toBe('function');
    expect(typeof soundEngine.playHeavyCharge).toBe('function');
    expect(typeof soundEngine.playGuardBlock).toBe('function');
    expect(typeof soundEngine.playGuardBreak).toBe('function');
    expect(typeof soundEngine.playFlowUp).toBe('function');
    expect(typeof soundEngine.playBossIntroRoar).toBe('function');
    expect(typeof soundEngine.playBossRage).toBe('function');
    expect(typeof soundEngine.playLastHitHeartbeat).toBe('function');
    expect(typeof soundEngine.playKoGroundThud).toBe('function');
    expect(typeof soundEngine.playSpiritOrbSpawn).toBe('function');
    expect(typeof soundEngine.playSpiritOrbPickup).toBe('function');
    expect(typeof soundEngine.playSpiritSurge).toBe('function');
    expect(typeof soundEngine.playMultiKill).toBe('function');
    expect(typeof soundEngine.playEquipClang).toBe('function');
    expect(typeof soundEngine.playPillarImpact).toBe('function');
    expect(typeof soundEngine.playWallSlam).toBe('function');
    expect(typeof soundEngine.playZenOverdrive).toBe('function');
    expect(typeof soundEngine.playLastBreath).toBe('function');
    expect(typeof soundEngine.playProjectileDeflect).toBe('function');
    expect(typeof soundEngine.playArmorLightning).toBe('function');
    expect(typeof soundEngine.playFireballLaunch).toBe('function');
    expect(typeof soundEngine.playBossJumpLaunch).toBe('function');
    expect(typeof soundEngine.playBossJumpSlam).toBe('function');
    expect(typeof soundEngine.playDungeonGateOpen).toBe('function');
    expect(typeof soundEngine.playDungeonAdvance).toBe('function');
    expect(typeof soundEngine.playStormCast).toBe('function');
    expect(typeof soundEngine.playSmokeBomb).toBe('function');
    expect(typeof soundEngine.playHit).toBe('function');
    expect(typeof soundEngine.playExplosion).toBe('function');
    expect(typeof soundEngine.playSpecialCast).toBe('function');
    expect(typeof soundEngine.playSpecialWarning).toBe('function');
    expect(typeof soundEngine.playPotionDrink).toBe('function');
    expect(typeof soundEngine.playPotionCounter).toBe('function');
    expect(typeof soundEngine.playKO).toBe('function');
    expect(typeof soundEngine.playVictory).toBe('function');
    expect(typeof soundEngine.playDefeat).toBe('function');
    expect(typeof soundEngine.playUiClick).toBe('function');
    expect(typeof soundEngine.playUnmuteChime).toBe('function');
    expect(typeof soundEngine.playDenied).toBe('function');
    expect(typeof soundEngine.playPurchase).toBe('function');
  });

  it('toggles mute state, prevents audio while muted, and plays confirmation chime on unmute', () => {
    const mockCtx = createMockAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createSoundEngine({ autoAttachUnlockListeners: false });
    engine.unlock();

    expect(engine.isMuted()).toBe(false);
    // masterGain + sfxBus + wetGain = 3 gain nodes, plus 1 compressor & 1 outdoor convolver
    expect(mockCtx._nodes.gains.length).toBe(3);
    expect(mockCtx._nodes.compressors.length).toBe(1);
    expect(mockCtx._nodes.convolvers.length).toBe(1);
    expect(mockCtx._nodes.convolvers[0].buffer).not.toBeNull();
    // Master Gain -> DynamicsCompressor -> destination
    expect(mockCtx._nodes.gains[0].connect).toHaveBeenCalledWith(mockCtx._nodes.compressors[0]);
    expect(mockCtx._nodes.compressors[0].connect).toHaveBeenCalledWith(mockCtx.destination);

    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    expect(mockCtx._nodes.gains[0].gain.setTargetAtTime).toHaveBeenCalledWith(
      0,
      mockCtx.currentTime,
      0.01
    );

    const oscCountBefore = mockCtx._nodes.oscillators.length;
    engine.playBattleStart();
    engine.playKO();
    engine.playDash();
    engine.playPotionDrink();
    engine.playUiClick();
    expect(mockCtx._nodes.oscillators.length).toBe(oscCountBefore);

    // Unmuting should automatically play the warm confirmation chime
    engine.setMuted(false);
    expect(engine.isMuted()).toBe(false);
    expect(mockCtx._nodes.oscillators.length).toBeGreaterThan(oscCountBefore);

    // Volume clamping [0, 1]
    engine.setVolume(1.4);
    expect(engine.getVolume()).toBe(1);
    engine.setVolume(-0.3);
    expect(engine.getVolume()).toBe(0);
    engine.setVolume(0.7);
    expect(engine.getVolume()).toBe(0.7);

    engine.dispose();
  });

  it('auto-unlocks suspended AudioContext on first user interaction', () => {
    const mockCtx = createMockAudioContext('suspended');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createSoundEngine({ autoAttachUnlockListeners: true });
    window.dispatchEvent(new Event('pointerdown'));

    expect(mockCtx.resume).toHaveBeenCalledTimes(1);
    expect(mockCtx.state).toBe('running');

    engine.dispose();
  });

  it('deduplicates rapid double-fired UI clicks and micro-throttles FFA clashes', () => {
    const mockCtx = createMockAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createSoundEngine({ autoAttachUnlockListeners: false });

    // Double-fired UI click within 65ms -> only 1 click synthesized
    engine.playUiClick();
    const afterFirstClick = mockCtx._nodes.oscillators.length;
    expect(afterFirstClick).toBeGreaterThan(0);

    mockCtx.currentTime += 0.01;
    engine.playUiClick();
    expect(mockCtx._nodes.oscillators.length).toBe(afterFirstClick);

    mockCtx.currentTime += 0.08;
    engine.playUiClick();
    expect(mockCtx._nodes.oscillators.length).toBeGreaterThan(afterFirstClick);

    // Simultaneous FFA hits within 32ms -> throttled
    engine.playHit(false);
    const afterFirstHit = mockCtx._nodes.oscillators.length;
    engine.playHit(false);
    expect(mockCtx._nodes.oscillators.length).toBe(afterFirstHit);

    mockCtx.currentTime += 0.05;
    engine.playHit(true);
    expect(mockCtx._nodes.oscillators.length).toBeGreaterThan(afterFirstHit);

    engine.dispose();
  });

  it('spaces Victory/Defeat fanfare cleanly after a 0.8s KO hit-stop beat', () => {
    const mockCtx = createMockAudioContext('running');
    mockCtx.currentTime = 10.0;
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createSoundEngine({ autoAttachUnlockListeners: false });

    engine.playKO();
    const oscCountAfterKo = mockCtx._nodes.oscillators.length;

    // Immediately triggering Victory 0.1s later should schedule notes at >= 10.8s
    mockCtx.currentTime = 10.1;
    engine.playVictory();
    const victoryOscs = mockCtx._nodes.oscillators.slice(oscCountAfterKo);
    expect(victoryOscs.length).toBeGreaterThan(0);
    const firstVictoryStart = victoryOscs[0].start.mock.calls[0][0] as number;
    expect(firstVictoryStart).toBeGreaterThanOrEqual(10.8);

    engine.dispose();
  });

  it('synthesizes every SFX method, countdown ticks, all 10 weapons, and all 3 special abilities cleanly', () => {
    const mockCtx = createMockAudioContext('running');
    (globalThis as Record<string, unknown>).AudioContext = vi.fn(() => mockCtx);

    const engine = createSoundEngine({ autoAttachUnlockListeners: false });

    const weapons = [
      'sword',
      'dagger',
      'spear',
      'axe',
      'bow',
      'crossbow',
      'grenade',
      'grenade_launcher',
      'trident',
      'shurikens',
      'unknown_weapon_fallback',
    ];

    for (const weapon of weapons) {
      mockCtx.currentTime += 0.1;
      const before =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      engine.playWeaponAttack(weapon);
      const after =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      expect(after, `weapon "${weapon}" should schedule audio nodes`).toBeGreaterThan(before);
    }

    const specials = ['lava_rise', 'gold_shot', 'air_burn', 'unknown_special_fallback'];
    for (const ability of specials) {
      mockCtx.currentTime += 0.1;
      const before =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      engine.playSpecialCast(ability);
      const after =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      expect(after, `special "${ability}" should schedule audio nodes`).toBeGreaterThan(before);
    }

    const sfxCalls: Array<[string, () => void]> = [
      ['playBattleStart', () => engine.playBattleStart()],
      ['playCountdownTick(3)', () => engine.playCountdownTick(3)],
      ['playCountdownTick(2)', () => engine.playCountdownTick(2)],
      ['playCountdownTick(1)', () => engine.playCountdownTick(1)],
      ['playCountdownTick(0)', () => engine.playCountdownTick(0)],
      ['playBladeUnsheathe', () => engine.playBladeUnsheathe()],
      ['playFootstep(false)', () => engine.playFootstep(false)],
      ['playFootstep(true)', () => engine.playFootstep(true)],
      ['playBowDraw', () => engine.playBowDraw()],
      ['playGrenadeBounce', () => engine.playGrenadeBounce()],
      ['playFuseTick(false)', () => engine.playFuseTick(false)],
      ['playFuseTick(true)', () => engine.playFuseTick(true)],
      ['playArmorImpact(emerald)', () => engine.playArmorImpact('emerald', false)],
      ['playArmorImpact(golden_crown)', () => engine.playArmorImpact('golden_crown', true)],
      ['playArmorImpact(shadow_king)', () => engine.playArmorImpact('shadow_king', true)],
      ['playArmorImpact(electric)', () => engine.playArmorImpact('electric', false)],
      ['playSpecialTelegraph(lava_rise)', () => engine.playSpecialTelegraph('lava_rise')],
      ['playSpecialTelegraph(gold_shot)', () => engine.playSpecialTelegraph('gold_shot')],
      ['playSpecialTelegraph(air_burn)', () => engine.playSpecialTelegraph('air_burn')],
      ['playSpecialResolve(lava_rise)', () => engine.playSpecialResolve('lava_rise')],
      ['playGoldBeamCorridor', () => engine.playGoldBeamCorridor()],
      ['playAirBurnVortex', () => engine.playAirBurnVortex()],
      ['playBossShockwaveRing', () => engine.playBossShockwaveRing()],
      ['playDash', () => engine.playDash()],
      ['playDashStrike', () => engine.playDashStrike()],
      ['playWeaponAttack(sword, combo 1, flow 3)', () => engine.playWeaponAttack('sword', 1, 3)],
      ['playWeaponAttack(sword, combo 2, flow 8)', () => engine.playWeaponAttack('sword', 2, 8)],
      ['playWeaponClash', () => engine.playWeaponClash()],
      ['playClashGrind', () => engine.playClashGrind()],
      ['playPerfectParry', () => engine.playPerfectParry()],
      ['playParryRiposte', () => engine.playParryRiposte()],
      ['playHeavyCharge', () => engine.playHeavyCharge()],
      ['playGuardBlock', () => engine.playGuardBlock()],
      ['playGuardBreak', () => engine.playGuardBreak()],
      ['playFlowUp(2)', () => engine.playFlowUp(2)],
      ['playFlowUp(5)', () => engine.playFlowUp(5)],
      ['playBossIntroRoar', () => engine.playBossIntroRoar()],
      ['playBossRage', () => engine.playBossRage()],
      ['playLastHitHeartbeat', () => engine.playLastHitHeartbeat()],
      ['playHit(false, 2, 5)', () => engine.playHit(false, 2, 5)],
      ['playKoGroundThud', () => engine.playKoGroundThud()],
      ['playSpiritOrbSpawn', () => engine.playSpiritOrbSpawn()],
      ['playSpiritOrbPickup', () => engine.playSpiritOrbPickup()],
      ['playSpiritSurge', () => engine.playSpiritSurge()],
      ['playMultiKill(2)', () => engine.playMultiKill(2)],
      ['playMultiKill(4)', () => engine.playMultiKill(4)],
      ['playEquipClang', () => engine.playEquipClang()],
      ['playPillarImpact', () => engine.playPillarImpact()],
      ['playWallSlam', () => engine.playWallSlam()],
      ['playZenOverdrive', () => engine.playZenOverdrive()],
      ['playLastBreath', () => engine.playLastBreath()],
      ['playProjectileDeflect', () => engine.playProjectileDeflect()],
      ['playArmorLightning', () => engine.playArmorLightning()],
      ['playFireballLaunch', () => engine.playFireballLaunch()],
      ['playBossJumpLaunch', () => engine.playBossJumpLaunch()],
      ['playBossJumpSlam', () => engine.playBossJumpSlam()],
      ['playDungeonGateOpen', () => engine.playDungeonGateOpen()],
      ['playDungeonAdvance', () => engine.playDungeonAdvance()],
      ['playStormCast', () => engine.playStormCast()],
      ['playSmokeBomb', () => engine.playSmokeBomb()],
      ['playHit(true)', () => engine.playHit(true)],
      ['playExplosion', () => engine.playExplosion()],
      ['playSpecialWarning', () => engine.playSpecialWarning()],
      ['playPotionDrink', () => engine.playPotionDrink()],
      ['playPotionCounter', () => engine.playPotionCounter()],
      ['playKO', () => engine.playKO()],
      ['playVictory', () => engine.playVictory()],
      ['playDefeat', () => engine.playDefeat()],
      ['playUiClick', () => engine.playUiClick()],
      ['playUnmuteChime', () => engine.playUnmuteChime()],
      ['playDenied', () => engine.playDenied()],
      ['playPurchase', () => engine.playPurchase()],
    ];

    for (const [label, fn] of sfxCalls) {
      mockCtx.currentTime += 0.25;
      const before =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      fn();
      const after =
        mockCtx._nodes.oscillators.length + mockCtx._nodes.bufferSources.length;
      expect(after, `${label} should schedule audio nodes`).toBeGreaterThan(before);
    }

    // Verify zero raw unfiltered square waves remain
    expect(mockCtx._nodes.oscillators.filter((o) => o.type === 'square').length).toBe(0);

    // Verify all scheduled oscillators and noise sources were started and stopped
    expect(mockCtx._nodes.oscillators.length).toBeGreaterThan(60);
    for (const osc of mockCtx._nodes.oscillators) {
      expect(osc.start).toHaveBeenCalledTimes(1);
      expect(osc.stop).toHaveBeenCalledTimes(1);
    }
    expect(mockCtx._nodes.bufferSources.length).toBeGreaterThan(25);
    for (const src of mockCtx._nodes.bufferSources) {
      expect(src.start).toHaveBeenCalledTimes(1);
      expect(src.stop).toHaveBeenCalledTimes(1);
    }

    engine.dispose();
    expect(mockCtx.close).toHaveBeenCalledTimes(1);
  });
});
