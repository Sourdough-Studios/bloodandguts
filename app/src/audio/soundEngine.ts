/**
 * Blood and Guts — 100% Procedural Web Audio API Sound Engine
 *
 * Zero external audio files. Safe in jsdom / SSR / headless Chromium when AudioContext
 * is unavailable or gated by autoplay policy. Routes all voices through a master
 * GainNode + DynamicsCompressorNode to guarantee zero clipping and punchy, layered
 * AAA samurai combat SFX.
 */

export interface SoundEngine {
  /** Unlocks/resumes the underlying AudioContext (safe to call on any user gesture). */
  unlock(): void;
  /** Mutes or unmutes all synthesized audio output (plays confirmation chime on unmute). */
  setMuted(muted: boolean): void;
  /** Returns whether audio output is currently muted. */
  isMuted(): boolean;
  /** Sets master SFX volume in [0, 1] (default 0.85). */
  setVolume(volume: number): void;
  /** Returns current master SFX volume in [0, 1]. */
  getVolume(): number;
  /** Dramatic taiko drum roll + cast-bronze gong & brass hit for "Blood and Guts, Go!". */
  playBattleStart(): void;
  /** Crisp 3-2-1-GO! countdown cue (3/2/1 = rising taiko+hyoshigi tick, 0 = climactic GO!). */
  playCountdownTick(step: number): void;
  /** Crisp steel shing + scabbard draw on battle start. */
  playBladeUnsheathe(): void;
  /** Soft turf/grass-rush footstep (throttled ~220ms, brighter when sprinting). */
  playFootstep(sprint?: boolean): void;
  /** Taut yumi wood/bowstring tension creak on Bow/Crossbow charge. */
  playBowDraw(): void;
  /** Metallic casing clink + soft turf thud on grenade bounce. */
  playGrenadeBounce(): void;
  /** Crisp sparking fuse tick pulse before grenade detonation. */
  playFuseTick(urgent?: boolean): void;
  /** Material-aware armor resonance layered on impact (crystal/gold/obsidian/cosmic/steel). */
  playArmorImpact(tierId?: string, heavy?: boolean): void;
  /** Distinct elemental anticipation buildup for Lava Rise / Gold Shot / Air Burn. */
  playSpecialTelegraph(abilityId: string): void;
  /** Full elemental detonation with crackle layers for Lava Rise / Gold Shot / Air Burn. */
  playSpecialResolve(abilityId: string): void;
  /** Piercing golden rail-beam crack + harmonic shimmer for Gold Shot corridor. */
  playGoldBeamCorridor(): void;
  /** Swirling gale pull + searing burst for Air Burn Skyfire Vortex. */
  playAirBurnVortex(): void;
  /** Deep obsidian taiko + expanding sub-wave boom for Shadow King Phase 2 Shockwave Ring. */
  playBossShockwaveRing(): void;
  /** Distinct layered attack SFX with organic pitch jitter + optional 3-hit combo crescendo & Flow koto shimmer. */
  playWeaponAttack(weaponId: string, comboStep?: number, flowCount?: number): void;
  /** Crisp wind-burst + cloth snap for samurai dash. */
  playDash(): void;
  /** Razor-fast Iaijutsu Dash-Strike flash-draw slash. */
  playDashStrike(): void;
  /** Cast-steel weapon clash ring + spark crackle when two swings collide. */
  playWeaponClash(): void;
  /** Tense 0.32s steel-on-steel Clash Standoff grind rattle. */
  playClashGrind(): void;
  /** Resonant Perfect Parry chime + deep sub-hit + time-freeze shimmer. */
  playPerfectParry(): void;
  /** Radiant Parry Riposte counter-slash chord + cinematic sub-slam. */
  playParryRiposte(): void;
  /** Rising dark resonant blade charge hum for Heavy Guard-Break windup. */
  playHeavyCharge(): void;
  /** Tight damped steel-on-steel clang when Guard blocks a strike. */
  playGuardBlock(): void;
  /** Heavy armor/guard shatter crack + descending crunch + sub impact. */
  playGuardBreak(): void;
  /** Pentatonic rising Flow ignition chime that climbs in pitch with combo count. */
  playFlowUp(comboCount?: number): void;
  /** Ominous deep war-horn + resonant dark bronze rumble for Shadow King intro sweep. */
  playBossIntroRoar(): void;
  /** Ominous volcanic taiko slam + demonic horn swell for Shadow King Phase 2 Rage. */
  playBossRage(): void;
  /** Subtle taiko double-heartbeat pulse + tension shimmer for "LAST HIT!" comeback climax. */
  playLastHitHeartbeat(): void;
  /** Crisp armor impact + sub thud (heavier crunch/sub when heavy = true, plus optional combo/flow layering). */
  playHit(heavy?: boolean, comboStep?: number, flowCount?: number): void;
  /** Deep filtered noise + sub-bass boom for Grenade / Grenade Launcher. */
  playExplosion(): void;
  /** Distinct special ability SFX: lava_rise, gold_shot, air_burn. */
  playSpecialCast(abilityId: string): void;
  /** Urgent samurai brass/taiko danger double-pulse warning to drink a counter potion. */
  playSpecialWarning(): void;
  /** Refreshing liquid potion gulp + bubble pops + subtle arcane shield hum. */
  playPotionDrink(): void;
  /** Crystalline parry shield chime + barrier burst when countering a special ability. */
  playPotionCounter(): void;
  /** Dramatic 0.8s KO hit-stop/slow-mo sub dive + cast-bronze dojo gong for "<NAME> KO!". */
  playKO(): void;
  /** Weighted airborne KO ground-bounce thud on turf impact. */
  playKoGroundThud(): void;
  /** Heroic pentatonic samurai victory fanfare (respects 0.8s KO impact beat). */
  playVictory(): void;
  /** Somber descending defeat cadence with inharmonic bronze gong tail (respects 0.8s KO beat). */
  playDefeat(): void;
  /** Crisp tactile wooden lacquer UI click (deduplicated within 65ms to prevent double-clicks). */
  playUiClick(): void;
  /** Warm two-note koto/bell confirmation chime when audio is unmuted. */
  playUnmuteChime(): void;
  /** Low muted wooden double-thud for unaffordable shop items or invalid potion/special actions. */
  playDenied(): void;
  /** Ethereal shrine bell + harmonic shimmer when a contested Spirit Orb spawns. */
  playSpiritOrbSpawn(): void;
  /** Radiant spirit-surge flourish when a samurai grabs the center Spirit Orb. */
  playSpiritOrbPickup(): void;
  /** Soaring harmonic power chord when activating the 5s Spirit Surge buff. */
  playSpiritSurge(): void;
  /** Escalating taiko + bronze gong fanfare for FFA Multi-Kills (2=Double, 3=Triple, 4+=Rampage). */
  playMultiKill(count: number): void;
  /** Crisp forged-steel equip ring when equipping armor or weapons. */
  playEquipClang(): void;
  /** Crisp weathered granite stone-ricochet clack when a projectile hits a cover pillar. */
  playPillarImpact(): void;
  /** Visceral stone crunch + deep sub impact when knockback slams a fighter into a wall or pillar. */
  playWallSlam(): void;
  /** Resonant koto + taiko harmonic swell when entering Samurai Zen Overdrive (Flow >= 5). */
  playZenOverdrive(): void;
  /** Tense double-heartbeat + breathy Shakuhachi sting on entering Last Breath (1 HP). */
  playLastBreath(): void;
  /** Razor katana steel-ricochet ping + chime when Perfect Parry deflects a projectile back. */
  playProjectileDeflect(): void;
  /** High-voltage arc crackle + crisp thunder snap + harmonic zing for Armor Lightning bolts. */
  playArmorLightning(): void;
  /** Deep whooshing furnace ignition + crackling fire roar for Shadow Warlord fireballs. */
  playFireballLaunch(): void;
  /** Explosive upward wind-whoosh + flame burst for Shadow Inferno parabolic jump launch. */
  playBossJumpLaunch(): void;
  /** Meteoric ground-slam impact + fiery sub-boom for Shadow Inferno jump slam landing. */
  playBossJumpSlam(): void;
  /** Heavy stone grinding + resonant emerald shrine chime when a Dungeon floor gate opens. */
  playDungeonGateOpen(): void;
  /** Chamber transition whoosh + restorative healing harmonic chord on advancing to the next Dungeon floor. */
  playDungeonAdvance(): void;
  /** Massive rolling thunderclap + multi-bolt electric crackle + tempest gale for the Ultimate Storm move. */
  playStormCast(): void;
  /** Crisp ninja Smoke Bomb POOF! (percussive pop + billowing bandpass noise hiss decay). */
  playSmokeBomb(): void;
  /** Sparkling Hydrobucks coin cascade for shop purchases. */
  playPurchase(): void;
  /** Releases event listeners and closes the AudioContext cleanly. */
  dispose(): void;
}

export interface SoundEngineOptions {
  /** Whether to attach window gesture listeners for automatic AudioContext unlock. Defaults to true. */
  autoAttachUnlockListeners?: boolean;
}

type AudioContextCtor = new () => AudioContext;

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  startTime: number;
  duration: number;
  peakGain: number;
  attack?: number;
  detune?: number;
  filterType?: BiquadFilterType;
  filterStartFreq?: number;
  filterEndFreq?: number;
  filterQ?: number;
}

interface NoiseSpec {
  buffer: AudioBuffer | null;
  startTime: number;
  duration: number;
  peakGain: number;
  attack?: number;
  filterType?: BiquadFilterType;
  startFreq?: number;
  endFreq?: number;
  q?: number;
}

const MIN_EXP = 0.0001;
const MASTER_VOLUME = 0.95;
const KO_BEAT_SECONDS = 0.8;

let iosMediaSessionUnlocked = false;
// 1-sample silent PCM WAV (44 bytes) — forces iOS/iPadOS Safari into Media Playback audio session even when hardware silent switch is ON
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

/** Opts into iOS 17+ Safari 'playback' audio session + legacy WebKit silent HTMLAudioElement fallback so Web Audio plays even with hardware silent switch ON. */
function configureIosAudioSession(): void {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav?.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Ignore on browsers without navigator.audioSession
  }
  if (!iosMediaSessionUnlocked && typeof document !== 'undefined' && typeof Audio !== 'undefined') {
    try {
      const el = new Audio(SILENT_WAV_DATA_URI);
      el.setAttribute('playsinline', '');
      el.volume = 0.01;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          iosMediaSessionUnlocked = true;
        }).catch(() => {});
      } else {
        iosMediaSessionUnlocked = true;
      }
    } catch {
      // Ignore in jsdom/headless environments
    }
  }
}

/** Plays a 1-sample silent buffer synchronously inside a gesture handler to unlock iOS/iPadOS WebKit audio hardware. */
function warmUpIosAudio(audioCtx: AudioContext): void {
  try {
    if (typeof audioCtx.createBuffer !== 'function' || typeof audioCtx.createBufferSource !== 'function') {
      return;
    }
    const buf = audioCtx.createBuffer(1, 1, audioCtx.sampleRate || 44100);
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.start(0);
  } catch {
    // Ignore warm-up errors in mock/headless environments
  }
}

const THROTTLE_WINDOWS_SEC: Record<string, number> = {
  weapon_attack: 0.035,
  hit: 0.032,
  armor_impact: 0.035,
  explosion: 0.04,
  dash: 0.035,
  dash_strike: 0.05,
  footstep: 0.22,
  bow_draw: 0.14,
  grenade_bounce: 0.05,
  fuse_tick: 0.09,
  guard_block: 0.035,
  weapon_clash: 0.045,
  clash_grind: 0.14,
  heavy_charge: 0.08,
  flow_up: 0.06,
  boss_intro: 0.4,
  gold_beam: 0.1,
  air_vortex: 0.1,
  boss_ring: 0.12,
  spirit_spawn: 0.2,
  spirit_pickup: 0.1,
  spirit_surge: 0.18,
  multi_kill: 0.15,
  equip_clang: 0.06,
  pillar_impact: 0.04,
  wall_slam: 0.08,
  zen_overdrive: 0.25,
  last_breath: 0.4,
  projectile_deflect: 0.045,
  armor_lightning: 0.075,
  fireball_launch: 0.07,
  boss_jump_launch: 0.12,
  boss_jump_slam: 0.12,
  dungeon_gate: 0.25,
  dungeon_advance: 0.25,
  storm_cast: 0.25,
  smoke_bomb: 0.15,
  last_hit: 0.75,
  ko_thud: 0.16,
  ui_click: 0.065,
  denied: 0.08,
  unmute: 0.12,
};

/** Semitone multiplier for 3-hit combo crescendo: Step 0 = +0st, Step 1 = +2st, Step 2 = +5st. */
function comboPitchMultiplier(comboStep: number): number {
  if (comboStep >= 2) return 1.3348; // +5 semitones (perfect fourth)
  if (comboStep === 1) return 1.1225; // +2 semitones (major second)
  return 1.0;
}

