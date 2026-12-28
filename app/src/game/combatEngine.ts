import {
  ARENA_RADIUS,
  BATTLE_START_CALLOUT,
  POTION_ORDER,
  POTIONS,
  SPECIAL_ABILITIES,
  SPECIAL_ABILITY_ORDER,
  STARTER_WEAPONS,
  TIER_ORDER,
  TIERS,
  WEAPONS,
  getMaxHitsForPosition,
  getWeaponDisplayName,
  hasStormArmor,
} from './catalog';
import type {
  ActiveBossRing,
  ActiveHazardZone,
  ActiveSpecialCast,
  ArenaPillar,
  AttackKind,
  BountyId,
  CombatEvent,
  CombatMode,
  FighterState,
  IncomingSpecialAlert,
  MatchBounty,
  MatchCombatStats,
  MatchState,
  PlayerInput,
  PotionId,
  PowerPosition,
  PrizeDrop,
  ProfileState,
  ProjectileState,
  SmokeCloudState,
  SpecialAbilityId,
  TierId,
  TournamentBracketState,
  TournamentEntry,
  WeaponId,
} from './types';

export const PLAYER_TEAM_ID = 'player_team';
export const INTRO_DURATION_SECONDS = 2.0;
export const KO_SLOWMO_DURATION = 0.85;
export const POST_HIT_INVULN_SECONDS = 0.65;
export const COMBO_HIT_INVULN_SECONDS = 0.22;
export const COMBO_WINDOW_SECONDS = 0.9;
export const DASH_STRIKE_WINDOW_SECONDS = 0.18;
export const RIPOSTE_WINDOW_SECONDS = 0.45;
export const PARRY_WINDOW_SECONDS = 0.24;
export const HEAVY_WINDUP_SECONDS = 0.42;
export const MAX_GUARD_STAMINA = 3;
export const GUARD_STAMINA_RECHARGE = 0.85;
export const FLOW_DECAY_SECONDS = 5.5;
export const SWING_CLASH_WINDOW = 0.18;
export const CLASH_STANDOFF_SECONDS = 0.35;
export const WHIFF_RECOVERY_SECONDS = 0.35;
export const BASE_MOVE_SPEED = 7.6;
export const DASH_SPEED = 22;
export const DASH_DURATION = 0.22;
export const DASH_COOLDOWN = 1.75;
export const COUNTER_POTION_WINDOW = 2.2;
export const FIGHTER_HIT_RADIUS = 1.05;
export const MELEE_MAGNETISM_RANGE = 3.8;
export const RANGED_VOLLEY_BREATH_SECONDS = 0.55;
export const SPIRIT_ORB_PICKUP_RADIUS = 1.65;
export const SPIRIT_SURGE_DURATION = 5.0;
export const MULTI_KILL_WINDOW_SECONDS = 6.5;
export const INPUT_BUFFER_SECONDS = 0.15;
export const WALL_SLAM_REBOUND = 1.1;
export const WALL_SLAM_STAGGER_SECONDS = 0.75;
export const LAST_BREATH_PARRY_BONUS = 0.06;
export const ZEN_OVERDRIVE_FLOW_THRESHOLD = 5;
export const LAVA_HAZARD_DURATION = 3.5;
export const AIR_BURN_PULL_WINDOW = 0.55;
export const AIR_BURN_PULL_SPEED = 4.2;
export const GOLD_SHOT_BEAM_LENGTH = 22;
export const GOLD_SHOT_BEAM_HALF_WIDTH = 2.6;
export const BOSS_RING_COOLDOWN = 7.5;
export const BOSS_RING_MAX_RADIUS = 16;
export const BOSS_RING_SPEED = 11.5;
export const BOSS_JUMP_DURATION = 0.66;
export const BOSS_JUMP_APEX = 5.6;
export const BOSS_JUMP_SLAM_RADIUS = 4.4;
export const DUNGEON_GATE_X = 0;
export const DUNGEON_GATE_Z = -19.5;
export const DUNGEON_GATE_TRIGGER_RADIUS = 3.2;
export const DUNGEON_HB_PER_FLOOR = 60;
export const DUNGEON_MAX_FLOOR = 100;
export const STORM_COOLDOWN_SECONDS = 14.0;
export const STORM_RADIUS = 13.5;
export const SMOKE_BOMB_COOLDOWN = 8.0;
export const SMOKE_CLOUD_RADIUS = 26.0;
export const SMOKE_CLOUD_DURATION = 4.0;
export const SMOKE_STEALTH_DURATION = 2.4;
export const SMOKE_BLIND_DURATION = 4.0;

export function hasZeroRecharge(
  fighter: Pick<FighterState, 'isPlayer' | 'positionRank'>,
): boolean {
  return fighter.isPlayer && fighter.positionRank === 'creator';
}
export const FFA_STORM_START_SECONDS = 45;
export const FFA_STORM_SHRINK_DURATION = 35;
export const FFA_STORM_MIN_RADIUS = 8.5;
export const FFA_STORM_TICK_INTERVAL = 3.0;

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const abLenSq = abx * abx + abz * abz;
  if (abLenSq <= 0.00001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / abLenSq));
  const projX = ax + abx * t;
  const projZ = az + abz * t;
  return Math.hypot(px - projX, pz - projZ);
}

function getGoldShotBeamEnd(cast: ActiveSpecialCast): { x: number; z: number } {
  const dx = cast.targetX - cast.originX;
  const dz = cast.targetZ - cast.originZ;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.001) {
    return {
      x: cast.originX + (dx / dist) * GOLD_SHOT_BEAM_LENGTH,
      z: cast.originZ + (dz / dist) * GOLD_SHOT_BEAM_LENGTH,
    };
  }
  return { x: cast.originX, z: cast.originZ + GOLD_SHOT_BEAM_LENGTH };
}
export const ARENA_PILLARS: readonly ArenaPillar[] = [
  { x: -10.5, z: 0, radius: 1.15 },
  { x: 10.5, z: 0, radius: 1.15 },
] as const;

const FFA_PILLARS: readonly ArenaPillar[] = [
  { x: 0, z: -9.5, radius: 1.15 },
  { x: -9.5, z: 6.5, radius: 1.15 },
  { x: 9.5, z: 6.5, radius: 1.15 },
] as const;

const SHADOW_KING_PILLARS: readonly ArenaPillar[] = [
  { x: -11.5, z: -2, radius: 1.15 },
  { x: 11.5, z: -2, radius: 1.15 },
] as const;

const DUNGEON_PILLARS: readonly ArenaPillar[] = [
  { x: -9.5, z: -6.5, radius: 1.15 },
  { x: 9.5, z: -6.5, radius: 1.15 },
  { x: -9.5, z: 6.5, radius: 1.15 },
  { x: 9.5, z: 6.5, radius: 1.15 },
] as const;

export function getArenaPillarsForMode(mode: CombatMode): readonly ArenaPillar[] {
  if (mode === 'ffa') return FFA_PILLARS;
  if (mode === 'dungeon') return DUNGEON_PILLARS;
  if (
    mode === 'shadow_king' ||
    mode === 'shadow_warlord' ||
    mode === 'shadow_storm' ||
    mode === 'shadow_inferno' ||
    mode === 'shadow_gale'
  ) {
    return SHADOW_KING_PILLARS;
  }
  return ARENA_PILLARS;
}

export const MATCH_BOUNTIES: readonly Omit<MatchBounty, 'completed'>[] = [
  { id: 'parry_1', title: 'Land 1 Perfect Parry', rewardHb: 60 },
  { id: 'wall_slam_1', title: 'Land 1 Wall or Pillar Slam', rewardHb: 70 },
  { id: 'potion_counter_1', title: 'Block 1 Special with a Potion', rewardHb: 80 },
  { id: 'zen_flow_5', title: 'Reach 5× Zen Overdrive Flow', rewardHb: 75 },
] as const;

function createMatchBounty(infiniteHydrobucks: boolean, rng: () => number): MatchBounty {
  const picked = pickRandom(MATCH_BOUNTIES, rng);
  return {
    id: picked.id as BountyId,
    title: picked.title,
    rewardHb: infiniteHydrobucks ? 0 : picked.rewardHb,
    completed: false,
  };
}

function setFighterAction(
  fighter: FighterState,
  action: FighterState['action'],
  duration: number,
): void {
  fighter.action = action;
  fighter.actionTimer = duration;
  fighter.actionDuration = duration;
  fighter.actionProgress = 0;
}

function getMeleeLunge(weaponId: WeaponId): number {
  switch (weaponId) {
    case 'dagger':
      return 0.9;
    case 'axe':
      return 0.72;
    case 'sword':
      return 0.68;
    case 'trident':
      return 0.62;
    case 'spear':
      return 0.58;
    default:
      return 0;
  }
}

function getWeaponKnockback(weaponId: WeaponId): number {
  switch (weaponId) {
    case 'grenade_launcher':
      return 2.6;
    case 'grenade':
      return 2.3;
    case 'axe':
      return 2.1;
    case 'trident':
      return 1.85;
    case 'spear':
      return 1.35;
    case 'sword':
      return 1.1;
    case 'bow':
    case 'crossbow':
      return 0.75;
    case 'dagger':
      return 0.55;
    case 'shurikens':
      return 0.4;
    default:
      return 1.0;
  }
}

function isHeavyWeapon(weaponId: WeaponId): boolean {
  return (
    weaponId === 'axe' ||
    weaponId === 'trident' ||
    weaponId === 'grenade' ||
    weaponId === 'grenade_launcher'
  );
}

function getIntroCountdown(introTimer: number): 3 | 2 | 1 | 0 {
  if (introTimer > 1.35) return 3;
  if (introTimer > 0.7) return 2;
  if (introTimer > 0.15) return 1;
  return 0;
}

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export interface CreateMatchOptions {
  mode: CombatMode;
  profile: ProfileState;
  practiceMode?: boolean;
  allyAcer?: boolean;
  tournamentRound?: 1 | 2 | 3;
  tournamentOpponent?: TournamentEntry | null;
  rng?: () => number;
}

export interface AiDefensiveIq {
  guardChance: number;
  parryRatio: number;
  dodgeChance: number;
  heavyChance: number;
}

/**
 * Tier- & Mode-Scaled AI Defensive IQ:
 * - 1v1 Emerald/Gold rivals stay welcoming for new players.
 * - Tournament R2/R3, Shadow King, and Obsidian+ (rank >= 6) rivals defend, parry & side-dash smartly!
 */
export function getAiDefensiveIq(
  tierId: TierId,
  mode: CombatMode,
  tournamentRound?: 1 | 2 | 3,
  practiceMode = false,
): AiDefensiveIq {
  const rank = TIERS[tierId]?.rank ?? 1; // 1..12
  const tierNorm = Math.min(1, Math.max(0, (rank - 1) / 10)); // 0.0 (Emerald) -> 1.0 (Shadow King/Golden Crown)

  // Hardcore 1v1 Duelist IQ (non-practice 1v1 rivals fight razor-sharp; Sparring Dojo practiceMode stays welcoming!)
  if (mode === '1v1' && !practiceMode) {
    return {
      guardChance: Number((0.64 + tierNorm * 0.16).toFixed(3)), // 0.64 -> 0.80
      parryRatio: Number((0.84 + tierNorm * 0.12).toFixed(3)),  // 0.84 -> 0.96
      dodgeChance: Number((0.78 + tierNorm * 0.14).toFixed(3)), // 0.78 -> 0.92
      heavyChance: Number((0.45 + tierNorm * 0.13).toFixed(3)), // 0.45 -> 0.58
    };
  }

  const modeBonus =
    mode === 'shadow_king' ||
    mode === 'shadow_warlord' ||
    mode === 'shadow_storm' ||
    mode === 'shadow_inferno' ||
    mode === 'shadow_gale'
      ? 0.22
      : mode === 'tournament'
        ? tournamentRound === 3
          ? 0.24
          : tournamentRound === 2
            ? 0.14
            : 0.04
        : mode === 'ffa'
          ? 0.06
          : 0;

  const iq = Math.min(1, tierNorm * 0.78 + modeBonus);
  return {
    guardChance: Number((0.18 + iq * 0.36).toFixed(3)), // 0.18 -> 0.54
    parryRatio: Number((0.28 + iq * 0.58).toFixed(3)),  // 0.28 -> 0.86 of PARRY_WINDOW_SECONDS
    dodgeChance: Number((0.32 + iq * 0.44).toFixed(3)), // 0.32 -> 0.76
    heavyChance: Number((0.16 + iq * 0.24).toFixed(3)), // 0.16 -> 0.40
  };
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function shuffleCopy<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clampToArena(
  x: number,
  z: number,
  radius = ARENA_RADIUS - 1.1,
  pillars: readonly ArenaPillar[] = ARENA_PILLARS,
): { x: number; z: number } {
  let cx = x;
  let cz = z;
  // Push fighters cleanly outside the active mode's stone/obsidian cover pillars
  const fighterClearance = 0.65;
  for (const pillar of pillars) {
    const dx = cx - pillar.x;
    const dz = cz - pillar.z;
    const minDist = pillar.radius + fighterClearance;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        cx = pillar.x + (dx / dist) * minDist;
        cz = pillar.z + (dz / dist) * minDist;
      } else {
        cx = pillar.x;
        cz = pillar.z + minDist;
      }
    }
  }
  const distSq = cx * cx + cz * cz;
  if (distSq <= radius * radius) return { x: cx, z: cz };
  const dist = Math.sqrt(distSq);
  return { x: (cx / dist) * radius, z: (cz / dist) * radius };
}

function createFighter(params: {
  id: string;
  isPlayer: boolean;
  isAllyAcer?: boolean;
  isBoss?: boolean;
  teamId: string;
  displayName?: string;
  weaponId: WeaponId;
  secondaryWeaponId?: WeaponId;
  weaponTier: TierId;
  armorTier: TierId;
  lightningUnlocked?: boolean;
  fireballUnlocked?: boolean;
  specialAbility: SpecialAbilityId;
  positionRank: PowerPosition;
  x: number;
  z: number;
  facingAngle: number;
  potions: Record<PotionId, number>;
  infinitePotions?: boolean;
}): FighterState {
  const maxHits = getMaxHitsForPosition(params.positionRank);
  return {
    id: params.id,
    isPlayer: params.isPlayer,
    isAllyAcer: Boolean(params.isAllyAcer),
    isBoss: Boolean(params.isBoss),
    bossPhase: params.isBoss ? 1 : undefined,
    bossSpecialCycleIndex: params.isBoss ? 0 : undefined,
    bossRingCooldown: params.isBoss ? 4.5 : undefined,
    teamId: params.teamId,
    displayName: params.displayName ?? getWeaponDisplayName(params.weaponId),
    weaponId: params.weaponId,
    secondaryWeaponId: params.secondaryWeaponId,
    weaponTier: params.weaponTier,
    armorTier: params.armorTier,
    lightningUnlocked: Boolean(params.lightningUnlocked),
    fireballUnlocked: Boolean(params.fireballUnlocked),
    specialAbility: params.specialAbility,
    positionRank: params.positionRank,
    hitsRemaining: maxHits,
    maxHits,
    alive: true,
    x: params.x,
    z: params.z,
    vx: 0,
    vz: 0,
    facingAngle: params.facingAngle,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    actionProgress: 0,
    comboStep: 0,
    comboWindowTimer: 0,
    dashStrikeWindowTimer: 0,
    riposteTimer: 0,
    riposteTargetId: null,
    attackCooldown: 0,
    dashCooldown: 0,
    specialCooldown: params.isPlayer ? 0 : 4.2,
    stormCooldown: 0,
    canUseStorm: hasStormArmor(params.armorTier),
    smokeBombCooldown: params.isPlayer ? 0 : 5.5,
    smokeStealthTimer: 0,
    smokeBlindTimer: 0,
    smokeBlindTickTimer: 0,
    smokeBlindAttackerId: null,
    armorLightningCooldown: 0,
    fireballCooldown: 0,
    hitFlashTimer: 0,
    invulnTimer: 0,
    guardStamina: MAX_GUARD_STAMINA,
    maxGuardStamina: MAX_GUARD_STAMINA,
    guardActive: false,
    wasGuarding: false,
    parryWindowTimer: 0,
    heavyWindupTimer: 0,
    heavyPending: false,
    poiseCharges: 0,
    swingActiveTimer: 0,
    clashStandoffTimer: 0,
    whiffRecoveryTimer: 0,
    skidTimer: 0,
    spiritSurgeTimer: 0,
    zenOverdrive: false,
    lastBreath: false,
    lastBreathTriggered: false,
    stormTickTimer: 0,
    multiKillCount: 0,
    multiKillWindowTimer: 0,
    flowCount: 0,
    flowTimer: 0,
    maxFlow: 0,
    aiGuardHoldTimer: 0,
    activeCounterPotion: null,
    activeCounterTimer: 0,
    potions: { ...params.potions },
    infinitePotions: Boolean(params.infinitePotions),
    koCount: 0,
  };
}

function createAcerAllyFighter(x: number, z: number): FighterState {
  return createFighter({
    id: 'ally_acer',
    isPlayer: false,
    isAllyAcer: true,
    teamId: PLAYER_TEAM_ID,
    weaponId: 'shurikens',
    weaponTier: 'golden_crown',
    armorTier: 'golden_crown',
    specialAbility: 'gold_shot',
    positionRank: 'creator',
    x,
    z,
    facingAngle: 0,
    potions: {
      flame_resistance_potion: 99,
      water_bottle: 99,
      gold_resistance_potion: 99,
    },
    infinitePotions: true,
  });
}

const AI_WEAPONS: readonly WeaponId[] = [
  'sword',
  'dagger',
  'spear',
  'axe',
  'bow',
  'crossbow',
  'grenade',
  'grenade_launcher',
];

export function createTournamentBracket(
  profile: ProfileState,
  rng: () => number = Math.random,
): TournamentBracketState {
  const playerEntry: TournamentEntry = {
    id: 'player',
    isPlayer: true,
    displayName: getWeaponDisplayName(profile.equippedWeapon),
    weaponId: profile.equippedWeapon,
    weaponTier: profile.equippedWeaponTier,
    armorTier: profile.equippedArmor,
    specialAbility: profile.equippedSpecial,
    positionRank: profile.position,
    eliminated: false,
  };

  const rivalTiers: TierId[] = [
    'emerald',
    'gold',
    'flame',
    'electric',
    'amber',
    'obsidian',
    'god',
  ];

  const rivalWeaponPool = shuffleCopy(
    AI_WEAPONS.filter((w) => w !== profile.equippedWeapon),
    rng,
  );

  const rivals: TournamentEntry[] = rivalTiers.map((tier, idx) => {
    const weaponId = rivalWeaponPool[idx % rivalWeaponPool.length];
    const specialAbility = SPECIAL_ABILITY_ORDER[idx % SPECIAL_ABILITY_ORDER.length];
    const positionRank: PowerPosition = idx === 6 ? 'admin' : 'normal';
    return {
      id: `tourney_ai_${idx + 1}`,
      isPlayer: false,
      displayName: getWeaponDisplayName(weaponId),
      weaponId,
      weaponTier: tier,
      armorTier: tier,
      specialAbility,
      positionRank,
      eliminated: false,
    };
  });

  const participants = [playerEntry, ...rivals];
  return {
    round: 1,
    roundName: 'Quarterfinal',
    participants,
    currentOpponentId: rivals[0].id,
    championName: null,
    completed: false,
  };
}

export function advanceTournamentBracket(
  bracket: TournamentBracketState,
  playerWon: boolean,
): TournamentBracketState {
  const participants = bracket.participants.map((p) => ({ ...p }));
  const player = participants.find((p) => p.isPlayer);
  const opponent = participants.find((p) => p.id === bracket.currentOpponentId);

  if (!playerWon) {
    if (player) player.eliminated = true;
    return {
      ...bracket,
      participants,
      currentOpponentId: null,
      championName: opponent?.displayName ?? 'Rival',
      completed: true,
    };
  }

  if (opponent) {
    opponent.eliminated = true;
  }

  // Eliminate half of the remaining AI bracket peers to simulate the other side of the 8-fighter bracket.
  const aliveAi = participants.filter((p) => !p.isPlayer && !p.eliminated);
  if (bracket.round === 1) {
    // 6 remaining AI -> keep 3 (1 semifinal opponent + 2 for the other semifinal)
    for (let i = 0; i < aliveAi.length; i += 2) {
      if (aliveAi.length - Math.ceil((i + 1) / 2) >= 3) {
        aliveAi[i].eliminated = true;
      }
    }
    const nextOpp = participants.find((p) => !p.isPlayer && !p.eliminated) ?? null;
    return {
      round: 2,
      roundName: 'Semifinal',
      participants,
      currentOpponentId: nextOpp?.id ?? null,
      championName: null,
      completed: false,
    };
  }

  if (bracket.round === 2) {
    // Keep only the strongest remaining AI for the Grand Final
    const remainingAi = participants.filter((p) => !p.isPlayer && !p.eliminated);
    for (let i = 0; i < remainingAi.length - 1; i += 1) {
      remainingAi[i].eliminated = true;
    }
    const finalist = participants.find((p) => !p.isPlayer && !p.eliminated) ?? null;
    return {
      round: 3,
      roundName: 'Grand Final',
      participants,
      currentOpponentId: finalist?.id ?? null,
      championName: null,
      completed: false,
    };
  }

  // Round 3 Grand Final won!
  return {
    round: 3,
    roundName: 'Grand Final',
    participants,
    currentOpponentId: null,
    championName: player?.displayName ?? 'Champion',
    completed: true,
  };
}

