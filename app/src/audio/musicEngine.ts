/**
 * Blood and Guts — 100% Procedural Adaptive Samurai Music Engine
 *
 * Zero external audio files. Zero raw square waves.
 * Synthesizes 3 adaptive Japanese themes using Web Audio API:
 *  - Title / Armory: Hirajoshi / In-Sen Koto + breathy Shakuhachi flute + grasslands wind bed
 *  - Battle (1v1 / FFA / Tournament): Driving Taiko + Shamisen bass + dynamic Flow >= 3 lead + LAST HIT! double-time Taiko
 *  - Shadow King Boss: Ominous war-taiko + low brass/shamisen ostinato escalating in Phase 2 Rage
 *
 * Routes through a master GainNode + DynamicsCompressorNode, crossfades smoothly on context
 * changes, auto-suspends on `document.visibilitychange === 'hidden'`, and no-ops safely in
 * jsdom / SSR / headless Chromium.
 */

export type MusicState = 'title' | 'battle' | 'boss' | 'victory' | 'defeat' | 'silent';

export interface MusicContext {
  state: MusicState;
  flowCount?: number;
  lastHitTension?: boolean;
  bossPhase?: 1 | 2;
  isTournament?: boolean;
  tournamentRound?: 1 | 2 | 3 | number;
  paused?: boolean;
}

export type MusicIntensity = Omit<MusicContext, 'state'>;

export interface MusicEngineOptions {
  /** Whether to attach window gesture listeners for automatic AudioContext unlock. Defaults to true. */
  autoAttachUnlockListeners?: boolean;
  /** Scheduler lookahead interval in ms. Defaults to 65ms. */
  schedulerIntervalMs?: number;
}

export interface MusicEngine {
  /** Unlocks/resumes the AudioContext and starts scheduling music if active. */
  unlock(): void;
  /** Updates the adaptive soundtrack state & intensity layers with smooth crossfading. */
  setContext(context: MusicContext): void;
  /** Convenience alias for `setContext({ state, ...opts })`. */
  setTrack(state: MusicState, opts?: MusicIntensity): void;
  /** Returns the current music context snapshot. */
  getContext(): MusicContext;
  /** Sets master music volume in [0, 1]. */
  setVolume(volume: number): void;
  /** Returns current master music volume in [0, 1]. */
  getVolume(): number;
  /** Mutes or unmutes all music output. */
  setMuted(muted: boolean): void;
  /** Returns whether music output is currently muted. */
  isMuted(): boolean;
  /** Smoothly ducks music gain to ~35% (e.g. while Pause menu is open) and glides back to 100% on resume. */
  setDucked(ducked: boolean): void;
  /** Returns whether music output is currently ducked. */
  isDucked(): boolean;
  /** Stops scheduler, detaches listeners, and closes the AudioContext cleanly. */
  dispose(): void;
}

type AudioContextCtor = new () => AudioContext;

const MIN_EXP = 0.0001;
const MUSIC_HEADROOM = 0.42; // Balanced cleanly underneath combat SFX
const MUSIC_BUS_GAIN = 2.45; // Lifts synth voice headroom into the master DynamicsCompressorNode for clear mobile/desktop audibility
const DUCKED_GAIN_MULTIPLIER = 0.35; // Smooth ~35% ducking while Pause menu is open
const DUCK_TIME_CONSTANT_SEC = 0.06; // 3 * tau ≈ 180ms smooth click-free glide
const LOOKAHEAD_SEC = 0.18;

function configureIosAudioSession(): void {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav?.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Ignore on browsers without navigator.audioSession
  }
}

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

// Japanese pentatonic scales (Hz)
// In-Sen / Hirajoshi in D: D, Eb, G, A, C
const TITLE_KOTO_SEQ = [
  293.66, 0, 440.0, 0, 622.25, 0, 587.33, 0,
  392.0, 0, 440.0, 523.25, 587.33, 0, 440.0, 0,
];
const TITLE_BASS_SEQ = [
  146.83, 0, 0, 0, 0, 0, 0, 0,
  110.0, 0, 0, 0, 130.81, 0, 0, 0,
];
const TITLE_FLUTE_SEQ = [
  0, 0, 587.33, 0, 0, 0, 0, 0,
  0, 0, 622.25, 0, 0, 0, 440.0, 0,
];

