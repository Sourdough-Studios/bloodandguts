import React from 'react';
import {
  Coins,
  Crown,
  Droplets,
  Eye,
  Flame,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  COMBAT_MODE_LIST,
  POSITIONS_OF_POWER,
  POTION_LIST,
  SPECIAL_ABILITIES,
  TIERS,
  WEAPONS,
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

  const switchProfile = useGameStore((s) => s.switchProfile);
  const setMode = useGameStore((s) => s.setMode);
  const setAllyAcer = useGameStore((s) => s.setAllyAcer);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const startBattle = useGameStore((s) => s.startBattle);
  const openArmory = useGameStore((s) => s.openArmory);

  const profile = profiles[activeProfileId];
  const armorSpec = TIERS[profile.equippedArmor];
  const weaponSpec = WEAPONS[profile.equippedWeapon];
  const specialSpec = SPECIAL_ABILITIES[profile.equippedSpecial];
  const positionSpec = POSITIONS_OF_POWER[profile.position];

  const handleClickSound = () => {
    if (!muted) soundEngine.playUiClick();
  };

  const handleStart = () => {
    handleClickSound();
    if (onEnterBattle) {
      onEnterBattle();
    } else {
      startBattle();
    }
  };

  const handleArmory = () => {
    handleClickSound();
    if (onOpenArmory) {
      onOpenArmory();
    } else {
      openArmory();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-[100dvh] max-h-[100dvh] flex-col justify-start overflow-y-auto overscroll-y-contain lg:justify-between"
      style={{
        touchAction: 'pan-y',
        WebkitOverflowScrolling: 'touch',
        paddingTop: 'max(0.6rem, var(--sat))',
        paddingBottom: 'max(2.25rem, calc(var(--sab) + 2rem))',
        paddingLeft: 'max(0.65rem, var(--sal))',
        paddingRight: 'max(0.65rem, var(--sar))',
      }}
    >
      {/* Top Bar: Title Emblem + Camera Mode Pill + Audio + Hydrobucks */}
      <header
        className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-between gap-2"
        style={{ touchAction: 'pan-y' }}
      >
        <div className="iron-panel flex w-full min-w-0 max-w-full items-center gap-2.5 rounded-xl px-3 py-2 sm:w-auto sm:gap-3 sm:px-4 sm:py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-gradient-to-br from-red-700 to-red-950 text-amber-300 shadow-inner sm:h-10 sm:w-10">
            <Swords className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-black tracking-[0.12em] text-[#f5efe6] sm:text-2xl sm:tracking-[0.14em]">
              BLOOD <span className="text-red-500">&amp;</span> GUTS
            </h1>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-300/85 sm:text-[11px] sm:tracking-[0.14em]">
              By Acer Stanley · 3D Samurai Arena
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Way View Mode Pill (3D | 2.5D | 2D) */}
          <div
            className="iron-panel flex items-center gap-1 rounded-xl p-1"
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
                  className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-lg px-2.5 text-xs font-extrabold tracking-wide transition-colors ${FOCUS_RING} ${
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

          {/* Hydrobucks Counter */}
          <div className="iron-panel flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-extrabold text-amber-300">
            <Coins className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              {profile.infiniteHydrobucks ? '∞' : profile.hydrobucks.toLocaleString()}
            </span>
            <span className="hidden text-[11px] font-bold uppercase tracking-wider text-amber-200/75 sm:inline">
              HB
            </span>
          </div>

          {/* Mute Toggle */}
          <button
            type="button"
            onClick={() => {
              toggleMute();
              soundEngine.setMuted(!muted);
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={muted}
            className={`iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-[#f5efe6] transition-colors hover:border-amber-400/50 hover:text-amber-300 ${FOCUS_RING}`}
          >
            {muted ? <VolumeX className="h-5 w-5 text-red-400" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile / Portrait 3D Samurai Showcase Window — fixed compact height so whole menu fits & scrolls cleanly on 390x664 / 375x600 Safari */}
      <div className="pointer-events-none h-[76px] shrink-0 sm:h-[88px] md:h-[132px] lg:hidden" />

      {/* Middle Layout: Clean flex/grid flow across all 5 viewports (zero overlap on iPhone/iPad/Desktop) */}
      <div className="mt-1.5 flex shrink-0 flex-col justify-end gap-2 md:grid md:grid-cols-2 md:items-end lg:my-0 lg:flex lg:flex-1 lg:flex-row lg:items-end lg:justify-between lg:gap-3">
        {/* Left Column: Profile Switcher + Combat Mode Selector */}
        <section
          className="pointer-events-auto flex w-full shrink-0 flex-col gap-1.5 lg:max-w-[350px] lg:gap-2.5 xl:max-w-[395px]"
          style={{ touchAction: 'pan-y' }}
        >
          {/* Profile Switcher */}
          <div className="iron-panel rounded-2xl p-2 sm:p-3">
            <div className="mb-1.5 flex items-center justify-between sm:mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-300/90">
                Warrior Profile
              </span>
              <span className="text-[11px] font-semibold text-[#a89f96]">
                Wins: {profile.wins} · KOs: {profile.kos}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
              {PROFILE_ORDER.map((pid) => {
                const p = profiles[pid];
                const pos = POSITIONS_OF_POWER[p.position];
                const isActive = pid === activeProfileId;
                const isCreator = pid === 'acer_creator';
                const shortName =
                  pid === 'normal' ? 'Normal' : pid === 'peter_admin' ? 'Peter' : 'Acer';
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
                    className={`flex min-h-[46px] cursor-pointer flex-col items-start justify-between gap-1 rounded-xl border px-2.5 py-1.5 text-left transition-colors lg:flex-row lg:items-center lg:gap-2 lg:px-3 lg:py-2 ${FOCUS_RING} ${
                      isActive
                        ? isCreator
                          ? 'border-amber-400 bg-[#2b2010] text-amber-100'
                          : 'border-red-500/80 bg-[#291418] text-white'
                        : 'border-white/10 bg-[#161114] text-[#c7bdb3] hover:border-white/25 hover:bg-[#1f181c]'
                    }`}
                  >
                    <div className="min-w-0 w-full lg:w-auto">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold sm:text-sm">
                        {isCreator && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                        <span className="truncate lg:hidden">{shortName}</span>
                        <span className="hidden truncate lg:inline">{p.label}</span>
                        <span
                          className={`hidden rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider lg:inline ${
                            pid === 'normal'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : pid === 'peter_admin'
                                ? 'bg-sky-950 text-sky-300 border border-sky-500/40'
                                : 'bg-amber-950 text-amber-300 border border-amber-400/50'
                          }`}
                        >
                          {roleBadge}
                        </span>
                      </div>
                      <div className="hidden truncate text-[11px] text-[#a89f96] lg:block">
                        {isCreator
                          ? 'Golden Crown · Shurikens · Gold Shot · ∞ HB'
                          : p.subtitle}
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-black lg:px-2 lg:text-[11px]"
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
          <div className="iron-panel rounded-2xl p-2 sm:p-3">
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
                    className={`flex min-h-[46px] cursor-pointer flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition-colors lg:min-h-[52px] lg:py-2 ${FOCUS_RING} ${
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
                    <p className="mt-0.5 hidden line-clamp-1 text-[10px] text-[#a89f96] lg:block">
                      {m.rewardHint}
                    </p>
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
        </section>

        {/* Right Column: Current Fighter Loadout Summary + Big CTAs */}
        <section
          className="pointer-events-auto flex w-full shrink-0 flex-col gap-2 lg:max-w-[335px] xl:max-w-[375px]"
          style={{ touchAction: 'pan-y' }}
        >
          <div className="iron-panel rounded-2xl p-2.5 sm:p-3.5">
            <div className="mb-2 flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300/90">
                  Your Weapon Is Your Name
                </span>
                <h2 className="break-words text-xl font-black uppercase leading-tight tracking-wider text-white sm:text-2xl">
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

            {/* Counter Potion Stock Preview (Accessible Icons + Micro-Labels) */}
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
            <div className="mt-2.5 grid grid-cols-2 gap-2 lg:mt-3 lg:flex lg:flex-col">
              <button
                type="button"
                onClick={handleStart}
                className={`crimson-cta flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-black uppercase tracking-[0.1em] text-white transition-transform sm:text-sm lg:min-h-[52px] lg:gap-2 lg:px-4 lg:text-base lg:tracking-[0.14em] ${FOCUS_RING}`}
              >
                <Swords className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" />
                <span>Enter Battle</span>
              </button>

              <button
                type="button"
                onClick={handleArmory}
                className={`flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-[#231a14] px-3 text-xs font-extrabold uppercase tracking-[0.08em] text-amber-200 transition-colors hover:border-amber-300 hover:bg-[#2f2218] sm:text-sm lg:gap-2 lg:px-4 lg:tracking-[0.12em] ${FOCUS_RING}`}
              >
                <ShoppingBag className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Armory &amp; Shop</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
