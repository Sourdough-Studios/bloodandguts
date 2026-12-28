import { describe, expect, it, beforeEach } from 'vitest';
import {
  ARENA_RADIUS,
  BATTLE_START_CALLOUT,
  POTIONS,
  POSITIONS_OF_POWER,
  SPECIAL_ABILITIES,
  TIER_ORDER,
  TIERS,
  WEAPON_ORDER,
  WEAPONS,
  calculateWinStreakBonus,
  createDefaultProfiles,
  getMaxHitsForPosition,
  getSamuraiMasteryTitle,
  getWeaponDisplayName,
  hasStormArmor,
} from './catalog';
import {
  ARENA_PILLARS,
  DUNGEON_MAX_FLOOR,
  FFA_STORM_MIN_RADIUS,
  FFA_STORM_START_SECONDS,
  RANGED_VOLLEY_BREATH_SECONDS,
  SMOKE_BLIND_DURATION,
  SMOKE_BOMB_COOLDOWN,
  SMOKE_CLOUD_DURATION,
  SMOKE_CLOUD_RADIUS,
  SMOKE_STEALTH_DURATION,
  STORM_RADIUS,
  advanceTournamentBracket,
  calculateStyleRank,
  createMatch,
  createTournamentBracket,
  generateVictoryPrize,
  getAiDefensiveIq,
  getArenaPillarsForMode,
  hasZeroRecharge,
  stepMatch,
  triggerDrinkPotion,
  triggerSpecialAbility,
} from './combatEngine';
import { buildMatchHudSnapshot, hydrateProfile, useGameStore } from '../store/gameStore';
import type { CombatEvent, CombatMode, PlayerInput, PotionId, TierId, WeaponId } from './types';

const IDLE_INPUT: PlayerInput = {
  moveX: 0,
  moveZ: 0,
  attack: false,
  dash: false,
  useSpecial: false,
  drinkPotion: null,
};

function makeSeededRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('Blood and Guts Catalog & Rules', () => {
  it('defines all 12 Armor & Weapon Tiers in exact worst->best order with rarity-scaled prices and win-only Golden Crown', () => {
    expect(TIER_ORDER).toEqual([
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
      'shadow_king',
      'golden_crown',
    ]);
    expect(TIER_ORDER).toHaveLength(12);
    expect(TIERS.emerald.starter).toBe(true);
    expect(TIERS.emerald.price).toBe(0);
    expect(TIERS.golden_crown.creatorOnly).toBe(true);
    expect(TIERS.golden_crown.winOnly).toBeUndefined();

    // Non-win-only shop tiers increase strictly in Hydrobucks price
    const shopTiers = TIER_ORDER.slice(1, 11);
    for (let i = 1; i < shopTiers.length; i += 1) {
      expect(TIERS[shopTiers[i]].price).toBeGreaterThan(TIERS[shopTiers[i - 1]].price);
    }

    // Every tier has complete material descriptors for 3D PBR rendering
    for (const id of TIER_ORDER) {
      const mat = TIERS[id].material;
      expect(mat.primaryHex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(mat.accentHex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(mat.emissiveHex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(mat.metalness).toBeGreaterThanOrEqual(0);
      expect(mat.roughness).toBeGreaterThanOrEqual(0);
    }
  });

  it('defines all 10 Weapons with exact availability flags and displayName = weapon name', () => {
    expect(WEAPON_ORDER).toEqual([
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
    ]);
    expect(WEAPON_ORDER).toHaveLength(10);

    expect(WEAPONS.grenade.mustBuy).toBe(true);
    expect(WEAPONS.grenade_launcher.mustBuy).toBe(true);
    expect(WEAPONS.trident.winOnly).toBe(true);
    expect(WEAPONS.shurikens.creatorOnly).toBe(true);

    expect(getWeaponDisplayName('sword')).toBe('Sword');
    expect(getWeaponDisplayName('shurikens')).toBe('Shurikens');
    expect(getWeaponDisplayName('grenade_launcher')).toBe('Grenade Launcher');
  });

  it('maps all 3 Special Abilities 1-to-1 to their Counter Potions', () => {
    expect(SPECIAL_ABILITIES.lava_rise.counterPotion).toBe('flame_resistance_potion');
    expect(SPECIAL_ABILITIES.gold_shot.counterPotion).toBe('gold_resistance_potion');
    expect(SPECIAL_ABILITIES.air_burn.counterPotion).toBe('water_bottle');

    expect(POTIONS.flame_resistance_potion.countersAbility).toBe('lava_rise');
    expect(POTIONS.gold_resistance_potion.countersAbility).toBe('gold_shot');
    expect(POTIONS.water_bottle.countersAbility).toBe('air_burn');
  });

  it('enforces exact hit-based HP for all 4 Positions of Power (5 / 10 / 15 / 30)', () => {
    expect(POSITIONS_OF_POWER.normal.maxHits).toBe(5);
    expect(POSITIONS_OF_POWER.admin.maxHits).toBe(10);
    expect(POSITIONS_OF_POWER.god.maxHits).toBe(15);
    expect(POSITIONS_OF_POWER.creator.maxHits).toBe(30);

    expect(getMaxHitsForPosition('normal')).toBe(5);
    expect(getMaxHitsForPosition('admin')).toBe(10);
    expect(getMaxHitsForPosition('god')).toBe(15);
    expect(getMaxHitsForPosition('creator')).toBe(30);
  });

  it('configures Normal, Peter (Admin), and Acer (Creator) profiles accurately', () => {
    const profiles = createDefaultProfiles();

    expect(profiles.normal.position).toBe('normal');
    expect(profiles.normal.equippedArmor).toBe('emerald');
    expect(profiles.normal.hydrobucks).toBe(150);

    expect(profiles.peter_admin.position).toBe('admin');
    expect(getMaxHitsForPosition(profiles.peter_admin.position)).toBe(10);
    expect(profiles.peter_admin.hydrobucks).toBe(5000);
    expect(profiles.peter_admin.equippedArmor).toBe('infinite');
    expect(profiles.peter_admin.equippedWeaponTier).toBe('infinite');

    expect(profiles.acer_creator.position).toBe('creator');
    expect(getMaxHitsForPosition(profiles.acer_creator.position)).toBe(30);
    expect(profiles.acer_creator.subtitle).toBe('Creator · 30 Hits · ∞ Hydrobucks');
    expect(profiles.acer_creator.equippedWeapon).toBe('shurikens');
    expect(profiles.acer_creator.equippedArmor).toBe('golden_crown');
    expect(profiles.acer_creator.equippedSpecial).toBe('gold_shot');
    expect(profiles.acer_creator.infiniteHydrobucks).toBe(true);
    expect(profiles.acer_creator.infinitePotions).toBe(true);
  });
});

describe('Combat Engine Simulation', () => {
  it('emits 3-2-1 countdown ticks and "Blood and Guts, Go!" on battle start and transitions intro -> fighting', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(1) });
    expect(match.phase).toBe('intro');

    const introEvents: CombatEvent[] = [];
    for (let i = 0; i < 45; i += 1) {
      introEvents.push(...stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(1)));
    }
    expect(introEvents.some((e) => e.type === 'countdown_tick' && e.value === 3)).toBe(true);
    expect(introEvents.some((e) => e.type === 'countdown_tick' && e.value === 2)).toBe(true);
    expect(introEvents.some((e) => e.type === 'countdown_tick' && e.value === 1)).toBe(true);
    expect(introEvents.some((e) => e.type === 'battle_start' && e.message === BATTLE_START_CALLOUT)).toBe(true);
    expect(match.phase).toBe('fighting');
  });

  it('decrements exact hit-based HP, applies hitstop/knockback, enters 0.85s KO slow-mo beat, and emits "<WEAPON NAME> KO!"', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(2) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    expect(player.maxHits).toBe(5);
    expect(enemy.maxHits).toBe(15);

    // Place player right next to enemy and swing sword 15 times (Elite 1v1 rival is God = 15 HP)
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.specialCooldown = 99;
    enemy.attackCooldown = 99;

    const allEvents: CombatEvent[] = [];
    for (let strike = 0; strike < 15; strike += 1) {
      match.hitstopTimer = 0;
      enemy.invulnTimer = 0;
      enemy.guardActive = false;
      player.attackCooldown = 0;
      player.x = 0;
      player.z = 0;
      enemy.x = 0;
      enemy.z = -1.8;
      const evs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(2));
      allEvents.push(...evs);
    }

    expect(enemy.hitsRemaining).toBe(0);
    expect(enemy.alive).toBe(false);

    const koEvent = allEvents.find((e) => e.type === 'ko' && e.fighterId === enemy.id);
    expect(koEvent).toBeDefined();
    if (koEvent && koEvent.type === 'ko') {
      expect(koEvent.message).toBe(`${enemy.displayName.toUpperCase()} KO!`);
    }
    // Enters 0.85s dramatic KO slow-mo beat first
    expect(match.phase).toBe('ko_finish');
    for (let i = 0; i < 20; i += 1) {
      stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(2));
    }
    expect(match.phase).toBe('ended');
    expect(match.outcome).toBe('victory');
  });

  it('blocks incoming Special Ability when defender drinks the exact counter potion in time, and deals damage if not', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(3) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.specialAbility = 'lava_rise';
    enemy.specialCooldown = 0;
    enemy.x = 0;
    enemy.z = -4;
    player.x = 0;
    player.z = 0;

    const castEvents: CombatEvent[] = [];
    const cast = triggerSpecialAbility(enemy, match.fighters, match.specialCasts, castEvents);
    expect(cast).not.toBeNull();
    expect(cast?.counterPotion).toBe('flame_resistance_potion');

    // Drink Flame Resistance Potion right before Lava Rise resolves
    const drinkEvents: CombatEvent[] = [];
    const drank = triggerDrinkPotion(player, 'flame_resistance_potion', drinkEvents);
    expect(drank).toBe(true);
    expect(player.potions.flame_resistance_potion).toBe(1);

    // Duplicate press while shield is already armed should NOT burn a second potion
    const dupEvents: CombatEvent[] = [];
    const drankAgain = triggerDrinkPotion(player, 'flame_resistance_potion', dupEvents);
    expect(drankAgain).toBe(false);
    expect(player.potions.flame_resistance_potion).toBe(1);
    expect(dupEvents.some((e) => e.type === 'action_feedback' && e.kind === 'potion_already_active')).toBe(true);

    // Set specialCooldown to 6s so we verify the -3s perfect-counter refund
    player.specialCooldown = 6;

    // Step through the 1.5s telegraph window
    const resolveEvents: CombatEvent[] = [];
    for (let i = 0; i < 35; i += 1) {
      enemy.attackCooldown = 99;
      resolveEvents.push(...stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(3)));
    }

    // Player took 0 damage, got -3s Special CD refund, and emitted special_countered!
    expect(player.hitsRemaining).toBe(5);
    expect(player.specialCooldown).toBeLessThan(2.0);
    expect(
      resolveEvents.some(
        (e) =>
          e.type === 'special_countered' &&
          e.defenderId === player.id &&
          e.abilityId === 'lava_rise' &&
          e.potionId === 'flame_resistance_potion',
      ),
    ).toBe(true);

    // Now test unblocked Air Burn -> deals 2 hits!
    enemy.specialAbility = 'air_burn';
    enemy.specialCooldown = 0;
    player.activeCounterPotion = null;
    player.activeCounterTimer = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -4;
    triggerSpecialAbility(enemy, match.fighters, match.specialCasts, []);

    for (let i = 0; i < 35; i += 1) {
      enemy.attackCooldown = 99;
      stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(3));
    }
    expect(player.hitsRemaining).toBe(3);
  });

  it('supports 8-fighter 3-round tournament bracket progression and win-only prize drops', () => {
    const profiles = createDefaultProfiles();
    const bracket1 = createTournamentBracket(profiles.normal, makeSeededRng(5));
    expect(bracket1.participants).toHaveLength(8);
    expect(bracket1.round).toBe(1);
    expect(bracket1.roundName).toBe('Quarterfinal');

    const bracket2 = advanceTournamentBracket(bracket1, true);
    expect(bracket2.round).toBe(2);
    expect(bracket2.roundName).toBe('Semifinal');

    const bracket3 = advanceTournamentBracket(bracket2, true);
    expect(bracket3.round).toBe(3);
    expect(bracket3.roundName).toBe('Grand Final');

    const finalPrize = generateVictoryPrize('tournament', profiles.normal, 3, makeSeededRng(5));
    expect(finalPrize.hydrobucks).toBeGreaterThanOrEqual(350);
    expect(finalPrize.unlockedWeapons).toContain('trident');

    const bossPrize = generateVictoryPrize('shadow_king', profiles.normal, undefined, makeSeededRng(5));
    expect(bossPrize.hydrobucks).toBe(500);
    expect(bossPrize.unlockedArmors).toContain('shadow_king');
    expect(bossPrize.unlockedArmors).not.toContain('golden_crown');
  });

  it('assigns distinct weapon names to every fighter in FFA and 1v1 so every KO banner is unmistakable', () => {
    const profiles = createDefaultProfiles();
    for (let seed = 1; seed <= 10; seed += 1) {
      const ffa = createMatch({ mode: 'ffa', profile: profiles.normal, rng: makeSeededRng(seed) });
      const names = ffa.fighters.map((f) => f.displayName);
      expect(new Set(names).size).toBe(names.length);

      const duel = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(seed) });
      const duelNames = duel.fighters.map((f) => f.displayName);
      expect(new Set(duelNames).size).toBe(2);
    }
  });

  it('scales co-op enemy/boss HP when Acer is an ally, prices potions at 20 HB, and omits redundant +HB for Creator profile', () => {
    const profiles = createDefaultProfiles();
    expect(POTIONS.flame_resistance_potion.price).toBe(20);
    expect(POTIONS.water_bottle.price).toBe(20);
    expect(POTIONS.gold_resistance_potion.price).toBe(20);

    const coopBoss = createMatch({
      mode: 'shadow_king',
      profile: profiles.normal,
      allyAcer: true,
      rng: makeSeededRng(9),
    });
    const boss = coopBoss.fighters.find((f) => f.isBoss)!;
    expect(boss.maxHits).toBe(20); // 15 base + 5 co-op bonus

    const creatorPrize = generateVictoryPrize('1v1', profiles.acer_creator, undefined, makeSeededRng(9));
    expect(creatorPrize.hydrobucks).toBe(0);
    expect(creatorPrize.isCreatorProfile).toBe(true);
    expect(Object.keys(creatorPrize.potions)).toHaveLength(0);
  });

  it('enforces 0.65s post-hit invulnerability, Guard Block, Perfect Parry (95ms hitstop + stagger + Flow), Heavy Guard-Break, and Weapon Clash', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(11) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.weaponId = 'sword';
    enemy.specialCooldown = 99;
    enemy.attackCooldown = 99;

    // 1. Dynamic invuln: Combo 1 sets 0.22s invuln (allows rhythmic 1-2-3 combos without whiffing, while preventing same-frame double hits)
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(11));
    expect(enemy.hitsRemaining).toBe(14);
    expect(enemy.invulnTimer).toBeGreaterThan(0.18);
    expect(enemy.invulnTimer).toBeLessThanOrEqual(0.25);

    // Immediate second swing while enemy has invulnTimer > 0 deals 0 extra hits
    match.hitstopTimer = 0;
    player.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(11));
    expect(enemy.hitsRemaining).toBe(14);

    // 2. Guard Block absorbs normal strike (0 HP lost, -1 guardStamina)
    enemy.invulnTimer = 0;
    enemy.guardActive = true;
    enemy.aiGuardHoldTimer = 2.0;
    enemy.parryWindowTimer = 0;
    enemy.guardStamina = 3;
    match.hitstopTimer = 0;
    player.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const blockEvents = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(11));
    expect(enemy.hitsRemaining).toBe(14);
    expect(enemy.guardStamina).toBe(2);
    expect(blockEvents.some((e) => e.type === 'guard_block')).toBe(true);

    // 3. Heavy Guard-Break (0.42s windup) SHATTERS Guard!
    match.hitstopTimer = 0;
    player.attackCooldown = 0;
    enemy.guardActive = true;
    enemy.aiGuardHoldTimer = 2.0;
    enemy.parryWindowTimer = 0;
    enemy.x = 0;
    enemy.z = -2.0;
    const windupEvents = stepMatch(match, { ...IDLE_INPUT, heavyAttack: true }, 0.016, makeSeededRng(11));
    expect(windupEvents.some((e) => e.type === 'heavy_windup')).toBe(true);
    expect(player.heavyPending).toBe(true);

    const heavyEvents: CombatEvent[] = [];
    for (let i = 0; i < 12; i += 1) {
      enemy.x = 0;
      enemy.z = -2.0;
      enemy.guardActive = true;
      enemy.aiGuardHoldTimer = 2.0;
      enemy.parryWindowTimer = 0;
      heavyEvents.push(...stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(11)));
    }
    expect(heavyEvents.some((e) => e.type === 'guard_break')).toBe(true);
    expect(enemy.guardStamina).toBe(0);
    expect(enemy.hitsRemaining).toBe(13);
    expect(match.combatStats.guardBreaks).toBe(1);

    // 4. Perfect Parry (240ms window): 0 HP lost, 95ms hitstop, staggers attacker, +35% Special refund, +2 Flow
    match.hitstopTimer = 0;
    player.invulnTimer = 0;
    player.guardStamina = 3;
    player.wasGuarding = false;
    player.specialCooldown = 8.0;
    player.flowCount = 0;
    player.x = 0;
    player.z = 0;
    enemy.action = 'idle';
    enemy.actionTimer = 0;
    enemy.guardActive = false;
    enemy.aiGuardHoldTimer = 0;
    enemy.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const parryEvents = stepMatch(match, { ...IDLE_INPUT, guard: true }, 0.016, () => 0.99);
    expect(parryEvents.some((e) => e.type === 'perfect_parry')).toBe(true);
    expect(player.hitsRemaining).toBe(5);
    expect(enemy.action).toBe('staggered');
    expect(player.flowCount).toBeGreaterThanOrEqual(2);
    expect(player.specialCooldown).toBeLessThan(5.5);
    expect(match.combatStats.parries).toBe(1);

    // 5. Simultaneous Weapon Clash bounces both fighters back with 0 HP lost
    match.hitstopTimer = 0;
    player.invulnTimer = 0;
    player.riposteTimer = 0;
    player.guardActive = false;
    player.action = 'idle';
    player.actionTimer = 0;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.invulnTimer = 0;
    enemy.action = 'attack';
    enemy.swingActiveTimer = 0.15;
    enemy.attackCooldown = 99;
    enemy.x = 0;
    enemy.z = -1.8;
    const clashEvents = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(11));
    expect(clashEvents.some((e) => e.type === 'weapon_clash')).toBe(true);
    expect(enemy.hitsRemaining).toBe(13);
    expect(match.combatStats.clashes).toBe(1);
  });

  it('triggers Shadow King Phase 2 Rage at <=50% HP and calculates Style Rank (S / A / B) + bonus HB', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'shadow_king', profile: profiles.normal, rng: makeSeededRng(14) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const boss = match.fighters.find((f) => f.isBoss)!;
    expect(boss.bossPhase).toBe(1);
    expect(boss.maxHits).toBe(15);

    // Bring boss down to 9 hits (above 50%) then land 1 hit to cross <= 8 hits (50% of 15 = ceil 8)
    boss.hitsRemaining = 9;
    boss.invulnTimer = 0;
    boss.guardActive = false;
    boss.attackCooldown = 99;
    boss.specialCooldown = 99;
    player.x = 0;
    player.z = 0;
    boss.x = 0;
    boss.z = -1.8;

    const rageEvents = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(14));
    expect(boss.hitsRemaining).toBe(8);
    expect(boss.bossPhase).toBe(2);
    expect(boss.invulnTimer).toBeGreaterThanOrEqual(0.8);
    expect(rageEvents.some((e) => e.type === 'boss_rage' && e.fighterId === boss.id)).toBe(true);

    // Verify Style Rank calculation: S (>=8), A (>=4), B (<4), and 0 HB for Creator
    expect(
      calculateStyleRank({ parries: 2, guardBreaks: 1, clashes: 0, potionCounters: 0, wallSlams: 0, maxFlow: 2 }, false),
    ).toEqual({ styleRank: 'S', styleBonusHb: 75 });
    expect(
      calculateStyleRank({ parries: 1, guardBreaks: 0, clashes: 0, potionCounters: 0, wallSlams: 0, maxFlow: 2 }, false),
    ).toEqual({ styleRank: 'A', styleBonusHb: 40 });
    expect(
      calculateStyleRank({ parries: 0, guardBreaks: 0, clashes: 0, potionCounters: 0, wallSlams: 0, maxFlow: 1 }, false),
    ).toEqual({ styleRank: 'B', styleBonusHb: 15 });
    expect(
      calculateStyleRank({ parries: 3, guardBreaks: 2, clashes: 1, potionCounters: 1, wallSlams: 1, maxFlow: 5 }, true),
    ).toEqual({ styleRank: 'S', styleBonusHb: 0 });
  });

  it('supports 3-hit rhythmic auto-combo (0.22s combo vs 0.65s finisher invuln), Dash-Strike Iaijutsu lunge, and Parry Riposte', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(21) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.maxHits = 10;
    enemy.hitsRemaining = 10;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 1. 3-Hit Auto-Combo: comboStep 0 -> 1 -> 2, with 0.22s invuln on hits 1-2 and 0.65s on Finisher 3!
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const hit1 = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(21));
    expect(hit1.some((e) => e.type === 'attack' && e.attackKind === 'combo_1' && e.comboStep === 0)).toBe(true);
    expect(enemy.invulnTimer).toBeLessThanOrEqual(0.25);

    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    player.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const hit2 = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(21));
    expect(hit2.some((e) => e.type === 'attack' && e.attackKind === 'combo_2' && e.comboStep === 1)).toBe(true);
    expect(enemy.invulnTimer).toBeLessThanOrEqual(0.25);

    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    player.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const hit3 = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(21));
    expect(hit3.some((e) => e.type === 'attack' && e.attackKind === 'combo_3' && e.comboStep === 2)).toBe(true);
    expect(enemy.invulnTimer).toBeGreaterThan(0.5); // Full 0.65s Finisher invuln!

    // 2. Dash-Strike Iaijutsu Lunge (+2.4u forward burst)
    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    player.x = 0;
    player.z = 4;
    player.dashCooldown = 0;
    player.attackCooldown = 0;
    enemy.x = 0;
    enemy.z = -1.5;
    stepMatch(match, { ...IDLE_INPUT, moveZ: -1, dash: true }, 0.016, makeSeededRng(21));
    expect(player.action).toBe('dash');
    const dashStrikeEvents = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(21));
    expect(dashStrikeEvents.some((e) => e.type === 'dash_strike')).toBe(true);
    expect(player.action).toBe('dash_strike');

    // 3. Parry Riposte (auto-closes onto staggered attacker + +50% Special refund)
    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    player.x = 0;
    player.z = 0;
    player.wasGuarding = false;
    player.guardStamina = 3;
    player.specialCooldown = 9.0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.action = 'idle';
    enemy.attackCooldown = 0;
    enemy.weaponId = 'sword';
    const parryEvs = stepMatch(match, { ...IDLE_INPUT, guard: true }, 0.016, () => 0.99);
    expect(parryEvs.some((e) => e.type === 'perfect_parry')).toBe(true);
    expect(player.action).toBe('parry_flash');
    expect(player.riposteTimer).toBeGreaterThan(0.4);

    match.hitstopTimer = 0;
    const cdBeforeRiposte = player.specialCooldown;
    const riposteEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, () => 0.99);
    expect(riposteEvs.some((e) => e.type === 'parry_riposte')).toBe(true);
    expect(player.action).toBe('parry_riposte');
    expect(player.specialCooldown).toBeLessThan(cdBeforeRiposte - 3.0);
  });

  it('implements distinct Phase 2 tactical loops across weapons (Spear tipper, Axe poise, Crossbow Dash-Reload, Grenade bounce, Trident 3rd-hit surge, Shuriken ricochet)', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(31) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.maxHits = 20;
    enemy.hitsRemaining = 20;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 1. Spear Tipper Sweetspot (outer 35% of 4.9u reach -> >=3.185u grants +1 bonus Flow & weapon_special_proc 'tipper')
    player.weaponId = 'spear';
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -4.0;
    player.flowCount = 0;
    const tipperEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(31));
    expect(tipperEvs.some((e) => e.type === 'weapon_special_proc' && e.kind === 'tipper')).toBe(true);
    expect(player.flowCount).toBeGreaterThanOrEqual(2);

    // 2. Axe Unstoppable Poise absorbs 1 light hit during heavy_windup without canceling windup!
    match.hitstopTimer = 0;
    player.weaponId = 'axe';
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.weaponId = 'sword';
    enemy.attackCooldown = 99;
    stepMatch(match, { ...IDLE_INPUT, heavyAttack: true }, 0.016, makeSeededRng(31));
    expect(player.heavyPending).toBe(true);
    expect(player.poiseCharges).toBe(1);
    enemy.attackCooldown = 0;
    const poiseEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.99);
    expect(poiseEvs.some((e) => e.type === 'weapon_special_proc' && e.kind === 'poise')).toBe(true);
    expect(player.heavyPending).toBe(true); // Windup NOT canceled!
    expect(player.poiseCharges).toBe(0);

    // 3. Crossbow Dash-Reload resets attackCooldown to 0 on Dash!
    match.hitstopTimer = 0;
    player.heavyPending = false;
    player.action = 'idle';
    player.actionTimer = 0;
    player.weaponId = 'crossbow';
    player.attackCooldown = 0.6;
    player.dashCooldown = 0;
    const reloadEvs = stepMatch(match, { ...IDLE_INPUT, dash: true }, 0.016, makeSeededRng(31));
    expect(reloadEvs.some((e) => e.type === 'weapon_special_proc' && e.kind === 'dash_reload')).toBe(true);
    expect(player.attackCooldown).toBe(0);

    // 4. Trident 3rd-hit Surge: hits 1-2 are melee only, hit 3 hurls a piercing surge projectile!
    match.hitstopTimer = 0;
    match.projectiles = [];
    player.weaponId = 'trident';
    player.action = 'idle';
    player.actionTimer = 0;
    player.comboStep = 0;
    player.comboWindowTimer = 0;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -10;
    enemy.attackCooldown = 99;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(31));
    expect(match.projectiles).toHaveLength(0);
    player.attackCooldown = 0;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(31));
    expect(match.projectiles).toHaveLength(0);
    player.attackCooldown = 0;
    const surgeEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(31));
    expect(surgeEvs.some((e) => e.type === 'weapon_special_proc' && e.kind === 'trident_surge')).toBe(true);
    expect(match.projectiles).toHaveLength(1);
    expect(match.projectiles[0].piercing).toBe(true);

    // 5. Grenade 1 ground bounce + 0.55s fuse!
    match.hitstopTimer = 0;
    match.projectiles = [];
    player.weaponId = 'grenade';
    player.comboStep = 0;
    player.comboWindowTimer = 0;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 18;
    enemy.z = 0;
    stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: 0 }, 0.016, makeSeededRng(31));
    expect(match.projectiles).toHaveLength(1);
    expect(match.projectiles[0].bouncesRemaining).toBe(1);
    let bounced = false;
    for (let i = 0; i < 40; i += 1) {
      const evs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(31));
      if (evs.some((e) => e.type === 'projectile_bounce' && e.weaponId === 'grenade')) {
        bounced = true;
        break;
      }
    }
    expect(bounced).toBe(true);

    // 6. Shurikens 3rd combo hit fires 10-star Lightning Ricochet Fan that bounces off arena perimeter!
    match.hitstopTimer = 0;
    match.projectiles = [];
    player.weaponId = 'shurikens';
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 20.0;
    const fanEvs = stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: 0 }, 0.016, makeSeededRng(31));
    expect(fanEvs.some((e) => e.type === 'weapon_special_proc' && e.kind === 'shuriken_fan')).toBe(true);
    const shurikenProjs = match.projectiles.filter((p) => p.isLightningShuriken);
    expect(shurikenProjs).toHaveLength(10);
    expect(shurikenProjs[0].boltColorHex).toBe('#ffd700');
    expect(shurikenProjs[0].bouncesRemaining).toBe(1);
    let ricocheted = false;
    for (let i = 0; i < 15; i += 1) {
      const evs = stepMatch(match, IDLE_INPUT, 0.03, makeSeededRng(31));
      if (evs.some((e) => e.type === 'projectile_bounce' && e.weaponId === 'shurikens')) {
        ricocheted = true;
        break;
      }
    }
    expect(ricocheted).toBe(true);
  });

  it('triggers LAST HIT! climax tension, Clash Standoff micro-advantage, and AI heavy whiff-recovery', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(41) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.weaponId = 'sword';
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 1. LAST HIT! climax when final enemy drops to 1 HP
    enemy.hitsRemaining = 2;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const lastHitEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(41));
    expect(enemy.hitsRemaining).toBe(1);
    expect(match.lastHitTension).toBe(true);
    expect(lastHitEvs.some((e) => e.type === 'last_hit_tension' && e.fighterId === enemy.id)).toBe(true);

    // 2. Clash Standoff 0.35s window + first tapper wins +1.6u advantage lunge!
    match.hitstopTimer = 0;
    enemy.hitsRemaining = 4;
    player.x = 0;
    player.z = 0;
    player.attackCooldown = 0;
    player.riposteTimer = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.invulnTimer = 0;
    enemy.swingActiveTimer = 0.15;
    const clashEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(41));
    expect(clashEvs.some((e) => e.type === 'weapon_clash')).toBe(true);
    expect(player.clashStandoffTimer).toBeGreaterThan(0.3);
    expect(enemy.clashStandoffTimer).toBeGreaterThan(0.3);

    match.hitstopTimer = 0;
    const zBeforeAdvantage = player.z;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(41));
    expect(player.clashStandoffTimer).toBe(0);
    expect(enemy.clashStandoffTimer).toBe(0);
    // Player lunged forward significantly toward enemy (-Z)
    expect(player.z).toBeLessThan(zBeforeAdvantage - 1.5);

    // 3. AI Heavy Whiff-Recovery (0.35s open punish window when AI heavy misses!)
    match.hitstopTimer = 0;
    enemy.heavyPending = true;
    enemy.heavyWindupTimer = 0.01;
    enemy.x = 0;
    enemy.z = -12;
    player.x = 0;
    player.z = 12;
    stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(41));
    expect(enemy.whiffRecoveryTimer).toBeGreaterThan(0.3);
    expect(enemy.action).toBe('staggered');
  });
});