function spawnDungeonFloorEnemies(
  floor: number,
  playerWeapon: WeaponId,
  allyAcer: boolean,
  rng: () => number,
): FighterState[] {
  const enemies: FighterState[] = [];
  const rivalStarters = STARTER_WEAPONS.filter((w) => w !== playerWeapon);
  const starterPool = rivalStarters.length > 0 ? rivalStarters : STARTER_WEAPONS;
  const pickWeapon = (idx: number, useAdvanced: boolean): WeaponId => {
    const pool = useAdvanced ? AI_WEAPONS : starterPool;
    return pool[(Math.floor(rng() * pool.length) + idx) % pool.length];
  };

  if (floor === 1) {
    // Floor 1: 1 welcoming Emerald rival (5 HP, low IQ, 0 potions)
    enemies.push(
      createFighter({
        id: 'dungeon_f1_enemy_1',
        isPlayer: false,
        teamId: 'dungeon_enemies',
        weaponId: pickWeapon(0, false),
        weaponTier: 'emerald',
        armorTier: 'emerald',
        specialAbility: pickRandom(SPECIAL_ABILITY_ORDER, rng),
        positionRank: 'normal',
        x: 0,
        z: -9.5,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 0,
          water_bottle: 0,
          gold_resistance_potion: 0,
        },
      }),
    );
  } else if (floor === 2) {
    // Floor 2: 2 Gold/Flame rivals (5 HP each)
    const tiers: readonly TierId[] = ['gold', 'flame'];
    const xs = [-4.2, 4.2];
    for (let i = 0; i < 2; i += 1) {
      enemies.push(
        createFighter({
          id: `dungeon_f2_enemy_${i + 1}`,
          isPlayer: false,
          teamId: 'dungeon_enemies',
          weaponId: pickWeapon(i, false),
          weaponTier: tiers[i],
          armorTier: tiers[i],
          specialAbility: SPECIAL_ABILITY_ORDER[i % SPECIAL_ABILITY_ORDER.length],
          positionRank: 'normal',
          x: xs[i],
          z: -9.5,
          facingAngle: 0,
          potions: {
            flame_resistance_potion: 1,
            water_bottle: 1,
            gold_resistance_potion: 1,
          },
        }),
      );
    }
  } else if (floor === 3) {
    // Floor 3: 2 Electric/Obsidian rivals (5 HP each)
    const tiers: readonly TierId[] = ['electric', 'obsidian'];
    const xs = [-4.5, 4.5];
    for (let i = 0; i < 2; i += 1) {
      enemies.push(
        createFighter({
          id: `dungeon_f3_enemy_${i + 1}`,
          isPlayer: false,
          teamId: 'dungeon_enemies',
          weaponId: pickWeapon(i, true),
          weaponTier: tiers[i],
          armorTier: tiers[i],
          specialAbility: SPECIAL_ABILITY_ORDER[(i + 1) % SPECIAL_ABILITY_ORDER.length],
          positionRank: 'normal',
          x: xs[i],
          z: -10,
          facingAngle: 0,
          potions: {
            flame_resistance_potion: 1,
            water_bottle: 1,
            gold_resistance_potion: 1,
          },
        }),
      );
    }
  } else if (floor === 4) {
    // Floor 4: 2 God/Infinite rivals (5 HP each)
    const tiers: readonly TierId[] = ['god', 'infinite'];
    const xs = [-4.5, 4.5];
    for (let i = 0; i < 2; i += 1) {
      enemies.push(
        createFighter({
          id: `dungeon_f4_enemy_${i + 1}`,
          isPlayer: false,
          teamId: 'dungeon_enemies',
          weaponId: pickWeapon(i, true),
          weaponTier: tiers[i],
          armorTier: tiers[i],
          specialAbility: SPECIAL_ABILITY_ORDER[(i + 2) % SPECIAL_ABILITY_ORDER.length],
          positionRank: 'normal',
          x: xs[i],
          z: -10,
          facingAngle: 0,
          potions: {
            flame_resistance_potion: 2,
            water_bottle: 2,
            gold_resistance_potion: 2,
          },
        }),
      );
    }
  } else if (floor % 5 === 0) {
    // Floor 5, 10, 15...: Dungeon Overlord Boss (Shadow King armor, Sword, 10 HP on F5, scaling +4 per 5 floors) + Vanguard
    const bossHits = 10 + Math.floor((floor - 5) / 5) * 4;
    const boss = createFighter({
      id: `dungeon_overlord_f${floor}`,
      isPlayer: false,
      isBoss: true,
      teamId: 'dungeon_enemies',
      displayName: 'Sword',
      weaponId: 'sword',
      weaponTier: 'shadow_king',
      armorTier: 'shadow_king',
      specialAbility: 'lava_rise',
      positionRank: 'admin',
      x: 0,
      z: -11.5,
      facingAngle: 0,
      potions: {
        flame_resistance_potion: 2,
        water_bottle: 2,
        gold_resistance_potion: 2,
      },
    });
    boss.maxHits = bossHits;
    boss.hitsRemaining = bossHits;
    enemies.push(boss);

    const vanguardTier: TierId = floor === 5 ? 'gold' : floor === 10 ? 'obsidian' : 'god';
    enemies.push(
      createFighter({
        id: `dungeon_f${floor}_vanguard_1`,
        isPlayer: false,
        teamId: 'dungeon_enemies',
        weaponId: pickWeapon(1, floor > 5),
        weaponTier: vanguardTier,
        armorTier: vanguardTier,
        specialAbility: 'air_burn',
        positionRank: 'normal',
        x: 5.2,
        z: -8.5,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 1,
          water_bottle: 1,
          gold_resistance_potion: 1,
        },
      }),
    );
  } else {
    // Floor 6+ endless scaling: 2–3 high-tier rivals
    const count = floor >= 8 ? 3 : 2;
    const highTiers: readonly TierId[] = ['adventurene', 'creative', 'god', 'infinite', 'shadow_king'];
    const xs = count === 3 ? [-5.8, 0, 5.8] : [-4.5, 4.5];
    const extraHits = Math.min(3, Math.floor((floor - 5) / 5));
    for (let i = 0; i < count; i += 1) {
      const tier = highTiers[(floor + i) % highTiers.length];
      const mob = createFighter({
        id: `dungeon_f${floor}_enemy_${i + 1}`,
        isPlayer: false,
        teamId: 'dungeon_enemies',
        weaponId: pickWeapon(i, true),
        weaponTier: tier,
        armorTier: tier,
        specialAbility: SPECIAL_ABILITY_ORDER[(floor + i) % SPECIAL_ABILITY_ORDER.length],
        positionRank: 'normal',
        x: xs[i],
        z: -10 - (i === 1 && count === 3 ? 1.5 : 0),
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 2,
          water_bottle: 2,
          gold_resistance_potion: 2,
        },
      });
      if (extraHits > 0) {
        mob.maxHits += extraHits;
        mob.hitsRemaining += extraHits;
      }
      enemies.push(mob);
    }
  }

  if (allyAcer) {
    for (const e of enemies) {
      const bonus = e.isBoss ? 4 : 2;
      e.maxHits += bonus;
      e.hitsRemaining += bonus;
    }
  }

  return enemies;
}

export function createMatch(options: CreateMatchOptions): MatchState {
  const rng = options.rng ?? Math.random;
  const practiceMode = Boolean(options.practiceMode);
  const mode: CombatMode = practiceMode ? '1v1' : options.mode;
  const { profile } = options;
  const allyAcer = !practiceMode && Boolean(options.allyAcer) && profile.id !== 'acer_creator';

  const fighters: FighterState[] = [];

  // Spawn Player at south side facing north (0 rad = +Z or -Z; let's use atan2(dx, dz) so facing north -Z is Math.PI)
  const playerStartX = allyAcer ? -2.4 : 0;
  const playerStartZ = mode === 'dungeon' ? 11.5 : 10;
  fighters.push(
    createFighter({
      id: 'player',
      isPlayer: true,
      teamId: PLAYER_TEAM_ID,
      weaponId: profile.equippedWeapon,
      weaponTier: profile.equippedWeaponTier,
      armorTier: profile.equippedArmor,
      lightningUnlocked: Boolean(profile.lightningUnlocked),
      fireballUnlocked: Boolean(profile.fireballUnlocked),
      specialAbility: profile.equippedSpecial,
      positionRank: profile.position,
      x: playerStartX,
      z: playerStartZ,
      facingAngle: Math.PI,
      potions: practiceMode
        ? {
            flame_resistance_potion: 99,
            water_bottle: 99,
            gold_resistance_potion: 99,
          }
        : profile.potions,
      infinitePotions: practiceMode ? true : profile.infinitePotions,
    }),
  );

  if (allyAcer) {
    const acer = createAcerAllyFighter(2.4, 10.5);
    acer.facingAngle = Math.PI;
    fighters.push(acer);
  }

  if (practiceMode) {
    const sparringWeapon: WeaponId = profile.equippedWeapon === 'sword' ? 'spear' : 'sword';
    fighters.push(
      createFighter({
        id: 'sparring_partner',
        isPlayer: false,
        teamId: 'enemy_sparring',
        weaponId: sparringWeapon,
        weaponTier: 'gold',
        armorTier: 'gold',
        specialAbility: pickRandom(SPECIAL_ABILITY_ORDER, rng),
        positionRank: 'normal',
        x: 0,
        z: -9.5,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 99,
          water_bottle: 99,
          gold_resistance_potion: 99,
        },
        infinitePotions: true,
      }),
    );
  } else if (mode === '1v1') {
    const duelistWeapons: readonly WeaponId[] = [...AI_WEAPONS, 'trident'];
    const rivalPool = duelistWeapons.filter((w) => w !== profile.equippedWeapon);
    const enemyWeapon = pickRandom(rivalPool.length > 0 ? rivalPool : duelistWeapons, rng);
    const enemyTier = pickRandom(['adventurene', 'creative', 'god', 'infinite'] as const, rng);
    const enemySpecial = pickRandom(SPECIAL_ABILITY_ORDER, rng);
    const rival = createFighter({
      id: 'enemy_1',
      isPlayer: false,
      teamId: 'enemy_1',
      weaponId: enemyWeapon,
      weaponTier: enemyTier,
      armorTier: enemyTier,
      specialAbility: enemySpecial,
      positionRank: 'god',
      x: 0,
      z: -10,
      facingAngle: 0,
      potions: {
        flame_resistance_potion: 4,
        water_bottle: 4,
        gold_resistance_potion: 4,
      },
    });
    rival.specialCooldown = 2.2;
    rival.smokeBombCooldown = 2.8;
    fighters.push(rival);
  } else if (mode === 'ffa') {
    const ffaCount = 4;
    const ffaTiers = shuffleCopy(
      ['emerald', 'gold', 'flame', 'electric', 'amber', 'obsidian'] as const,
      rng,
    );
    const distinctWeapons = shuffleCopy(
      AI_WEAPONS.filter((w) => w !== profile.equippedWeapon),
      rng,
    );
    for (let i = 0; i < ffaCount; i += 1) {
      const angle = ((i + 1) / (ffaCount + 1)) * Math.PI * 2 - Math.PI * 0.5;
      const spawnDist = 12.5;
      const weaponId = distinctWeapons[i % distinctWeapons.length];
      const tier = ffaTiers[i % ffaTiers.length];
      const specialAbility = SPECIAL_ABILITY_ORDER[i % SPECIAL_ABILITY_ORDER.length];
      fighters.push(
        createFighter({
          id: `ffa_enemy_${i + 1}`,
          isPlayer: false,
          // Distinct teamId so FFA enemies fight each other too!
          teamId: `ffa_team_${i + 1}`,
          weaponId,
          weaponTier: tier,
          armorTier: tier,
          specialAbility,
          positionRank: 'normal',
          x: Math.cos(angle) * spawnDist,
          z: Math.sin(angle) * spawnDist,
          facingAngle: Math.atan2(-Math.cos(angle), -Math.sin(angle)),
          potions: {
            flame_resistance_potion: 1,
            water_bottle: 1,
            gold_resistance_potion: 1,
          },
        }),
      );
    }
  } else if (mode === 'tournament') {
    const opp = options.tournamentOpponent;
    const round = options.tournamentRound ?? 1;
    const fallbackTier: TierId = round === 1 ? 'gold' : round === 2 ? 'obsidian' : 'god';
    const weaponId = opp?.weaponId ?? pickRandom(AI_WEAPONS, rng);
    const tier = opp?.armorTier ?? fallbackTier;
    const specialAbility = opp?.specialAbility ?? pickRandom(SPECIAL_ABILITY_ORDER, rng);
    const positionRank: PowerPosition = opp?.positionRank ?? (round === 3 ? 'admin' : 'normal');
    fighters.push(
      createFighter({
        id: opp?.id ?? `tourney_enemy_r${round}`,
        isPlayer: false,
        teamId: 'enemy_tourney',
        weaponId,
        weaponTier: opp?.weaponTier ?? tier,
        armorTier: tier,
        specialAbility,
        positionRank,
        x: 0,
        z: -10.5,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: round,
          water_bottle: round,
          gold_resistance_potion: round,
        },
      }),
    );
  } else if (mode === 'shadow_king') {
    fighters.push(
      createFighter({
        id: 'boss_shadow_king',
        isPlayer: false,
        isBoss: true,
        teamId: 'shadow_king_team',
        weaponId: 'trident',
        weaponTier: 'shadow_king',
        armorTier: 'shadow_king',
        specialAbility: 'lava_rise',
        positionRank: 'god',
        x: 0,
        z: -11,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 2,
          water_bottle: 2,
          gold_resistance_potion: 2,
        },
      }),
    );
  } else if (mode === 'shadow_warlord') {
    fighters.push(
      createFighter({
        id: 'boss_shadow_warlord',
        isPlayer: false,
        isBoss: true,
        teamId: 'shadow_warlord_team',
        displayName: 'Sword & Bow',
        weaponId: 'sword',
        secondaryWeaponId: 'bow',
        weaponTier: 'shadow_king',
        armorTier: 'shadow_king',
        specialAbility: 'lava_rise',
        positionRank: 'god',
        x: 0,
        z: -11,
        facingAngle: 0,
        potions: {
          flame_resistance_potion: 2,
          water_bottle: 2,
          gold_resistance_potion: 2,
        },
      }),
    );
  } else if (mode === 'shadow_storm') {
    const stormBoss = createFighter({
      id: 'boss_shadow_storm',
      isPlayer: false,
      isBoss: true,
      teamId: 'shadow_storm_team',
      displayName: 'Crossbow',
      weaponId: 'crossbow',
      weaponTier: 'shadow_king',
      armorTier: 'shadow_king',
      lightningUnlocked: true,
      specialAbility: 'gold_shot',
      positionRank: 'god',
      x: 0,
      z: -11,
      facingAngle: 0,
      potions: {
        flame_resistance_potion: 4,
        water_bottle: 4,
        gold_resistance_potion: 4,
      },
    });
    // Double Boss III HP: 30 hits baseline!
    stormBoss.maxHits = 30;
    stormBoss.hitsRemaining = 30;
    fighters.push(stormBoss);
  } else if (mode === 'shadow_inferno') {
    const infernoBoss = createFighter({
      id: 'boss_shadow_inferno',
      isPlayer: false,
      isBoss: true,
      teamId: 'shadow_inferno_team',
      displayName: 'Sword',
      weaponId: 'sword',
      weaponTier: 'shadow_king',
      armorTier: 'shadow_king',
      specialAbility: 'lava_rise',
      positionRank: 'god',
      x: 0,
      z: -11,
      facingAngle: 0,
      potions: {
        flame_resistance_potion: 6,
        water_bottle: 6,
        gold_resistance_potion: 6,
      },
    });
    // Boss IV: 30 hits baseline + Fast Rechargeable Parabolic Jump Slam!
    infernoBoss.maxHits = 30;
    infernoBoss.hitsRemaining = 30;
    infernoBoss.jumpCooldown = 2.0;
    infernoBoss.jumpY = 0;
    fighters.push(infernoBoss);
  } else if (mode === 'shadow_gale') {
    const galeBoss = createFighter({
      id: 'boss_shadow_gale',
      isPlayer: false,
      isBoss: true,
      teamId: 'shadow_gale_team',
      displayName: 'Bow',
      weaponId: 'bow',
      weaponTier: 'shadow_king',
      armorTier: 'shadow_king',
      specialAbility: 'air_burn',
      positionRank: 'god',
      x: 0,
      z: -11,
      facingAngle: 0,
      potions: {
        flame_resistance_potion: 6,
        water_bottle: 6,
        gold_resistance_potion: 6,
      },
    });
    // Boss V: 35 hits baseline + Swirling Wind Blasts + Aerial Jump Shot!
    galeBoss.maxHits = 35;
    galeBoss.hitsRemaining = 35;
    galeBoss.jumpCooldown = 2.2;
    galeBoss.jumpY = 0;
    galeBoss.jumpShotFired = false;
    fighters.push(galeBoss);
  } else if (mode === 'dungeon') {
    fighters.push(...spawnDungeonFloorEnemies(1, profile.equippedWeapon, allyAcer, rng));
  }

  // Co-op balance: when Acer (20 HP Creator) fights alongside the player, reinforce rivals so the player contributes meaningfully.
  if (allyAcer && mode !== 'dungeon') {
    for (const f of fighters) {
      if (f.teamId !== PLAYER_TEAM_ID) {
        const bonusHits =
          f.id === 'boss_shadow_storm' ||
          f.id === 'boss_shadow_inferno' ||
          f.id === 'boss_shadow_gale'
            ? 10
            : f.isBoss
              ? 5
              : 3;
        f.maxHits += bonusHits;
        f.hitsRemaining += bonusHits;
      }
    }
  }

  return {
    mode,
    practiceMode,
    allyAcer,
    arenaRadius: ARENA_RADIUS,
    pillars: getArenaPillarsForMode(mode),
    stormActive: false,
    stormRadius: ARENA_RADIUS,
    bounty: practiceMode ? null : createMatchBounty(profile.infiniteHydrobucks, rng),
    phase: 'intro',
    introTimer: INTRO_DURATION_SECONDS,
    introCountdown: 3,
    hitstopTimer: 0,
    hitstopActive: false,
    lastHitTension: false,
    koSlowMoTimer: 0,
    pendingOutcome: null,
    elapsedTime: 0,
    fighters,
    projectiles: [],
    specialCasts: [],
    hazardZones: [],
    bossRings: [],
    smokeClouds: [],
    spiritOrb: {
      active: false,
      x: 0,
      z: 0,
      spawnTimer: mode === '1v1' ? 9999 : 7.5,
    },
    inputBuffer: {
      attack: 0,
      heavyAttack: 0,
      dash: 0,
      guard: 0,
      useSpecial: 0,
      useStorm: 0,
      useSmokeBomb: 0,
      drinkPotion: null,
      drinkPotionTimer: 0,
    },
    incomingAlert: null,
    outcome: null,
    winnerNames: [],
    wonWithAcer: false,
    prize: null,
    combatStats: {
      parries: 0,
      guardBreaks: 0,
      clashes: 0,
      potionCounters: 0,
      wallSlams: 0,
      maxFlow: 0,
    },
    tournamentRound: options.tournamentRound,
    dungeonFloor: mode === 'dungeon' ? 1 : undefined,
    dungeonGateOpen: mode === 'dungeon' ? false : undefined,
    dungeonGateX: mode === 'dungeon' ? DUNGEON_GATE_X : undefined,
    dungeonGateZ: mode === 'dungeon' ? DUNGEON_GATE_Z : undefined,
    dungeonClearedFloors: mode === 'dungeon' ? 0 : undefined,
  };
}

export function calculateStyleRank(
  stats: MatchCombatStats,
  infiniteHydrobucks = false,
): { styleRank: 'S' | 'A' | 'B'; styleBonusHb: number } {
  const score =
    stats.parries * 3 +
    stats.guardBreaks * 2 +
    stats.potionCounters * 3 +
    stats.clashes * 2 +
    (stats.wallSlams ?? 0) * 2 +
    stats.maxFlow;
  if (score >= 8) {
    return { styleRank: 'S', styleBonusHb: infiniteHydrobucks ? 0 : 75 };
  }
  if (score >= 4) {
    return { styleRank: 'A', styleBonusHb: infiniteHydrobucks ? 0 : 40 };
  }
  return { styleRank: 'B', styleBonusHb: infiniteHydrobucks ? 0 : 15 };
}

export function generateVictoryPrize(
  mode: CombatMode,
  profile: ProfileState,
  tournamentRound?: 1 | 2 | 3,
  rng: () => number = Math.random,
  combatStats?: MatchCombatStats,
): PrizeDrop {
  const unlockedArmors: TierId[] = [];
  const unlockedWeapons: WeaponId[] = [];
  const unlockedWeaponTiers: TierId[] = [];
  const potions: Partial<Record<PotionId, number>> = {};

  let hydrobucks = 80;
  let headline = 'Victory Spoils!';
  let unlockedLightning = false;
  let unlockedFireballs = false;

  const randomPotion = pickRandom(POTION_ORDER, rng);
  potions[randomPotion] = 1;

  const lockedStandardTiers = TIER_ORDER.filter(
    (t) => !TIERS[t].winOnly && !TIERS[t].creatorOnly && !profile.unlockedArmors.includes(t),
  );

  if (mode === '1v1') {
    hydrobucks = 80;
    headline = '1v1 Duel Victory!';
    if (lockedStandardTiers.length > 0 && rng() < 0.35) {
      unlockedArmors.push(lockedStandardTiers[0]);
    }
  } else if (mode === 'ffa') {
    hydrobucks = 180;
    headline = 'Free for All Champion!';
    potions[pickRandom(POTION_ORDER, rng)] = (potions[randomPotion] ?? 0) + 1;
    if (lockedStandardTiers.length > 0) {
      unlockedArmors.push(lockedStandardTiers[0]);
    }
  } else if (mode === 'tournament') {
    if (tournamentRound === 3) {
      hydrobucks = 350;
      headline = 'Tournament Grand Champion!';
      potions.flame_resistance_potion = 1;
      potions.water_bottle = 1;
      potions.gold_resistance_potion = 1;
      if (!profile.unlockedWeapons.includes('trident')) {
        unlockedWeapons.push('trident');
      } else if (!profile.unlockedArmors.includes('shadow_king')) {
        unlockedArmors.push('shadow_king');
        unlockedWeaponTiers.push('shadow_king');
      } else if (lockedStandardTiers.length > 0) {
        unlockedArmors.push(lockedStandardTiers[0]);
      }
    } else {
      hydrobucks = tournamentRound === 2 ? 150 : 100;
      headline = `Round ${tournamentRound ?? 1} Victory!`;
      if (lockedStandardTiers.length > 0 && rng() < 0.5) {
        unlockedArmors.push(lockedStandardTiers[0]);
      }
    }
  } else if (mode === 'shadow_king') {
    hydrobucks = 500;
    headline = 'Shadow King Defeated!';
    potions.flame_resistance_potion = 2;
    potions.water_bottle = 2;
    potions.gold_resistance_potion = 2;
    if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    } else if (!profile.unlockedWeapons.includes('trident')) {
      unlockedWeapons.push('trident');
    } else if (lockedStandardTiers.length > 0) {
      unlockedArmors.push(lockedStandardTiers[lockedStandardTiers.length - 1]);
    }
  } else if (mode === 'shadow_warlord') {
    hydrobucks = 500;
    headline = 'Shadow Warlord Defeated!';
    potions.flame_resistance_potion = 2;
    potions.water_bottle = 2;
    potions.gold_resistance_potion = 2;
    if (!profile.lightningUnlocked) {
      unlockedLightning = true;
    } else if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    } else if (lockedStandardTiers.length > 0) {
      unlockedArmors.push(lockedStandardTiers[lockedStandardTiers.length - 1]);
    }
  } else if (mode === 'shadow_storm') {
    hydrobucks = 10000;
    headline = 'Shadow Storm Defeated!';
    potions.flame_resistance_potion = 2;
    potions.water_bottle = 2;
    potions.gold_resistance_potion = 2;
    if (!profile.fireballUnlocked) {
      unlockedFireballs = true;
    } else if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    }
  } else if (mode === 'shadow_inferno') {
    hydrobucks = 15000;
    headline = 'Shadow Inferno Defeated!';
    potions.flame_resistance_potion = 3;
    potions.water_bottle = 3;
    potions.gold_resistance_potion = 3;
    if (!profile.fireballUnlocked) {
      unlockedFireballs = true;
    } else if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    }
  } else if (mode === 'shadow_gale') {
    hydrobucks = 20000;
    headline = 'Shadow Gale Defeated!';
    potions.flame_resistance_potion = 3;
    potions.water_bottle = 3;
    potions.gold_resistance_potion = 3;
    if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    } else if (!profile.fireballUnlocked) {
      unlockedFireballs = true;
    } else if (!profile.lightningUnlocked) {
      unlockedLightning = true;
    }
  } else if (mode === 'dungeon') {
    hydrobucks = 25000;
    headline = 'Floor 100 Dungeon Conquered!';
    potions.flame_resistance_potion = 3;
    potions.water_bottle = 3;
    potions.gold_resistance_potion = 3;
    if (!profile.unlockedArmors.includes('shadow_king')) {
      unlockedArmors.push('shadow_king');
      unlockedWeaponTiers.push('shadow_king');
    }
    if (!profile.unlockedWeapons.includes('trident')) {
      unlockedWeapons.push('trident');
    }
    if (!profile.lightningUnlocked) {
      unlockedLightning = true;
    }
    if (!profile.fireballUnlocked) {
      unlockedFireballs = true;
    }
  }

  const highlights: MatchCombatStats = combatStats
    ? { ...combatStats }
    : { parries: 0, guardBreaks: 0, clashes: 0, potionCounters: 0, wallSlams: 0, maxFlow: 0 };
  const { styleRank, styleBonusHb } = calculateStyleRank(highlights, profile.infiniteHydrobucks);

  if (profile.infiniteHydrobucks) {
    return {
      hydrobucks: 0,
      unlockedArmors,
      unlockedWeapons,
      unlockedWeaponTiers,
      unlockedLightning,
      unlockedFireballs,
      potions: profile.infinitePotions ? {} : potions,
      headline:
        mode === 'shadow_king'
          ? 'Creator Vanquished Shadow King!'
          : mode === 'shadow_warlord'
            ? 'Creator Vanquished Shadow Warlord!'
            : mode === 'shadow_storm'
              ? 'Creator Vanquished Shadow Storm!'
              : mode === 'shadow_inferno'
                ? 'Creator Vanquished Shadow Inferno!'
                : mode === 'shadow_gale'
                  ? 'Creator Vanquished Shadow Gale!'
                  : `${headline} (Creator)`,
      isCreatorProfile: true,
      styleRank,
      styleBonusHb: 0,
      highlights,
    };
  }

  return {
    hydrobucks,
    unlockedArmors,
    unlockedWeapons,
    unlockedWeaponTiers,
    unlockedLightning,
    unlockedFireballs,
    potions,
    headline,
    isCreatorProfile: false,
    styleRank,
    styleBonusHb,
    highlights,
  };
}

