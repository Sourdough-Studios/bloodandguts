import type {
  CombatMode,
  CombatModeSpec,
  PositionSpec,
  PotionId,
  PotionSpec,
  PowerPosition,
  ProfileId,
  ProfileState,
  SpecialAbilityId,
  SpecialAbilitySpec,
  TierId,
  TierSpec,
  WeaponId,
  WeaponSpec,
} from './types';

export const ARENA_RADIUS = 24;
export const BATTLE_START_CALLOUT = 'Blood and Guts, Go!' as const;

/**
 * All 12 Armor & Weapon Tiers in exact order: Worst -> Best.
 * Golden Crown is win-only (or Creator exclusive).
 */
export const TIER_ORDER: readonly TierId[] = [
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
] as const;

export const TIERS: Record<TierId, TierSpec> = {
  emerald: {
    id: 'emerald',
    rank: 1,
    name: 'Emerald',
    price: 0,
    starter: true,
    cooldownScale: 1.0,
    speedBonus: 0,
    material: {
      primaryHex: '#10b981',
      accentHex: '#065f46',
      emissiveHex: '#059669',
      emissiveIntensity: 0.12,
      metalness: 0.35,
      roughness: 0.42,
    },
  },
  gold: {
    id: 'gold',
    rank: 2,
    name: 'Gold',
    price: 120,
    cooldownScale: 0.97,
    speedBonus: 0.15,
    material: {
      primaryHex: '#f5b82e',
      accentHex: '#92400e',
      emissiveHex: '#d97706',
      emissiveIntensity: 0.16,
      metalness: 0.82,
      roughness: 0.24,
    },
  },
  flame: {
    id: 'flame',
    rank: 3,
    name: 'Flame',
    price: 250,
    cooldownScale: 0.94,
    speedBonus: 0.25,
    material: {
      primaryHex: '#ea580c',
      accentHex: '#7f1d1d',
      emissiveHex: '#ff4500',
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.34,
      auraHex: '#ff6b1a',
    },
  },
  electric: {
    id: 'electric',
    rank: 4,
    name: 'Electric',
    price: 420,
    cooldownScale: 0.91,
    speedBonus: 0.4,
    material: {
      primaryHex: '#0ea5e9',
      accentHex: '#1e3a8a',
      emissiveHex: '#38bdf8',
      emissiveIntensity: 0.52,
      metalness: 0.65,
      roughness: 0.22,
      auraHex: '#7dd3fc',
    },
    armorLightning: {
      label: 'Shoots Electric Lightning',
      boltHex: '#38bdf8',
      coreHex: '#e0f2fe',
      piercing: false,
    },
  },
  amber: {
    id: 'amber',
    rank: 5,
    name: 'Amber',
    price: 650,
    cooldownScale: 0.89,
    speedBonus: 0.45,
    material: {
      primaryHex: '#d97706',
      accentHex: '#451a03',
      emissiveHex: '#f59e0b',
      emissiveIntensity: 0.32,
      metalness: 0.48,
      roughness: 0.26,
      auraHex: '#fbbf24',
    },
  },
  obsidian: {
    id: 'obsidian',
    rank: 6,
    name: 'Obsidian',
    price: 950,
    cooldownScale: 0.87,
    speedBonus: 0.5,
    material: {
      primaryHex: '#1e1b2e',
      accentHex: '#6d28d9',
      emissiveHex: '#7c3aed',
      emissiveIntensity: 0.38,
      metalness: 0.72,
      roughness: 0.18,
      auraHex: '#8b5cf6',
    },
  },
  adventurene: {
    id: 'adventurene',
    rank: 7,
    name: 'Adventurene',
    price: 1350,
    cooldownScale: 0.85,
    speedBonus: 0.6,
    material: {
      primaryHex: '#14b8a6',
      accentHex: '#ca8a04',
      emissiveHex: '#2dd4bf',
      emissiveIntensity: 0.42,
      metalness: 0.68,
      roughness: 0.24,
      auraHex: '#5eead4',
    },
  },
  creative: {
    id: 'creative',
    rank: 8,
    name: 'Creative',
    price: 1900,
    cooldownScale: 0.82,
    speedBonus: 0.7,
    material: {
      primaryHex: '#ec4899',
      accentHex: '#6366f1',
      emissiveHex: '#f472b6',
      emissiveIntensity: 0.5,
      metalness: 0.62,
      roughness: 0.2,
      auraHex: '#c084fc',
    },
  },
  god: {
    id: 'god',
    rank: 9,
    name: 'God',
    price: 2800,
    cooldownScale: 0.79,
    speedBonus: 0.85,
    material: {
      primaryHex: '#f8fafc',
      accentHex: '#eab308',
      emissiveHex: '#fef08a',
      emissiveIntensity: 0.58,
      metalness: 0.86,
      roughness: 0.16,
      auraHex: '#fde047',
    },
    armorLightning: {
      label: 'Shoots Radiant Lightning',
      boltHex: '#fde047',
      coreHex: '#ffffff',
      piercing: false,
    },
  },
  infinite: {
    id: 'infinite',
    rank: 10,
    name: 'Infinite',
    price: 4200,
    cooldownScale: 0.76,
    speedBonus: 1.0,
    material: {
      primaryHex: '#312e81',
      accentHex: '#22d3ee',
      emissiveHex: '#818cf8',
      emissiveIntensity: 0.68,
      metalness: 0.88,
      roughness: 0.14,
      auraHex: '#67e8f9',
    },
    armorLightning: {
      label: 'Shoots Piercing Cosmic Lightning',
      boltHex: '#67e8f9',
      coreHex: '#c4b5fd',
      piercing: true,
    },
  },
  shadow_king: {
    id: 'shadow_king',
    rank: 11,
    name: 'Shadow King',
    price: 6500,
    cooldownScale: 0.73,
    speedBonus: 1.15,
    material: {
      primaryHex: '#0f0a14',
      accentHex: '#dc2626',
      emissiveHex: '#b91c1c',
      emissiveIntensity: 0.72,
      metalness: 0.84,
      roughness: 0.2,
      auraHex: '#ef4444',
    },
  },
  golden_crown: {
    id: 'golden_crown',
    rank: 12,
    name: 'Golden Crown',
    price: 0,
    creatorOnly: true,
    cooldownScale: 0.7,
    speedBonus: 1.3,
    material: {
      primaryHex: '#ffd700',
      accentHex: '#fffbeb',
      emissiveHex: '#facc15',
      emissiveIntensity: 0.82,
      metalness: 0.96,
      roughness: 0.1,
      auraHex: '#fef08a',
    },
    armorLightning: {
      label: 'Shoots Piercing Royal Lightning',
      boltHex: '#ffd700',
      coreHex: '#fffbeb',
      piercing: true,
    },
  },
};

