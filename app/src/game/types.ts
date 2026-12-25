export type GamePhase = 'title' | 'armory' | 'battle' | 'arena';

export type ViewMode = '3d' | '2.5d' | '2d';

export type TierId =
  | 'emerald'
  | 'gold'
  | 'flame'
  | 'electric'
  | 'amber'
  | 'obsidian'
  | 'adventurene'
  | 'creative'
  | 'god'
  | 'infinite'
  | 'shadow_king'
  | 'golden_crown';

export type WeaponId =
  | 'sword'
  | 'dagger'
  | 'spear'
  | 'axe'
  | 'bow'
  | 'crossbow'
  | 'grenade'
  | 'grenade_launcher'
  | 'trident'
  | 'shurikens';

export type WeaponArchetype = 'melee' | 'ranged' | 'explosive';

export type WeaponAvailability = 'starter' | 'must_buy' | 'win_only' | 'creator_only';

export type SpecialAbilityId = 'lava_rise' | 'gold_shot' | 'air_burn';

export type PotionId =
  | 'flame_resistance_potion'
  | 'gold_resistance_potion'
  | 'water_bottle';

export type PowerPosition = 'normal' | 'admin' | 'god' | 'creator';

export type ProfileId = 'normal' | 'peter_admin' | 'acer_creator';

export type CombatMode = '1v1' | 'ffa' | 'tournament' | 'shadow_king';

export interface TierMaterialDescriptor {
  primaryHex: string;
  accentHex: string;
  emissiveHex: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  auraHex?: string;
}

export interface TierSpec {
  id: TierId;
  rank: number;
  name: string;
  price: number;
  starter?: boolean;
  winOnly?: boolean;
  cooldownScale: number;
  speedBonus: number;
  material: TierMaterialDescriptor;
}

export interface WeaponSpec {
  id: WeaponId;
  displayName: string;
  archetype: WeaponArchetype;
  availability: WeaponAvailability;
  starter?: boolean;
  mustBuy?: boolean;
  winOnly?: boolean;
  creatorOnly?: boolean;
  price: number;
  description: string;
  range: number;
  cooldown: number;
  projectileSpeed: number;
  aoeRadius: number;
  projectileCount: number;
  swingArcRad: number;
  hitsPerStrike: number;
}

export interface SpecialAbilitySpec {
  id: SpecialAbilityId;
  name: string;
  description: string;
  counterPotion: PotionId;
  cooldown: number;
  telegraphDuration: number;
  radius: number;
  range: number;
  hitsDamage: number;
  colorHex: string;
  accentHex: string;
}

export interface PotionSpec {
  id: PotionId;
  name: string;
  shortName: string;
  countersAbility: SpecialAbilityId;
  hotkey: '1' | '2' | '3';
  price: number;
  colorHex: string;
  description: string;
}

export interface PositionSpec {
  id: PowerPosition;
  label: string;
  maxHits: number;
  badgeColor: string;
  description: string;
}

export interface ProfileState {
  id: ProfileId;
  label: string;
  subtitle: string;
  position: PowerPosition;
  hydrobucks: number;
  infiniteHydrobucks: boolean;
  infinitePotions: boolean;
  equippedArmor: TierId;
  equippedWeapon: WeaponId;
  equippedWeaponTier: TierId;
  equippedSpecial: SpecialAbilityId;
  unlockedArmors: TierId[];
  unlockedWeapons: WeaponId[];
  unlockedWeaponTiers: TierId[];
  potions: Record<PotionId, number>;
  wins: number;
  kos: number;
  shadowKingDefeats: number;
  tournamentWins: number;
}

export interface CombatModeSpec {
  id: CombatMode;
  name: string;
  shortName: string;
  description: string;
  rewardHint: string;
}

export type FighterActionState =
  | 'idle'
  | 'move'
  | 'attack'
  | 'dash'
  | 'casting_special'
  | 'drinking_potion'
  | 'hit'
  | 'ko';

export interface FighterState {
  id: string;
  isPlayer: boolean;
  isAllyAcer: boolean;
  isBoss: boolean;
  teamId: string;
  /** Your weapon is your name! */
  displayName: string;
  weaponId: WeaponId;
  weaponTier: TierId;
  armorTier: TierId;
  specialAbility: SpecialAbilityId;
  positionRank: PowerPosition;
  hitsRemaining: number;
  maxHits: number;
  alive: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facingAngle: number;
  action: FighterActionState;
  actionTimer: number;
  attackCooldown: number;
  dashCooldown: number;
  specialCooldown: number;
  hitFlashTimer: number;
  activeCounterPotion: PotionId | null;
  activeCounterTimer: number;
  potions: Record<PotionId, number>;
  infinitePotions: boolean;
  koCount: number;
}