function findNearestEnemy(fighter: FighterState, fighters: FighterState[]): FighterState | null {
  let nearest: FighterState | null = null;
  let bestDistSq = Infinity;
  for (const other of fighters) {
    if (!other.alive || other.id === fighter.id || other.teamId === fighter.teamId) continue;
    const dx = other.x - fighter.x;
    const dz = other.z - fighter.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = other;
    }
  }
  return nearest;
}

function bumpFlow(
  fighter: FighterState | undefined,
  delta: number,
  events: CombatEvent[],
  state?: MatchState,
): void {
  if (!fighter || !fighter.alive || delta <= 0) return;
  const prev = fighter.flowCount;
  fighter.flowCount += delta;
  fighter.flowTimer = FLOW_DECAY_SECONDS;
  if (fighter.flowCount > fighter.maxFlow) {
    fighter.maxFlow = fighter.flowCount;
  }
  if (fighter.isPlayer && state && fighter.flowCount > state.combatStats.maxFlow) {
    state.combatStats.maxFlow = fighter.flowCount;
  }
  if (
    (prev < 2 && fighter.flowCount >= 2) ||
    (prev < 3 && fighter.flowCount >= 3) ||
    (prev < 5 && fighter.flowCount >= 5) ||
    (prev < 8 && fighter.flowCount >= 8)
  ) {
    events.push({
      type: 'flow_up',
      fighterId: fighter.id,
      flowCount: fighter.flowCount,
      x: fighter.x,
      z: fighter.z,
    });
  }
  // Samurai Zen Overdrive: entering >= 5 Flow grants +15% Dash speed/distance & -0.25s Special telegraph!
  if (!fighter.zenOverdrive && fighter.flowCount >= ZEN_OVERDRIVE_FLOW_THRESHOLD) {
    fighter.zenOverdrive = true;
    events.push({
      type: 'zen_overdrive',
      fighterId: fighter.id,
      displayName: fighter.displayName,
      x: fighter.x,
      z: fighter.z,
    });
  }
}

function applyHitsToFighter(
  target: FighterState,
  hits: number,
  attackerId: string,
  weaponId: WeaponId,
  fighters: FighterState[],
  events: CombatEvent[],
  state?: MatchState,
  originX?: number,
  originZ?: number,
  bypassDashIframe = false,
  isHeavyStrike = false,
  bypassGuard = false,
  attackKind: AttackKind = 'combo_1',
): void {
  if (!target.alive || hits <= 0) return;

  // Dash i-frames & high-altitude jump immunity (jumpY > 1.8)
  if (!bypassDashIframe && target.action === 'dash' && target.actionTimer > 0) {
    return;
  }
  if ((target.jumpY ?? 0) > 1.8) {
    return;
  }

  // Dynamic post-hit invuln: 0.22s for Combo 1-2 / rapid weapons so combos connect smoothly; 0.65s for Finishers/Heavy/Special!
  if (!bypassDashIframe && target.invulnTimer > 0) {
    return;
  }

  const attacker = fighters.find((f) => f.id === attackerId);

  // Samurai Guard & Perfect Parry interplay
  if (!bypassGuard && target.guardActive) {
    if (target.parryWindowTimer > 0) {
      // PERFECT PARRY! 95ms freeze-frame, parry_flash pose, 0.45s Riposte window, stagger attacker 1.0s, +35% Special refund, +2 Flow
      target.parryWindowTimer = 0;
      target.riposteTimer = RIPOSTE_WINDOW_SECONDS;
      target.riposteTargetId = attacker?.id ?? null;
      setFighterAction(target, 'parry_flash', 0.24);
      const specCd = SPECIAL_ABILITIES[target.specialAbility].cooldown;
      target.specialCooldown = Math.max(0, target.specialCooldown - specCd * 0.35);
      bumpFlow(target, 2, events, state);
      if (target.isPlayer && state) {
        state.combatStats.parries += 1;
      }
      if (state) {
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.095);
        state.hitstopActive = true;
      }
      if (attacker && attacker.alive) {
        attacker.heavyPending = false;
        attacker.heavyWindupTimer = 0;
        setFighterAction(attacker, 'staggered', 1.0);
        if (!hasZeroRecharge(attacker)) {
          attacker.attackCooldown = Math.max(attacker.attackCooldown, 1.0);
        }
        const adx = attacker.x - target.x;
        const adz = attacker.z - target.z;
        const adist = Math.hypot(adx, adz);
        if (adist > 0.001) {
          const pushed = clampToArena(attacker.x + (adx / adist) * 1.6, attacker.z + (adz / adist) * 1.6);
          attacker.x = pushed.x;
          attacker.z = pushed.z;
        }
      }
      events.push({
        type: 'perfect_parry',
        defenderId: target.id,
        defenderName: target.displayName,
        attackerId: attacker?.id ?? attackerId,
        attackerName: attacker?.displayName ?? 'Rival',
        flowCount: target.flowCount,
        x: target.x,
        z: target.z,
      });
      return;
    }

    if (isHeavyStrike) {
      // HEAVY GUARD-BREAK SHATTERS GUARD!
      target.guardActive = false;
      target.guardStamina = 0;
      target.aiGuardHoldTimer = 0;
      setFighterAction(target, 'guard_broken', 1.15);
      bumpFlow(attacker, 2, events, state);
      if (attacker?.isPlayer && state) {
        state.combatStats.guardBreaks += 1;
      }
      if (state) {
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.085);
        state.hitstopActive = true;
      }
      events.push({
        type: 'guard_break',
        attackerId,
        defenderId: target.id,
        defenderName: target.displayName,
        x: target.x,
        z: target.z,
      });
      // Fall through to apply the Guard-Break hit & massive knockback!
    } else if (target.guardStamina >= 1) {
      // Standard Guard Block: 0 HP lost, consumes 1 Guard Stamina pip (Creator has zero recharge / infinite guard stamina)
      if (!hasZeroRecharge(target)) {
        target.guardStamina = Math.max(0, target.guardStamina - 1);
      }
      if (target.guardStamina < 1) {
        target.guardActive = false;
        target.aiGuardHoldTimer = 0;
        setFighterAction(target, 'guard_broken', 0.6);
      }
      const srcX = originX ?? attacker?.x ?? target.x;
      const srcZ = originZ ?? attacker?.z ?? target.z;
      const bdx = target.x - srcX;
      const bdz = target.z - srcZ;
      const bdist = Math.hypot(bdx, bdz);
      if (bdist > 0.001) {
        const pushed = clampToArena(target.x + (bdx / bdist) * 0.55, target.z + (bdz / bdist) * 0.55);
        target.x = pushed.x;
        target.z = pushed.z;
      }
      if (state) {
        state.hitstopTimer = Math.max(state.hitstopTimer, 0.035);
        state.hitstopActive = true;
      }
      events.push({
        type: 'guard_block',
        defenderId: target.id,
        attackerId,
        guardStamina: target.guardStamina,
        x: target.x,
        z: target.z,
      });
      return;
    }
  }

  // Quick Strike beats Heavy Windup — EXCEPT Axe Unstoppable Poise absorbs 1 light hit without canceling windup!
  const axePoiseAbsorbed = !isHeavyStrike && target.action === 'heavy_windup' && target.poiseCharges > 0;
  if (axePoiseAbsorbed) {
    target.poiseCharges -= 1;
    events.push({
      type: 'weapon_special_proc',
      fighterId: target.id,
      weaponId: target.weaponId,
      kind: 'poise',
      x: target.x,
      z: target.z,
    });
  }
  const interruptedHeavy = !isHeavyStrike && target.action === 'heavy_windup' && !axePoiseAbsorbed;
  if (interruptedHeavy) {
    target.heavyPending = false;
    target.heavyWindupTimer = 0;
  }

  target.hitsRemaining = Math.max(0, target.hitsRemaining - hits);
  target.hitFlashTimer = 0.25;

  // Dynamic invuln: Dagger gets ultra-tight 0.18s flurry i-frames; Combo 1-2 gets 0.22s; Finishers/Heavy/Special get full 0.65s!
  const isRapidComboHit =
    !bypassDashIframe &&
    !isHeavyStrike &&
    (attackKind === 'combo_1' || attackKind === 'combo_2') &&
    WEAPONS[weaponId].archetype !== 'explosive';
  target.invulnTimer = isRapidComboHit
    ? weaponId === 'dagger'
      ? 0.18
      : COMBO_HIT_INVULN_SECONDS
    : POST_HIT_INVULN_SECONDS;
  target.flowCount = 0;
  target.flowTimer = 0;
  target.zenOverdrive = false;

  // Last Breath: crossing down to 1 HP grants +10% move speed & +0.06s Parry window forgiveness!
  if (target.hitsRemaining === 1 && !target.lastBreathTriggered) {
    target.lastBreathTriggered = true;
    target.lastBreath = true;
    events.push({
      type: 'last_breath',
      fighterId: target.id,
      displayName: target.displayName,
      x: target.x,
      z: target.z,
    });
  }

  const srcX = originX ?? attacker?.x ?? target.x;
  const srcZ = originZ ?? attacker?.z ?? target.z;
  const dx = target.x - srcX;
  const dz = target.z - srcZ;
  const dist = Math.hypot(dx, dz);

  // Spear Tipper Sweetspot: outer 35% of Spear reach grants +1 bonus Flow + 1.5x knockback!
  const isSpearTipper =
    weaponId === 'spear' &&
    attacker !== undefined &&
    dist >= WEAPONS.spear.range * 0.65;
  if (isSpearTipper && attacker) {
    events.push({
      type: 'weapon_special_proc',
      fighterId: attacker.id,
      weaponId: 'spear',
      kind: 'tipper',
      x: target.x,
      z: target.z,
    });
  }

  const flowBonus =
    (attackKind === 'combo_3' || attackKind === 'parry_riposte' ? 2 : 1) + (isSpearTipper ? 1 : 0);
  bumpFlow(attacker, flowBonus, events, state);

  let kb = getWeaponKnockback(weaponId);
  if (isHeavyStrike) kb = Math.max(2.6, kb * 1.45);
  else if (attackKind === 'combo_3') kb = Math.max(2.1, kb * 1.8);
  else if (attackKind === 'parry_riposte') kb = Math.max(2.4, kb * 1.6);
  else if (attackKind === 'dash_strike') kb = Math.max(1.6, kb * 1.25);
  if (isSpearTipper) kb *= 1.5;
  if (
    attacker?.isPlayer &&
    attacker.positionRank === 'admin' &&
    (isHeavyStrike || attackKind === 'combo_3' || attackKind === 'parry_riposte')
  ) {
    // Peter (Admin) 3.5x Wonkified Knockback sends rivals flying into Wall/Pillar Slams!
    kb *= 1.85;
  }

  let didWallSlam = false;
  if (dist > 0.001 && kb > 0 && !axePoiseAbsorbed) {
    const rawX = target.x + (dx / dist) * kb;
    const rawZ = target.z + (dz / dist) * kb;
    const isSlamCapable =
      isHeavyStrike || attackKind === 'combo_3' || attackKind === 'parry_riposte';

    if (isSlamCapable && target.hitsRemaining > 0) {
      // Check Pillar-Slam first against active mode's pillars
      const activePillars = state?.pillars ?? ARENA_PILLARS;
      let slammedPillar: ArenaPillar | null = null;
      for (const pillar of activePillars) {
        const pdx = rawX - pillar.x;
        const pdz = rawZ - pillar.z;
        const minDist = pillar.radius + 0.65;
        if (pdx * pdx + pdz * pdz < minDist * minDist) {
          slammedPillar = pillar;
          break;
        }
      }

      const arenaLimit = ARENA_RADIUS - 1.1;
      const rawRadial = Math.hypot(rawX, rawZ);
      const slammedWall = rawRadial > arenaLimit;

      if (slammedPillar || slammedWall) {
        didWallSlam = true;
        let slamX = rawX;
        let slamZ = rawZ;
        let reboundX = rawX;
        let reboundZ = rawZ;

        if (slammedPillar) {
          const pdx = target.x - slammedPillar.x;
          const pdz = target.z - slammedPillar.z;
          const pdist = Math.hypot(pdx, pdz) || 1;
          const nx = pdx / pdist;
          const nz = pdz / pdist;
          slamX = slammedPillar.x + nx * (slammedPillar.radius + 0.4);
          slamZ = slammedPillar.z + nz * (slammedPillar.radius + 0.4);
          reboundX = slammedPillar.x + nx * (slammedPillar.radius + 0.65 + WALL_SLAM_REBOUND);
          reboundZ = slammedPillar.z + nz * (slammedPillar.radius + 0.65 + WALL_SLAM_REBOUND);
        } else {
          const nx = rawX / (rawRadial || 1);
          const nz = rawZ / (rawRadial || 1);
          slamX = nx * arenaLimit;
          slamZ = nz * arenaLimit;
          reboundX = nx * Math.max(0, arenaLimit - WALL_SLAM_REBOUND);
          reboundZ = nz * Math.max(0, arenaLimit - WALL_SLAM_REBOUND);
        }

        const clampedRebound = clampToArena(reboundX, reboundZ, ARENA_RADIUS - 1.1, activePillars);
        target.x = clampedRebound.x;
        target.z = clampedRebound.z;
        target.skidTimer = Math.max(target.skidTimer, 0.4);
        setFighterAction(target, 'staggered', WALL_SLAM_STAGGER_SECONDS);
        bumpFlow(attacker, 1, events, state);
        if (state) {
          state.hitstopTimer = Math.max(state.hitstopTimer, 0.075);
          state.hitstopActive = true;
          if (attacker?.isPlayer) {
            state.combatStats.wallSlams += 1;
          }
        }
        events.push({
          type: 'wall_slam',
          attackerId,
          defenderId: target.id,
          defenderName: target.displayName,
          x: slamX,
          z: slamZ,
          isPillar: Boolean(slammedPillar),
        });
      }
    }

    if (!didWallSlam) {
      const pushed = clampToArena(rawX, rawZ, ARENA_RADIUS - 1.1, state?.pillars ?? ARENA_PILLARS);
      target.x = pushed.x;
      target.z = pushed.z;
      if (kb >= 1.1) {
        target.skidTimer = Math.max(target.skidTimer, Math.min(0.45, 0.16 + kb * 0.1));
      }
    }
  }

  if (state) {
    const stopDur =
      attackKind === 'parry_riposte'
        ? 0.095
        : isHeavyStrike || attackKind === 'combo_3'
          ? 0.07
          : isHeavyWeapon(weaponId) || hits >= 2
            ? 0.06
            : 0.04;
    state.hitstopTimer = Math.max(state.hitstopTimer, stopDur);
    state.hitstopActive = true;
  }

  events.push({
    type: 'hit',
    attackerId,
    targetId: target.id,
    weaponId,
    x: target.x,
    z: target.z,
    hitsRemaining: target.hitsRemaining,
    maxHits: target.maxHits,
  });

  // Sparring Dojo auto-refill: when either fighter drops to <= 1 hit in practiceMode, refill both cleanly and never end the match!
  if (state?.practiceMode && target.hitsRemaining <= 1) {
    for (const f of fighters) {
      f.hitsRemaining = f.maxHits;
      f.alive = true;
      f.lastBreath = false;
      f.lastBreathTriggered = false;
      f.guardStamina = f.maxGuardStamina;
      f.invulnTimer = 0.5;
      if (f.action === 'ko') {
        f.action = 'idle';
        f.actionTimer = 0;
      }
    }
    events.push({
      type: 'action_feedback',
      fighterId: 'player',
      kind: 'sparring_reset',
      message: 'SPARRING RESET!',
    });
    return;
  }

  if (target.hitsRemaining <= 0) {
    target.alive = false;
    target.action = 'ko';
    target.actionTimer = 999;
    target.vx = 0;
    target.vz = 0;
    target.guardActive = false;
    target.heavyPending = false;

    if (attacker) {
      attacker.koCount += 1;
      if (attacker.multiKillWindowTimer > 0) {
        attacker.multiKillCount += 1;
      } else {
        attacker.multiKillCount = 1;
      }
      attacker.multiKillWindowTimer = MULTI_KILL_WINDOW_SECONDS;
      if (attacker.multiKillCount >= 2) {
        const count = attacker.multiKillCount;
        const label = count === 2 ? 'DOUBLE KO!' : count === 3 ? 'TRIPLE KO!' : 'RAMPAGE!';
        const bonusHb = attacker.isPlayer && !attacker.infinitePotions ? 40 * (count - 1) : 0;
        events.push({
          type: 'multi_kill',
          fighterId: attacker.id,
          count,
          label,
          bonusHb,
          x: target.x,
          z: target.z,
        });
      }
    }

    events.push({
      type: 'ko',
      fighterId: target.id,
      displayName: target.displayName,
      killerId: attackerId || null,
      message: `${target.displayName.toUpperCase()} KO!`,
      x: target.x,
      z: target.z,
    });
  } else if (
    target.isBoss &&
    target.bossPhase === 1 &&
    target.hitsRemaining <= Math.ceil(target.maxHits * 0.5)
  ) {
    // SHADOW KING PHASE 2 RAGE (<= 50% HP): dramatic 0.85s roar, invuln shockwave knockback, faster combos!
    target.bossPhase = 2;
    target.invulnTimer = Math.max(target.invulnTimer, 0.85);
    target.action = 'casting_special';
    target.actionTimer = 0.85;
    target.specialCooldown = Math.min(target.specialCooldown, 1.5);
    for (const other of fighters) {
      if (!other.alive || other.teamId === target.teamId) continue;
      const odx = other.x - target.x;
      const odz = other.z - target.z;
      const odist = Math.hypot(odx, odz);
      if (odist > 0.001 && odist <= 6.5) {
        const pushed = clampToArena(other.x + (odx / odist) * 2.8, other.z + (odz / odist) * 2.8);
        other.x = pushed.x;
        other.z = pushed.z;
      }
    }
    if (state) {
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.08);
    }
    events.push({
      type: 'boss_rage',
      fighterId: target.id,
      name: target.displayName,
      x: target.x,
      z: target.z,
    });
  } else if (
    !axePoiseAbsorbed &&
    !didWallSlam &&
    target.action !== 'casting_special' &&
    target.action !== 'drinking_potion' &&
    target.action !== 'guard_broken'
  ) {
    const isDaggerShadowStep = weaponId === 'dagger' && attackKind === 'dash_strike';
    target.action = interruptedHeavy || isDaggerShadowStep ? 'staggered' : 'hit';
    target.actionTimer = interruptedHeavy
      ? 0.5
      : isDaggerShadowStep
        ? 0.42
        : isHeavyStrike
          ? 0.45
          : isHeavyWeapon(weaponId) || hits >= 2
            ? 0.28
            : 0.18;
  }
}

export function triggerDrinkPotion(
  fighter: FighterState,
  potionId: PotionId,
  events: CombatEvent[],
): boolean {
  if (!fighter.alive) return false;

  // Prevent double-burning an already-active shield of the same type
  if (fighter.activeCounterPotion === potionId && fighter.activeCounterTimer > 0.2) {
    events.push({
      type: 'action_feedback',
      fighterId: fighter.id,
      kind: 'potion_already_active',
      message: `${POTIONS[potionId].shortName.toUpperCase()} ALREADY ARMED!`,
    });
    return false;
  }

  if (!fighter.infinitePotions && (fighter.potions[potionId] ?? 0) <= 0) {
    events.push({
      type: 'action_feedback',
      fighterId: fighter.id,
      kind: 'potion_empty',
      message: `OUT OF ${POTIONS[potionId].shortName.toUpperCase()}!`,
    });
    return false;
  }

  if (!fighter.infinitePotions) {
    fighter.potions[potionId] = Math.max(0, (fighter.potions[potionId] ?? 0) - 1);
  }

  fighter.activeCounterPotion = potionId;
  fighter.activeCounterTimer = COUNTER_POTION_WINDOW;
  setFighterAction(fighter, 'drinking_potion', 0.35);

  events.push({
    type: 'potion_drink',
    fighterId: fighter.id,
    potionId,
    x: fighter.x,
    z: fighter.z,
  });
  return true;
}

function startHeavyWindup(attacker: FighterState, events: CombatEvent[]): void {
  if (!attacker.alive || attacker.heavyPending) return;
  attacker.guardActive = false;
  attacker.swingActiveTimer = 0;
  attacker.heavyPending = true;
  attacker.heavyWindupTimer = HEAVY_WINDUP_SECONDS;
  // Axe Unstoppable Poise: absorbs 1 light hit during Heavy Windup without canceling!
  attacker.poiseCharges = attacker.weaponId === 'axe' ? 1 : 0;
  setFighterAction(attacker, 'heavy_windup', HEAVY_WINDUP_SECONDS);
  events.push({
    type: 'heavy_windup',
    attackerId: attacker.id,
    weaponId: attacker.weaponId,
    x: attacker.x,
    z: attacker.z,
    angle: attacker.facingAngle,
    duration: HEAVY_WINDUP_SECONDS,
  });
}