export const TIER_LIST: readonly TierSpec[] = TIER_ORDER.map((id) => TIERS[id]);

export const WEAPON_ORDER: readonly WeaponId[] = [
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
] as const;

export const STARTER_WEAPONS: readonly WeaponId[] = [
  'sword',
  'dagger',
  'spear',
  'axe',
  'bow',
  'crossbow',
] as const;

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  sword: {
    id: 'sword',
    displayName: 'Sword',
    archetype: 'melee',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Balanced katana slash with crisp reach and steady tempo.',
    signatureMove: '+25% Parry Riposte Lunge',
    range: 3.4,
    cooldown: 0.55,
    projectileSpeed: 0,
    aoeRadius: 0,
    projectileCount: 0,
    swingArcRad: 1.35,
    hitsPerStrike: 1,
  },
  dagger: {
    id: 'dagger',
    displayName: 'Dagger',
    archetype: 'melee',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Lightning-fast close-quarters tanto strikes.',
    signatureMove: 'Shadow-Step Blink Flank',
    range: 2.35,
    cooldown: 0.34,
    projectileSpeed: 0,
    aoeRadius: 0,
    projectileCount: 0,
    swingArcRad: 1.05,
    hitsPerStrike: 1,
  },
  spear: {
    id: 'spear',
    displayName: 'Spear',
    archetype: 'melee',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Long-reach yari thrust that pokes rivals from safety.',
    signatureMove: 'Outer-Tipper +1 Flow & Knockback',
    range: 4.9,
    cooldown: 0.68,
    projectileSpeed: 0,
    aoeRadius: 0,
    projectileCount: 0,
    swingArcRad: 0.72,
    hitsPerStrike: 1,
  },
  axe: {
    id: 'axe',
    displayName: 'Axe',
    archetype: 'melee',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Wide-arc samurai war axe cleave that sweeps crowds.',
    signatureMove: 'Unstoppable Poise Heavy & 360° Finisher',
    range: 3.6,
    cooldown: 0.76,
    projectileSpeed: 0,
    aoeRadius: 0,
    projectileCount: 0,
    swingArcRad: 2.05,
    hitsPerStrike: 1,
  },
  bow: {
    id: 'bow',
    displayName: 'Bow',
    archetype: 'ranged',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Graceful yumi longbow firing high-velocity arrows.',
    signatureMove: 'Hold for Piercing Power-Shot',
    range: 19,
    cooldown: 0.74,
    projectileSpeed: 24,
    aoeRadius: 0,
    projectileCount: 1,
    swingArcRad: 0,
    hitsPerStrike: 1,
  },
  crossbow: {
    id: 'crossbow',
    displayName: 'Crossbow',
    archetype: 'ranged',
    availability: 'starter',
    starter: true,
    price: 0,
    description: 'Crisp mechanical bolt shot with blazing projectile speed.',
    signatureMove: 'Dash-Reload & Piercing 3rd Bolt',
    range: 20,
    cooldown: 0.66,
    projectileSpeed: 30,
    aoeRadius: 0,
    projectileCount: 1,
    swingArcRad: 0,
    hitsPerStrike: 1,
  },
  grenade: {
    id: 'grenade',
    displayName: 'Grenade',
    archetype: 'explosive',
    availability: 'must_buy',
    mustBuy: true,
    price: 350,
    description: 'Thrown explosive bomb that blasts enemies in an arc.',
    signatureMove: '1-Bounce Timed Fuse Blast',
    range: 14,
    cooldown: 1.05,
    projectileSpeed: 15,
    aoeRadius: 3.4,
    projectileCount: 1,
    swingArcRad: 0,
    hitsPerStrike: 1,
  },
  grenade_launcher: {
    id: 'grenade_launcher',
    displayName: 'Grenade Launcher',
    archetype: 'explosive',
    availability: 'must_buy',
    mustBuy: true,
    price: 900,
    description: 'High-velocity explosive cannon with massive blast radius.',
    signatureMove: 'Hold for High-Arc Cluster Mortar',
    range: 21,
    cooldown: 1.15,
    projectileSpeed: 24,
    aoeRadius: 4.1,
    projectileCount: 1,
    swingArcRad: 0,
    hitsPerStrike: 1,
  },
  trident: {
    id: 'trident',
    displayName: 'Trident',
    archetype: 'ranged',
    availability: 'win_only',
    winOnly: true,
    price: 0,
    description: 'Win-only legendary trident: elite melee reach plus piercing surge.',
    signatureMove: 'Melee + 3rd-Hit Piercing Surge',
    range: 16,
    cooldown: 0.56,
    projectileSpeed: 28,
    aoeRadius: 1.2,
    projectileCount: 1,
    swingArcRad: 1.25,
    hitsPerStrike: 1,
  },
  shurikens: {
    id: 'shurikens',
    displayName: 'Shurikens',
    archetype: 'ranged',
    availability: 'creator_only',
    creatorOnly: true,
    price: 0,
    description: 'Acer (Creator) exclusive: 10× Storm-range (13.5u) Shurikens — every star calls down an instant one-shot Storm bolt!',
    signatureMove: '10× Storm Shurikens · One-Shot',
    range: 13.5,
    cooldown: 0.36,
    projectileSpeed: 32,
    aoeRadius: 0,
    projectileCount: 10,
    swingArcRad: 0,
    hitsPerStrike: 5,
  },
};