// Heroic Yo Pentatonic in D: D, E, G, A, B
const BATTLE_BASS_SEQ = [
  146.83, 0, 146.83, 0, 110.0, 0, 146.83, 0,
  196.0, 0, 146.83, 0, 110.0, 130.81, 146.83, 0,
];
const BATTLE_LEAD_SEQ = [
  587.33, 0, 659.25, 0, 880.0, 0, 783.99, 659.25,
  587.33, 0, 440.0, 493.88, 587.33, 0, 880.0, 0,
];
const BATTLE_TAIKO_BASE = [
  1.0, 0, 0, 0.55, 0, 0.72, 0, 0,
  0.95, 0, 0.6, 0, 0.45, 0.65, 0.85, 0,
];
// Tournament R2 Semifinal: heightened syncopated shime-daiko percussion
const TOURNAMENT_TAIKO_SEMI = [
  1.0, 0, 0.48, 0.6, 0, 0.78, 0.42, 0,
  0.95, 0.45, 0.68, 0, 0.55, 0.72, 0.9, 0.48,
];
const BATTLE_TAIKO_DOUBLE = [
  1.0, 0.45, 0.7, 0.55, 0.85, 0.5, 0.75, 0.45,
  1.0, 0.5, 0.75, 0.6, 0.9, 0.65, 0.95, 0.55,
];
// Soaring ceremonial Yo-pentatonic Shakuhachi motif layered during Tournament bouts
const TOURNAMENT_FLUTE_SEQ = [
  587.33, 0, 0, 0, 880.0, 0, 783.99, 0,
  0, 0, 659.25, 0, 587.33, 0, 0, 0,
];
const TOURNAMENT_FINAL_FLUTE_SEQ = [
  880.0, 0, 0, 0, 1174.66, 0, 987.77, 0,
  880.0, 0, 783.99, 0, 1174.66, 0, 0, 0,
];

// Dark In-Sen Boss Ostinato in D (Shadow King)
const BOSS_BASS_SEQ = [
  73.42, 0, 77.78, 0, 73.42, 0, 110.0, 0,
  73.42, 0, 77.78, 98.0, 73.42, 0, 65.41, 0,
];
const BOSS_RAGE_LEAD = [
  293.66, 311.13, 0, 293.66, 392.0, 0, 440.0, 311.13,
  293.66, 0, 440.0, 466.16, 587.33, 0, 311.13, 293.66,
];
const BOSS_TAIKO_P1 = [
  1.0, 0, 0, 0, 0.75, 0, 0.5, 0,
  1.0, 0, 0.65, 0, 0.8, 0, 0.6, 0,
];
const BOSS_TAIKO_P2 = [
  1.0, 0.5, 0.8, 0.55, 0.95, 0.5, 0.85, 0.6,
  1.0, 0.55, 0.85, 0.65, 1.0, 0.6, 0.9, 0.7,
];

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

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.55;
  return Math.max(0, Math.min(1, value));
}

function clampExp(value: number): number {
  return Math.max(MIN_EXP, value);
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

function createNoiseBuffer(ctx: AudioContext, durationSeconds: number): AudioBuffer | null {
  if (typeof ctx.createBuffer !== 'function') return null;
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSeconds));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = typeof buffer.getChannelData === 'function' ? buffer.getChannelData(0) : null;
    if (!data) return buffer;
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  } catch {
    return null;
  }
}