function executeAttack(
  attacker: FighterState,
  fighters: FighterState[],
  projectiles: ProjectileState[],
  events: CombatEvent[],
  state?: MatchState,
  isHeavyStrike = false,
  overrideKind?: 'dash_strike' | 'parry_riposte',
): void {
  const weapon = WEAPONS[attacker.weaponId];
  attacker.smokeStealthTimer = 0; // Attacking breaks Smoke Bomb stealth!
  const tierScale = TIERS[attacker.weaponTier].cooldownScale;
  const allyTempoScale = attacker.isAllyAcer ? 1.35 : 1.0;
  const isHardcore1v1Rival =
    Boolean(state && state.mode === '1v1' && !state.practiceMode && !attacker.isPlayer && !attacker.isAllyAcer) ||
    attacker.id === 'enemy_1';
  const bossRageScale =
    attacker.id === 'boss_shadow_storm'
      ? attacker.bossPhase === 2
        ? 0.52
        : 0.65
      : attacker.id === 'boss_shadow_inferno'
        ? attacker.bossPhase === 2
          ? 0.42
          : 0.52
        : isHardcore1v1Rival
          ? 0.72
          : attacker.bossPhase === 2
            ? 0.78
            : 1.0;

  // Determine contextual AttackKind & 3-hit rhythmic combo progression
  let attackKind: AttackKind = 'combo_1';
  if (overrideKind === 'parry_riposte') {
    attackKind = 'parry_riposte';
    attacker.comboStep = 0;
    attacker.comboWindowTimer = COMBO_WINDOW_SECONDS;
    attacker.riposteTimer = 0;
    const riposteTarget = attacker.riposteTargetId
      ? fighters.find((f) => f.id === attacker.riposteTargetId && f.alive)
      : findNearestEnemy(attacker, fighters);
    attacker.riposteTargetId = null;
    if (riposteTarget) {
      const rdx = riposteTarget.x - attacker.x;
      const rdz = riposteTarget.z - attacker.z;
      const rdist = Math.hypot(rdx, rdz);
      if (rdist > 0.01) {
        attacker.facingAngle = Math.atan2(rdx, rdz);
        // Sword gets +25% longer Parry Riposte auto-close (5.25u vs 4.2u)!
        const maxClose = attacker.weaponId === 'sword' ? 5.25 : 4.2;
        const closeStep = Math.min(maxClose, Math.max(0, rdist - 1.5));
        const closed = clampToArena(
          attacker.x + (rdx / rdist) * closeStep,
          attacker.z + (rdz / rdist) * closeStep,
        );
        attacker.x = closed.x;
        attacker.z = closed.z;
      }
    }
    const specCd = SPECIAL_ABILITIES[attacker.specialAbility].cooldown;
    attacker.specialCooldown = Math.max(0, attacker.specialCooldown - specCd * 0.5);
    events.push({
      type: 'parry_riposte',
      attackerId: attacker.id,
      targetId: riposteTarget?.id ?? null,
      weaponId: attacker.weaponId,
      x: attacker.x,
      z: attacker.z,
      angle: attacker.facingAngle,
    });
  } else if (overrideKind === 'dash_strike') {
    attackKind = 'dash_strike';
    attacker.comboStep = 0;
    attacker.comboWindowTimer = COMBO_WINDOW_SECONDS;
    attacker.dashStrikeWindowTimer = 0;
    // Dagger Shadow-Step Dash-Strike: blinks behind nearest target within 6.0u to flank!
    if (attacker.weaponId === 'dagger') {
      const flankTarget = findNearestEnemy(attacker, fighters);
      if (flankTarget) {
        const fdx = flankTarget.x - attacker.x;
        const fdz = flankTarget.z - attacker.z;
        const fdist = Math.hypot(fdx, fdz);
        if (fdist > 0.01 && fdist <= 6.2) {
          const behind = clampToArena(
            flankTarget.x + (fdx / fdist) * 1.45,
            flankTarget.z + (fdz / fdist) * 1.45,
          );
          attacker.x = behind.x;
          attacker.z = behind.z;
          attacker.facingAngle = Math.atan2(flankTarget.x - attacker.x, flankTarget.z - attacker.z);
          events.push({
            type: 'weapon_special_proc',
            fighterId: attacker.id,
            weaponId: 'dagger',
            kind: 'shadow_step',
            x: attacker.x,
            z: attacker.z,
          });
        }
      }
    }
    events.push({
      type: 'dash_strike',
      attackerId: attacker.id,
      weaponId: attacker.weaponId,
      x: attacker.x,
      z: attacker.z,
      angle: attacker.facingAngle,
    });
  } else if (isHeavyStrike) {
    attackKind = 'heavy';
    attacker.comboStep = 0;
    attacker.comboWindowTimer = 0;
  } else {
    if (attacker.comboWindowTimer > 0) {
      attacker.comboStep = ((attacker.comboStep + 1) % 3) as 0 | 1 | 2;
    } else {
      attacker.comboStep = 0;
    }
    attacker.comboWindowTimer = COMBO_WINDOW_SECONDS;
    attackKind =
      attacker.comboStep === 0 ? 'combo_1' : attacker.comboStep === 1 ? 'combo_2' : 'combo_3';
  }

  // Clash Standoff Micro-Advantage: first fighter to tap Attack during 0.35s standoff wins +1.6u lunge + faster strike!
  let clashAdvantage = false;
  if (attacker.clashStandoffTimer > 0) {
    clashAdvantage = true;
    attacker.clashStandoffTimer = 0;
    for (const other of fighters) {
      if (other.id !== attacker.id && other.clashStandoffTimer > 0) {
        other.clashStandoffTimer = 0;
      }
    }
  }

  attacker.guardActive = false;
  const comboCdScale =
    attackKind === 'combo_2'
      ? 0.84
      : attackKind === 'combo_3'
        ? 1.15
        : attackKind === 'heavy'
          ? 1.25
          : 1.0;
  const isRangedVolleyFinisher =
    weapon.archetype !== 'melee' && weapon.id !== 'trident' && attackKind === 'combo_3';
  attacker.attackCooldown = hasZeroRecharge(attacker)
    ? 0
    : weapon.cooldown *
        tierScale *
        allyTempoScale *
        bossRageScale *
        comboCdScale *
        (clashAdvantage ? 0.78 : 1.0) +
      (isRangedVolleyFinisher ? RANGED_VOLLEY_BREATH_SECONDS : 0);

  const animAction: FighterState['action'] =
    attackKind === 'parry_riposte'
      ? 'parry_riposte'
      : attackKind === 'dash_strike'
        ? 'dash_strike'
        : isHeavyStrike
          ? 'heavy_attack'
          : 'attack';
  const animDur =
    attackKind === 'parry_riposte'
      ? 0.36
      : attackKind === 'dash_strike'
        ? 0.32
        : isHeavyStrike || attackKind === 'combo_3'
          ? 0.34
          : 0.28;
  setFighterAction(attacker, animAction, animDur);
  attacker.swingActiveTimer = SWING_CLASH_WINDOW;

  // Buttery Melee Target-Magnetism (~3.8u): subtle directional snap & micro-step so melee feels razor-sharp on Desktop, iPad & iPhone!
  const isMeleeSwing =
    weapon.archetype === 'melee' ||
    weapon.id === 'trident' ||
    attackKind === 'dash_strike' ||
    attackKind === 'parry_riposte';
  let magnetStep = 0;
  if (isMeleeSwing) {
    const magTarget = findNearestEnemy(attacker, fighters);
    if (magTarget) {
      const mdx = magTarget.x - attacker.x;
      const mdz = magTarget.z - attacker.z;
      const mdist = Math.hypot(mdx, mdz);
      if (mdist > 0.01 && mdist <= MELEE_MAGNETISM_RANGE) {
        attacker.facingAngle = Math.atan2(mdx, mdz);
        magnetStep = Math.min(0.45, Math.max(0, mdist - 1.55));
      }
    }
  }

  // Micro forward-lunge on melee swings (massive +2.4u Iaijutsu lunge on Dash-Strike, extra lunge on Heavy/Finisher)
  const baseLunge = getMeleeLunge(attacker.weaponId);
  const lunge =
    magnetStep +
    (clashAdvantage ? 1.6 : 0) +
    (attackKind === 'dash_strike'
      ? attacker.weaponId === 'dagger'
        ? 0.4
        : 2.4
      : attackKind === 'parry_riposte'
        ? 0.65
        : isHeavyStrike
          ? Math.max(0.95, baseLunge + 0.5)
          : attackKind === 'combo_3'
            ? Math.max(0.85, baseLunge * 1.35)
            : baseLunge);
  if (lunge > 0) {
    const nextPos = clampToArena(
      attacker.x + Math.sin(attacker.facingAngle) * lunge,
      attacker.z + Math.cos(attacker.facingAngle) * lunge,
    );
    attacker.x = nextPos.x;
    attacker.z = nextPos.z;
  }

  events.push({
    type: 'attack',
    attackerId: attacker.id,
    weaponId: attacker.weaponId,
    archetype: weapon.archetype,
    attackKind,
    comboStep: attacker.comboStep,
    flowCount: attacker.flowCount,
    x: attacker.x,
    z: attacker.z,
    angle: attacker.facingAngle,
  });

  // Melee hit check (pure melee weapons, Trident hybrid, Heavy Guard-Break, Dash-Strike, or Parry Riposte)
  const isMeleeHitCheck =
    weapon.archetype === 'melee' ||
    weapon.id === 'trident' ||
    isHeavyStrike ||
    attackKind === 'dash_strike' ||
    attackKind === 'parry_riposte';
  if (isMeleeHitCheck) {
    const tierId = attacker.weaponTier;
    const isRadiantTier =
      attackKind === 'combo_3' &&
      (tierId === 'god' ||
        tierId === 'infinite' ||
        tierId === 'golden_crown' ||
        tierId === 'creative');
    const meleeRange =
      (attackKind === 'parry_riposte'
        ? Math.max(4.1, weapon.range + 0.8)
        : attackKind === 'dash_strike'
          ? Math.max(4.0, weapon.archetype === 'melee' ? weapon.range + 0.5 : 4.0)
          : isHeavyStrike
            ? Math.max(3.9, weapon.archetype === 'melee' ? weapon.range + 0.6 : 3.9)
            : weapon.id === 'trident'
              ? 3.8
              : attackKind === 'combo_3'
                ? weapon.range * 1.15
                : weapon.range) + (isRadiantTier ? 1.6 : 0);
    const baseArc = weapon.swingArcRad || 1.25;
    let arcRad = baseArc;
    if (attackKind === 'combo_3' && weapon.id === 'axe') {
      arcRad = Math.PI * 2; // 360° Whirlwind Axe Finisher!
    } else if (attackKind === 'combo_3' && weapon.id === 'spear') {
      arcRad = 2.2; // Wide Sweeping Halberd Finisher!
    } else if (isHeavyStrike || attackKind === 'parry_riposte') {
      arcRad = Math.max(baseArc, 1.8);
    } else if (attackKind === 'combo_3') {
      arcRad = baseArc * 1.35;
    }
    const halfArc = arcRad * 0.5;
    let meleeConnected = false;
    for (const target of fighters) {
      if (!target.alive || target.id === attacker.id || target.teamId === attacker.teamId) continue;
      const dx = target.x - attacker.x;
      const dz = target.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      if (dist > meleeRange + FIGHTER_HIT_RADIUS * 0.5) continue;

      if (dist > 1.5) {
        const angleToTarget = Math.atan2(dx, dz);
        const diff = Math.abs(normalizeAngle(angleToTarget - attacker.facingAngle));
        if (diff > halfArc) continue;
      }

      meleeConnected = true;

      // Simultaneous Weapon Clash! Two melee swings colliding in range bounce both samurai back + start 0.35s Clash Standoff!
      if (
        !isHeavyStrike &&
        attackKind !== 'parry_riposte' &&
        target.swingActiveTimer > 0 &&
        WEAPONS[target.weaponId].archetype === 'melee'
      ) {
        target.swingActiveTimer = 0;
        attacker.swingActiveTimer = 0;
        attacker.clashStandoffTimer = CLASH_STANDOFF_SECONDS;
        target.clashStandoffTimer = CLASH_STANDOFF_SECONDS;
        attacker.attackCooldown = 0;
        target.attackCooldown = 0.12;
        const clashDist = Math.max(0.001, dist);
        const nx = dx / clashDist;
        const nz = dz / clashDist;
        const pa = clampToArena(attacker.x - nx * 1.75, attacker.z - nz * 1.75);
        const pb = clampToArena(target.x + nx * 1.75, target.z + nz * 1.75);
        attacker.x = pa.x;
        attacker.z = pa.z;
        target.x = pb.x;
        target.z = pb.z;
        bumpFlow(attacker, 1, events, state);
        bumpFlow(target, 1, events, state);
        if (state) {
          state.hitstopTimer = Math.max(state.hitstopTimer, 0.08);
          state.hitstopActive = true;
          if (attacker.isPlayer || target.isPlayer) {
            state.combatStats.clashes += 1;
          }
        }
        events.push({
          type: 'weapon_clash',
          fighterAId: attacker.id,
          fighterBId: target.id,
          x: (attacker.x + target.x) * 0.5,
          z: (attacker.z + target.z) * 0.5,
        });
        continue;
      }

      const isAdminPowerStrike =
        attacker.isPlayer &&
        attacker.positionRank === 'admin' &&
        (isHeavyStrike || attackKind === 'combo_3' || attackKind === 'parry_riposte');
      const is1v1ElitePowerStrike =
        isHardcore1v1Rival && (isHeavyStrike || attackKind === 'combo_3');
      const strikeHits =
        (isHeavyStrike && attacker.id === 'boss_shadow_inferno') ||
        isAdminPowerStrike ||
        is1v1ElitePowerStrike
          ? Math.max(2, weapon.hitsPerStrike)
          : weapon.hitsPerStrike;
      applyHitsToFighter(
        target,
        strikeHits,
        attacker.id,
        attacker.weaponId,
        fighters,
        events,
        state,
        attacker.x,
        attacker.z,
        attackKind === 'parry_riposte',
        isHeavyStrike,
        attackKind === 'parry_riposte',
        attackKind,
      );
    }

    // Readable AI whiff-punish tell: missed Heavy strike opens a 0.35s recovery window!
    if (!attacker.isPlayer && isHeavyStrike && !meleeConnected && weapon.archetype === 'melee') {
      attacker.whiffRecoveryTimer = WHIFF_RECOVERY_SECONDS;
      setFighterAction(attacker, 'staggered', WHIFF_RECOVERY_SECONDS);
    }
  }

  // 12-Tier Elemental 3rd-Hit Finisher Signatures (honoring exact 5/10/15/20 hit HP rules!)
  if (attackKind === 'combo_3') {
    const tierId = attacker.weaponTier;
    const fxX = attacker.x + Math.sin(attacker.facingAngle) * 1.9;
    const fxZ = attacker.z + Math.cos(attacker.facingAngle) * 1.9;

    if (tierId === 'flame' || tierId === 'amber') {
      // 3.2u mini scorch-ring AOE knockback!
      for (const other of fighters) {
        if (!other.alive || other.teamId === attacker.teamId) continue;
        const odx = other.x - fxX;
        const odz = other.z - fxZ;
        const odist = Math.hypot(odx, odz);
        if (odist > 0.001 && odist <= 3.2) {
          const pushed = clampToArena(other.x + (odx / odist) * 1.6, other.z + (odz / odist) * 1.6);
          other.x = pushed.x;
          other.z = pushed.z;
          other.skidTimer = Math.max(other.skidTimer, 0.28);
        }
      }
      events.push({ type: 'tier_finisher', attackerId: attacker.id, tierId, x: fxX, z: fxZ });
    } else if (tierId === 'electric' || tierId === 'adventurene') {
      // Chain-lightning arcs to 1 nearby rival within 6.5u (brief 0.45s stagger!)
      let chainTarget: FighterState | null = null;
      let bestDist = 6.5;
      for (const other of fighters) {
        if (!other.alive || other.teamId === attacker.teamId) continue;
        const odist = Math.hypot(other.x - fxX, other.z - fxZ);
        if (odist <= bestDist) {
          bestDist = odist;
          chainTarget = other;
        }
      }
      if (chainTarget) {
        setFighterAction(chainTarget, 'staggered', 0.45);
        events.push({
          type: 'tier_finisher',
          attackerId: attacker.id,
          tierId,
          x: fxX,
          z: fxZ,
          chainTargetX: chainTarget.x,
          chainTargetZ: chainTarget.z,
        });
      } else {
        events.push({ type: 'tier_finisher', attackerId: attacker.id, tierId, x: fxX, z: fxZ });
      }
    } else if (tierId === 'obsidian' || tierId === 'shadow_king') {
      // Shadow-pulse heavy knockback shockwave (4.2u radius)!
      for (const other of fighters) {
        if (!other.alive || other.teamId === attacker.teamId) continue;
        const odx = other.x - attacker.x;
        const odz = other.z - attacker.z;
        const odist = Math.hypot(odx, odz);
        if (odist > 0.001 && odist <= 4.2) {
          const pushed = clampToArena(other.x + (odx / odist) * 2.4, other.z + (odz / odist) * 2.4);
          other.x = pushed.x;
          other.z = pushed.z;
          other.skidTimer = Math.max(other.skidTimer, 0.36);
        }
      }
      events.push({ type: 'tier_finisher', attackerId: attacker.id, tierId, x: attacker.x, z: attacker.z });
    } else if (
      tierId === 'god' ||
      tierId === 'infinite' ||
      tierId === 'golden_crown' ||
      tierId === 'creative'
    ) {
      // Radiant +1.6u shock-crescent wave!
      events.push({ type: 'tier_finisher', attackerId: attacker.id, tierId, x: fxX, z: fxZ });
    }
  }

  // Ranged / Explosive / Trident 3rd-hit Surge / Shuriken 5-star Ricochet Fan
  const shouldFireProjectile =
    weapon.projectileCount > 0 &&
    weapon.projectileSpeed > 0 &&
    (weapon.id !== 'trident' || attackKind === 'combo_3' || isHeavyStrike);

  if (shouldFireProjectile) {
    let count = weapon.projectileCount;
    let spreadStep = count > 1 ? 0.14 : 0;
    let speedMult = 1.0;
    let aoeMult = 1.0;
    let piercing = false;
    let isPowerShot = false;
    let bouncesRemaining = 0;
    let fuseTimer: number | undefined;
    let customVy: number | undefined;

    if (weapon.id === 'bow' && isHeavyStrike) {
      // Bow Hold-Attack = Power-Shot: faster piercing arrow + heavy knockback
      speedMult = 1.45;
      piercing = true;
      isPowerShot = true;
      events.push({
        type: 'weapon_special_proc',
        fighterId: attacker.id,
        weaponId: 'bow',
        kind: 'power_shot',
        x: attacker.x,
        z: attacker.z,
      });
    } else if (weapon.id === 'crossbow' && attackKind === 'combo_3') {
      // Crossbow 3rd bolt = heavy piercing bolt
      speedMult = 1.25;
      piercing = true;
      isPowerShot = true;
    } else if (weapon.id === 'grenade') {
      if (isHeavyStrike) {
        // Hold-Attack = short-fuse airburst
        bouncesRemaining = 0;
        aoeMult = 1.25;
        customVy = 4.6;
      } else {
        // Standard Grenade: 1 crisp ground bounce + 0.55s blinking fuse!
        bouncesRemaining = 1;
        fuseTimer = 0.55;
      }
    } else if (weapon.id === 'grenade_launcher' && isHeavyStrike) {
      // Hold-Attack = Cluster Mortar high arc with wider blast
      aoeMult = 1.45;
      speedMult = 0.85;
      customVy = 9.2;
      isPowerShot = true;
    } else if (weapon.id === 'trident') {
      // Trident 3rd-hit Finisher / Heavy hurls piercing surge!
      piercing = true;
      aoeMult = 1.25;
      events.push({
        type: 'weapon_special_proc',
        fighterId: attacker.id,
        weaponId: 'trident',
        kind: 'trident_surge',
        x: attacker.x,
        z: attacker.z,
      });
    } else if (weapon.id === 'shurikens') {
      // Acer Creator: 10-Star Lightning Shuriken Storm!
      count = 10;
      if (attackKind === 'combo_2') {
        // Focused 10-star lightning stream
        spreadStep = 0.055;
      } else if (attackKind === 'combo_3') {
        // 10-star arena-ricochet lightning fan!
        spreadStep = 0.105;
        bouncesRemaining = 1;
        events.push({
          type: 'weapon_special_proc',
          fighterId: attacker.id,
          weaponId: 'shurikens',
          kind: 'shuriken_fan',
          x: attacker.x,
          z: attacker.z,
        });
      } else {
        spreadStep = 0.085;
      }
    }

    const startOffset = -((count - 1) * spreadStep) * 0.5;
    const projSpeed = weapon.projectileSpeed * speedMult;

    for (let i = 0; i < count; i += 1) {
      const angle = attacker.facingAngle + startOffset + i * spreadStep;
      const dirX = Math.sin(angle);
      const dirZ = Math.cos(angle);
      const isExplosive = weapon.archetype === 'explosive';
      const maxAge =
        weapon.id === 'shurikens'
          ? Math.max(0.1, (STORM_RADIUS - 1.1) / projSpeed)
          : Math.max(0.55, (weapon.range * (bouncesRemaining > 0 ? 1.65 : 1.0)) / projSpeed);

      projectiles.push({
        id: nextUid('proj'),
        ownerId: attacker.id,
        teamId: attacker.teamId,
        weaponId: attacker.weaponId,
        weaponTier: attacker.weaponTier,
        x: attacker.x + dirX * 1.1,
        y: 1.35,
        z: attacker.z + dirZ * 1.1,
        vx: dirX * projSpeed,
        vy: customVy ?? (isExplosive ? (weapon.id === 'grenade' ? 6.2 : 3.2) : 0),
        vz: dirZ * projSpeed,
        age: 0,
        maxAge,
        aoeRadius: weapon.aoeRadius * aoeMult,
        isExplosive,
        hitsDamage: weapon.hitsPerStrike,
        bouncesRemaining,
        fuseTimer,
        piercing,
        isPowerShot,
        isLightningShuriken: weapon.id === 'shurikens' ? true : undefined,
        boltColorHex: weapon.id === 'shurikens' ? '#ffd700' : undefined,
        hitTargetIds: piercing ? [] : undefined,
      });
    }
  }

  // Armor-Enabled OR Shadow-Warlord-Unlocked Lightning Shooting on heavy, combo_3, or parry_riposte!
  const armorLightningSpec = TIERS[attacker.armorTier].armorLightning;
  const effectiveLightning = armorLightningSpec
    ? { boltHex: armorLightningSpec.boltHex, piercing: armorLightningSpec.piercing }
    : attacker.lightningUnlocked
      ? { boltHex: '#38bdf8', piercing: true }
      : null;
  if (
    effectiveLightning &&
    attacker.armorLightningCooldown <= 0 &&
    (attackKind === 'heavy' || attackKind === 'combo_3' || attackKind === 'parry_riposte')
  ) {
    const boltAngle = attacker.facingAngle;
    attacker.armorLightningCooldown = hasZeroRecharge(attacker) ? 0 : 1.4;
    if (attacker.isPlayer && attacker.positionRank === 'admin') {
      // Peter (Admin) 3.5x Wonky Cosmic Lightning Fan: 3 vibrant bolts!
      const fanOffsets = [-0.22, 0, 0.22] as const;
      const fanColors = ['#67e8f9', '#f472b6', '#ffd700'] as const;
      for (let i = 0; i < fanOffsets.length; i += 1) {
        const ang = boltAngle + fanOffsets[i];
        const dirX = Math.sin(ang);
        const dirZ = Math.cos(ang);
        projectiles.push({
          id: nextUid('bolt'),
          ownerId: attacker.id,
          teamId: attacker.teamId,
          weaponId: attacker.weaponId,
          weaponTier: attacker.armorTier,
          x: attacker.x + dirX * 1.15,
          y: 1.38,
          z: attacker.z + dirZ * 1.15,
          vx: dirX * 34,
          vy: 0,
          vz: dirZ * 34,
          age: 0,
          maxAge: 0.56,
          aoeRadius: 0,
          isExplosive: false,
          hitsDamage: 1,
          piercing: effectiveLightning.piercing,
          isArmorLightning: true,
          boltColorHex: fanColors[i],
          hitTargetIds: effectiveLightning.piercing ? [] : undefined,
        });
      }
      events.push({
        type: 'armor_lightning',
        attackerId: attacker.id,
        armorTier: attacker.armorTier,
        x: attacker.x,
        z: attacker.z,
        angle: boltAngle,
        colorHex: '#f472b6',
      });
    } else {
      const dirX = Math.sin(boltAngle);
      const dirZ = Math.cos(boltAngle);
      projectiles.push({
        id: nextUid('bolt'),
        ownerId: attacker.id,
        teamId: attacker.teamId,
        weaponId: attacker.weaponId,
        weaponTier: attacker.armorTier,
        x: attacker.x + dirX * 1.15,
        y: 1.38,
        z: attacker.z + dirZ * 1.15,
        vx: dirX * 34,
        vy: 0,
        vz: dirZ * 34,
        age: 0,
        maxAge: 0.56,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
        piercing: effectiveLightning.piercing,
        isArmorLightning: true,
        boltColorHex: effectiveLightning.boltHex,
        hitTargetIds: effectiveLightning.piercing ? [] : undefined,
      });
      events.push({
        type: 'armor_lightning',
        attackerId: attacker.id,
        armorTier: attacker.armorTier,
        x: attacker.x,
        z: attacker.z,
        angle: boltAngle,
        colorHex: effectiveLightning.boltHex,
      });
    }
  }

  // Unlocked Fireballs (won from Boss III Shadow Storm!) on heavy, combo_3, or parry_riposte!
  if (
    attacker.fireballUnlocked &&
    attacker.fireballCooldown <= 0 &&
    (attackKind === 'heavy' || attackKind === 'combo_3' || attackKind === 'parry_riposte')
  ) {
    const fbAngle = attacker.facingAngle;
    const dirX = Math.sin(fbAngle);
    const dirZ = Math.cos(fbAngle);
    attacker.fireballCooldown = hasZeroRecharge(attacker) ? 0 : 1.6;
    projectiles.push({
      id: nextUid('fball'),
      ownerId: attacker.id,
      teamId: attacker.teamId,
      weaponId: attacker.weaponId,
      weaponTier: attacker.armorTier,
      x: attacker.x + dirX * 1.2,
      y: 1.4,
      z: attacker.z + dirZ * 1.2,
      vx: dirX * 22,
      vy: 0,
      vz: dirZ * 22,
      age: 0,
      maxAge: 0.9,
      aoeRadius: 2.5,
      isExplosive: false,
      isFireball: true,
      hitsDamage: 1,
    });
    events.push({
      type: 'boss_fireball',
      attackerId: attacker.id,
      x: attacker.x,
      z: attacker.z,
      angle: fbAngle,
    });
  }
}