export const WEAPON_LIST: readonly WeaponSpec[] = WEAPON_ORDER.map((id) => WEAPONS[id]);

export const SPECIAL_ABILITY_ORDER: readonly SpecialAbilityId[] = [
  'lava_rise',
  'air_burn',
  'gold_shot',
] as const;

export const SPECIAL_ABILITIES: Record<SpecialAbilityId, SpecialAbilitySpec> = {
  lava_rise: {
    id: 'lava_rise',
    name: 'Lava Rise',
    description: 'Erupts molten fissures beneath foes. Counter with Flame Resistance Potion!',
    counterPotion: 'flame_resistance_potion',
    cooldown: 9.5,
    telegraphDuration: 1.5,
    radius: 5.5,
    range: 18,
    hitsDamage: 2,
    colorHex: '#ff4500',
    accentHex: '#fbbf24',
  },
  air_burn: {
    id: 'air_burn',
    name: 'Air Burn',
    description: 'Ignites a searing skyfire vortex around rivals. Counter with Water Bottle!',
    counterPotion: 'water_bottle',
    cooldown: 9.0,
    telegraphDuration: 1.5,
    radius: 5.2,
    range: 18,
    hitsDamage: 2,
    colorHex: '#f97316',
    accentHex: '#fef08a',
  },
  gold_shot: {
    id: 'gold_shot',
    name: 'Gold Shot',
    description: 'Fires a blinding golden energy beam. Counter with Gold Resistance Potion!',
    counterPotion: 'gold_resistance_potion',
    cooldown: 8.5,
    telegraphDuration: 1.5,
    radius: 4.8,
    range: 22,
    hitsDamage: 2,
    colorHex: '#ffd700',
    accentHex: '#ffffff',
  },
};

