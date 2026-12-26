import React, { useEffect, useState } from 'react';
import {
  Coins,
  Crown,
  Droplets,
  Eye,
  Flame,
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
  X,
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
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0c090a]';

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
  }
}

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />;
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
  const hasUnseenArmoryUnlock = useGameStore(
    (s) => (s as typeof s & { hasUnseenArmoryUnlock?: boolean }).hasUnseenArmoryUnlock ?? false,
  );

  const switchProfile = useGameStore((s) => s.switchProfile);
  const setMode = useGameStore((s) => s.setMode);
  const setAllyAcer = useGameStore((s) => s.setAllyAcer);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const startBattle = useGameStore((s) => s.startBattle);
  const openArmory = useGameStore((s) => s.openArmory);

  const [isDesktop, setIsDesktop] = useState<boolean>(getInitialIsDesktop);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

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

  const renderProfileAndModeCards = () => (
    <>
      {/* Profile Switcher */}
      <div className="iron-panel rounded-2xl p-2.5 sm:p-3">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 sm:mb-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300/90">
              Warrior Profile
            </span>
            <span className="rounded border border-amber-400/45 bg-amber-950/80 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200">
              {masteryTitle}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {tournamentWins > 0 && (
              <span
                title={`Tournament Championships: ${tournamentWins} · Best Streak: ${bestWinStreak}`}
                aria-label={`${tournamentWins} Tournament Championships`}
                className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-950/90 px-2 py-0.5 text-[10px] font-black text-amber-200"
              >
                <Trophy className="h-3 w-3 text-amber-400" aria-hidden="true" />
                <span>{tournamentWins}</span>
              </span>
            )}
            {shadowKingWins > 0 && (
              <span
                title={`Shadow King Defeats: ${shadowKingWins} · Best Streak: ${bestWinStreak}`}
                aria-label={`${shadowKingWins} Shadow King Defeats`}
                className="inline-flex items-center gap-1 rounded-full border border-red-500/65 bg-red-950/90 px-2 py-0.5 text-[10px] font-black text-red-200"
              >
                <Skull className="h-3 w-3 text-red-400" aria-hidden="true" />
                <span>{shadowKingWins}</span>
              </span>
            )}
            {winStreak >= 2 && (
              <span
                title={`Current Win Streak: ${winStreak} · Best Streak: ${bestWinStreak}`}
                className="inline-flex items-center gap-0.5 rounded-full border border-orange-400/65 bg-orange-950/90 px-2 py-0.5 text-[10px] font-black text-amber-200"
              >
                🔥 {winStreak} Streak
              </span>
            )}
            <span
              title={bestWinStreak > 0 ? `Best Win Streak: ${bestWinStreak}` : undefined}
              className="text-[11px] font-semibold text-[#a89f96]"
            >
              Wins: {profile.wins} · KOs: {profile.kos}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {PROFILE_ORDER.map((pid) => {
            const p = profiles[pid];
            const pos = POSITIONS_OF_POWER[p.position];
            const isActive = pid === activeProfileId;
            const isCreator = pid === 'acer_creator';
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
                  switchProfile(pid);
                }}
                aria-pressed={isActive}
                aria-label={`${p.label} ${pos.maxHits} Hits`}
                className={`flex min-h-[46px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${FOCUS_RING} ${
                  isActive
                    ? isCreator
                      ? 'border-amber-400 bg-[#2b2010] text-amber-100'
                      : 'border-red-500/80 bg-[#291418] text-white'
                    : 'border-white/10 bg-[#161114] text-[#c7bdb3] hover:border-white/25 hover:bg-[#1f181c]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold sm:text-sm">
                    {isCreator && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                    <span className="truncate">{p.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                        pid === 'normal'
                          ? 'border border-emerald-500/40 bg-emerald-950 text-emerald-300'
                          : pid === 'peter_admin'
                            ? 'border border-sky-500/40 bg-sky-950 text-sky-300'
                            : 'border border-amber-400/50 bg-amber-950 text-amber-300'
                      }`}
                    >
                      {roleBadge}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-[#a89f96]">
                    {isCreator
                      ? 'Golden Crown · Shurikens · Gold Shot · ∞ HB'
                      : p.subtitle}
                  </div>
                </div>
                <span
                  className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-black uppercase tracking-wide text-black"
                  style={{ backgroundColor: pos.badgeColor }}
                >
                  {pos.maxHits} Hits
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Combat Mode Selector */}
      <div className="iron-panel rounded-2xl p-2.5 sm:p-3">
        <div className="mb-1.5 flex items-center justify-between sm:mb-2">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300/90">
            Combat Mode
          </span>
          <span className="text-[11px] text-[#a89f96]">4 Modes</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {COMBAT_MODE_LIST.map((m) => {
            const active = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  handleClickSound();
                  setMode(m.id);
                }}
                aria-pressed={active}
                className={`flex min-h-[48px] cursor-pointer flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition-colors lg:min-h-[52px] lg:py-2 ${FOCUS_RING} ${
                  active
                    ? 'border-amber-400/80 bg-[#2a1619] text-white'
                    : 'border-white/10 bg-[#161114] text-[#c7bdb3] hover:border-white/25 hover:bg-[#1f181c]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <span className={active ? 'text-amber-400' : 'text-red-400'}>
                    {getModeIcon(m.id)}
                  </span>
                  <span className="truncate">{m.shortName}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-[#a89f96]">{m.rewardHint}</p>
              </button>
            );
          })}
        </div>

        {/* Optional Team with Acer (Creator) Toggle */}
        <div className="mt-2 border-t border-white/10 pt-2">
          <button
            type="button"
            disabled={activeProfileId === 'acer_creator'}
            onClick={() => {
              handleClickSound();
              setAllyAcer(!allyAcer);
            }}
            aria-pressed={allyAcer}
            className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${FOCUS_RING} ${
              activeProfileId === 'acer_creator'
                ? 'cursor-not-allowed border-white/5 bg-[#141012] text-[#7c736d]'
                : allyAcer
                  ? 'cursor-pointer border-amber-400/80 bg-[#29200f] text-amber-100'
                  : 'cursor-pointer border-white/10 bg-[#161114] text-[#c7bdb3] hover:border-amber-400/40'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-extrabold">
                <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate">Team with Acer (Creator)</span>
              </div>
              <div className="truncate text-[10px] text-[#a89f96]">
                {activeProfileId === 'acer_creator'
                  ? 'You are already playing as Acer (Creator)!'
                  : 'Last one standing or last one standing with Acer wins'}
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                allyAcer && activeProfileId !== 'acer_creator'
                  ? 'bg-amber-400 text-black'
                  : 'bg-[#2a2226] text-[#a89f96]'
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
      {/* Main Title Overlay — Non-scrolling fixed frame with 55%+ wide-open center for the 3D Samurai */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-[100dvh] max-h-[100dvh] flex-col justify-between overflow-hidden"
        style={{
          paddingTop: 'max(0.5rem, var(--sat))',
          paddingBottom: 'max(0.65rem, var(--sab))',
          paddingLeft: 'max(0.6rem, var(--sal))',
          paddingRight: 'max(0.6rem, var(--sar))',
        }}
      >
        {/* Top Bar: Title Emblem + 3D/2.5D/2D Toggle + Hydrobucks + Mute */}
        <header className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="iron-panel flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-gradient-to-br from-red-700 to-red-950 text-amber-300 shadow-inner sm:h-10 sm:w-10">
              <Swords className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black tracking-[0.1em] text-[#f5efe6] sm:text-2xl sm:tracking-[0.14em]">
                BLOOD <span className="text-red-500">&amp;</span> GUTS
              </h1>
              <p className="hidden truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-300/85 sm:block sm:text-[11px]">
                By Acer Stanley · 3D Samurai Arena
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* 3-Way View Mode Pill (3D | 2.5D | 2D) */}
            <div
              className="iron-panel flex items-center gap-0.5 rounded-xl p-0.5 sm:gap-1 sm:p-1"
              role="group"
              aria-label="Camera View Mode"
            >
              <span className="hidden items-center gap-1 px-2 text-[11px] font-bold uppercase tracking-wider text-[#a89f96] sm:flex">
                <Eye className="h-3.5 w-3.5 text-amber-400" />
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
                    className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-lg px-2 text-[11px] font-extrabold tracking-wide transition-colors sm:px-2.5 sm:text-xs ${FOCUS_RING} ${
                      active
                        ? 'border border-amber-300/60 bg-gradient-to-b from-red-600 to-red-800 text-white shadow'
                        : 'border border-transparent bg-[#1c1518] text-[#c7bdb3] hover:bg-[#2a2024] hover:text-white'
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
              className={`iron-panel flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold text-amber-300 transition-all hover:border-amber-400/60 hover:bg-[#241b14] active:scale-95 sm:gap-2 sm:px-3 sm:text-sm ${FOCUS_RING}`}
            >
              <Coins className="h-3.5 w-3.5 shrink-0 text-amber-400 sm:h-4 sm:w-4" />
              <span>
                {profile.infiniteHydrobucks ? '∞' : profile.hydrobucks.toLocaleString()}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80 sm:text-[11px]">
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
              className={`iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-[#f5efe6] transition-colors hover:border-amber-400/50 hover:text-amber-300 ${FOCUS_RING}`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-red-400 sm:h-5 sm:w-5" />
              ) : (
                <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>
        </header>

        {/* DESKTOP (lg+): Open center with Left & Right side-rails */}
        {isDesktop ? (
          <div className="flex flex-1 flex-row items-end justify-between gap-3">
            {/* Left Column: Profile Switcher + Combat Mode Selector */}
            <section className="pointer-events-auto flex w-full max-w-[350px] shrink-0 flex-col gap-2.5 xl:max-w-[395px]">
              {renderProfileAndModeCards()}
            </section>

            {/* Right Column: Current Fighter Loadout Summary + Big CTAs */}
            <section className="pointer-events-auto flex w-full max-w-[335px] shrink-0 flex-col gap-2.5 xl:max-w-[375px]">
              <div className="iron-panel rounded-2xl p-3.5">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/90">
                      Your Weapon Is Your Name
                    </span>
                    <h2 className="break-words text-2xl font-black uppercase leading-tight tracking-wider text-white">
                      {weaponSpec.displayName}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-[#a89f96]">
                      Equip a weapon in the Armory to change your fighter name.
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-black uppercase tracking-wide text-black"
                    style={{ backgroundColor: positionSpec.badgeColor }}
                  >
                    {positionSpec.label} · {positionSpec.maxHits} Hits
                  </span>
                </div>

                {/* Loadout Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#151013] p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#a89f96]">
                      <Shield className="h-3.5 w-3.5 text-amber-400" />
                      Armor Tier
                    </div>
                    <div className="mt-1 flex items-center gap-2 font-extrabold text-white">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                        style={{ backgroundColor: armorSpec.material.primaryHex }}
                      />
                      <span className="truncate">{armorSpec.name}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#151013] p-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#a89f96]">
                      <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                      Special Move
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-extrabold text-white">
                      <Flame
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: specialSpec.colorHex }}
                      />
                      <span className="truncate">{specialSpec.name}</span>
                    </div>
                  </div>
                </div>

                {/* Counter Potion Stock Preview */}
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#151013] px-2.5 py-2 text-[11px]">
                  <span className="shrink-0 font-bold uppercase tracking-wider text-[#a89f96]">
                    Potions
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-2.5">
                    {POTION_LIST.map((pot) => (
                      <span
                        key={pot.id}
                        className="flex items-center gap-1 font-bold text-[#f5efe6]"
                        title={`${pot.name} — blocks ${SPECIAL_ABILITIES[pot.countersAbility].name}`}
                      >
                        {getPotionIcon(pot.id)}
                        <span className="text-[10px] text-[#c7bdb3]">
                          {getPotionMicroLabel(pot.id)}
                        </span>
                        <span className="font-black text-amber-300">
                          {profile.infinitePotions ? '∞' : profile.potions[pot.id] ?? 0}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Primary CTAs */}
                <div className="mt-3 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleStart}
                    className={`crimson-cta flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-base font-black uppercase tracking-[0.14em] text-white transition-transform ${FOCUS_RING}`}
                  >
                    <Swords className="h-5 w-5 shrink-0" />
                    <span>Enter Battle</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleArmory}
                    className={`flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border bg-[#231a14] px-4 text-sm font-extrabold uppercase tracking-[0.12em] text-amber-200 transition-colors hover:border-amber-300 hover:bg-[#2f2218] ${
                      hasUnseenArmoryUnlock ? 'border-amber-300' : 'border-amber-400/50'
                    } ${FOCUS_RING}`}
                  >
                    <ShoppingBag className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>Armory &amp; Shop</span>
                    {hasUnseenArmoryUnlock && (
                      <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">
                        NEW
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* MOBILE / TABLET (< 1024px): Compact Bottom Dock — 55%+ Open 3D Samurai, ZERO scrolling needed to Enter Battle! */
          <section className="pointer-events-auto mx-auto w-full max-w-xl shrink-0">
            <div className="iron-panel flex flex-col gap-2 rounded-2xl p-2.5 sm:p-3">
              {/* Row 1: Compact Active Loadout & Mode Summary + Change Mode/Profile Button */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-black uppercase tracking-wider text-white sm:text-base">
                      {weaponSpec.displayName}
                    </span>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black uppercase text-black"
                      style={{ backgroundColor: positionSpec.badgeColor }}
                    >
                      {positionSpec.label} · {positionSpec.maxHits} Hits
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-400/40 bg-[#261719] px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                      {getModeIcon(selectedMode)}
                      <span>{modeSpec.shortName}</span>
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold text-[#b8aea4]">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full border border-white/40"
                        style={{ backgroundColor: armorSpec.material.primaryHex }}
                      />
                      {armorSpec.name}
                    </span>
                    <span>·</span>
                    <span>{specialSpec.name}</span>
                    {allyAcer && activeProfileId !== 'acer_creator' && (
                      <>
                        <span>·</span>
                        <span className="text-amber-300">+ Acer Ally</span>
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
                  className={`flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-[#21171b] px-3 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:border-amber-300 ${FOCUS_RING}`}
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>Mode / Profile</span>
                </button>
              </div>

              {/* Row 2: Primary CTAs ALWAYS Visible at Bottom with ZERO Scrolling */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleStart}
                  className={`crimson-cta flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-black uppercase tracking-[0.1em] text-white transition-transform sm:text-sm ${FOCUS_RING}`}
                >
                  <Swords className="h-4 w-4 shrink-0" />
                  <span>Enter Battle</span>
                </button>

                <button
                  type="button"
                  onClick={handleArmory}
                  className={`flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border bg-[#231a14] px-3 text-xs font-extrabold uppercase tracking-[0.08em] text-amber-200 transition-colors hover:border-amber-300 hover:bg-[#2f2218] sm:text-sm ${
                    hasUnseenArmoryUnlock ? 'border-amber-300' : 'border-amber-400/50'
                  } ${FOCUS_RING}`}
                >
                  <ShoppingBag className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="truncate">Armory &amp; Shop</span>
                  {hasUnseenArmoryUnlock && (
                    <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">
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
          className="fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-end justify-center bg-[#090607]/85 p-2 sm:items-center sm:p-4"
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
          <div className="iron-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-amber-400/40">
            {/* Drawer Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#140e11] px-4 py-3">
              <div className="min-w-0">
                <h2 className="text-base font-black uppercase tracking-[0.14em] text-[#f5efe6]">
                  Profile &amp; Combat Mode
                </h2>
                <p className="truncate text-[11px] text-[#a89f96]">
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
                className={`flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#20181b] text-[#f5efe6] hover:border-amber-400 ${FOCUS_RING}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body — pointer-events-auto + touchAction: pan-y */}
            <div
              className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain p-3"
              style={{
                touchAction: 'pan-y',
                WebkitOverflowScrolling: 'touch',
                paddingBottom: 'max(1.5rem, calc(var(--sab) + 1rem))',
              }}
            >
              {renderProfileAndModeCards()}
            </div>

            {/* Drawer Footer CTA */}
            <div className="shrink-0 border-t border-white/10 bg-[#140e11] p-3">
              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setDrawerOpen(false);
                }}
                className={`crimson-cta flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl text-xs font-black uppercase tracking-[0.14em] text-white ${FOCUS_RING}`}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