export function triggerSpecialAbility(
  caster: FighterState,
  fighters: FighterState[],
  specialCasts: ActiveSpecialCast[],
  events: CombatEvent[],
  explicitTarget?: { x: number; z: number } | null,
): ActiveSpecialCast | null {
  if (!caster.alive) return null;
  if (caster.specialCooldown > 0) {
    if (caster.isPlayer) {
      events.push({
        type: 'action_feedback',
        fighterId: caster.id,
        kind: 'special_cooldown',
        message: `SPECIAL READY IN ${caster.specialCooldown.toFixed(1)}s`,
      });
    }
    return null;
  }

  const spec = SPECIAL_ABILITIES[caster.specialAbility];
  const tierScale = TIERS[caster.armorTier].cooldownScale;
  const target = findNearestEnemy(caster, fighters);

  let targetX = caster.x + Math.sin(caster.facingAngle) * Math.min(8, spec.range * 0.5);
  let targetZ = caster.z + Math.cos(caster.facingAngle) * Math.min(8, spec.range * 0.5);

  if (explicitTarget && Number.isFinite(explicitTarget.x) && Number.isFinite(explicitTarget.z)) {
    const dx = explicitTarget.x - caster.x;
    const dz = explicitTarget.z - caster.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01) {
      caster.facingAngle = Math.atan2(dx, dz);
      const clampedDist = Math.min(dist, spec.range);
      targetX = caster.x + (dx / dist) * clampedDist;
      targetZ = caster.z + (dz / dist) * clampedDist;
    }
  } else if (target) {
    const dx = target.x - caster.x;
    const dz = target.z - caster.z;
    const dist = Math.hypot(dx, dz);
    if (caster.isPlayer && dist > spec.range + 2.5) {
      events.push({
        type: 'action_feedback',
        fighterId: caster.id,
        kind: 'special_out_of_range',
        message: 'SPECIAL OUT OF RANGE — MOVE CLOSER!',
      });
      return null;
    }
    caster.facingAngle = Math.atan2(dx, dz);
    if (dist <= spec.range) {
      targetX = target.x;
      targetZ = target.z;
    } else if (dist > 0.001) {
      targetX = caster.x + (dx / dist) * spec.range;
      targetZ = caster.z + (dz / dist) * spec.range;
    }
  } else if (caster.isPlayer) {
    events.push({
      type: 'action_feedback',
      fighterId: caster.id,
      kind: 'special_out_of_range',
      message: 'NO TARGET IN SIGHT!',
    });
    return null;
  }

  const clamped = clampToArena(targetX, targetZ, ARENA_RADIUS - 1.5);
  const targetIds = fighters
    .filter((f) => {
      if (!f.alive || f.teamId === caster.teamId) return false;
      const dist = Math.hypot(f.x - clamped.x, f.z - clamped.z);
      return dist <= spec.radius + 2.5 || (target !== null && f.id === target.id);
    })
    .map((f) => f.id);

  const bossSpecialScale =
    caster.id === 'boss_shadow_inferno'
      ? 0.55
      : caster.id === 'boss_shadow_storm'
        ? 0.68
        : caster.id === 'enemy_1'
          ? 0.75
          : 1.0;
  caster.specialCooldown = hasZeroRecharge(caster)
    ? 0
    : spec.cooldown * tierScale * bossSpecialScale * (caster.bossPhase === 2 ? 0.78 : 1.0);
  setFighterAction(caster, 'casting_special', 0.55);

  const telegraphDuration = caster.zenOverdrive
    ? Math.max(0.85, spec.telegraphDuration - 0.25)
    : spec.telegraphDuration;
  const cast: ActiveSpecialCast = {
    id: nextUid('spec'),
    casterId: caster.id,
    casterName: caster.displayName,
    teamId: caster.teamId,
    abilityId: spec.id,
    counterPotion: spec.counterPotion,
    targetIds,
    originX: caster.x,
    originZ: caster.z,
    targetX: clamped.x,
    targetZ: clamped.z,
    radius: spec.radius,
    elapsed: 0,
    telegraphDuration,
    resolved: false,
    resolveVisualTimer: 0,
  };

  specialCasts.push(cast);
  events.push({
    type: 'special_telegraph',
    castId: cast.id,
    casterId: caster.id,
    casterName: caster.displayName,
    abilityId: spec.id,
    counterPotion: spec.counterPotion,
    targetIds,
    x: cast.targetX,
    z: cast.targetZ,
    radius: cast.radius,
    duration: cast.telegraphDuration,
  });

  return cast;
}

function updateAiFighter(
  ai: FighterState,
  state: MatchState,
  dt: number,
  events: CombatEvent[],
  rng: () => number,
): void {
  if (!ai.alive) return;

  // Respect airborne jump, staggered / guard_broken / heavy_windup / whiff-recovery windows!
  if (
    ai.action === 'jump' ||
    ai.action === 'staggered' ||
    ai.action === 'guard_broken' ||
    ai.heavyPending ||
    ai.whiffRecoveryTimer > 0
  ) {
    ai.guardActive = false;
    ai.vx = 0;
    ai.vz = 0;
    return;
  }

  const isHardcore1v1Rival =
    state.mode === '1v1' && !state.practiceMode && !ai.isPlayer && !ai.isAllyAcer;

  // Check if an incoming enemy special ability threatens this AI -> reactive potion check (disabled while blinded by Smoke!)
  if (!ai.activeCounterPotion && ai.smokeBlindTimer <= 0) {
    for (const cast of state.specialCasts) {
      if (cast.resolved || cast.teamId === ai.teamId) continue;
      const dist = Math.hypot(ai.x - cast.targetX, ai.z - cast.targetZ);
      if (dist <= cast.radius + 1.0 && cast.elapsed > cast.telegraphDuration * 0.45) {
        const reactChance =
          ai.id === 'boss_shadow_inferno'
            ? 0.85
            : ai.id === 'boss_shadow_gale'
              ? 0.8
              : ai.id === 'boss_shadow_storm'
                ? 0.78
              : isHardcore1v1Rival
                ? 0.84
                : ai.isBoss || ai.isAllyAcer
                  ? 0.55
                  : 0.25;
        if (rng() < reactChance * dt * 4) {
          triggerDrinkPotion(ai, cast.counterPotion, events);
          break;
        }
      }
    }
  }

  const target = findNearestEnemy(ai, state.fighters);
  if (!target) {
    ai.guardActive = false;
    ai.vx = 0;
    ai.vz = 0;
    if (ai.action === 'move') ai.action = 'idle';
    return;
  }

  const dx = target.x - ai.x;
  const dz = target.z - ai.z;
  const dist = Math.hypot(dx, dz) || 0.001;

  // Check if target is obscured by Smoke Bomb stealth or standing inside a friendly Smoke Cloud
  const targetInSmoke =
    target.smokeStealthTimer > 0 ||
    state.smokeClouds.some(
      (c) =>
        c.teamId === target.teamId &&
        Math.hypot(target.x - c.x, target.z - c.z) <= c.radius,
    );
  // While blinded by an enemy Smoke Bomb, AI suffers heavy disoriented aim scatter (±1.2 rad)
  const smokeAimScatter =
    ai.smokeBlindTimer > 0
      ? (rng() - 0.5) * 2.4
      : targetInSmoke
        ? (rng() - 0.5) * 0.72
        : 0;
  ai.facingAngle = Math.atan2(dx, dz) + smokeAimScatter;

  // Tactical AI Smoke Bomb when pressured at close range (every character has a rechargeable Smoke Bomb!)
  if (
    ai.smokeBombCooldown <= 0 &&
    dist <= 4.6 &&
    ai.hitsRemaining <= Math.ceil(ai.maxHits * (isHardcore1v1Rival ? 0.75 : 0.65)) &&
    rng() < (isHardcore1v1Rival ? 1.15 : 0.75) * dt
  ) {
    triggerSmokeBomb(ai, state, events);
    return;
  }

  const baseIq = getAiDefensiveIq(ai.armorTier, state.mode, state.tournamentRound, state.practiceMode);
  const aiIq: AiDefensiveIq =
    ai.smokeBlindTimer > 0
      ? {
          guardChance: 0,
          parryRatio: 0,
          dodgeChance: 0,
          heavyChance: 0,
        }
      : ai.id === 'boss_shadow_inferno'
        ? {
            guardChance: 0.62,
            parryRatio: 0.92,
            dodgeChance: 0.82,
            heavyChance: 0.46,
          }
        : ai.id === 'boss_shadow_storm'
          ? {
              guardChance: Math.min(0.75, baseIq.guardChance + 0.2),
              parryRatio: Math.min(0.95, baseIq.parryRatio + 0.12),
              dodgeChance: Math.min(0.88, baseIq.dodgeChance + 0.15),
              heavyChance: Math.min(0.48, baseIq.heavyChance + 0.08),
            }
          : baseIq;

  // Smart Anti-Spam AI: detect incoming enemy projectiles heading straight at this AI (disabled while blinded by Smoke!)
  if (ai.smokeBlindTimer <= 0)
  for (const proj of state.projectiles) {
    if (proj.teamId === ai.teamId) continue;
    const pdx = ai.x - proj.x;
    const pdz = ai.z - proj.z;
    const pdist = Math.hypot(pdx, pdz);
    if (pdist > 9.5 || pdist < 0.4) continue;
    const pspeed = Math.hypot(proj.vx, proj.vz) || 1;
    const pdirX = proj.vx / pspeed;
    const pdirZ = proj.vz / pspeed;
    const approach = (pdx * pdirX + pdz * pdirZ) / pdist;
    if (approach < 0.55) continue;
    const perpMiss = Math.abs(pdx * -pdirZ + pdz * pdirX);
    if (perpMiss > 2.1) continue;

    // 1. Perpendicular Side-Dash to dodge incoming projectiles cleanly (scaled by tier/mode IQ)!
    if (ai.dashCooldown <= 0 && (proj.isExplosive || rng() < aiIq.dodgeChance)) {
      const sideSign = rng() < 0.5 ? 1 : -1;
      const dodgeX = -pdirZ * sideSign;
      const dodgeZ = pdirX * sideSign;
      ai.facingAngle = Math.atan2(dodgeX, dodgeZ);
      ai.vx = dodgeX * DASH_SPEED * 0.85;
      ai.vz = dodgeZ * DASH_SPEED * 0.85;
      setFighterAction(ai, 'dash', DASH_DURATION * 0.9);
      ai.dashCooldown = isHardcore1v1Rival ? 1.15 : 2.4;
      events.push({
        type: 'dash',
        fighterId: ai.id,
        x: ai.x,
        z: ai.z,
        angle: ai.facingAngle,
      });
      return;
    }

    // 2. Raise Guard (or Perfect-Parry Deflect scaled by tier/mode IQ!) against non-explosive spam!
    if (!proj.isExplosive && ai.guardStamina >= 1 && ai.aiGuardHoldTimer <= 0) {
      ai.guardActive = true;
      ai.aiGuardHoldTimer = 0.72;
      ai.parryWindowTimer = PARRY_WINDOW_SECONDS * aiIq.parryRatio;
      ai.action = 'guard';
      ai.vx = 0;
      ai.vz = 0;
      return;
    }
    break;
  }

  // If AI is mid-dash, carry dash velocity cleanly
  if (ai.action === 'dash') {
    const nextPos = clampToArena(ai.x + ai.vx * dt, ai.z + ai.vz * dt, ARENA_RADIUS - 1.1, state.pillars);
    ai.x = nextPos.x;
    ai.z = nextPos.z;
    return;
  }

  // Smart readable AI Guard: hold guard briefly if already guarding, or raise guard reactively (scaled by tier/mode IQ)
  if (ai.aiGuardHoldTimer > 0) {
    ai.aiGuardHoldTimer = Math.max(0, ai.aiGuardHoldTimer - dt);
    if (ai.guardStamina >= 1 && ai.aiGuardHoldTimer > 0) {
      ai.guardActive = true;
      ai.action = 'guard';
      ai.vx = 0;
      ai.vz = 0;
      return;
    }
    ai.guardActive = false;
  } else if (
    ai.guardStamina >= 1 &&
    dist <= 5.2 &&
    (target.action === 'attack' || target.action === 'heavy_attack') &&
    rng() < (aiIq.guardChance + (ai.weaponId === 'sword' || ai.weaponId === 'trident' ? 0.08 : 0)) * dt * 10
  ) {
    ai.guardActive = true;
    const duelistBonus = ai.weaponId === 'sword' || ai.weaponId === 'trident' ? 0.14 : 0;
    ai.parryWindowTimer = PARRY_WINDOW_SECONDS * Math.min(0.95, aiIq.parryRatio + duelistBonus);
    ai.aiGuardHoldTimer = 0.65 + rng() * 0.45;
    ai.action = 'guard';
    ai.vx = 0;
    ai.vz = 0;
    return;
  } else {
    ai.guardActive = false;
  }

  const weapon = WEAPONS[ai.weaponId];
  const surgeMult = ai.spiritSurgeTimer > 0 ? 1.2 : 1.0;
  const lastBreathMult = ai.hitsRemaining === 1 ? 1.1 : 1.0;
  const infernoSpeedMult =
    ai.id === 'boss_shadow_inferno'
      ? ai.bossPhase === 2
        ? 1.72
        : 1.55
      : ai.id === 'boss_shadow_gale'
        ? ai.bossPhase === 2
          ? 1.48
          : 1.32
        : isHardcore1v1Rival
          ? 1.38
          : 1.0;
  const smokeStealthMult = ai.smokeStealthTimer > 0 ? 1.22 : 1.0;
  const blindSpeedMult = ai.smokeBlindTimer > 0 ? 0.65 : 1.0;
  const speed =
    (BASE_MOVE_SPEED * 0.84 + TIERS[ai.armorTier].speedBonus) *
    surgeMult *
    lastBreathMult *
    infernoSpeedMult *
    smokeStealthMult *
    blindSpeedMult;
  // Readable weapon-aware AI spacing archetypes:
  // Dagger circles/flanks close, Spear holds outer tipper sweetspot, Axe advances steadily, Ranged kites cleanly
  const preferredDist =
    ai.weaponId === 'spear'
      ? weapon.range * 0.84
      : ai.weaponId === 'dagger'
        ? Math.max(1.55, weapon.range * 0.7)
        : weapon.archetype === 'melee'
          ? Math.max(1.7, weapon.range * 0.78)
          : Math.min(12, weapon.range * 0.58);

  const dirX = dx / dist;
  const dirZ = dz / dist;
  // Dynamic zig-zag weave when closing on ranged opponents so AI never walks straight into 10 shots!
  const targetIsRanged = WEAPONS[target.weaponId].archetype !== 'melee';
  const baseSign = ai.id.charCodeAt(ai.id.length - 1) % 2 === 0 ? 1 : -1;
  const strafeSign = targetIsRanged
    ? Math.sin(state.elapsedTime * 1.9 + baseSign) >= 0
      ? 1
      : -1
    : baseSign;
  const strafeX = -dirZ * strafeSign;
  const strafeZ = dirX * strafeSign;

  // Contest the center-ring Spirit Orb when active and nearby!
  if (state.spiritOrb.active) {
    const odx = state.spiritOrb.x - ai.x;
    const odz = state.spiritOrb.z - ai.z;
    const odist = Math.hypot(odx, odz);
    if (odist > 0.2 && odist <= 8.5 && dist > 3.2) {
      ai.vx = (odx / odist) * speed;
      ai.vz = (odz / odist) * speed;
      const nextPos = clampToArena(ai.x + ai.vx * dt, ai.z + ai.vz * dt);
      ai.x = nextPos.x;
      ai.z = nextPos.z;
      ai.facingAngle = Math.atan2(odx, odz);
      if (ai.actionTimer <= 0) ai.action = 'move';
      return;
    }
  }

  // Boss IV (Shadow Inferno): Rechargeable Parabolic Jump Slam (3.5u..16u range)!
  if (
    ai.id === 'boss_shadow_inferno' &&
    (ai.jumpCooldown ?? 0) <= 0 &&
    dist >= 3.5 &&
    dist <= 16
  ) {
    const landing = clampToArena(target.x, target.z, ARENA_RADIUS - 1.5, state.pillars);
    ai.jumpOriginX = ai.x;
    ai.jumpOriginZ = ai.z;
    ai.jumpTargetX = landing.x;
    ai.jumpTargetZ = landing.z;
    ai.jumpY = 0.01;
    ai.jumpCooldown = ai.bossPhase === 2 ? 2.4 : 3.6;
    ai.vx = 0;
    ai.vz = 0;
    setFighterAction(ai, 'jump', BOSS_JUMP_DURATION);
    events.push({
      type: 'boss_jump_launch',
      fighterId: ai.id,
      x: ai.x,
      z: ai.z,
      targetX: landing.x,
      targetZ: landing.z,
    });
    return;
  }

  // Boss V (Shadow Gale): Tactical Aerial Jump Shot Launch! Leaps to a ~7.5u vantage point and fires mid-air Wind Blasts at apex!
  if (
    ai.id === 'boss_shadow_gale' &&
    (ai.jumpCooldown ?? 0) <= 0 &&
    dist >= 2.5 &&
    dist <= 18
  ) {
    const awayAngle = Math.atan2(ai.x - target.x, ai.z - target.z);
    const flankOffset = rng() < 0.5 ? 0.65 : -0.65;
    const vantageAngle = awayAngle + flankOffset;
    const vantage = clampToArena(
      target.x + Math.sin(vantageAngle) * 7.5,
      target.z + Math.cos(vantageAngle) * 7.5,
      ARENA_RADIUS - 1.8,
      state.pillars,
    );
    ai.jumpOriginX = ai.x;
    ai.jumpOriginZ = ai.z;
    ai.jumpTargetX = vantage.x;
    ai.jumpTargetZ = vantage.z;
    ai.jumpY = 0.01;
    ai.jumpShotFired = false;
    ai.jumpCooldown = ai.bossPhase === 2 ? 2.6 : 3.8;
    ai.facingAngle = Math.atan2(target.x - vantage.x, target.z - vantage.z);
    ai.vx = 0;
    ai.vz = 0;
    setFighterAction(ai, 'jump', BOSS_JUMP_DURATION);
    events.push({
      type: 'boss_jump_launch',
      fighterId: ai.id,
      x: ai.x,
      z: ai.z,
      targetX: vantage.x,
      targetZ: vantage.z,
    });
    return;
  }

  // Boss IV (Shadow Inferno): Aggressive rush-down/flank dashes (1.6s CD Phase 1, 1.15s CD Phase 2)!
  if (
    ai.id === 'boss_shadow_inferno' &&
    ai.dashCooldown <= 0 &&
    dist > 3.6 &&
    dist < 14 &&
    rng() < (ai.bossPhase === 2 ? 1.35 : 0.9) * dt
  ) {
    const dashDirX = dirX * 0.78 + strafeX * 0.62;
    const dashDirZ = dirZ * 0.78 + strafeZ * 0.62;
    const dMag = Math.hypot(dashDirX, dashDirZ) || 1;
    ai.facingAngle = Math.atan2(dashDirX, dashDirZ);
    ai.vx = (dashDirX / dMag) * DASH_SPEED * 1.1;
    ai.vz = (dashDirZ / dMag) * DASH_SPEED * 1.1;
    setFighterAction(ai, 'dash', DASH_DURATION * 0.9);
    ai.dashCooldown = ai.bossPhase === 2 ? 0.95 : 1.3;
    events.push({
      type: 'dash',
      fighterId: ai.id,
      x: ai.x,
      z: ai.z,
      angle: ai.facingAngle,
    });
    return;
  }

  // Hardcore 1v1 Duelist aggressive flank/gap-closing dash (1.15s CD, 1.08x speed)
  if (
    isHardcore1v1Rival &&
    ai.dashCooldown <= 0 &&
    dist > 3.6 &&
    dist < 11.5 &&
    rng() < 1.25 * dt
  ) {
    const dashDirX = dirX * 0.72 + strafeX * 0.69;
    const dashDirZ = dirZ * 0.72 + strafeZ * 0.69;
    const dMag = Math.hypot(dashDirX, dashDirZ) || 1;
    ai.facingAngle = Math.atan2(dashDirX, dashDirZ);
    ai.vx = (dashDirX / dMag) * DASH_SPEED * 1.08;
    ai.vz = (dashDirZ / dMag) * DASH_SPEED * 1.08;
    setFighterAction(ai, 'dash', DASH_DURATION * 0.9);
    ai.dashCooldown = 1.15;
    events.push({
      type: 'dash',
      fighterId: ai.id,
      x: ai.x,
      z: ai.z,
      angle: ai.facingAngle,
    });
    return;
  }

  // Shadow King Phase 2 fake-out dash right before Heavy Trident strikes!
  if (ai.isBoss && ai.bossPhase === 2 && ai.dashCooldown <= 0 && dist > 3.2 && dist < 8.0 && rng() < 0.45 * dt) {
    const dashDirX = (dirX * 0.55 + strafeX * 0.83);
    const dashDirZ = (dirZ * 0.55 + strafeZ * 0.83);
    const dMag = Math.hypot(dashDirX, dashDirZ) || 1;
    ai.facingAngle = Math.atan2(dashDirX, dashDirZ);
    ai.vx = (dashDirX / dMag) * DASH_SPEED * 0.85;
    ai.vz = (dashDirZ / dMag) * DASH_SPEED * 0.85;
    setFighterAction(ai, 'dash', DASH_DURATION * 0.9);
    ai.dashCooldown = 3.2;
    events.push({
      type: 'dash',
      fighterId: ai.id,
      x: ai.x,
      z: ai.z,
      angle: ai.facingAngle,
    });
    return;
  }

  let moveX = 0;
  let moveZ = 0;

  const daggerOrbit = ai.weaponId === 'dagger' ? 0.82 : 0.48;
  if (dist > preferredDist + 0.8) {
    // Aggressive diagonal rush-down weave when closing on a ranged turret player!
    const weave = targetIsRanged ? 0.62 : ai.weaponId === 'dagger' ? 0.5 : 0.25;
    moveX = dirX * 0.9 + strafeX * weave;
    moveZ = dirZ * 0.9 + strafeZ * weave;
  } else if (dist < preferredDist - 1.2 && (weapon.archetype !== 'melee' || ai.weaponId === 'spear')) {
    // Marksman/Demoman pillar-hugging peek-and-kite bias toward nearest active cover pillar!
    let coverBiasX = 0;
    let coverBiasZ = 0;
    if (weapon.archetype !== 'melee' && state.pillars.length > 0) {
      let nearPillar = state.pillars[0];
      let bestDist = Math.hypot(ai.x - nearPillar.x, ai.z - nearPillar.z);
      for (let pi = 1; pi < state.pillars.length; pi += 1) {
        const d = Math.hypot(ai.x - state.pillars[pi].x, ai.z - state.pillars[pi].z);
        if (d < bestDist) {
          bestDist = d;
          nearPillar = state.pillars[pi];
        }
      }
      const pcx = nearPillar.x - ai.x;
      const pcz = nearPillar.z - ai.z;
      const pcd = Math.hypot(pcx, pcz);
      if (pcd > 2.2 && pcd < 12) {
        coverBiasX = (pcx / pcd) * 0.42;
        coverBiasZ = (pcz / pcd) * 0.42;
      }
    }
    moveX = -dirX * 0.65 + strafeX * 0.45 + coverBiasX;
    moveZ = -dirZ * 0.65 + strafeZ * 0.45 + coverBiasZ;
  } else {
    moveX = strafeX * daggerOrbit;
    moveZ = strafeZ * daggerOrbit;
  }

  const moveMag = Math.hypot(moveX, moveZ);
  if (moveMag > 0.01) {
    ai.vx = (moveX / moveMag) * speed;
    ai.vz = (moveZ / moveMag) * speed;
    const nextPos = clampToArena(ai.x + ai.vx * dt, ai.z + ai.vz * dt);
    ai.x = nextPos.x;
    ai.z = nextPos.z;
    if (ai.actionTimer <= 0) ai.action = 'move';
  }

  // Trigger special ability periodically when in range (Shadow King Phase 2 cycles all 3 specials!)
  const spec = SPECIAL_ABILITIES[ai.specialAbility];
  const specialRate = ai.bossPhase === 2 ? 1.25 : 0.75;
  if (ai.specialCooldown <= 0 && dist <= spec.range * 0.9 && state.elapsedTime > 3.5) {
    if (rng() < specialRate * dt) {
      triggerSpecialAbility(ai, state.fighters, state.specialCasts, events);
      if (ai.isBoss && ai.bossPhase === 2) {
        const nextIdx = ((ai.bossSpecialCycleIndex ?? 0) + 1) % SPECIAL_ABILITY_ORDER.length;
        ai.bossSpecialCycleIndex = nextIdx;
        ai.specialAbility = SPECIAL_ABILITY_ORDER[nextIdx];
      }
      return;
    }
  }

  // Shadow King / Warlord / Storm / Inferno Phase 2: Expanding Shadow Shockwave Ring (players cleanly Dash through with i-frames!)
  if (ai.isBoss && ai.bossPhase === 2 && (ai.bossRingCooldown ?? 0) <= 0 && dist <= 13.5) {
    const isInferno = ai.id === 'boss_shadow_inferno';
    const isStorm = ai.id === 'boss_shadow_storm';
    ai.bossRingCooldown = isInferno ? 4.2 : isStorm ? 5.0 : BOSS_RING_COOLDOWN;
    setFighterAction(ai, 'casting_special', 0.45);
    const ring: ActiveBossRing = {
      id: nextUid('ring'),
      casterId: ai.id,
      teamId: ai.teamId,
      x: ai.x,
      z: ai.z,
      radius: 1.2,
      maxRadius: BOSS_RING_MAX_RADIUS,
      speed: isInferno ? 14.5 : isStorm ? 13.5 : BOSS_RING_SPEED,
      hitFighterIds: [],
    };
    state.bossRings.push(ring);
    events.push({
      type: 'boss_ring',
      id: ring.id,
      casterId: ai.id,
      x: ring.x,
      z: ring.z,
      maxRadius: ring.maxRadius,
    });
    return;
  }

  // 5 Weapon-Driven AI Archetypes:
  // - Assassin (dagger): frequent flank-dashes into Shadow-Step Dash-Strike!
  if (ai.weaponId === 'dagger' && ai.dashCooldown <= 0 && dist >= 2.6 && dist <= 6.0 && rng() < 0.85 * dt) {
    ai.dashCooldown = 2.6;
    executeAttack(ai, state.fighters, state.projectiles, events, state, false, 'dash_strike');
    return;
  }
  // - Lancer (spear): back-dashes when rushed inside 2.4u to preserve tipper spacing!
  if (ai.weaponId === 'spear' && ai.dashCooldown <= 0 && dist < 2.4 && rng() < 2.5 * dt) {
    const backX = -dirX;
    const backZ = -dirZ;
    ai.facingAngle = Math.atan2(dx, dz);
    ai.vx = backX * DASH_SPEED * 0.8;
    ai.vz = backZ * DASH_SPEED * 0.8;
    setFighterAction(ai, 'dash', DASH_DURATION * 0.85);
    ai.dashCooldown = 2.8;
    events.push({ type: 'dash', fighterId: ai.id, x: ai.x, z: ai.z, angle: Math.atan2(backX, backZ) });
    return;
  }

  // Boss V (Shadow Gale): Swirling Wind Blasts — 3-way fan (Phase 1) / 5-way fan (Phase 2)!
  if (ai.id === 'boss_shadow_gale' && ai.attackCooldown <= 0 && dist <= 22) {
    ai.attackCooldown = ai.bossPhase === 2 ? 0.58 : 0.78;
    setFighterAction(ai, 'attack', 0.28);
    const fanOffsets = ai.bossPhase === 2 ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
    const spread = 0.16;
    const windSpeed = ai.bossPhase === 2 ? 28 : 24;
    for (const offset of fanOffsets) {
      const ang = ai.facingAngle + offset * spread;
      state.projectiles.push({
        id: nextUid('gwind'),
        ownerId: ai.id,
        teamId: ai.teamId,
        weaponId: 'bow',
        weaponTier: 'shadow_king',
        x: ai.x + Math.sin(ang) * 1.15,
        y: 1.38,
        z: ai.z + Math.cos(ang) * 1.15,
        vx: Math.sin(ang) * windSpeed,
        vy: 0,
        vz: Math.cos(ang) * windSpeed,
        age: 0,
        maxAge: 0.95,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
        isWindBlast: true,
        boltColorHex: '#5eead4',
      });
    }
    events.push({
      type: 'attack',
      attackerId: ai.id,
      weaponId: 'bow',
      archetype: 'ranged',
      attackKind: 'combo_1',
      comboStep: 0,
      flowCount: ai.flowCount,
      x: ai.x,
      z: ai.z,
      angle: ai.facingAngle,
    });
    return;
  }

  // Boss IV (Shadow Inferno): Brutal Fireballs — 2-Fireball Twin Volley (Phase 1) & 5-Fireball Inferno Fan (Phase 2)!
  if (ai.id === 'boss_shadow_inferno' && ai.attackCooldown <= 0 && dist > 4.0 && dist <= 20) {
    const shootFireball = ai.bossPhase === 2 ? rng() < 0.78 : rng() < 0.62;
    if (shootFireball) {
      ai.attackCooldown = ai.bossPhase === 2 ? 0.52 : 0.72;
      setFighterAction(ai, 'attack', 0.28);
      const fanOffsets = ai.bossPhase === 2 ? [-2, -1, 0, 1, 2] : [-0.5, 0.5];
      const spread = ai.bossPhase === 2 ? 0.16 : 0.18;
      const fbSpeed = ai.bossPhase === 2 ? 29 : 27;
      for (const offset of fanOffsets) {
        const ang = ai.facingAngle + offset * spread;
        state.projectiles.push({
          id: nextUid('ifball'),
          ownerId: ai.id,
          teamId: ai.teamId,
          weaponId: 'sword',
          weaponTier: 'shadow_king',
          x: ai.x + Math.sin(ang) * 1.25,
          y: 1.4,
          z: ai.z + Math.cos(ang) * 1.25,
          vx: Math.sin(ang) * fbSpeed,
          vy: 0,
          vz: Math.cos(ang) * fbSpeed,
          age: 0,
          maxAge: 1.0,
          aoeRadius: 2.5,
          isExplosive: false,
          isFireball: true,
          hitsDamage: 1,
        });
      }
      events.push({
        type: 'boss_fireball',
        attackerId: ai.id,
        x: ai.x,
        z: ai.z,
        angle: ai.facingAngle,
      });
      return;
    }
  }

  // Boss III (Shadow Storm): 2x Combat Pressure — 2-Bolt Piercing Lightning Volley in Phase 1, 5-Bolt Storm Fan in Phase 2!
  if (ai.id === 'boss_shadow_storm' && ai.attackCooldown <= 0 && dist <= 20) {
    const shootLightning = ai.bossPhase === 2 ? rng() < 0.72 : rng() < 0.56;
    if (shootLightning) {
      ai.attackCooldown = ai.bossPhase === 2 ? 0.52 : 0.65;
      setFighterAction(ai, 'attack', 0.34);
      const fanOffsets = ai.bossPhase === 2 ? [-2, -1, 0, 1, 2] : [-0.5, 0.5];
      const spread = ai.bossPhase === 2 ? 0.14 : 0.16;
      for (const offset of fanOffsets) {
        const ang = ai.facingAngle + offset * spread;
        state.projectiles.push({
          id: nextUid('sbolt'),
          ownerId: ai.id,
          teamId: ai.teamId,
          weaponId: 'crossbow',
          weaponTier: 'shadow_king',
          x: ai.x + Math.sin(ang) * 1.2,
          y: 1.38,
          z: ai.z + Math.cos(ang) * 1.2,
          vx: Math.sin(ang) * 34,
          vy: 0,
          vz: Math.cos(ang) * 34,
          age: 0,
          maxAge: 0.68,
          aoeRadius: 0,
          isExplosive: false,
          piercing: true,
          isArmorLightning: true,
          boltColorHex: '#38bdf8',
          hitTargetIds: [],
          hitsDamage: 1,
        });
      }
      events.push({
        type: 'armor_lightning',
        attackerId: ai.id,
        armorTier: 'shadow_king',
        x: ai.x,
        z: ai.z,
        angle: ai.facingAngle,
        colorHex: '#38bdf8',
      });
      return;
    }
  }

  // Boss II (Shadow Warlord): Mid/Long range (> 4.5u) fires Shadow Bow arrows & blazing Fireballs (3-Fireball Fan in Phase 2!)
  if (ai.id === 'boss_shadow_warlord' && ai.attackCooldown <= 0 && dist > 4.5 && dist <= 19) {
    const shootFireball = ai.bossPhase === 2 ? rng() < 0.62 : rng() < 0.48;
    if (shootFireball) {
      ai.attackCooldown = ai.bossPhase === 2 ? 0.92 : 1.15;
      setFighterAction(ai, 'attack', 0.34);
      const fanIndices = ai.bossPhase === 2 ? [-1, 0, 1] : [0];
      for (const idx of fanIndices) {
        const ang = ai.facingAngle + idx * 0.24;
        state.projectiles.push({
          id: nextUid('fball'),
          ownerId: ai.id,
          teamId: ai.teamId,
          weaponId: 'bow',
          weaponTier: 'shadow_king',
          x: ai.x + Math.sin(ang) * 1.25,
          y: 1.4,
          z: ai.z + Math.cos(ang) * 1.25,
          vx: Math.sin(ang) * 20,
          vy: 0,
          vz: Math.cos(ang) * 20,
          age: 0,
          maxAge: 1.05,
          aoeRadius: 2.5,
          isExplosive: false,
          isFireball: true,
          hitsDamage: 1,
        });
      }
      events.push({
        type: 'boss_fireball',
        attackerId: ai.id,
        x: ai.x,
        z: ai.z,
        angle: ai.facingAngle,
      });
      return;
    }

    // Fast Shadow Bow arrow volley
    ai.attackCooldown = ai.bossPhase === 2 ? 0.72 : 0.92;
    setFighterAction(ai, 'attack', 0.28);
    const ang = ai.facingAngle;
    state.projectiles.push({
      id: nextUid('sarrow'),
      ownerId: ai.id,
      teamId: ai.teamId,
      weaponId: 'bow',
      weaponTier: 'shadow_king',
      x: ai.x + Math.sin(ang) * 1.15,
      y: 1.38,
      z: ai.z + Math.cos(ang) * 1.15,
      vx: Math.sin(ang) * 26,
      vy: 0,
      vz: Math.cos(ang) * 26,
      age: 0,
      maxAge: 0.9,
      aoeRadius: 0,
      isExplosive: false,
      hitsDamage: 1,
    });
    events.push({
      type: 'attack',
      attackerId: ai.id,
      weaponId: 'bow',
      archetype: 'ranged',
      attackKind: 'combo_1',
      comboStep: 0,
      flowCount: ai.flowCount,
      x: ai.x,
      z: ai.z,
      angle: ang,
    });
    return;
  }

  // Shadow King Phase 2: 3-Way Trident Storm Fan (deflectable via Perfect Parry!)
  if (
    ai.isBoss &&
    ai.weaponId === 'trident' &&
    ai.bossPhase === 2 &&
    ai.attackCooldown <= 0 &&
    dist > 3.8 &&
    dist <= 15 &&
    rng() < 0.35
  ) {
    ai.attackCooldown = 1.05;
    setFighterAction(ai, 'attack', 0.34);
    for (let i = -1; i <= 1; i += 1) {
      const ang = ai.facingAngle + i * 0.22;
      const pvx = Math.sin(ang) * 24;
      const pvz = Math.cos(ang) * 24;
      state.projectiles.push({
        id: nextUid('proj'),
        ownerId: ai.id,
        teamId: ai.teamId,
        weaponId: 'trident',
        weaponTier: 'shadow_king',
        x: ai.x + Math.sin(ang) * 1.2,
        y: 1.35,
        z: ai.z + Math.cos(ang) * 1.2,
        vx: pvx,
        vy: 0,
        vz: pvz,
        age: 0,
        maxAge: 0.9,
        aoeRadius: 0,
        isExplosive: false,
        hitsDamage: 1,
      });
    }
    events.push({
      type: 'attack',
      attackerId: ai.id,
      weaponId: 'trident',
      archetype: 'ranged',
      attackKind: 'combo_3',
      comboStep: 2,
      flowCount: ai.flowCount,
      x: ai.x,
      z: ai.z,
      angle: ai.facingAngle,
    });
    return;
  }

  // Trigger primary weapon attack or telegraphed Heavy Guard-Break when in range (scaled by tier/mode IQ)
  if (ai.attackCooldown <= 0 && dist <= weapon.range + 0.45) {
    const heavyChance = Math.min(
      0.48,
      aiIq.heavyChance + (ai.weaponId === 'axe' ? 0.14 : ai.bossPhase === 2 ? 0.1 : 0),
    );
    const wantsHeavy =
      (weapon.archetype === 'melee' || ai.isBoss) &&
      dist <= 4.2 &&
      (target.guardActive ? rng() < 0.6 : rng() < heavyChance);
    if (wantsHeavy) {
      startHeavyWindup(ai, events);
    } else {
      executeAttack(ai, state.fighters, state.projectiles, events, state, false);
    }
  }
}