export const SPECIAL_ABILITY_LIST: readonly SpecialAbilitySpec[] = SPECIAL_ABILITY_ORDER.map(
  (id) => SPECIAL_ABILITIES[id],
);

export const POTION_ORDER: readonly PotionId[] = [
  'flame_resistance_potion',
  'water_bottle',
  'gold_resistance_potion',
] as const;

export const POTIONS: Record<PotionId, PotionSpec> = {
  flame_resistance_potion: {
    id: 'flame_resistance_potion',
    name: 'Flame Resistance Potion',
    shortName: 'Flame Res',
    countersAbility: 'lava_rise',
    hotkey: '1',
    price: 20,
    colorHex: '#f97316',
    description: 'Drink right as Lava Rise erupts to negate all damage!',
  },
  water_bottle: {
    id: 'water_bottle',
    name: 'Water Bottle',
    shortName: 'Water Bottle',
    countersAbility: 'air_burn',
    hotkey: '2',
    price: 20,
    colorHex: '#38bdf8',
    description: 'Drink right as Air Burn ignites to douse the flames!',
  },
  gold_resistance_potion: {
    id: 'gold_resistance_potion',
    name: 'Gold Resistance Potion',
    shortName: 'Gold Res',
    countersAbility: 'gold_shot',
    hotkey: '3',
    price: 20,
    colorHex: '#facc15',
    description: 'Drink right as Gold Shot fires to deflect the beam!',
  },
};

export const POTION_LIST: readonly PotionSpec[] = POTION_ORDER.map((id) => POTIONS[id]);

export const POSITIONS_OF_POWER: Record<PowerPosition, PositionSpec> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    maxHits: 5,
    badgeColor: '#10b981',
    description: 'Standard samurai challenger — 5 hits to KO.',
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    maxHits: 10,
    badgeColor: '#38bdf8',
    description: 'Developer rank granted to Peter — 10 hits to KO.',
  },
  god: {
    id: 'god',
    label: 'God',
    maxHits: 15,
    badgeColor: '#f59e0b',
    description: 'Ascended warrior rank — 15 hits to KO.',
  },
  creator: {
    id: 'creator',
    label: 'Creator',
    maxHits: 30,
    badgeColor: '#ffd700',
    description: 'Acer Stanley — Creator of Blood and Guts — 30 hits to KO.',
  },
};