describe('Game Store Shop & Profile Integrity', () => {
  beforeEach(() => {
    useGameStore.getState().resetProfiles();
  });

  it('enforces shop rules: blocks win-only Golden Crown & Trident, blocks Creator-only Shurikens, honors infinite Hydrobucks on Acer', () => {
    const store = useGameStore.getState();

    // Normal profile starts with 150 Hydrobucks
    expect(store.buyArmor('golden_crown').ok).toBe(false);
    expect(store.buyWeapon('trident').ok).toBe(false);
    expect(store.buyWeapon('shurikens').ok).toBe(false);

    // Can buy Gold armor (120 Hydrobucks)
    expect(store.buyArmor('gold').ok).toBe(true);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(30);
    expect(useGameStore.getState().getActiveProfile().equippedArmor).toBe('gold');

    // Cannot buy Grenade (350 Hydrobucks) with 30 remaining
    expect(useGameStore.getState().buyWeapon('grenade').ok).toBe(false);

    // Switch to Peter Admin (10 hits, Infinite Armor, 5000 HB, shop weapons already unlocked -> can equip Grenade directly & buy potions!)
    useGameStore.setState({ adminUnlocked: true });
    useGameStore.getState().switchProfile('peter_admin');
    expect(useGameStore.getState().getActiveProfile().position).toBe('admin');
    expect(useGameStore.getState().getActiveProfile().equippedArmor).toBe('infinite');
    expect(useGameStore.getState().getActiveProfile().unlockedWeapons).toContain('grenade');
    useGameStore.getState().equipWeapon('grenade');
    expect(useGameStore.getState().getActiveProfile().equippedWeapon).toBe('grenade');
    expect(useGameStore.getState().buyPotion('water_bottle').ok).toBe(true);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(4980);

    // Switch to Acer Creator (20 hits, infinite Hydrobucks, Golden Crown + Shurikens + Gold Shot)
    useGameStore.setState({ creatorUnlocked: true });
    useGameStore.getState().switchProfile('acer_creator');
    const acer = useGameStore.getState().getActiveProfile();
    expect(acer.position).toBe('creator');
    expect(acer.infiniteHydrobucks).toBe(true);
    expect(acer.equippedArmor).toBe('golden_crown');
    expect(acer.equippedWeapon).toBe('shurikens');
    expect(acer.equippedSpecial).toBe('gold_shot');

    // View mode cycling: 3d -> 2.5d -> 2d -> 3d
    useGameStore.getState().setViewMode('3d');
    expect(useGameStore.getState().viewMode).toBe('3d');
    useGameStore.getState().cycleViewMode();
    expect(useGameStore.getState().viewMode).toBe('2.5d');
    useGameStore.getState().cycleViewMode();
    expect(useGameStore.getState().viewMode).toBe('2d');
    useGameStore.getState().cycleViewMode();
    expect(useGameStore.getState().viewMode).toBe('3d');

    // Audio & haptics settings defaults & clamping
    expect(useGameStore.getState().musicVolume).toBe(0.55);
    expect(useGameStore.getState().sfxVolume).toBe(0.85);
    expect(useGameStore.getState().hapticsEnabled).toBe(true);
    useGameStore.getState().setMusicVolume(1.5);
    expect(useGameStore.getState().musicVolume).toBe(1);
    useGameStore.getState().setSfxVolume(-0.2);
    expect(useGameStore.getState().sfxVolume).toBe(0);
    useGameStore.getState().setHapticsEnabled(false);
    expect(useGameStore.getState().hapticsEnabled).toBe(false);
    useGameStore.getState().setMusicVolume(0.55);
    useGameStore.getState().setSfxVolume(0.85);
    useGameStore.getState().setHapticsEnabled(true);

    // Armory live 3D preview triggers on equip & manual triggerArmoryPreview
    useGameStore.getState().equipWeapon('axe');
    expect(useGameStore.getState().armoryPreviewEvent?.kind).toBe('weapon_flourish');
    expect(useGameStore.getState().armoryPreviewEvent?.weaponId).toBe('axe');
    const prevNonce = useGameStore.getState().armoryPreviewEvent!.nonce;
    useGameStore.getState().equipSpecial('lava_rise');
    expect(useGameStore.getState().armoryPreviewEvent?.kind).toBe('special_preview');
    expect(useGameStore.getState().armoryPreviewEvent?.abilityId).toBe('lava_rise');
    expect(useGameStore.getState().armoryPreviewEvent!.nonce).toBe(prevNonce + 1);
  });

  it('tracks win-streak momentum, caps streak bonus at +150 HB (0 for Creator), computes Samurai Mastery Titles, and safely hydrates legacy saves', () => {
    // 1. Streak bonus curve & cap
    expect(calculateWinStreakBonus(1, false)).toBe(0);
    expect(calculateWinStreakBonus(2, false)).toBe(25);
    expect(calculateWinStreakBonus(3, false)).toBe(50);
    expect(calculateWinStreakBonus(7, false)).toBe(150);
    expect(calculateWinStreakBonus(12, false)).toBe(150); // capped at +150 HB
    expect(calculateWinStreakBonus(5, true)).toBe(0); // Creator ∞ gets 0

    // 2. Samurai Mastery Title ladder
    const defaults = createDefaultProfiles();
    expect(getSamuraiMasteryTitle(defaults.normal)).toBe('Ronin');
    expect(getSamuraiMasteryTitle({ ...defaults.normal, wins: 1 })).toBe('Blade Disciple');
    expect(getSamuraiMasteryTitle({ ...defaults.normal, wins: 3 })).toBe('Dojo Duelist');
    expect(getSamuraiMasteryTitle({ ...defaults.normal, wins: 6 })).toBe('Crimson Master');
    expect(getSamuraiMasteryTitle({ ...defaults.normal, wins: 10 })).toBe('Grand Shogun');
    expect(getSamuraiMasteryTitle({ ...defaults.normal, wins: 15 })).toBe('Eternal Legend');
    expect(getSamuraiMasteryTitle(defaults.acer_creator)).toBe('The Creator');

    // 3. Safe hydration of legacy saved profile missing winStreak/bestWinStreak/shadowKingWins
    const legacyHydrated = hydrateProfile(defaults.normal, {
      wins: 4,
      shadowKingDefeats: 2,
    });
    expect(legacyHydrated.winStreak).toBe(0);
    expect(legacyHydrated.bestWinStreak).toBe(0);
    expect(legacyHydrated.shadowKingWins).toBe(2);
    expect(legacyHydrated.wins).toBe(4);

    // 4. Win-streak increment -> bonus -> reset on defeat in store
    useGameStore.getState().resetProfiles();
    const match1 = createMatch({ mode: '1v1', profile: useGameStore.getState().getActiveProfile() });
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      match1,
    );
    expect(useGameStore.getState().getActiveProfile().winStreak).toBe(1);
    expect(useGameStore.getState().lastPrize?.streakBonus).toBe(0);

    const match2 = createMatch({ mode: '1v1', profile: useGameStore.getState().getActiveProfile() });
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      match2,
    );
    expect(useGameStore.getState().getActiveProfile().winStreak).toBe(2);
    expect(useGameStore.getState().getActiveProfile().bestWinStreak).toBe(2);
    expect(useGameStore.getState().lastPrize?.winStreak).toBe(2);
    expect(useGameStore.getState().lastPrize?.streakBonus).toBe(25);

    const match3 = createMatch({ mode: '1v1', profile: useGameStore.getState().getActiveProfile() });
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'defeat', winnerNames: ['Bow'], withAcer: false }],
      match3,
    );
    expect(useGameStore.getState().getActiveProfile().winStreak).toBe(0);
    expect(useGameStore.getState().getActiveProfile().bestWinStreak).toBe(2);
  });

  it('supports ephemeral Try-Before-You-Buy Armory previews for locked items without unlocking/equipping them and clears on closeArmory', () => {
    useGameStore.getState().resetProfiles();
    useGameStore.getState().openArmory();

    // Preview locked Golden Crown armor + locked Trident weapon on Normal profile
    useGameStore.getState().setArmoryPreviewArmor('golden_crown');
    useGameStore.getState().setArmoryPreviewWeapon('trident');

    const s = useGameStore.getState();
    const profile = s.getActiveProfile();
    expect(s.armoryPreviewArmor).toBe('golden_crown');
    expect(s.armoryPreviewWeapon).toBe('trident');
    expect(s.armoryPreviewEvent?.kind).toBe('weapon_flourish');
    expect(s.armoryPreviewEvent?.weaponId).toBe('trident');
    expect(s.armoryPreviewEvent?.tierId).toBe('golden_crown');

    // Verify locked items were NOT unlocked or equipped
    expect(profile.equippedArmor).toBe('emerald');
    expect(profile.equippedWeapon).toBe('sword');
    expect(profile.unlockedArmors).not.toContain('golden_crown');
    expect(profile.unlockedWeapons).not.toContain('trident');

    // Verify closeArmory clears both ephemeral preview fields cleanly
    useGameStore.getState().closeArmory();
    expect(useGameStore.getState().armoryPreviewArmor).toBeNull();
    expect(useGameStore.getState().armoryPreviewWeapon).toBeNull();
  });
});