function stepProjectiles(state: MatchState, dt: number, events: CombatEvent[]): void {
  const remaining: ProjectileState[] = [];

  for (const proj of state.projectiles) {
    proj.age += dt;
    proj.x += proj.vx * dt;
    proj.z += proj.vz * dt;
    if (proj.isExplosive) {
      proj.vy -= 14.5 * dt;
      proj.y += proj.vy * dt;
    }

    // Grenade 1 crisp ground bounce + 0.55s blinking fuse!
    if (proj.isExplosive && proj.y <= 0.15 && (proj.bouncesRemaining ?? 0) > 0) {
      proj.y = 0.16;
      proj.bouncesRemaining = (proj.bouncesRemaining ?? 1) - 1;
      proj.vy = Math.abs(proj.vy) * 0.48 + 2.4;
      proj.vx *= 0.62;
      proj.vz *= 0.62;
      events.push({
        type: 'projectile_bounce',
        projectileId: proj.id,
        weaponId: proj.weaponId,
        x: proj.x,
        z: proj.z,
      });
    }

    // Tick grenade fuse once it has bounced
    let fuseDetonated = false;
    if (proj.isExplosive && (proj.bouncesRemaining ?? 0) === 0 && typeof proj.fuseTimer === 'number') {
      proj.fuseTimer -= dt;
      if (proj.fuseTimer <= 0) {
        fuseDetonated = true;
      }
    }

    // Shuriken 5-star Ricochet Fan: 1 bounce off the arena perimeter!
    const radialDist = Math.hypot(proj.x, proj.z);
    if (!proj.isExplosive && radialDist >= state.arenaRadius - 0.5 && (proj.bouncesRemaining ?? 0) > 0) {
      proj.bouncesRemaining = (proj.bouncesRemaining ?? 1) - 1;
      const nx = proj.x / Math.max(0.001, radialDist);
      const nz = proj.z / Math.max(0.001, radialDist);
      const dot = proj.vx * nx + proj.vz * nz;
      if (dot > 0) {
        proj.vx -= 2 * dot * nx;
        proj.vz -= 2 * dot * nz;
      }
      proj.x = nx * (state.arenaRadius - 0.65);
      proj.z = nz * (state.arenaRadius - 0.65);
      events.push({
        type: 'projectile_bounce',
        projectileId: proj.id,
        weaponId: proj.weaponId,
        x: proj.x,
        z: proj.z,
      });
    }

    // Mid-Arena Cover Pillars physically block projectiles (with stone-spark impact or grenade blast!)
    let hitPillar = false;
    for (const pillar of state.pillars) {
      const pdx = proj.x - pillar.x;
      const pdz = proj.z - pillar.z;
      const hitRad = pillar.radius + 0.25;
      if (pdx * pdx + pdz * pdz <= hitRad * hitRad) {
        hitPillar = true;
        events.push({
          type: 'pillar_impact',
          x: proj.x,
          z: proj.z,
          weaponId: proj.weaponId,
        });
        break;
      }
    }
    if (hitPillar) {
      if (proj.isExplosive || proj.isFireball) {
        const blastRadius = Math.max(proj.aoeRadius, 1.4);
        events.push({
          type: 'explosion',
          ownerId: proj.ownerId,
          weaponId: proj.weaponId,
          x: proj.x,
          z: proj.z,
          radius: blastRadius,
        });
        for (const fighter of state.fighters) {
          if (!fighter.alive || fighter.teamId === proj.teamId) continue;
          const dist = Math.hypot(fighter.x - proj.x, fighter.z - proj.z);
          if (dist <= blastRadius) {
            applyHitsToFighter(
              fighter,
              proj.hitsDamage,
              proj.ownerId,
              proj.weaponId,
              state.fighters,
              events,
              state,
              proj.x,
              proj.z,
              false,
              Boolean(proj.isPowerShot),
            );
          }
        }
      }
      continue;
    }

    let hitSomething = false;
    let directHitTarget: FighterState | null = null;

    for (const fighter of state.fighters) {
      if (!fighter.alive || fighter.teamId === proj.teamId) continue;
      if ((fighter.jumpY ?? 0) > 1.8) continue;
      if (proj.hitTargetIds?.includes(fighter.id)) continue;
      const dist = Math.hypot(fighter.x - proj.x, fighter.z - proj.z);
      if (dist <= FIGHTER_HIT_RADIUS + 0.35) {
        hitSomething = true;
        directHitTarget = fighter;
        break;
      }
    }

    // Perfect-Parry Projectile Deflect-Back! (Zero new buttons — uses existing 240ms Guard/Parry window; Storm Shurikens bypass Guard/Parry!)
    if (
      hitSomething &&
      directHitTarget &&
      !proj.isExplosive &&
      !proj.isLightningShuriken &&
      directHitTarget.guardActive &&
      directHitTarget.parryWindowTimer > 0
    ) {
      const origOwnerId = proj.ownerId;
      const origShooter = state.fighters.find((f) => f.id === origOwnerId && f.alive);
      const speed = Math.hypot(proj.vx, proj.vz) * 1.35;
      if (origShooter) {
        const rdx = origShooter.x - proj.x;
        const rdz = origShooter.z - proj.z;
        const rdist = Math.hypot(rdx, rdz) || 1;
        proj.vx = (rdx / rdist) * speed;
        proj.vz = (rdz / rdist) * speed;
      } else {
        proj.vx = -proj.vx * 1.35;
        proj.vz = -proj.vz * 1.35;
      }
      proj.ownerId = directHitTarget.id;
      proj.teamId = directHitTarget.teamId;
      proj.age = 0;
      proj.maxAge = Math.max(proj.maxAge, 1.2);
      if (proj.hitTargetIds) proj.hitTargetIds = [];

      directHitTarget.parryWindowTimer = 0;
      setFighterAction(directHitTarget, 'parry_flash', 0.24);
      const specCd = SPECIAL_ABILITIES[directHitTarget.specialAbility].cooldown;
      directHitTarget.specialCooldown = Math.max(0, directHitTarget.specialCooldown - specCd * 0.35);
      bumpFlow(directHitTarget, 1, events, state);
      if (directHitTarget.isPlayer) {
        state.combatStats.parries += 1;
      }
      state.hitstopTimer = Math.max(state.hitstopTimer, 0.075);
      state.hitstopActive = true;
      events.push({
        type: 'projectile_deflect',
        defenderId: directHitTarget.id,
        attackerId: origOwnerId,
        weaponId: proj.weaponId,
        x: directHitTarget.x,
        z: directHitTarget.z,
      });
      remaining.push(proj);
      continue;
    }

    const outOfBounds = Math.hypot(proj.x, proj.z) > state.arenaRadius + 1;
    const hitGround =
      proj.isExplosive && proj.y <= 0.15 && (proj.bouncesRemaining ?? 0) <= 0 && proj.fuseTimer == null;
    const expired = proj.age >= proj.maxAge;

    if (hitSomething || hitGround || fuseDetonated || (expired && (proj.isExplosive || proj.isFireball))) {
      if (proj.isExplosive || proj.isFireball || (proj.aoeRadius > 0 && !proj.piercing)) {
        const blastRadius = Math.max(proj.aoeRadius, 1.4);
        if (proj.isExplosive || proj.isFireball) {
          events.push({
            type: 'explosion',
            ownerId: proj.ownerId,
            weaponId: proj.weaponId,
            x: proj.x,
            z: proj.z,
            radius: blastRadius,
          });
        }
        for (const fighter of state.fighters) {
          if (!fighter.alive || fighter.teamId === proj.teamId) continue;
          const dist = Math.hypot(fighter.x - proj.x, fighter.z - proj.z);
          if (dist <= blastRadius) {
            applyHitsToFighter(
              fighter,
              proj.hitsDamage,
              proj.ownerId,
              proj.weaponId,
              state.fighters,
              events,
              state,
              proj.x,
              proj.z,
              false,
              Boolean(proj.isPowerShot),
            );
          }
        }
        continue;
      } else if (directHitTarget) {
        const hpBefore = directHitTarget.hitsRemaining;
        const impactX = directHitTarget.x;
        const impactZ = directHitTarget.z;
        const strikeHits = proj.isLightningShuriken
          ? Math.max(proj.hitsDamage, directHitTarget.hitsRemaining, directHitTarget.maxHits)
          : proj.hitsDamage;
        applyHitsToFighter(
          directHitTarget,
          strikeHits,
          proj.ownerId,
          proj.weaponId,
          state.fighters,
          events,
          state,
          proj.x,
          proj.z,
          false,
          Boolean(proj.isPowerShot),
          Boolean(proj.isLightningShuriken),
        );
        if (proj.isLightningShuriken) {
          const caster = state.fighters.find((f) => f.id === proj.ownerId);
          // 3.0u outward Storm knockback + 0.65s staggered shock if still alive (e.g. Sparring Dojo reset)
          if (directHitTarget.alive) {
            const sx = caster?.x ?? proj.x;
            const sz = caster?.z ?? proj.z;
            const kdx = directHitTarget.x - sx;
            const kdz = directHitTarget.z - sz;
            const kdist = Math.hypot(kdx, kdz);
            const nx = kdist > 0.001 ? kdx / kdist : 0;
            const nz = kdist > 0.001 ? kdz / kdist : -1;
            const pushed = clampToArena(
              directHitTarget.x + nx * 3.0,
              directHitTarget.z + nz * 3.0,
              ARENA_RADIUS - 1.1,
              state.pillars,
            );
            directHitTarget.x = pushed.x;
            directHitTarget.z = pushed.z;
            setFighterAction(directHitTarget, 'staggered', 0.65);
          }
          events.push({
            type: 'storm_cast',
            casterId: proj.ownerId,
            casterName: caster?.displayName ?? 'Acer',
            x: impactX,
            z: impactZ,
            radius: 5.5,
            boltTargets: [{ x: impactX, z: impactZ }],
          });
        } else if (directHitTarget.alive && directHitTarget.hitsRemaining < hpBefore && proj.isWindBlast) {
          // Shadow Gale Wind Blast: strong gale knockback (2.6u ground / 2.8u Jump Shot) + 0.35s staggered gust!
          const pspeed = Math.hypot(proj.vx, proj.vz) || 1;
          const kbDist = proj.hitsDamage >= 2 ? 2.8 : 2.6;
          const pushed = clampToArena(
            directHitTarget.x + (proj.vx / pspeed) * kbDist,
            directHitTarget.z + (proj.vz / pspeed) * kbDist,
            ARENA_RADIUS - 1.1,
            state.pillars,
          );
          directHitTarget.x = pushed.x;
          directHitTarget.z = pushed.z;
          setFighterAction(directHitTarget, 'staggered', 0.35);
        } else if (directHitTarget.alive && directHitTarget.hitsRemaining < hpBefore && proj.isArmorLightning) {
          // Armor Lightning Bolt shock (0.45s) on surviving unguarded hits!
          setFighterAction(directHitTarget, 'staggered', 0.45);
        }
        if (proj.piercing) {
          proj.hitTargetIds?.push(directHitTarget.id);
          if (!expired && !outOfBounds) {
            remaining.push(proj);
          }
          continue;
        }
        continue;
      }
      continue;
    }

    if (!expired && !outOfBounds) {
      remaining.push(proj);
    }
  }

  state.projectiles = remaining;
}