export function createMusicEngine(options: MusicEngineOptions = {}): MusicEngine {
  const { autoAttachUnlockListeners = true, schedulerIntervalMs = 65 } = options;

  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let musicBus: GainNode | null = null;
  let windGain: GainNode | null = null;
  let windSource: AudioBufferSourceNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;

  let currentContext: MusicContext = {
    state: 'title',
    flowCount: 0,
    lastHitTension: false,
    bossPhase: 1,
    isTournament: false,
    tournamentRound: 1,
  };
  let volume = 0.55;
  let muted = false;
  let ducked = false;
  let hasUserGesture = !autoAttachUnlockListeners;
  let iosWarmedUp = false;
  let listenersAttached = false;
  let visibilityAttached = false;
  let isPageHidden = false;
  let disposed = false;

  let schedulerTimer: ReturnType<typeof setInterval> | null = null;
  let nextStepTime = 0;
  let stepIndex = 0;

  const targetMasterGain = (): number => {
    if (muted || isPageHidden || currentContext.state === 'silent') return 0;
    const duckScale = ducked ? DUCKED_GAIN_MULTIPLIER : 1.0;
    return MUSIC_HEADROOM * volume * duckScale;
  };

  const updateMasterGain = (timeConstant = 0.08): void => {
    if (!ctx || !masterGain) return;
    const target = targetMasterGain();
    if (typeof masterGain.gain.setTargetAtTime === 'function') {
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, timeConstant);
    } else {
      setParamValue(masterGain.gain, target, ctx.currentTime);
    }
  };

  const updateWindLevel = (): void => {
    if (!ctx || !windGain) return;
    const target =
      currentContext.state === 'title'
        ? 0.055
        : currentContext.state === 'victory' || currentContext.state === 'defeat'
          ? 0.035
          : 0.01;
    if (typeof windGain.gain.setTargetAtTime === 'function') {
      windGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
    } else {
      setParamValue(windGain.gain, target, ctx.currentTime);
    }
  };

  const scheduleTone = (
    audioCtx: AudioContext,
    dest: AudioNode,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    attack = 0.008,
    filter?: { type: BiquadFilterType; startFreq: number; endFreq?: number; q?: number },
    detune = 0
  ): void => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const tEnd = startTime + Math.max(0.02, duration);

    osc.type = type;
    setParamValue(osc.frequency, clampExp(startFreq), startTime);
    if (endFreq !== startFreq) {
      rampExp(osc.frequency, endFreq, tEnd);
    }
    if (detune !== 0 && osc.detune) {
      setParamValue(osc.detune, detune, startTime);
    }

    setParamValue(gain.gain, MIN_EXP, startTime);
    rampLinear(gain.gain, Math.max(MIN_EXP, peakGain), startTime + Math.min(attack, duration * 0.4));
    rampExp(gain.gain, MIN_EXP, tEnd);

    if (filter && typeof audioCtx.createBiquadFilter === 'function') {
      const f = audioCtx.createBiquadFilter();
      f.type = filter.type;
      setParamValue(f.frequency, clampExp(filter.startFreq), startTime);
      if (filter.endFreq !== undefined) {
        rampExp(f.frequency, filter.endFreq, tEnd);
      }
      if (filter.q !== undefined && f.Q) {
        setParamValue(f.Q, filter.q, startTime);
      }
      osc.connect(f);
      f.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(startTime);
    osc.stop(tEnd + 0.02);
  };

  const scheduleNoise = (
    audioCtx: AudioContext,
    dest: AudioNode,
    startTime: number,
    duration: number,
    peakGain: number,
    attack: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q = 1.4
  ): void => {
    if (!noiseBuffer || typeof audioCtx.createBufferSource !== 'function') return;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    const gain = audioCtx.createGain();
    const tEnd = startTime + Math.max(0.02, duration);

    setParamValue(gain.gain, MIN_EXP, startTime);
    rampLinear(gain.gain, Math.max(MIN_EXP, peakGain), startTime + Math.min(attack, duration * 0.4));
    rampExp(gain.gain, MIN_EXP, tEnd);

    if (typeof audioCtx.createBiquadFilter === 'function') {
      const f = audioCtx.createBiquadFilter();
      f.type = filterType;
      setParamValue(f.frequency, clampExp(startFreq), startTime);
      rampExp(f.frequency, endFreq, tEnd);
      if (f.Q) setParamValue(f.Q, q, startTime);
      src.connect(f);
      f.connect(gain);
    } else {
      src.connect(gain);
    }

    gain.connect(dest);
    src.start(startTime);
    src.stop(tEnd + 0.02);
  };

  const playKoto = (audioCtx: AudioContext, dest: AudioNode, time: number, freq: number, gain: number): void => {
    // Plucked Koto: triangle body + gentle 2nd harmonic + brief plectrum tick
    scheduleTone(audioCtx, dest, 'triangle', freq, freq * 0.997, time, 0.72, gain, 0.004, {
      type: 'lowpass',
      startFreq: Math.min(4800, freq * 5.2),
      endFreq: Math.max(420, freq * 1.4),
      q: 0.9,
    });
    scheduleTone(audioCtx, dest, 'sine', freq * 2, freq * 1.996, time, 0.36, gain * 0.32, 0.003);
    scheduleNoise(audioCtx, dest, time, 0.022, gain * 0.28, 0.001, 'bandpass', freq * 2.5, freq * 1.2, 2.2);
  };

  const playShakuhachi = (audioCtx: AudioContext, dest: AudioNode, time: number, freq: number, gain: number): void => {
    // Expressive breathy Japanese bamboo flute with slight pitch bend up into target note
    scheduleTone(audioCtx, dest, 'sine', freq * 0.96, freq, time, 0.92, gain, 0.14);
    scheduleTone(audioCtx, dest, 'triangle', freq * 2, freq * 2.005, time + 0.04, 0.78, gain * 0.16, 0.18, {
      type: 'lowpass',
      startFreq: 1800,
      endFreq: 1100,
    });
    scheduleNoise(audioCtx, dest, time, 0.85, gain * 0.24, 0.14, 'bandpass', freq * 2.2, freq * 1.7, 3.2);
  };

  const playFurinChime = (audioCtx: AudioContext, dest: AudioNode, time: number): void => {
    // Delicate whisper-quiet Japanese glass/iron wind-chime (Furin) crystalline shimmer
    const chimes: Array<{ offset: number; freq: number; dur: number; gain: number }> = [
      { offset: 0.0, freq: 1760.0, dur: 1.05, gain: 0.038 },
      { offset: 0.11, freq: 2349.32, dur: 0.88, gain: 0.028 },
      { offset: 0.25, freq: 2489.02, dur: 0.95, gain: 0.024 },
    ];
    chimes.forEach(({ offset, freq, dur, gain }, i) => {
      const t = time + offset;
      scheduleTone(audioCtx, dest, 'sine', freq, freq * 1.002, t, dur, gain, 0.004, undefined, i === 1 ? 5 : -4);
      // Soft glass overtone shimmer
      scheduleTone(audioCtx, dest, 'sine', freq * 2.756, freq * 2.752, t, dur * 0.42, gain * 0.35, 0.003);
    });
  };

  const playShamisen = (audioCtx: AudioContext, dest: AudioNode, time: number, freq: number, gain: number): void => {
    // Percussive rhythmic Shamisen pluck (filtered sawtooth, zero raw square)
    scheduleTone(audioCtx, dest, 'sawtooth', freq, freq * 0.996, time, 0.24, gain, 0.003, {
      type: 'lowpass',
      startFreq: Math.min(3400, freq * 7),
      endFreq: Math.max(260, freq * 1.8),
      q: 1.6,
    });
    scheduleNoise(audioCtx, dest, time, 0.02, gain * 0.35, 0.001, 'highpass', 2200, 1400, 1.2);
  };

  const playMusicTaiko = (
    audioCtx: AudioContext,
    dest: AudioNode,
    time: number,
    intensity: number,
    highRim = false
  ): void => {
    const startF = highRim ? 172 : 118;
    const endF = highRim ? 76 : 42;
    scheduleTone(audioCtx, dest, 'sine', startF, endF, time, highRim ? 0.12 : 0.24, 0.32 * intensity, 0.003);
    scheduleNoise(
      audioCtx,
      dest,
      time,
      0.04,
      0.16 * intensity,
      0.002,
      'bandpass',
      highRim ? 1450 : 780,
      360,
      1.6
    );
  };

  const playWarBrass = (audioCtx: AudioContext, dest: AudioNode, time: number, freq: number, gain: number): void => {
    [-7, 7].forEach((det) => {
      scheduleTone(
        audioCtx,
        dest,
        'sawtooth',
        freq,
        freq * 1.003,
        time,
        0.78,
        gain * 0.65,
        0.07,
        { type: 'lowpass', startFreq: 260, endFreq: 1180, q: 1.4 },
        det
      );
    });
  };

  const stepDurationSec = (): number => {
    let bpm = 84;
    if (currentContext.state === 'battle') {
      const round = currentContext.isTournament ? (currentContext.tournamentRound ?? 1) : 1;
      if (currentContext.lastHitTension) {
        bpm = round >= 3 ? 144 : 140;
      } else if (currentContext.isTournament) {
        bpm = round >= 3 ? 135 : round === 2 ? 129 : 124;
      } else {
        bpm = 124;
      }
    } else if (currentContext.state === 'boss') {
      bpm = currentContext.bossPhase === 2 ? 134 : 112;
    } else if (currentContext.state === 'victory' || currentContext.state === 'defeat') {
      bpm = 72;
    }
    // 16th-note step duration
    return 60 / bpm / 4;
  };

  const scheduleStep = (audioCtx: AudioContext, dest: AudioNode, step: number, time: number): void => {
    const idx = step % 16;
    const state = currentContext.state;

    if (state === 'title') {
      const kotoNote = TITLE_KOTO_SEQ[idx];
      if (kotoNote > 0) playKoto(audioCtx, dest, time, kotoNote, 0.24);
      const bassNote = TITLE_BASS_SEQ[idx];
      if (bassNote > 0) playKoto(audioCtx, dest, time, bassNote, 0.22);
      const fluteNote = TITLE_FLUTE_SEQ[idx];
      if (fluteNote > 0 && Math.floor(step / 16) % 2 === 0) {
        playShakuhachi(audioCtx, dest, time, fluteNote, 0.16);
      }
      // Delicate whisper-quiet Japanese wind-chime (Furin) shimmer every 4th bar
      if (idx === 12 && Math.floor(step / 16) % 4 === 3) {
        playFurinChime(audioCtx, dest, time);
      }
      return;
    }

    if (state === 'battle') {
      const tension = Boolean(currentContext.lastHitTension);
      const flow = currentContext.flowCount ?? 0;
      const round = currentContext.isTournament ? (currentContext.tournamentRound ?? 1) : 1;
      const isSemi = currentContext.isTournament && round === 2;
      const isGrandFinal = currentContext.isTournament && round >= 3;

      const taikoPattern =
        tension || isGrandFinal
          ? BATTLE_TAIKO_DOUBLE
          : isSemi
            ? TOURNAMENT_TAIKO_SEMI
            : BATTLE_TAIKO_BASE;
      const taikoVel = taikoPattern[idx];
      if (taikoVel > 0) {
        playMusicTaiko(audioCtx, dest, time, Math.min(1.0, taikoVel * 1.25), idx % 4 !== 0);
      }

      const bassNote = BATTLE_BASS_SEQ[idx];
      if (bassNote > 0) {
        playShamisen(audioCtx, dest, time, bassNote, tension || isGrandFinal ? 0.25 : 0.22);
        if (isGrandFinal && idx % 4 === 0) {
          playShamisen(audioCtx, dest, time + 0.008, bassNote * 2, 0.11);
        }
      }

      // Dynamic Flow >= 3 heroic pentatonic lead layer (also active in Grand Final)
      if (flow >= 3 || tension || isGrandFinal) {
        const leadNote = BATTLE_LEAD_SEQ[idx];
        if (leadNote > 0) {
          playKoto(audioCtx, dest, time, leadNote, 0.15);
          if ((flow >= 5 || isGrandFinal) && idx % 4 === 0) {
            playKoto(audioCtx, dest, time + 0.012, leadNote * 1.5, 0.075);
          }
        }
      }

      // Tournament Ceremonial Escalation: R1 Quarterfinal -> R2 Semifinal -> R3 Grand Final
      if (currentContext.isTournament) {
        const fluteSeq = isGrandFinal ? TOURNAMENT_FINAL_FLUTE_SEQ : TOURNAMENT_FLUTE_SEQ;
        const fluteNote = fluteSeq[idx];
        // R1 plays Shakuhachi every 2nd bar; R2 Semifinal & R3 Grand Final play every bar
        if (fluteNote > 0 && (isSemi || isGrandFinal || Math.floor(step / 16) % 2 === 0)) {
          playShakuhachi(
            audioCtx,
            dest,
            time,
            fluteNote,
            isGrandFinal ? 0.14 : isSemi ? 0.12 : 0.105
          );
        }
        // R2 Semifinal & R3 Grand Final ceremonial temple bell accent on bar 1 downbeat
        if ((isSemi || isGrandFinal) && idx === 0 && Math.floor(step / 16) % 2 === 0) {
          scheduleTone(
            audioCtx,
            dest,
            'sine',
            440,
            438,
            time,
            0.85,
            isGrandFinal ? 0.09 : 0.06,
            0.008
          );
          if (isGrandFinal) {
            scheduleTone(audioCtx, dest, 'triangle', 880, 876, time, 0.52, 0.045, 0.006);
          }
        }
      }
      return;
    }

    if (state === 'boss') {
      const rage = currentContext.bossPhase === 2;
      const taikoPattern = rage ? BOSS_TAIKO_P2 : BOSS_TAIKO_P1;
      const taikoVel = taikoPattern[idx];
      if (taikoVel > 0) {
        playMusicTaiko(audioCtx, dest, time, taikoVel, idx % 4 === 2 || (rage && idx % 2 === 1));
      }

      const bassNote = BOSS_BASS_SEQ[idx];
      if (bassNote > 0) {
        playShamisen(audioCtx, dest, time, bassNote, rage ? 0.21 : 0.18);
      }

      // Brooding dark war brass on bar downbeats (escalates in Phase 2 Rage)
      if (idx === 0 || (rage && idx === 8)) {
        playWarBrass(audioCtx, dest, time, idx === 0 ? 73.42 : 77.78, rage ? 0.17 : 0.13);
      }
      if (rage) {
        const leadNote = BOSS_RAGE_LEAD[idx];
        if (leadNote > 0) {
          playShamisen(audioCtx, dest, time, leadNote, 0.13);
        }
      }
      return;
    }

    if (state === 'victory' || state === 'defeat') {
      // Gentle sparse resolution koto after the victory/defeat fanfare finishes
      if (idx === 0 || idx === 8) {
        const freq =
          state === 'victory'
            ? idx === 0
              ? 293.66
              : 440.0
            : idx === 0
              ? 220.0
              : 146.83;
        playKoto(audioCtx, dest, time, freq, 0.12);
      }
    }
  };

  const runSchedulerTick = (): void => {
    if (!ctx || !musicBus || muted || isPageHidden || disposed) return;
    if (currentContext.state === 'silent') return;
    if ((ctx.state as string) !== 'running') return;

    const now = ctx.currentTime;
    if (nextStepTime < now - 0.25) {
      nextStepTime = now + 0.02;
    }

    let safety = 0;
    while (nextStepTime < now + LOOKAHEAD_SEC && safety < 8) {
      try {
        scheduleStep(ctx, musicBus, stepIndex, nextStepTime);
      } catch {
        // Never allow scheduler exceptions to crash the loop
      }
      nextStepTime += stepDurationSec();
      stepIndex += 1;
      safety += 1;
    }
  };

  const startScheduler = (): void => {
    if (schedulerTimer !== null || disposed) return;
    if (ctx) {
      nextStepTime = ctx.currentTime + 0.03;
    }
    schedulerTimer = setInterval(runSchedulerTick, schedulerIntervalMs);
    runSchedulerTick();
  };

  const stopScheduler = (): void => {
    if (schedulerTimer !== null) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  };

  const ensureContext = (allowBeforeGesture = false): AudioContext | null => {
    if (disposed) return null;

    if (!ctx) {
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
        setParamValue(masterGain.gain, targetMasterGain(), ctx.currentTime);

        musicBus = ctx.createGain();
        setParamValue(musicBus.gain, MUSIC_BUS_GAIN, ctx.currentTime);

        if (typeof ctx.createDynamicsCompressor === 'function') {
          compressor = ctx.createDynamicsCompressor();
          const now = ctx.currentTime;
          setParamValue(compressor.threshold, -16, now);
          setParamValue(compressor.knee, 14, now);
          setParamValue(compressor.ratio, 6, now);
          setParamValue(compressor.attack, 0.005, now);
          setParamValue(compressor.release, 0.18, now);

          musicBus.connect(masterGain);
          masterGain.connect(compressor);
          compressor.connect(ctx.destination);
        } else {
          musicBus.connect(masterGain);
          masterGain.connect(ctx.destination);
        }

        noiseBuffer = createNoiseBuffer(ctx, 2.0);

        // Soft looping grasslands wind bed
        if (noiseBuffer && typeof ctx.createBufferSource === 'function') {
          windSource = ctx.createBufferSource();
          windSource.buffer = noiseBuffer;
          windSource.loop = true;

          windGain = ctx.createGain();
          setParamValue(windGain.gain, currentContext.state === 'title' ? 0.055 : 0.01, ctx.currentTime);

          if (typeof ctx.createBiquadFilter === 'function') {
            const windFilter = ctx.createBiquadFilter();
            windFilter.type = 'bandpass';
            setParamValue(windFilter.frequency, 420, ctx.currentTime);
            if (windFilter.Q) setParamValue(windFilter.Q, 1.8, ctx.currentTime);
            windSource.connect(windFilter);
            windFilter.connect(windGain);
          } else {
            windSource.connect(windGain);
          }

          windGain.connect(masterGain);
          windSource.start(ctx.currentTime);
        }
      } catch {
        ctx = null;
        masterGain = null;
        musicBus = null;
        windGain = null;
        windSource = null;
        compressor = null;
        return null;
      }
    }

    if ((ctx.state as string) !== 'running' && !isPageHidden && typeof ctx.resume === 'function') {
      try {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              if (!ctx || disposed) return;
              updateMasterGain(0.05);
              updateWindLevel();
              if (!muted && !isPageHidden && currentContext.state !== 'silent') {
                startScheduler();
                runSchedulerTick();
              }
              if (ctx.state === 'running') {
                detachUnlockListeners();
              }
            })
            .catch(() => {});
        }
      } catch {
        // ignore
      }
    }

    return ctx;
  };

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

  const handleVisibilityChange = (): void => {
    if (typeof document === 'undefined' || disposed) return;
    isPageHidden = document.visibilityState === 'hidden';
    if (isPageHidden) {
      stopScheduler();
      updateMasterGain(0.03);
      if (ctx && typeof ctx.suspend === 'function') {
        try {
          const res = ctx.suspend();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // ignore
        }
      }
    } else {
      if (ctx && !muted && hasUserGesture && typeof ctx.resume === 'function') {
        try {
          const res = ctx.resume();
          if (res && typeof res.catch === 'function') res.catch(() => {});
        } catch {
          // ignore
        }
      }
      updateMasterGain(0.12);
      if (ctx && !muted && currentContext.state !== 'silent') {
        startScheduler();
      }
    }
  };

  const attachVisibilityListener = (): void => {
    if (visibilityAttached || disposed) return;
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    document.addEventListener('visibilitychange', handleVisibilityChange);
    visibilityAttached = true;
  };

  const detachVisibilityListener = (): void => {
    if (!visibilityAttached || typeof document === 'undefined') return;
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    visibilityAttached = false;
  };

  const unlock = (): void => {
    if (disposed) return;
    hasUserGesture = true;
    // Fast path: once running & warmed up, avoid per-click buffer allocations and gain rescheduling
    if (ctx && ctx.state === 'running' && iosWarmedUp) {
      if (!muted && !isPageHidden && currentContext.state !== 'silent') {
        startScheduler();
      }
      detachUnlockListeners();
      return;
    }
    configureIosAudioSession();
    const ready = ensureContext(true);
    if (ready) {
      if (!iosWarmedUp || (ready.state as string) !== 'running') {
        warmUpIosAudio(ready);
        iosWarmedUp = true;
      }
      updateMasterGain(0.08);
      updateWindLevel();
      if (!muted && !isPageHidden && currentContext.state !== 'silent') {
        startScheduler();
      }
      if (ready.state === 'running') {
        detachUnlockListeners();
      }
    }
  };

  const setContext = (next: MusicContext): void => {
    const prevState = currentContext.state;
    currentContext = {
      state: next.state,
      flowCount: next.flowCount ?? 0,
      lastHitTension: Boolean(next.lastHitTension),
      bossPhase: next.bossPhase ?? 1,
      isTournament: Boolean(next.isTournament),
      tournamentRound: next.tournamentRound ?? 1,
      paused: next.paused ?? ducked,
    };
    if (next.paused !== undefined) {
      ducked = Boolean(next.paused);
    }

    if (prevState !== currentContext.state && ctx && musicBus) {
      // Smooth gain crossfade dip across theme transitions
      const now = ctx.currentTime;
      if (typeof musicBus.gain.setTargetAtTime === 'function') {
        musicBus.gain.setTargetAtTime(MUSIC_BUS_GAIN * 0.15, now, 0.04);
        musicBus.gain.setTargetAtTime(MUSIC_BUS_GAIN, now + 0.12, 0.14);
      }
      stepIndex = 0;
      nextStepTime = now + 0.06;
    }

    updateWindLevel();
    updateMasterGain(0.12);

    if (currentContext.state === 'silent') {
      stopScheduler();
    } else if (ctx && !muted && !isPageHidden) {
      startScheduler();
    }
  };

  const setTrack = (state: MusicState, opts: MusicIntensity = {}): void => {
    setContext({ state, ...opts });
  };

  const getContext = (): MusicContext => ({ ...currentContext });

  const setVolume = (nextVolume: number): void => {
    volume = clamp01(nextVolume);
    updateMasterGain(0.05);
  };

  const getVolume = (): number => volume;

  const setMuted = (nextMuted: boolean): void => {
    muted = Boolean(nextMuted);
    updateMasterGain(0.04);
    if (muted) {
      stopScheduler();
    } else if (ctx && !isPageHidden && currentContext.state !== 'silent') {
      startScheduler();
    }
  };

  const isMuted = (): boolean => muted;

  const setDucked = (nextDucked: boolean): void => {
    const normalized = Boolean(nextDucked);
    if (ducked === normalized) return;
    ducked = normalized;
    currentContext.paused = ducked;
    updateMasterGain(DUCK_TIME_CONSTANT_SEC);
  };

  const isDucked = (): boolean => ducked;

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    stopScheduler();
    detachUnlockListeners();
    detachVisibilityListener();
    if (windSource) {
      try {
        windSource.stop();
      } catch {
        // ignore
      }
      windSource = null;
    }
    if (ctx && typeof ctx.close === 'function') {
      try {
        const res = ctx.close();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        // ignore
      }
    }
    ctx = null;
    masterGain = null;
    musicBus = null;
    windGain = null;
    compressor = null;
    noiseBuffer = null;
  };

  attachUnlockListeners();
  attachVisibilityListener();

  return {
    unlock,
    setContext,
    setTrack,
    getContext,
    setVolume,
    getVolume,
    setMuted,
    isMuted,
    setDucked,
    isDucked,
    dispose,
  };
}

export const musicEngine: MusicEngine = createMusicEngine({
  autoAttachUnlockListeners: true,
});