function getAudioContextCtor(): AudioContextCtor | null {
  try {
    const g = globalThis as unknown as {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    return g.AudioContext ?? g.webkitAudioContext ?? null;
  } catch {
    return null;
  }
}

function isUserActivationBlocked(): boolean {
  try {
    if (typeof navigator === 'undefined') return false;
    const ua = (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;
    return Boolean(ua && ua.hasBeenActive === false);
  } catch {
    return false;
  }
}

function clampExp(value: number): number {
  return Math.max(MIN_EXP, value);
}

/** Returns a random pitch multiplier within [1 - amount, 1 + amount]. */
function pitchJitter(amount = 0.06): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}

/** Returns a random detune offset in cents within [-maxCents, +maxCents]. */
function detuneJitter(maxCents = 14): number {
  return (Math.random() * 2 - 1) * maxCents;
}

function setParamValue(param: AudioParam | undefined, value: number, time: number): void {
  if (!param) return;
  if (typeof param.setValueAtTime === 'function') {
    param.setValueAtTime(value, time);
  } else {
    param.value = value;
  }
}

function rampExp(param: AudioParam | undefined, value: number, endTime: number): void {
  if (!param) return;
  const safeVal = clampExp(value);
  if (typeof param.exponentialRampToValueAtTime === 'function') {
    param.exponentialRampToValueAtTime(safeVal, endTime);
  } else if (typeof param.linearRampToValueAtTime === 'function') {
    param.linearRampToValueAtTime(safeVal, endTime);
  } else {
    param.value = safeVal;
  }
}

function rampLinear(param: AudioParam | undefined, value: number, endTime: number): void {
  if (!param) return;
  if (typeof param.linearRampToValueAtTime === 'function') {
    param.linearRampToValueAtTime(value, endTime);
  } else {
    param.value = value;
  }
}

function createNoiseBuffer(
  ctx: AudioContext,
  durationSeconds: number,
  color: 'white' | 'rumble'
): AudioBuffer | null {
  if (typeof ctx.createBuffer !== 'function') return null;
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = typeof buffer.getChannelData === 'function' ? buffer.getChannelData(0) : null;
    if (!data) return buffer;

    if (color === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else {
      // Filtered brown-ish rumble noise for explosions, taiko resonance, and magma
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        data[i] = Math.max(-1, Math.min(1, last * 3.4));
      }
    }
    return buffer;
  } catch {
    return null;
  }
}

/**
 * Generates a short open-air meadow stereo impulse response (~0.42s) for subtle
 * spatial cohesion without muddying transient combat punch.
 */
function createOutdoorImpulseResponse(ctx: AudioContext): AudioBuffer | null {
  if (typeof ctx.createBuffer !== 'function') return null;
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const duration = 0.42;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = typeof buffer.getChannelData === 'function' ? buffer.getChannelData(ch) : null;
      if (!data) continue;
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const decay = Math.pow(1 - t, 3.2);
        const white = Math.random() * 2 - 1;
        // Soft outdoor air low-pass absorption
        lp = lp * 0.68 + white * 0.32;
        data[i] = lp * decay * 0.45;
      }
      // Subtle early outdoor Torii/meadow reflections (18ms, 42ms, 78ms)
      const taps = ch === 0 ? [0.018, 0.043, 0.079] : [0.021, 0.047, 0.084];
      taps.forEach((sec, idx) => {
        const pos = Math.min(length - 1, Math.floor(sec * sampleRate));
        data[pos] += (ch === 0 ? 1 : -1) * (0.28 / (idx + 1));
      });
    }
    return buffer;
  } catch {
    return null;
  }
}

