import { create } from 'zustand';
import { soundEngine } from '../audio/soundEngine';
import {
  BATTLE_START_CALLOUT,
  POTIONS,
  SPECIAL_ABILITIES,
  TIERS,
  WEAPONS,
  calculateWinStreakBonus,
  createDefaultProfiles,
  getSamuraiMasteryTitle,
} from '../game/catalog';
import {
  DASH_COOLDOWN,
  SMOKE_BOMB_COOLDOWN,
  STORM_COOLDOWN_SECONDS,
  advanceTournamentBracket,
  createMatch,
  createTournamentBracket,
  generateVictoryPrize,
} from '../game/combatEngine';
import type {
  CalloutBanner,
  CombatEvent,
  CombatMode,
  FighterState,
  GamePhase,
  IncomingSpecialAlert,
  MatchBounty,
  MatchCombatStats,
  MatchState,
  PotionId,
  PrizeDrop,
  ProfileId,
  ProfileState,
  RenderTelemetry,
  SpecialAbilityId,
  SpiritOrbState,
  TierId,
  TournamentBracketState,
  ViewMode,
  WeaponId,
} from '../game/types';

export type { GamePhase, RenderTelemetry, ViewMode } from '../game/types';
export { calculateWinStreakBonus, getSamuraiMasteryTitle } from '../game/catalog';

const STORAGE_KEY = 'bloodandguts_save_v1';
const CREATOR_UNLOCK_STORAGE_KEY = 'bloodandguts_creator_unlocked_v1';
const ADMIN_UNLOCK_STORAGE_KEY = 'bloodandguts_admin_unlocked_v1';
const CREATOR_CODE_HASH = 0x40621064;
const ADMIN_CODE_HASH = 0x41c6ce6f;