function stepSpecialCasts(state: MatchState, dt: number, events: CombatEvent[]): void {
  const active: ActiveSpecialCast[] = [];
  let incomingAlert: IncomingSpecialAlert | null = null;
  const player = state.fighters.find((f) => f.isPlayer);

  for (const cast of state.specialCasts) {
    if (!cast.resolved) {
      cast.elapsed += dt;

      // Air Burn Skyfire Vortex: during final 0.55s of telegraph, pulls enemies within radius + 2.5u inward at 4.2 u/s!
      if (
        cast.abilityId === 'air_burn' &&
        cast.telegraphDuration - cast.elapsed <= AIR_BURN_PULL_WINDOW &&
        cast.elapsed < cast.telegraphDuration
      ) {
        for (const defender of state.fighters) {
          if (!defender.alive || defender.teamId === cast.teamId) continue;
          const vdx = cast.targetX - defender.x;
          const vdz = cast.targetZ - defender.z;
          const vdist = Math.hypot(vdx, vdz);
          if (vdist > 0.6 && vdist <= cast.radius + 2.5) {
            const pullStep = Math.min(vdist - 0.5, AIR_BURN_PULL_SPEED * dt);
            const pulled = clampToArena(
              defender.x + (vdx / vdist) * pullStep,
              defender.z + (vdz / vdist) * pullStep,
            );
            defender.x = pulled.x;
            defender.z = pulled.z;
          }
        }
      }

      if (cast.elapsed >= cast.telegraphDuration) {
        cast.resolved = true;
        cast.resolveVisualTimer = 1.1;

        const spec = SPECIAL_ABILITIES[cast.abilityId];
        events.push({
          type: 'special_resolve',
          castId: cast.id,
          casterId: cast.casterId,
          abilityId: cast.abilityId,
          x: cast.targetX,
          z: cast.targetZ,
          radius: cast.radius,
        });

        // Lava Rise spawns a 3.5s lingering molten hazard zone after resolving!
        if (cast.abilityId === 'lava_rise') {
          state.hazardZones.push({
            id: nextUid('haz'),
            ownerId: cast.casterId,
            teamId: cast.teamId,
            abilityId: 'lava_rise',
            x: cast.targetX,
            z: cast.targetZ,
            radius: cast.radius * 0.85,
            remaining: LAVA_HAZARD_DURATION,
            maxDuration: LAVA_HAZARD_DURATION,
            pulseCooldown: 0.35,
          });
        }

        const caster = state.fighters.find((f) => f.id === cast.casterId);
        const casterWeapon = caster?.weaponId ?? 'sword';
        const beamEnd = cast.abilityId === 'gold_shot' ? getGoldShotBeamEnd(cast) : null;

        for (const defender of state.fighters) {
          if (!defender.alive || defender.teamId === cast.teamId) continue;
          const inHitArea =
            cast.abilityId === 'gold_shot' && beamEnd
              ? pointToSegmentDist(
                  defender.x,
                  defender.z,
                  cast.originX,
                  cast.originZ,
                  beamEnd.x,
                  beamEnd.z,
                ) <=
                GOLD_SHOT_BEAM_HALF_WIDTH + FIGHTER_HIT_RADIUS * 0.5
              : Math.hypot(defender.x - cast.targetX, defender.z - cast.targetZ) <=
                cast.radius + FIGHTER_HIT_RADIUS * 0.5;
          if (!inHitArea) continue;

          // Reactive Counter Potion Check:
          // "Potions must be drunk at the time move is being used on you"
          if (
            defender.activeCounterPotion === cast.counterPotion &&
            defender.activeCounterTimer > 0
          ) {
            // Reward perfect counter: refund 3s off defender's Special CD, +2 Flow & briefly stagger caster
            defender.specialCooldown = Math.max(0, defender.specialCooldown - 3.0);
            bumpFlow(defender, 2, events, state);
            if (defender.isPlayer) {
              state.combatStats.potionCounters += 1;
            }
            if (caster && caster.alive) {
              caster.action = 'staggered';
              caster.actionTimer = Math.max(caster.actionTimer, 0.5);
            }
            events.push({
              type: 'special_countered',
              defenderId: defender.id,
              defenderName: defender.displayName,
              casterId: cast.casterId,
              abilityId: cast.abilityId,
              potionId: cast.counterPotion,
              message: `${spec.name.toUpperCase()} BLOCKED!`,
              rewardText: '-3s SPECIAL CD!',
              x: defender.x,
              z: defender.z,
            });
          } else {
            applyHitsToFighter(
              defender,
              spec.hitsDamage,
              cast.casterId,
              casterWeapon,
              state.fighters,
              events,
              state,
              cast.targetX,
              cast.targetZ,
              true,
              false,
              true,
            );
          }
        }
      } else {
        // Check if this unresolved enemy special is threatening the player (including Gold Shot 22u beam corridor!)
        if (player && player.alive && cast.teamId !== player.teamId) {
          const threatened =
            cast.abilityId === 'gold_shot'
              ? (() => {
                  const bEnd = getGoldShotBeamEnd(cast);
                  return (
                    pointToSegmentDist(
                      player.x,
                      player.z,
                      cast.originX,
                      cast.originZ,
                      bEnd.x,
                      bEnd.z,
                    ) <=
                    GOLD_SHOT_BEAM_HALF_WIDTH + 1.8
                  );
                })()
              : Math.hypot(player.x - cast.targetX, player.z - cast.targetZ) <= cast.radius + 2.5 ||
                cast.targetIds.includes(player.id);
          if (threatened) {
            const timeRemaining = Math.max(0, cast.telegraphDuration - cast.elapsed);
            if (!incomingAlert || timeRemaining < incomingAlert.timeRemaining) {
              const spec = SPECIAL_ABILITIES[cast.abilityId];
              const potionSpec = POTIONS[cast.counterPotion];
              const counterArmed =
                player.activeCounterPotion === cast.counterPotion &&
                player.activeCounterTimer > 0;
              incomingAlert = {
                castId: cast.id,
                abilityId: cast.abilityId,
                abilityName: spec.name,
                casterName: cast.casterName,
                requiredPotion: cast.counterPotion,
                counterPotionName: potionSpec.shortName,
                counterHotkey: potionSpec.hotkey,
                counterArmed,
                targetX: cast.targetX,
                targetZ: cast.targetZ,
                radius: cast.radius,
                timeRemaining,
                totalDuration: cast.telegraphDuration,
              };
            }
          }
        }
      }

      active.push(cast);
    } else {
      cast.resolveVisualTimer -= dt;
      if (cast.resolveVisualTimer > 0) {
        active.push(cast);
      }
    }
  }

  state.specialCasts = active;
  state.incomingAlert = incomingAlert;
}

function stepHazardZones(state: MatchState, dt: number): void {
  const remaining: ActiveHazardZone[] = [];
  for (const zone of state.hazardZones) {
    zone.remaining -= dt;
    if (zone.remaining <= 0) continue;
    zone.pulseCooldown = Math.max(0, zone.pulseCooldown - dt);
    if (zone.pulseCooldown <= 0) {
      let pulsed = false;
      for (const f of state.fighters) {
        if (!f.alive || f.teamId === zone.teamId) continue;
        if (f.invulnTimer > 0) continue;
        if (f.activeCounterPotion === 'flame_resistance_potion' && f.activeCounterTimer > 0) continue;
        const dx = f.x - zone.x;
        const dz = f.z - zone.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= zone.radius) {
          const nx = dist > 0.001 ? dx / dist : 0;
          const nz = dist > 0.001 ? dz / dist : 1;
          const pushed = clampToArena(f.x + nx * 1.6, f.z + nz * 1.6);
          f.x = pushed.x;
          f.z = pushed.z;
          f.skidTimer = Math.max(f.skidTimer, 0.25);
          setFighterAction(f, 'staggered', 0.45);
          pulsed = true;
        }
      }
      if (pulsed) {
        zone.pulseCooldown = 0.75;
      }
    }
    remaining.push(zone);
  }
  state.hazardZones = remaining;
}

function stepBossRings(state: MatchState, dt: number, events: CombatEvent[]): void {
  const remaining: ActiveBossRing[] = [];
  for (const ring of state.bossRings) {
    ring.radius += ring.speed * dt;
    if (ring.radius >= ring.maxRadius) continue;

    for (const f of state.fighters) {
      if (!f.alive || f.teamId === ring.teamId) continue;
      if (ring.hitFighterIds.includes(f.id)) continue;
      const dist = Math.hypot(f.x - ring.x, f.z - ring.z);
      if (Math.abs(dist - ring.radius) <= 0.95) {
        // Players can cleanly Dash through the expanding Shadow Ring with i-frames!
        if (f.action === 'dash' && f.actionTimer > 0) {
          ring.hitFighterIds.push(f.id);
          continue;
        }
        ring.hitFighterIds.push(f.id);
        applyHitsToFighter(
          f,
          1,
          ring.casterId,
          'trident',
          state.fighters,
          events,
          state,
          ring.x,
          ring.z,
          false,
          true,
          true,
        );
      }
    }
    remaining.push(ring);
  }
  state.bossRings = remaining;
}

function stepFfaStorm(state: MatchState, dt: number, events: CombatEvent[]): void {
  if (state.mode !== 'ffa' || state.phase !== 'fighting') return;
  if (state.elapsedTime < FFA_STORM_START_SECONDS) return;

  state.stormActive = true;
  const shrinkRate = (ARENA_RADIUS - FFA_STORM_MIN_RADIUS) / FFA_STORM_SHRINK_DURATION;
  state.stormRadius = Math.max(FFA_STORM_MIN_RADIUS, state.stormRadius - shrinkRate * dt);

  for (const f of state.fighters) {
    if (!f.alive) continue;
    const dist = Math.hypot(f.x, f.z);
    if (dist > state.stormRadius) {
      f.stormTickTimer += dt;
      if (f.stormTickTimer >= FFA_STORM_TICK_INTERVAL) {
        f.stormTickTimer -= FFA_STORM_TICK_INTERVAL;
        // Inward storm knockback + 1 hit
        const nx = dist > 0.001 ? -f.x / dist : 0;
        const nz = dist > 0.001 ? -f.z / dist : 0;
        const pushed = clampToArena(f.x + nx * 2.0, f.z + nz * 2.0, ARENA_RADIUS - 1.1, state.pillars);
        f.x = pushed.x;
        f.z = pushed.z;
        f.skidTimer = Math.max(f.skidTimer, 0.3);
        events.push({
          type: 'storm_tick',
          fighterId: f.id,
          x: f.x,
          z: f.z,
          stormRadius: state.stormRadius,
        });
        applyHitsToFighter(
          f,
          1,
          'storm',
          'sword',
          state.fighters,
          events,
          state,
          f.x - nx,
          f.z - nz,
          true,
          false,
          true,
        );
      }
    } else {
      f.stormTickTimer = Math.max(0, f.stormTickTimer - dt * 0.5);
    }
  }
}

export function triggerStorm(
  caster: FighterState,
  fighters: FighterState[],
  events: CombatEvent[],
  state: MatchState,
): boolean {
  if (!caster.alive || !hasStormArmor(caster.armorTier) || caster.stormCooldown > 0) {
    return false;
  }

  caster.stormCooldown = hasZeroRecharge(caster) ? 0 : STORM_COOLDOWN_SECONDS;
  caster.canUseStorm = true;
  setFighterAction(caster, 'casting_special', 0.42);
  bumpFlow(caster, 2, events, state);
  state.hitstopTimer = Math.max(state.hitstopTimer, 0.095);
  state.hitstopActive = true;

  const boltTargets: Array<{ x: number; z: number }> = [];
  for (const target of fighters) {
    if (!target.alive || target.id === caster.id || target.teamId === caster.teamId) continue;
    const dx = target.x - caster.x;
    const dz = target.z - caster.z;
    const dist = Math.hypot(dx, dz);
    if (dist > STORM_RADIUS) continue;
    // Respect Dash i-frames
    if (target.invulnTimer > 0) continue;

    boltTargets.push({ x: target.x, z: target.z });

    // Instant One-Shot KO bypassing Guard (respecting Dash i-frames checked above), even on 15-hit & 30-hit bosses!
    applyHitsToFighter(
      target,
      Math.max(target.hitsRemaining, target.maxHits),
      caster.id,
      caster.weaponId,
      fighters,
      events,
      state,
      caster.x,
      caster.z,
      false,
      false,
      true,
    );

    // 3.0u outward knockback + 0.65s staggered shock if still standing
    if (target.alive) {
      const nx = dist > 0.001 ? dx / dist : Math.sin(caster.facingAngle);
      const nz = dist > 0.001 ? dz / dist : Math.cos(caster.facingAngle);
      const pushed = clampToArena(
        target.x + nx * 3.0,
        target.z + nz * 3.0,
        ARENA_RADIUS - 1.1,
        state.pillars,
      );
      target.x = pushed.x;
      target.z = pushed.z;
      setFighterAction(target, 'staggered', 0.65);
    }
  }

  // If no enemies were in range, still erupt 4 dramatic ring bolts around the caster
  if (boltTargets.length === 0) {
    for (let k = 0; k < 4; k += 1) {
      const ang = caster.facingAngle + k * (Math.PI * 0.5);
      const pt = clampToArena(
        caster.x + Math.sin(ang) * 6.5,
        caster.z + Math.cos(ang) * 6.5,
        ARENA_RADIUS - 1.5,
      );
      boltTargets.push({ x: pt.x, z: pt.z });
    }
  }

  events.push({
    type: 'storm_cast',
    casterId: caster.id,
    casterName: caster.displayName,
    x: caster.x,
    z: caster.z,
    radius: STORM_RADIUS,
    boltTargets,
  });

  return true;
}

export function triggerSmokeBomb(
  caster: FighterState,
  state: MatchState,
  events: CombatEvent[],
): boolean {
  if (!caster.alive || caster.smokeBombCooldown > 0) {
    return false;
  }

  caster.smokeBombCooldown = hasZeroRecharge(caster) ? 0 : SMOKE_BOMB_COOLDOWN;
  caster.invulnTimer = Math.max(caster.invulnTimer, 0.45);
  caster.smokeStealthTimer = SMOKE_STEALTH_DURATION;
  // User and their team are NEVER blinded by their own Smoke Bomb!
  caster.smokeBlindTimer = 0;
  caster.smokeBlindTickTimer = 0;
  caster.smokeBlindAttackerId = null;

  const cloud: SmokeCloudState = {
    id: nextUid('smoke'),
    ownerId: caster.id,
    teamId: caster.teamId,
    x: caster.x,
    z: caster.z,
    radius: SMOKE_CLOUD_RADIUS,
    elapsed: 0,
    duration: SMOKE_CLOUD_DURATION,
  };
  state.smokeClouds.push(cloud);

  // Full-arena Smoke Bomb: blinds EVERY alive opponent (4.0s, 1 hit/sec DoT) and interrupts/staggers them without ever blinding the caster's team!
  for (const target of state.fighters) {
    if (!target.alive) continue;
    if (target.teamId === caster.teamId) {
      target.smokeBlindTimer = 0;
      target.smokeBlindTickTimer = 0;
      target.smokeBlindAttackerId = null;
      continue;
    }
    target.smokeBlindTimer = Math.max(target.smokeBlindTimer, SMOKE_BLIND_DURATION);
    target.smokeBlindAttackerId = caster.id;
    if (target.smokeBlindTickTimer <= 0) {
      target.smokeBlindTickTimer = 1.0;
    }
    if (target.invulnTimer <= 0) {
      target.heavyPending = false;
      target.heavyWindupTimer = 0;
      target.guardActive = false;
      setFighterAction(target, 'staggered', 0.55);
    }
  }

  events.push({
    type: 'smoke_bomb',
    fighterId: caster.id,
    x: caster.x,
    z: caster.z,
    radius: SMOKE_CLOUD_RADIUS,
    duration: SMOKE_CLOUD_DURATION,
  });

  return true;
}

function checkMatchBounty(state: MatchState, events: CombatEvent[]): void {
  const bounty = state.bounty;
  if (!bounty || bounty.completed) return;
  const stats = state.combatStats;
  const done =
    (bounty.id === 'parry_1' && stats.parries >= 1) ||
    (bounty.id === 'wall_slam_1' && stats.wallSlams >= 1) ||
    (bounty.id === 'potion_counter_1' && stats.potionCounters >= 1) ||
    (bounty.id === 'zen_flow_5' && stats.maxFlow >= 5);
  if (done) {
    bounty.completed = true;
    events.push({
      type: 'bounty_complete',
      title: bounty.title,
      rewardHb: bounty.rewardHb,
    });
  }
}

function checkMatchEnd(state: MatchState): void {
  if (state.practiceMode || state.phase === 'ended' || state.phase === 'ko_finish') return;

  const alivePlayerTeam = state.fighters.filter((f) => f.alive && f.teamId === PLAYER_TEAM_ID);
  const aliveEnemies = state.fighters.filter((f) => f.alive && f.teamId !== PLAYER_TEAM_ID);

  if (state.mode === 'dungeon') {
    // In Dungeon Crawl, Floors 1..99 open the North Gate; clearing Floor 100 ends in Grand Victory!
    if (alivePlayerTeam.length === 0) {
      state.phase = 'ko_finish';
      state.pendingOutcome = 'defeat';
      state.koSlowMoTimer = KO_SLOWMO_DURATION;
      state.winnerNames = aliveEnemies.map((f) => f.displayName);
      state.wonWithAcer = false;
    } else if (aliveEnemies.length === 0 && (state.dungeonFloor ?? 1) >= DUNGEON_MAX_FLOOR) {
      state.dungeonGateOpen = false;
      state.dungeonClearedFloors = DUNGEON_MAX_FLOOR;
      state.phase = 'ko_finish';
      state.pendingOutcome = 'victory';
      state.koSlowMoTimer = KO_SLOWMO_DURATION;
      state.winnerNames = alivePlayerTeam.map((f) => f.displayName);
      state.wonWithAcer = state.allyAcer && alivePlayerTeam.some((f) => f.isAllyAcer);
    }
    return;
  }

  if (aliveEnemies.length === 0 && alivePlayerTeam.length > 0) {
    state.phase = 'ko_finish';
    state.pendingOutcome = 'victory';
    state.koSlowMoTimer = KO_SLOWMO_DURATION;
    state.winnerNames = alivePlayerTeam.map((f) => f.displayName);
    state.wonWithAcer = state.allyAcer && alivePlayerTeam.some((f) => f.isAllyAcer);
  } else if (alivePlayerTeam.length === 0) {
    state.phase = 'ko_finish';
    state.pendingOutcome = 'defeat';
    state.koSlowMoTimer = KO_SLOWMO_DURATION;
    state.winnerNames = aliveEnemies.map((f) => f.displayName);
    state.wonWithAcer = false;
  }
}