export const COMBAT_MODES: Record<CombatMode, CombatModeSpec> = {
  '1v1': {
    id: '1v1',
    name: '1v1 Challenge',
    shortName: '1v1 Duel',
    description: 'Head-to-head samurai duel on the sunlit grasslands.',
    rewardHint: '+80 Hydrobucks + Potion / Gear Drop',
  },
  ffa: {
    id: 'ffa',
    name: 'Free for All',
    shortName: 'Free for All',
    description: '5-samurai chaotic brawl — last one standing wins!',
    rewardHint: '+180 Hydrobucks + High Gear Drop Chance',
  },
  tournament: {
    id: 'tournament',
    name: 'Tournament',
    shortName: 'Tournament',
    description: '8-fighter 3-round bracket (Quarterfinal → Semifinal → Final).',
    rewardHint: '+350 Hydrobucks + Win-Only Trident / Golden Crown Chance',
  },
  shadow_king: {
    id: 'shadow_king',
    name: 'Shadow King Challenge',
    shortName: 'Shadow King',
    description: 'Face the Shadow King boss in a high-stakes showdown!',
    rewardHint: '+500 Hydrobucks + Elite Tier / Win-Only Unlock',
  },
  shadow_warlord: {
    id: 'shadow_warlord',
    name: 'Shadow Warlord Challenge',
    shortName: 'Shadow Warlord',
    description: 'Boss II in Shadow King armor with Sword, Bow & Fireballs — win Lightning!',
    rewardHint: '+500 Hydrobucks + Win Lightning Power ⚡',
  },
  shadow_storm: {
    id: 'shadow_storm',
    name: 'Shadow Storm Challenge',
    shortName: 'Shadow Storm',
    description: 'Boss III in Shadow King armor with Crossbow & Lightning — win 10,000 HB + Fireballs!',
    rewardHint: '+10,000 Hydrobucks + Win Fireballs 🔥',
  },
  shadow_inferno: {
    id: 'shadow_inferno',
    name: 'Shadow Inferno Challenge',
    shortName: 'Shadow Inferno',
    description: 'Boss IV — ultra-fast 30-hit Shadow Swordmaster unleashing blazing Fireballs!',
    rewardHint: '+15,000 Hydrobucks + Boss IV Spoils 🔥',
  },
  shadow_gale: {
    id: 'shadow_gale',
    name: 'Shadow Gale Challenge',
    shortName: 'Shadow Gale',
    description: 'Boss V — 35-hit Shadow Marksman firing swirling Wind Blasts & aerial Jump Shots!',
    rewardHint: '+20,000 Hydrobucks + Boss V Spoils 🌪️',
  },
  dungeon: {
    id: 'dungeon',
    name: 'Dungeon Crawl',
    shortName: 'Dungeon',
    description: 'Move forward room-by-room fighting tougher AI — heal between chambers to survive!',
    rewardHint: '+60 HB/Floor · Heal Each Room',
  },
};

export const COMBAT_MODE_LIST: readonly CombatModeSpec[] = [
  COMBAT_MODES['1v1'],
  COMBAT_MODES.ffa,
  COMBAT_MODES.tournament,
  COMBAT_MODES.shadow_king,
  COMBAT_MODES.shadow_warlord,
  COMBAT_MODES.shadow_storm,
  COMBAT_MODES.shadow_inferno,
  COMBAT_MODES.shadow_gale,
  COMBAT_MODES.dungeon,
];

