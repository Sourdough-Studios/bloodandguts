import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHapticsEngine, hapticsEngine } from './hapticsEngine';

describe('hapticsEngine', () => {
  const originalVibrate = navigator.vibrate;
  const originalCapacitor = (globalThis as Record<string, unknown>).Capacitor;

  beforeEach(() => {
    delete (globalThis as Record<string, unknown>).Capacitor;
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'vibrate', {
      value: originalVibrate,
      configurable: true,
      writable: true,
    });
    if (originalCapacitor !== undefined) {
      (globalThis as Record<string, unknown>).Capacitor = originalCapacitor;
    } else {
      delete (globalThis as Record<string, unknown>).Capacitor;
    }
    vi.restoreAllMocks();
  });

  it('no-ops safely when navigator.vibrate and Capacitor are unavailable', () => {
    Object.defineProperty(navigator, 'vibrate', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    const engine = createHapticsEngine();
    expect(engine.isEnabled()).toBe(true);
    expect(() => {
      engine.uiTap();
      engine.dash();
      engine.dashStrike();
      engine.comboStrike(0);
      engine.comboStrike(1);
      engine.comboStrike(2);
      engine.lightHit();
      engine.mediumHit();
      engine.heavyHit();
      engine.guardBlock();
      engine.perfectParry();
      engine.parryRiposte();
      engine.guardBreak();
      engine.weaponClash();
      engine.clashGrind();
      engine.projectileDeflect();
      engine.armorLightning();
      engine.spiritOrbPickup();
      engine.multiKill(3);
      engine.wallSlam();
      engine.zenOverdrive();
      engine.lastBreath();
      engine.explosion();
      engine.specialTelegraph();
      engine.specialEruption();
      engine.stormCast();
      engine.bossRage();
      engine.bossShockwaveRing();
      engine.lastHitHeartbeat();
      engine.ko();
      engine.koGroundThud();
    }).not.toThrow();
  });

  it('triggers distinct Web Vibration patterns and respects setEnabled(false)', () => {
    const vibrateSpy = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateSpy,
      configurable: true,
      writable: true,
    });

    const nowSpy = vi.spyOn(performance, 'now').mockReturnValue(1_000);
    const engine = createHapticsEngine();
    engine.lightHit();
    engine.heavyHit();
    engine.perfectParry();
    engine.guardBreak();
    engine.weaponClash();
    engine.projectileDeflect();
    engine.spiritOrbPickup();
    engine.dash();
    engine.explosion();
    engine.specialTelegraph();
    engine.specialEruption();
    engine.bossRage();
    engine.ko();
    engine.guardBlock();
    engine.uiTap();

    expect(vibrateSpy).toHaveBeenCalledTimes(15);

    // Weapon-aware comboStrike patterns (dagger flurry vs axe heavy)
    nowSpy.mockReturnValue(2_000);
    engine.comboStrike(2, 'dagger');
    expect(vibrateSpy).toHaveBeenLastCalledWith([18, 12, 18, 12, 26]);

    nowSpy.mockReturnValue(2_500);
    engine.comboStrike(2, 'axe');
    expect(vibrateSpy).toHaveBeenLastCalledWith([42, 20, 34]);

    // Rapid duplicate within cooldown window is throttled
    engine.comboStrike(2, 'axe');
    expect(vibrateSpy).toHaveBeenCalledTimes(17);

    // Escalating Multi-Kill haptic fanfare + throttle check
    nowSpy.mockReturnValue(3_000);
    engine.multiKill(4);
    expect(vibrateSpy).toHaveBeenLastCalledWith([30, 18, 36, 18, 48, 20, 72]);
    engine.multiKill(4);
    expect(vibrateSpy).toHaveBeenCalledTimes(18);

    // Wall-Slam, Zen Overdrive, Last Breath, Boss Shockwave Ring, Armor Lightning, Storm Cast
    nowSpy.mockReturnValue(4_000);
    engine.wallSlam();
    engine.zenOverdrive();
    engine.lastBreath();
    engine.bossShockwaveRing();
    engine.armorLightning();
    engine.stormCast();
    expect(vibrateSpy).toHaveBeenCalledTimes(24);

    // Disabled state blocks all triggers
    engine.setEnabled(false);
    expect(engine.isEnabled()).toBe(false);
    nowSpy.mockReturnValue(10_000);
    engine.ko();
    expect(vibrateSpy).toHaveBeenCalledTimes(24);
  });

  it('routes to Capacitor Haptics plugin when available in native iOS/iPadOS shell', () => {
    const impact = vi.fn(() => Promise.resolve());
    const notification = vi.fn(() => Promise.resolve());
    const vibrate = vi.fn(() => Promise.resolve());
    const webVibrate = vi.fn(() => true);

    Object.defineProperty(navigator, 'vibrate', {
      value: webVibrate,
      configurable: true,
      writable: true,
    });
    (globalThis as Record<string, unknown>).Capacitor = {
      Plugins: { Haptics: { impact, notification, vibrate } },
    };

    const engine = createHapticsEngine();
    engine.comboStrike(0);
    engine.comboStrike(1);
    engine.comboStrike(2);
    engine.dashStrike();
    engine.parryRiposte();
    engine.clashGrind();
    engine.lastHitHeartbeat();
    engine.koGroundThud();
    engine.heavyHit();
    engine.perfectParry();
    engine.ko();

    expect(impact).toHaveBeenCalledWith({ style: 'LIGHT' });
    expect(impact).toHaveBeenCalledWith({ style: 'MEDIUM' });
    expect(impact).toHaveBeenCalledWith({ style: 'HEAVY' });
    expect(notification).toHaveBeenCalledWith({ type: 'SUCCESS' });
    expect(vibrate).toHaveBeenCalledWith({ duration: 220 });
    expect(webVibrate).not.toHaveBeenCalled();
  });

  it('exports singleton hapticsEngine with full API', () => {
    expect(typeof hapticsEngine.lightHit).toBe('function');
    expect(typeof hapticsEngine.heavyHit).toBe('function');
    expect(typeof hapticsEngine.perfectParry).toBe('function');
    expect(typeof hapticsEngine.guardBlock).toBe('function');
    expect(typeof hapticsEngine.guardBreak).toBe('function');
    expect(typeof hapticsEngine.weaponClash).toBe('function');
    expect(typeof hapticsEngine.dash).toBe('function');
    expect(typeof hapticsEngine.dashStrike).toBe('function');
    expect(typeof hapticsEngine.comboStrike).toBe('function');
    expect(typeof hapticsEngine.parryRiposte).toBe('function');
    expect(typeof hapticsEngine.clashGrind).toBe('function');
    expect(typeof hapticsEngine.projectileDeflect).toBe('function');
    expect(typeof hapticsEngine.armorLightning).toBe('function');
    expect(typeof hapticsEngine.spiritOrbPickup).toBe('function');
    expect(typeof hapticsEngine.multiKill).toBe('function');
    expect(typeof hapticsEngine.wallSlam).toBe('function');
    expect(typeof hapticsEngine.zenOverdrive).toBe('function');
    expect(typeof hapticsEngine.lastBreath).toBe('function');
    expect(typeof hapticsEngine.lastHitHeartbeat).toBe('function');
    expect(typeof hapticsEngine.koGroundThud).toBe('function');
    expect(typeof hapticsEngine.explosion).toBe('function');
    expect(typeof hapticsEngine.specialTelegraph).toBe('function');
    expect(typeof hapticsEngine.specialEruption).toBe('function');
    expect(typeof hapticsEngine.stormCast).toBe('function');
    expect(typeof hapticsEngine.bossRage).toBe('function');
    expect(typeof hapticsEngine.bossShockwaveRing).toBe('function');
    expect(typeof hapticsEngine.ko).toBe('function');
  });
});