export interface ProjectileState {
  id: string;
  ownerId: string;
  teamId: string;
  weaponId: WeaponId;
  weaponTier: TierId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  aoeRadius: number;
  isExplosive: boolean;
  hitsDamage: number;
}

export interface ActiveSpecialCast {
  id: string;
  casterId: string;
  casterName: string;
  teamId: string;
  abilityId: SpecialAbilityId;
  counterPotion: PotionId;
  targetIds: string[];
  originX: number;
  originZ: number;
  targetX: number;
  targetZ: number;
  radius: number;
  elapsed: number;
  telegraphDuration: number;
  resolved: boolean;
  resolveVisualTimer: number;
}

export interface IncomingSpecialAlert {
  castId: string;
  abilityId: SpecialAbilityId;
  abilityName: string;
  casterName: string;
  requiredPotion: PotionId;
  timeRemaining: number;
  totalDuration: number;
}

export interface PrizeDrop {
  hydrobucks: number;
  unlockedArmors: TierId[];
  unlockedWeapons: WeaponId[];
  unlockedWeaponTiers: TierId[];
  potions: Partial<Record<PotionId, number>>;
  headline: string;
}

export interface TournamentEntry {
  id: string;
  isPlayer: boolean;
  displayName: string;
  weaponId: WeaponId;
  weaponTier: TierId;
  armorTier: TierId;
  specialAbility: SpecialAbilityId;
  positionRank: PowerPosition;
  eliminated: boolean;
}

export interface TournamentBracketState {
  round: 1 | 2 | 3;
  roundName: 'Quarterfinal' | 'Semifinal' | 'Grand Final';
  participants: TournamentEntry[];
  currentOpponentId: string | null;
  championName: string | null;
  completed: boolean;
}

export interface PlayerInput {
  moveX: number;
  moveZ: number;
  aimAngle?: number | null;
  attack: boolean;
  dash: boolean;
  useSpecial: boolean;
  drinkPotion: PotionId | null;
}

export type CombatEvent =
  | { type: 'battle_start'; message: 'Blood and Guts, Go!' }
  | {
      type: 'attack';
      attackerId: string;
      weaponId: WeaponId;
      archetype: WeaponArchetype;
      x: number;
      z: number;
      angle: number;
    }
  | {
      type: 'hit';
      attackerId: string;
      targetId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
      hitsRemaining: number;
      maxHits: number;
    }
  | {
      type: 'explosion';
      ownerId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
      radius: number;
    }
  | {
      type: 'dash';
      fighterId: string;
      x: number;
      z: number;
      angle: number;
    }
  | {
      type: 'special_telegraph';
      castId: string;
      casterId: string;
      casterName: string;
      abilityId: SpecialAbilityId;
      counterPotion: PotionId;
      targetIds: string[];
      x: number;
      z: number;
      radius: number;
      duration: number;
    }
  | {
      type: 'special_resolve';
      castId: string;
      casterId: string;
      abilityId: SpecialAbilityId;
      x: number;
      z: number;
      radius: number;
    }
  | {
      type: 'potion_drink';
      fighterId: string;
      potionId: PotionId;
      x: number;
      z: number;
    }
  | {
      type: 'special_countered';
      defenderId: string;
      defenderName: string;
      casterId: string;
      abilityId: SpecialAbilityId;
      potionId: PotionId;
      message: string;
      x: number;
      z: number;
    }
  | {
      type: 'ko';
      fighterId: string;
      displayName: string;
      killerId: string | null;
      message: string;
      x: number;
      z: number;
    }
  | {
      type: 'match_end';
      outcome: 'victory' | 'defeat';
      winnerNames: string[];
      withAcer: boolean;
    };

export interface MatchState {
  mode: CombatMode;
  allyAcer: boolean;
  arenaRadius: number;
  phase: 'intro' | 'fighting' | 'ended';
  introTimer: number;
  elapsedTime: number;
  fighters: FighterState[];
  projectiles: ProjectileState[];
  specialCasts: ActiveSpecialCast[];
  incomingAlert: IncomingSpecialAlert | null;
  outcome: 'victory' | 'defeat' | null;
  winnerNames: string[];
  wonWithAcer: boolean;
  prize: PrizeDrop | null;
  tournamentRound?: 1 | 2 | 3;
}

export interface CalloutBanner {
  id: number;
  kind: 'start' | 'ko' | 'counter' | 'info';
  text: string;
  subtext?: string;
  accentHex?: string;
  expiresAt: number;
}

export interface RenderTelemetry {
  fps: number;
  drawCalls: number;
  triangles: number;
}