function fnv1a32(norm: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i += 1) {
    h ^= norm.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function verifyCreatorAccessCode(input: string): boolean {
  return fnv1a32(input.trim().toUpperCase()) === CREATOR_CODE_HASH;
}

export function verifyAdminAccessCode(input: string): boolean {
  return fnv1a32(input.trim().toUpperCase()) === ADMIN_CODE_HASH;
}

function loadCreatorUnlocked(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(CREATOR_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveCreatorUnlocked(unlocked: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (unlocked) {
      window.localStorage.setItem(CREATOR_UNLOCK_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(CREATOR_UNLOCK_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function loadAdminUnlocked(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(ADMIN_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveAdminUnlocked(unlocked: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (unlocked) {
      window.localStorage.setItem(ADMIN_UNLOCK_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(ADMIN_UNLOCK_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface FighterHudSummary {
  id: string;
  isPlayer: boolean;
  isAllyAcer: boolean;
  isBoss: boolean;
  bossPhase?: 1 | 2;
  displayName: string;
  weaponId: WeaponId;
  secondaryWeaponId?: WeaponId;
  armorTier: TierId;
  specialAbility: SpecialAbilityId;
  positionRank: FighterState['positionRank'];
  hitsRemaining: number;
  maxHits: number;
  alive: boolean;
  attackCooldown: number;
  attackMaxCooldown: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  stormCooldown: number;
  stormMaxCooldown: number;
  canUseStorm: boolean;
  smokeBombCooldown: number;
  smokeBombMaxCooldown: number;
  smokeStealthActive: boolean;
  smokeBlinded: boolean;
  smokeBlindTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  activeCounterPotion: PotionId | null;
  activeCounterTimer: number;
  guardStamina: number;
  maxGuardStamina: number;
  guardActive: boolean;
  isGuarding: boolean;
  parryWindowActive: boolean;
  isHeavyWindup: boolean;
  isStaggered: boolean;
  staggerTimer: number;
  flowCount: number;
  flowCombo: number;
  invulnActive: boolean;
  actionProgress: number;
  comboStep: 0 | 1 | 2;
  riposteReady: boolean;
  spiritSurgeTimer: number;
  zenOverdrive: boolean;
  lastBreath: boolean;
  potions: Record<PotionId, number>;
  infinitePotions: boolean;
}

export interface MatchHudSnapshot {
  mode: CombatMode;
  practiceMode: boolean;
  phase: MatchState['phase'];
  introCountdown: 3 | 2 | 1 | 0;
  koSlowMoActive: boolean;
  hitstopActive: boolean;
  lastHitTension: boolean;
  enemyStaggered: boolean;
  elapsedTime: number;
  aliveCount: number;
  totalCount: number;
  player: FighterHudSummary | null;
  allyAcer: FighterHudSummary | null;
  enemies: FighterHudSummary[];
  spiritOrb: SpiritOrbState;
  playerSmokeScreenActive: boolean;
  stormActive: boolean;
  stormRadius: number;
  bounty: MatchBounty | null;
  incomingAlert: IncomingSpecialAlert | null;
  outcome: 'victory' | 'defeat' | null;
  winnerNames: string[];
  wonWithAcer: boolean;
  combatStats: MatchCombatStats;
  tournamentRound?: 1 | 2 | 3;
  dungeonFloor?: number;
  dungeonGateOpen?: boolean;
  dungeonGateX?: number;
  dungeonGateZ?: number;
  dungeonClearedFloors?: number;
}

interface PersistedSave {
  activeProfileId: ProfileId;
  profiles: Record<ProfileId, ProfileState>;
  selectedMode: CombatMode;
  allyAcer: boolean;
  muted: boolean;
  musicVolume?: number;
  sfxVolume?: number;
  hapticsEnabled?: boolean;
  viewMode?: ViewMode;
  reducedMotion?: boolean;
  highContrast?: boolean;
}

function clampUnit(v: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.min(1, Math.max(0, v));
}

export function hydrateProfile(
  defaults: ProfileState,
  saved?: Partial<ProfileState> | null,
): ProfileState {
  const merged: ProfileState = {
    ...defaults,
    ...(saved ?? {}),
    potions: {
      ...defaults.potions,
      ...(saved?.potions ?? {}),
    },
    lightningUnlocked:
      typeof saved?.lightningUnlocked === 'boolean'
        ? saved.lightningUnlocked
        : Boolean(defaults.lightningUnlocked),
    fireballUnlocked:
      typeof saved?.fireballUnlocked === 'boolean'
        ? saved.fireballUnlocked
        : Boolean(defaults.fireballUnlocked),
    winStreak: typeof saved?.winStreak === 'number' && Number.isFinite(saved.winStreak)
      ? Math.max(0, Math.floor(saved.winStreak))
      : 0,
    bestWinStreak:
      typeof saved?.bestWinStreak === 'number' && Number.isFinite(saved.bestWinStreak)
        ? Math.max(0, Math.floor(saved.bestWinStreak))
        : 0,
    tournamentWins:
      typeof saved?.tournamentWins === 'number' && Number.isFinite(saved.tournamentWins)
        ? Math.max(0, Math.floor(saved.tournamentWins))
        : 0,
    shadowKingWins:
      typeof saved?.shadowKingWins === 'number' && Number.isFinite(saved.shadowKingWins)
        ? Math.max(0, Math.floor(saved.shadowKingWins))
        : typeof saved?.shadowKingDefeats === 'number' && Number.isFinite(saved.shadowKingDefeats)
          ? Math.max(0, Math.floor(saved.shadowKingDefeats))
          : 0,
    bestDungeonFloor:
      typeof saved?.bestDungeonFloor === 'number' && Number.isFinite(saved.bestDungeonFloor)
        ? Math.max(0, Math.floor(saved.bestDungeonFloor))
        : 0,
  };
  merged.shadowKingDefeats = Math.max(merged.shadowKingDefeats ?? 0, merged.shadowKingWins);

  // Smoothly upgrade legacy saved peter_admin profiles to Infinite Armor (Tiers #1-#10) + Shop Weapons + 5000 HB + 10 potions each
  if (defaults.id === 'peter_admin' && !merged.unlockedArmors.includes('infinite')) {
    const nextArmors = [...merged.unlockedArmors];
    for (const a of defaults.unlockedArmors) {
      if (!nextArmors.includes(a)) nextArmors.push(a);
    }
    const nextWeaponTiers = [...merged.unlockedWeaponTiers];
    for (const wt of defaults.unlockedWeaponTiers) {
      if (!nextWeaponTiers.includes(wt)) nextWeaponTiers.push(wt);
    }
    const nextWeapons = [...merged.unlockedWeapons];
    for (const w of defaults.unlockedWeapons) {
      if (!nextWeapons.includes(w)) nextWeapons.push(w);
    }
    merged.subtitle = defaults.subtitle;
    merged.unlockedArmors = nextArmors;
    merged.unlockedWeaponTiers = nextWeaponTiers;
    merged.unlockedWeapons = nextWeapons;
    merged.hydrobucks = Math.max(merged.hydrobucks, 5000);
    merged.potions = {
      flame_resistance_potion: Math.max(merged.potions.flame_resistance_potion ?? 0, 10),
      water_bottle: Math.max(merged.potions.water_bottle ?? 0, 10),
      gold_resistance_potion: Math.max(merged.potions.gold_resistance_potion ?? 0, 10),
    };
    if (merged.equippedArmor === 'emerald') {
      merged.equippedArmor = 'infinite';
    }
    if (merged.equippedWeaponTier === 'emerald') {
      merged.equippedWeaponTier = 'infinite';
    }
  }

  // Always keep acer_creator subtitle in sync with current Creator maxHits (30 Hits)
  if (defaults.id === 'acer_creator') {
    merged.subtitle = defaults.subtitle;
  } else {
    // Golden Crown is Creator-only: strip from non-Creator persisted saves and fall back safely if equipped
    merged.unlockedArmors = merged.unlockedArmors.filter((t) => !TIERS[t]?.creatorOnly);
    merged.unlockedWeaponTiers = merged.unlockedWeaponTiers.filter((t) => !TIERS[t]?.creatorOnly);
    if (TIERS[merged.equippedArmor]?.creatorOnly) {
      merged.equippedArmor = merged.unlockedArmors.includes('shadow_king')
        ? 'shadow_king'
        : defaults.equippedArmor;
    }
    if (TIERS[merged.equippedWeaponTier]?.creatorOnly) {
      merged.equippedWeaponTier = merged.unlockedWeaponTiers.includes('shadow_king')
        ? 'shadow_king'
        : defaults.equippedWeaponTier;
    }
  }

  return merged;
}

function loadPersistedSave(): PersistedSave | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedSave>;
    const defaults = createDefaultProfiles();
    const mergedProfiles: Record<ProfileId, ProfileState> = {
      normal: hydrateProfile(defaults.normal, parsed.profiles?.normal),
      peter_admin: hydrateProfile(defaults.peter_admin, parsed.profiles?.peter_admin),
      // Always enforce Creator perks on Acer's profile
      acer_creator: {
        ...hydrateProfile(defaults.acer_creator, parsed.profiles?.acer_creator),
        position: 'creator',
        infiniteHydrobucks: true,
        infinitePotions: true,
      },
    };
    const activeProfileId: ProfileId =
      parsed.activeProfileId && parsed.activeProfileId in mergedProfiles
        ? parsed.activeProfileId
        : 'normal';
    const selectedMode: CombatMode = parsed.selectedMode ?? '1v1';
    const viewMode: ViewMode =
      parsed.viewMode === '3d' || parsed.viewMode === '2.5d' || parsed.viewMode === '2d'
        ? parsed.viewMode
        : '3d';
    return {
      activeProfileId,
      profiles: mergedProfiles,
      selectedMode,
      allyAcer: Boolean(parsed.allyAcer),
      muted: Boolean(parsed.muted),
      musicVolume:
        typeof parsed.musicVolume === 'number' ? clampUnit(parsed.musicVolume, 0.55) : 0.55,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? clampUnit(parsed.sfxVolume, 0.85) : 0.85,
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      viewMode,
      reducedMotion: Boolean(parsed.reducedMotion),
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return null;
  }
}

function savePersistedState(state: PersistedSave): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or privacy mode errors
  }
}

export function buildMatchHudSnapshot(match: MatchState): MatchHudSnapshot {
  const mapFighter = (f: FighterState): FighterHudSummary => {
    const weaponTierScale = TIERS[f.weaponTier].cooldownScale;
    const armorTierScale = TIERS[f.armorTier].cooldownScale;
    return {
      id: f.id,
      isPlayer: f.isPlayer,
      isAllyAcer: f.isAllyAcer,
      isBoss: f.isBoss,
      bossPhase: f.bossPhase,
      displayName: f.displayName,
      weaponId: f.weaponId,
      secondaryWeaponId: f.secondaryWeaponId,
      armorTier: f.armorTier,
      specialAbility: f.specialAbility,
      positionRank: f.positionRank,
      hitsRemaining: f.hitsRemaining,
      maxHits: f.maxHits,
      alive: f.alive,
      attackCooldown: f.attackCooldown,
      attackMaxCooldown: WEAPONS[f.weaponId].cooldown * weaponTierScale,
      specialCooldown: f.specialCooldown,
      specialMaxCooldown: SPECIAL_ABILITIES[f.specialAbility].cooldown * armorTierScale,
      stormCooldown: f.stormCooldown,
      stormMaxCooldown: STORM_COOLDOWN_SECONDS,
      canUseStorm: f.canUseStorm,
      smokeBombCooldown: f.smokeBombCooldown,
      smokeBombMaxCooldown: SMOKE_BOMB_COOLDOWN,
      smokeStealthActive: f.smokeStealthTimer > 0,
      smokeBlinded: f.smokeBlindTimer > 0,
      smokeBlindTimer: f.smokeBlindTimer,
      dashCooldown: f.dashCooldown,
      dashMaxCooldown: DASH_COOLDOWN,
      activeCounterPotion: f.activeCounterPotion,
      activeCounterTimer: f.activeCounterTimer,
      guardStamina: f.guardStamina,
      maxGuardStamina: f.maxGuardStamina,
      guardActive: f.guardActive,
      isGuarding: f.guardActive,
      parryWindowActive: f.guardActive && f.parryWindowTimer > 0,
      isHeavyWindup: f.heavyPending || f.action === 'heavy_windup',
      isStaggered: f.action === 'staggered' || f.action === 'guard_broken',
      staggerTimer:
        f.action === 'staggered' || f.action === 'guard_broken' ? f.actionTimer : 0,
      flowCount: f.flowCount,
      flowCombo: f.flowCount,
      invulnActive: f.invulnTimer > 0,
      actionProgress: f.actionProgress,
      comboStep: f.comboStep,
      riposteReady: f.riposteTimer > 0,
      spiritSurgeTimer: f.spiritSurgeTimer,
      zenOverdrive: f.zenOverdrive,
      lastBreath: f.lastBreath,
      potions: { ...f.potions },
      infinitePotions: f.infinitePotions,
    };
  };

  const player = match.fighters.find((f) => f.isPlayer);
  const allyAcer = match.fighters.find((f) => f.isAllyAcer);
  const enemies = match.fighters.filter((f) => !f.isPlayer && !f.isAllyAcer).map(mapFighter);

  return {
    mode: match.mode,
    practiceMode: match.practiceMode,
    phase: match.phase,
    introCountdown: match.introCountdown,
    koSlowMoActive: match.phase === 'ko_finish',
    hitstopActive: match.hitstopActive,
    lastHitTension: match.lastHitTension,
    enemyStaggered: enemies.some((e) => e.alive && e.isStaggered),
    elapsedTime: match.elapsedTime,
    aliveCount: match.fighters.filter((f) => f.alive).length,
    totalCount: match.fighters.length,
    player: player ? mapFighter(player) : null,
    allyAcer: allyAcer ? mapFighter(allyAcer) : null,
    enemies,
    spiritOrb: { ...match.spiritOrb },
    playerSmokeScreenActive: Boolean(
      player && match.smokeClouds.some((c) => c.teamId === player.teamId),
    ),
    stormActive: match.stormActive,
    stormRadius: match.stormRadius,
    bounty: match.bounty ? { ...match.bounty } : null,
    incomingAlert: match.incomingAlert ? { ...match.incomingAlert } : null,
    outcome: match.outcome,
    winnerNames: [...match.winnerNames],
    wonWithAcer: match.wonWithAcer,
    combatStats: { ...match.combatStats },
    tournamentRound: match.tournamentRound,
    dungeonFloor: match.dungeonFloor,
    dungeonGateOpen: match.dungeonGateOpen,
    dungeonGateX: match.dungeonGateX,
    dungeonGateZ: match.dungeonGateZ,
    dungeonClearedFloors: match.dungeonClearedFloors,
  };
}

let bannerSeq = 1;

export interface PurchaseResult {
  ok: boolean;
  reason?: string;
}

export type ArmoryPreviewKind = 'weapon_flourish' | 'armor_equip' | 'special_preview';

export interface ArmoryPreviewEvent {
  nonce: number;
  kind: ArmoryPreviewKind;
  weaponId?: WeaponId;
  tierId?: TierId;
  abilityId?: SpecialAbilityId;
}

export interface GameState {
  phase: GamePhase;
  activeProfileId: ProfileId;
  creatorUnlocked: boolean;
  adminUnlocked: boolean;
  profiles: Record<ProfileId, ProfileState>;
  selectedMode: CombatMode;
  allyAcer: boolean;
  viewMode: ViewMode;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  paused: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  showTouchControls: boolean;
  showWireframe: boolean;
  showStats: boolean;
  cameraResetNonce: number;
  matchNonce: number;
  telemetry: RenderTelemetry;

  activeMatch: MatchState | null;
  matchHud: MatchHudSnapshot | null;
  tournament: TournamentBracketState | null;
  lastPrize: PrizeDrop | null;
  banners: CalloutBanner[];
  armoryPreviewEvent: ArmoryPreviewEvent | null;
  armoryPreviewArmor: TierId | null;
  armoryPreviewWeapon: WeaponId | null;
  hasUnseenArmoryUnlock: boolean;

  // Helpers / selectors
  getActiveProfile: () => ProfileState;

  // Navigation & settings
  setPhase: (phase: GamePhase) => void;
  openArmory: () => void;
  closeArmory: () => void;
  toggleWireframe: () => void;
  toggleStats: () => void;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setMusicVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  toggleHaptics: () => void;
  setPaused: (paused: boolean) => void;
  togglePaused: () => void;
  toggleReducedMotion: () => void;
  toggleHighContrast: () => void;
  setViewMode: (viewMode: ViewMode) => void;
  cycleViewMode: () => void;
  toggleTouchControls: () => void;
  requestCameraReset: () => void;
  setTelemetry: (telemetry: RenderTelemetry) => void;

  // Profile & Mode
  switchProfile: (profileId: ProfileId) => void;
  unlockCreatorProfile: (code: string) => boolean;
  unlockAdminProfile: (code: string) => boolean;
  setMode: (mode: CombatMode) => void;
  setAllyAcer: (enabled: boolean) => void;
  resetProfiles: () => void;

  // Shop & Loadout
  buyArmor: (tierId: TierId) => PurchaseResult;
  buyWeapon: (weaponId: WeaponId) => PurchaseResult;
  buyPotion: (potionId: PotionId) => PurchaseResult;
  equipArmor: (tierId: TierId) => void;
  equipWeapon: (weaponId: WeaponId) => void;
  equipWeaponTier: (tierId: TierId) => void;
  equipSpecial: (abilityId: SpecialAbilityId) => void;
  triggerArmoryPreview: (
    kind: ArmoryPreviewKind,
    payload?: { weaponId?: WeaponId; tierId?: TierId; abilityId?: SpecialAbilityId },
  ) => void;
  setArmoryPreviewArmor: (tierId: TierId | null) => void;
  setArmoryPreviewWeapon: (weaponId: WeaponId | null) => void;
  clearArmoryPreview: () => void;

  // Match lifecycle
  startBattle: (modeOverride?: CombatMode) => void;
  startSparringDojo: () => void;
  nextTournamentRound: () => void;
  rematch: () => void;
  equipPrizeAndRematch: () => void;
  returnToTitle: () => void;
  syncMatchHud: (match: MatchState) => void;
  handleCombatEvents: (events: CombatEvent[], match: MatchState) => void;
  pushBanner: (
    kind: CalloutBanner['kind'],
    text: string,
    subtext?: string,
    accentHex?: string,
    durationMs?: number,
  ) => void;
  pruneBanners: (now?: number) => void;
}

const initialPersisted = loadPersistedSave();
const initialCreatorUnlocked = loadCreatorUnlocked();
const initialAdminUnlocked = loadAdminUnlocked();
const initialProfiles = initialPersisted?.profiles ?? createDefaultProfiles();
const rawInitialProfileId: ProfileId = initialPersisted?.activeProfileId ?? 'normal';
const initialProfileId: ProfileId =
  (rawInitialProfileId === 'acer_creator' && !initialCreatorUnlocked) ||
  (rawInitialProfileId === 'peter_admin' && !initialAdminUnlocked)
    ? 'normal'
    : rawInitialProfileId;
const initialMode: CombatMode = initialPersisted?.selectedMode ?? '1v1';
const initialAllyAcer = initialPersisted?.allyAcer ?? false;
const initialMuted = initialPersisted?.muted ?? false;
const initialMusicVolume = initialPersisted?.musicVolume ?? 0.55;
const initialSfxVolume = initialPersisted?.sfxVolume ?? 0.85;
const initialHapticsEnabled = initialPersisted?.hapticsEnabled ?? true;
const initialViewMode: ViewMode = initialPersisted?.viewMode ?? '3d';
const initialReducedMotion = initialPersisted?.reducedMotion ?? false;
const initialHighContrast = initialPersisted?.highContrast ?? false;

const VIEW_MODE_CYCLE: readonly ViewMode[] = ['3d', '2.5d', '2d'];

function persistFromState(s: GameState): void {
  savePersistedState({
    activeProfileId: s.activeProfileId,
    profiles: s.profiles,
    selectedMode: s.selectedMode,
    allyAcer: s.allyAcer,
    muted: s.muted,
    musicVolume: s.musicVolume,
    sfxVolume: s.sfxVolume,
    hapticsEnabled: s.hapticsEnabled,
    viewMode: s.viewMode,
    reducedMotion: s.reducedMotion,
    highContrast: s.highContrast,
  });
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'title',
  activeProfileId: initialProfileId,
  creatorUnlocked: initialCreatorUnlocked,
  adminUnlocked: initialAdminUnlocked,
  profiles: initialProfiles,
  selectedMode: initialMode,
  allyAcer: initialAllyAcer,
  viewMode: initialViewMode,
  muted: initialMuted,
  musicVolume: initialMusicVolume,
  sfxVolume: initialSfxVolume,
  hapticsEnabled: initialHapticsEnabled,
  paused: false,
  reducedMotion: initialReducedMotion,
  highContrast: initialHighContrast,
  showTouchControls: false,
  showWireframe: false,
  showStats: true,
  cameraResetNonce: 0,
  matchNonce: 0,
  telemetry: { fps: 0, drawCalls: 0, triangles: 0 },

  activeMatch: null,
  matchHud: null,
  tournament: null,
  lastPrize: null,
  banners: [],
  armoryPreviewEvent: null,
  armoryPreviewArmor: null,
  armoryPreviewWeapon: null,
  hasUnseenArmoryUnlock: false,

  getActiveProfile: () => {
    const s = get();
    return s.profiles[s.activeProfileId];
  },

  setPhase: (phase) => set({ phase }),
  openArmory: () => set({ phase: 'armory', hasUnseenArmoryUnlock: false }),
  closeArmory: () => set({ phase: 'title', armoryPreviewArmor: null, armoryPreviewWeapon: null }),
  toggleWireframe: () => set((s) => ({ showWireframe: !s.showWireframe })),
  toggleStats: () => set((s) => ({ showStats: !s.showStats })),
  toggleMute: () => {
    set((s) => ({ muted: !s.muted }));
    persistFromState(get());
  },
  setMuted: (muted) => {
    set({ muted });
    persistFromState(get());
  },
  setMusicVolume: (volume) => {
    set({ musicVolume: clampUnit(volume, 0.55) });
    persistFromState(get());
  },
  setSfxVolume: (volume) => {
    set({ sfxVolume: clampUnit(volume, 0.85) });
    persistFromState(get());
  },
  setHapticsEnabled: (enabled) => {
    set({ hapticsEnabled: enabled });
    persistFromState(get());
  },
  toggleHaptics: () => {
    set((s) => ({ hapticsEnabled: !s.hapticsEnabled }));
    persistFromState(get());
  },
  setPaused: (paused) => set({ paused }),
  togglePaused: () => set((s) => ({ paused: !s.paused })),
  toggleReducedMotion: () => {
    set((s) => ({ reducedMotion: !s.reducedMotion }));
    persistFromState(get());
  },
  toggleHighContrast: () => {
    set((s) => ({ highContrast: !s.highContrast }));
    persistFromState(get());
  },
  setViewMode: (viewMode) => {
    set({ viewMode });
    persistFromState(get());
  },
  cycleViewMode: () => {
    const current = get().viewMode;
    const idx = VIEW_MODE_CYCLE.indexOf(current);
    const next = VIEW_MODE_CYCLE[(idx + 1) % VIEW_MODE_CYCLE.length];
    set({ viewMode: next });
    persistFromState(get());
  },
  toggleTouchControls: () => set((s) => ({ showTouchControls: !s.showTouchControls })),
  requestCameraReset: () => set((s) => ({ cameraResetNonce: s.cameraResetNonce + 1 })),
  setTelemetry: (telemetry) => set({ telemetry }),

  switchProfile: (profileId) => {
    if (profileId === 'acer_creator' && !get().creatorUnlocked) {
      return;
    }
    if (profileId === 'peter_admin' && !get().adminUnlocked) {
      return;
    }
    set((s) => ({
      activeProfileId: profileId,
      allyAcer: profileId === 'acer_creator' ? false : s.allyAcer,
      tournament: null,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      hasUnseenArmoryUnlock: false,
    }));
    persistFromState(get());
  },

  unlockCreatorProfile: (code) => {
    if (!verifyCreatorAccessCode(code)) {
      return false;
    }
    saveCreatorUnlocked(true);
    set({
      creatorUnlocked: true,
      activeProfileId: 'acer_creator',
      allyAcer: false,
      tournament: null,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      hasUnseenArmoryUnlock: false,
    });
    persistFromState(get());
    return true;
  },

  unlockAdminProfile: (code) => {
    if (!verifyAdminAccessCode(code)) {
      return false;
    }
    saveAdminUnlocked(true);
    set({
      adminUnlocked: true,
      activeProfileId: 'peter_admin',
      tournament: null,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      hasUnseenArmoryUnlock: false,
    });
    persistFromState(get());
    return true;
  },

  setMode: (mode) => {
    set({ selectedMode: mode });
    persistFromState(get());
  },

  setAllyAcer: (enabled) => {
    set((s) => ({
      allyAcer: s.activeProfileId === 'acer_creator' ? false : enabled,
    }));
    persistFromState(get());
  },

  resetProfiles: () => {
    const fresh = createDefaultProfiles();
    set({
      profiles: fresh,
      activeProfileId: 'normal',
      selectedMode: '1v1',
      allyAcer: false,
      tournament: null,
      lastPrize: null,
      hasUnseenArmoryUnlock: false,
    });
    persistFromState(get());
  },

  buyArmor: (tierId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const spec = TIERS[tierId];
    if (!spec) return { ok: false, reason: 'Unknown armor tier.' };
    if (profile.unlockedArmors.includes(tierId)) {
      return { ok: false, reason: 'Already unlocked.' };
    }
    if (spec.creatorOnly && profile.position !== 'creator') {
      return { ok: false, reason: 'Golden Crown is exclusive to Creator (Acer)!' };
    }
    if (spec.winOnly) {
      return { ok: false, reason: 'This armor can only be won in battle!' };
    }
    if (!profile.infiniteHydrobucks && profile.hydrobucks < spec.price) {
      return { ok: false, reason: 'Not enough Hydrobucks.' };
    }

    const updated: ProfileState = {
      ...profile,
      hydrobucks: profile.infiniteHydrobucks ? profile.hydrobucks : profile.hydrobucks - spec.price,
      unlockedArmors: [...profile.unlockedArmors, tierId],
      unlockedWeaponTiers: profile.unlockedWeaponTiers.includes(tierId)
        ? profile.unlockedWeaponTiers
        : [...profile.unlockedWeaponTiers, tierId],
      equippedArmor: tierId,
      equippedWeaponTier: tierId,
    };

    set({
      profiles: { ...s.profiles, [profile.id]: updated },
    });
    persistFromState(get());
    get().triggerArmoryPreview('armor_equip', { tierId });
    return { ok: true };
  },

  buyWeapon: (weaponId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const spec = WEAPONS[weaponId];
    if (!spec) return { ok: false, reason: 'Unknown weapon.' };
    if (profile.unlockedWeapons.includes(weaponId)) {
      return { ok: false, reason: 'Already unlocked.' };
    }
    if (spec.creatorOnly) {
      return { ok: false, reason: 'Shurikens are exclusive to Creator (Acer)!' };
    }
    if (spec.winOnly) {
      return { ok: false, reason: 'Trident can only be won in battle!' };
    }
    if (!profile.infiniteHydrobucks && profile.hydrobucks < spec.price) {
      return { ok: false, reason: 'Not enough Hydrobucks.' };
    }

    const updated: ProfileState = {
      ...profile,
      hydrobucks: profile.infiniteHydrobucks ? profile.hydrobucks : profile.hydrobucks - spec.price,
      unlockedWeapons: [...profile.unlockedWeapons, weaponId],
      equippedWeapon: weaponId,
    };

    set({
      profiles: { ...s.profiles, [profile.id]: updated },
    });
    persistFromState(get());
    get().triggerArmoryPreview('weapon_flourish', { weaponId });
    return { ok: true };
  },

  buyPotion: (potionId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const spec = POTIONS[potionId];
    if (!spec) return { ok: false, reason: 'Unknown potion.' };
    if (profile.infinitePotions) {
      return { ok: true };
    }
    if (!profile.infiniteHydrobucks && profile.hydrobucks < spec.price) {
      return { ok: false, reason: 'Not enough Hydrobucks.' };
    }

    const updated: ProfileState = {
      ...profile,
      hydrobucks: profile.infiniteHydrobucks ? profile.hydrobucks : profile.hydrobucks - spec.price,
      potions: {
        ...profile.potions,
        [potionId]: (profile.potions[potionId] ?? 0) + 1,
      },
    };

    set({
      profiles: { ...s.profiles, [profile.id]: updated },
    });
    persistFromState(get());
    return { ok: true };
  },

  equipArmor: (tierId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    if (TIERS[tierId]?.creatorOnly && profile.position !== 'creator') return;
    if (!profile.unlockedArmors.includes(tierId)) return;
    const updated: ProfileState = {
      ...profile,
      equippedArmor: tierId,
      equippedWeaponTier: profile.unlockedWeaponTiers.includes(tierId)
        ? tierId
        : profile.equippedWeaponTier,
    };
    set({
      profiles: { ...s.profiles, [profile.id]: updated },
      armoryPreviewArmor: null,
    });
    persistFromState(get());
    get().triggerArmoryPreview('armor_equip', { tierId });
  },

  equipWeapon: (weaponId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    if (!profile.unlockedWeapons.includes(weaponId)) return;
    const updated: ProfileState = {
      ...profile,
      equippedWeapon: weaponId,
    };
    set({
      profiles: { ...s.profiles, [profile.id]: updated },
      armoryPreviewWeapon: null,
    });
    persistFromState(get());
    get().triggerArmoryPreview('weapon_flourish', { weaponId });
  },

  equipWeaponTier: (tierId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    if (TIERS[tierId]?.creatorOnly && profile.position !== 'creator') return;
    if (!profile.unlockedWeaponTiers.includes(tierId)) return;
    const updated: ProfileState = {
      ...profile,
      equippedWeaponTier: tierId,
    };
    set({ profiles: { ...s.profiles, [profile.id]: updated } });
    persistFromState(get());
  },

  equipSpecial: (abilityId) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const updated: ProfileState = {
      ...profile,
      equippedSpecial: abilityId,
    };
    set({ profiles: { ...s.profiles, [profile.id]: updated } });
    persistFromState(get());
    get().triggerArmoryPreview('special_preview', { abilityId });
  },

  triggerArmoryPreview: (kind, payload) => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const nextNonce = (s.armoryPreviewEvent?.nonce ?? 0) + 1;
    set({
      armoryPreviewEvent: {
        nonce: nextNonce,
        kind,
        weaponId: payload?.weaponId ?? s.armoryPreviewWeapon ?? profile.equippedWeapon,
        tierId: payload?.tierId ?? s.armoryPreviewArmor ?? profile.equippedArmor,
        abilityId: payload?.abilityId ?? profile.equippedSpecial,
      },
    });
  },

  setArmoryPreviewArmor: (tierId) => {
    set({ armoryPreviewArmor: tierId });
    if (tierId) {
      get().triggerArmoryPreview('armor_equip', { tierId });
    }
  },

  setArmoryPreviewWeapon: (weaponId) => {
    set({ armoryPreviewWeapon: weaponId });
    if (weaponId) {
      get().triggerArmoryPreview('weapon_flourish', { weaponId });
    }
  },

  clearArmoryPreview: () => set({ armoryPreviewArmor: null, armoryPreviewWeapon: null }),

  startBattle: (modeOverride) => {
    const s = get();
    const mode = modeOverride ?? s.selectedMode;
    const profile = s.profiles[s.activeProfileId];

    let tournament = s.tournament;
    let tournamentOpponent = null;
    let tournamentRound: 1 | 2 | 3 | undefined;

    if (mode === 'tournament') {
      if (!tournament || tournament.completed) {
        tournament = createTournamentBracket(profile);
      }
      tournamentRound = tournament.round;
      tournamentOpponent =
        tournament.participants.find((p) => p.id === tournament?.currentOpponentId) ?? null;
    } else {
      tournament = null;
    }

    const match = createMatch({
      mode,
      profile,
      allyAcer: s.allyAcer,
      tournamentRound,
      tournamentOpponent,
    });

    const startBanner: CalloutBanner = {
      id: ++bannerSeq,
      kind: 'start',
      text: BATTLE_START_CALLOUT,
      subtext:
        mode === 'tournament' && tournament
          ? `${tournament.roundName} · Round ${tournament.round}/3`
          : undefined,
      accentHex: '#ef4444',
      expiresAt: Date.now() + 2100,
    };

    set({
      phase: 'battle',
      paused: false,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      selectedMode: mode,
      tournament,
      activeMatch: match,
      matchHud: buildMatchHudSnapshot(match),
      lastPrize: null,
      banners: [startBanner],
      matchNonce: s.matchNonce + 1,
    });
  },

  startSparringDojo: () => {
    const s = get();
    const profile = s.profiles[s.activeProfileId];
    const match = createMatch({
      mode: '1v1',
      profile,
      practiceMode: true,
    });

    const startBanner: CalloutBanner = {
      id: ++bannerSeq,
      kind: 'start',
      text: 'SPARRING DOJO',
      subtext: 'Practice Combos, Parries, Wall Slams & Potions · Zero Streak Risk!',
      accentHex: '#38bdf8',
      expiresAt: Date.now() + 2100,
    };

    set({
      phase: 'battle',
      paused: false,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      tournament: null,
      activeMatch: match,
      matchHud: buildMatchHudSnapshot(match),
      lastPrize: null,
      banners: [startBanner],
      matchNonce: s.matchNonce + 1,
    });
  },

  nextTournamentRound: () => {
    const s = get();
    if (!s.tournament || s.tournament.completed) {
      get().startBattle('tournament');
      return;
    }
    get().startBattle('tournament');
  },

  rematch: () => {
    const s = get();
    if (s.selectedMode === 'tournament' && s.tournament?.completed) {
      set({ tournament: null });
    }
    get().startBattle(s.selectedMode);
  },

  equipPrizeAndRematch: () => {
    const s = get();
    const prize = s.lastPrize;
    const profile = s.profiles[s.activeProfileId];

    if (prize) {
      const nextArmor = prize.unlockedArmors[0];
      const nextWeapon = prize.unlockedWeapons[0];
      const nextWeaponTier = prize.unlockedWeaponTiers[0] ?? nextArmor;

      const updated: ProfileState = {
        ...profile,
        equippedArmor:
          nextArmor && profile.unlockedArmors.includes(nextArmor)
            ? nextArmor
            : profile.equippedArmor,
        equippedWeapon:
          nextWeapon && profile.unlockedWeapons.includes(nextWeapon)
            ? nextWeapon
            : profile.equippedWeapon,
        equippedWeaponTier:
          nextWeaponTier && profile.unlockedWeaponTiers.includes(nextWeaponTier)
            ? nextWeaponTier
            : profile.equippedWeaponTier,
      };

      set({
        profiles: { ...s.profiles, [profile.id]: updated },
        hasUnseenArmoryUnlock: false,
      });
      persistFromState(get());
      soundEngine.playEquipClang();
    } else {
      set({ hasUnseenArmoryUnlock: false });
    }

    const latest = get();
    if (latest.selectedMode === 'tournament' && latest.tournament && !latest.tournament.completed) {
      latest.nextTournamentRound();
    } else {
      latest.rematch();
    }
  },

  returnToTitle: () => {
    set({
      phase: 'title',
      paused: false,
      armoryPreviewArmor: null,
      armoryPreviewWeapon: null,
      activeMatch: null,
      matchHud: null,
      lastPrize: null,
      banners: [],
    });
  },

  syncMatchHud: (match) => {
    set({ matchHud: buildMatchHudSnapshot(match) });
  },

  handleCombatEvents: (events, match) => {
    if (events.length === 0) return;

    const s = get();
    const now = Date.now();
    const newBanners: CalloutBanner[] = [];
    let profileChanged = false;
    let profile = s.profiles[s.activeProfileId];
    let tournament = s.tournament;
    let lastPrize = s.lastPrize;
    let hasUnseenArmoryUnlock = s.hasUnseenArmoryUnlock;

    for (const ev of events) {
      if (ev.type === 'battle_start') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'start',
          text: BATTLE_START_CALLOUT,
          accentHex: '#ef4444',
          expiresAt: now + 1100,
        });
      } else if (ev.type === 'action_feedback' && ev.fighterId === 'player') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'info',
          text: ev.message,
          accentHex: ev.kind === 'potion_already_active' ? '#38bdf8' : '#f59e0b',
          expiresAt: now + 1300,
        });
      } else if (ev.type === 'perfect_parry') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: 'PERFECT PARRY!',
          subtext:
            ev.defenderId === 'player'
              ? `+35% SPECIAL · FLOW x${ev.flowCount}`
              : `${ev.defenderName} parried ${ev.attackerName}!`,
          accentHex: '#ffd700',
          expiresAt: now + 1500,
        });
      } else if (ev.type === 'guard_break') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'ko',
          text: 'GUARD BREAK!',
          subtext: `${ev.defenderName}'s guard shattered!`,
          accentHex: '#f97316',
          expiresAt: now + 1500,
        });
      } else if (ev.type === 'projectile_deflect') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: 'DEFLECT!',
          subtext: '+35% SPECIAL · RETURN TO SENDER!',
          accentHex: '#ffd700',
          expiresAt: now + 1350,
        });
      } else if (ev.type === 'spirit_orb_spawn') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'info',
          text: 'SPIRIT ORB APPEARED!',
          subtext: 'Contest the center ring for +40% Special & +1 Guard!',
          accentHex: '#f59e0b',
          expiresAt: now + 1800,
        });
      } else if (ev.type === 'spirit_orb_pickup') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: `${ev.displayName.toUpperCase()} · SPIRIT SURGE!`,
          subtext: '+20% SPEED · FULL GUARD · +40% SPECIAL!',
          accentHex: '#fbbf24',
          expiresAt: now + 1700,
        });
      } else if (ev.type === 'wall_slam') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: ev.isPillar ? 'PILLAR SLAM!' : 'WALL SLAM!',
          subtext: `${ev.defenderName} staggered! +1 FLOW`,
          accentHex: '#f97316',
          expiresAt: now + 1350,
        });
      } else if (ev.type === 'zen_overdrive') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: 'ZEN OVERDRIVE!',
          subtext: `${ev.displayName} reached 5× FLOW! +15% DASH · FASTER SPECIAL`,
          accentHex: '#ffd700',
          expiresAt: now + 1700,
        });
      } else if (ev.type === 'last_breath') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'ko',
          text: 'LAST BREATH!',
          subtext: `${ev.displayName} at 1 HIT — +10% SPEED · WIDER PARRY!`,
          accentHex: '#dc2626',
          expiresAt: now + 1600,
        });
      } else if (ev.type === 'bounty_complete') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: 'BOUNTY COMPLETE!',
          subtext:
            ev.rewardHb > 0 ? `${ev.title} (+${ev.rewardHb} HB on Victory)` : ev.title,
          accentHex: '#ffd700',
          expiresAt: now + 1900,
        });
      } else if (ev.type === 'multi_kill') {
        const awardHb =
          ev.fighterId === 'player' && !profile.infiniteHydrobucks ? ev.bonusHb : 0;
        if (awardHb > 0) {
          profile = { ...profile, hydrobucks: profile.hydrobucks + awardHb };
          profileChanged = true;
        }
        newBanners.push({
          id: ++bannerSeq,
          kind: 'ko',
          text: ev.label,
          subtext: awardHb > 0 ? `+${awardHb} HB MULTI-KILL BONUS!` : `${ev.count}× CONSECUTIVE KOs!`,
          accentHex: '#ffd700',
          expiresAt: now + 2100,
        });
      } else if (ev.type === 'weapon_clash') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'info',
          text: 'WEAPON CLASH!',
          subtext: 'Blades collided in sparks!',
          accentHex: '#fde047',
          expiresAt: now + 1150,
        });
      } else if (ev.type === 'boss_rage') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'ko',
          text: 'SHADOW KING ENRAGED!',
          subtext: 'PHASE II · RAGE UNLEASHED!',
          accentHex: '#dc2626',
          expiresAt: now + 2200,
        });
      } else if (ev.type === 'storm_cast') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'start',
          text: 'STORM!',
          subtext: `${ev.casterName} unleashed the Tempest!`,
          accentHex: '#38bdf8',
          expiresAt: now + 2100,
        });
      } else if (ev.type === 'dungeon_gate_open') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'info',
          text: 'NORTH GATE OPEN!',
          subtext: `Floor ${ev.floor} cleared — march North to advance!`,
          accentHex: '#10b981',
          expiresAt: now + 2400,
        });
      } else if (ev.type === 'dungeon_advance') {
        const healText = ev.healAmount > 0 ? `+${ev.healAmount} HP Healed` : 'Full HP';
        newBanners.push({
          id: ++bannerSeq,
          kind: 'start',
          text: `DUNGEON FLOOR ${ev.floor}`,
          subtext: `${healText} · +1 Potion · +${ev.bonusHb} HB banked`,
          accentHex: '#f59e0b',
          expiresAt: now + 2200,
        });
        const playerFighter = match.fighters.find((f) => f.isPlayer);
        const nextBestFloor = Math.max(profile.bestDungeonFloor ?? 0, ev.floor);
        profile = {
          ...profile,
          bestDungeonFloor: nextBestFloor,
          potions:
            playerFighter && !profile.infinitePotions
              ? { ...playerFighter.potions }
              : profile.potions,
        };
        profileChanged = true;
      } else if (ev.type === 'ko') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'ko',
          text: ev.message,
          subtext: ev.fighterId === 'player' ? 'You were knocked out!' : 'Fighter eliminated!',
          accentHex: '#dc2626',
          expiresAt: now + 2200,
        });
        if (ev.killerId === 'player') {
          profile = { ...profile, kos: profile.kos + 1 };
          profileChanged = true;
        }
      } else if (ev.type === 'special_countered') {
        newBanners.push({
          id: ++bannerSeq,
          kind: 'counter',
          text: ev.message,
          subtext: `${ev.defenderName} countered with ${POTIONS[ev.potionId].name}!${ev.rewardText ? ` ${ev.rewardText}` : ''}`,
          accentHex: '#38bdf8',
          expiresAt: now + 2000,
        });
      } else if (
        ev.type === 'potion_drink' &&
        ev.fighterId === 'player' &&
        !profile.infinitePotions &&
        !match.practiceMode
      ) {
        const playerFighter = match.fighters.find((f) => f.isPlayer);
        if (playerFighter) {
          profile = { ...profile, potions: { ...playerFighter.potions } };
          profileChanged = true;
        }
      } else if (ev.type === 'match_end' && !match.practiceMode) {
        if (ev.outcome === 'victory') {
          const nextWinStreak = (profile.winStreak ?? 0) + 1;
          const nextBestWinStreak = Math.max(profile.bestWinStreak ?? 0, nextWinStreak);
          const streakBonus = calculateWinStreakBonus(nextWinStreak, profile.infiniteHydrobucks);

          const prize = generateVictoryPrize(
            match.mode,
            profile,
            match.tournamentRound,
            Math.random,
            match.combatStats,
          );
          const winStreakPct = nextWinStreak >= 2 ? Math.min(1.0, 0.25 * (nextWinStreak - 1)) : 0;
          const winStreakBonusHb = profile.infiniteHydrobucks
            ? 0
            : Math.round(prize.hydrobucks * winStreakPct);
          const bountyBonusHb =
            match.bounty?.completed && !profile.infiniteHydrobucks ? match.bounty.rewardHb : 0;

          prize.winStreak = nextWinStreak;
          prize.streakBonus = streakBonus;
          prize.winStreakBonusHb = winStreakBonusHb;
          prize.bounty = match.bounty ? { ...match.bounty } : null;
          match.prize = prize;
          lastPrize = prize;

          const nextArmors = [...profile.unlockedArmors];
          for (const a of prize.unlockedArmors) {
            if (!nextArmors.includes(a)) nextArmors.push(a);
          }
          const nextWeapons = [...profile.unlockedWeapons];
          for (const w of prize.unlockedWeapons) {
            if (!nextWeapons.includes(w)) nextWeapons.push(w);
          }
          const nextWeaponTiers = [...profile.unlockedWeaponTiers];
          for (const wt of prize.unlockedWeaponTiers) {
            if (!nextWeaponTiers.includes(wt)) nextWeaponTiers.push(wt);
          }
          if (
            prize.unlockedArmors.length > 0 ||
            prize.unlockedWeapons.length > 0 ||
            prize.unlockedWeaponTiers.length > 0 ||
            prize.unlockedLightning ||
            prize.unlockedFireballs
          ) {
            hasUnseenArmoryUnlock = true;
          }
          const nextPotions = { ...profile.potions };
          if (!profile.infinitePotions) {
            for (const [pid, count] of Object.entries(prize.potions)) {
              const key = pid as PotionId;
              nextPotions[key] = (nextPotions[key] ?? 0) + (count ?? 0);
            }
          }

          const nextShadowKingWins =
            match.mode === 'shadow_king'
              ? (profile.shadowKingWins ?? profile.shadowKingDefeats ?? 0) + 1
              : (profile.shadowKingWins ?? profile.shadowKingDefeats ?? 0);

          profile = {
            ...profile,
            hydrobucks: profile.infiniteHydrobucks
              ? profile.hydrobucks
              : profile.hydrobucks +
                prize.hydrobucks +
                (prize.styleBonusHb ?? 0) +
                winStreakBonusHb +
                bountyBonusHb,
            unlockedArmors: nextArmors,
            unlockedWeapons: nextWeapons,
            unlockedWeaponTiers: nextWeaponTiers,
            lightningUnlocked: Boolean(profile.lightningUnlocked || prize.unlockedLightning),
            fireballUnlocked: Boolean(profile.fireballUnlocked || prize.unlockedFireballs),
            potions: nextPotions,
            wins: profile.wins + 1,
            winStreak: nextWinStreak,
            bestWinStreak: nextBestWinStreak,
            shadowKingDefeats: nextShadowKingWins,
            shadowKingWins: nextShadowKingWins,
            tournamentWins:
              match.mode === 'tournament' && match.tournamentRound === 3
                ? profile.tournamentWins + 1
                : profile.tournamentWins,
            bestDungeonFloor:
              match.mode === 'dungeon'
                ? Math.max(profile.bestDungeonFloor ?? 0, match.dungeonFloor ?? 100)
                : profile.bestDungeonFloor,
          };
          profileChanged = true;

          if (match.mode === 'tournament' && tournament) {
            tournament = advanceTournamentBracket(tournament, true);
          }
        } else {
          if (match.mode === 'dungeon') {
            const clearedFloors = match.dungeonClearedFloors ?? 0;
            const reachedFloor = match.dungeonFloor ?? 1;
            const dungeonHb = profile.infiniteHydrobucks ? 0 : 60 * clearedFloors;
            const nextBestFloor = Math.max(profile.bestDungeonFloor ?? 0, reachedFloor);
            if (clearedFloors > 0) {
              const dungeonPrize: PrizeDrop = {
                hydrobucks: dungeonHb,
                unlockedArmors: [],
                unlockedWeapons: [],
                unlockedWeaponTiers: [],
                potions: {},
                headline: `Dungeon Floor ${reachedFloor} Reached (${clearedFloors} Cleared)!`,
                isCreatorProfile: profile.infiniteHydrobucks,
                highlights: { ...match.combatStats },
              };
              match.prize = dungeonPrize;
              lastPrize = dungeonPrize;
            }
            profile = {
              ...profile,
              winStreak: 0,
              hydrobucks: profile.infiniteHydrobucks
                ? profile.hydrobucks
                : profile.hydrobucks + dungeonHb,
              bestDungeonFloor: nextBestFloor,
            };
            profileChanged = true;
          } else if ((profile.winStreak ?? 0) !== 0) {
            profile = { ...profile, winStreak: 0 };
            profileChanged = true;
          }
          if (match.mode === 'tournament' && tournament) {
            tournament = advanceTournamentBracket(tournament, false);
          }
        }
      }
    }

    const activeBanners = s.banners.filter((b) => b.expiresAt > now).concat(newBanners);

    set({
      profiles: profileChanged ? { ...s.profiles, [profile.id]: profile } : s.profiles,
      tournament,
      lastPrize,
      hasUnseenArmoryUnlock,
      banners: activeBanners,
      matchHud: buildMatchHudSnapshot(match),
    });

    if (profileChanged) {
      persistFromState(get());
    }
  },

  pushBanner: (kind, text, subtext, accentHex, durationMs = 2000) => {
    const now = Date.now();
    const banner: CalloutBanner = {
      id: ++bannerSeq,
      kind,
      text,
      subtext,
      accentHex,
      expiresAt: now + durationMs,
    };
    set((s) => ({
      banners: s.banners.filter((b) => b.expiresAt > now).concat(banner),
    }));
  },

  pruneBanners: (now = Date.now()) => {
    set((s) => {
      const next = s.banners.filter((b) => b.expiresAt > now);
      return next.length === s.banners.length ? s : { banners: next };
    });
  },
}));