export function createDefaultProfiles(): Record<ProfileId, ProfileState> {
  return {
    normal: {
      id: 'normal',
      label: 'Normal Challenger',
      subtitle: 'Emerald Samurai · 5 Hits',
      position: 'normal',
      hydrobucks: 150,
      infiniteHydrobucks: false,
      infinitePotions: false,
      equippedArmor: 'emerald',
      equippedWeapon: 'sword',
      equippedWeaponTier: 'emerald',
      equippedSpecial: 'lava_rise',
      unlockedArmors: ['emerald'],
      unlockedWeapons: [...STARTER_WEAPONS],
      unlockedWeaponTiers: ['emerald'],
      lightningUnlocked: false,
      fireballUnlocked: false,
      potions: {
        flame_resistance_potion: 2,
        water_bottle: 2,
        gold_resistance_potion: 2,
      },
      wins: 0,
      kos: 0,
      shadowKingDefeats: 0,
      shadowKingWins: 0,
      tournamentWins: 0,
      winStreak: 0,
      bestWinStreak: 0,
      bestDungeonFloor: 0,
    },
    peter_admin: {
      id: 'peter_admin',
      label: 'Peter (Admin)',
      subtitle: 'Infinite Armor · Piercing Lightning · 10 Hits',
      position: 'admin',
      hydrobucks: 5000,
      infiniteHydrobucks: false,
      infinitePotions: false,
      equippedArmor: 'infinite',
      equippedWeapon: 'sword',
      equippedWeaponTier: 'infinite',
      equippedSpecial: 'air_burn',
      unlockedArmors: [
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
      ],
      unlockedWeapons: [...STARTER_WEAPONS, 'grenade', 'grenade_launcher'],
      unlockedWeaponTiers: [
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
      ],
      lightningUnlocked: false,
      fireballUnlocked: false,
      potions: {
        flame_resistance_potion: 10,
        water_bottle: 10,
        gold_resistance_potion: 10,
      },
      wins: 0,
      kos: 0,
      shadowKingDefeats: 0,
      shadowKingWins: 0,
      tournamentWins: 0,
      winStreak: 0,
      bestWinStreak: 0,
      bestDungeonFloor: 0,
    },
    acer_creator: {
      id: 'acer_creator',
      label: 'Acer (Creator)',
      subtitle: 'Creator · 30 Hits · ∞ Hydrobucks',
      position: 'creator',
      hydrobucks: 999999,
      infiniteHydrobucks: true,
      infinitePotions: true,
      equippedArmor: 'golden_crown',
      equippedWeapon: 'shurikens',
      equippedWeaponTier: 'golden_crown',
      equippedSpecial: 'gold_shot',
      unlockedArmors: [...TIER_ORDER],
      unlockedWeapons: [...WEAPON_ORDER],
      unlockedWeaponTiers: [...TIER_ORDER],
      lightningUnlocked: true,
      fireballUnlocked: true,
      potions: {
        flame_resistance_potion: 99,
        water_bottle: 99,
        gold_resistance_potion: 99,
      },
      wins: 0,
      kos: 0,
      shadowKingDefeats: 0,
      shadowKingWins: 0,
      tournamentWins: 0,
      winStreak: 0,
      bestWinStreak: 0,
      bestDungeonFloor: 0,
    },
  };
}

export function getWeaponDisplayName(weaponId: WeaponId): string {
  return WEAPONS[weaponId].displayName;
}

export function getMaxHitsForPosition(position: PowerPosition): number {
  return POSITIONS_OF_POWER[position].maxHits;
}

export function getCounterPotionForAbility(abilityId: SpecialAbilityId): PotionId {
  return SPECIAL_ABILITIES[abilityId].counterPotion;
}

export function isTierShopBuyable(tierId: TierId): boolean {
  const tier = TIERS[tierId];
  return !tier.starter && !tier.winOnly && !tier.creatorOnly;
}

export function isWeaponShopBuyable(weaponId: WeaponId): boolean {
  const weapon = WEAPONS[weaponId];
  return Boolean(weapon.mustBuy) && !weapon.winOnly && !weapon.creatorOnly;
}

export function hasStormArmor(tierId: TierId): boolean {
  return TIERS[tierId].rank >= TIERS.shadow_king.rank;
}

export function calculateWinStreakBonus(winStreak: number, infiniteHydrobucks = false): number {
  if (infiniteHydrobucks || winStreak < 2) return 0;
  return Math.min(150, 25 * (winStreak - 1));
}

export function getSamuraiMasteryTitle(
  profile: Pick<
    ProfileState,
    'id' | 'wins' | 'tournamentWins' | 'shadowKingWins' | 'shadowKingDefeats' | 'bestWinStreak'
  >,
): string {
  if (profile.id === 'acer_creator') return 'The Creator';
  const skWins = Math.max(profile.shadowKingWins ?? 0, profile.shadowKingDefeats ?? 0);
  const tWins = profile.tournamentWins ?? 0;
  const wins = profile.wins ?? 0;
  const bestStreak = profile.bestWinStreak ?? 0;

  if (wins >= 15 || (skWins >= 3 && tWins >= 2)) return 'Eternal Legend';
  if (wins >= 10 || skWins >= 2 || tWins >= 2) return 'Grand Shogun';
  if (wins >= 6 || skWins >= 1 || tWins >= 1) return 'Crimson Master';
  if (wins >= 3 || bestStreak >= 3) return 'Dojo Duelist';
  if (wins >= 1) return 'Blade Disciple';
  return 'Ronin';
}