function playTone(ctx: AudioContext, dest: AudioNode, spec: ToneSpec): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = spec.startTime;
  const attack = Math.min(spec.attack ?? 0.008, spec.duration * 0.45);
  const tEnd = t0 + Math.max(0.015, spec.duration);

  osc.type = spec.type;
  setParamValue(osc.frequency, clampExp(spec.startFreq), t0);
  if (spec.endFreq !== undefined && spec.endFreq !== spec.startFreq) {
    rampExp(osc.frequency, spec.endFreq, tEnd);
  }
  if (spec.detune !== undefined && osc.detune) {
    setParamValue(osc.detune, spec.detune, t0);
  }

  setParamValue(gain.gain, MIN_EXP, t0);
  rampLinear(gain.gain, Math.max(MIN_EXP, spec.peakGain), t0 + attack);
  rampExp(gain.gain, MIN_EXP, tEnd);

  if (spec.filterType && typeof ctx.createBiquadFilter === 'function') {
    const filter = ctx.createBiquadFilter();
    filter.type = spec.filterType;
    setParamValue(filter.frequency, clampExp(spec.filterStartFreq ?? 2000), t0);
    if (spec.filterEndFreq !== undefined) {
      rampExp(filter.frequency, spec.filterEndFreq, tEnd);
    }
    if (spec.filterQ !== undefined && filter.Q) {
      setParamValue(filter.Q, spec.filterQ, t0);
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(dest);
  osc.start(t0);
  osc.stop(tEnd + 0.02);
}

function playNoise(ctx: AudioContext, dest: AudioNode, spec: NoiseSpec): void {
  if (!spec.buffer || typeof ctx.createBufferSource !== 'function') return;

  const src = ctx.createBufferSource();
  src.buffer = spec.buffer;

  const gain = ctx.createGain();
  const t0 = spec.startTime;
  const attack = Math.min(spec.attack ?? 0.006, spec.duration * 0.4);
  const tEnd = t0 + Math.max(0.015, spec.duration);

  setParamValue(gain.gain, MIN_EXP, t0);
  rampLinear(gain.gain, Math.max(MIN_EXP, spec.peakGain), t0 + attack);
  rampExp(gain.gain, MIN_EXP, tEnd);

  if (spec.filterType && typeof ctx.createBiquadFilter === 'function') {
    const filter = ctx.createBiquadFilter();
    filter.type = spec.filterType;
    setParamValue(filter.frequency, clampExp(spec.startFreq ?? 1200), t0);
    if (spec.endFreq !== undefined && spec.endFreq !== spec.startFreq) {
      rampExp(filter.frequency, spec.endFreq, tEnd);
    }
    if (spec.q !== undefined && filter.Q) {
      setParamValue(filter.Q, spec.q, t0);
    }
    src.connect(filter);
    filter.connect(gain);
  } else {
    src.connect(gain);
  }

  gain.connect(dest);
  src.start(t0);
  src.stop(tEnd + 0.02);
}

export function createSoundEngine(options: SoundEngineOptions = {}): SoundEngine {
  const { autoAttachUnlockListeners = true } = options;

  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let sfxBus: GainNode | null = null;
  let convolver: ConvolverNode | null = null;
  let wetGain: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let whiteNoise: AudioBuffer | null = null;
  let rumbleNoise: AudioBuffer | null = null;
  let muted = false;
  let volume = 0.85;
  let listenersAttached = false;
  let hasUserGesture = !autoAttachUnlockListeners;
  let iosWarmedUp = false;
  let disposed = false;
  let lastKoAt = -Infinity;
  const lastPlayedAt = new Map<string, number>();

  const detachUnlockListeners = (): void => {
    if (!listenersAttached || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', handleFirstInteraction, true);
    window.removeEventListener('keydown', handleFirstInteraction, true);
    window.removeEventListener('touchstart', handleFirstInteraction, true);
    window.removeEventListener('touchend', handleFirstInteraction, true);
    window.removeEventListener('click', handleFirstInteraction, true);
    listenersAttached = false;
  };

  const handleFirstInteraction = (): void => {
    hasUserGesture = true;
    unlock();
    if (ctx && ctx.state === 'running') {
      detachUnlockListeners();
    }
  };

  const attachUnlockListeners = (): void => {
    if (!autoAttachUnlockListeners || listenersAttached || disposed) return;
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('touchstart', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('click', handleFirstInteraction, { capture: true, passive: true });
    listenersAttached = true;
  };

  const ensureContext = (allowBeforeGesture = false): { ctx: AudioContext; bus: AudioNode } | null => {
    if (disposed) return null;

    if (!ctx) {
      // Avoid headless/autoplay Chromium console warnings when audio is triggered before any gesture
      if (!allowBeforeGesture && !hasUserGesture && isUserActivationBlocked()) {
        return null;
      }

      const Ctor = getAudioContextCtor();
      if (!Ctor) return null;

      try {
        ctx = new Ctor();
        if (!ctx || typeof ctx.createGain !== 'function') {
          ctx = null;
          return null;
        }
        masterGain = ctx.createGain();
        setParamValue(masterGain.gain, muted ? 0 : MASTER_VOLUME * volume, ctx.currentTime);

        if (typeof ctx.createDynamicsCompressor === 'function') {
          compressor = ctx.createDynamicsCompressor();
          const now = ctx.currentTime;
          setParamValue(compressor.threshold, -14, now);
          setParamValue(compressor.knee, 12, now);
          setParamValue(compressor.ratio, 8, now);
          setParamValue(compressor.attack, 0.003, now);
          setParamValue(compressor.release, 0.15, now);

          masterGain.connect(compressor);
          compressor.connect(ctx.destination);
        } else {
          masterGain.connect(ctx.destination);
        }

        // Dry + subtle procedural outdoor meadow convolver ambience send (~16% wet)
        sfxBus = ctx.createGain();
        setParamValue(sfxBus.gain, 1.0, ctx.currentTime);
        sfxBus.connect(masterGain);

        if (typeof ctx.createConvolver === 'function') {
          const ir = createOutdoorImpulseResponse(ctx);
          if (ir) {
            convolver = ctx.createConvolver();
            convolver.buffer = ir;
            wetGain = ctx.createGain();
            setParamValue(wetGain.gain, 0.16, ctx.currentTime);
            sfxBus.connect(convolver);
            convolver.connect(wetGain);
            wetGain.connect(masterGain);
          }
        }

        whiteNoise = createNoiseBuffer(ctx, 1.5, 'white');
        rumbleNoise = createNoiseBuffer(ctx, 1.5, 'rumble');
      } catch {
        ctx = null;
        masterGain = null;
        sfxBus = null;
        convolver = null;
        wetGain = null;
        compressor = null;
        return null;
      }
    }

    if ((ctx.state as string) !== 'running' && typeof ctx.resume === 'function') {
      try {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              if (ctx && masterGain) {
                setParamValue(masterGain.gain, muted ? 0 : MASTER_VOLUME * volume, ctx.currentTime);
              }
              if (ctx && ctx.state === 'running') {
                detachUnlockListeners();
              }
            })
            .catch(() => {
              /* ignore autoplay rejection in headless/locked environments */
            });
        }
      } catch {
        /* ignore */
      }
    }

    if (!masterGain) return null;
    return { ctx, bus: sfxBus ?? masterGain };
  };

  const shouldThrottle = (key: string, now: number): boolean => {
    const minWindow = THROTTLE_WINDOWS_SEC[key];
    if (!minWindow) return false;
    const prev = lastPlayedAt.get(key);
    if (prev !== undefined && now - prev < minWindow) {
      return true;
    }
    lastPlayedAt.set(key, now);
    return false;
  };

  const withAudio = (
    fn: (audioCtx: AudioContext, bus: AudioNode, now: number) => void,
    throttleKey?: string
  ): void => {
    if (muted || disposed) return;
    const ready = ensureContext();
    if (!ready) return;
    const run = () => {
      if (muted || disposed || !ctx) return;
      const now = ready.ctx.currentTime;
      if (throttleKey && shouldThrottle(throttleKey, now)) {
        return;
      }
      try {
        fn(ready.ctx, ready.bus, now);
      } catch {
        // Never let Web Audio edge cases crash the gameplay loop
      }
    };
    if ((ready.ctx.state as string) !== 'running' && typeof ready.ctx.resume === 'function') {
      try {
        const res = ready.ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(run).catch(() => {});
          return;
        }
      } catch {
        // fall through to synchronous attempt
      }
    }
    run();
  };

  const unlock = (): void => {
    if (disposed) return;
    hasUserGesture = true;
    // Fast path: once running & warmed up, avoid per-click buffer allocations and gain rescheduling
    if (ctx && ctx.state === 'running' && iosWarmedUp) {
      detachUnlockListeners();
      return;
    }
    configureIosAudioSession();
    const ready = ensureContext(true);
    if (ready) {
      if (!iosWarmedUp || (ready.ctx.state as string) !== 'running') {
        warmUpIosAudio(ready.ctx);
        iosWarmedUp = true;
      }
      if (ready.ctx.state === 'running') {
        detachUnlockListeners();
      }
    }
  };

  const playUnmuteChime = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Warm two-note koto/bell confirmation chime (E5 -> B5)
      [659.25, 987.77].forEach((freq, idx) => {
        const t = now + idx * 0.065;
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.005,
          startTime: t,
          duration: 0.22 - idx * 0.02,
          peakGain: 0.16,
          attack: 0.004,
        });
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq * 2,
          startTime: t,
          duration: 0.1,
          peakGain: 0.045,
          attack: 0.003,
        });
      });
    }, 'unmute');
  };

  const setMuted = (nextMuted: boolean): void => {
    const wasMuted = muted;
    muted = Boolean(nextMuted);
    if (ctx && masterGain) {
      const target = muted ? 0 : MASTER_VOLUME * volume;
      if (typeof masterGain.gain.setTargetAtTime === 'function') {
        masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.01);
      } else {
        setParamValue(masterGain.gain, target, ctx.currentTime);
      }
    }
    // Play a pleasant confirmation chime when transitioning from muted -> unmuted
    if (wasMuted && !muted) {
      playUnmuteChime();
    }
  };

  const isMuted = (): boolean => muted;

  const setVolume = (nextVolume: number): void => {
    volume = Number.isFinite(nextVolume) ? Math.max(0, Math.min(1, nextVolume)) : 0.85;
    if (ctx && masterGain && !muted) {
      const target = MASTER_VOLUME * volume;
      if (typeof masterGain.gain.setTargetAtTime === 'function') {
        masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
      } else {
        setParamValue(masterGain.gain, target, ctx.currentTime);
      }
    }
  };

  const getVolume = (): number => volume;

  const playTaikoHit = (
    audioCtx: AudioContext,
    bus: AudioNode,
    time: number,
    intensity: number
  ): void => {
    const j = pitchJitter(0.03);
    // Deep drum skin body
    playTone(audioCtx, bus, {
      type: 'sine',
      startFreq: (125 + intensity * 25) * j,
      endFreq: 42 * j,
      startTime: time,
      duration: 0.22 + intensity * 0.16,
      peakGain: 0.42 * intensity,
      attack: 0.004,
    });
    // Wood rim / bachi transient
    playNoise(audioCtx, bus, {
      buffer: whiteNoise,
      startTime: time,
      duration: 0.055,
      peakGain: 0.22 * intensity,
      attack: 0.002,
      filterType: 'bandpass',
      startFreq: 900 * j,
      endFreq: 350,
      q: 1.8,
    });
  };

  /** Layered cast-bronze gong partials with detuned beating pairs for organic shimmer. */
  const playBronzeGong = (
    audioCtx: AudioContext,
    bus: AudioNode,
    time: number,
    partials: number[],
    baseDuration: number,
    baseGain: number
  ): void => {
    partials.forEach((freq, idx) => {
      const dur = Math.max(0.4, baseDuration - idx * 0.12);
      const gain = baseGain / (1 + idx * 0.36);
      playTone(audioCtx, bus, {
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        startFreq: freq,
        endFreq: freq * 0.985,
        startTime: time,
        duration: dur,
        peakGain: gain,
        attack: 0.012,
        detune: -6 - idx * 1.5,
      });
      // Detuned beating twin on lower body partials for cast-bronze shimmer
      if (idx < 3) {
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq * 1.004,
          endFreq: freq * 0.988,
          startTime: time + 0.004,
          duration: dur * 0.92,
          peakGain: gain * 0.58,
          attack: 0.018,
          detune: 8 + idx * 2,
        });
      }
    });
  };

  const playBattleStart = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Accelerating taiko drum roll
      const rollOffsets = [0.0, 0.09, 0.17, 0.24, 0.30];
      rollOffsets.forEach((offset, idx) => {
        playTaikoHit(audioCtx, bus, now + offset, 0.48 + idx * 0.1);
      });

      // Massive climactic slam + cast-bronze gong + heroic brass fifth for "Blood and Guts, Go!"
      const slamTime = now + 0.38;
      playTaikoHit(audioCtx, bus, slamTime, 1.0);
      playBronzeGong(audioCtx, bus, slamTime, [185, 277.5, 392, 540], 1.32, 0.14);

      // Heroic brass fifth swell (A3 + E4)
      [220, 329.63].forEach((freq, i) => {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq,
          endFreq: freq * 1.004,
          startTime: slamTime,
          duration: 0.95,
          peakGain: i === 0 ? 0.15 : 0.11,
          attack: 0.04,
          filterType: 'lowpass',
          filterStartFreq: 450,
          filterEndFreq: 2200,
          filterQ: 1.2,
        });
      });

      // Shimmering metallic wash
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: slamTime,
        duration: 0.78,
        peakGain: 0.12,
        attack: 0.01,
        filterType: 'bandpass',
        startFreq: 2400,
        endFreq: 900,
        q: 1.2,
      });
    });
  };

  const playCountdownTick = (step: number): void => {
    withAudio((audioCtx, bus, now) => {
      if (step <= 0) {
        // Climactic "GO!" / "FIGHT!" — crisp taiko slam + bronze gong + bright brass chord
        playTaikoHit(audioCtx, bus, now, 1.0);
        playBronzeGong(audioCtx, bus, now, [220, 329.63, 440, 659.25], 1.05, 0.15);
        [293.66, 440].forEach((freq, i) => {
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: freq,
            endFreq: freq * 1.005,
            startTime: now,
            duration: 0.65,
            peakGain: i === 0 ? 0.16 : 0.12,
            attack: 0.018,
            filterType: 'lowpass',
            filterStartFreq: 600,
            filterEndFreq: 2600,
            filterQ: 1.2,
          });
        });
        return;
      }

      // Rising 3 -> 2 -> 1 tense samurai hyoshigi clack + taiko pulse
      const clampedStep = Math.max(1, Math.min(3, Math.round(step)));
      const pitchLift = 1 + (3 - clampedStep) * 0.14;
      playTaikoHit(audioCtx, bus, now, 0.52 + (3 - clampedStep) * 0.12);

      // Hyoshigi hardwood clack
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 760 * pitchLift,
        endFreq: 520 * pitchLift,
        startTime: now,
        duration: 0.09,
        peakGain: 0.2,
        attack: 0.002,
      });
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 1520 * pitchLift,
        endFreq: 1180 * pitchLift,
        startTime: now,
        duration: 0.065,
        peakGain: 0.1,
        attack: 0.002,
      });
    });
  };

  const playBladeUnsheathe = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.03);
      // Lacquered saya (scabbard) draw friction
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.09,
        peakGain: 0.18,
        attack: 0.006,
        filterType: 'bandpass',
        startFreq: 760 * j,
        endFreq: 2100 * j,
        q: 2.0,
      });
      // Rising steel shing harmonics
      [1840, 2760, 4140].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq * 0.88 * j,
          endFreq: freq * 1.18 * j,
          startTime: now + 0.02 + idx * 0.012,
          duration: 0.28 - idx * 0.04,
          peakGain: 0.11 / (1 + idx * 0.45),
          attack: 0.008,
          detune: detuneJitter(10),
        });
      });
      // Bright blade-tip air gleam
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.04,
        duration: 0.2,
        peakGain: 0.14,
        attack: 0.01,
        filterType: 'highpass',
        startFreq: 3400 * j,
        endFreq: 5600 * j,
      });
    });
  };

  const playFootstep = (sprint = false): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.08);
      // Soft meadow grass-rush rustle
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: sprint ? 0.065 : 0.055,
        peakGain: sprint ? 0.12 : 0.085,
        attack: 0.005,
        filterType: 'bandpass',
        startFreq: (sprint ? 1250 : 950) * j,
        endFreq: (sprint ? 2600 : 1850) * j,
        q: 1.4,
      });
      // Grounded soft turf thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: (sprint ? 105 : 88) * j,
        endFreq: 44 * j,
        startTime: now,
        duration: 0.045,
        peakGain: sprint ? 0.11 : 0.075,
        attack: 0.003,
      });
    }, 'footstep');
  };

  const playBowDraw = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Yumi bamboo/wood tension creak
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 210 * j,
        endFreq: 375 * j,
        startTime: now,
        duration: 0.22,
        peakGain: 0.11,
        attack: 0.03,
        filterType: 'bandpass',
        filterStartFreq: 420 * j,
        filterEndFreq: 980 * j,
        filterQ: 2.8,
      });
      // Taut sinew bowstring stretch friction
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.01,
        duration: 0.2,
        peakGain: 0.11,
        attack: 0.025,
        filterType: 'bandpass',
        startFreq: 1150 * j,
        endFreq: 2650 * j,
        q: 3.2,
      });
    }, 'bow_draw');
  };

  const playGrenadeBounce = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.07);
      // Metallic iron casing clink
      [1420, 2380].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq * j,
          endFreq: freq * 0.78 * j,
          startTime: now,
          duration: 0.07 - idx * 0.015,
          peakGain: idx === 0 ? 0.14 : 0.08,
          attack: 0.002,
        });
      });
      // Soft turf bounce thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 118 * j,
        endFreq: 52 * j,
        startTime: now,
        duration: 0.06,
        peakGain: 0.16,
        attack: 0.002,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.035,
        peakGain: 0.09,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 900 * j,
        endFreq: 420,
        q: 1.5,
      });
    }, 'grenade_bounce');
  };

  const playFuseTick = (urgent = false): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.03);
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: (urgent ? 2250 : 1540) * j,
        endFreq: (urgent ? 1680 : 1180) * j,
        startTime: now,
        duration: 0.038,
        peakGain: urgent ? 0.15 : 0.11,
        attack: 0.001,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.042,
        peakGain: urgent ? 0.12 : 0.08,
        attack: 0.002,
        filterType: 'highpass',
        startFreq: 3800 * j,
      });
    }, 'fuse_tick');
  };

  const playArmorImpact = (tierId = 'emerald', heavy = false): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      const id = tierId.toLowerCase();
      let partials: number[] = [880, 1420];
      let oscType: OscillatorType = 'triangle';
      let ringDur = heavy ? 0.22 : 0.13;

      if (id === 'emerald' || id === 'amber' || id === 'adventurene') {
        // Crystalline gemstone armor chime
        partials = [1940, 2910];
        oscType = 'sine';
      } else if (id === 'gold' || id === 'golden_crown') {
        // Resonant precious gold/brass bell triad
        partials = [1180, 1770, 2655];
        oscType = 'sine';
        ringDur = heavy ? 0.26 : 0.16;
      } else if (id === 'flame' || id === 'obsidian' || id === 'shadow_king') {
        // Dark volcanic basalt / heavy iron plate
        partials = [520, 860];
        oscType = 'triangle';
      } else if (id === 'electric' || id === 'creative' || id === 'god' || id === 'infinite') {
        // Radiant arcane/cosmic harmonic plate
        partials = [1420, 2130, 3195];
        oscType = 'sine';
      }

      partials.forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: oscType,
          startFreq: freq * j,
          endFreq: freq * 0.92 * j,
          startTime: now,
          duration: ringDur - idx * 0.02,
          peakGain: (heavy ? 0.13 : 0.09) / (1 + idx * 0.4),
          attack: 0.002,
          detune: detuneJitter(12),
        });
      });

      if (id === 'flame' || id === 'electric' || id === 'shadow_king') {
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: now,
          duration: 0.075,
          peakGain: heavy ? 0.14 : 0.09,
          attack: 0.002,
          filterType: 'bandpass',
          startFreq: id === 'electric' ? 3800 * j : 1400 * j,
          endFreq: id === 'electric' ? 5400 : 650,
          q: 2.2,
        });
      }
    }, 'armor_impact');
  };

  const playKotoShimmer = (
    audioCtx: AudioContext,
    bus: AudioNode,
    time: number,
    flowCount: number
  ): void => {
    if (flowCount < 3) return;
    // Escalating pentatonic koto shimmer at Flow x3, x5, x8+
    const notes =
      flowCount >= 8
        ? [880, 1174.66, 1760]
        : flowCount >= 5
          ? [783.99, 1174.66]
          : [587.33, 880];
    notes.forEach((freq, idx) => {
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: freq,
        endFreq: freq * 1.006,
        startTime: time + idx * 0.022,
        duration: 0.2 - idx * 0.02,
        peakGain: 0.075 / (1 + idx * 0.25),
        attack: 0.003,
        detune: detuneJitter(8),
      });
    });
  };

  const playSwordWhoosh = (
    audioCtx: AudioContext,
    bus: AudioNode,
    now: number,
    pitchMul = 1
  ): void => {
    const j = pitchJitter(0.06) * pitchMul;
    // Crisp steel/tsuba draw transient
    playNoise(audioCtx, bus, {
      buffer: whiteNoise,
      startTime: now,
      duration: 0.032,
      peakGain: 0.16,
      attack: 0.002,
      filterType: 'highpass',
      startFreq: 3200 * j,
    });
    // Low-mid air body (220-420Hz whoosh)
    playNoise(audioCtx, bus, {
      buffer: rumbleNoise ?? whiteNoise,
      startTime: now + 0.006,
      duration: 0.19,
      peakGain: 0.24,
      attack: 0.016,
      filterType: 'bandpass',
      startFreq: 240 * j,
      endFreq: 420 * j,
      q: 1.3,
    });
    // Cutting blade wind sweep
    playNoise(audioCtx, bus, {
      buffer: whiteNoise,
      startTime: now + 0.005,
      duration: 0.21,
      peakGain: 0.26,
      attack: 0.018,
      filterType: 'bandpass',
      startFreq: 680 * j,
      endFreq: 2700 * j,
      q: 1.6,
    });
    // Katana steel gleam
    playTone(audioCtx, bus, {
      type: 'triangle',
      startFreq: 1680 * j,
      endFreq: 1180 * j,
      startTime: now + 0.01,
      duration: 0.14,
      peakGain: 0.095,
      attack: 0.006,
      detune: detuneJitter(12),
    });
    playTone(audioCtx, bus, {
      type: 'sine',
      startFreq: 2520 * j,
      endFreq: 1850 * j,
      startTime: now + 0.015,
      duration: 0.12,
      peakGain: 0.055,
      attack: 0.005,
    });
  };

  const playWeaponAttack = (weaponId: string, comboStep = 0, flowCount = 0): void => {
    withAudio((audioCtx, bus, now) => {
      const cMul = comboPitchMultiplier(comboStep);
      const j = pitchJitter(0.06) * cMul;
      switch (weaponId) {
        case 'sword':
          playSwordWhoosh(audioCtx, bus, now, cMul);
          break;

        case 'dagger':
          // Quick razor-sharp tanto snap
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.085,
            peakGain: 0.26,
            attack: 0.004,
            filterType: 'highpass',
            startFreq: 2100 * j,
            endFreq: 4800 * j,
            q: 1.2,
          });
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 2650 * j,
            endFreq: 1650 * j,
            startTime: now,
            duration: 0.07,
            peakGain: 0.11,
            attack: 0.003,
            detune: detuneJitter(16),
          });
          break;

        case 'spear':
          // Long-reach piercing thrust
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.18,
            peakGain: 0.24,
            attack: 0.012,
            filterType: 'bandpass',
            startFreq: 480 * j,
            endFreq: 2100 * j,
            q: 2.2,
          });
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: 340 * j,
            endFreq: 160 * j,
            startTime: now,
            duration: 0.14,
            peakGain: 0.14,
            attack: 0.006,
          });
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 1420 * j,
            endFreq: 980 * j,
            startTime: now + 0.02,
            duration: 0.1,
            peakGain: 0.08,
            attack: 0.005,
            detune: detuneJitter(12),
          });
          break;

        case 'axe':
          // Heavy visceral cleave: sub-body + low-mid wind + blade-edge whistle
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: 96 * j,
            endFreq: 40 * j,
            startTime: now,
            duration: 0.26,
            peakGain: 0.28,
            attack: 0.01,
          });
          playNoise(audioCtx, bus, {
            buffer: rumbleNoise ?? whiteNoise,
            startTime: now,
            duration: 0.3,
            peakGain: 0.34,
            attack: 0.024,
            filterType: 'bandpass',
            startFreq: 260 * j,
            endFreq: 680 * j,
            q: 1.1,
          });
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 145 * j,
            endFreq: 52 * j,
            startTime: now,
            duration: 0.26,
            peakGain: 0.18,
            attack: 0.015,
            filterType: 'lowpass',
            filterStartFreq: 550 * j,
            filterEndFreq: 160,
          });
          // Heavy blade-edge whistle
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.02,
            duration: 0.18,
            peakGain: 0.15,
            attack: 0.015,
            filterType: 'bandpass',
            startFreq: 1380 * j,
            endFreq: 720 * j,
            q: 2.6,
          });
          break;

        case 'bow':
          // Taut bowstring twang + arrow whistle
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 245 * j,
            endFreq: 138 * j,
            startTime: now,
            duration: 0.22,
            peakGain: 0.24,
            attack: 0.003,
            detune: detuneJitter(12),
          });
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 490 * j,
            endFreq: 276 * j,
            startTime: now,
            duration: 0.16,
            peakGain: 0.09,
            attack: 0.003,
            filterType: 'bandpass',
            filterStartFreq: 800 * j,
            filterEndFreq: 420 * j,
          });
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.02,
            duration: 0.13,
            peakGain: 0.18,
            attack: 0.008,
            filterType: 'highpass',
            startFreq: 2000 * j,
            endFreq: 3800 * j,
          });
          break;

        case 'crossbow':
          // Crisp bandpass-filtered metallic latch snap + noise transient + bolt zip
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.028,
            peakGain: 0.24,
            attack: 0.001,
            filterType: 'bandpass',
            startFreq: 2600 * j,
            endFreq: 1100 * j,
            q: 2.4,
          });
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 1020 * j,
            endFreq: 240 * j,
            startTime: now,
            duration: 0.038,
            peakGain: 0.17,
            attack: 0.001,
            filterType: 'bandpass',
            filterStartFreq: 2200 * j,
            filterEndFreq: 850,
            filterQ: 2.2,
          });
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 460 * j,
            endFreq: 190 * j,
            startTime: now + 0.008,
            duration: 0.085,
            peakGain: 0.16,
            attack: 0.002,
          });
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.01,
            duration: 0.1,
            peakGain: 0.22,
            attack: 0.003,
            filterType: 'bandpass',
            startFreq: 2600 * j,
            endFreq: 4600 * j,
            q: 2.0,
          });
          break;

        case 'grenade':
          // Metallic pin ring harmonics + spring-lever snap + lob whoosh
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: 3150 * j,
            endFreq: 2820 * j,
            startTime: now,
            duration: 0.055,
            peakGain: 0.11,
            attack: 0.002,
          });
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 4720 * j,
            endFreq: 4180 * j,
            startTime: now + 0.003,
            duration: 0.045,
            peakGain: 0.065,
            attack: 0.002,
          });
          // Spring-lever spoon snap
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.016,
            duration: 0.025,
            peakGain: 0.18,
            attack: 0.001,
            filterType: 'bandpass',
            startFreq: 1900 * j,
            endFreq: 900,
            q: 2.6,
          });
          // Arm lob whoosh
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.032,
            duration: 0.2,
            peakGain: 0.24,
            attack: 0.02,
            filterType: 'bandpass',
            startFreq: 420 * j,
            endFreq: 980 * j,
            q: 1.4,
          });
          break;

        case 'grenade_launcher':
          // Iconic hollow pneumatic "THOOMP!" + filtered breech clack
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: 185 * j,
            endFreq: 46 * j,
            startTime: now,
            duration: 0.22,
            peakGain: 0.44,
            attack: 0.004,
          });
          playNoise(audioCtx, bus, {
            buffer: rumbleNoise ?? whiteNoise,
            startTime: now,
            duration: 0.16,
            peakGain: 0.28,
            attack: 0.004,
            filterType: 'lowpass',
            startFreq: 900 * j,
            endFreq: 180,
          });
          // Filtered metallic breech clack transient (no raw square)
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.026,
            peakGain: 0.2,
            attack: 0.001,
            filterType: 'bandpass',
            startFreq: 1450 * j,
            endFreq: 620,
            q: 2.2,
          });
          playTone(audioCtx, bus, {
            type: 'triangle',
            startFreq: 680 * j,
            endFreq: 260 * j,
            startTime: now,
            duration: 0.034,
            peakGain: 0.12,
            attack: 0.001,
            filterType: 'bandpass',
            filterStartFreq: 1100 * j,
            filterEndFreq: 420,
            filterQ: 2.0,
          });
          break;

        case 'trident':
          // Regal trident: low-mid haft body + sweeping whoosh + 3-prong triad + crystalline shimmer
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: 220 * j,
            endFreq: 110 * j,
            startTime: now,
            duration: 0.18,
            peakGain: 0.2,
            attack: 0.008,
          });
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.24,
            peakGain: 0.22,
            attack: 0.015,
            filterType: 'bandpass',
            startFreq: 520 * j,
            endFreq: 2500 * j,
            q: 1.8,
          });
          [880, 1318.5, 1760].forEach((freq, idx) => {
            playTone(audioCtx, bus, {
              type: 'sine',
              startFreq: freq * j,
              endFreq: freq * 1.02 * j,
              startTime: now + idx * 0.018,
              duration: 0.26,
              peakGain: 0.095 - idx * 0.018,
              attack: 0.006,
              detune: detuneJitter(10),
            });
          });
          // Crystalline shimmer wash
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.02,
            duration: 0.26,
            peakGain: 0.1,
            attack: 0.015,
            filterType: 'highpass',
            startFreq: 3400 * j,
            endFreq: 5200 * j,
          });
          break;

        case 'shurikens': {
          // Rapid triple shuriken barrage: zip-zip-zip! Randomized base pitch + per-star spread
          const baseJ = pitchJitter(0.07);
          const step = 0.056 + Math.random() * 0.016;
          [0, 1, 2].forEach((idx) => {
            const starJ = baseJ * pitchJitter(0.05);
            const t = now + idx * step;
            playNoise(audioCtx, bus, {
              buffer: whiteNoise,
              startTime: t,
              duration: 0.075,
              peakGain: 0.22,
              attack: 0.004,
              filterType: 'bandpass',
              startFreq: (2400 + idx * 240) * starJ,
              endFreq: (4800 + idx * 200) * starJ,
              q: 3.0,
            });
            playTone(audioCtx, bus, {
              type: 'triangle',
              startFreq: (2200 + idx * 170) * starJ,
              endFreq: (1350 + idx * 110) * starJ,
              startTime: t,
              duration: 0.06,
              peakGain: 0.11,
              attack: 0.002,
              detune: detuneJitter(18),
            });
          });
          break;
        }

        default:
          playSwordWhoosh(audioCtx, bus, now, cMul);
          break;
      }

      // 3rd-hit Combo Finisher: punchy taiko sub-thump + bright steel harmonic accent
      if (comboStep >= 2) {
        playTaikoHit(audioCtx, bus, now, 0.72);
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: 1975.53 * pitchJitter(0.03),
          endFreq: 1480,
          startTime: now + 0.008,
          duration: 0.14,
          peakGain: 0.08,
          attack: 0.003,
        });
      }

      // Flow x3 / x5 / x8+ koto harmonic shimmer overlay
      if (flowCount >= 3) {
        playKotoShimmer(audioCtx, bus, now + 0.01, flowCount);
      }
    }, 'weapon_attack');
  };

  const playDash = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.06);
      // Crisp wind-burst sweep
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.15,
        peakGain: 0.24,
        attack: 0.01,
        filterType: 'bandpass',
        startFreq: 520 * j,
        endFreq: 1950 * j,
        q: 1.5,
      });
      // Hakama cloth snap transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.008,
        duration: 0.05,
        peakGain: 0.18,
        attack: 0.003,
        filterType: 'highpass',
        startFreq: 1800 * j,
        endFreq: 3400 * j,
      });
      // Subtle grounded footwork push
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 145 * j,
        endFreq: 64 * j,
        startTime: now,
        duration: 0.075,
        peakGain: 0.16,
        attack: 0.004,
      });
    }, 'dash');
  };

  const playDashStrike = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Iaijutsu scabbard flash-draw zip
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.11,
        peakGain: 0.28,
        attack: 0.004,
        filterType: 'highpass',
        startFreq: 2800 * j,
        endFreq: 5600 * j,
      });
      // Rising steel-draw gleam
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 1850 * j,
        endFreq: 3150 * j,
        startTime: now,
        duration: 0.12,
        peakGain: 0.12,
        attack: 0.003,
      });
      // Piercing wind-cut lunge body
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.015,
        duration: 0.19,
        peakGain: 0.28,
        attack: 0.01,
        filterType: 'bandpass',
        startFreq: 620 * j,
        endFreq: 2600 * j,
        q: 1.8,
      });
      // Snappy sub-lunge push
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 165 * j,
        endFreq: 50 * j,
        startTime: now,
        duration: 0.14,
        peakGain: 0.3,
        attack: 0.003,
      });
    }, 'dash_strike');
  };

  const playWeaponClash = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Crisp spark-burst metallic transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.065,
        peakGain: 0.3,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 3600 * j,
        endFreq: 1400 * j,
        q: 2.2,
      });
      // Cast-steel blade clash inharmonic ringing partials with detuned shimmer
      [1480, 2320, 3490, 4660].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          startFreq: freq * j,
          endFreq: freq * 0.96 * j,
          startTime: now,
          duration: 0.34 - idx * 0.04,
          peakGain: 0.16 / (1 + idx * 0.38),
          attack: 0.002,
          detune: (idx % 2 === 0 ? -9 : 11) + detuneJitter(8),
        });
      });
      // Weighty steel-rebound sub bounce
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 175 * j,
        endFreq: 68 * j,
        startTime: now,
        duration: 0.14,
        peakGain: 0.28,
        attack: 0.003,
      });
    }, 'weapon_clash');
  };

  const playClashGrind = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Tense 0.32s steel-on-steel spark grind
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.32,
        peakGain: 0.24,
        attack: 0.012,
        filterType: 'bandpass',
        startFreq: 2400 * j,
        endFreq: 4400 * j,
        q: 3.2,
      });
      // Detuned metallic scrape harmonics
      [1620, 1695, 2940].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 2 ? 'sine' : 'triangle',
          startFreq: freq * j,
          endFreq: freq * 1.08 * j,
          startTime: now,
          duration: 0.3,
          peakGain: 0.09 / (1 + idx * 0.3),
          attack: 0.015,
          detune: detuneJitter(16),
        });
      });
    }, 'clash_grind');
  };

  const playPerfectParry = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Razor-sharp steel-stop transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.045,
        peakGain: 0.3,
        attack: 0.001,
        filterType: 'highpass',
        startFreq: 2800,
        endFreq: 5600,
      });
      // Deep freeze-frame sub-hit punch
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 138,
        endFreq: 34,
        startTime: now,
        duration: 0.34,
        peakGain: 0.5,
        attack: 0.003,
      });
      // Soaring radiant samurai parry bell chord (A5 - E6 - A6 - B6)
      [880, 1318.51, 1760, 1975.53].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.01,
          startTime: now + idx * 0.014,
          duration: 0.62 - idx * 0.05,
          peakGain: 0.17 / (1 + idx * 0.25),
          attack: 0.004,
          detune: idx % 2 === 0 ? -5 : 6,
        });
      });
      // Airy golden time-freeze shimmer tail
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.015,
        duration: 0.42,
        peakGain: 0.14,
        attack: 0.012,
        filterType: 'bandpass',
        startFreq: 2400,
        endFreq: 5200,
        q: 1.8,
      });
    });
  };

  const playParryRiposte = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Massive cinematic counter-slash sub-slam
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 148,
        endFreq: 30,
        startTime: now,
        duration: 0.36,
        peakGain: 0.54,
        attack: 0.003,
      });
      // Razor anime counter-cleave sweep
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.22,
        peakGain: 0.34,
        attack: 0.006,
        filterType: 'bandpass',
        startFreq: 950,
        endFreq: 4200,
        q: 1.6,
      });
      // Radiant golden harmonic flash chord (D6 - A6 - D7)
      [1174.66, 1760.0, 2349.32].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.012,
          startTime: now + idx * 0.014,
          duration: 0.52 - idx * 0.06,
          peakGain: 0.16 / (1 + idx * 0.3),
          attack: 0.003,
        });
      });
    });
  };

  const playHeavyCharge = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Rising dark resonant blade energy hum
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 112 * j,
        endFreq: 256 * j,
        startTime: now,
        duration: 0.38,
        peakGain: 0.18,
        attack: 0.06,
        filterType: 'lowpass',
        filterStartFreq: 280,
        filterEndFreq: 1650,
        filterQ: 2.6,
      });
      // Steel tension harmonic gleam
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 440 * j,
        endFreq: 880 * j,
        startTime: now + 0.04,
        duration: 0.34,
        peakGain: 0.09,
        attack: 0.08,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.34,
        peakGain: 0.11,
        attack: 0.08,
        filterType: 'bandpass',
        startFreq: 600 * j,
        endFreq: 2400 * j,
        q: 2.4,
      });
    }, 'heavy_charge');
  };

  const playGuardBlock = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.06);
      // Tight damped steel-on-steel thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 190 * j,
        endFreq: 74 * j,
        startTime: now,
        duration: 0.1,
        peakGain: 0.32,
        attack: 0.002,
      });
      // Short damped blade-guard clang
      [690, 1140].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq * j,
          endFreq: freq * 0.91 * j,
          startTime: now,
          duration: 0.11,
          peakGain: idx === 0 ? 0.16 : 0.1,
          attack: 0.002,
          detune: detuneJitter(14),
        });
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.045,
        peakGain: 0.18,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 1900 * j,
        endFreq: 750 * j,
        q: 1.8,
      });
    }, 'guard_block');
  };

  const playGuardBreak = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Sharp armor/guard fracture crackle
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.09,
        peakGain: 0.38,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 2800,
        endFreq: 650,
        q: 1.3,
      });
      // Heavy shattering sub impact
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 145,
        endFreq: 30,
        startTime: now,
        duration: 0.36,
        peakGain: 0.52,
        attack: 0.003,
      });
      // Descending armor-break crunch
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 340,
        endFreq: 68,
        startTime: now,
        duration: 0.28,
        peakGain: 0.22,
        attack: 0.004,
        filterType: 'lowpass',
        filterStartFreq: 1400,
        filterEndFreq: 220,
        filterQ: 1.8,
      });
      // High metallic shatter shards
      [1240, 1890, 2720].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq,
          endFreq: freq * 0.72,
          startTime: now + idx * 0.022,
          duration: 0.22,
          peakGain: 0.12 / (1 + idx * 0.3),
          attack: 0.002,
        });
      });
    });
  };

  const playFlowUp = (comboCount = 2): void => {
    withAudio((audioCtx, bus, now) => {
      // Pentatonic Yo-scale climb scaled by comboCount (2x, 3x, 4x, 5x+)
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const stepIdx = Math.max(0, Math.min(scale.length - 2, Math.floor(comboCount) - 2));
      const root = scale[stepIdx];
      const fifth = scale[Math.min(scale.length - 1, stepIdx + 1)];

      [root, fifth, root * 2].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx < 2 ? 'sine' : 'triangle',
          startFreq: freq,
          endFreq: freq * 1.012,
          startTime: now + idx * 0.035,
          duration: 0.28 - idx * 0.03,
          peakGain: 0.14 / (1 + idx * 0.28),
          attack: 0.004,
        });
      });
    }, 'flow_up');
  };

  const playBossIntroRoar = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Ground-shaking deep sub-earth tremor
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 64,
        endFreq: 30,
        startTime: now,
        duration: 1.28,
        peakGain: 0.42,
        attack: 0.12,
      });
      // Distant ominous taiko arrival thud
      playTaikoHit(audioCtx, bus, now + 0.04, 0.78);
      // Dark war-horn / horagai brass swell (C2 + C#2 tension + G2 fifth)
      [
        { freq: 65.41, detune: -6, gain: 0.16 },
        { freq: 69.3, detune: 5, gain: 0.09 },
        { freq: 98.0, detune: 8, gain: 0.12 },
      ].forEach(({ freq, detune, gain }) => {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq * 0.94,
          endFreq: freq * 1.02,
          startTime: now + 0.06,
          duration: 1.32,
          peakGain: gain,
          attack: 0.16,
          detune,
          filterType: 'lowpass',
          filterStartFreq: 190,
          filterEndFreq: 940,
          filterQ: 2.3,
        });
      });
      // Resonant dark bronze rumble + rolling wind/ash wash
      playBronzeGong(audioCtx, bus, now + 0.08, [82.41, 123.47, 174.61, 261.63], 1.45, 0.14);
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.02,
        duration: 1.3,
        peakGain: 0.28,
        attack: 0.14,
        filterType: 'lowpass',
        startFreq: 520,
        endFreq: 95,
        q: 1.1,
      });
    }, 'boss_intro');
  };

  const playBossRage = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Massive ominous taiko double-slam
      playTaikoHit(audioCtx, bus, now, 0.9);
      playTaikoHit(audioCtx, bus, now + 0.16, 1.0);
      // Dark demonic war-horn swell (D2 + Eb2 ominous tension)
      [73.42, 110.0, 155.56].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq * 0.96,
          endFreq: freq * 1.03,
          startTime: now + 0.08,
          duration: 1.05,
          peakGain: 0.17 / (1 + idx * 0.3),
          attack: 0.09,
          filterType: 'lowpass',
          filterStartFreq: 240,
          filterEndFreq: 1450,
          filterQ: 2.2,
        });
      });
      // Dark volcanic roar + bronze gong rattle
      playBronzeGong(audioCtx, bus, now + 0.16, [98, 146.83, 211, 311], 1.3, 0.15);
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.05,
        duration: 0.95,
        peakGain: 0.32,
        attack: 0.08,
        filterType: 'lowpass',
        startFreq: 900,
        endFreq: 180,
      });
    });
  };

  const playLastHitHeartbeat = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Subtle atmospheric taiko double-heartbeat (lub-dub) + faint tension shimmer
      [0, 0.19].forEach((offset, idx) => {
        const t = now + offset;
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: idx === 0 ? 78 : 68,
          endFreq: 36,
          startTime: t,
          duration: idx === 0 ? 0.16 : 0.22,
          peakGain: idx === 0 ? 0.26 : 0.32,
          attack: 0.008,
        });
      });
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 1480,
        endFreq: 1465,
        startTime: now + 0.02,
        duration: 0.38,
        peakGain: 0.035,
        attack: 0.04,
      });
    }, 'last_hit');
  };

  const playHit = (heavy = false, comboStep = 0, flowCount = 0): void => {
    withAudio((audioCtx, bus, now) => {
      const cMul = comboPitchMultiplier(comboStep);
      const j = pitchJitter(0.06);
      const isHeavy = heavy || comboStep >= 2;
      // Sub impact thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: (isHeavy ? 135 : 155) * j,
        endFreq: (isHeavy ? 34 : 48) * j,
        startTime: now,
        duration: isHeavy ? 0.24 : 0.13,
        peakGain: isHeavy ? 0.48 : 0.34,
        attack: 0.003,
      });

      // Crisp armor clang partials lifted by combo crescendo
      const partials = isHeavy ? [640, 1080, 1620] : [940, 1480];
      partials.forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq * j * cMul,
          endFreq: freq * 0.86 * j * cMul,
          startTime: now,
          duration: isHeavy ? 0.19 : 0.1,
          peakGain: (isHeavy ? 0.16 : 0.12) / (1 + idx * 0.4),
          attack: 0.002,
          detune: detuneJitter(15),
        });
      });

      // Impact crunch noise
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: isHeavy ? 0.16 : 0.08,
        peakGain: isHeavy ? 0.32 : 0.2,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: (isHeavy ? 1200 : 1800) * j,
        endFreq: 380 * j,
        q: 1.2,
      });

      // Combo Finisher taiko accent & Flow koto shimmer
      if (comboStep >= 2) {
        playTaikoHit(audioCtx, bus, now, 0.78);
      }
      if (flowCount >= 3) {
        playKotoShimmer(audioCtx, bus, now + 0.015, flowCount);
      }
    }, 'hit');
  };

  const playExplosion = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Initial sharp blast crack
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.08,
        peakGain: 0.4,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 1800 * j,
        endFreq: 320 * j,
        q: 0.9,
      });

      // Deep sub shockwave drop
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 112 * j,
        endFreq: 26 * j,
        startTime: now,
        duration: 0.55,
        peakGain: 0.55,
        attack: 0.005,
      });

      // Rolling filtered explosion rumble
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.01,
        duration: 0.78,
        peakGain: 0.48,
        attack: 0.012,
        filterType: 'lowpass',
        startFreq: 720 * j,
        endFreq: 85,
        q: 0.8,
      });
    }, 'explosion');
  };

  const playSpecialCast = (abilityId: string): void => {
    withAudio((audioCtx, bus, now) => {
      switch (abilityId) {
        case 'lava_rise':
          // Rising tectonic magma rumble + volcanic crackle pops
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 46,
            endFreq: 128,
            startTime: now,
            duration: 0.82,
            peakGain: 0.28,
            attack: 0.12,
            filterType: 'lowpass',
            filterStartFreq: 140,
            filterEndFreq: 620,
            filterQ: 2.2,
          });
          playNoise(audioCtx, bus, {
            buffer: rumbleNoise ?? whiteNoise,
            startTime: now,
            duration: 0.9,
            peakGain: 0.42,
            attack: 0.15,
            filterType: 'bandpass',
            startFreq: 160,
            endFreq: 980,
            q: 1.4,
          });
          // Molten lava crackle bursts
          [0.08, 0.22, 0.39, 0.56].forEach((offset, idx) => {
            playNoise(audioCtx, bus, {
              buffer: whiteNoise,
              startTime: now + offset,
              duration: 0.045,
              peakGain: 0.14,
              attack: 0.002,
              filterType: 'bandpass',
              startFreq: 1900 + idx * 320,
              endFreq: 750,
              q: 2.6,
            });
          });
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.18,
            duration: 0.55,
            peakGain: 0.16,
            attack: 0.08,
            filterType: 'highpass',
            startFreq: 1800,
            endFreq: 3200,
          });
          break;

        case 'gold_shot':
          // Shimmering harmonic golden energy beam + crystalline rail crackle
          [523.25, 783.99, 1046.5, 1567.98].forEach((freq, idx) => {
            playTone(audioCtx, bus, {
              type: idx % 2 === 0 ? 'sine' : 'triangle',
              startFreq: freq * 0.92,
              endFreq: freq * 1.12,
              startTime: now + idx * 0.03,
              duration: 0.72,
              peakGain: 0.14 / (1 + idx * 0.25),
              attack: 0.04,
            });
          });
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 440,
            endFreq: 880,
            startTime: now + 0.05,
            duration: 0.65,
            peakGain: 0.16,
            attack: 0.05,
            filterType: 'bandpass',
            filterStartFreq: 900,
            filterEndFreq: 3600,
            filterQ: 2.5,
          });
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now + 0.06,
            duration: 0.45,
            peakGain: 0.13,
            attack: 0.02,
            filterType: 'highpass',
            startFreq: 3200,
            endFreq: 5600,
          });
          break;

        case 'air_burn':
          // Roaring wind-fire vortex sweep + firestorm whip crackles
          playNoise(audioCtx, bus, {
            buffer: whiteNoise,
            startTime: now,
            duration: 0.85,
            peakGain: 0.36,
            attack: 0.08,
            filterType: 'bandpass',
            startFreq: 380,
            endFreq: 2400,
            q: 2.0,
          });
          playNoise(audioCtx, bus, {
            buffer: rumbleNoise ?? whiteNoise,
            startTime: now + 0.04,
            duration: 0.78,
            peakGain: 0.28,
            attack: 0.06,
            filterType: 'lowpass',
            startFreq: 950,
            endFreq: 240,
          });
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 260,
            endFreq: 680,
            startTime: now,
            duration: 0.65,
            peakGain: 0.12,
            attack: 0.08,
            filterType: 'bandpass',
            filterStartFreq: 500,
            filterEndFreq: 1800,
            filterQ: 3.0,
          });
          [0.12, 0.3, 0.5].forEach((offset) => {
            playNoise(audioCtx, bus, {
              buffer: whiteNoise,
              startTime: now + offset,
              duration: 0.08,
              peakGain: 0.16,
              attack: 0.008,
              filterType: 'bandpass',
              startFreq: 1400,
              endFreq: 3600,
              q: 2.4,
            });
          });
          break;

        default:
          // Generic dramatic energy surge fallback
          playTone(audioCtx, bus, {
            type: 'sawtooth',
            startFreq: 220,
            endFreq: 660,
            startTime: now,
            duration: 0.55,
            peakGain: 0.2,
            attack: 0.05,
            filterType: 'lowpass',
            filterStartFreq: 600,
            filterEndFreq: 2400,
          });
          break;
      }
    });
  };

  const playSpecialTelegraph = (abilityId: string): void => {
    withAudio((audioCtx, bus, now) => {
      if (abilityId === 'lava_rise') {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: 42,
          endFreq: 88,
          startTime: now,
          duration: 0.65,
          peakGain: 0.2,
          attack: 0.1,
          filterType: 'lowpass',
          filterStartFreq: 120,
          filterEndFreq: 420,
          filterQ: 2.0,
        });
        playNoise(audioCtx, bus, {
          buffer: rumbleNoise ?? whiteNoise,
          startTime: now,
          duration: 0.6,
          peakGain: 0.22,
          attack: 0.1,
          filterType: 'lowpass',
          startFreq: 220,
          endFreq: 680,
        });
      } else if (abilityId === 'gold_shot') {
        // Rising crystalline rail charge hum
        [440, 659.25, 880].forEach((freq, idx) => {
          playTone(audioCtx, bus, {
            type: 'sine',
            startFreq: freq * 0.75,
            endFreq: freq * 1.15,
            startTime: now + idx * 0.04,
            duration: 0.62,
            peakGain: 0.1 / (1 + idx * 0.25),
            attack: 0.12,
          });
        });
      } else {
        // Air Burn: gathering wind-fire swirl
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: now,
          duration: 0.64,
          peakGain: 0.22,
          attack: 0.12,
          filterType: 'bandpass',
          startFreq: 320,
          endFreq: 1950,
          q: 2.8,
        });
      }
    });
  };

  const playSpecialResolve = (abilityId: string): void => {
    playSpecialCast(abilityId);
    withAudio((audioCtx, bus, now) => {
      // Heavy detonation sub-punch layered with elemental cast
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: abilityId === 'gold_shot' ? 148 : 110,
        endFreq: 28,
        startTime: now,
        duration: 0.42,
        peakGain: 0.44,
        attack: 0.004,
      });
    });
  };

  const playGoldBeamCorridor = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Piercing rail-cannon crack transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.09,
        peakGain: 0.34,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 3200,
        endFreq: 5800,
        q: 1.8,
      });
      // Sub-recoil cannon punch
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 146,
        endFreq: 34,
        startTime: now,
        duration: 0.36,
        peakGain: 0.46,
        attack: 0.003,
      });
      // Sweeping golden energy rail beam
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 660,
        endFreq: 1760,
        startTime: now + 0.01,
        duration: 0.56,
        peakGain: 0.15,
        attack: 0.012,
        filterType: 'bandpass',
        filterStartFreq: 1200,
        filterEndFreq: 4200,
        filterQ: 2.6,
      });
      // Radiant golden harmonic shimmer triad (C6 - G6 - C7)
      [1046.5, 1567.98, 2093.0].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.015,
          startTime: now + 0.015 + idx * 0.02,
          duration: 0.6 - idx * 0.06,
          peakGain: 0.13 / (1 + idx * 0.28),
          attack: 0.006,
        });
      });
    }, 'gold_beam');
  };

  const playAirBurnVortex = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Swirling vacuum gale pull
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.42,
        peakGain: 0.3,
        attack: 0.04,
        filterType: 'bandpass',
        startFreq: 260,
        endFreq: 1650,
        q: 2.8,
      });
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 185,
        endFreq: 540,
        startTime: now,
        duration: 0.38,
        peakGain: 0.12,
        attack: 0.04,
        filterType: 'bandpass',
        filterStartFreq: 420,
        filterEndFreq: 1550,
        filterQ: 3.0,
      });
      // Searing outward firestorm burst
      const burstTime = now + 0.24;
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 112,
        endFreq: 30,
        startTime: burstTime,
        duration: 0.38,
        peakGain: 0.44,
        attack: 0.004,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: burstTime,
        duration: 0.48,
        peakGain: 0.34,
        attack: 0.01,
        filterType: 'bandpass',
        startFreq: 1750,
        endFreq: 4100,
        q: 1.6,
      });
    }, 'air_vortex');
  };

  const playBossShockwaveRing = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Ominous obsidian war-taiko slam
      playTaikoHit(audioCtx, bus, now, 0.95);
      // Expanding deep sub-wave boom
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 96,
        endFreq: 24,
        startTime: now,
        duration: 0.62,
        peakGain: 0.54,
        attack: 0.004,
      });
      // Dark resonant obsidian drone sweep
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 73.42,
        endFreq: 55.0,
        startTime: now + 0.02,
        duration: 0.65,
        peakGain: 0.16,
        attack: 0.02,
        filterType: 'lowpass',
        filterStartFreq: 420,
        filterEndFreq: 130,
        filterQ: 2.0,
      });
      // Rolling expanding shockwave rumble
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.01,
        duration: 0.68,
        peakGain: 0.36,
        attack: 0.012,
        filterType: 'lowpass',
        startFreq: 640,
        endFreq: 90,
        q: 1.0,
      });
    }, 'boss_ring');
  };

  const playSpecialWarning = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Urgent samurai danger cue: dark filtered brass/taiko tension double-pulse + metallic war-bell ring
      [0, 0.19].forEach((offset, idx) => {
        const t = now + offset;
        const lift = idx === 0 ? 1 : 1.09;

        // Tense taiko rim pulse
        playTaikoHit(audioCtx, bus, t, 0.58 + idx * 0.12);

        // Dark filtered war-horn brass swell
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: 146.83 * lift,
          endFreq: 138.59 * lift,
          startTime: t,
          duration: 0.17,
          peakGain: 0.17,
          attack: 0.012,
          filterType: 'lowpass',
          filterStartFreq: 340,
          filterEndFreq: 1350,
          filterQ: 2.0,
        });

        // Metallic samurai danger bell ring (tense diminished/tritone overtone pair)
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: 587.33 * lift,
          endFreq: 575 * lift,
          startTime: t,
          duration: 0.18,
          peakGain: 0.11,
          attack: 0.004,
          filterType: 'bandpass',
          filterStartFreq: 1200,
          filterEndFreq: 750,
          filterQ: 1.8,
        });
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: 830.61 * lift,
          endFreq: 815 * lift,
          startTime: t + 0.004,
          duration: 0.16,
          peakGain: 0.08,
          attack: 0.004,
        });
      });
    });
  };

  const playPotionDrink = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Double liquid gulp + bandpass bubble pops
      [0, 0.075].forEach((offset, idx) => {
        const t = now + offset;
        const base = (idx === 0 ? 260 : 320) * j;
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: base,
          endFreq: base * 2.08,
          startTime: t,
          duration: 0.068,
          peakGain: 0.22,
          attack: 0.005,
        });
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: t + 0.012,
          duration: 0.045,
          peakGain: 0.14,
          attack: 0.004,
          filterType: 'bandpass',
          startFreq: (720 + idx * 240) * j,
          endFreq: (1550 + idx * 260) * j,
          q: 3.4,
        });
      });

      // Subtle arcane resistance shield hum
      [329.63, 493.88].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq,
          endFreq: freq * 1.01,
          startTime: now + 0.11,
          duration: 0.26,
          peakGain: idx === 0 ? 0.09 : 0.06,
          attack: 0.03,
          filterType: 'lowpass',
          filterStartFreq: 900,
          filterEndFreq: 1600,
        });
      });
    });
  };

  const playPotionCounter = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Crisp parry-lock transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.035,
        peakGain: 0.2,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 2600,
        endFreq: 4800,
        q: 2.2,
      });

      // Crystalline parry shield chime (E5 - B5 - E6 - F#6) with gentle shimmer
      [659.25, 987.77, 1318.51, 1479.98].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.008,
          startTime: now + idx * 0.018,
          duration: 0.45,
          peakGain: 0.15 / (1 + idx * 0.2),
          attack: 0.005,
          detune: idx % 2 === 0 ? -4 : 5,
        });
      });

      // Shimmering barrier burst
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.01,
        duration: 0.34,
        peakGain: 0.17,
        attack: 0.01,
        filterType: 'highpass',
        startFreq: 1900,
        endFreq: 4800,
      });
    });
  };

  const playKO = (): void => {
    withAudio((audioCtx, bus, now) => {
      lastKoAt = now;

      // Crisp mallet/impact strike transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.05,
        peakGain: 0.32,
        attack: 0.001,
        filterType: 'bandpass',
        startFreq: 2200,
        endFreq: 700,
        q: 1.6,
      });

      // Dramatic 0.8s hit-stop / slow-mo sub-bass dive
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 115,
        endFreq: 24,
        startTime: now,
        duration: 0.72,
        peakGain: 0.56,
        attack: 0.004,
      });

      // Slow-mo time-dilation downward filter sweep
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.02,
        duration: 0.75,
        peakGain: 0.28,
        attack: 0.015,
        filterType: 'lowpass',
        startFreq: 1600,
        endFreq: 110,
        q: 1.4,
      });

      // Deep cast-bronze dojo gong partials with detuned beating shimmer
      playBronzeGong(audioCtx, bus, now + 0.03, [110, 165, 233.08, 349.23, 493.88], 1.55, 0.19);

      // Bronze crash shimmer
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.03,
        duration: 0.88,
        peakGain: 0.18,
        attack: 0.008,
        filterType: 'bandpass',
        startFreq: 1650,
        endFreq: 520,
        q: 1.0,
      });
    });
  };

  const playKoGroundThud = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Heavy weighted armor-on-turf impact
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 92 * j,
        endFreq: 28 * j,
        startTime: now,
        duration: 0.26,
        peakGain: 0.44,
        attack: 0.004,
      });
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now,
        duration: 0.22,
        peakGain: 0.3,
        attack: 0.005,
        filterType: 'lowpass',
        startFreq: 480 * j,
        endFreq: 110,
      });
      // Armor plate rattle + secondary settle bounce
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 520 * j,
        endFreq: 310 * j,
        startTime: now + 0.01,
        duration: 0.09,
        peakGain: 0.11,
        attack: 0.003,
      });
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 72 * j,
        endFreq: 32 * j,
        startTime: now + 0.16,
        duration: 0.15,
        peakGain: 0.22,
        attack: 0.005,
      });
    }, 'ko_thud');
  };

  const playSpiritOrbSpawn = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Ethereal golden-vermilion shrine bell + rising harmonic shimmer
      [587.33, 880.0, 1174.66].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.006,
          startTime: now + idx * 0.055,
          duration: 0.62 - idx * 0.06,
          peakGain: 0.13 / (1 + idx * 0.25),
          attack: 0.012,
          detune: idx === 1 ? 5 : -4,
        });
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.02,
        duration: 0.45,
        peakGain: 0.1,
        attack: 0.05,
        filterType: 'highpass',
        startFreq: 2200,
        endFreq: 4400,
      });
    }, 'spirit_spawn');
  };

  const playSpiritOrbPickup = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Warm ascending spirit-energy sub swell
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 146.83,
        endFreq: 293.66,
        startTime: now,
        duration: 0.34,
        peakGain: 0.26,
        attack: 0.02,
      });
      // Radiant Yo-pentatonic absorption chimes (D5 - A5 - D6 - A6)
      [587.33, 880.0, 1174.66, 1760.0].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.012,
          startTime: now + idx * 0.032,
          duration: 0.42 - idx * 0.04,
          peakGain: 0.15 / (1 + idx * 0.22),
          attack: 0.004,
        });
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.02,
        duration: 0.28,
        peakGain: 0.12,
        attack: 0.01,
        filterType: 'bandpass',
        startFreq: 2600,
        endFreq: 5200,
        q: 1.8,
      });
    }, 'spirit_pickup');
  };

  const playSpiritSurge = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Deep heroic sub-lift
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 146.83,
        endFreq: 220.0,
        startTime: now,
        duration: 0.55,
        peakGain: 0.3,
        attack: 0.03,
      });
      // Warm soaring brass fifth swell (D4 + A4)
      [293.66, 440.0].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq * 0.98,
          endFreq: freq * 1.005,
          startTime: now + 0.02,
          duration: 0.72,
          peakGain: idx === 0 ? 0.14 : 0.11,
          attack: 0.05,
          filterType: 'lowpass',
          filterStartFreq: 520,
          filterEndFreq: 2600,
          filterQ: 1.3,
        });
      });
      // Radiant soaring harmonic power chord (D5 - F#5 - A5 - D6)
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.01,
          startTime: now + idx * 0.035,
          duration: 0.68 - idx * 0.05,
          peakGain: 0.14 / (1 + idx * 0.22),
          attack: 0.012,
          detune: idx % 2 === 0 ? -4 : 5,
        });
      });
      // Airy golden aura rush
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.02,
        duration: 0.5,
        peakGain: 0.13,
        attack: 0.04,
        filterType: 'bandpass',
        startFreq: 1800,
        endFreq: 4800,
        q: 1.5,
      });
    }, 'spirit_surge');
  };

  const playMultiKill = (count: number): void => {
    withAudio((audioCtx, bus, now) => {
      const tier = Math.max(2, Math.min(4, Math.round(count)));
      const hitCount = tier; // 2, 3, or 4 escalating taiko strikes
      const step = 0.085;
      for (let i = 0; i < hitCount; i++) {
        playTaikoHit(audioCtx, bus, now + i * step, 0.58 + i * 0.14);
      }

      const climaxTime = now + (hitCount - 1) * step;
      const baseGong = tier >= 4 ? 164.81 : tier === 3 ? 146.83 : 130.81;
      playBronzeGong(
        audioCtx,
        bus,
        climaxTime,
        [baseGong, baseGong * 1.5, baseGong * 2.12, baseGong * 3.0],
        1.2 + tier * 0.12,
        0.16
      );

      // Escalating heroic brass/bell flourish
      const chord =
        tier >= 4
          ? [329.63, 493.88, 659.25, 987.77]
          : tier === 3
            ? [293.66, 440.0, 587.33]
            : [261.63, 392.0, 523.25];
      chord.forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'sawtooth' : 'triangle',
          startFreq: freq,
          endFreq: freq * 1.008,
          startTime: climaxTime + idx * 0.02,
          duration: 0.65 + tier * 0.08,
          peakGain: 0.14 / (1 + idx * 0.25),
          attack: 0.014,
          filterType: idx === 0 ? 'lowpass' : undefined,
          filterStartFreq: 650,
          filterEndFreq: 2400,
        });
      });
    }, 'multi_kill');
  };

  const playEquipClang = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Tight leather/buckle latch transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.032,
        peakGain: 0.18,
        attack: 0.001,
        filterType: 'bandpass',
        startFreq: 1850 * j,
        endFreq: 920 * j,
        q: 2.0,
      });
      // Crisp forged-steel equip ring partials
      [1240, 1860, 2790].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq * j,
          endFreq: freq * 0.985 * j,
          startTime: now + idx * 0.01,
          duration: 0.24 - idx * 0.03,
          peakGain: 0.13 / (1 + idx * 0.35),
          attack: 0.002,
          detune: detuneJitter(8),
        });
      });
      // Subtle grounded armor settle thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 160 * j,
        endFreq: 72 * j,
        startTime: now,
        duration: 0.075,
        peakGain: 0.18,
        attack: 0.002,
      });
    }, 'equip_clang');
  };

  const playPillarImpact = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.07);
      // Dry granite stone clack
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.055,
        peakGain: 0.26,
        attack: 0.001,
        filterType: 'bandpass',
        startFreq: 1650 * j,
        endFreq: 480 * j,
        q: 1.6,
      });
      // Heavy stone mass thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 210 * j,
        endFreq: 78 * j,
        startTime: now,
        duration: 0.09,
        peakGain: 0.24,
        attack: 0.002,
      });
      // Tiny chipped-stone / arrow-tip ricochet ping
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 2180 * j,
        endFreq: 1320 * j,
        startTime: now + 0.004,
        duration: 0.065,
        peakGain: 0.09,
        attack: 0.002,
      });
    }, 'pillar_impact');
  };

  const playWallSlam = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Heavy low sub-earth slam
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 126 * j,
        endFreq: 26 * j,
        startTime: now,
        duration: 0.38,
        peakGain: 0.52,
        attack: 0.003,
      });
      // Visceral granite stone crunch
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now,
        duration: 0.22,
        peakGain: 0.42,
        attack: 0.003,
        filterType: 'bandpass',
        startFreq: 1480 * j,
        endFreq: 260 * j,
        q: 1.2,
      });
      // Shattering stone-rubble crackle tail
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.018,
        duration: 0.14,
        peakGain: 0.24,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 2500 * j,
        endFreq: 850 * j,
        q: 1.8,
      });
      // Damped armor-on-stone resonance
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 380 * j,
        endFreq: 145 * j,
        startTime: now,
        duration: 0.16,
        peakGain: 0.18,
        attack: 0.003,
      });
    }, 'wall_slam');
  };

  const playZenOverdrive = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Deep grounding taiko ignition pulse
      playTaikoHit(audioCtx, bus, now, 0.85);
      // Resonant rising Yo-pentatonic koto arpeggio (D5 - E5 - A5 - B5 - D6)
      [587.33, 659.25, 880.0, 987.77, 1174.66].forEach((freq, idx) => {
        const t = now + 0.02 + idx * 0.042;
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq,
          endFreq: freq * 1.006,
          startTime: t,
          duration: 0.56 - idx * 0.04,
          peakGain: 0.14 / (1 + idx * 0.14),
          attack: 0.004,
          detune: idx % 2 === 0 ? -4 : 5,
        });
      });
      // Warm harmonic zen swell
      [293.66, 440.0].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.004,
          startTime: now + 0.04,
          duration: 0.85,
          peakGain: idx === 0 ? 0.16 : 0.12,
          attack: 0.08,
        });
      });
      // Luminous wind shimmer
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.04,
        duration: 0.55,
        peakGain: 0.11,
        attack: 0.05,
        filterType: 'highpass',
        startFreq: 2600,
        endFreq: 5200,
      });
    }, 'zen_overdrive');
  };

  const playLastBreath = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Tense double-heartbeat (lub-dub)
      [0, 0.17].forEach((offset, idx) => {
        const t = now + offset;
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: idx === 0 ? 76 : 66,
          endFreq: 34,
          startTime: t,
          duration: idx === 0 ? 0.16 : 0.24,
          peakGain: idx === 0 ? 0.32 : 0.38,
          attack: 0.006,
        });
      });
      // Haunting breathy Shakuhachi pitch-bend sting (A4 -> D5)
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 440.0,
        endFreq: 587.33,
        startTime: now + 0.06,
        duration: 0.62,
        peakGain: 0.16,
        attack: 0.09,
      });
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 880.0,
        endFreq: 1174.66,
        startTime: now + 0.08,
        duration: 0.52,
        peakGain: 0.055,
        attack: 0.1,
        filterType: 'lowpass',
        filterStartFreq: 1800,
        filterEndFreq: 980,
      });
      // Expressive bamboo flute breath air
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.06,
        duration: 0.55,
        peakGain: 0.1,
        attack: 0.08,
        filterType: 'bandpass',
        startFreq: 1100,
        endFreq: 1650,
        q: 3.0,
      });
    }, 'last_breath');
  };

  const playProjectileDeflect = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Razor katana steel-ricochet upward zing!
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 2550 * j,
        endFreq: 3980 * j,
        startTime: now,
        duration: 0.16,
        peakGain: 0.17,
        attack: 0.002,
      });
      // Sparkling parry-deflect bell chime (A6 + E7)
      [1760.0, 2637.02].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq * j,
          endFreq: freq * 1.01 * j,
          startTime: now + idx * 0.014,
          duration: 0.36 - idx * 0.05,
          peakGain: idx === 0 ? 0.14 : 0.09,
          attack: 0.003,
        });
      });
      // Crisp spark snap + snappy rebound sub-pulse
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.05,
        peakGain: 0.24,
        attack: 0.001,
        filterType: 'highpass',
        startFreq: 3200 * j,
        endFreq: 5800 * j,
      });
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 162 * j,
        endFreq: 56 * j,
        startTime: now,
        duration: 0.14,
        peakGain: 0.3,
        attack: 0.003,
      });
    }, 'projectile_deflect');
  };

  const playArmorLightning = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.06);
      // High-voltage plasma arc crackle bursts
      [0, 0.032].forEach((offset, idx) => {
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: now + offset,
          duration: 0.055,
          peakGain: idx === 0 ? 0.34 : 0.22,
          attack: 0.001,
          filterType: 'bandpass',
          startFreq: (3400 + idx * 900) * j,
          endFreq: (6200 - idx * 1400) * j,
          q: 2.8,
        });
      });
      // Crisp thunder snap + sub punch
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 168 * j,
        endFreq: 38 * j,
        startTime: now,
        duration: 0.22,
        peakGain: 0.42,
        attack: 0.002,
      });
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now,
        duration: 0.16,
        peakGain: 0.28,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 1250 * j,
        endFreq: 260 * j,
        q: 1.2,
      });
      // Piercing harmonic electric bolt zing
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 1850 * j,
        endFreq: 3920 * j,
        startTime: now + 0.005,
        duration: 0.18,
        peakGain: 0.15,
        attack: 0.002,
        detune: detuneJitter(14),
      });
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 2775 * j,
        endFreq: 5100 * j,
        startTime: now + 0.012,
        duration: 0.2,
        peakGain: 0.09,
        attack: 0.003,
      });
    }, 'armor_lightning');
  };

  const playFireballLaunch = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.06);
      // Furnace ignition sub-thump
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 132 * j,
        endFreq: 42 * j,
        startTime: now,
        duration: 0.22,
        peakGain: 0.38,
        attack: 0.004,
      });
      // Whooshing fireball flame sweep
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now,
        duration: 0.34,
        peakGain: 0.34,
        attack: 0.014,
        filterType: 'bandpass',
        startFreq: 340 * j,
        endFreq: 1480 * j,
        q: 1.5,
      });
      // Warm roaring furnace body
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 165 * j,
        endFreq: 92 * j,
        startTime: now + 0.008,
        duration: 0.28,
        peakGain: 0.14,
        attack: 0.015,
        filterType: 'lowpass',
        filterStartFreq: 620 * j,
        filterEndFreq: 190 * j,
        filterQ: 1.4,
      });
      // Crackling fire ember bursts
      [0.02, 0.085].forEach((offset, idx) => {
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: now + offset,
          duration: 0.075,
          peakGain: idx === 0 ? 0.2 : 0.14,
          attack: 0.003,
          filterType: 'bandpass',
          startFreq: (2200 + idx * 600) * j,
          endFreq: (4400 - idx * 700) * j,
          q: 2.4,
        });
      });
    }, 'fireball_launch');
  };

  const playBossJumpLaunch = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.05);
      // Ground-kick ignition sub-thump
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 122 * j,
        endFreq: 46 * j,
        startTime: now,
        duration: 0.22,
        peakGain: 0.42,
        attack: 0.003,
      });
      // Explosive upward wind-whoosh lift
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.36,
        peakGain: 0.36,
        attack: 0.014,
        filterType: 'bandpass',
        startFreq: 300 * j,
        endFreq: 2450 * j,
        q: 1.5,
      });
      // Rising flame-jet ignition swell
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 140 * j,
        endFreq: 320 * j,
        startTime: now + 0.01,
        duration: 0.32,
        peakGain: 0.16,
        attack: 0.018,
        filterType: 'lowpass',
        filterStartFreq: 440 * j,
        filterEndFreq: 1500 * j,
        filterQ: 1.8,
      });
      // Flame spark burst
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.02,
        duration: 0.14,
        peakGain: 0.2,
        attack: 0.004,
        filterType: 'bandpass',
        startFreq: 2400 * j,
        endFreq: 4600 * j,
        q: 2.2,
      });
    }, 'boss_jump_launch');
  };

  const playBossJumpSlam = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.04);
      // Heavy war-taiko impact slam
      playTaikoHit(audioCtx, bus, now, 1.0);
      // Meteoric sub-crater drop
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 128 * j,
        endFreq: 22 * j,
        startTime: now,
        duration: 0.62,
        peakGain: 0.56,
        attack: 0.003,
      });
      // Explosive granite/crater crack
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.18,
        peakGain: 0.42,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 1850 * j,
        endFreq: 260 * j,
        q: 1.1,
      });
      // Rolling fiery crater sub-rumble
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.01,
        duration: 0.72,
        peakGain: 0.44,
        attack: 0.01,
        filterType: 'lowpass',
        startFreq: 820 * j,
        endFreq: 95,
        q: 0.9,
      });
      // Searing molten ember spray
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.03,
        duration: 0.28,
        peakGain: 0.18,
        attack: 0.008,
        filterType: 'highpass',
        startFreq: 2600 * j,
        endFreq: 4800 * j,
      });
    }, 'boss_jump_slam');
  };

  const playDungeonGateOpen = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Heavy stone-gate sliding grind
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now,
        duration: 0.65,
        peakGain: 0.34,
        attack: 0.05,
        filterType: 'lowpass',
        startFreq: 420,
        endFreq: 140,
        q: 1.2,
      });
      // Deep ancient stone mechanism groan
      playTone(audioCtx, bus, {
        type: 'sawtooth',
        startFreq: 68,
        endFreq: 52,
        startTime: now,
        duration: 0.58,
        peakGain: 0.15,
        attack: 0.06,
        filterType: 'lowpass',
        filterStartFreq: 240,
        filterEndFreq: 95,
        filterQ: 1.6,
      });
      // Heavy stone latch thud
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 112,
        endFreq: 44,
        startTime: now + 0.04,
        duration: 0.16,
        peakGain: 0.32,
        attack: 0.004,
      });
      // Resonant emerald shrine unlock chime (D5 - A5 - D6 - F#6)
      [587.33, 880.0, 1174.66, 1479.98].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx % 2 === 0 ? 'sine' : 'triangle',
          startFreq: freq,
          endFreq: freq * 1.006,
          startTime: now + 0.18 + idx * 0.055,
          duration: 0.72 - idx * 0.06,
          peakGain: 0.13 / (1 + idx * 0.22),
          attack: 0.01,
          detune: idx % 2 === 0 ? -4 : 5,
        });
      });
    }, 'dungeon_gate');
  };

  const playDungeonAdvance = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Sweeping chamber portal transition whoosh
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.42,
        peakGain: 0.26,
        attack: 0.04,
        filterType: 'bandpass',
        startFreq: 340,
        endFreq: 1950,
        q: 1.8,
      });
      // Grounding ceremonial taiko step
      playTaikoHit(audioCtx, bus, now + 0.03, 0.62);
      // Warm restorative healing pad swell (D4)
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 293.66,
        endFreq: 295.0,
        startTime: now + 0.05,
        duration: 0.78,
        peakGain: 0.16,
        attack: 0.08,
      });
      // Sparkling healing harmonic chord (D5 - F#5 - A5 - D6)
      [587.33, 739.99, 880.0, 1174.66].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: idx === 0 ? 'triangle' : 'sine',
          startFreq: freq,
          endFreq: freq * 1.008,
          startTime: now + 0.08 + idx * 0.045,
          duration: 0.62 - idx * 0.05,
          peakGain: 0.13 / (1 + idx * 0.2),
          attack: 0.012,
        });
      });
    }, 'dungeon_advance');
  };

  const playStormCast = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Immediate sky-splitting war-taiko crack + massive sub-bass thunderclap drop
      playTaikoHit(audioCtx, bus, now, 1.0);
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 118,
        endFreq: 22,
        startTime: now,
        duration: 0.95,
        peakGain: 0.58,
        attack: 0.003,
      });
      // Staggered 4-bolt sky-to-ground electric crackle cascade
      [0, 0.055, 0.115, 0.185].forEach((offset, idx) => {
        const t = now + offset;
        const j = pitchJitter(0.06);
        playNoise(audioCtx, bus, {
          buffer: whiteNoise,
          startTime: t,
          duration: 0.07,
          peakGain: 0.34 - idx * 0.04,
          attack: 0.001,
          filterType: 'bandpass',
          startFreq: (3200 + idx * 550) * j,
          endFreq: (6400 - idx * 600) * j,
          q: 2.8,
        });
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: (1950 + idx * 240) * j,
          endFreq: (4400 - idx * 300) * j,
          startTime: t + 0.004,
          duration: 0.16,
          peakGain: 0.14 - idx * 0.015,
          attack: 0.002,
          detune: detuneJitter(16),
        });
      });
      // Rolling deep thunderclap rumble tail
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.015,
        duration: 1.25,
        peakGain: 0.48,
        attack: 0.015,
        filterType: 'lowpass',
        startFreq: 780,
        endFreq: 75,
        q: 0.9,
      });
      // Howling tempest gale sweep
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.02,
        duration: 0.95,
        peakGain: 0.24,
        attack: 0.05,
        filterType: 'bandpass',
        startFreq: 420,
        endFreq: 2300,
        q: 2.0,
      });
      // Regal storm power-fifth swell (D3 + A3 + D4)
      [146.83, 220.0, 293.66].forEach((freq, idx) => {
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq * 0.98,
          endFreq: freq * 1.006,
          startTime: now + 0.03,
          duration: 0.85,
          peakGain: 0.13 / (1 + idx * 0.28),
          attack: 0.04,
          filterType: 'lowpass',
          filterStartFreq: 420,
          filterEndFreq: 2100,
          filterQ: 1.5,
        });
      });
    }, 'storm_cast');
  };

  const playSmokeBomb = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.06);
      // Hollow ninja smoke-shell pop
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 192 * j,
        endFreq: 56 * j,
        startTime: now,
        duration: 0.13,
        peakGain: 0.42,
        attack: 0.002,
      });
      // Crisp shell-crack transient
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.045,
        peakGain: 0.28,
        attack: 0.001,
        filterType: 'bandpass',
        startFreq: 1650 * j,
        endFreq: 520 * j,
        q: 1.4,
      });
      // Billowing smoke-cloud bandpass hiss decay
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: now + 0.008,
        duration: 0.58,
        peakGain: 0.36,
        attack: 0.012,
        filterType: 'bandpass',
        startFreq: 1280 * j,
        endFreq: 320 * j,
        q: 1.1,
      });
      // Airy ninja vanish whisper tail
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now + 0.014,
        duration: 0.34,
        peakGain: 0.14,
        attack: 0.012,
        filterType: 'highpass',
        startFreq: 2800 * j,
        endFreq: 1250 * j,
      });
    }, 'smoke_bomb');
  };

  const playVictory = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Respect the 0.8s KO hit-stop/slow-mo impact beat before launching the Victory fanfare
      const startAt = Math.max(now, lastKoAt + KO_BEAT_SECONDS);

      // Heroic Japanese Yo-scale pentatonic ascent (D4 -> E4 -> A4 -> B4 -> D5)
      const notes = [293.66, 329.63, 440.0, 493.88, 587.33];
      notes.forEach((freq, idx) => {
        const t = startAt + idx * 0.11;
        const isFinal = idx === notes.length - 1;
        const dur = isFinal ? 0.95 : 0.22;

        // Koto-like plucked harmonic lead
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq,
          startTime: t,
          duration: dur,
          peakGain: isFinal ? 0.22 : 0.17,
          attack: 0.006,
        });
        // Warm filtered brass fifth harmony
        playTone(audioCtx, bus, {
          type: 'sawtooth',
          startFreq: freq * 0.5,
          startTime: t,
          duration: dur,
          peakGain: isFinal ? 0.15 : 0.085,
          attack: 0.018,
          filterType: 'lowpass',
          filterStartFreq: 900,
          filterEndFreq: isFinal ? 2400 : 1100,
          filterQ: 1.1,
        });
      });

      // Celebratory taiko punctuation + bronze shimmer on final D5 chord
      const finalTime = startAt + 0.44;
      playTaikoHit(audioCtx, bus, finalTime, 0.85);
      playTone(audioCtx, bus, {
        type: 'sine',
        startFreq: 880,
        endFreq: 884,
        startTime: finalTime,
        duration: 0.9,
        peakGain: 0.1,
        attack: 0.02,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: finalTime,
        duration: 0.72,
        peakGain: 0.11,
        attack: 0.015,
        filterType: 'bandpass',
        startFreq: 2600,
        endFreq: 1200,
        q: 1.2,
      });
    });
  };

  const playDefeat = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Respect the 0.8s KO hit-stop/slow-mo impact beat before launching the Defeat cadence
      const startAt = Math.max(now, lastKoAt + KO_BEAT_SECONDS);

      // Somber descending cadence (A4 -> F4 -> E4 -> D4 -> A3)
      const notes = [440.0, 349.23, 329.63, 293.66, 220.0];
      notes.forEach((freq, idx) => {
        const t = startAt + idx * 0.15;
        const isFinal = idx === notes.length - 1;
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq,
          endFreq: freq * 0.99,
          startTime: t,
          duration: isFinal ? 0.95 : 0.26,
          peakGain: isFinal ? 0.2 : 0.14,
          attack: 0.02,
          filterType: 'lowpass',
          filterStartFreq: 1100,
          filterEndFreq: 420,
        });
      });

      // True inharmonic cast-bronze gong tail + dark filtered wash
      const gongTime = startAt + 0.6;
      playBronzeGong(audioCtx, bus, gongTime, [110, 162, 229, 341], 1.15, 0.14);
      playNoise(audioCtx, bus, {
        buffer: rumbleNoise ?? whiteNoise,
        startTime: gongTime,
        duration: 0.9,
        peakGain: 0.13,
        attack: 0.04,
        filterType: 'lowpass',
        startFreq: 680,
        endFreq: 180,
      });
    });
  };

  const playUiClick = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.03);
      // Crisp wooden hyoshigi / lacquer tap
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 980 * j,
        endFreq: 620 * j,
        startTime: now,
        duration: 0.048,
        peakGain: 0.26,
        attack: 0.002,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.028,
        peakGain: 0.16,
        attack: 0.001,
        filterType: 'highpass',
        startFreq: 2400 * j,
      });
    }, 'ui_click');
  };

  const playDenied = (): void => {
    withAudio((audioCtx, bus, now) => {
      const j = pitchJitter(0.03);
      // Clear, non-harsh muted wooden double-thud (unaffordable shop / invalid potion / out-of-range special)
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 175 * j,
        endFreq: 112 * j,
        startTime: now,
        duration: 0.075,
        peakGain: 0.24,
        attack: 0.003,
        filterType: 'lowpass',
        filterStartFreq: 520,
        filterEndFreq: 220,
      });
      playTone(audioCtx, bus, {
        type: 'triangle',
        startFreq: 132 * j,
        endFreq: 86 * j,
        startTime: now + 0.07,
        duration: 0.095,
        peakGain: 0.22,
        attack: 0.003,
        filterType: 'lowpass',
        filterStartFreq: 420,
        filterEndFreq: 170,
      });
      playNoise(audioCtx, bus, {
        buffer: whiteNoise,
        startTime: now,
        duration: 0.035,
        peakGain: 0.08,
        attack: 0.002,
        filterType: 'bandpass',
        startFreq: 480,
        endFreq: 240,
        q: 1.5,
      });
    }, 'denied');
  };

  const playPurchase = (): void => {
    withAudio((audioCtx, bus, now) => {
      // Sparkling Hydrobucks coin cascade!
      const coinFreqs = [1318.51, 1567.98, 1760.0, 2093.0, 2637.02];
      coinFreqs.forEach((freq, idx) => {
        const t = now + idx * 0.055;
        playTone(audioCtx, bus, {
          type: 'sine',
          startFreq: freq,
          endFreq: freq * 1.01,
          startTime: t,
          duration: 0.24,
          peakGain: 0.16,
          attack: 0.003,
        });
        playTone(audioCtx, bus, {
          type: 'triangle',
          startFreq: freq * 2,
          startTime: t,
          duration: 0.12,
          peakGain: 0.05,
          attack: 0.002,
        });
      });
    });
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    detachUnlockListeners();
    lastPlayedAt.clear();
    lastKoAt = -Infinity;
    if (ctx && typeof ctx.close === 'function') {
      try {
        const res = ctx.close();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            /* ignore close error */
          });
        }
      } catch {
        /* ignore */
      }
    }
    ctx = null;
    masterGain = null;
    sfxBus = null;
    convolver = null;
    wetGain = null;
    compressor = null;
    whiteNoise = null;
    rumbleNoise = null;
  };

  attachUnlockListeners();

  return {
    unlock,
    setMuted,
    isMuted,
    setVolume,
    getVolume,
    playBattleStart,
    playCountdownTick,
    playBladeUnsheathe,
    playFootstep,
    playBowDraw,
    playGrenadeBounce,
    playFuseTick,
    playArmorImpact,
    playSpecialTelegraph,
    playSpecialResolve,
    playGoldBeamCorridor,
    playAirBurnVortex,
    playBossShockwaveRing,
    playWeaponAttack,
    playDash,
    playDashStrike,
    playWeaponClash,
    playClashGrind,
    playPerfectParry,
    playParryRiposte,
    playHeavyCharge,
    playGuardBlock,
    playGuardBreak,
    playFlowUp,
    playBossIntroRoar,
    playBossRage,
    playLastHitHeartbeat,
    playHit,
    playExplosion,
    playSpecialCast,
    playSpecialWarning,
    playPotionDrink,
    playPotionCounter,
    playKO,
    playKoGroundThud,
    playSpiritOrbSpawn,
    playSpiritOrbPickup,
    playSpiritSurge,
    playMultiKill,
    playEquipClang,
    playPillarImpact,
    playWallSlam,
    playZenOverdrive,
    playLastBreath,
    playProjectileDeflect,
    playArmorLightning,
    playFireballLaunch,
    playBossJumpLaunch,
    playBossJumpSlam,
    playDungeonGateOpen,
    playDungeonAdvance,
    playStormCast,
    playSmokeBomb,
    playVictory,
    playDefeat,
    playUiClick,
    playUnmuteChime,
    playDenied,
    playPurchase,
    dispose,
  };
}

export const soundEngine: SoundEngine = createSoundEngine({
  autoAttachUnlockListeners: true,
});