export function stepMatch(
  state: MatchState,
  input: PlayerInput,
  dtRaw: number,
  rng: () => number = Math.random,
): CombatEvent[] {
  const rawDt = Math.min(0.05, Math.max(0, dtRaw));
  const events: CombatEvent[] = [];

  if (state.phase === 'ended') {
    return events;
  }

  if (state.phase === 'intro') {
    const prevCountdown = state.introCountdown;
    const wasFresh = state.introTimer === INTRO_DURATION_SECONDS;
    if (wasFresh) {
      events.push({ type: 'countdown_tick', value: 3 });
    }
    state.introTimer = Math.max(0, state.introTimer - rawDt);
    const nextCountdown = getIntroCountdown(state.introTimer);
    state.introCountdown = nextCountdown;
    if (nextCountdown !== prevCountdown) {
      if (nextCountdown === 2 || nextCountdown === 1) {
        events.push({ type: 'countdown_tick', value: nextCountdown });
      } else if (nextCountdown === 0) {
        events.push({ type: 'battle_start', message: BATTLE_START_CALLOUT });
      }
    }
    if (state.introTimer <= 0) {
      state.phase = 'fighting';
    }
    return events;
  }

  // Dramatic 0.85s KO slow-mo beat before Victory/Defeat modal appears
  if (state.phase === 'ko_finish') {
    state.koSlowMoTimer = Math.max(0, state.koSlowMoTimer - rawDt);
    const slowDt = rawDt * 0.22;
    state.elapsedTime += slowDt;
    stepSpecialCasts(state, slowDt, events);
    if (state.koSlowMoTimer <= 0) {
      state.phase = 'ended';
      state.outcome = state.pendingOutcome ?? 'victory';
      events.push({
        type: 'match_end',
        outcome: state.outcome,
        winnerNames: state.winnerNames,
        withAcer: state.wonWithAcer,
      });
    }
    return events;
  }

  // 150ms Action Input Buffer: capture player presses even during hitstop or final 0.15s of lock/cooldown!
  const buf = state.inputBuffer;
  if (input.attack) buf.attack = INPUT_BUFFER_SECONDS;
  if (input.heavyAttack) buf.heavyAttack = INPUT_BUFFER_SECONDS;
  if (input.dash) buf.dash = INPUT_BUFFER_SECONDS;
  if (input.guard) buf.guard = INPUT_BUFFER_SECONDS;
  if (input.useSpecial) buf.useSpecial = INPUT_BUFFER_SECONDS;
  if (input.useStorm) buf.useStorm = INPUT_BUFFER_SECONDS;
  if (input.useSmokeBomb) buf.useSmokeBomb = INPUT_BUFFER_SECONDS;
  if (input.drinkPotion) {
    buf.drinkPotion = input.drinkPotion;
    buf.drinkPotionTimer = INPUT_BUFFER_SECONDS;
  }

  // Punchy 40-95ms hitstop freeze-frame on heavy/clean hits, parries, wall-slams, and clashes
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - rawDt);
    state.hitstopActive = state.hitstopTimer > 0;
    return events;
  }
  state.hitstopActive = false;

  const dt = rawDt;
  state.elapsedTime += dt;

  // Decay buffered input windows
  buf.attack = Math.max(0, buf.attack - dt);
  buf.heavyAttack = Math.max(0, buf.heavyAttack - dt);
  buf.dash = Math.max(0, buf.dash - dt);
  buf.guard = Math.max(0, buf.guard - dt);
  buf.useSpecial = Math.max(0, buf.useSpecial - dt);
  buf.useStorm = Math.max(0, buf.useStorm - dt);
  buf.useSmokeBomb = Math.max(0, buf.useSmokeBomb - dt);
  if (buf.drinkPotionTimer > 0) {
    buf.drinkPotionTimer = Math.max(0, buf.drinkPotionTimer - dt);
    if (buf.drinkPotionTimer <= 0) {
      buf.drinkPotion = null;
    }
  }

  // Tick fighter cooldowns, timers, Flow combo, Guard Stamina, Combo/Dash-Strike/Riposte windows, and Heavy Windup releases
  for (const f of state.fighters) {
    if (!f.alive) continue;
    if (hasZeroRecharge(f)) {
      f.attackCooldown = 0;
      f.dashCooldown = 0;
      f.specialCooldown = 0;
      f.stormCooldown = 0;
      f.smokeBombCooldown = 0;
      f.armorLightningCooldown = 0;
      f.fireballCooldown = 0;
      f.guardStamina = f.maxGuardStamina;
    } else {
      f.attackCooldown = Math.max(0, f.attackCooldown - dt);
      f.dashCooldown = Math.max(0, f.dashCooldown - dt);
      f.stormCooldown = Math.max(0, f.stormCooldown - dt);
      f.smokeBombCooldown = Math.max(0, f.smokeBombCooldown - dt);
      f.armorLightningCooldown = Math.max(0, f.armorLightningCooldown - dt);
      f.fireballCooldown = Math.max(0, f.fireballCooldown - dt);
      // Samurai Flow accelerates Special Ability recharge (up to 1.9x faster at 6+ Flow!)
      const flowSpecialRate = f.flowCount >= 2 ? 1 + Math.min(f.flowCount, 6) * 0.15 : 1;
      f.specialCooldown = Math.max(0, f.specialCooldown - dt * flowSpecialRate);
    }
    f.smokeStealthTimer = Math.max(0, f.smokeStealthTimer - dt);
    if (f.smokeBlindTimer > 0) {
      f.smokeBlindTimer = Math.max(0, f.smokeBlindTimer - dt);
      f.smokeBlindTickTimer -= dt;
      if (f.smokeBlindTickTimer <= 0.0001) {
        f.smokeBlindTickTimer = f.smokeBlindTimer > 0 ? f.smokeBlindTickTimer + 1.0 : 0;
        const blinder = f.smokeBlindAttackerId
          ? state.fighters.find((other) => other.id === f.smokeBlindAttackerId)
          : undefined;
        applyHitsToFighter(
          f,
          1,
          blinder?.id ?? '',
          blinder?.weaponId ?? 'sword',
          state.fighters,
          events,
          state,
          f.x,
          f.z,
          false,
          false,
          true,
        );
      }
      if (f.smokeBlindTimer <= 0) {
        f.smokeBlindTickTimer = 0;
        f.smokeBlindAttackerId = null;
      }
    } else if (f.smokeBlindTickTimer !== 0 || f.smokeBlindAttackerId !== null) {
      f.smokeBlindTickTimer = 0;
      f.smokeBlindAttackerId = null;
    }
    if (typeof f.bossRingCooldown === 'number') {
      f.bossRingCooldown = Math.max(0, f.bossRingCooldown - dt);
    }
    if (typeof f.jumpCooldown === 'number') {
      f.jumpCooldown = Math.max(0, f.jumpCooldown - dt);
    }

    f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
    f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    f.parryWindowTimer = Math.max(0, f.parryWindowTimer - dt);
    f.swingActiveTimer = Math.max(0, f.swingActiveTimer - dt);
    f.clashStandoffTimer = Math.max(0, f.clashStandoffTimer - dt);
    f.whiffRecoveryTimer = Math.max(0, f.whiffRecoveryTimer - dt);
    f.skidTimer = Math.max(0, f.skidTimer - dt);
    f.spiritSurgeTimer = Math.max(0, f.spiritSurgeTimer - dt);
    if (f.multiKillWindowTimer > 0) {
      f.multiKillWindowTimer = Math.max(0, f.multiKillWindowTimer - dt);
      if (f.multiKillWindowTimer <= 0) {
        f.multiKillCount = 0;
      }
    }
    f.dashStrikeWindowTimer = Math.max(0, f.dashStrikeWindowTimer - dt);

    if (f.comboWindowTimer > 0) {
      f.comboWindowTimer = Math.max(0, f.comboWindowTimer - dt);
      if (f.comboWindowTimer <= 0) {
        f.comboStep = 0;
      }
    }

    if (f.riposteTimer > 0) {
      f.riposteTimer = Math.max(0, f.riposteTimer - dt);
      if (f.riposteTimer <= 0) {
        f.riposteTargetId = null;
      }
    }

    if (f.flowTimer > 0) {
      f.flowTimer = Math.max(0, f.flowTimer - dt);
      if (f.flowTimer <= 0) {
        f.flowCount = 0;
        f.zenOverdrive = false;
      }
    }

    // Recharge Guard Stamina in neutral when not guarding or guard-broken
    if (!f.guardActive && f.action !== 'guard_broken' && f.guardStamina < f.maxGuardStamina) {
      f.guardStamina = Math.min(f.maxGuardStamina, f.guardStamina + GUARD_STAMINA_RECHARGE * dt);
    }

    if (f.activeCounterTimer > 0) {
      f.activeCounterTimer = Math.max(0, f.activeCounterTimer - dt);
      if (f.activeCounterTimer <= 0) {
        f.activeCounterPotion = null;
      }
    }

    // Release Heavy Guard-Break strike once 0.42s glowing windup completes!
    if (f.heavyPending) {
      f.heavyWindupTimer = Math.max(0, f.heavyWindupTimer - dt);
      if (f.heavyWindupTimer <= 0) {
        f.heavyPending = false;
        executeAttack(f, state.fighters, state.projectiles, events, state, true);
      }
    }

    if (f.actionTimer > 0) {
      const wasDashing = f.action === 'dash';
      const wasJumping = f.action === 'jump';
      f.actionTimer = Math.max(0, f.actionTimer - dt);
      f.actionProgress =
        f.actionDuration > 0
          ? Math.min(1, Math.max(0, 1 - f.actionTimer / f.actionDuration))
          : 1;

      if (wasJumping) {
        const ox = f.jumpOriginX ?? f.x;
        const oz = f.jumpOriginZ ?? f.z;
        const tx = f.jumpTargetX ?? f.x;
        const tz = f.jumpTargetZ ?? f.z;
        f.x = ox + (tx - ox) * f.actionProgress;
        f.z = oz + (tz - oz) * f.actionProgress;
        f.jumpY = Math.sin(f.actionProgress * Math.PI) * BOSS_JUMP_APEX;

        // Boss V (Shadow Gale) Aerial Jump Shot at apex (progress >= 0.45)!
        if (f.id === 'boss_shadow_gale' && f.actionProgress >= 0.45 && !f.jumpShotFired) {
          f.jumpShotFired = true;
          const target = findNearestEnemy(f, state.fighters);
          if (target) {
            f.facingAngle = Math.atan2(target.x - f.x, target.z - f.z);
          }
          const shotY = (f.jumpY ?? 0) + 1.35;
          events.push({
            type: 'boss_jump_shot',
            fighterId: f.id,
            x: f.x,
            y: shotY,
            z: f.z,
          });
          const fanOffsets = f.bossPhase === 2 ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
          const spread = 0.16;
          const windSpeed = f.bossPhase === 2 ? 29 : 25;
          for (const offset of fanOffsets) {
            const ang = f.facingAngle + offset * spread;
            state.projectiles.push({
              id: nextUid('jwind'),
              ownerId: f.id,
              teamId: f.teamId,
              weaponId: 'bow',
              weaponTier: 'shadow_king',
              x: f.x + Math.sin(ang) * 1.15,
              y: shotY,
              z: f.z + Math.cos(ang) * 1.15,
              vx: Math.sin(ang) * windSpeed,
              vy: 0,
              vz: Math.cos(ang) * windSpeed,
              age: 0,
              maxAge: 1.0,
              aoeRadius: 0,
              isExplosive: false,
              hitsDamage: 2,
              isWindBlast: true,
              boltColorHex: '#5eead4',
            });
          }
        }
      }

      if (f.actionTimer <= 0 && f.action !== 'ko' && f.action !== 'guard') {
        if (wasDashing) {
          f.dashStrikeWindowTimer = DASH_STRIKE_WINDOW_SECONDS;
        }
        if (wasJumping) {
          const landed = clampToArena(
            f.jumpTargetX ?? f.x,
            f.jumpTargetZ ?? f.z,
            ARENA_RADIUS - 1.1,
            state.pillars,
          );
          f.x = landed.x;
          f.z = landed.z;
          f.jumpY = 0;
          f.jumpShotFired = false;
          if (f.id !== 'boss_shadow_gale') {
            events.push({
              type: 'boss_jump_slam',
              fighterId: f.id,
              x: f.x,
              z: f.z,
              radius: BOSS_JUMP_SLAM_RADIUS,
            });
            for (const target of state.fighters) {
              if (!target.alive || target.teamId === f.teamId) continue;
              const d = Math.hypot(target.x - f.x, target.z - f.z);
              if (d <= BOSS_JUMP_SLAM_RADIUS) {
                applyHitsToFighter(
                  target,
                  2,
                  f.id,
                  f.weaponId,
                  state.fighters,
                  events,
                  state,
                  f.x,
                  f.z,
                  false,
                  true,
                  false,
                  'heavy',
                );
              }
            }
            // Phase 2 Jump Slam unleashes a 4-way radial Fireball cross-burst on impact!
            if (f.bossPhase === 2) {
              for (let k = 0; k < 4; k += 1) {
                const ang = k * (Math.PI * 0.5);
                state.projectiles.push({
                  id: nextUid('slamfb'),
                  ownerId: f.id,
                  teamId: f.teamId,
                  weaponId: f.weaponId,
                  weaponTier: f.armorTier,
                  x: f.x + Math.sin(ang) * 1.2,
                  y: 1.35,
                  z: f.z + Math.cos(ang) * 1.2,
                  vx: Math.sin(ang) * 25,
                  vy: 0,
                  vz: Math.cos(ang) * 25,
                  age: 0,
                  maxAge: 0.9,
                  aoeRadius: 2.5,
                  isExplosive: false,
                  isFireball: true,
                  hitsDamage: 1,
                });
              }
              events.push({
                type: 'boss_fireball',
                attackerId: f.id,
                x: f.x,
                z: f.z,
                angle: f.facingAngle,
              });
            }
          }
        }
        f.action = 'idle';
        f.actionDuration = 0;
        f.actionProgress = 0;
      }
    }
  }

  // Player controls
  const player = state.fighters.find((f) => f.isPlayer);
  if (player && player.alive) {
    const inputMag = Math.hypot(input.moveX, input.moveZ);
    const normX = inputMag > 1 ? input.moveX / inputMag : input.moveX;
    const normZ = inputMag > 1 ? input.moveZ / inputMag : input.moveZ;

    const bufferedPotion = input.drinkPotion ?? (buf.drinkPotionTimer > 0 ? buf.drinkPotion : null);
    if (bufferedPotion) {
      triggerDrinkPotion(player, bufferedPotion, events);
      buf.drinkPotion = null;
      buf.drinkPotionTimer = 0;
    }

    const playerLocked =
      player.action === 'staggered' || player.action === 'guard_broken' || player.heavyPending;

    // Guard & 240ms Perfect Parry window (+0.06s Last Breath forgiveness at 1 HP!) on rising edge of guard input
    const wantsGuard = (Boolean(input.guard) || buf.guard > 0) && !playerLocked && player.guardStamina >= 1;
    if (wantsGuard) {
      if (!player.wasGuarding) {
        player.parryWindowTimer =
          PARRY_WINDOW_SECONDS + (player.hitsRemaining === 1 ? LAST_BREATH_PARRY_BONUS : 0);
      }
      player.guardActive = true;
      player.swingActiveTimer = 0;
      player.action = 'guard';
      buf.guard = 0;
    } else {
      player.guardActive = false;
      if (player.action === 'guard') {
        player.action = 'idle';
      }
    }
    player.wasGuarding = Boolean(input.guard);

    const wantsDash = Boolean(input.dash) || buf.dash > 0;
    if (!playerLocked && wantsDash && player.dashCooldown <= 0) {
      buf.dash = 0;
      player.guardActive = false;
      const dashDirX = inputMag > 0.05 ? normX / Math.max(0.001, Math.hypot(normX, normZ)) : Math.sin(player.facingAngle);
      const dashDirZ = inputMag > 0.05 ? normZ / Math.max(0.001, Math.hypot(normX, normZ)) : Math.cos(player.facingAngle);
      player.facingAngle = Math.atan2(dashDirX, dashDirZ);
      const zenDashMult = player.zenOverdrive ? 1.15 : 1.0;
      player.vx = dashDirX * DASH_SPEED * zenDashMult;
      player.vz = dashDirZ * DASH_SPEED * zenDashMult;
      setFighterAction(player, 'dash', DASH_DURATION);
      player.dashCooldown = hasZeroRecharge(player) ? 0 : DASH_COOLDOWN;
      // Dash cancels ranged volley re-stance breath (and Crossbow Dash-Reload) for stylish kite-and-punish movement!
      if (WEAPONS[player.weaponId].archetype !== 'melee' && player.weaponId !== 'trident') {
        player.attackCooldown = 0;
        if (player.weaponId === 'crossbow') {
          events.push({
            type: 'weapon_special_proc',
            fighterId: player.id,
            weaponId: 'crossbow',
            kind: 'dash_reload',
            x: player.x,
            z: player.z,
          });
        }
      }
      events.push({
        type: 'dash',
        fighterId: player.id,
        x: player.x,
        z: player.z,
        angle: player.facingAngle,
      });
    }

    if (player.action === 'dash') {
      const nextPos = clampToArena(player.x + player.vx * dt, player.z + player.vz * dt, ARENA_RADIUS - 1.1, state.pillars);
      player.x = nextPos.x;
      player.z = nextPos.z;
    } else if (!playerLocked && inputMag > 0.05) {
      const guardSpeedScale = player.guardActive ? 0.35 : 1.0;
      const surgeScale = player.spiritSurgeTimer > 0 ? 1.2 : 1.0;
      const lastBreathScale = player.hitsRemaining === 1 ? 1.1 : 1.0;
      const smokeStealthScale = player.smokeStealthTimer > 0 ? 1.22 : 1.0;
      const speed =
        (BASE_MOVE_SPEED + TIERS[player.armorTier].speedBonus) *
        guardSpeedScale *
        surgeScale *
        lastBreathScale *
        smokeStealthScale;
      player.vx = normX * speed;
      player.vz = normZ * speed;
      const nextPos = clampToArena(player.x + player.vx * dt, player.z + player.vz * dt, ARENA_RADIUS - 1.1, state.pillars);
      player.x = nextPos.x;
      player.z = nextPos.z;
      player.facingAngle = Math.atan2(normX, normZ);
      if (!player.guardActive && player.actionTimer <= 0) player.action = 'move';
    } else {
      player.vx = 0;
      player.vz = 0;
      if (player.action === 'move') player.action = 'idle';
    }

    if (typeof input.aimAngle === 'number' && Number.isFinite(input.aimAngle)) {
      player.facingAngle = input.aimAngle;
    }

    const wantsSmokeBomb = Boolean(input.useSmokeBomb) || buf.useSmokeBomb > 0;
    const wantsStorm = Boolean(input.useStorm) || buf.useStorm > 0;
    const wantsSpecial = Boolean(input.useSpecial) || buf.useSpecial > 0;
    const wantsHeavy = Boolean(input.heavyAttack) || buf.heavyAttack > 0;
    const wantsAttack = Boolean(input.attack) || buf.attack > 0;

    if (wantsSmokeBomb && !playerLocked && player.smokeBombCooldown <= 0) {
      buf.useSmokeBomb = 0;
      triggerSmokeBomb(player, state, events);
    } else if (!playerLocked && !player.guardActive) {
      if (wantsStorm && hasStormArmor(player.armorTier) && player.stormCooldown <= 0) {
        buf.useStorm = 0;
        triggerStorm(player, state.fighters, events, state);
      } else if (wantsSpecial && (player.specialCooldown <= 0 || input.useSpecial)) {
        buf.useSpecial = 0;
        const explicitTarget =
          typeof input.aimX === 'number' && typeof input.aimZ === 'number'
            ? { x: input.aimX, z: input.aimZ }
            : null;
        triggerSpecialAbility(player, state.fighters, state.specialCasts, events, explicitTarget);
      } else if (wantsHeavy && player.attackCooldown <= 0) {
        buf.heavyAttack = 0;
        if (input.aimAngle == null) {
          const nearest = findNearestEnemy(player, state.fighters);
          if (nearest) {
            player.facingAngle = Math.atan2(nearest.x - player.x, nearest.z - player.z);
          }
        }
        startHeavyWindup(player, events);
      } else if (wantsAttack && (player.attackCooldown <= 0 || player.riposteTimer > 0 || player.action === 'dash')) {
        buf.attack = 0;
        // Gentle auto-aim toward nearest enemy when player didn't pass an explicit aimAngle
        if (input.aimAngle == null) {
          const nearest = findNearestEnemy(player, state.fighters);
          if (nearest) {
            const weapon = WEAPONS[player.weaponId];
            const dist = Math.hypot(nearest.x - player.x, nearest.z - player.z);
            if (dist <= weapon.range + 5) {
              player.facingAngle = Math.atan2(nearest.x - player.x, nearest.z - player.z);
            }
          }
        }
        // Contextual Parry Riposte -> Dash-Strike -> 3-Hit Rhythmic Auto-Combo!
        if (player.riposteTimer > 0) {
          executeAttack(player, state.fighters, state.projectiles, events, state, false, 'parry_riposte');
        } else if (player.action === 'dash' || player.dashStrikeWindowTimer > 0) {
          executeAttack(player, state.fighters, state.projectiles, events, state, false, 'dash_strike');
        } else {
          executeAttack(player, state.fighters, state.projectiles, events, state, false);
        }
      }
    }
  }

  // AI fighters
  for (const f of state.fighters) {
    if (!f.isPlayer && f.alive) {
      updateAiFighter(f, state, dt, events, rng);
    }
  }

  // Soft fighter-to-fighter separation so samurai don't stack on the exact same pixel
  for (let i = 0; i < state.fighters.length; i += 1) {
    const a = state.fighters[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < state.fighters.length; j += 1) {
      const b = state.fighters[j];
      if (!b.alive) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minSep = 1.6;
      if (dist > 0.001 && dist < minSep) {
        const push = (minSep - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        const pa = clampToArena(a.x - nx * push, a.z - nz * push);
        const pb = clampToArena(b.x + nx * push, b.z + nz * push);
        a.x = pa.x;
        a.z = pa.z;
        b.x = pb.x;
        b.z = pb.z;
      }
    }
  }

  stepProjectiles(state, dt, events);
  stepSpecialCasts(state, dt, events);
  stepHazardZones(state, dt);
  stepBossRings(state, dt, events);
  stepFfaStorm(state, dt, events);
  if (state.smokeClouds.length > 0) {
    const activeClouds: SmokeCloudState[] = [];
    for (const c of state.smokeClouds) {
      c.elapsed += dt;
      if (c.elapsed < c.duration) {
        activeClouds.push(c);
      }
    }
    state.smokeClouds = activeClouds;
  }
  checkMatchBounty(state, events);

  // Contested Center-Ring Spirit Orbs (FFA, Tournament, Shadow King): +1 Guard Stamina & +40% Special Charge!
  if (state.mode !== '1v1') {
    if (!state.spiritOrb.active) {
      state.spiritOrb.spawnTimer = Math.max(0, state.spiritOrb.spawnTimer - dt);
      if (state.spiritOrb.spawnTimer <= 0) {
        state.spiritOrb.active = true;
        state.spiritOrb.x = 0;
        state.spiritOrb.z = 0;
        events.push({ type: 'spirit_orb_spawn', x: 0, z: 0 });
      }
    } else {
      for (const f of state.fighters) {
        if (!f.alive) continue;
        const odist = Math.hypot(f.x - state.spiritOrb.x, f.z - state.spiritOrb.z);
        if (odist <= SPIRIT_ORB_PICKUP_RADIUS) {
          state.spiritOrb.active = false;
          state.spiritOrb.spawnTimer = 11.5;
          // 5s SPIRIT SURGE buff: +20% move speed, FULL 3/3 Guard Stamina, +40% Special Charge!
          f.spiritSurgeTimer = SPIRIT_SURGE_DURATION;
          f.guardStamina = f.maxGuardStamina;
          const specCd = SPECIAL_ABILITIES[f.specialAbility].cooldown;
          f.specialCooldown = Math.max(0, f.specialCooldown - specCd * 0.4);
          // In Dungeon Crawl, Spirit Orbs also heal +1 Hit (clamped to maxHits) for survivability!
          if (state.mode === 'dungeon' && f.hitsRemaining < f.maxHits) {
            f.hitsRemaining = Math.min(f.maxHits, f.hitsRemaining + 1);
          }
          bumpFlow(f, 1, events, state);
          events.push({
            type: 'spirit_orb_pickup',
            fighterId: f.id,
            displayName: f.displayName,
            x: state.spiritOrb.x,
            z: state.spiritOrb.z,
          });
          break;
        }
      }
    }
  }

  checkMatchEnd(state);

  // Dungeon Crawl: clearing all chamber enemies on Floors 1..99 opens the North Gate; walking/dashing into (0, -19.5) advances to floor + 1!
  if (
    state.mode === 'dungeon' &&
    state.phase === 'fighting' &&
    (state.dungeonFloor ?? 1) < DUNGEON_MAX_FLOOR
  ) {
    const playerFighter = state.fighters.find((f) => f.isPlayer && f.alive);
    const aliveEnemies = state.fighters.filter((f) => f.alive && f.teamId !== PLAYER_TEAM_ID);
    const gateX = state.dungeonGateX ?? DUNGEON_GATE_X;
    const gateZ = state.dungeonGateZ ?? DUNGEON_GATE_Z;

    if (playerFighter && aliveEnemies.length === 0) {
      if (!state.dungeonGateOpen) {
        state.dungeonGateOpen = true;
        events.push({
          type: 'dungeon_gate_open',
          floor: state.dungeonFloor ?? 1,
          x: gateX,
          z: gateZ,
        });
      } else {
        const distToGate = Math.hypot(playerFighter.x - gateX, playerFighter.z - gateZ);
        if (distToGate <= DUNGEON_GATE_TRIGGER_RADIUS) {
          const nextFloor = (state.dungeonFloor ?? 1) + 1;
          state.dungeonClearedFloors = (state.dungeonClearedFloors ?? 0) + 1;
          state.dungeonFloor = nextFloor;
          state.dungeonGateOpen = false;

          // Reposition player to South entrance facing North + heal +5 Hits + refill Guard Stamina + reset Special CD + +1 Counter Potion
          playerFighter.x = state.allyAcer ? -2.4 : 0;
          playerFighter.z = 11.5;
          playerFighter.facingAngle = Math.PI;
          playerFighter.vx = 0;
          playerFighter.vz = 0;
          playerFighter.jumpY = 0;
          setFighterAction(playerFighter, 'idle', 0);
          const prevHits = playerFighter.hitsRemaining;
          playerFighter.hitsRemaining = Math.min(playerFighter.maxHits, playerFighter.hitsRemaining + 5);
          const healAmount = playerFighter.hitsRemaining - prevHits;
          playerFighter.guardStamina = playerFighter.maxGuardStamina;
          playerFighter.specialCooldown = 0;
          if (!playerFighter.infinitePotions) {
            const randPotion = pickRandom(POTION_ORDER, rng);
            playerFighter.potions[randPotion] = (playerFighter.potions[randPotion] ?? 0) + 1;
          }

          // Reposition & heal Ally Acer if alive
          const ally = state.fighters.find((f) => f.isAllyAcer && f.alive);
          if (ally) {
            ally.x = 2.4;
            ally.z = 12.0;
            ally.facingAngle = Math.PI;
            ally.vx = 0;
            ally.vz = 0;
            ally.jumpY = 0;
            setFighterAction(ally, 'idle', 0);
            ally.hitsRemaining = Math.min(ally.maxHits, ally.hitsRemaining + 5);
            ally.guardStamina = ally.maxGuardStamina;
            ally.specialCooldown = 0;
          }

          // Clear old room projectiles, specials, hazards, rings, smoke clouds & reset Spirit Orb
          state.projectiles = [];
          state.specialCasts = [];
          state.hazardZones = [];
          state.bossRings = [];
          state.smokeClouds = [];
          state.incomingAlert = null;
          state.spiritOrb = { active: false, x: 0, z: 0, spawnTimer: 7.5 };

          // Spawn next floor enemies ahead
          const nextEnemies = spawnDungeonFloorEnemies(
            nextFloor,
            playerFighter.weaponId,
            state.allyAcer,
            rng,
          );
          state.fighters = [
            ...state.fighters.filter((f) => f.teamId === PLAYER_TEAM_ID),
            ...nextEnemies,
          ];

          events.push({
            type: 'dungeon_advance',
            floor: nextFloor,
            healAmount,
            bonusHb: DUNGEON_HB_PER_FLOOR,
          });
        }
      }
    }
  }

  // "LAST HIT!" Comeback Climax: active when player is at 1 HP OR final surviving enemy/Boss is at 1 HP during fighting!
  if (state.phase === 'fighting') {
    const aliveEnemies = state.fighters.filter((f) => f.alive && f.teamId !== PLAYER_TEAM_ID);
    const pFighter = state.fighters.find((f) => f.isPlayer && f.alive);
    const playerAtOne = Boolean(pFighter && pFighter.hitsRemaining === 1);
    const finalEnemyAtOne = aliveEnemies.length === 1 && aliveEnemies[0].hitsRemaining === 1;
    const nowTension = playerAtOne || finalEnemyAtOne;
    if (nowTension && !state.lastHitTension) {
      const focal = playerAtOne && pFighter ? pFighter : aliveEnemies[0];
      events.push({
        type: 'last_hit_tension',
        fighterId: focal.id,
        x: focal.x,
        z: focal.z,
      });
    }
    state.lastHitTension = nowTension;
  } else {
    state.lastHitTension = false;
  }

  return events;
}
