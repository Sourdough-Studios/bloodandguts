/**
 * Blood and Guts — Tactile Haptics Engine
 *
 * Provides crisp, signature vibration patterns for samurai combat moments via
 * `navigator.vibrate` (Android / Web) with Capacitor Haptics plugin readiness
 * (iOS / iPadOS Taptic Engine when Capacitor Haptics is present at runtime).
 *
 * 100% safe in jsdom, SSR, and desktop/Safari browsers without vibration APIs.
 */

export type HapticPatternName =
  | 'uiTap'
  | 'dash'
  | 'lightHit'
  | 'heavyHit'
  | 'guardBlock'
  | 'perfectParry'
  | 'guardBreak'
  | 'weaponClash'
  | 'explosion'
  | 'specialEruption'
  | 'bossRage'
  | 'ko';

export interface HapticsEngine {
  /** Enables or disables haptic feedback. */
  setEnabled(enabled: boolean): void;
  /** Returns whether haptic feedback is currently enabled. */
  isEnabled(): boolean;
  /** Triggers a named haptic pattern directly. */
  trigger(pattern: HapticPatternName): void;
  /** Crisp light UI tap. */
  uiTap(): void;
  /** Quick brisk dash impulse. */
  dash(): void;
  /** Crisp light sword/strike hit. */
  lightHit(): void;
  /** Heavy axe/trident cleave punch. */
  heavyHit(): void;
  /** Tight steel guard block thud. */
  guardBlock(): void;
  /** Signature double-pulse Perfect Parry snap. */
  perfectParry(): void;
  /** Heavy shattering Guard Break impact. */
  guardBreak(): void;
  /** Crisp staccato steel Weapon Clash buzz. */
  weaponClash(): void;
  /** Rolling explosion shockwave rumble. */
  explosion(): void;
  /** Escalating Special Ability eruption pulse. */
  specialEruption(): void;
  /** Ominous Shadow King Phase 2 Rage rumble. */
  bossRage(): void;
  /** Massive dramatic KO finish thump. */
  ko(): void;
}

interface CapacitorHapticsPlugin {
  impact?: (options: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void> | void;
  notification?: (options: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void> | void;
  vibrate?: (options: { duration: number }) => Promise<void> | void;
}

interface PatternDef {
  /** Web Vibration API pattern in ms (number or [vibrate, pause, ...]). */
  web: number | number[];
  /** Equivalent Capacitor Taptic Engine cue when running in native iOS/iPadOS shell. */
  cap:
    | { kind: 'impact'; style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }
    | { kind: 'notification'; type: 'SUCCESS' | 'WARNING' | 'ERROR' }
    | { kind: 'vibrate'; duration: number };
  /** Minimum cooldown in ms to prevent FFA vibration spam. */
  cooldownMs: number;
}

const PATTERNS: Record<HapticPatternName, PatternDef> = {
  uiTap: {
    web: 8,
    cap: { kind: 'impact', style: 'LIGHT' },
    cooldownMs: 45,
  },
  dash: {
    web: [12, 18, 10],
    cap: { kind: 'impact', style: 'LIGHT' },
    cooldownMs: 60,
  },
  lightHit: {
    web: 18,
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 40,
  },
  heavyHit: {
    web: [32, 20, 22],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 60,
  },
  guardBlock: {
    web: [16, 14, 12],
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 45,
  },
  perfectParry: {
    web: [18, 28, 42],
    cap: { kind: 'notification', type: 'SUCCESS' },
    cooldownMs: 80,
  },
  guardBreak: {
    web: [45, 24, 38, 18, 22],
    cap: { kind: 'notification', type: 'ERROR' },
    cooldownMs: 100,
  },
  weaponClash: {
    web: [14, 16, 20, 14, 14],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 70,
  },
  explosion: {
    web: [50, 22, 36, 20, 24],
    cap: { kind: 'vibrate', duration: 160 },
    cooldownMs: 100,
  },
  specialEruption: {
    web: [20, 18, 30, 18, 52],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 120,
  },
  bossRage: {
    web: [40, 30, 55, 25, 70],
    cap: { kind: 'notification', type: 'WARNING' },
    cooldownMs: 250,
  },
  ko: {
    web: [70, 35, 90],
    cap: { kind: 'vibrate', duration: 220 },
    cooldownMs: 250,
  },
};

function getCapacitorHaptics(): CapacitorHapticsPlugin | null {
  try {
    const cap = (
      globalThis as unknown as {
        Capacitor?: { Plugins?: { Haptics?: CapacitorHapticsPlugin } };
      }
    ).Capacitor;
    return cap?.Plugins?.Haptics ?? null;
  } catch {
    return null;
  }
}

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function createHapticsEngine(): HapticsEngine {
  let enabled = true;
  const lastTriggeredAt = new Map<HapticPatternName, number>();

  const trigger = (pattern: HapticPatternName): void => {
    if (!enabled) return;
    const def = PATTERNS[pattern];
    if (!def) return;

    const now = nowMs();
    const prev = lastTriggeredAt.get(pattern);
    if (prev !== undefined && now - prev < def.cooldownMs) {
      return;
    }
    lastTriggeredAt.set(pattern, now);

    // 1. Prefer Capacitor native Taptic Engine when running inside iOS/iPadOS Capacitor shell
    const capHaptics = getCapacitorHaptics();
    if (capHaptics) {
      try {
        if (def.cap.kind === 'impact' && typeof capHaptics.impact === 'function') {
          const res = capHaptics.impact({ style: def.cap.style });
          if (res && typeof res.catch === 'function') res.catch(() => {});
          return;
        }
        if (def.cap.kind === 'notification' && typeof capHaptics.notification === 'function') {
          const res = capHaptics.notification({ type: def.cap.type });
          if (res && typeof res.catch === 'function') res.catch(() => {});
          return;
        }
        if (def.cap.kind === 'vibrate' && typeof capHaptics.vibrate === 'function') {
          const res = capHaptics.vibrate({ duration: def.cap.duration });
          if (res && typeof res.catch === 'function') res.catch(() => {});
          return;
        }
      } catch {
        // Fall through to Web Vibration API
      }
    }

    // 2. Fallback to standard Web Vibration API
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(def.web);
      }
    } catch {
      // Ignore silently on unsupported / restricted browsers
    }
  };

  return {
    setEnabled(next: boolean) {
      enabled = Boolean(next);
    },
    isEnabled() {
      return enabled;
    },
    trigger,
    uiTap: () => trigger('uiTap'),
    dash: () => trigger('dash'),
    lightHit: () => trigger('lightHit'),
    heavyHit: () => trigger('heavyHit'),
    guardBlock: () => trigger('guardBlock'),
    perfectParry: () => trigger('perfectParry'),
    guardBreak: () => trigger('guardBreak'),
    weaponClash: () => trigger('weaponClash'),
    explosion: () => trigger('explosion'),
    specialEruption: () => trigger('specialEruption'),
    bossRage: () => trigger('bossRage'),
    ko: () => trigger('ko'),
  };
}

export const hapticsEngine: HapticsEngine = createHapticsEngine();
