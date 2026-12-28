import React, { useEffect, useState } from 'react';
import {
  Coins,
  Crown,
  DoorOpen,
  Droplets,
  Eye,
  Flame,
  Lock,
  Shield,
  ShoppingBag,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { musicEngine } from '../audio/musicEngine';
import { soundEngine } from '../audio/soundEngine';
import {
  COMBAT_MODES,
  COMBAT_MODE_LIST,
  POSITIONS_OF_POWER,
  POTION_LIST,
  SPECIAL_ABILITIES,
  TIERS,
  WEAPONS,
  getSamuraiMasteryTitle,
} from '../game/catalog';
import type { CombatMode, PotionId, ProfileId, ViewMode } from '../game/types';
import { useGameStore } from '../store/gameStore';

export interface TitleScreenProps {
  onEnterBattle?: () => void;
  onOpenArmory?: () => void;
}

const PROFILE_ORDER: readonly ProfileId[] = ['normal', 'peter_admin', 'acer_creator'];

const VIEW_MODES: readonly { id: ViewMode; label: string; hint: string }[] = [
  { id: '3d', label: '3D', hint: '3D Arena' },
  { id: '2.5d', label: '2.5D', hint: 'Side Fighter' },
  { id: '2d', label: '2D', hint: 'Top-Down' },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8be5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#120e0c]';

const MODE_SHORT_REWARDS: Record<CombatMode, string> = {
  '1v1': '+80 HB · Potion / Gear',
  ffa: '+180 HB · High Gear',
  tournament: '+350 HB · Win-Only *',
  shadow_king: '+500 HB · Boss Loot *',
  shadow_warlord: '+500 HB · Win Lightning',
  shadow_storm: '+10K HB · Win Fireballs',
  shadow_inferno: '+15K HB · Fast Boss IV',
  shadow_gale: '+20K HB · Wind + Jump Shot',
  dungeon: '+60 HB/Floor · Heal Each Room',
};

function getModeIcon(mode: CombatMode) {
  switch (mode) {
    case '1v1':
      return <Swords className="h-4 w-4 shrink-0" />;
    case 'ffa':
      return <Users className="h-4 w-4 shrink-0" />;
    case 'tournament':
      return <Trophy className="h-4 w-4 shrink-0" />;
    case 'shadow_king':
      return <Skull className="h-4 w-4 shrink-0" />;
    case 'shadow_warlord':
      return <Flame className="h-4 w-4 shrink-0" />;
    case 'shadow_storm':
      return <Zap className="h-4 w-4 shrink-0" />;
    case 'shadow_inferno':
      return <Flame className="h-4 w-4 shrink-0" />;
    case 'shadow_gale':
      return <Wind className="h-4 w-4 shrink-0" />;
    case 'dungeon':
      return <DoorOpen className="h-4 w-4 shrink-0" />;
  }
}

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3.5 w-3.5 shrink-0 text-[#f27138]" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3.5 w-3.5 shrink-0 text-[#58b8d6]" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" aria-hidden="true" />;
  }
}

function getPotionMicroLabel(potionId: PotionId): string {
  switch (potionId) {
    case 'flame_resistance_potion':
      return 'Flame';
    case 'water_bottle':
      return 'Water';
    case 'gold_resistance_potion':
      return 'Gold';
  }
}

function getInitialIsDesktop(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.innerWidth > 0) return window.innerWidth >= 1024;
  return true;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onEnterBattle,
  onOpenArmory,
}) => {
  const activeProfileId = useGameStore((s) => s.activeProfileId);
  const profiles = useGameStore((s) => s.profiles);
  const selectedMode = useGameStore((s) => s.selectedMode);
  const allyAcer = useGameStore((s) => s.allyAcer);
  const viewMode = useGameStore((s) => s.viewMode);
  const muted = useGameStore((s) => s.muted);
  const creatorUnlocked = useGameStore((s) => s.creatorUnlocked);
  const adminUnlocked = useGameStore((s) => s.adminUnlocked);
  const hasUnseenArmoryUnlock = useGameStore(
    (s) => (s as typeof s & { hasUnseenArmoryUnlock?: boolean }).hasUnseenArmoryUnlock ?? false,
  );

  const switchProfile = useGameStore((s) => s.switchProfile);
  const unlockCreatorProfile = useGameStore((s) => s.unlockCreatorProfile);
  const unlockAdminProfile = useGameStore((s) => s.unlockAdminProfile);
  const setMode = useGameStore((s) => s.setMode);
  const setAllyAcer = useGameStore((s) => s.setAllyAcer);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const startBattle = useGameStore((s) => s.startBattle);
  const startSparringDojo = useGameStore((s) => s.startSparringDojo);
  const openArmory = useGameStore((s) => s.openArmory);

  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialIsDesktop);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accessModalTarget, setAccessModalTarget] = useState<'acer_creator' | 'peter_admin' | null>(
    null,
  );
  const [accessCodeInput, setAccessCodeInput] = useState('');
  const [accessCodeError, setAccessCodeError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const update = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
      if (desktop) setDrawerOpen(false);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (!drawerOpen && !accessModalTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (accessModalTarget) {
          setAccessModalTarget(null);
          setAccessCodeInput('');
          setAccessCodeError(null);
        } else {
          setDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, accessModalTarget]);

  const profile = profiles[activeProfileId];
  const armorSpec = TIERS[profile.equippedArmor];
  const weaponSpec = WEAPONS[profile.equippedWeapon];
  const specialSpec = SPECIAL_ABILITIES[profile.equippedSpecial];
  const positionSpec = POSITIONS_OF_POWER[profile.position];
  const modeSpec = COMBAT_MODES[selectedMode];
  const winStreak = profile.winStreak ?? 0;
  const bestWinStreak = profile.bestWinStreak ?? 0;
  const tournamentWins = profile.tournamentWins ?? 0;
  const shadowKingWins = profile.shadowKingWins ?? profile.shadowKingDefeats ?? 0;
  const masteryTitle = getSamuraiMasteryTitle(profile);

  const handleClickSound = () => {
    if (!muted) soundEngine.playUiClick();
  };

  const handleStart = () => {
    handleClickSound();
    setDrawerOpen(false);
    if (onEnterBattle) {
      onEnterBattle();
    } else {
      startBattle();
    }
  };

  const handleArmory = () => {
    handleClickSound();
    setDrawerOpen(false);
    if (onOpenArmory) {
      onOpenArmory();
    } else {
      openArmory();
    }
  };

  const handleSparringDojo = () => {
    handleClickSound();
    setDrawerOpen(false);
    startSparringDojo();
  };

  const renderProfileAndModeCards = () => (
    <>
      {/* Profile Switcher — Woodblock Scroll Panel */}
      <div className="woodblock-panel p-2.5 lg:p-2 xl:p-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-[#d9a438]/25 pb-1">
          <div className="flex items-center gap-2">
            <span className="font-woodblock text-xs font-extrabold uppercase tracking-[0.14em] text-[#e8be5a]">
              Warrior Profile
            </span>
            <span className="hanko-stamp -rotate-2 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider">
              {masteryTitle}
            </span>
          </div>
          <div className="font-stat flex flex-wrap items-center gap-1.5">
            {tournamentWins > 0 && (
              <span
                title={`Tournament Championships: ${tournamentWins} · Best Streak: ${bestWinStreak}`}
                aria-label={`${tournamentWins} Tournament Championships`}
                className="inline-flex items-center gap-1 border border-[#d9a438]/65 bg-[#2a1d0f] px-1.5 py-0.5 text-[10px] font-bold text-[#f4ead5]"
              >
                <Trophy className="h-3 w-3 text-[#e8be5a]" aria-hidden="true" />
                <span>{tournamentWins}</span>
              </span>
            )}
            {shadowKingWins > 0 && (
              <span
                title={`Shadow King Defeats: ${shadowKingWins} · Best Streak: ${bestWinStreak}`}
                aria-label={`${shadowKingWins} Shadow King Defeats`}
                className="inline-flex items-center gap-1 border border-[#cf2a1e]/70 bg-[#2b0f0e] px-1.5 py-0.5 text-[10px] font-bold text-[#f4d2cc]"
              >
                <Skull className="h-3 w-3 text-[#e64638]" aria-hidden="true" />
                <span>{shadowKingWins}</span>
              </span>
            )}
            {profile.lightningUnlocked && (
              <span
                title="Lightning Power Unlocked — Heavy, 3rd Hit & Parry Riposte shoot Piercing Lightning!"
                className="inline-flex items-center gap-0.5 whitespace-nowrap border border-[#38bdf8]/70 bg-[#0b2a3d] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#bae6fd]"
              >
                <Zap className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
                <span>LIGHTNING</span>
              </span>
            )}
            {profile.fireballUnlocked && (
              <span
                title="Fireball Power Unlocked — Heavy, 3rd Hit & Parry Riposte launch Explosive Fireballs!"
                className="inline-flex items-center gap-0.5 whitespace-nowrap border border-[#f97316]/75 bg-[#3b1508] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#fed7aa]"
              >
                <Flame className="h-3 w-3 shrink-0 text-[#fb923c]" aria-hidden="true" />
                <span>FIREBALLS</span>
              </span>
            )}
            {winStreak >= 2 && (
              <span
                title={`Current Win Streak: ${winStreak} · Best Streak: ${bestWinStreak}`}
                className="inline-flex items-center gap-1 border border-[#e07a32]/70 bg-[#2e170c] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#f7d8a8]"
              >
                <Flame className="h-3 w-3 shrink-0 text-[#f2994a]" aria-hidden="true" />
                <span>STREAK x{winStreak}</span>
              </span>
            )}
            <span
              title={bestWinStreak > 0 ? `Best Win Streak: ${bestWinStreak}` : undefined}
              className="text-[11px] font-semibold tracking-wide text-[#c4b59c]"
            >
              Wins {profile.wins} · KOs {profile.kos}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1.5 lg:gap-1 xl:gap-1.5">
          {PROFILE_ORDER.map((pid) => {
            const p = profiles[pid];
            const pos = POSITIONS_OF_POWER[p.position];
            const isActive = pid === activeProfileId;
            const isCreator = pid === 'acer_creator';
            const isAdmin = pid === 'peter_admin';
            const isCreatorLocked = isCreator && !creatorUnlocked;
            const isAdminLocked = isAdmin && !adminUnlocked;
            const isLocked = isCreatorLocked || isAdminLocked;
            const roleBadge =
              pid === 'normal'
                ? 'Recommended'
                : pid === 'peter_admin'
                  ? 'Sandbox'
                  : 'Creator';

            return (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  handleClickSound();
                  if (isCreator && !useGameStore.getState().creatorUnlocked) {
                    setAccessCodeInput('');
                    setAccessCodeError(null);
                    setAccessModalTarget('acer_creator');
                    return;
                  }
                  if (isAdmin && !useGameStore.getState().adminUnlocked) {
                    setAccessCodeInput('');
                    setAccessCodeError(null);
                    setAccessModalTarget('peter_admin');
                    return;
                  }
                  switchProfile(pid);
                }}
                aria-pressed={isActive}
                aria-label={
                  isLocked
                    ? `${p.label} — Locked, enter access code`
                    : `${p.label} ${pos.maxHits} Hits`
                }
                className={`flex min-h-[46px] cursor-pointer items-center justify-between gap-2 border-l-3 px-3 py-1.5 text-left transition-colors lg:min-h-[40px] lg:py-1 xl:min-h-[46px] xl:py-1.5 ${FOCUS_RING} ${
                  isActive
                    ? isCreator
                      ? 'border-l-[#e8be5a] border-y border-r border-[#d9a438]/60 bg-[#281e12] text-[#f8efd9]'
                      : 'border-l-[#cf2a1e] border-y border-r border-[#cf2a1e]/55 bg-[#261210] text-[#f8efd9]'
                    : 'border-l-[#5a4a3a] border-y border-r border-[#d9a438]/15 bg-[#181310] text-[#cfc3ae] hover:border-l-[#d9a438] hover:bg-[#221a15]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {isLocked ? (
                      <Lock
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isAdminLocked ? 'text-[#7dd3fc]' : 'text-[#e8be5a]'
                        }`}
                        aria-hidden="true"
                      />
                    ) : isCreator ? (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" aria-hidden="true" />
                    ) : null}
                    <span className="font-woodblock truncate text-xs font-extrabold sm:text-sm">
                      {p.label}
                    </span>
                    <span
                      className={`font-stat shrink-0 whitespace-nowrap px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        pid === 'normal'
                          ? 'border border-[#479c73]/50 bg-[#12261d] text-[#9de3be]'
                          : pid === 'peter_admin'
                            ? 'hidden border border-[#58a4c9]/50 bg-[#11222c] text-[#a5dcf5] sm:inline-block'
                            : 'hanko-stamp -rotate-2'
                      }`}
                    >
                      {roleBadge}
                    </span>
                    {isAdmin && (
                      <span className="font-stat shrink-0 whitespace-nowrap border border-[#f472b6]/80 bg-gradient-to-r from-[#0e3247] via-[#3b123b] to-[#0e3247] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#f9a8d4]">
                        WONK ×3.5
                      </span>
                    )}
                  </div>
                  <div className="font-stat truncate text-[11px] text-[#b4a68e]">
                    {isCreator
                      ? 'Golden Crown · Shurikens · Gold Shot · ∞ HB'
                      : p.subtitle}
                  </div>
                </div>
                {isLocked ? (
                  <span
                    className={`font-stat inline-flex shrink-0 items-center gap-1 whitespace-nowrap border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      isAdminLocked
                        ? 'border-[#58a4c9]/60 bg-[#11222c] text-[#a5dcf5]'
                        : 'border-[#d9a438]/55 bg-[#261a10] text-[#e8be5a]'
                    }`}
                  >
                    <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>LOCKED</span>
                  </span>
                ) : (
                  <span
                    className="font-stat shrink-0 whitespace-nowrap border border-black/40 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#120e0c]"
                    style={{ backgroundColor: pos.badgeColor }}
                  >
                    {pos.maxHits} Hits
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Combat Mode Selector — Woodblock Panel */}
      <div className="woodblock-panel p-2.5 lg:p-2 xl:p-3">
        <div className="mb-1.5 flex items-center justify-between border-b border-[#d9a438]/25 pb-1">
          <span className="font-woodblock text-xs font-extrabold uppercase tracking-[0.14em] text-[#e8be5a]">
            Combat Mode
          </span>
          <span className="font-stat text-[11px] uppercase tracking-wider text-[#b4a68e]">
            9 Arenas
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 lg:gap-1 xl:gap-1.5">
          {COMBAT_MODE_LIST.map((m) => {
            const active = selectedMode === m.id;
            const isDungeon = m.id === 'dungeon';
            const isFullWidth = isDungeon;
            const bossBadge =
              m.id === 'shadow_gale'
                ? 'V'
                : m.id === 'shadow_inferno'
                  ? 'IV'
                  : m.id === 'shadow_warlord'
                    ? 'II'
                    : m.id === 'shadow_storm'
                      ? 'III'
                      : isDungeon
                        ? profile.bestDungeonFloor && profile.bestDungeonFloor > 0
                          ? `DUNGEON · F${profile.bestDungeonFloor}`
                          : 'DUNGEON'
                        : null;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  handleClickSound();
                  setMode(m.id);
                }}
                aria-pressed={active}
                className={`flex min-h-[44px] cursor-pointer flex-col justify-center border-l-3 px-2 py-1 text-left transition-colors lg:min-h-[38px] lg:py-0.5 xl:min-h-[44px] xl:px-2.5 xl:py-1 ${
                  isFullWidth ? 'col-span-2' : ''
                } ${FOCUS_RING} ${
                  active
                    ? isDungeon
                      ? 'border-l-[#34d399] border-y border-r border-[#34d399]/60 bg-[#0f241e] text-[#f8efd9]'
                      : 'border-l-[#cf2a1e] border-y border-r border-[#d9a438]/60 bg-[#291512] text-[#f8efd9]'
                    : 'border-l-[#4d4033] border-y border-r border-[#d9a438]/15 bg-[#181310] text-[#cfc3ae] hover:border-l-[#d9a438] hover:bg-[#221a15]'
                }`}
              >
                <div className="font-stat flex items-center justify-between gap-1 text-xs font-extrabold tracking-wide xl:text-[13px]">
                  <div className="flex min-w-0 items-center gap-1 xl:gap-1.5">
                    <span
                      className={
                        isDungeon
                          ? 'text-[#34d399]'
                          : active
                            ? 'text-[#e8be5a]'
                            : 'text-[#cf2a1e]'
                      }
                    >
                      {getModeIcon(m.id)}
                    </span>
                    <span className="whitespace-nowrap">{m.shortName}</span>
                  </div>
                  {bossBadge && (
                    <span
                      className={
                        isDungeon
                          ? 'shrink-0 whitespace-nowrap border border-[#34d399]/60 bg-[#0d2b22] px-1.5 py-0 text-[9px] font-black uppercase text-[#6ee7b7]'
                          : 'hanko-stamp shrink-0 -rotate-2 whitespace-nowrap px-1 py-0 text-[9px] font-black uppercase'
                      }
                    >
                      {bossBadge}
                    </span>
                  )}
                </div>
                <p className="font-stat mt-0.5 whitespace-nowrap text-[10px] leading-tight text-[#b4a68e]">
                  {MODE_SHORT_REWARDS[m.id]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Optional Team with Acer (Creator) Toggle */}
        <div className="mt-1.5 border-t border-[#d9a438]/20 pt-1.5">
          <button
            type="button"
            disabled={activeProfileId === 'acer_creator'}
            onClick={() => {
              handleClickSound();
              setAllyAcer(!allyAcer);
            }}
            aria-pressed={allyAcer}
            className={`flex min-h-[44px] w-full items-center justify-between gap-2 border px-3 py-1 text-left text-xs transition-colors lg:min-h-[38px] xl:min-h-[44px] ${FOCUS_RING} ${
              activeProfileId === 'acer_creator'
                ? 'cursor-not-allowed border-[#d9a438]/10 bg-[#15110e] text-[#7a6f60]'
                : allyAcer
                  ? 'cursor-pointer border-[#e8be5a]/75 bg-[#292011] text-[#f8efd9]'
                  : 'cursor-pointer border-[#d9a438]/20 bg-[#181310] text-[#cfc3ae] hover:border-[#d9a438]/55'
            }`}
          >
            <div className="min-w-0">
              <div className="font-woodblock flex items-center gap-1.5 font-extrabold">
                <Crown className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" />
                <span className="truncate">Team with Acer (Creator)</span>
              </div>
              <div className="font-stat text-[10px] leading-snug text-[#b4a68e]">
                {activeProfileId === 'acer_creator'
                  ? 'You are already playing as Acer (Creator)!'
                  : 'Last one standing or with Acer wins'}
              </div>
            </div>
            <span
              className={`font-stat shrink-0 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                allyAcer && activeProfileId !== 'acer_creator'
                  ? 'bg-[#e8be5a] text-[#14100e]'
                  : 'bg-[#2a221c] text-[#b4a68e]'
              }`}
            >
              {allyAcer && activeProfileId !== 'acer_creator' ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Main Title Overlay — Non-scrolling fixed frame with 55%+ wide-open center for the Sumi-e 3D Samurai */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-[100dvh] max-h-[100dvh] flex-col justify-between overflow-hidden"
        style={{
          paddingTop: 'max(0.5rem, var(--sat))',
          paddingBottom: 'max(0.65rem, var(--sab))',
          paddingLeft: 'max(0.6rem, var(--sal))',
          paddingRight: 'max(0.6rem, var(--sar))',
        }}
      >
        {/* Top Bar: Woodblock Title Emblem + 3D/2.5D/2D View Pill + Interactive HB + Mute */}
        <header className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="woodblock-panel flex min-w-0 items-center gap-2.5 px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
            {/* Vermilion Hanko Seal Crest */}
            <div className="hanko-stamp flex h-8 w-8 shrink-0 -rotate-3 items-center justify-center sm:h-10 sm:w-10">
              <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-brush truncate text-base tracking-[0.06em] text-[#f4ead5] sm:text-2xl">
                BLOOD <span className="text-[#e0382b]">&amp;</span> GUTS
              </h1>
              <p className="font-woodblock hidden truncate text-[10px] font-bold uppercase tracking-[0.14em] text-[#d9a438] sm:block sm:text-[11px]">
                By Acer Stanley · Sumi-e Samurai Arena
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* 3-Way View Mode Pill (3D | 2.5D | 2D) */}
            <div
              className="woodblock-panel flex items-center gap-0.5 p-0.5 sm:gap-1 sm:p-1"
              role="group"
              aria-label="Camera View Mode"
            >
              <span className="font-stat hidden items-center gap-1 px-2 text-[11px] font-bold uppercase tracking-wider text-[#b4a68e] sm:flex">
                <Eye className="h-3.5 w-3.5 text-[#d9a438]" />
                View
              </span>
              {VIEW_MODES.map((vm) => {
                const active = viewMode === vm.id;
                return (
                  <button
                    key={vm.id}
                    type="button"
                    onClick={() => {
                      handleClickSound();
                      setViewMode(vm.id);
                    }}
                    title={vm.hint}
                    aria-pressed={active}
                    className={`font-stat min-h-[44px] min-w-[44px] cursor-pointer px-2 text-xs font-extrabold tracking-wider transition-colors sm:px-2.5 ${FOCUS_RING} ${
                      active
                        ? 'border border-[#e8be5a]/75 bg-[#b82318] text-[#f8efd9]'
                        : 'border border-transparent bg-[#1d1713] text-[#c4b59c] hover:bg-[#2a211b] hover:text-[#f4ead5]'
                    }`}
                  >
                    {vm.label}
                  </button>
                );
              })}
            </div>

            {/* Hydrobucks Counter — Interactive Armory Shortcut */}
            <button
              type="button"
              onClick={handleArmory}
              title={
                profile.infiniteHydrobucks
                  ? 'Infinite Hydrobucks (Creator) — Open Armory & Shop'
                  : 'Open Armory & Shop'
              }
              aria-label={
                profile.infiniteHydrobucks
                  ? 'Infinite Hydrobucks — Open Shop'
                  : `${profile.hydrobucks.toLocaleString()} Hydrobucks — Open Shop`
              }
              className={`woodblock-panel font-stat flex min-h-[44px] cursor-pointer items-center gap-1.5 px-2.5 text-xs font-extrabold text-[#e8be5a] transition-all hover:border-[#e8be5a]/75 hover:bg-[#261c14] active:scale-95 sm:gap-2 sm:px-3 sm:text-sm ${FOCUS_RING}`}
            >
              <Coins className="h-3.5 w-3.5 shrink-0 text-[#e8be5a] sm:h-4 sm:w-4" />
              <span>
                {profile.infiniteHydrobucks ? '∞' : profile.hydrobucks.toLocaleString()}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#d9a438]/85 sm:text-[11px]">
                HB
              </span>
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => {
                const nextMuted = !muted;
                toggleMute();
                if (!nextMuted) {
                  soundEngine.unlock();
                  musicEngine.unlock();
                }
                soundEngine.setMuted(nextMuted);
                musicEngine.setMuted(nextMuted);
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={muted}
              className={`woodblock-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#f4ead5] transition-colors hover:border-[#e8be5a]/65 hover:text-[#e8be5a] ${FOCUS_RING}`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[#e0382b] sm:h-5 sm:w-5" />
              ) : (
                <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>
        </header>

        {/* DESKTOP (lg+): Open center with Left & Right Woodblock Rails */}
        {isDesktop ? (
          <div className="flex flex-1 flex-row items-end justify-between gap-3">
            {/* Left Column: Profile Switcher + Combat Mode Selector */}
            <section className="pointer-events-auto flex w-full max-w-[355px] shrink-0 flex-col gap-2.5 xl:max-w-[400px]">
              {renderProfileAndModeCards()}
            </section>

            {/* Right Column: Current Fighter Loadout Summary + Katana CTAs */}
            <section className="pointer-events-auto flex w-full max-w-[340px] shrink-0 flex-col gap-2.5 xl:max-w-[380px]">
              <div className="woodblock-panel p-3.5">
                <div className="mb-2 border-b border-[#d9a438]/25 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-stat truncate text-[10px] font-bold uppercase tracking-[0.16em] text-[#d9a438]">
                      Your Weapon Is Your Name
                    </span>
                    <span
                      className="hanko-stamp shrink-0 -rotate-2 whitespace-nowrap px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                      style={
                        profile.position === 'creator'
                          ? { backgroundColor: '#b8860b', borderColor: '#fef08a', color: '#14100e' }
                          : undefined
                      }
                    >
                      {positionSpec.label} · {positionSpec.maxHits} Hits
                    </span>
                  </div>
                  <h2
                    className={`font-brush mt-1 whitespace-nowrap uppercase leading-tight text-[#f4ead5] ${
                      weaponSpec.displayName.length >= 12
                        ? 'text-base tracking-[0.04em] xl:text-lg'
                        : 'text-xl tracking-[0.06em] xl:text-2xl'
                    }`}
                  >
                    {weaponSpec.displayName}
                  </h2>
                  {(profile.lightningUnlocked || profile.fireballUnlocked) && (
                    <div className="font-stat mt-1 flex flex-wrap items-center gap-1.5">
                      {profile.lightningUnlocked && (
                        <span
                          title="Lightning Power Unlocked — Heavy, 3rd Hit & Parry Riposte shoot Piercing Lightning!"
                          className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap border border-[#38bdf8]/75 bg-[#0b2a3d] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#bae6fd]"
                        >
                          <Zap className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
                          <span>LIGHTNING</span>
                        </span>
                      )}
                      {profile.fireballUnlocked && (
                        <span
                          title="Fireball Power Unlocked — Heavy, 3rd Hit & Parry Riposte launch Explosive Fireballs!"
                          className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap border border-[#f97316]/75 bg-[#3b1508] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#fed7aa]"
                        >
                          <Flame className="h-3 w-3 shrink-0 text-[#fb923c]" aria-hidden="true" />
                          <span>FIREBALLS</span>
                        </span>
                      )}
                    </div>
                  )}
                  <p className="font-stat mt-0.5 text-[11px] text-[#b4a68e]">
                    Equip a weapon in the Armory to change your fighter name.
                  </p>
                </div>

                {/* Loadout Grid — Aged Washi Parchment Cards with Sumi-Ink Lettering */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="washi-card p-2.5">
                    <div className="font-stat flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5a4633]">
                      <Shield className="h-3.5 w-3.5 text-[#9c1d13]" />
                      Armor Tier
                    </div>
                    <div className="font-woodblock mt-1 flex items-center gap-2 font-extrabold text-[#17120f]">
                      <span
                        className="h-3 w-3 shrink-0 border border-[#17120f]/60"
                        style={{ backgroundColor: armorSpec.material.primaryHex }}
                      />
                      <span className="truncate">{armorSpec.name}</span>
                    </div>
                  </div>

                  <div className="washi-card p-2.5">
                    <div className="font-stat flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5a4633]">
                      <Sparkles className="h-3.5 w-3.5 text-[#9c1d13]" />
                      Special Move
                    </div>
                    <div className="font-woodblock mt-1 flex items-center gap-1.5 font-extrabold text-[#17120f]">
                      <Flame
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: specialSpec.colorHex }}
                      />
                      <span className="truncate">{specialSpec.name}</span>
                    </div>
                  </div>
                </div>

                {/* Counter Potion Stock Preview — Aged Washi Paper Strip */}
                <div className="washi-card font-stat mt-2 flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
                  <span className="shrink-0 font-extrabold uppercase tracking-wider text-[#5a4633]">
                    Potions
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {POTION_LIST.map((pot) => (
                      <span
                        key={pot.id}
                        className="flex items-center gap-1 font-bold text-[#17120f]"
                        title={`${pot.name} — blocks ${SPECIAL_ABILITIES[pot.countersAbility].name}`}
                      >
                        {getPotionIcon(pot.id)}
                        <span className="text-[10px] font-bold text-[#4a3928]">
                          {getPotionMicroLabel(pot.id)}
                        </span>
                        <span className="font-black text-[#9c1d13]">
                          {profile.infinitePotions ? '∞' : profile.potions[pot.id] ?? 0}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Primary Katana-Cut CTAs */}
                <div className="mt-3 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleStart}
                    className={`katana-cta font-brush flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 px-4 text-lg uppercase tracking-[0.1em] text-[#f8efd9] transition-transform ${FOCUS_RING}`}
                  >
                    <Swords className="h-5 w-5 shrink-0" />
                    <span>Enter Battle</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 xl:gap-2">
                    <button
                      type="button"
                      onClick={handleArmory}
                      className={`font-stat flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1 border bg-[#221912] px-2 text-xs font-extrabold uppercase tracking-[0.05em] text-[#e8be5a] transition-colors hover:border-[#e8be5a] hover:bg-[#2d2117] xl:gap-1.5 xl:px-2.5 xl:text-sm ${
                        hasUnseenArmoryUnlock ? 'border-[#e8be5a]' : 'border-[#d9a438]/55'
                      } ${FOCUS_RING}`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[#e8be5a] xl:h-4 xl:w-4" />
                      <span className="whitespace-nowrap">Armory &amp; Shop</span>
                      {hasUnseenArmoryUnlock && (
                        <span className="hanko-stamp shrink-0 -rotate-3 px-1 py-0.5 text-[9px] font-black uppercase tracking-wider">
                          NEW
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleSparringDojo}
                      className={`font-stat flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1 border border-[#58b8d6]/60 bg-[#10242e] px-2 text-xs font-extrabold uppercase tracking-[0.05em] text-[#a8e2f7] transition-colors hover:border-[#7be2fa] hover:bg-[#163442] xl:gap-1.5 xl:px-2.5 xl:text-sm ${FOCUS_RING}`}
                    >
                      <Swords className="h-3.5 w-3.5 shrink-0 text-[#7be2fa] xl:h-4 xl:w-4" />
                      <span className="whitespace-nowrap">Sparring Dojo</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* MOBILE / TABLET (< 1024px): Compact Woodblock Bottom Dock — 55%+ Open 3D Samurai, ZERO scrolling needed to Enter Battle! */
          <section className="pointer-events-auto mx-auto w-full max-w-xl shrink-0">
            <div className="woodblock-panel flex flex-col gap-2 p-2.5 sm:p-3">
              {/* Row 1: Compact Active Loadout & Mode Summary + Change Mode/Profile Button */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-brush whitespace-nowrap uppercase leading-tight text-[#f4ead5] ${
                      weaponSpec.displayName.length >= 12
                        ? 'text-xs tracking-[0.04em] sm:text-base'
                        : 'text-sm tracking-[0.06em] sm:text-lg'
                    }`}
                  >
                    {weaponSpec.displayName}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1">
                    <span
                      className="font-stat shrink-0 whitespace-nowrap border border-black/40 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#14100e]"
                      style={{ backgroundColor: positionSpec.badgeColor }}
                    >
                      {positionSpec.label} · {positionSpec.maxHits} Hits
                    </span>
                    <span className="font-stat inline-flex shrink-0 items-center gap-1 whitespace-nowrap border border-[#d9a438]/45 bg-[#261513] px-1.5 py-0.5 text-[10px] font-bold text-[#f4ead5]">
                      {getModeIcon(selectedMode)}
                      <span>{modeSpec.shortName}</span>
                    </span>
                  </div>
                  <div className="font-stat mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold text-[#c4b59c]">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 border border-[#f4ead5]/50"
                        style={{ backgroundColor: armorSpec.material.primaryHex }}
                      />
                      {armorSpec.name}
                    </span>
                    <span>·</span>
                    <span>{specialSpec.name}</span>
                    {profile.lightningUnlocked && (
              <span
                title="Lightning Power Unlocked — Heavy, 3rd Hit & Parry Riposte shoot Piercing Lightning!"
                className="inline-flex items-center gap-0.5 whitespace-nowrap border border-[#38bdf8]/70 bg-[#0b2a3d] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#bae6fd]"
              >
                <Zap className="h-3 w-3 shrink-0 text-[#38bdf8]" aria-hidden="true" />
                <span>LIGHTNING</span>
              </span>
            )}
            {profile.fireballUnlocked && (
              <span
                title="Fireball Power Unlocked — Heavy, 3rd Hit & Parry Riposte launch Explosive Fireballs!"
                className="inline-flex items-center gap-0.5 whitespace-nowrap border border-[#f97316]/75 bg-[#3b1508] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#fed7aa]"
              >
                <Flame className="h-3 w-3 shrink-0 text-[#fb923c]" aria-hidden="true" />
                <span>FIREBALLS</span>
              </span>
            )}
            {winStreak >= 2 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-extrabold uppercase text-[#f7c580]">
                          <Flame className="h-2.5 w-2.5 shrink-0 text-[#f2994a]" aria-hidden="true" />
                          STREAK x{winStreak}
                        </span>
                      </>
                    )}
                    {allyAcer && activeProfileId !== 'acer_creator' && (
                      <>
                        <span>·</span>
                        <span className="text-[#e8be5a]">+ Acer Ally</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleClickSound();
                    setDrawerOpen(true);
                  }}
                  aria-expanded={drawerOpen}
                  className={`font-stat flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 border border-[#d9a438]/55 bg-[#221814] px-3 text-[11px] font-extrabold uppercase tracking-wider text-[#e8be5a] hover:border-[#e8be5a] ${FOCUS_RING}`}
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#e8be5a]" />
                  <span>Mode / Profile</span>
                </button>
              </div>

              {/* Row 2: Primary Katana-Cut CTAs ALWAYS Visible at Bottom with ZERO Scrolling */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStart}
                  className={`katana-cta font-brush flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-2.5 text-xs uppercase tracking-[0.04em] text-[#f8efd9] transition-transform sm:text-sm sm:tracking-[0.08em] ${FOCUS_RING}`}
                >
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>Enter Battle</span>
                </button>

                <button
                  type="button"
                  onClick={handleArmory}
                  className={`font-stat flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 border bg-[#221912] px-2.5 text-sm font-extrabold uppercase tracking-[0.06em] text-[#e8be5a] transition-colors hover:border-[#e8be5a] hover:bg-[#2d2117] ${
                    hasUnseenArmoryUnlock ? 'border-[#e8be5a]' : 'border-[#d9a438]/55'
                  } ${FOCUS_RING}`}
                >
                  <ShoppingBag className="h-4 w-4 shrink-0 text-[#e8be5a]" />
                  <span className="sm:hidden">Armory</span>
                  <span className="hidden sm:inline">Armory &amp; Shop</span>
                  {hasUnseenArmoryUnlock && (
                    <span className="hanko-stamp shrink-0 -rotate-3 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider">
                      NEW
                    </span>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Mobile Mode & Profile Drawer (100% pointer-events-auto + native iOS pan-y scrolling) */}
      {!isDesktop && drawerOpen && (
        <div
          className="fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-end justify-center bg-[#0c0907]/88 p-2 sm:items-center sm:p-4"
          style={{
            paddingTop: 'max(0.75rem, var(--sat))',
            paddingBottom: 'max(0.75rem, var(--sab))',
            paddingLeft: 'max(0.6rem, var(--sal))',
            paddingRight: 'max(0.6rem, var(--sar))',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Choose Warrior Profile and Combat Mode"
        >
          <div className="woodblock-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#d9a438]/30 bg-[#17110e] px-4 py-3">
              <div className="min-w-0">
                <h2 className="font-brush text-base uppercase tracking-[0.1em] text-[#f4ead5]">
                  Profile &amp; Combat Mode
                </h2>
                <p className="font-stat truncate text-[11px] text-[#b4a68e]">
                  Switch warrior rank or battle mode
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setDrawerOpen(false);
                }}
                aria-label="Close Profile and Mode Drawer"
                className={`flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border border-[#d9a438]/30 bg-[#221914] text-[#f4ead5] hover:border-[#e8be5a] ${FOCUS_RING}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body — pointer-events-auto + touchAction: pan-y + generous bottom clearance */}
            <div
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overflow-x-hidden overscroll-y-contain p-3 pb-6"
              style={{
                touchAction: 'pan-y',
                WebkitOverflowScrolling: 'touch',
                paddingBottom: 'max(1.75rem, calc(var(--sab) + 1.25rem))',
              }}
            >
              {renderProfileAndModeCards()}
            </div>

            {/* Drawer Footer CTA */}
            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-[#d9a438]/25 bg-[#17110e] p-3">
              <button
                type="button"
                onClick={handleSparringDojo}
                className={`font-woodblock flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-1.5 border border-[#58b8d6]/65 bg-[#10242e] px-2 text-xs font-extrabold uppercase tracking-wider text-[#a8e2f7] hover:border-[#7be2fa] ${FOCUS_RING}`}
              >
                <Swords className="h-4 w-4 shrink-0 text-[#7be2fa]" />
                <span>Sparring Dojo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setDrawerOpen(false);
                }}
                className={`katana-cta font-brush flex min-h-[46px] w-full cursor-pointer items-center justify-center text-sm uppercase tracking-[0.12em] text-[#f8efd9] ${FOCUS_RING}`}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secret Access Code Modal (Acer Creator & Peter Admin Gate) */}
      {accessModalTarget && (
        <div
          className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#0c0907]/90 p-3 sm:p-4"
          style={{
            paddingTop: 'max(0.75rem, var(--sat))',
            paddingBottom: 'max(0.75rem, var(--sab))',
            paddingLeft: 'max(0.75rem, var(--sal))',
            paddingRight: 'max(0.75rem, var(--sar))',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={accessModalTarget === 'peter_admin' ? 'Admin Access' : 'Creator Access'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok =
                accessModalTarget === 'peter_admin'
                  ? unlockAdminProfile(accessCodeInput)
                  : unlockCreatorProfile(accessCodeInput);
              if (ok) {
                if (!muted) soundEngine.playSpiritSurge();
                setAccessCodeInput('');
                setAccessCodeError(null);
                setAccessModalTarget(null);
                setDrawerOpen(false);
              } else {
                if (!muted) soundEngine.playDenied();
                setAccessCodeError('Invalid access code.');
              }
            }}
            className="woodblock-panel flex w-full max-w-sm flex-col overflow-hidden p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#d9a438]/25 pb-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                    accessModalTarget === 'peter_admin'
                      ? 'border-[#58a4c9]/65 bg-[#11222c] text-[#7dd3fc]'
                      : 'border-[#d9a438]/60 bg-[#261a10] text-[#e8be5a]'
                  }`}
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    className={`font-brush whitespace-nowrap text-base uppercase tracking-[0.1em] sm:text-lg ${
                      accessModalTarget === 'peter_admin' ? 'text-[#7dd3fc]' : 'text-[#e8be5a]'
                    }`}
                  >
                    {accessModalTarget === 'peter_admin' ? 'Admin Access' : 'Creator Access'}
                  </h2>
                  <p className="font-stat text-[11px] leading-snug text-[#c4b59c]">
                    {accessModalTarget === 'peter_admin'
                      ? 'Enter the secret code to unlock Peter (Admin).'
                      : 'Enter the secret code to unlock Acer (Creator).'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setAccessModalTarget(null);
                  setAccessCodeInput('');
                  setAccessCodeError(null);
                }}
                aria-label={
                  accessModalTarget === 'peter_admin'
                    ? 'Close Admin Access dialog'
                    : 'Close Creator Access dialog'
                }
                className={`flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border border-[#d9a438]/30 bg-[#221914] text-[#f4ead5] hover:border-[#cf2a1e] hover:text-[#f27a72] ${FOCUS_RING}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="sr-only" htmlFor="profile-access-code-input">
              {accessModalTarget === 'peter_admin' ? 'Admin Access Code' : 'Creator Access Code'}
            </label>
            <input
              id="profile-access-code-input"
              type="password"
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="Enter access code..."
              value={accessCodeInput}
              onChange={(e) => {
                setAccessCodeInput(e.target.value);
                if (accessCodeError) setAccessCodeError(null);
              }}
              className={`font-stat min-h-[44px] w-full border bg-[#120e0c] px-3 py-2 text-sm font-bold tracking-wider text-[#f4ead5] placeholder:text-[#7c7061] ${
                accessCodeError ? 'border-[#e0382b]' : 'border-[#d9a438]/45 focus:border-[#e8be5a]'
              } ${FOCUS_RING}`}
            />

            {accessCodeError && (
              <p
                role="alert"
                className="font-stat mt-1.5 text-xs font-extrabold text-[#f28a80]"
              >
                {accessCodeError}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setAccessModalTarget(null);
                  setAccessCodeInput('');
                  setAccessCodeError(null);
                }}
                className={`font-stat flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap border border-[#d9a438]/35 bg-[#1b1511] px-3 text-xs font-extrabold uppercase tracking-wider text-[#e5dac6] hover:border-[#e8be5a] ${FOCUS_RING}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`katana-cta font-brush flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap px-3 text-sm uppercase tracking-[0.1em] text-[#f8efd9] ${FOCUS_RING}`}
              >
                Unlock
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
