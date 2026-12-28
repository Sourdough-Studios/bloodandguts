import { beforeEach, describe, expect, it } from 'vitest';
import { TIERS, createDefaultProfiles } from '../game/catalog';
import {
  hydrateProfile,
  useGameStore,
  verifyAdminAccessCode,
  verifyCreatorAccessCode,
} from './gameStore';

describe('Creator Access Code Gate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.getState().resetProfiles();
    useGameStore.setState({ creatorUnlocked: false, activeProfileId: 'normal' });
  });

  it('blocks switching to acer_creator while creatorUnlocked is false', () => {
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
    expect(useGameStore.getState().activeProfileId).toBe('normal');

    useGameStore.getState().switchProfile('acer_creator');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
  });

  it('rejects wrong or empty access codes and keeps creatorUnlocked false', () => {
    expect(verifyCreatorAccessCode('')).toBe(false);
    expect(verifyCreatorAccessCode('WRONG')).toBe(false);

    expect(useGameStore.getState().unlockCreatorProfile('')).toBe(false);
    expect(useGameStore.getState().unlockCreatorProfile('WRONG')).toBe(false);
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
    expect(useGameStore.getState().activeProfileId).toBe('normal');
  });

  it('accepts valid code (case-insensitive & trimmed), persists unlock, and switches to acer_creator', () => {
    expect(verifyCreatorAccessCode('ACER2026')).toBe(true);
    expect(verifyCreatorAccessCode(' acer2026 ')).toBe(true);

    const ok = useGameStore.getState().unlockCreatorProfile(' acer2026 ');
    expect(ok).toBe(true);
    expect(useGameStore.getState().creatorUnlocked).toBe(true);
    expect(useGameStore.getState().activeProfileId).toBe('acer_creator');
    expect(useGameStore.getState().allyAcer).toBe(false);
    expect(window.localStorage.getItem('bloodandguts_creator_unlocked_v1')).toBe('1');

    // Once unlocked, switching away and back works seamlessly
    useGameStore.getState().switchProfile('normal');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    useGameStore.getState().switchProfile('acer_creator');
    expect(useGameStore.getState().activeProfileId).toBe('acer_creator');
  });

  it('starts Peter (Admin) with Infinite Armor, Piercing Lightning, 5000 HB, 10 potions each, Tiers #1-#10, and smoothly migrates legacy saves', () => {
    const peter = useGameStore.getState().profiles.peter_admin;
    expect(peter.position).toBe('admin');
    expect(peter.equippedArmor).toBe('infinite');
    expect(peter.equippedWeaponTier).toBe('infinite');
    expect(peter.hydrobucks).toBe(5000);
    expect(peter.potions).toEqual({
      flame_resistance_potion: 10,
      water_bottle: 10,
      gold_resistance_potion: 10,
    });
    expect(peter.unlockedArmors).toEqual([
      'emerald',
      'gold',
      'flame',
      'electric',
      'amber',
      'obsidian',
      'adventurene',
      'creative',
      'god',
      'infinite',
    ]);
    expect(peter.unlockedArmors).not.toContain('shadow_king');
    expect(peter.unlockedArmors).not.toContain('golden_crown');
    expect(peter.unlockedWeapons).toContain('grenade');
    expect(peter.unlockedWeapons).toContain('grenade_launcher');
    expect(peter.unlockedWeapons).not.toContain('trident');
    expect(peter.unlockedWeapons).not.toContain('shurikens');
    expect(TIERS[peter.equippedArmor].armorLightning?.piercing).toBe(true);

    // Verify legacy saved peter_admin without 'infinite' upgrades cleanly via hydrateProfile
    const defaults = createDefaultProfiles();
    const migrated = hydrateProfile(defaults.peter_admin, {
      equippedArmor: 'emerald',
      equippedWeaponTier: 'emerald',
      unlockedArmors: ['emerald'],
      unlockedWeaponTiers: ['emerald'],
      unlockedWeapons: ['sword'],
      hydrobucks: 500,
      potions: {
        flame_resistance_potion: 3,
        water_bottle: 3,
        gold_resistance_potion: 3,
      },
    });
    expect(migrated.equippedArmor).toBe('infinite');
    expect(migrated.equippedWeaponTier).toBe('infinite');
    expect(migrated.unlockedArmors).toContain('infinite');
    expect(migrated.unlockedWeapons).toContain('grenade_launcher');
    expect(migrated.hydrobucks).toBe(5000);
    expect(migrated.potions.flame_resistance_potion).toBe(10);
  });

  it('awards 60 HB per cleared Dungeon Crawl floor and updates bestDungeonFloor on defeat', () => {
    const store = useGameStore.getState();
    store.resetProfiles();
    store.switchProfile('normal');
    store.startBattle('dungeon');

    const startHb = useGameStore.getState().profiles.normal.hydrobucks;
    const match = useGameStore.getState().activeMatch!;
    expect(match.mode).toBe('dungeon');
    expect(useGameStore.getState().matchHud?.dungeonFloor).toBe(1);

    // Simulate clearing 3 floors (reaching Floor 4) and then losing on Floor 4
    match.dungeonClearedFloors = 3;
    match.dungeonFloor = 4;
    useGameStore.getState().handleCombatEvents(
      [
        {
          type: 'match_end',
          outcome: 'defeat',
          winnerNames: ['Sword'],
          withAcer: false,
        },
      ],
      match,
    );

    const updated = useGameStore.getState().profiles.normal;
    expect(updated.hydrobucks).toBe(startHb + 180); // 60 * 3 cleared floors
    expect(updated.bestDungeonFloor).toBe(4);
    expect(useGameStore.getState().lastPrize?.hydrobucks).toBe(180);
  });

  it('gates Peter (Admin) profile behind secret access code (blocks while locked, rejects wrong codes, unlocks on PETER2026)', () => {
    window.localStorage.removeItem('bloodandguts_admin_unlocked_v1');
    useGameStore.setState({ adminUnlocked: false, activeProfileId: 'normal' });

    // Blocked while locked
    useGameStore.getState().switchProfile('peter_admin');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    expect(useGameStore.getState().adminUnlocked).toBe(false);

    // Wrong / empty codes fail
    expect(verifyAdminAccessCode('')).toBe(false);
    expect(verifyAdminAccessCode('WRONG')).toBe(false);
    expect(useGameStore.getState().unlockAdminProfile('')).toBe(false);
    expect(useGameStore.getState().unlockAdminProfile('WRONG')).toBe(false);
    expect(useGameStore.getState().adminUnlocked).toBe(false);

    // Valid code (case-insensitive & trimmed) unlocks, persists & switches to peter_admin
    expect(verifyAdminAccessCode('PETER2026')).toBe(true);
    expect(verifyAdminAccessCode(' peter2026 ')).toBe(true);
    const ok = useGameStore.getState().unlockAdminProfile(' peter2026 ');
    expect(ok).toBe(true);
    expect(useGameStore.getState().adminUnlocked).toBe(true);
    expect(useGameStore.getState().activeProfileId).toBe('peter_admin');
    expect(window.localStorage.getItem('bloodandguts_admin_unlocked_v1')).toBe('1');

    // Subsequent switching works freely
    useGameStore.getState().switchProfile('normal');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    useGameStore.getState().switchProfile('peter_admin');
    expect(useGameStore.getState().activeProfileId).toBe('peter_admin');
  });

  it('enforces Creator-only Golden Crown armor: blocks non-Creator buy/equip, strips legacy saves, and preserves on acer_creator', () => {
    const store = useGameStore.getState();
    store.resetProfiles();
    store.switchProfile('normal');

    // Non-Creator cannot buy or equip Golden Crown
    expect(store.buyArmor('golden_crown').ok).toBe(false);
    store.equipArmor('golden_crown');
    expect(useGameStore.getState().getActiveProfile().equippedArmor).toBe('emerald');

    // Legacy save hydration strips golden_crown from non-Creators and falls back cleanly
    const defaults = createDefaultProfiles();
    const stripped = hydrateProfile(defaults.normal, {
      unlockedArmors: ['emerald', 'shadow_king', 'golden_crown'],
      unlockedWeaponTiers: ['emerald', 'shadow_king', 'golden_crown'],
      equippedArmor: 'golden_crown',
      equippedWeaponTier: 'golden_crown',
    });
    expect(stripped.unlockedArmors).not.toContain('golden_crown');
    expect(stripped.unlockedWeaponTiers).not.toContain('golden_crown');
    expect(stripped.equippedArmor).toBe('shadow_king');
    expect(stripped.equippedWeaponTier).toBe('shadow_king');

    // Acer (Creator) retains Golden Crown
    const acerHydrated = hydrateProfile(defaults.acer_creator, defaults.acer_creator);
    expect(acerHydrated.unlockedArmors).toContain('golden_crown');
    expect(acerHydrated.equippedArmor).toBe('golden_crown');
  });
});
