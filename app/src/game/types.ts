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

export type CombatMode =
  | '1v1'
  | 'ffa'
  | 'tournament'
  | 'shadow_king'
  | 'shadow_warlord'
  | 'shadow_storm'
  | 'shadow_inferno'
  | 'shadow_gale'
  | 'dungeon';

export interface TierMaterialDescriptor {
  primaryHex: string;
  accentHex: string;
  emissiveHex: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  auraHex?: string;
}

export interface ArmorLightningSpec {
  label: string;
  boltHex: string;
  coreHex: string;
  piercing: boolean;
}

export interface TierSpec {
  id: TierId;
  rank: number;
  name: string;
  price: number;
  starter?: boolean;
  winOnly?: boolean;
  creatorOnly?: boolean;
  cooldownScale: number;
  speedBonus: number;
  material: TierMaterialDescriptor;
  armorLightning?: ArmorLightningSpec;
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
  signatureMove: string;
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
  lightningUnlocked?: boolean;
  fireballUnlocked?: boolean;
  potions: Record<PotionId, number>;
  wins: number;
  kos: number;
  shadowKingDefeats: number;
  shadowKingWins: number;
  tournamentWins: number;
  winStreak: number;
  bestWinStreak: number;
  bestDungeonFloor?: number;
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
  | 'dash_strike'
  | 'parry_riposte'
  | 'heavy_windup'
  | 'heavy_attack'
  | 'guard'
  | 'parry_flash'
  | 'guard_broken'
  | 'staggered'
  | 'dash'
  | 'jump'
  | 'casting_special'
  | 'drinking_potion'
  | 'hit'
  | 'ko';

export type AttackKind =
  | 'combo_1'
  | 'combo_2'
  | 'combo_3'
  | 'heavy'
  | 'dash_strike'
  | 'parry_riposte';

export interface FighterState {
  id: string;
  isPlayer: boolean;
  isAllyAcer: boolean;
  isBoss: boolean;
  bossPhase?: 1 | 2;
  bossSpecialCycleIndex?: number;
  bossRingCooldown?: number;
  jumpCooldown?: number;
  jumpY?: number;
  jumpOriginX?: number;
  jumpOriginZ?: number;
  jumpTargetX?: number;
  jumpTargetZ?: number;
  jumpShotFired?: boolean;
  teamId: string;
  /** Your weapon is your name! */
  displayName: string;
  weaponId: WeaponId;
  secondaryWeaponId?: WeaponId;
  weaponTier: TierId;
  armorTier: TierId;
  lightningUnlocked?: boolean;
  fireballUnlocked?: boolean;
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
  actionDuration: number;
  actionProgress: number;
  comboStep: 0 | 1 | 2;
  comboWindowTimer: number;
  dashStrikeWindowTimer: number;
  riposteTimer: number;
  riposteTargetId: string | null;
  attackCooldown: number;
  dashCooldown: number;
  specialCooldown: number;
  stormCooldown: number;
  canUseStorm: boolean;
  smokeBombCooldown: number;
  smokeStealthTimer: number;
  smokeBlindTimer: number;
  smokeBlindTickTimer: number;
  smokeBlindAttackerId: string | null;
  armorLightningCooldown: number;
  fireballCooldown: number;
  hitFlashTimer: number;
  invulnTimer: number;
  guardStamina: number;
  maxGuardStamina: number;
  guardActive: boolean;
  wasGuarding: boolean;
  parryWindowTimer: number;
  heavyWindupTimer: number;
  heavyPending: boolean;
  poiseCharges: number;
  swingActiveTimer: number;
  clashStandoffTimer: number;
  whiffRecoveryTimer: number;
  skidTimer: number;
  spiritSurgeTimer: number;
  zenOverdrive: boolean;
  lastBreath: boolean;
  lastBreathTriggered: boolean;
  stormTickTimer: number;
  multiKillCount: number;
  multiKillWindowTimer: number;
  flowCount: number;
  flowTimer: number;
  maxFlow: number;
  aiGuardHoldTimer: number;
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
  bouncesRemaining?: number;
  fuseTimer?: number;
  piercing?: boolean;
  isPowerShot?: boolean;
  isArmorLightning?: boolean;
  isLightningShuriken?: boolean;
  isFireball?: boolean;
  isWindBlast?: boolean;
  boltColorHex?: string;
  hitTargetIds?: string[];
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

export interface ActiveHazardZone {
  id: string;
  ownerId: string;
  teamId: string;
  abilityId: SpecialAbilityId;
  x: number;
  z: number;
  radius: number;
  remaining: number;
  maxDuration: number;
  pulseCooldown: number;
}

export interface ActiveBossRing {
  id: string;
  casterId: string;
  teamId: string;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  hitFighterIds: string[];
}

export interface SmokeCloudState {
  id: string;
  ownerId: string;
  teamId: string;
  x: number;
  z: number;
  radius: number;
  elapsed: number;
  duration: number;
}

export interface IncomingSpecialAlert {
  castId: string;
  abilityId: SpecialAbilityId;
  abilityName: string;
  casterName: string;
  requiredPotion: PotionId;
  counterPotionName: string;
  counterHotkey: '1' | '2' | '3';
  counterArmed: boolean;
  targetX: number;
  targetZ: number;
  radius: number;
  timeRemaining: number;
  totalDuration: number;
}

export interface PrizeDrop {
  hydrobucks: number;
  unlockedArmors: TierId[];
  unlockedWeapons: WeaponId[];
  unlockedWeaponTiers: TierId[];
  unlockedLightning?: boolean;
  unlockedFireballs?: boolean;
  potions: Partial<Record<PotionId, number>>;
  headline: string;
  isCreatorProfile?: boolean;
  styleRank?: 'S' | 'A' | 'B';
  styleBonusHb?: number;
  highlights?: MatchCombatStats;
  winStreak?: number;
  streakBonus?: number;
  winStreakBonusHb?: number;
  bounty?: MatchBounty | null;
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
  aimX?: number | null;
  aimZ?: number | null;
  attack: boolean;
  heavyAttack?: boolean;
  guard?: boolean;
  dash: boolean;
  useSpecial: boolean;
  useStorm?: boolean;
  useSmokeBomb?: boolean;
  drinkPotion: PotionId | null;
}

export interface ArenaPillar {
  x: number;
  z: number;
  radius: number;
}

export interface SpiritOrbState {
  active: boolean;
  x: number;
  z: number;
  spawnTimer: number;
}

export type BountyId = 'parry_1' | 'wall_slam_1' | 'potion_counter_1' | 'zen_flow_5';

export interface MatchBounty {
  id: BountyId;
  title: string;
  rewardHb: number;
  completed: boolean;
}

export interface InputBufferState {
  attack: number;
  heavyAttack: number;
  dash: number;
  guard: number;
  useSpecial: number;
  useStorm: number;
  useSmokeBomb: number;
  drinkPotion: PotionId | null;
  drinkPotionTimer: number;
}

export interface MatchCombatStats {
  parries: number;
  guardBreaks: number;
  clashes: number;
  potionCounters: number;
  wallSlams: number;
  maxFlow: number;
}

export type CombatEvent =
  | { type: 'countdown_tick'; value: 3 | 2 | 1 }
  | { type: 'battle_start'; message: 'Blood and Guts, Go!' }
  | {
      type: 'action_feedback';
      fighterId: string;
      kind:
        | 'potion_already_active'
        | 'potion_empty'
        | 'special_cooldown'
        | 'special_out_of_range'
        | 'sparring_reset';
      message: string;
    }
  | {
      type: 'heavy_windup';
      attackerId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
      angle: number;
      duration: number;
    }
  | {
      type: 'guard_block';
      defenderId: string;
      attackerId: string;
      guardStamina: number;
      x: number;
      z: number;
    }
  | {
      type: 'perfect_parry';
      defenderId: string;
      defenderName: string;
      attackerId: string;
      attackerName: string;
      flowCount: number;
      x: number;
      z: number;
    }
  | {
      type: 'guard_break';
      attackerId: string;
      defenderId: string;
      defenderName: string;
      x: number;
      z: number;
    }
  | {
      type: 'weapon_clash';
      fighterAId: string;
      fighterBId: string;
      x: number;
      z: number;
    }
  | {
      type: 'flow_up';
      fighterId: string;
      flowCount: number;
      x: number;
      z: number;
    }
  | {
      type: 'boss_rage';
      fighterId: string;
      name: string;
      x: number;
      z: number;
    }
  | {
      type: 'projectile_bounce';
      projectileId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
    }
  | {
      type: 'weapon_special_proc';
      fighterId: string;
      weaponId: WeaponId;
      kind:
        | 'tipper'
        | 'poise'
        | 'shadow_step'
        | 'dash_reload'
        | 'power_shot'
        | 'trident_surge'
        | 'shuriken_fan';
      x: number;
      z: number;
    }
  | {
      type: 'last_hit_tension';
      fighterId: string;
      x: number;
      z: number;
    }
  | {
      type: 'projectile_deflect';
      defenderId: string;
      attackerId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
    }
  | {
      type: 'pillar_impact';
      x: number;
      z: number;
      weaponId: WeaponId;
    }
  | {
      type: 'spirit_orb_spawn';
      x: number;
      z: number;
    }
  | {
      type: 'spirit_orb_pickup';
      fighterId: string;
      displayName: string;
      x: number;
      z: number;
    }
  | {
      type: 'tier_finisher';
      attackerId: string;
      tierId: TierId;
      x: number;
      z: number;
      chainTargetX?: number;
      chainTargetZ?: number;
    }
  | {
      type: 'multi_kill';
      fighterId: string;
      count: number;
      label: 'DOUBLE KO!' | 'TRIPLE KO!' | 'RAMPAGE!';
      bonusHb: number;
      x: number;
      z: number;
    }
  | {
      type: 'wall_slam';
      attackerId: string;
      defenderId: string;
      defenderName: string;
      x: number;
      z: number;
      isPillar: boolean;
    }
  | {
      type: 'zen_overdrive';
      fighterId: string;
      displayName: string;
      x: number;
      z: number;
    }
  | {
      type: 'last_breath';
      fighterId: string;
      displayName: string;
      x: number;
      z: number;
    }
  | {
      type: 'boss_ring';
      id: string;
      casterId: string;
      x: number;
      z: number;
      maxRadius: number;
    }
  | {
      type: 'storm_tick';
      fighterId: string;
      x: number;
      z: number;
      stormRadius: number;
    }
  | {
      type: 'bounty_complete';
      title: string;
      rewardHb: number;
    }
  | {
      type: 'armor_lightning';
      attackerId: string;
      armorTier: TierId;
      x: number;
      z: number;
      angle: number;
      colorHex: string;
    }
  | {
      type: 'boss_fireball';
      attackerId: string;
      x: number;
      z: number;
      angle: number;
    }
  | {
      type: 'boss_jump_launch';
      fighterId: string;
      x: number;
      z: number;
      targetX: number;
      targetZ: number;
    }
  | {
      type: 'boss_jump_slam';
      fighterId: string;
      x: number;
      z: number;
      radius: number;
    }
  | {
      type: 'boss_jump_shot';
      fighterId: string;
      x: number;
      y: number;
      z: number;
    }
  | {
      type: 'dungeon_gate_open';
      floor: number;
      x: number;
      z: number;
    }
  | {
      type: 'dungeon_advance';
      floor: number;
      healAmount: number;
      bonusHb: number;
    }
  | {
      type: 'storm_cast';
      casterId: string;
      casterName: string;
      x: number;
      z: number;
      radius: number;
      boltTargets: Array<{ x: number; z: number }>;
    }
  | {
      type: 'smoke_bomb';
      fighterId: string;
      x: number;
      z: number;
      radius: number;
      duration: number;
    }
  | {
      type: 'attack';
      attackerId: string;
      weaponId: WeaponId;
      archetype: WeaponArchetype;
      attackKind: AttackKind;
      comboStep: 0 | 1 | 2;
      flowCount: number;
      x: number;
      z: number;
      angle: number;
    }
  | {
      type: 'dash_strike';
      attackerId: string;
      weaponId: WeaponId;
      x: number;
      z: number;
      angle: number;
    }
  | {
      type: 'parry_riposte';
      attackerId: string;
      targetId: string | null;
      weaponId: WeaponId;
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
      rewardText?: string;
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
  practiceMode: boolean;
  allyAcer: boolean;
  arenaRadius: number;
  pillars: readonly ArenaPillar[];
  stormActive: boolean;
  stormRadius: number;
  bounty: MatchBounty | null;
  phase: 'intro' | 'fighting' | 'ko_finish' | 'ended';
  introTimer: number;
  introCountdown: 3 | 2 | 1 | 0;
  hitstopTimer: number;
  hitstopActive: boolean;
  lastHitTension: boolean;
  koSlowMoTimer: number;
  pendingOutcome: 'victory' | 'defeat' | null;
  elapsedTime: number;
  fighters: FighterState[];
  projectiles: ProjectileState[];
  specialCasts: ActiveSpecialCast[];
  hazardZones: ActiveHazardZone[];
  bossRings: ActiveBossRing[];
  smokeClouds: SmokeCloudState[];
  spiritOrb: SpiritOrbState;
  inputBuffer: InputBufferState;
  incomingAlert: IncomingSpecialAlert | null;
  outcome: 'victory' | 'defeat' | null;
  winnerNames: string[];
  wonWithAcer: boolean;
  prize: PrizeDrop | null;
  combatStats: MatchCombatStats;
  tournamentRound?: 1 | 2 | 3;
  dungeonFloor?: number;
  dungeonGateOpen?: boolean;
  dungeonGateX?: number;
  dungeonGateZ?: number;
  dungeonClearedFloors?: number;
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
