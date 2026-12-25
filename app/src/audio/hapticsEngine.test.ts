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
      engine.lightHit();
      engine.heavyHit();
      engine.guardBlock();
      engine.perfectParry();
      engine.guardBreak();
      engine.weaponClash();
      engine.explosion();
      engine.specialEruption();
      engine.bossRage();
      engine.ko();
    }).not.toThrow();
  });

  it('triggers distinct Web Vibration patterns and respects setEnabled(false)', () => {
    const vibrateSpy = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateSpy,
      configurable: true,
      writable: true,
    });

    const engine = createHapticsEngine();
    engine.lightHit();
    engine.heavyHit();
    engine.perfectParry();
    engine.guardBreak();
    engine.weaponClash();
    engine.dash();
    engine.explosion();
    engine.specialEruption();
    engine.bossRage();
    engine.ko();
    engine.guardBlock();
    engine.uiTap();

    expect(vibrateSpy).toHaveBeenCalledTimes(12);

    // Rapid duplicate within cooldown window is throttled
    engine.lightHit();
    expect(vibrateSpy).toHaveBeenCalledTimes(12);

    // Disabled state blocks all triggers
    engine.setEnabled(false);
    expect(engine.isEnabled()).toBe(false);
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    engine.ko();
    expect(vibrateSpy).toHaveBeenCalledTimes(12);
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
    engine.heavyHit();
    engine.perfectParry();
    engine.ko();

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
    expect(typeof hapticsEngine.explosion).toBe('function');
    expect(typeof hapticsEngine.specialEruption).toBe('function');
    expect(typeof hapticsEngine.bossRage).toBe('function');
    expect(typeof hapticsEngine.ko).toBe('function');
  });
});
