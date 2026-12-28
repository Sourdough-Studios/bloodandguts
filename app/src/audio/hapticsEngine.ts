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
  | 'dashStrike'
  | 'lightHit'
  | 'mediumHit'
  | 'heavyHit'
  | 'guardBlock'
  | 'perfectParry'
  | 'parryRiposte'
  | 'guardBreak'
  | 'weaponClash'
  | 'clashGrind'
  | 'projectileDeflect'
  | 'armorLightning'
  | 'spiritOrbPickup'
  | 'multiKill'
  | 'wallSlam'
  | 'zenOverdrive'
  | 'lastBreath'
  | 'explosion'
  | 'specialTelegraph'
  | 'specialEruption'
  | 'stormCast'
  | 'bossRage'
  | 'bossShockwaveRing'
  | 'lastHitHeartbeat'
  | 'ko'
  | 'koGroundThud';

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
  /** Razor-fast Iaijutsu Dash-Strike impulse. */
  dashStrike(): void;
  /** Synced 3-hit combo crescendo haptic (weapon-aware multi-pulse curves across 0/1/2). */
  comboStrike(comboStep: number, weaponId?: string): void;
  /** Crisp light sword/strike hit. */
  lightHit(): void;
  /** Medium 2nd-hit combo strike. */
  mediumHit(): void;
  /** Heavy axe/trident cleave or combo finisher punch. */
  heavyHit(): void;
  /** Tight steel guard block thud. */
  guardBlock(): void;
  /** Signature double-pulse Perfect Parry snap. */
  perfectParry(): void;
  /** Radiant Parry Riposte counter-slash double-heavy burst. */
  parryRiposte(): void;
  /** Heavy shattering Guard Break impact. */
  guardBreak(): void;
  /** Crisp staccato steel Weapon Clash buzz. */
  weaponClash(): void;
  /** Staccato steel-on-steel Clash Standoff grind rattle. */
  clashGrind(): void;
  /** Razor-sharp ricochet snap when Perfect Parry deflects a projectile back. */
  projectileDeflect(): void;
  /** Snappy electric double-pulse when firing an Armor Lightning bolt. */
  armorLightning(): void;
  /** Uplifting ascending surge when grabbing the center Spirit Orb. */
  spiritOrbPickup(): void;
  /** Escalating multi-pulse fanfare for FFA Multi-Kills (2=Double, 3=Triple, 4+=Rampage). */
  multiKill(count?: number): void;
  /** Heavy granite wall/pillar slam impact + rebound shock. */
  wallSlam(): void;
  /** Rising harmonic surge on entering Samurai Zen Overdrive (Flow >= 5). */
  zenOverdrive(): void;
  /** Tense comeback double-heartbeat on entering Last Breath (1 HP). */
  lastBreath(): void;
  /** Rolling explosion shockwave rumble. */
  explosion(): void;
  /** Escalating Special Ability buildup pulse before detonation. */
  specialTelegraph(): void;
  /** Escalating Special Ability eruption pulse. */
  specialEruption(): void;
  /** Massive rolling thunderclap rumble for the Ultimate Storm move. */
  stormCast(): void;
  /** Ominous Shadow King Phase 2 Rage rumble. */
  bossRage(): void;
  /** Expanding obsidian pulse wave for Shadow King Phase 2 Shockwave Ring. */
  bossShockwaveRing(): void;
  /** Subtle "LAST HIT!" comeback tension double-heartbeat. */
  lastHitHeartbeat(): void;
  /** Massive dramatic KO finish thump. */
  ko(): void;
  /** Weighted airborne KO ground-bounce thud. */
  koGroundThud(): void;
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
  dashStrike: {
    web: [14, 12, 26],
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 65,
  },
  lightHit: {
    web: 16,
    cap: { kind: 'impact', style: 'LIGHT' },
    cooldownMs: 40,
  },
  mediumHit: {
    web: [22, 14, 14],
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 45,
  },
  heavyHit: {
    web: [32, 20, 26],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 55,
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
  parryRiposte: {
    web: [24, 18, 48],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 80,
  },
  guardBreak: {
    web: [45, 24, 38, 18, 22],
    cap: { kind: 'notification', type: 'ERROR' },
    cooldownMs: 100,
  },
  weaponClash: {
    // Single sequenced clash-impact -> steel-grind rattle so navigator.vibrate never self-cancels
    web: [22, 14, 14, 16, 12, 16, 16, 14, 24],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 90,
  },
  clashGrind: {
    web: [12, 18, 12, 18, 16, 18, 22],
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 140,
  },
  projectileDeflect: {
    web: [14, 18, 34],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 65,
  },
  armorLightning: {
    web: [14, 16, 32, 12, 18],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 80,
  },
  spiritOrbPickup: {
    web: [16, 16, 24, 14, 38],
    cap: { kind: 'notification', type: 'SUCCESS' },
    cooldownMs: 120,
  },
  multiKill: {
    web: [24, 20, 48],
    cap: { kind: 'notification', type: 'SUCCESS' },
    cooldownMs: 160,
  },
  wallSlam: {
    web: [48, 22, 34, 18, 20],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 90,
  },
  zenOverdrive: {
    web: [18, 16, 26, 16, 44],
    cap: { kind: 'notification', type: 'SUCCESS' },
    cooldownMs: 200,
  },
  lastBreath: {
    web: [22, 130, 34],
    cap: { kind: 'notification', type: 'WARNING' },
    cooldownMs: 350,
  },
  explosion: {
    web: [50, 22, 36, 20, 24],
    cap: { kind: 'vibrate', duration: 160 },
    cooldownMs: 100,
  },
  specialTelegraph: {
    web: [14, 30, 20, 24, 28],
    cap: { kind: 'impact', style: 'MEDIUM' },
    cooldownMs: 120,
  },
  specialEruption: {
    web: [20, 18, 30, 18, 52],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 120,
  },
  stormCast: {
    web: [60, 22, 42, 18, 56, 20, 80],
    cap: { kind: 'vibrate', duration: 240 },
    cooldownMs: 250,
  },
  bossRage: {
    web: [40, 30, 55, 25, 70],
    cap: { kind: 'notification', type: 'WARNING' },
    cooldownMs: 250,
  },
  bossShockwaveRing: {
    web: [34, 24, 52, 20, 28],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 140,
  },
  lastHitHeartbeat: {
    web: [16, 140, 22],
    cap: { kind: 'impact', style: 'LIGHT' },
    cooldownMs: 750,
  },
  ko: {
    web: [70, 35, 90],
    cap: { kind: 'vibrate', duration: 220 },
    cooldownMs: 250,
  },
  koGroundThud: {
    web: [38, 60, 18],
    cap: { kind: 'impact', style: 'HEAVY' },
    cooldownMs: 180,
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
    dashStrike: () => trigger('dashStrike'),
    comboStrike: (comboStep: number, weaponId?: string) => {
      if (!enabled) return;
      const w = (weaponId ?? '').toLowerCase();
      // Weapon-aware choreographed multi-pulse curves on Web Vibration, mapped cleanly to Taptic styles
      const isFlurry = w === 'dagger' || w === 'shurikens';
      const isHeavyWeapon =
        w === 'axe' || w === 'grenade_launcher' || w === 'grenade' || w === 'trident';

      if (!getCapacitorHaptics() && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const now = nowMs();
        const key: HapticPatternName = comboStep >= 2 ? 'heavyHit' : comboStep === 1 ? 'mediumHit' : 'lightHit';
        const prev = lastTriggeredAt.get(key);
        if (prev !== undefined && now - prev < 40) return;
        lastTriggeredAt.set(key, now);
        try {
          if (isFlurry) {
            navigator.vibrate(
              comboStep >= 2 ? [18, 12, 18, 12, 26] : comboStep === 1 ? [14, 14, 16] : [10, 14, 10]
            );
            return;
          }
          if (isHeavyWeapon) {
            navigator.vibrate(
              comboStep >= 2 ? [42, 20, 34] : comboStep === 1 ? [28, 16, 22] : [22, 14, 14]
            );
            return;
          }
        } catch {
          // ignore
        }
      }

      if (comboStep >= 2 || (isHeavyWeapon && comboStep === 1)) trigger('heavyHit');
      else if (comboStep === 1 || isHeavyWeapon) trigger('mediumHit');
      else trigger('lightHit');
    },
    lightHit: () => trigger('lightHit'),
    mediumHit: () => trigger('mediumHit'),
    heavyHit: () => trigger('heavyHit'),
    guardBlock: () => trigger('guardBlock'),
    perfectParry: () => trigger('perfectParry'),
    parryRiposte: () => trigger('parryRiposte'),
    guardBreak: () => trigger('guardBreak'),
    weaponClash: () => trigger('weaponClash'),
    clashGrind: () => trigger('clashGrind'),
    projectileDeflect: () => trigger('projectileDeflect'),
    armorLightning: () => trigger('armorLightning'),
    spiritOrbPickup: () => trigger('spiritOrbPickup'),
    multiKill: (count = 2) => {
      if (!enabled) return;
      if (!getCapacitorHaptics() && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const now = nowMs();
        const prev = lastTriggeredAt.get('multiKill');
        if (prev !== undefined && now - prev < 160) return;
        lastTriggeredAt.set('multiKill', now);
        try {
          const pattern =
            count >= 4
              ? [30, 18, 36, 18, 48, 20, 72]
              : count === 3
                ? [26, 18, 36, 18, 56]
                : [24, 20, 48];
          navigator.vibrate(pattern);
          return;
        } catch {
          // ignore
        }
      }
      trigger('multiKill');
    },
    wallSlam: () => trigger('wallSlam'),
    zenOverdrive: () => trigger('zenOverdrive'),
    lastBreath: () => trigger('lastBreath'),
    explosion: () => trigger('explosion'),
    specialTelegraph: () => trigger('specialTelegraph'),
    specialEruption: () => trigger('specialEruption'),
    stormCast: () => trigger('stormCast'),
    bossRage: () => trigger('bossRage'),
    bossShockwaveRing: () => trigger('bossShockwaveRing'),
    lastHitHeartbeat: () => trigger('lastHitHeartbeat'),
    ko: () => trigger('ko'),
    koGroundThud: () => trigger('koGroundThud'),
  };
}

export const hapticsEngine: HapticsEngine = createHapticsEngine();