describe('Chaos & Edge-Case Stress Hardening', () => {
  it('simulates 100 consecutive ticks across all 4 modes, allyAcer true/false, and all 10 weapons with zero NaN or out-of-bounds drift', () => {
    const modes: readonly CombatMode[] = ['1v1', 'ffa', 'tournament', 'shadow_king'];
    const baseProfiles = createDefaultProfiles();
    const potions: readonly PotionId[] = [
      'flame_resistance_potion',
      'water_bottle',
      'gold_resistance_potion',
    ];

    for (let mIdx = 0; mIdx < modes.length; mIdx += 1) {
      const mode = modes[mIdx];
      for (const allyAcer of [false, true]) {
        const weaponId = WEAPON_ORDER[(mIdx * 2 + (allyAcer ? 1 : 0)) % WEAPON_ORDER.length];
        const profile = {
          ...baseProfiles.normal,
          equippedWeapon: weaponId,
        };
        const rng = makeSeededRng(100 + mIdx * 17 + (allyAcer ? 7 : 0));
        const match = createMatch({ mode, profile, allyAcer, rng });

        for (let tick = 0; tick < 100; tick += 1) {
          const input: PlayerInput = {
            moveX: Math.sin(tick * 0.31) * 1.4,
            moveZ: Math.cos(tick * 0.27) * 1.4,
            attack: tick % 5 === 0,
            heavyAttack: tick % 19 === 0,
            guard: tick % 11 === 0 || tick % 11 === 1,
            dash: tick % 13 === 0,
            useSpecial: tick % 23 === 0,
            drinkPotion: tick % 29 === 0 ? potions[tick % potions.length] : null,
          };
          stepMatch(match, input, 0.04, rng);

          for (const f of match.fighters) {
            expect(Number.isFinite(f.x)).toBe(true);
            expect(Number.isFinite(f.z)).toBe(true);
            expect(Number.isFinite(f.vx)).toBe(true);
            expect(Number.isFinite(f.vz)).toBe(true);
            expect(Number.isFinite(f.facingAngle)).toBe(true);
            expect(Number.isFinite(f.hitsRemaining)).toBe(true);
            expect(Number.isFinite(f.guardStamina)).toBe(true);
            expect(Number.isFinite(f.actionProgress)).toBe(true);
            expect(f.hitsRemaining).toBeGreaterThanOrEqual(0);
            expect(f.hitsRemaining).toBeLessThanOrEqual(f.maxHits);
            expect(Math.hypot(f.x, f.z)).toBeLessThanOrEqual(ARENA_RADIUS + 0.01);
          }

          for (const p of match.projectiles) {
            expect(Number.isFinite(p.x)).toBe(true);
            expect(Number.isFinite(p.y)).toBe(true);
            expect(Number.isFinite(p.z)).toBe(true);
          }
        }
      }
    }

    // Exercise every remaining weapon in 1v1 chaos bursts so all 10/10 weapons are stress-tested
    for (let wIdx = 0; wIdx < WEAPON_ORDER.length; wIdx += 1) {
      const weaponId = WEAPON_ORDER[wIdx];
      const rng = makeSeededRng(500 + wIdx);
      const match = createMatch({
        mode: '1v1',
        profile: { ...baseProfiles.normal, equippedWeapon: weaponId },
        rng,
      });
      match.phase = 'fighting';
      match.introTimer = 0;
      for (let tick = 0; tick < 35; tick += 1) {
        stepMatch(
          match,
          {
            moveX: Math.cos(tick * 0.4),
            moveZ: Math.sin(tick * 0.4),
            attack: tick % 3 === 0,
            heavyAttack: tick % 9 === 0,
            guard: tick % 7 === 0,
            dash: tick % 8 === 0,
            useSpecial: tick % 15 === 0,
            drinkPotion: null,
          },
          0.04,
          rng,
        );
        for (const f of match.fighters) {
          expect(Number.isFinite(f.x)).toBe(true);
          expect(Number.isFinite(f.z)).toBe(true);
          expect(Math.hypot(f.x, f.z)).toBeLessThanOrEqual(ARENA_RADIUS + 0.01);
        }
      }
    }
  });

  it('gracefully handles corrupted localStorage, NaN/negative hydration fields, rapid profile switching, and invalid shop/equip calls', () => {
    const defaults = createDefaultProfiles();

    // 1. Corrupted localStorage JSON never throws
    window.localStorage.setItem('bloodandguts_save_v1', '{not valid json!!!');
    expect(() => useGameStore.getState().resetProfiles()).not.toThrow();

    // 2. Malformed / NaN / negative hydration values sanitize cleanly
    const sanitized = hydrateProfile(defaults.normal, {
      winStreak: Number.NaN,
      bestWinStreak: -5,
      tournamentWins: -3,
      shadowKingWins: Number.NaN,
      shadowKingDefeats: -1,
    });
    expect(sanitized.winStreak).toBe(0);
    expect(sanitized.bestWinStreak).toBe(0);
    expect(sanitized.tournamentWins).toBe(0);
    expect(sanitized.shadowKingWins).toBe(0);

    // 3. Rapid profile switching & edge-case shop/equip actions never corrupt state
    const store = useGameStore.getState();
    store.switchProfile('normal');
    store.switchProfile('peter_admin');
    store.switchProfile('acer_creator');
    store.switchProfile('normal');
    expect(useGameStore.getState().activeProfileId).toBe('normal');

    // Invalid IDs return ok: false without throwing
    expect(useGameStore.getState().buyArmor('nonexistent' as TierId).ok).toBe(false);
    expect(useGameStore.getState().buyWeapon('nonexistent' as WeaponId).ok).toBe(false);
    expect(useGameStore.getState().buyPotion('nonexistent' as PotionId).ok).toBe(false);

    // Equipping locked gear is a safe no-op
    useGameStore.getState().equipArmor('obsidian');
    useGameStore.getState().equipWeapon('trident');
    expect(useGameStore.getState().getActiveProfile().equippedArmor).toBe('emerald');
    expect(useGameStore.getState().getActiveProfile().equippedWeapon).toBe('sword');

    // Drain Hydrobucks to 0 via potion buys (150 HB -> 7 potions at 20 HB = 140, 10 HB left) -> next buy fails cleanly, never goes negative
    for (let i = 0; i < 8; i += 1) {
      useGameStore.getState().buyPotion('water_bottle');
    }
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(10);
    expect(useGameStore.getState().buyPotion('water_bottle').ok).toBe(false);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(10);

    // Creator profile always preserves infinite perks
    useGameStore.setState({ creatorUnlocked: true });
    useGameStore.getState().switchProfile('acer_creator');
    const acer = useGameStore.getState().getActiveProfile();
    expect(acer.position).toBe('creator');
    expect(acer.infiniteHydrobucks).toBe(true);
    expect(acer.infinitePotions).toBe(true);
    expect(useGameStore.getState().buyPotion('water_bottle').ok).toBe(true);
  });

  it('sets hasUnseenArmoryUnlock on new armor/weapon prize unlocks and clears cleanly on openArmory and switchProfile', () => {
    useGameStore.getState().resetProfiles();
    expect(useGameStore.getState().hasUnseenArmoryUnlock).toBe(false);

    // Defeating Shadow King unlocks Golden Crown -> sets hasUnseenArmoryUnlock = true
    const skMatch = createMatch({
      mode: 'shadow_king',
      profile: useGameStore.getState().getActiveProfile(),
      rng: makeSeededRng(77),
    });
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      skMatch,
    );
    expect(useGameStore.getState().hasUnseenArmoryUnlock).toBe(true);

    // Opening Armory clears the badge
    useGameStore.getState().openArmory();
    expect(useGameStore.getState().hasUnseenArmoryUnlock).toBe(false);

    // Switching profile also clears the badge
    useGameStore.setState({ hasUnseenArmoryUnlock: true, adminUnlocked: true });
    useGameStore.getState().switchProfile('peter_admin');
    expect(useGameStore.getState().hasUnseenArmoryUnlock).toBe(false);
  });

  it('enforces Phase C strategic depth: Cover Pillars, Projectile Deflect-Back, Anti-Spam AI, 3-Shot Ranged Volley + Dash-Cancel, Spirit Orbs, and Turf-Skid', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'ffa', profile: profiles.normal, rng: makeSeededRng(88) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    // Keep other FFA bots far away for clean isolated checks
    for (const f of match.fighters) {
      if (f.id !== player.id && f.id !== enemy.id) {
        f.alive = false;
      }
    }

    // 1. Mid-Arena Cover Pillars block projectiles & emit pillar_impact
    expect(ARENA_PILLARS).toHaveLength(2);
    expect(ARENA_PILLARS[0]).toEqual({ x: -10.5, z: 0, radius: 1.15 });
    expect(ARENA_PILLARS[1]).toEqual({ x: 10.5, z: 0, radius: 1.15 });
    const ffaPillar0 = match.pillars[0];
    match.projectiles = [
      {
        id: 'test_pillar_arrow',
        ownerId: player.id,
        teamId: player.teamId,
        weaponId: 'bow',
        weaponTier: 'emerald',
        x: ffaPillar0.x,
        y: 1.35,
        z: ffaPillar0.z + 1.6,
        vx: 0,
        vy: 0,
        vz: -24,
        age: 0,
        maxAge: 1,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
      },
    ];
    const pillarEvs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(88));
    expect(pillarEvs.some((e) => e.type === 'pillar_impact' && e.weaponId === 'bow')).toBe(true);
    expect(match.projectiles).toHaveLength(0);

    // 2. Perfect-Parry Projectile Deflect-Back flips ownership & velocity 1.35x + refunds Special!
    match.hitstopTimer = 0;
    player.x = 0;
    player.z = 5;
    player.wasGuarding = false;
    player.guardStamina = 3;
    player.specialCooldown = 8.0;
    enemy.x = 0;
    enemy.z = -5;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;
    match.projectiles = [
      {
        id: 'incoming_bolt',
        ownerId: enemy.id,
        teamId: enemy.teamId,
        weaponId: 'crossbow',
        weaponTier: 'gold',
        x: 0,
        y: 1.35,
        z: 4.3,
        vx: 0,
        vy: 0,
        vz: 24,
        age: 0,
        maxAge: 1,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
      },
    ];
    const deflectEvs = stepMatch(match, { ...IDLE_INPUT, guard: true }, 0.016, makeSeededRng(88));
    expect(deflectEvs.some((e) => e.type === 'projectile_deflect' && e.defenderId === player.id)).toBe(true);
    expect(match.projectiles).toHaveLength(1);
    expect(match.projectiles[0].ownerId).toBe(player.id);
    expect(match.projectiles[0].vz).toBeLessThan(-24); // Reversed & boosted 1.35x!
    expect(player.specialCooldown).toBeLessThan(5.5);

    // 3. Smart Anti-Spam AI reacts to incoming projectile (side-dash or Guard!)
    match.hitstopTimer = 0;
    enemy.x = 0;
    enemy.z = -8;
    enemy.action = 'idle';
    enemy.actionTimer = 0;
    enemy.dashCooldown = 0;
    enemy.guardActive = false;
    enemy.aiGuardHoldTimer = 0;
    match.projectiles = [
      {
        id: 'player_arrow',
        ownerId: player.id,
        teamId: player.teamId,
        weaponId: 'bow',
        weaponTier: 'emerald',
        x: 0,
        y: 1.35,
        z: -3,
        vx: 0,
        vy: 0,
        vz: -24,
        age: 0,
        maxAge: 1,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
      },
    ];
    const aiReactEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.2);
    expect(aiReactEvs.some((e) => e.type === 'dash' && e.fighterId === enemy.id) || enemy.guardActive).toBe(true);

    // 4. 3-Shot Ranged Volley Rhythm (+0.55s breath on 3rd shot, Dash cancels cleanly!)
    match.hitstopTimer = 0;
    match.projectiles = [];
    player.weaponId = 'bow';
    player.guardActive = false;
    player.action = 'idle';
    player.actionTimer = 0;
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(88));
    expect(player.attackCooldown).toBeGreaterThanOrEqual(
      WEAPONS.bow.cooldown + RANGED_VOLLEY_BREATH_SECONDS - 0.05,
    );
    // Dash cancels the ranged re-stance breath immediately!
    player.dashCooldown = 0;
    stepMatch(match, { ...IDLE_INPUT, dash: true }, 0.016, makeSeededRng(88));
    expect(player.attackCooldown).toBe(0);

    // 5. Contested Center-Ring Spirit Orb spawns & grants +1 Guard Stamina + 40% Special Charge!
    match.hitstopTimer = 0;
    match.spiritOrb = { active: false, x: 0, z: 0, spawnTimer: 0.01 };
    player.x = 4;
    player.z = 4;
    enemy.x = -8;
    enemy.z = -8;
    const spawnEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(88));
    expect(spawnEvs.some((e) => e.type === 'spirit_orb_spawn')).toBe(true);
    expect(match.spiritOrb.active).toBe(true);

    player.x = 0;
    player.z = 0;
    player.guardStamina = 1;
    player.specialCooldown = 8.0;
    const pickupEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(88));
    expect(pickupEvs.some((e) => e.type === 'spirit_orb_pickup' && e.fighterId === player.id)).toBe(true);
    expect(match.spiritOrb.active).toBe(false);
    expect(player.guardStamina).toBeGreaterThanOrEqual(2);
    expect(player.specialCooldown).toBeLessThan(5.0);

    // 6. Turf-Skid Knockback sets skidTimer > 0 on heavy knockback
    match.hitstopTimer = 0;
    player.weaponId = 'axe';
    player.action = 'idle';
    player.actionTimer = 0;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -2.0;
    enemy.invulnTimer = 0;
    enemy.guardActive = false;
    enemy.aiGuardHoldTimer = 0;
    enemy.action = 'idle';
    enemy.actionTimer = 0;
    enemy.skidTimer = 0;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(88));
    expect(enemy.skidTimer).toBeGreaterThan(0.15);
  });

  it('implements Master Roadmap Phase 1: 5s Spirit Surge, 12-Tier Elemental Finishers, FFA Multi-Kills, and enemyStaggered HUD flag', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'ffa', profile: profiles.normal, rng: makeSeededRng(99) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemies = match.fighters.filter((f) => !f.isPlayer);
    expect(enemies.length).toBeGreaterThanOrEqual(3);

    // 1. Spirit Surge (5.0s timer, full 3/3 Guard Stamina, +20% speed)
    match.spiritOrb = { active: true, x: 0, z: 0, spawnTimer: 0 };
    player.x = 0;
    player.z = 0;
    player.guardStamina = 0;
    stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(99));
    expect(player.spiritSurgeTimer).toBeGreaterThan(4.9);
    expect(player.guardStamina).toBe(player.maxGuardStamina);
    expect(buildMatchHudSnapshot(match).player?.spiritSurgeTimer).toBeGreaterThan(4.9);

    // 2. Electric 3rd-Hit Finisher arcs chain-lightning to nearby enemy & staggers them -> enemyStaggered === true!
    match.hitstopTimer = 0;
    player.weaponId = 'sword';
    player.weaponTier = 'electric';
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemies[0].x = 0;
    enemies[0].z = -2.0;
    enemies[0].invulnTimer = 0;
    enemies[0].guardActive = false;
    enemies[0].hitsRemaining = 5;
    enemies[1].x = 3.5;
    enemies[1].z = -2.0;
    enemies[1].hitsRemaining = 5;
    const elecEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(99));
    const finisherEv = elecEvs.find((e) => e.type === 'tier_finisher' && e.tierId === 'electric');
    expect(finisherEv).toBeDefined();
    if (finisherEv && finisherEv.type === 'tier_finisher') {
      expect(finisherEv.chainTargetX).toBeDefined();
    }
    expect(buildMatchHudSnapshot(match).enemyStaggered).toBe(true);

    // 3. FFA Multi-Kill Tracker: 2 KOs within 6.5s -> DOUBLE KO! (+40 HB), 3rd KO -> TRIPLE KO! (+80 HB)
    match.hitstopTimer = 0;
    player.weaponTier = 'emerald';
    enemies[0].hitsRemaining = 1;
    enemies[0].invulnTimer = 0;
    enemies[0].guardActive = false;
    enemies[0].x = 0;
    enemies[0].z = -1.8;
    player.x = 0;
    player.z = 0;
    player.attackCooldown = 0;
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(99));
    expect(enemies[0].alive).toBe(false);
    expect(player.multiKillCount).toBe(1);

    match.hitstopTimer = 0;
    enemies[1].hitsRemaining = 1;
    enemies[1].invulnTimer = 0;
    enemies[1].guardActive = false;
    enemies[1].x = 0;
    enemies[1].z = -1.8;
    player.x = 0;
    player.z = 0;
    player.attackCooldown = 0;
    const doubleEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(99));
    expect(doubleEvs.some((e) => e.type === 'multi_kill' && e.count === 2 && e.label === 'DOUBLE KO!' && e.bonusHb === 40)).toBe(true);

    match.hitstopTimer = 0;
    enemies[2].hitsRemaining = 1;
    enemies[2].invulnTimer = 0;
    enemies[2].guardActive = false;
    enemies[2].x = 0;
    enemies[2].z = -1.8;
    player.x = 0;
    player.z = 0;
    player.attackCooldown = 0;
    const tripleEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(99));
    expect(tripleEvs.some((e) => e.type === 'multi_kill' && e.count === 3 && e.label === 'TRIPLE KO!' && e.bonusHb === 80)).toBe(true);
  });

  it('equipPrizeAndRematch equips newly unlocked prize gear, clears hasUnseenArmoryUnlock, and starts a fresh rematch', () => {
    useGameStore.getState().resetProfiles();
    useGameStore.getState().setMode('shadow_king');
    const prevNonce = useGameStore.getState().matchNonce;

    const skMatch = createMatch({
      mode: 'shadow_king',
      profile: useGameStore.getState().getActiveProfile(),
      rng: makeSeededRng(101),
    });
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      skMatch,
    );
    expect(useGameStore.getState().hasUnseenArmoryUnlock).toBe(true);
    expect(useGameStore.getState().lastPrize?.unlockedArmors).toContain('shadow_king');

    useGameStore.getState().equipPrizeAndRematch();
    const after = useGameStore.getState();
    expect(after.getActiveProfile().equippedArmor).toBe('shadow_king');
    expect(after.getActiveProfile().equippedWeaponTier).toBe('shadow_king');
    expect(after.hasUnseenArmoryUnlock).toBe(false);
    expect(after.phase).toBe('battle');
    expect(after.matchNonce).toBe(prevNonce + 1);
  });

  it('implements Lead Gameplay Phase 1: 150ms Input Buffer, Wall-Slam & Pillar-Slam, Zen Overdrive (5+ Flow), and Last Breath (1 HP)', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(123) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.maxHits = 10;
    enemy.hitsRemaining = 10;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 1. 150ms Action Input Buffer: press attack DURING hitstop -> executes automatically on first legal frame!
    match.hitstopTimer = 0.04;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    const duringStop = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.04, makeSeededRng(123));
    expect(duringStop).toHaveLength(0);
    expect(match.inputBuffer.attack).toBeGreaterThan(0.1);
    const afterStop = stepMatch(match, IDLE_INPUT, 0.016, makeSeededRng(123));
    expect(afterStop.some((e) => e.type === 'attack' && e.attackerId === player.id)).toBe(true);

    // 2. Wall-Slam Physics: Finisher knocks enemy into arena wall -> rebounds inward, 0.75s staggered, wallSlams++, +1 Flow!
    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    enemy.guardActive = false;
    player.attackCooldown = 0;
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.x = 0;
    player.z = -(ARENA_RADIUS - 3.6);
    enemy.x = 0;
    enemy.z = -(ARENA_RADIUS - 1.6);
    const wallEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(123));
    expect(wallEvs.some((e) => e.type === 'wall_slam' && e.isPillar === false)).toBe(true);
    expect(enemy.action).toBe('staggered');
    expect(enemy.actionTimer).toBeGreaterThanOrEqual(0.7);
    expect(match.combatStats.wallSlams).toBe(1);

    // Pillar-Slam Physics: knock enemy into (-10.5, 0) cover pillar -> isPillar: true!
    match.hitstopTimer = 0;
    enemy.invulnTimer = 0;
    enemy.guardActive = false;
    player.attackCooldown = 0;
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.x = -6.8;
    player.z = 0;
    enemy.x = -8.4;
    enemy.z = 0;
    const pillarSlamEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(123));
    expect(pillarSlamEvs.some((e) => e.type === 'wall_slam' && e.isPillar === true)).toBe(true);
    expect(match.combatStats.wallSlams).toBe(2);

    // 3. Samurai Zen Overdrive (flowCount >= 5): emits zen_overdrive, +15% dash speed, -0.25s Special telegraph!
    match.hitstopTimer = 0;
    player.flowCount = 4;
    player.zenOverdrive = false;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.invulnTimer = 0;
    const zenEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(123));
    expect(zenEvs.some((e) => e.type === 'zen_overdrive' && e.fighterId === player.id)).toBe(true);
    expect(player.zenOverdrive).toBe(true);

    match.hitstopTimer = 0;
    player.specialCooldown = 0;
    const cast = triggerSpecialAbility(player, match.fighters, match.specialCasts, []);
    expect(cast?.telegraphDuration).toBeCloseTo(SPECIAL_ABILITIES[player.specialAbility].telegraphDuration - 0.25, 2);

    // 4. Last Breath (hitsRemaining === 1): emits last_breath once + +0.06s Parry window forgiveness (0.30s)!
    match.hitstopTimer = 0;
    player.hitsRemaining = 2;
    player.invulnTimer = 0;
    player.swingActiveTimer = 0;
    player.guardActive = false;
    player.wasGuarding = false;
    player.lastBreathTriggered = false;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.action = 'idle';
    enemy.actionTimer = 0;
    enemy.attackCooldown = 0;
    enemy.weaponId = 'sword';
    const lbEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.99);
    expect(player.hitsRemaining).toBe(1);
    expect(player.lastBreath).toBe(true);
    expect(lbEvs.some((e) => e.type === 'last_breath' && e.fighterId === player.id)).toBe(true);

    // Verify wider Parry window at 1 HP (0.24 + 0.06 = 0.30s)
    match.hitstopTimer = 0;
    player.action = 'idle';
    player.actionTimer = 0;
    player.guardStamina = 3;
    player.wasGuarding = false;
    enemy.attackCooldown = 99;
    stepMatch(match, { ...IDLE_INPUT, guard: true }, 0.016, makeSeededRng(123));
    expect(player.parryWindowTimer).toBeCloseTo(0.3, 2);
  });

  it('implements Lead Gameplay Phase 2: Spatial Specials (Lava hazard, Air Burn vortex pull, Gold Shot beam corridor), AI archetypes, and Shadow King Phase 2 patterns', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'shadow_king', profile: profiles.normal, rng: makeSeededRng(202) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const boss = match.fighters.find((f) => f.isBoss)!;
    player.maxHits = 20;
    player.hitsRemaining = 20;
    boss.attackCooldown = 99;
    boss.specialCooldown = 99;
    boss.bossRingCooldown = 99;

    // 1. Lava Rise spawns a 3.5s lingering molten hazard zone after resolving
    boss.specialAbility = 'lava_rise';
    boss.specialCooldown = 0;
    boss.x = 0;
    boss.z = -5;
    player.x = 0;
    player.z = 0;
    triggerSpecialAbility(boss, match.fighters, match.specialCasts, []);
    for (let i = 0; i < 32; i += 1) {
      boss.attackCooldown = 99;
      stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(202));
    }
    expect(match.hazardZones).toHaveLength(1);
    expect(match.hazardZones[0].abilityId).toBe('lava_rise');
    expect(match.hazardZones[0].remaining).toBeGreaterThan(2.5);

    // 2. Air Burn pulls enemies inward during the final 0.55s of telegraph
    match.hazardZones = [];
    match.specialCasts = [];
    match.hitstopTimer = 0;
    boss.specialAbility = 'air_burn';
    boss.specialCooldown = 0;
    boss.x = 0;
    boss.z = -10;
    player.x = 0;
    player.z = -4;
    const airCast = triggerSpecialAbility(boss, match.fighters, match.specialCasts, [])!;
    // Move player to outer edge of vortex (targetZ is -4, put player at +2 -> 6u away, inside radius 5.2 + 2.5)
    player.x = 0;
    player.z = 2.0;
    airCast.elapsed = airCast.telegraphDuration - 0.5;
    const distBeforePull = Math.hypot(player.x - airCast.targetX, player.z - airCast.targetZ);
    stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(202));
    const distAfterPull = Math.hypot(player.x - airCast.targetX, player.z - airCast.targetZ);
    expect(distAfterPull).toBeLessThan(distBeforePull - 0.15);

    // 3. Gold Shot 22u piercing beam corridor hits enemy 16u along the beam!
    match.specialCasts = [];
    match.hitstopTimer = 0;
    boss.specialAbility = 'gold_shot';
    boss.specialCooldown = 0;
    boss.x = 0;
    boss.z = -10;
    player.x = 0;
    player.z = -5; // aims beam straight down +Z
    const goldCast = triggerSpecialAbility(boss, match.fighters, match.specialCasts, [])!;
    // Place player 16u away from origin along +Z (z = +6), far from targetZ (-5) but right inside 22u beam corridor!
    player.x = 0;
    player.z = 6;
    player.invulnTimer = 0;
    player.activeCounterPotion = null;
    const hpBeforeBeam = player.hitsRemaining;
    goldCast.elapsed = goldCast.telegraphDuration - 0.01;
    stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(202));
    expect(player.hitsRemaining).toBe(hpBeforeBeam - 2);

    // 4. Shadow King Phase 2 expands bossRings & cycles specials (and player Dash i-frames cleanly dodge the ring!)
    match.hitstopTimer = 0;
    match.specialCasts = [];
    boss.bossPhase = 2;
    boss.bossRingCooldown = 0;
    boss.specialCooldown = 99;
    boss.attackCooldown = 99;
    boss.x = 0;
    boss.z = -8;
    player.x = 0;
    player.z = 0;
    const ringEvs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(202));
    expect(ringEvs.some((e) => e.type === 'boss_ring' && e.casterId === boss.id)).toBe(true);
    expect(match.bossRings).toHaveLength(1);

    // Verify Lancer (Spear) AI back-dashes when rushed inside 2.4u
    const duel = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(203) });
    duel.phase = 'fighting';
    duel.introTimer = 0;
    const p1 = duel.fighters.find((f) => f.isPlayer)!;
    const spearAi = duel.fighters.find((f) => !f.isPlayer)!;
    spearAi.weaponId = 'spear';
    spearAi.dashCooldown = 0;
    spearAi.attackCooldown = 99;
    spearAi.specialCooldown = 99;
    p1.x = 0;
    p1.z = 0;
    spearAi.x = 0;
    spearAi.z = -1.8;
    const lancerEvs = stepMatch(duel, IDLE_INPUT, 0.05, () => 0.01);
    expect(lancerEvs.some((e) => e.type === 'dash' && e.fighterId === spearAi.id)).toBe(true);
  });

  it('implements Lead Gameplay Phase 3: Mode-Distinct Pillars, FFA Sudden-Death Storm, Win-Streak % Bonus, and Per-Match Bounties', () => {
    // 1. Mode-Distinct Pillar Layouts
    expect(getArenaPillarsForMode('1v1')).toHaveLength(2);
    expect(getArenaPillarsForMode('tournament')).toHaveLength(2);
    expect(getArenaPillarsForMode('ffa')).toHaveLength(3);
    expect(getArenaPillarsForMode('shadow_king')).toEqual([
      { x: -11.5, z: -2, radius: 1.15 },
      { x: 11.5, z: -2, radius: 1.15 },
    ]);

    // 2. FFA Sudden-Death Storm activates after 45s, shrinks toward 8.5, and ticks damage + inward push outside stormRadius
    const profiles = createDefaultProfiles();
    const ffa = createMatch({ mode: 'ffa', profile: profiles.normal, rng: makeSeededRng(303) });
    ffa.phase = 'fighting';
    ffa.introTimer = 0;
    expect(ffa.pillars).toHaveLength(3);
    expect(ffa.stormActive).toBe(false);
    expect(ffa.stormRadius).toBe(ARENA_RADIUS);

    const player = ffa.fighters.find((f) => f.isPlayer)!;
    // Keep bots idle/far so we isolate storm behavior
    for (const f of ffa.fighters) {
      if (!f.isPlayer) {
        f.attackCooldown = 99;
        f.specialCooldown = 99;
        f.x = 0;
        f.z = 0;
      }
    }
    ffa.elapsedTime = FFA_STORM_START_SECONDS + 1;
    ffa.stormRadius = 18;
    player.x = 22;
    player.z = 0;
    player.invulnTimer = 0;
    const hpBeforeStorm = player.hitsRemaining;
    const stormEvs: CombatEvent[] = [];
    for (let i = 0; i < 70; i += 1) {
      ffa.hitstopTimer = 0;
      stormEvs.push(...stepMatch(ffa, IDLE_INPUT, 0.05, makeSeededRng(303)));
    }
    expect(ffa.stormActive).toBe(true);
    expect(ffa.stormRadius).toBeLessThan(ARENA_RADIUS - 1.0);
    expect(ffa.stormRadius).toBeGreaterThanOrEqual(FFA_STORM_MIN_RADIUS);
    expect(stormEvs.some((e) => e.type === 'storm_tick' && e.fighterId === player.id)).toBe(true);
    expect(player.hitsRemaining).toBeLessThan(hpBeforeStorm);

    // 3. Per-Match Tactical Bounty auto-completes & emits bounty_complete + awards bonus HB on Victory
    useGameStore.getState().resetProfiles();
    const bountyMatch = createMatch({
      mode: '1v1',
      profile: useGameStore.getState().getActiveProfile(),
      rng: makeSeededRng(304),
    });
    bountyMatch.phase = 'fighting';
    bountyMatch.introTimer = 0;
    bountyMatch.bounty = { id: 'parry_1', title: 'Land 1 Perfect Parry', rewardHb: 60, completed: false };
    bountyMatch.combatStats.parries = 1;
    const bountyEvs = stepMatch(bountyMatch, IDLE_INPUT, 0.02, makeSeededRng(304));
    expect(bountyMatch.bounty.completed).toBe(true);
    expect(bountyEvs.some((e) => e.type === 'bounty_complete' && e.rewardHb === 60)).toBe(true);

    // 4. Win-Streak % Bonus (+25% per step above 1, capped at +100% at 5+ streak, 0 for Creator)
    const hbStart = useGameStore.getState().getActiveProfile().hydrobucks;
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      bountyMatch,
    );
    // Win 1: 80 base + 15 style B + 0 streak + 60 bounty = +155 HB
    expect(useGameStore.getState().lastPrize?.winStreakBonusHb).toBe(0);
    expect(useGameStore.getState().lastPrize?.bounty?.completed).toBe(true);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(hbStart + 80 + 15 + 60);

    // Win 2 (2-streak -> +25% of 80 = +20 HB)
    const m2 = createMatch({ mode: '1v1', profile: useGameStore.getState().getActiveProfile(), rng: makeSeededRng(305) });
    m2.bounty = { id: 'wall_slam_1', title: 'Land 1 Wall or Pillar Slam', rewardHb: 70, completed: false };
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      m2,
    );
    expect(useGameStore.getState().lastPrize?.winStreak).toBe(2);
    expect(useGameStore.getState().lastPrize?.winStreakBonusHb).toBe(20);
  });

  it('implements Polish Sprint (#2a, #2b, #3): 10 weapon signatureMove tags, Sparring Dojo practice mode, and tier/mode-scaled AI Defensive IQ', () => {
    // 1. All 10 weapons have crisp non-empty signatureMove tags
    for (const wId of WEAPON_ORDER) {
      expect(typeof WEAPONS[wId].signatureMove).toBe('string');
      expect(WEAPONS[wId].signatureMove.trim().length).toBeGreaterThan(6);
    }

    // 2. Sparring Dojo: infinite practice potions, null bounty, auto-refills both fighters at <=1 HP with SPARRING RESET!, zero winStreak/HB risk
    useGameStore.getState().resetProfiles();
    useGameStore.setState((s) => ({
      profiles: {
        ...s.profiles,
        normal: { ...s.profiles.normal, winStreak: 3, hydrobucks: 200 },
      },
    }));
    useGameStore.getState().startSparringDojo();
    const dojoMatch = useGameStore.getState().activeMatch!;
    expect(dojoMatch.practiceMode).toBe(true);
    expect(dojoMatch.bounty).toBeNull();
    expect(useGameStore.getState().matchHud?.practiceMode).toBe(true);

    dojoMatch.phase = 'fighting';
    dojoMatch.introTimer = 0;
    const player = dojoMatch.fighters.find((f) => f.isPlayer)!;
    const partner = dojoMatch.fighters.find((f) => !f.isPlayer)!;
    expect(player.infinitePotions).toBe(true);

    // Bring partner down to 2 hits and strike -> drops to 1 hit -> triggers SPARRING RESET! and refills both to maxHits!
    partner.hitsRemaining = 2;
    partner.invulnTimer = 0;
    partner.guardActive = false;
    partner.attackCooldown = 99;
    partner.specialCooldown = 99;
    player.hitsRemaining = 3;
    player.x = 0;
    player.z = 0;
    partner.x = 0;
    partner.z = -1.8;
    const resetEvs = stepMatch(dojoMatch, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(404));
    expect(resetEvs.some((e) => e.type === 'action_feedback' && e.kind === 'sparring_reset')).toBe(true);
    expect(partner.hitsRemaining).toBe(partner.maxHits);
    expect(player.hitsRemaining).toBe(player.maxHits);
    expect(dojoMatch.phase).toBe('fighting');
    expect(useGameStore.getState().getActiveProfile().winStreak).toBe(3);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBe(200);

    // 3. Tier- & Mode-Scaled AI Defensive IQ scales strictly from welcoming Sparring Dojo Emerald up to sharp Tournament R3 / Shadow King Obsidian+
    const iqEasy = getAiDefensiveIq('emerald', '1v1', undefined, true);
    const iqMid = getAiDefensiveIq('obsidian', 'tournament', 2);
    const iqBoss = getAiDefensiveIq('shadow_king', 'shadow_king');
    expect(iqMid.guardChance).toBeGreaterThan(iqEasy.guardChance);
    expect(iqMid.parryRatio).toBeGreaterThan(iqEasy.parryRatio);
    expect(iqMid.dodgeChance).toBeGreaterThan(iqEasy.dodgeChance);
    expect(iqBoss.guardChance).toBeGreaterThan(iqMid.guardChance);
    expect(iqBoss.parryRatio).toBeGreaterThan(iqMid.parryRatio);

    // Non-practice 1v1 Duelist IQ is elite (guardChance 0.64..0.80, parryRatio 0.84..0.96, dodgeChance 0.78..0.92, heavyChance 0.45..0.58)
    const iq1v1 = getAiDefensiveIq('god', '1v1', undefined, false);
    expect(iq1v1.guardChance).toBeGreaterThanOrEqual(0.64);
    expect(iq1v1.parryRatio).toBeGreaterThanOrEqual(0.84);
    expect(iq1v1.dodgeChance).toBeGreaterThanOrEqual(0.78);
    expect(iq1v1.heavyChance).toBeGreaterThanOrEqual(0.45);
  });

  it('fires armor-enabled lightning bolts for electric, god, infinite, and golden_crown on heavy/combo_3/parry_riposte with 1.4s cooldown and 0.45s shock stagger', () => {
    // 1. Verify catalog armorLightning specs
    expect(TIERS.electric.armorLightning?.piercing).toBe(false);
    expect(TIERS.god.armorLightning?.piercing).toBe(false);
    expect(TIERS.infinite.armorLightning?.piercing).toBe(true);
    expect(TIERS.golden_crown.armorLightning?.piercing).toBe(true);
    expect(TIERS.emerald.armorLightning).toBeUndefined();
    expect(TIERS.gold.armorLightning).toBeUndefined();
    expect(TIERS.flame.armorLightning).toBeUndefined();

    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(505) });
    match.phase = 'fighting';
    match.introTimer = 0;
    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    enemy.maxHits = 10;
    enemy.hitsRemaining = 10;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 2. Emerald armor does NOT fire lightning on combo_3
    player.armorTier = 'emerald';
    player.weaponId = 'sword';
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -9;
    const emeraldEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(505));
    expect(emeraldEvs.some((e) => e.type === 'armor_lightning')).toBe(false);
    expect(match.projectiles.some((p) => p.isArmorLightning)).toBe(false);

    // 3. Golden Crown fires piercing royal lightning on combo_3 & respects 1.4s cooldown!
    match.hitstopTimer = 0;
    player.armorTier = 'golden_crown';
    player.armorLightningCooldown = 0;
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    const crownEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(505));
    expect(crownEvs.some((e) => e.type === 'armor_lightning' && e.armorTier === 'golden_crown')).toBe(true);
    const bolt = match.projectiles.find((p) => p.isArmorLightning)!;
    expect(bolt).toBeDefined();
    expect(bolt.piercing).toBe(true);
    expect(bolt.boltColorHex).toBe('#ffd700');
    expect(player.armorLightningCooldown).toBeCloseTo(1.4, 2);

    // Cooldown prevents immediate second bolt
    match.hitstopTimer = 0;
    player.comboStep = 1;
    player.comboWindowTimer = 0.8;
    player.attackCooldown = 0;
    const cdEvs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(505));
    expect(cdEvs.some((e) => e.type === 'armor_lightning')).toBe(false);

    // 4. Lightning bolt hits enemy & applies 0.45s staggered shock!
    enemy.invulnTimer = 0;
    enemy.guardActive = false;
    enemy.guardStamina = 0;
    enemy.dashCooldown = 99;
    enemy.hitsRemaining = 8;
    for (let i = 0; i < 20; i += 1) {
      match.hitstopTimer = 0;
      stepMatch(match, IDLE_INPUT, 0.025, makeSeededRng(505));
      if (enemy.hitsRemaining < 8) break;
    }
    expect(enemy.hitsRemaining).toBe(7);
    expect(enemy.action).toBe('staggered');
    expect(enemy.actionTimer).toBeGreaterThan(0.35);

    // 5. Electric & Infinite & God also fire on heavy / parry_riposte
    for (const tier of ['electric', 'god', 'infinite'] as const) {
      match.hitstopTimer = 0;
      match.projectiles = [];
      player.armorTier = tier;
      player.armorLightningCooldown = 0;
      player.attackCooldown = 0;
      player.riposteTimer = 0.4;
      player.riposteTargetId = enemy.id;
      enemy.x = 0;
      enemy.z = -12;
      const evs = stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(505));
      expect(evs.some((e) => e.type === 'armor_lightning' && e.armorTier === tier)).toBe(true);
      const b = match.projectiles.find((p) => p.isArmorLightning)!;
      expect(b.piercing).toBe(tier === 'infinite');
    }
  });

  it('implements Boss II Shadow Warlord (Shadow King armor, Sword & Bow, Fireballs, Phase 2 3-Fireball Fan, Win Lightning unlock on Emerald armor)', () => {
    const profiles = createDefaultProfiles();
    expect(profiles.normal.lightningUnlocked).toBe(false);
    expect(profiles.acer_creator.lightningUnlocked).toBe(true);

    // 1. Spawn Shadow Warlord in shadow_king armor with Sword & Bow + 2 obsidian pillars
    const match = createMatch({ mode: 'shadow_warlord', profile: profiles.normal, rng: makeSeededRng(606) });
    match.phase = 'fighting';
    match.introTimer = 0;
    expect(match.pillars).toEqual([
      { x: -11.5, z: -2, radius: 1.15 },
      { x: 11.5, z: -2, radius: 1.15 },
    ]);

    const player = match.fighters.find((f) => f.isPlayer)!;
    const warlord = match.fighters.find((f) => f.isBoss)!;
    expect(warlord.id).toBe('boss_shadow_warlord');
    expect(warlord.displayName).toBe('Sword & Bow');
    expect(warlord.armorTier).toBe('shadow_king');
    expect(warlord.weaponId).toBe('sword');
    expect(warlord.secondaryWeaponId).toBe('bow');
    expect(warlord.maxHits).toBe(15);

    // 2. Boss II shoots Fireball at mid/long range (> 4.5u)
    player.x = 0;
    player.z = 8;
    warlord.x = 0;
    warlord.z = -2;
    warlord.attackCooldown = 0;
    warlord.specialCooldown = 99;
    warlord.bossRingCooldown = 99;
    const fballEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(fballEvs.some((e) => e.type === 'boss_fireball' && e.attackerId === warlord.id)).toBe(true);
    expect(match.projectiles.filter((p) => p.isFireball)).toHaveLength(1);

    // 3. Phase 2 shoots 3-Fireball Fan!
    match.projectiles = [];
    warlord.bossPhase = 2;
    warlord.attackCooldown = 0;
    const fanEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(fanEvs.some((e) => e.type === 'boss_fireball')).toBe(true);
    expect(match.projectiles.filter((p) => p.isFireball)).toHaveLength(3);

    // 4. Defeating Shadow Warlord awards unlockedLightning & persists lightningUnlocked on profile
    useGameStore.getState().resetProfiles();
    expect(useGameStore.getState().getActiveProfile().lightningUnlocked).toBe(false);
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      match,
    );
    expect(useGameStore.getState().lastPrize?.unlockedLightning).toBe(true);
    expect(useGameStore.getState().getActiveProfile().lightningUnlocked).toBe(true);

    // 5. With lightningUnlocked: true, player fires piercing lightning even wearing Emerald armor!
    const afterMatch = createMatch({
      mode: '1v1',
      profile: useGameStore.getState().getActiveProfile(),
      rng: makeSeededRng(607),
    });
    afterMatch.phase = 'fighting';
    afterMatch.introTimer = 0;
    const pAfter = afterMatch.fighters.find((f) => f.isPlayer)!;
    expect(pAfter.armorTier).toBe('emerald');
    expect(pAfter.lightningUnlocked).toBe(true);
    pAfter.comboStep = 1;
    pAfter.comboWindowTimer = 0.8;
    pAfter.attackCooldown = 0;
    const boltEvs = stepMatch(afterMatch, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(607));
    expect(boltEvs.some((e) => e.type === 'armor_lightning' && e.attackerId === pAfter.id)).toBe(true);
    expect(afterMatch.projectiles.some((p) => p.isArmorLightning && p.piercing)).toBe(true);
  });

  it('implements Boss III Shadow Storm (Shadow King armor, Crossbow, Piercing Lightning + Phase 2 3-Bolt Fan, 10,000 HB + Win Fireballs)', () => {
    const profiles = createDefaultProfiles();
    expect(profiles.normal.fireballUnlocked).toBe(false);
    expect(profiles.acer_creator.fireballUnlocked).toBe(true);

    // 1. Spawn Shadow Storm in shadow_king armor with Crossbow + lightningUnlocked + 2 obsidian pillars
    const match = createMatch({ mode: 'shadow_storm', profile: profiles.normal, rng: makeSeededRng(707) });
    match.phase = 'fighting';
    match.introTimer = 0;
    expect(match.pillars).toEqual([
      { x: -11.5, z: -2, radius: 1.15 },
      { x: 11.5, z: -2, radius: 1.15 },
    ]);

    const player = match.fighters.find((f) => f.isPlayer)!;
    const storm = match.fighters.find((f) => f.isBoss)!;
    expect(storm.id).toBe('boss_shadow_storm');
    expect(storm.displayName).toBe('Crossbow');
    expect(storm.armorTier).toBe('shadow_king');
    expect(storm.weaponId).toBe('crossbow');
    expect(storm.lightningUnlocked).toBe(true);
    expect(storm.maxHits).toBe(30);
    expect(storm.potions.flame_resistance_potion).toBe(4);

    // Co-op allyAcer grants +10 bonus hits (40 total) to Shadow Storm
    const coopStorm = createMatch({
      mode: 'shadow_storm',
      profile: profiles.normal,
      allyAcer: true,
      rng: makeSeededRng(707),
    });
    expect(coopStorm.fighters.find((f) => f.isBoss)?.maxHits).toBe(40);

    // 2. Boss III Phase 1 shoots 2-Bolt Piercing Lightning Volley
    player.x = 0;
    player.z = 8;
    storm.x = 0;
    storm.z = -4;
    storm.attackCooldown = 0;
    storm.specialCooldown = 99;
    storm.bossRingCooldown = 99;
    const boltEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(boltEvs.some((e) => e.type === 'armor_lightning' && e.attackerId === storm.id)).toBe(true);
    expect(match.projectiles.filter((p) => p.isArmorLightning && p.piercing)).toHaveLength(2);

    // 3. Phase 2 shoots 5-Bolt Piercing Lightning Storm Fan!
    match.projectiles = [];
    storm.bossPhase = 2;
    storm.attackCooldown = 0;
    const fanEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(fanEvs.some((e) => e.type === 'armor_lightning')).toBe(true);
    expect(match.projectiles.filter((p) => p.isArmorLightning && p.piercing)).toHaveLength(5);

    // 4. Victory awards 10,000 HB + unlockedFireballs: true & persists fireballUnlocked on profile
    const prize = generateVictoryPrize('shadow_storm', profiles.normal, undefined, makeSeededRng(707));
    expect(prize.hydrobucks).toBe(10000);
    expect(prize.unlockedFireballs).toBe(true);
    expect(prize.headline).toBe('Shadow Storm Defeated!');

    useGameStore.getState().resetProfiles();
    const hbBefore = useGameStore.getState().getActiveProfile().hydrobucks;
    useGameStore.getState().handleCombatEvents(
      [{ type: 'match_end', outcome: 'victory', winnerNames: ['Sword'], withAcer: false }],
      match,
    );
    expect(useGameStore.getState().getActiveProfile().fireballUnlocked).toBe(true);
    expect(useGameStore.getState().getActiveProfile().hydrobucks).toBeGreaterThanOrEqual(hbBefore + 10000);

    // 5. With fireballUnlocked: true, player fires explosive 3D Fireballs on Heavy / Combo-3 / Riposte!
    const fbMatch = createMatch({
      mode: '1v1',
      profile: useGameStore.getState().getActiveProfile(),
      rng: makeSeededRng(708),
    });
    fbMatch.phase = 'fighting';
    fbMatch.introTimer = 0;
    const pFb = fbMatch.fighters.find((f) => f.isPlayer)!;
    expect(pFb.fireballUnlocked).toBe(true);
    pFb.comboStep = 1;
    pFb.comboWindowTimer = 0.8;
    pFb.attackCooldown = 0;
    const fbEvs = stepMatch(fbMatch, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(708));
    expect(fbEvs.some((e) => e.type === 'boss_fireball' && e.attackerId === pFb.id)).toBe(true);
    expect(fbMatch.projectiles.some((p) => p.isFireball && p.aoeRadius === 2.5)).toBe(true);
  });

  it('fires 10 Storm Shurikens for Acer Creator on attack and triggers one-shot Storm effect even on a 30-HP guarding boss', () => {
    const profiles = createDefaultProfiles();
    expect(WEAPONS.shurikens.projectileCount).toBe(10);
    expect(WEAPONS.shurikens.hitsPerStrike).toBe(5);
    expect(WEAPONS.shurikens.signatureMove).toContain('Storm Shurikens');

    const match = createMatch({ mode: '1v1', profile: profiles.acer_creator, rng: makeSeededRng(808) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const acer = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    acer.x = 0;
    acer.z = 6;
    enemy.x = 0;
    enemy.z = 0;
    enemy.hitsRemaining = 30;
    enemy.maxHits = 30;
    enemy.guardActive = true; // Storm Shuriken bypasses Guard!
    enemy.guardStamina = 3;
    enemy.invulnTimer = 0;
    enemy.dashCooldown = 99;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(808));
    const stars = match.projectiles.filter((p) => p.isLightningShuriken);
    expect(stars).toHaveLength(10);
    expect(stars.every((s) => s.boltColorHex === '#ffd700' && s.hitsDamage === 5)).toBe(true);

    // Isolate a single center star -> triggers storm_cast and one-shots the 30-HP guarding boss!
    match.projectiles = [stars[5]];
    let stormEvFound = false;
    for (let i = 0; i < 15; i += 1) {
      match.hitstopTimer = 0;
      const evs = stepMatch(match, IDLE_INPUT, 0.025, makeSeededRng(808));
      if (evs.some((e) => e.type === 'storm_cast' && e.casterId === acer.id && e.radius === 5.5)) {
        stormEvFound = true;
        break;
      }
    }
    expect(stormEvFound).toBe(true);
    expect(enemy.hitsRemaining).toBe(0);
    expect(enemy.alive).toBe(false);
  });

  it('implements Boss IV Shadow Inferno (ultra-fast 30-hit Shadow Swordmaster, Fireballs + Phase 2 3-Fireball Fan, 15,000 HB Victory)', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'shadow_inferno', profile: profiles.normal, rng: makeSeededRng(909) });
    match.phase = 'fighting';
    match.introTimer = 0;

    expect(match.pillars).toEqual([
      { x: -11.5, z: -2, radius: 1.15 },
      { x: 11.5, z: -2, radius: 1.15 },
    ]);

    const player = match.fighters.find((f) => f.isPlayer)!;
    const inferno = match.fighters.find((f) => f.isBoss)!;
    expect(inferno.id).toBe('boss_shadow_inferno');
    expect(inferno.weaponId).toBe('sword');
    expect(inferno.displayName).toBe('Sword');
    expect(inferno.armorTier).toBe('shadow_king');
    expect(inferno.maxHits).toBe(30);
    expect(inferno.potions.flame_resistance_potion).toBe(6);

    // Co-op allyAcer gives +10 bonus hits (40 total)
    const coopInferno = createMatch({
      mode: 'shadow_inferno',
      profile: profiles.normal,
      allyAcer: true,
      rng: makeSeededRng(909),
    });
    expect(coopInferno.fighters.find((f) => f.isBoss)?.maxHits).toBe(40);

    // Faster movement speed (1.55x Phase 1 -> > 11 u/s)
    player.x = 0;
    player.z = 12;
    inferno.x = 0;
    inferno.z = -12;
    inferno.dashCooldown = 99;
    inferno.attackCooldown = 99;
    inferno.specialCooldown = 99;
    inferno.bossRingCooldown = 99;
    inferno.jumpCooldown = 99;
    stepMatch(match, IDLE_INPUT, 0.04, () => 0.99);
    expect(Math.hypot(inferno.vx, inferno.vz)).toBeGreaterThan(11.0);

    // Phase 1 shoots 2-Fireball Twin Volley!
    inferno.x = 0;
    inferno.z = 2;
    inferno.attackCooldown = 0;
    const fbEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(fbEvs.some((e) => e.type === 'boss_fireball' && e.attackerId === inferno.id)).toBe(true);
    expect(match.projectiles.filter((p) => p.isFireball)).toHaveLength(2);

    // Phase 2 shoots 5-Fireball Inferno Fan!
    match.projectiles = [];
    inferno.bossPhase = 2;
    inferno.attackCooldown = 0;
    const fanEvs = stepMatch(match, IDLE_INPUT, 0.016, () => 0.1);
    expect(fanEvs.some((e) => e.type === 'boss_fireball')).toBe(true);
    expect(match.projectiles.filter((p) => p.isFireball)).toHaveLength(5);

    // Victory Prize awards 15,000 HB + unlockedFireballs
    const prize = generateVictoryPrize('shadow_inferno', profiles.normal, undefined, makeSeededRng(909));
    expect(prize.hydrobucks).toBe(15000);
    expect(prize.unlockedFireballs).toBe(true);
    expect(prize.headline).toBe('Shadow Inferno Defeated!');
  });

  it('launches Shadow Inferno into a brutal 2-hit parabolic Jump Slam + Phase 2 4-way Fireball cross-burst + 3.6s/2.4s recharge', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: 'shadow_inferno', profile: profiles.normal, rng: makeSeededRng(910) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const inferno = match.fighters.find((f) => f.isBoss)!;
    expect(inferno.jumpCooldown).toBe(2.0);
    expect(inferno.jumpY).toBe(0);

    // 1. Trigger Jump Launch when jumpCooldown <= 0 and player is 8u away -> Phase 1 recharge 3.6s
    player.x = 0;
    player.z = 8;
    player.hitsRemaining = 10;
    player.maxHits = 10;
    player.guardActive = false;
    inferno.x = 0;
    inferno.z = 0;
    inferno.jumpCooldown = 0;
    inferno.attackCooldown = 99;
    inferno.specialCooldown = 99;
    inferno.bossRingCooldown = 99;

    const launchEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(910));
    expect(launchEvs.some((e) => e.type === 'boss_jump_launch' && e.fighterId === inferno.id)).toBe(true);
    expect(inferno.action).toBe('jump');
    expect(inferno.jumpCooldown).toBe(3.6);

    // 2. Step through 0.66s arc -> reaches jumpY > 4 at apex and lands with 2-hit boss_jump_slam (10 -> 8)!
    let maxJumpY = 0;
    let slammed = false;
    for (let i = 0; i < 30; i += 1) {
      match.hitstopTimer = 0;
      const evs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(910));
      if ((inferno.jumpY ?? 0) > maxJumpY) maxJumpY = inferno.jumpY ?? 0;
      if (evs.some((e) => e.type === 'boss_jump_slam' && e.fighterId === inferno.id)) {
        slammed = true;
        break;
      }
    }
    expect(maxJumpY).toBeGreaterThan(4.0);
    expect(slammed).toBe(true);
    expect(inferno.jumpY).toBe(0);
    expect(player.hitsRemaining).toBe(8); // Lethal 2-hit Jump Slam!

    // 3. Phase 2 Jump Slam recharges at 2.4s & unleashes 4-way radial Fireball cross-burst on landing!
    match.hitstopTimer = 0;
    match.projectiles = [];
    inferno.bossPhase = 2;
    inferno.jumpCooldown = 0.02;
    player.x = 0;
    player.z = -10;
    inferno.x = 0;
    inferno.z = 0;
    inferno.attackCooldown = 99;
    inferno.specialCooldown = 99;
    const secondLaunch = stepMatch(match, IDLE_INPUT, 0.03, makeSeededRng(910));
    expect(secondLaunch.some((e) => e.type === 'boss_jump_launch' && e.fighterId === inferno.id)).toBe(true);
    expect(inferno.jumpCooldown).toBe(2.4);

    // Player dodges diagonally out of the landing zone so all 4 cardinal cross-burst fireballs remain in flight
    player.x = 8;
    player.z = -16;

    let phase2Slammed = false;
    for (let i = 0; i < 30; i += 1) {
      match.hitstopTimer = 0;
      const evs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(910));
      if (evs.some((e) => e.type === 'boss_jump_slam')) {
        phase2Slammed = true;
        break;
      }
    }
    expect(phase2Slammed).toBe(true);
    expect(match.projectiles.filter((p) => p.isFireball)).toHaveLength(4);
  });

  it('runs Dungeon Crawl with 4 corridor pillars, Floor 1->2 North Gate progression (+2 HP heal + potion), Floor 5 Overlord, and Spirit Orb +1 HP heal', () => {
    const profile = createDefaultProfiles().normal;
    const match = createMatch({
      mode: 'dungeon',
      profile,
      allyAcer: false,
      rng: makeSeededRng(777),
    });

    // 1. Floor 1 spawns 1 welcoming Emerald rival (5 HP) and 4 corridor pillars leading to (0, -19.5)
    expect(match.dungeonFloor).toBe(1);
    expect(match.dungeonGateOpen).toBe(false);
    expect(match.dungeonGateX).toBe(0);
    expect(match.dungeonGateZ).toBe(-19.5);
    expect(match.pillars).toHaveLength(4);
    const f1Enemies = match.fighters.filter((f) => !f.isPlayer);
    expect(f1Enemies).toHaveLength(1);
    expect(f1Enemies[0].armorTier).toBe('emerald');
    expect(f1Enemies[0].maxHits).toBe(5);

    const player = match.fighters.find((f) => f.isPlayer)!;
    expect(player.z).toBe(11.5);
    expect(player.facingAngle).toBeCloseTo(Math.PI, 4);

    // Advance out of intro
    match.phase = 'fighting';
    match.introTimer = 0;

    // 2. Spirit Orb pickup in Dungeon Crawl heals +1 Hit (clamped to maxHits)
    player.hitsRemaining = 2;
    player.x = 0;
    player.z = 0;
    match.spiritOrb = { active: true, x: 0, z: 0, spawnTimer: 0 };
    const orbEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(777));
    expect(orbEvs.some((e) => e.type === 'spirit_orb_pickup' && e.fighterId === player.id)).toBe(true);
    expect(player.hitsRemaining).toBe(3);

    // 3. Clearing all Floor 1 enemies opens the North Gate instead of ending the match
    f1Enemies[0].alive = false;
    f1Enemies[0].hitsRemaining = 0;
    const gateEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(777));
    expect(match.phase).toBe('fighting');
    expect(match.dungeonGateOpen).toBe(true);
    expect(gateEvs.some((e) => e.type === 'dungeon_gate_open' && e.floor === 1 && e.z === -19.5)).toBe(true);

    // 4. Walking into the open North Gate (0, -19.5) advances to Floor 2, heals +5 HP (2->7 on 10-HP cap), refills stamina & grants +1 potion
    player.maxHits = 10;
    player.hitsRemaining = 2;
    player.x = 0;
    player.z = -18.0; // within 3.2u of (0, -19.5)
    player.guardStamina = 0;
    player.specialCooldown = 5;
    const totalPotionsBefore =
      player.potions.flame_resistance_potion +
      player.potions.water_bottle +
      player.potions.gold_resistance_potion;

    const advEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(777));
    const advEv = advEvs.find((e) => e.type === 'dungeon_advance');
    expect(advEv).toBeDefined();
    if (advEv && advEv.type === 'dungeon_advance') {
      expect(advEv.floor).toBe(2);
      expect(advEv.healAmount).toBe(5);
      expect(advEv.bonusHb).toBe(60);
    }
    expect(match.dungeonFloor).toBe(2);
    expect(match.dungeonClearedFloors).toBe(1);
    expect(match.dungeonGateOpen).toBe(false);
    expect(player.z).toBe(11.5);
    expect(player.hitsRemaining).toBe(7); // 2 + 5 healed!
    expect(player.guardStamina).toBe(player.maxGuardStamina);
    expect(player.specialCooldown).toBe(0);
    const totalPotionsAfter =
      player.potions.flame_resistance_potion +
      player.potions.water_bottle +
      player.potions.gold_resistance_potion;
    expect(totalPotionsAfter).toBe(totalPotionsBefore + 1);

    // Floor 2 spawns 2 Gold/Flame rivals (5 HP each)
    const f2Enemies = match.fighters.filter((f) => !f.isPlayer && f.alive);
    expect(f2Enemies).toHaveLength(2);
    expect(f2Enemies.map((e) => e.armorTier)).toEqual(['gold', 'flame']);

    // 5. Fast-forward to Floor 5: verifies Dungeon Overlord Boss (Shadow King armor, 10 HP) + 1 Gold Vanguard
    match.dungeonFloor = 4;
    match.dungeonGateOpen = true;
    for (const e of match.fighters) {
      if (!e.isPlayer) {
        e.alive = false;
        e.hitsRemaining = 0;
      }
    }
    player.x = 0;
    player.z = -19.0;
    stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(777));
    expect(match.dungeonFloor).toBe(5);
    const f5Enemies = match.fighters.filter((f) => !f.isPlayer && f.alive);
    expect(f5Enemies).toHaveLength(2);
    const overlord = f5Enemies.find((e) => e.isBoss);
    expect(overlord).toBeDefined();
    expect(overlord?.armorTier).toBe('shadow_king');
    expect(overlord?.maxHits).toBe(10);
  });

  it('grants Ultimate Move Storm to Shadow King & Golden Crown armor (Instant One-Shot KO bypassing guard, 14s CD, +2 Flow) and rejects lower tiers', () => {
    // 1. Armor tier eligibility
    expect(hasStormArmor('shadow_king')).toBe(true);
    expect(hasStormArmor('golden_crown')).toBe(true);
    expect(hasStormArmor('infinite')).toBe(false);
    expect(hasStormArmor('emerald')).toBe(false);

    // 2. Rejected on Emerald and Infinite armor
    const profiles = createDefaultProfiles();
    for (const lowTier of ['emerald', 'infinite'] as const) {
      const lowMatch = createMatch({
        mode: '1v1',
        profile: { ...profiles.normal, equippedArmor: lowTier },
        rng: makeSeededRng(42),
      });
      lowMatch.phase = 'fighting';
      lowMatch.introTimer = 0;
      const p = lowMatch.fighters.find((f) => f.isPlayer)!;
      const e = lowMatch.fighters.find((f) => !f.isPlayer)!;
      expect(p.canUseStorm).toBe(false);
      p.x = 0;
      p.z = 4;
      e.x = 0;
      e.z = 0;
      const evs = stepMatch(lowMatch, { ...IDLE_INPUT, useStorm: true }, 0.02, makeSeededRng(42));
      expect(evs.some((ev) => ev.type === 'storm_cast')).toBe(false);
      expect(e.hitsRemaining).toBe(e.maxHits);
      expect(p.stormCooldown).toBe(0);
    }

    // 3. Succeeds on Shadow King & Golden Crown armor: Instant One-Shot KO even on a 30-hit Boss bypassing Guard, 14s CD, +2 Flow
    for (const highTier of ['shadow_king', 'golden_crown'] as const) {
      const highMatch = createMatch({
        mode: '1v1',
        profile: { ...profiles.normal, equippedArmor: highTier },
        rng: makeSeededRng(43),
      });
      highMatch.phase = 'fighting';
      highMatch.introTimer = 0;
      const p = highMatch.fighters.find((f) => f.isPlayer)!;
      const e = highMatch.fighters.find((f) => !f.isPlayer)!;
      expect(p.canUseStorm).toBe(true);
      p.x = 0;
      p.z = 5;
      e.x = 0;
      e.z = 0;
      e.maxHits = 30;
      e.hitsRemaining = 30;
      e.guardActive = true; // Must bypass Guard!
      e.guardStamina = 3;
      e.invulnTimer = 0;

      const evs = stepMatch(highMatch, { ...IDLE_INPUT, useStorm: true }, 0.02, makeSeededRng(43));
      const stormEv = evs.find((ev) => ev.type === 'storm_cast');
      expect(stormEv).toBeDefined();
      if (stormEv && stormEv.type === 'storm_cast') {
        expect(stormEv.radius).toBe(13.5);
        expect(stormEv.boltTargets).toHaveLength(1);
      }
      expect(e.hitsRemaining).toBe(0); // Instant One-Shot KO even on 30-hit Boss!
      expect(e.alive).toBe(false);
      expect(p.stormCooldown).toBeCloseTo(14.0, 2);
      expect(p.flowCount).toBeGreaterThanOrEqual(2);
      expect(highMatch.hitstopTimer).toBeGreaterThanOrEqual(0.09);

      // Cooldown prevents immediate re-cast
      highMatch.phase = 'fighting';
      highMatch.hitstopTimer = 0;
      const secondEvs = stepMatch(highMatch, { ...IDLE_INPUT, useStorm: true }, 0.02, makeSeededRng(43));
      expect(secondEvs.some((ev) => ev.type === 'storm_cast')).toBe(false);
    }
  });

  it('opens North Gate on Dungeon Floor 99 but ends in Grand Victory at Floor 100 with Conqueror prize', () => {
    expect(DUNGEON_MAX_FLOOR).toBe(100);
    const profiles = createDefaultProfiles();
    const match = createMatch({
      mode: 'dungeon',
      profile: profiles.normal,
      allyAcer: false,
      rng: makeSeededRng(100),
    });
    match.phase = 'fighting';
    match.introTimer = 0;

    // Floor 99 clear -> opens North Gate, does NOT end match
    match.dungeonFloor = 99;
    match.dungeonGateOpen = false;
    for (const f of match.fighters) {
      if (!f.isPlayer) {
        f.alive = false;
        f.hitsRemaining = 0;
      }
    }
    const f99Evs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(100));
    expect(match.phase).toBe('fighting');
    expect(match.dungeonGateOpen).toBe(true);
    expect(f99Evs.some((e) => e.type === 'dungeon_gate_open' && e.floor === 99)).toBe(true);

    // Advance into Floor 100 through the North Gate
    const player = match.fighters.find((f) => f.isPlayer)!;
    player.x = 0;
    player.z = -19.0;
    stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(100));
    expect(match.dungeonFloor).toBe(100);
    expect(match.dungeonGateOpen).toBe(false);

    // Clearing Floor 100 ends in Grand Victory (NO North Gate!)
    for (const f of match.fighters) {
      if (!f.isPlayer) {
        f.alive = false;
        f.hitsRemaining = 0;
      }
    }
    const f100Evs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(100));
    expect(match.dungeonGateOpen).toBe(false);
    expect(match.dungeonClearedFloors).toBe(100);
    expect(match.phase).toBe('ko_finish');
    expect(match.pendingOutcome).toBe('victory');
    expect(f100Evs.some((e) => e.type === 'dungeon_gate_open')).toBe(false);

    // Verify Floor 100 Conqueror prize (25,000 HB + 3 of each potion + unlocks; 0 HB for Creator)
    const normalPrize = generateVictoryPrize('dungeon', profiles.normal, undefined, makeSeededRng(100));
    expect(normalPrize.hydrobucks).toBe(25000);
    expect(normalPrize.headline).toBe('Floor 100 Dungeon Conquered!');
    expect(normalPrize.potions.flame_resistance_potion).toBe(3);
    expect(normalPrize.potions.water_bottle).toBe(3);
    expect(normalPrize.potions.gold_resistance_potion).toBe(3);
    expect(normalPrize.unlockedArmors).not.toContain('golden_crown');
    expect(normalPrize.unlockedArmors).toContain('shadow_king');
    expect(normalPrize.unlockedWeapons).toContain('trident');
    expect(normalPrize.unlockedLightning).toBe(true);
    expect(normalPrize.unlockedFireballs).toBe(true);

    const creatorPrize = generateVictoryPrize('dungeon', profiles.acer_creator, undefined, makeSeededRng(100));
    expect(creatorPrize.hydrobucks).toBe(0);
    expect(creatorPrize.isCreatorProfile).toBe(true);
  });

  it('spawns Elite God-rank 1v1 Duel rivals (15 HP, elite gear, 4 potions each, 2-hit Heavy, sharper IQ) while keeping Sparring Dojo welcoming', () => {
    const profiles = createDefaultProfiles();
    const eliteTiers = new Set(['adventurene', 'creative', 'god', 'infinite']);

    for (let seed = 1; seed <= 8; seed += 1) {
      const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(seed) });
      const rival = match.fighters.find((f) => !f.isPlayer)!;
      expect(rival.positionRank).toBe('god');
      expect(rival.maxHits).toBe(15);
      expect(rival.hitsRemaining).toBe(15);
      expect(eliteTiers.has(rival.armorTier)).toBe(true);
      expect(rival.potions.flame_resistance_potion).toBe(4);
      expect(rival.potions.water_bottle).toBe(4);
      expect(rival.potions.gold_resistance_potion).toBe(4);
      expect(rival.specialCooldown).toBe(2.2);
      expect(rival.smokeBombCooldown).toBe(2.8);
    }

    // Verify 2-hit Heavy strike damage from Elite 1v1 rival
    const heavyMatch = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(10) });
    heavyMatch.phase = 'fighting';
    heavyMatch.introTimer = 0;
    const p = heavyMatch.fighters.find((f) => f.isPlayer)!;
    const r = heavyMatch.fighters.find((f) => !f.isPlayer)!;
    p.x = 0;
    p.z = 0;
    p.maxHits = 10;
    p.hitsRemaining = 10;
    p.guardActive = false;
    p.invulnTimer = 0;
    r.weaponId = 'sword';
    r.x = 0;
    r.z = -2.0;
    r.facingAngle = 0;
    r.heavyPending = true;
    r.heavyWindupTimer = 0.01;
    stepMatch(heavyMatch, IDLE_INPUT, 0.02, makeSeededRng(10));
    expect(p.hitsRemaining).toBe(8); // 2-hit Heavy strike!

    // Practice / Sparring Dojo remains welcoming (Normal 5 HP, Gold armor, low defensive IQ)
    const dojo = createMatch({ mode: '1v1', profile: profiles.normal, practiceMode: true, rng: makeSeededRng(1) });
    const sparring = dojo.fighters.find((f) => !f.isPlayer)!;
    expect(sparring.positionRank).toBe('normal');
    expect(sparring.maxHits).toBe(5);
    const dojoIq = getAiDefensiveIq(sparring.armorTier, '1v1', undefined, true);
    const eliteIq = getAiDefensiveIq('god', '1v1', undefined, false);
    expect(eliteIq.guardChance).toBeGreaterThan(dojoIq.guardChance);
    expect(eliteIq.parryRatio).toBeGreaterThan(dojoIq.parryRatio);
    expect(eliteIq.dodgeChance).toBeGreaterThan(dojoIq.dodgeChance);
  });

  it('gives Peter (Admin) 3.5x Wonky 3-bolt Cosmic Lightning Fan and 2-hit 1.85x knockback on Heavy/Finisher strikes', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({
      mode: '1v1',
      profile: profiles.peter_admin,
      rng: makeSeededRng(350),
    });
    match.phase = 'fighting';
    match.introTimer = 0;

    const peter = match.fighters.find((f) => f.isPlayer)!;
    const rival = match.fighters.find((f) => !f.isPlayer)!;
    expect(peter.positionRank).toBe('admin');
    expect(peter.armorTier).toBe('infinite');

    // Position Peter in front of Rival and trigger 3rd-hit Finisher (combo_3)
    peter.x = 0;
    peter.z = 2.0;
    peter.facingAngle = Math.PI;
    peter.comboStep = 1;
    peter.comboWindowTimer = 0.8;
    peter.attackCooldown = 0;
    peter.armorLightningCooldown = 0;

    rival.x = 0;
    rival.z = 0;
    rival.maxHits = 10;
    rival.hitsRemaining = 10;
    rival.guardActive = false;
    rival.guardStamina = 0;
    rival.invulnTimer = 0;
    rival.attackCooldown = 99;
    rival.specialCooldown = 99;
    rival.dashCooldown = 99;

    const evs = stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(350));
    expect(evs.some((e) => e.type === 'armor_lightning' && e.attackerId === peter.id)).toBe(true);

    // 1. 3-Bolt Wonky Cosmic Lightning Fan (#67e8f9, #f472b6, #ffd700)
    const bolts = match.projectiles.filter((p) => p.isArmorLightning && p.ownerId === peter.id);
    expect(bolts).toHaveLength(3);
    expect(bolts.map((b) => b.boltColorHex)).toEqual(['#67e8f9', '#f472b6', '#ffd700']);

    // 2. 2-hit Finisher damage (10 -> 8) & massive 1.85x wonkified knockback (rival launched far north: z < -3.5)
    expect(rival.hitsRemaining).toBe(8);
    expect(rival.z).toBeLessThan(-3.5);
  });

  it('caps Acer Storm Shurikens to exact STORM_RADIUS (13.5u): expires before 16.5u while one-shotting within 12.5u', () => {
    expect(WEAPONS.shurikens.range).toBe(STORM_RADIUS);
    const profiles = createDefaultProfiles();

    // 1. Out of Storm range (16.5u away): shurikens expire cleanly before reaching the enemy
    const farMatch = createMatch({ mode: '1v1', profile: profiles.acer_creator, rng: makeSeededRng(811) });
    farMatch.phase = 'fighting';
    farMatch.introTimer = 0;
    const farAcer = farMatch.fighters.find((f) => f.isPlayer)!;
    const farEnemy = farMatch.fighters.find((f) => !f.isPlayer)!;
    farAcer.x = 0;
    farAcer.z = 8.25;
    farEnemy.x = 0;
    farEnemy.z = -8.25; // 16.5u away (> 13.5u STORM_RADIUS)
    farEnemy.maxHits = 30;
    farEnemy.hitsRemaining = 30;
    farEnemy.dashCooldown = 99;
    farEnemy.attackCooldown = 99;
    farEnemy.specialCooldown = 99;

    stepMatch(farMatch, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(811));
    expect(farMatch.projectiles.filter((p) => p.isLightningShuriken)).toHaveLength(10);
    for (let i = 0; i < 30; i += 1) {
      farMatch.hitstopTimer = 0;
      // Keep enemy stationary at 16.5u away
      farEnemy.x = 0;
      farEnemy.z = -8.25;
      stepMatch(farMatch, IDLE_INPUT, 0.025, makeSeededRng(811));
    }
    expect(farMatch.projectiles.filter((p) => p.isLightningShuriken)).toHaveLength(0);
    expect(farEnemy.hitsRemaining).toBe(30);
    expect(farEnemy.alive).toBe(true);

    // 2. Inside Storm range (12.0u away <= 13.5u): single star one-shots 30-HP enemy & triggers storm_cast
    const nearMatch = createMatch({ mode: '1v1', profile: profiles.acer_creator, rng: makeSeededRng(812) });
    nearMatch.phase = 'fighting';
    nearMatch.introTimer = 0;
    const nearAcer = nearMatch.fighters.find((f) => f.isPlayer)!;
    const nearEnemy = nearMatch.fighters.find((f) => !f.isPlayer)!;
    nearAcer.x = 0;
    nearAcer.z = 6.0;
    nearEnemy.x = 0;
    nearEnemy.z = -6.0; // 12.0u away (<= 13.5u STORM_RADIUS)
    nearEnemy.maxHits = 30;
    nearEnemy.hitsRemaining = 30;
    nearEnemy.invulnTimer = 0;
    nearEnemy.dashCooldown = 99;
    nearEnemy.attackCooldown = 99;
    nearEnemy.specialCooldown = 99;

    stepMatch(nearMatch, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(812));
    const nearStars = nearMatch.projectiles.filter((p) => p.isLightningShuriken);
    expect(nearStars).toHaveLength(10);
    nearMatch.projectiles = [nearStars[5]];

    let stormHit = false;
    for (let i = 0; i < 25; i += 1) {
      nearMatch.hitstopTimer = 0;
      nearEnemy.x = 0;
      nearEnemy.z = -6.0;
      const evs = stepMatch(nearMatch, IDLE_INPUT, 0.025, makeSeededRng(812));
      if (evs.some((e) => e.type === 'storm_cast' && e.casterId === nearAcer.id)) {
        stormHit = true;
        break;
      }
    }
    expect(stormHit).toBe(true);
    expect(nearEnemy.hitsRemaining).toBe(0);
    expect(nearEnemy.alive).toBe(false);
  });

  it('gives player-controlled Acer (Creator) zero recharge period for everything while preserving cooldowns for non-Creators & AI Ally Acer', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({
      mode: '1v1',
      profile: profiles.acer_creator,
      rng: makeSeededRng(999),
    });
    match.phase = 'fighting';
    match.introTimer = 0;

    const acer = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    expect(hasZeroRecharge(acer)).toBe(true);
    expect(hasZeroRecharge({ isPlayer: false, positionRank: 'creator' })).toBe(false); // AI Ally Acer still has normal cooldowns!
    expect(hasZeroRecharge({ isPlayer: true, positionRank: 'admin' })).toBe(false);
    expect(hasZeroRecharge({ isPlayer: true, positionRank: 'normal' })).toBe(false);

    // Keep enemy out of range so match doesn't end while testing all actions back-to-back
    acer.x = 0;
    acer.z = 10;
    enemy.x = 0;
    enemy.z = -18;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;

    // 1. Attack (Combo 3 triggers Armor Lightning + Fireball too) -> ALL cooldowns remain 0!
    acer.comboStep = 1;
    acer.comboWindowTimer = 0.8;
    stepMatch(match, { ...IDLE_INPUT, attack: true, aimAngle: Math.PI }, 0.016, makeSeededRng(999));
    expect(acer.attackCooldown).toBe(0);
    expect(acer.armorLightningCooldown).toBe(0);
    expect(acer.fireballCooldown).toBe(0);

    // 2. Dash -> dashCooldown remains 0!
    match.hitstopTimer = 0;
    stepMatch(match, { ...IDLE_INPUT, dash: true, moveZ: -1 }, 0.016, makeSeededRng(999));
    expect(acer.dashCooldown).toBe(0);

    // 3. Special Ability (Gold Shot) -> specialCooldown remains 0 and can cast back-to-back!
    acer.action = 'idle';
    acer.actionTimer = 0;
    const specEv1 = stepMatch(match, { ...IDLE_INPUT, useSpecial: true, aimX: 0, aimZ: 0 }, 0.016, makeSeededRng(999));
    expect(specEv1.some((e) => e.type === 'special_telegraph' && e.casterId === acer.id)).toBe(true);
    expect(acer.specialCooldown).toBe(0);
    acer.action = 'idle';
    acer.actionTimer = 0;
    const specEv2 = stepMatch(match, { ...IDLE_INPUT, useSpecial: true, aimX: 0, aimZ: 0 }, 0.016, makeSeededRng(999));
    expect(specEv2.some((e) => e.type === 'special_telegraph' && e.casterId === acer.id)).toBe(true);
    expect(acer.specialCooldown).toBe(0);

    // 4. Ultimate Move (Storm) -> stormCooldown remains 0 and can cast back-to-back!
    acer.action = 'idle';
    acer.actionTimer = 0;
    match.hitstopTimer = 0;
    const stormEv1 = stepMatch(match, { ...IDLE_INPUT, useStorm: true }, 0.016, makeSeededRng(999));
    expect(stormEv1.some((e) => e.type === 'storm_cast' && e.casterId === acer.id)).toBe(true);
    expect(acer.stormCooldown).toBe(0);
    acer.action = 'idle';
    acer.actionTimer = 0;
    match.hitstopTimer = 0;
    const stormEv2 = stepMatch(match, { ...IDLE_INPUT, useStorm: true }, 0.016, makeSeededRng(999));
    expect(stormEv2.some((e) => e.type === 'storm_cast' && e.casterId === acer.id)).toBe(true);
    expect(acer.stormCooldown).toBe(0);

    // 5. Blocking an enemy strike does NOT drain Acer's guardStamina
    acer.guardActive = true;
    acer.parryWindowTimer = 0;
    acer.guardStamina = acer.maxGuardStamina;
    acer.x = 0;
    acer.z = 0;
    enemy.x = 0;
    enemy.z = -1.8;
    enemy.weaponId = 'sword';
    enemy.facingAngle = 0;
    enemy.attackCooldown = 0;
    match.hitstopTimer = 0;
    // Trigger enemy melee attack directly via stepMatch with Acer guarding
    stepMatch(match, { ...IDLE_INPUT, guard: true }, 0.016, makeSeededRng(999));
    expect(acer.guardStamina).toBe(acer.maxGuardStamina);

    // 6. Non-Creator player (Normal) still has normal cooldowns
    const normalMatch = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(998) });
    normalMatch.phase = 'fighting';
    normalMatch.introTimer = 0;
    const normalPlayer = normalMatch.fighters.find((f) => f.isPlayer)!;
    stepMatch(normalMatch, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(998));
    expect(normalPlayer.attackCooldown).toBeGreaterThan(0);
    stepMatch(normalMatch, { ...IDLE_INPUT, dash: true, moveZ: -1 }, 0.016, makeSeededRng(998));
    expect(normalPlayer.dashCooldown).toBeGreaterThan(0);
  });

  it('implements Boss V Shadow Gale (Shadow King armor, 35 HP, 3/5-way Wind Blasts, aerial Jump Shot, 20,000 HB Victory)', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({
      mode: 'shadow_gale',
      profile: profiles.normal,
      rng: makeSeededRng(505),
    });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const gale = match.fighters.find((f) => f.id === 'boss_shadow_gale')!;
    expect(gale).toBeDefined();
    expect(gale.isBoss).toBe(true);
    expect(gale.armorTier).toBe('shadow_king');
    expect(gale.weaponId).toBe('bow');
    expect(gale.maxHits).toBe(35);
    expect(gale.hitsRemaining).toBe(35);
    expect(gale.potions.flame_resistance_potion).toBe(6);

    // 1. Ground Wind Blast volley (3-way fan in Phase 1)
    player.x = 0;
    player.z = 8;
    gale.x = 0;
    gale.z = -4;
    gale.jumpCooldown = 99;
    gale.specialCooldown = 99;
    gale.attackCooldown = 0;
    stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(505));
    const groundWinds = match.projectiles.filter((p) => p.isWindBlast && p.ownerId === gale.id);
    expect(groundWinds).toHaveLength(3);
    expect(groundWinds[0].boltColorHex).toBe('#5eead4');
    expect(groundWinds[0].hitsDamage).toBe(1);

    // 2. Aerial Jump Shot: launches into parabolic leap & fires 3-way 2-hit Wind Blast volley at mid-air apex!
    match.projectiles = [];
    gale.jumpCooldown = 0;
    gale.attackCooldown = 99;
    gale.specialCooldown = 99;
    const launchEvs = stepMatch(match, IDLE_INPUT, 0.02, makeSeededRng(505));
    expect(launchEvs.some((e) => e.type === 'boss_jump_launch' && e.fighterId === gale.id)).toBe(true);
    expect(gale.action).toBe('jump');

    let jumpShotFired = false;
    let jumpShotY = 0;
    for (let i = 0; i < 25; i += 1) {
      match.hitstopTimer = 0;
      const evs = stepMatch(match, IDLE_INPUT, 0.04, makeSeededRng(505));
      const shotEv = evs.find((e) => e.type === 'boss_jump_shot' && e.fighterId === gale.id);
      if (shotEv && shotEv.type === 'boss_jump_shot') {
        jumpShotFired = true;
        jumpShotY = shotEv.y;
        break;
      }
    }
    expect(jumpShotFired).toBe(true);
    expect(jumpShotY).toBeGreaterThan(5.0);
    const airWinds = match.projectiles.filter((p) => p.isWindBlast && p.hitsDamage === 2);
    expect(airWinds).toHaveLength(3);

    // 3. Co-op scaling (+10 hits -> 45 HP) & 20,000 HB Victory prize
    const coopMatch = createMatch({
      mode: 'shadow_gale',
      profile: profiles.normal,
      allyAcer: true,
      rng: makeSeededRng(506),
    });
    const coopGale = coopMatch.fighters.find((f) => f.id === 'boss_shadow_gale')!;
    expect(coopGale.maxHits).toBe(45);

    const prize = generateVictoryPrize('shadow_gale', profiles.normal, undefined, makeSeededRng(505));
    expect(prize.hydrobucks).toBe(20000);
    expect(prize.headline).toBe('Shadow Gale Defeated!');
  });

  it('gives every character a rechargeable Smoke Bomb (spawns cloud, staggers & interrupts nearby foes, 8s CD / 0s for Acer Creator, AI uses under pressure)', () => {
    const profiles = createDefaultProfiles();
    const match = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(747) });
    match.phase = 'fighting';
    match.introTimer = 0;

    const player = match.fighters.find((f) => f.isPlayer)!;
    const enemy = match.fighters.find((f) => !f.isPlayer)!;
    expect(player.smokeBombCooldown).toBe(0);
    expect(enemy.smokeBombCooldown).toBe(2.8);
    expect(match.smokeClouds).toHaveLength(0);

    // Place enemy right next to player winding up a Heavy Attack
    player.x = 0;
    player.z = 0;
    enemy.x = 0;
    enemy.z = -2.5;
    enemy.invulnTimer = 0;
    enemy.heavyPending = true;
    enemy.heavyWindupTimer = 0.3;
    enemy.action = 'heavy_windup';
    enemy.actionTimer = 0.3;

    // 1. Player triggers Smoke Bomb -> full-arena cloud (radius 26), blinds ALL opponents (4.0s) even across the arena, NEVER blinds caster, interrupts windups, 8s CD
    expect(SMOKE_CLOUD_RADIUS).toBe(26.0);
    expect(SMOKE_BLIND_DURATION).toBe(4.0);
    enemy.x = 0;
    enemy.z = -20.0; // across the arena!
    const evs = stepMatch(match, { ...IDLE_INPUT, useSmokeBomb: true }, 0.016, makeSeededRng(747));
    expect(
      evs.some(
        (e) =>
          e.type === 'smoke_bomb' &&
          e.fighterId === player.id &&
          e.radius === 26.0 &&
          e.duration === SMOKE_CLOUD_DURATION,
      ),
    ).toBe(true);
    expect(match.smokeClouds).toHaveLength(1);
    expect(player.smokeBombCooldown).toBeCloseTo(SMOKE_BOMB_COOLDOWN, 2);
    expect(player.invulnTimer).toBeGreaterThanOrEqual(0.4);
    expect(player.smokeStealthTimer).toBeCloseTo(SMOKE_STEALTH_DURATION, 2);
    expect(player.smokeBlindTimer).toBe(0); // Caster is NEVER blinded!
    expect(enemy.smokeBlindTimer).toBeCloseTo(SMOKE_BLIND_DURATION, 2); // Opponent IS blinded!
    expect(enemy.heavyPending).toBe(false);
    expect(enemy.action).toBe('staggered');

    // HUD snapshot exposes playerSmokeScreenActive & enemy smokeBlinded without blinding player
    const hudSnap = buildMatchHudSnapshot(match);
    expect(hudSnap.playerSmokeScreenActive).toBe(true);
    expect(hudSnap.player?.smokeBlinded).toBe(false);
    expect(hudSnap.enemies[0]?.smokeBlinded).toBe(true);
    expect(hudSnap.enemies[0]?.smokeBlindTimer).toBeGreaterThan(3.5);

    // Blinded opponent takes 1 hit per second of blind (4 total hits across 4.0s: 15 -> 11) while user takes 0 damage!
    const enemyHpBeforeBlind = enemy.hitsRemaining;
    const playerHpBeforeBlind = player.hitsRemaining;
    enemy.attackCooldown = 99;
    enemy.specialCooldown = 99;
    enemy.smokeBombCooldown = 99;
    for (let t = 0; t < 100; t += 1) {
      match.hitstopTimer = 0;
      stepMatch(match, IDLE_INPUT, 0.05, makeSeededRng(747));
    }
    expect(enemy.smokeBlindTimer).toBe(0);
    expect(enemy.hitsRemaining).toBe(enemyHpBeforeBlind - 4);
    expect(player.hitsRemaining).toBe(playerHpBeforeBlind);
    expect(match.smokeClouds).toHaveLength(0);

    // Attacking cancels stealth
    stepMatch(match, { ...IDLE_INPUT, attack: true }, 0.016, makeSeededRng(747));
    expect(player.smokeStealthTimer).toBe(0);

    // 2. Acer (Creator) has 0s Smoke Bomb recharge!
    const acerMatch = createMatch({ mode: '1v1', profile: profiles.acer_creator, rng: makeSeededRng(748) });
    acerMatch.phase = 'fighting';
    acerMatch.introTimer = 0;
    const acer = acerMatch.fighters.find((f) => f.isPlayer)!;
    stepMatch(acerMatch, { ...IDLE_INPUT, useSmokeBomb: true }, 0.016, makeSeededRng(748));
    expect(acer.smokeBombCooldown).toBe(0);
    expect(acerMatch.smokeClouds).toHaveLength(1);

    // 3. AI triggers its rechargeable Smoke Bomb when pressured at close range & <= 65% HP
    const aiMatch = createMatch({ mode: '1v1', profile: profiles.normal, rng: makeSeededRng(749) });
    aiMatch.phase = 'fighting';
    aiMatch.introTimer = 0;
    const p2 = aiMatch.fighters.find((f) => f.isPlayer)!;
    const ai = aiMatch.fighters.find((f) => !f.isPlayer)!;
    p2.x = 0;
    p2.z = 0;
    ai.x = 0;
    ai.z = -3.0;
    ai.smokeBombCooldown = 0;
    ai.hitsRemaining = Math.floor(ai.maxHits * 0.5);
    const aiEvs = stepMatch(aiMatch, IDLE_INPUT, 0.04, () => 0.001);
    expect(aiEvs.some((e) => e.type === 'smoke_bomb' && e.fighterId === ai.id)).toBe(true);
    expect(ai.smokeBombCooldown).toBeCloseTo(SMOKE_BOMB_COOLDOWN, 2);
  });
});
