import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Droplets,
  Eye,
  Flame,
  Gamepad2,
  Grid3X3,
  LogOut,
  Music,
  Pause,
  Play,
  Shield,
  Skull,
  Vibrate,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { musicEngine } from '../audio/musicEngine';
import { soundEngine } from '../audio/soundEngine';
import {
  COMBAT_MODES,
  POSITIONS_OF_POWER,
  POTIONS,
  POTION_LIST,
  SPECIAL_ABILITIES,
  TIERS,
} from '../game/catalog';
import type { PotionId } from '../game/types';
import { useGameStore, type FighterHudSummary } from '../store/gameStore';

export interface InterplayCallout {
  id: number;
  kind: 'parry' | 'guard_break' | 'clash' | 'boss_rage';
  text: string;
  subtext?: string;
}

export interface BattleHudProps {
  onTriggerSpecial?: () => void;
  onDrinkPotion?: (potionId: PotionId) => void;
  onExitBattle?: () => void;
  onPauseChange?: (paused: boolean) => void;
  interplayCallout?: InterplayCallout | null;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0c090a]';

const FIRST_BATTLE_TIP_KEY = 'bloodandguts_tips_seen_v1';

function hasSeenFirstBattleTip(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(FIRST_BATTLE_TIP_KEY) === '1';
  } catch {
    return true;
  }
}

function markFirstBattleTipSeen(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FIRST_BATTLE_TIP_KEY, '1');
    }
  } catch {
    // Ignore storage errors in private mode
  }
}

function getPotionIcon(potionId: PotionId, className = 'h-3.5 w-3.5 shrink-0') {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className={`${className} text-orange-400`} aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className={`${className} text-sky-400`} aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className={`${className} text-amber-300`} aria-hidden="true" />;
  }
}

const HitPipBar: React.FC<{
  hitsRemaining: number;
  maxHits: number;
  fillColor: string;
  compact?: boolean;
}> = ({ hitsRemaining, maxHits, fillColor, compact = false }) => {
  const pips = Array.from({ length: maxHits }, (_, idx) => idx < hitsRemaining);
  const gapClass = maxHits >= 15 ? 'gap-[1.5px]' : compact ? 'gap-[2px]' : 'gap-[3px]';
  return (
    <div
      className={`flex w-full items-center ${gapClass}`}
      aria-label={`${hitsRemaining} of ${maxHits} hits remaining`}
    >
      {pips.map((filled, idx) => (
        <span
          key={idx}
          className={`flex-1 rounded-[2px] border transition-colors ${
            compact ? 'h-1.5 sm:h-2' : 'h-2.5 sm:h-3'
          }`}
          style={{
            backgroundColor: filled ? fillColor : '#241c1f',
            borderColor: filled ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.08)',
          }}
        />
      ))}
    </div>
  );
};

const EnemyCard: React.FC<{
  enemy: FighterHudSummary;
  mirrored?: boolean;
  compact?: boolean;
  reducedMotion?: boolean;
  showLastHit?: boolean;
}> = ({ enemy, mirrored = false, compact = false, reducedMotion = false, showLastHit = false }) => {
  const armor = TIERS[enemy.armorTier];
  const isBoss = enemy.isBoss;
  const bossPhase = (enemy as FighterHudSummary & { bossPhase?: 1 | 2 }).bossPhase;
  const isBossEnraged = isBoss && enemy.alive && bossPhase === 2;
  const isLastHit = showLastHit && enemy.alive && enemy.hitsRemaining === 1;

  return (
    <div
      className={`rounded-xl border ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${
        !enemy.alive
          ? 'border-white/5 bg-[#120d0f]/75 opacity-55'
          : isLastHit
            ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-amber-300 bg-[#2e0910]/96 shadow-xl`
            : isBossEnraged
              ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-red-400 bg-[#2d070f]/96 shadow-xl`
              : isBoss
                ? 'border-red-500/85 bg-[#1f0b10]/95 shadow-lg'
                : 'border-white/15 bg-[#151013]/94'
      }`}
    >
      <div
        className={`mb-1 flex items-center justify-between gap-1.5 ${
          compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-white">
          {isBoss ? (
            <Skull
              className={`h-3.5 w-3.5 shrink-0 ${isBossEnraged ? 'text-amber-300' : 'text-red-400'}`}
            />
          ) : (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
              style={{ backgroundColor: armor.material.primaryHex }}
            />
          )}
          <span className="truncate uppercase leading-tight">
            {isBoss ? `SHADOW KING (${enemy.displayName})` : enemy.displayName}
          </span>
          {isLastHit ? (
            <span className="shrink-0 rounded border border-amber-300 bg-red-700 px-1.5 py-0 text-[9px] font-black uppercase tracking-wider text-amber-200">
              LAST HIT!
            </span>
          ) : isBossEnraged ? (
            <span className="shrink-0 rounded border border-amber-300/80 bg-red-700 px-1.5 py-0 text-[9px] font-black uppercase tracking-wider text-amber-200">
              PHASE II · RAGE
            </span>
          ) : null}
        </div>
        <span
          className={`shrink-0 font-black ${
            !enemy.alive ? 'text-red-400' : isBossEnraged ? 'text-amber-200' : isBoss ? 'text-red-300' : 'text-[#c7bdb3]'
          }`}
        >
          {enemy.alive
            ? `${enemy.hitsRemaining}/${enemy.maxHits}${mirrored ? ' HITS' : ''}`
            : 'KO'}
        </span>
      </div>
      <HitPipBar
        hitsRemaining={enemy.hitsRemaining}
        maxHits={enemy.maxHits}
        fillColor={isBossEnraged ? '#f97316' : isBoss ? '#ef4444' : '#f97316'}
        compact={compact || (!isBoss && !mirrored)}
      />
      {mirrored && (
        <div className="mt-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#a89f96]">
          <span className="truncate">{armor.name} Armor</span>
          <span>Rival</span>
        </div>
      )}
    </div>
  );
};

export const BattleHud: React.FC<BattleHudProps> = ({
  onTriggerSpecial,
  onDrinkPotion,
  onExitBattle,
  onPauseChange,
  interplayCallout,
}) => {
  const matchHud = useGameStore((s) => s.matchHud);
  const banners = useGameStore((s) => s.banners);
  const viewMode = useGameStore((s) => s.viewMode);
  const muted = useGameStore((s) => s.muted);
  const showWireframe = useGameStore((s) => s.showWireframe);
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const paused = useGameStore((s) => s.paused);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const highContrast = useGameStore((s) => s.highContrast);
  const tournament = useGameStore((s) => s.tournament);
  const musicVolume = useGameStore(
    (s) => (s as typeof s & { musicVolume?: number }).musicVolume ?? 0.55,
  );
  const sfxVolume = useGameStore(
    (s) => (s as typeof s & { sfxVolume?: number }).sfxVolume ?? 0.85,
  );
  const hapticsEnabled = useGameStore(
    (s) => (s as typeof s & { hapticsEnabled?: boolean }).hapticsEnabled ?? true,
  );

  const cycleViewMode = useGameStore((s) => s.cycleViewMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleWireframe = useGameStore((s) => s.toggleWireframe);
  const toggleTouchControls = useGameStore((s) => s.toggleTouchControls);
  const setPaused = useGameStore((s) => s.setPaused);
  const toggleReducedMotion = useGameStore((s) => s.toggleReducedMotion);
  const toggleHighContrast = useGameStore((s) => s.toggleHighContrast);
  const setMusicVolume = useGameStore(
    (s) => (s as typeof s & { setMusicVolume?: (v: number) => void }).setMusicVolume,
  );
  const setSfxVolume = useGameStore(
    (s) => (s as typeof s & { setSfxVolume?: (v: number) => void }).setSfxVolume,
  );
  const setHapticsEnabled = useGameStore(
    (s) => (s as typeof s & { setHapticsEnabled?: (enabled: boolean) => void }).setHapticsEnabled,
  );
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [showFirstTip, setShowFirstTip] = useState<boolean>(() => !hasSeenFirstBattleTip());

  const dismissFirstTip = () => {
    setShowFirstTip(false);
    markFirstBattleTipSeen();
  };

  useEffect(() => {
    if (!showFirstTip || matchHud?.phase !== 'fighting') return;
    const timer = window.setTimeout(() => {
      dismissFirstTip();
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [showFirstTip, matchHud?.phase]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Bind Escape to open/close Pause & Settings modal in battle (synced with store.paused)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && matchHud?.phase !== 'ended') {
        e.preventDefault();
        const next = !useGameStore.getState().paused;
        setPaused(next);
        onPauseChange?.(next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [matchHud?.phase, onPauseChange, setPaused]);

  if (!matchHud || !matchHud.player) return null;

  const touchActive = showTouchControls || isCoarsePointer;
  const player = matchHud.player;
  const playerArmor = TIERS[player.armorTier];
  const playerPos = POSITIONS_OF_POWER[player.positionRank];
  const playerSpecial = SPECIAL_ABILITIES[player.specialAbility];
  const modeSpec = COMBAT_MODES[matchHud.mode];
  const alert = matchHud.incomingAlert;

  const activeCounterTimer = player.activeCounterTimer;

  // Read Iteration 1 + Phase 1 samurai interplay fields gracefully
  const extPlayer = player as FighterHudSummary & {
    guardStamina?: number;
    maxGuardStamina?: number;
    isGuarding?: boolean;
    isHeavyWindup?: boolean;
    flowCombo?: number;
    staggerTimer?: number;
    comboStep?: number;
    riposteReady?: boolean;
  };
  const guardStamina = extPlayer.guardStamina ?? 3;
  const maxGuardStamina = extPlayer.maxGuardStamina ?? 3;
  const isGuarding = Boolean(extPlayer.isGuarding);
  const isHeavyWindup = Boolean(extPlayer.isHeavyWindup);
  const flowCombo = extPlayer.flowCombo ?? 0;
  const isStaggered = (extPlayer.staggerTimer ?? 0) > 0.05;
  const riposteReady = Boolean(extPlayer.riposteReady);

  // Deduplicate interplayCallout against BattleOverlays active banner so we NEVER show two stacked banners
  const activeStoreBanner = banners.length > 0 ? banners[banners.length - 1] : null;
  const showFallbackInterplayCallout = Boolean(
    interplayCallout &&
      (!activeStoreBanner ||
        activeStoreBanner.text.toUpperCase() !== interplayCallout.text.toUpperCase()),
  );
  const hasUrgentUnarmed = Boolean(
    alert && player.alive && player.activeCounterPotion !== alert.requiredPotion,
  );

  const specialReady = player.specialCooldown <= 0.05 && player.alive;
  const dashReady = player.dashCooldown <= 0.05 && player.alive;
  const attackReady = player.attackCooldown <= 0.05 && player.alive;
  const viewLabel = viewMode.toUpperCase();

  const aliveEnemiesCount = matchHud.enemies.filter((e) => e.alive).length;
  const isMirroredDuel = matchHud.enemies.length === 1 && !matchHud.enemies[0].isBoss;
  const isBossFight = matchHud.enemies.length === 1 && matchHud.enemies[0].isBoss;
  const playerLastHit = player.alive && player.hitsRemaining === 1;
  const lastHitTension = Boolean(
    (matchHud as typeof matchHud & { lastHitTension?: boolean }).lastHitTension ||
      playerLastHit ||
      (aliveEnemiesCount === 1 && matchHud.enemies.some((e) => e.alive && e.hitsRemaining === 1)),
  );

  const counterAlreadyArmed = Boolean(
    alert && (alert.counterArmed || player.activeCounterPotion === alert.requiredPotion),
  );
  const requiredPotionSpec = alert ? POTIONS[alert.requiredPotion] : null;

  const togglePause = (next: boolean) => {
    if (!muted) soundEngine.playUiClick();
    setPaused(next);
    onPauseChange?.(next);
  };

  const handleExit = () => {
    if (!muted) soundEngine.playUiClick();
    setPaused(false);
    onPauseChange?.(false);
    if (onExitBattle) {
      onExitBattle();
    } else {
      returnToTitle();
    }
  };

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 flex h-[100dvh] max-h-[100dvh] flex-col justify-between"
        style={{
          paddingTop: 'max(0.5rem, var(--sat))',
          paddingBottom: 'max(0.5rem, var(--sab))',
          paddingLeft: 'max(0.5rem, var(--sal))',
          paddingRight: 'max(0.5rem, var(--sar))',
        }}
      >
        {/* TOP HUD ROW */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-start justify-between gap-1.5 sm:gap-2">
            {/* Top-Left: Player Fighter Card */}
            <div className="pointer-events-auto flex w-full max-w-[195px] flex-col gap-1 sm:max-w-[300px]">
              <div
                className={`iron-panel rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 ${
                  playerLastHit
                    ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-red-400 bg-[#2a090e]/95`
                    : ''
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-xs font-black uppercase leading-tight tracking-wide text-white sm:text-sm">
                      {player.displayName}
                    </span>
                    <span
                      className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black uppercase text-black sm:text-[10px]"
                      style={{ backgroundColor: playerPos.badgeColor }}
                    >
                      {playerPos.label}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-black sm:text-xs ${
                      playerLastHit ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {playerLastHit ? 'LAST HIT!' : `${player.hitsRemaining}/${player.maxHits} HITS`}
                  </span>
                </div>

                <HitPipBar
                  hitsRemaining={player.hitsRemaining}
                  maxHits={player.maxHits}
                  fillColor={player.hitsRemaining <= 2 ? '#ef4444' : '#10b981'}
                />

                {/* 3 Guard Stamina Pips + FLOW xN Combo Badge */}
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`Guard stamina ${Math.floor(guardStamina)} of ${maxGuardStamina}`}
                  >
                    <Shield
                      className={`h-3 w-3 shrink-0 ${
                        isStaggered
                          ? 'text-red-400'
                          : isGuarding
                            ? 'text-cyan-300'
                            : 'text-sky-400/80'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex items-center gap-1">
                      {Array.from({ length: maxGuardStamina }, (_, i) => {
                        const filled = guardStamina >= i + 0.99;
                        const partial = !filled && guardStamina > i;
                        return (
                          <span
                            key={i}
                            className={`h-1.5 w-4 rounded-sm border transition-colors sm:w-5 ${
                              isStaggered
                                ? 'border-red-500/60 bg-red-950'
                                : filled
                                  ? isGuarding
                                    ? 'border-cyan-200 bg-cyan-300'
                                    : 'border-sky-300/70 bg-sky-400'
                                  : partial
                                    ? 'border-sky-400/40 bg-sky-900'
                                    : 'border-white/10 bg-[#211a1d]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {riposteReady ? (
                    <span className="shrink-0 animate-pulse rounded-md border border-cyan-300 bg-cyan-950 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-cyan-200 shadow">
                      RIPOSTE!
                    </span>
                  ) : flowCombo >= 2 ? (
                    <span className="shrink-0 rounded-md border border-amber-300/80 bg-gradient-to-r from-amber-600 to-red-700 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow">
                      FLOW x{flowCombo}
                    </span>
                  ) : isStaggered ? (
                    <span className="shrink-0 rounded bg-red-950 px-1.5 py-0.5 text-[9px] font-black uppercase text-red-300">
                      BROKEN!
                    </span>
                  ) : null}
                </div>

                <div className="mt-1 flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#a89f96]">
                  <span className="flex items-center gap-1 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full border border-white/40"
                      style={{ backgroundColor: playerArmor.material.primaryHex }}
                    />
                    {playerArmor.name}
                  </span>
                  {player.activeCounterPotion && (
                    <span className="flex shrink-0 items-center gap-1 rounded bg-sky-950/90 px-1.5 py-0.5 text-[9px] font-black text-sky-200 border border-sky-400/50">
                      {getPotionIcon(player.activeCounterPotion, 'h-2.5 w-2.5 shrink-0')}
                      <span>
                        {POTIONS[player.activeCounterPotion].shortName}
                        {typeof activeCounterTimer === 'number' && activeCounterTimer > 0
                          ? ` ${activeCounterTimer.toFixed(1)}s`
                          : ''}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Optional Acer Ally Mini Card with ALLY badge + Hit Pip Bar */}
              {matchHud.allyAcer && (
                <div className="iron-panel rounded-lg border-amber-400/50 px-2.5 py-1 text-[10px]">
                  <div className="mb-0.5 flex items-center justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-1 font-extrabold text-amber-200">
                      <Crown className="h-3 w-3 shrink-0 text-amber-400" />
                      <span className="rounded bg-amber-400 px-1 py-0 text-[9px] font-black uppercase text-black">
                        ALLY
                      </span>
                      <span className="truncate">Acer ({matchHud.allyAcer.displayName})</span>
                    </div>
                    <span className="shrink-0 font-black text-amber-300">
                      {matchHud.allyAcer.alive
                        ? `${matchHud.allyAcer.hitsRemaining}/${matchHud.allyAcer.maxHits}`
                        : 'KO'}
                    </span>
                  </div>
                  <HitPipBar
                    hitsRemaining={matchHud.allyAcer.hitsRemaining}
                    maxHits={matchHud.allyAcer.maxHits}
                    fillColor="#facc15"
                    compact
                  />
                </div>
              )}
            </div>

            {/* Top-Center: Mode / Round + Enemies Left OR Mirrored 1v1 Center Pill + LAST HIT! Climax Badge */}
            <div
              className={`iron-panel pointer-events-auto order-3 mx-auto flex items-center gap-2 rounded-xl px-2.5 py-1 text-[11px] sm:order-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                lastHitTension ? 'border-amber-300/80 bg-[#2a0a0e]/95' : ''
              }`}
            >
              <span className="font-black uppercase tracking-wider text-amber-300">
                {matchHud.mode === 'tournament' && tournament
                  ? `${tournament.roundName} · R${tournament.round}/3`
                  : modeSpec.shortName}
              </span>
              <span className="h-3 w-px bg-white/15" />
              {lastHitTension ? (
                <span
                  className={`${
                    reducedMotion ? '' : 'animate-pulse '
                  }rounded bg-red-700 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200`}
                >
                  LAST HIT!
                </span>
              ) : (
                <span className="font-extrabold text-[#f5efe6]">
                  {isMirroredDuel ? 'VS' : `Enemies Left: ${aliveEnemiesCount}`}
                </span>
              )}
            </div>

            {/* Top-Right: Mirrored P2 Card (Desktop 1v1) + Controls Cluster (View, Mute, Pause/Settings) */}
            <div className="pointer-events-auto order-2 flex items-start gap-1.5 sm:order-3">
              {/* Desktop 1v1 Mirrored Opponent Card */}
              {isMirroredDuel && (
                <div className="hidden w-[240px] lg:block">
                  <EnemyCard
                    enemy={matchHud.enemies[0]}
                    mirrored
                    reducedMotion={reducedMotion}
                    showLastHit={aliveEnemiesCount === 1}
                  />
                </div>
              )}

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!muted) soundEngine.playUiClick();
                    cycleViewMode();
                  }}
                  title="Cycle Camera View Mode (V)"
                  aria-label={`Camera view mode ${viewLabel}, tap to switch`}
                  className={`iron-panel flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-black uppercase tracking-wider text-amber-300 transition-colors hover:border-amber-400/60 ${FOCUS_RING}`}
                >
                  <Eye className="h-4 w-4 shrink-0" />
                  <span>{touchActive ? viewLabel : `[V] ${viewLabel}`}</span>
                </button>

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
                  className={`iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-red-400" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => togglePause(!paused)}
                  aria-label="Pause and Settings"
                  aria-expanded={paused}
                  className={`iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/60 ${FOCUS_RING}`}
                >
                  <Pause className="h-4 w-4" />
                  <span className="hidden md:inline">Menu</span>
                </button>
              </div>
            </div>
          </div>

          {/* Boss Bar (Top-Center Docked) OR Mobile 1v1 Opponent OR Compact FFA Strip */}
          {isBossFight && (
            <div className="mx-auto w-full max-w-md">
              <EnemyCard
                enemy={matchHud.enemies[0]}
                reducedMotion={reducedMotion}
                showLastHit
              />
            </div>
          )}

          {isMirroredDuel && (
            <div className="mx-auto w-full max-w-[320px] lg:hidden">
              <EnemyCard
                enemy={matchHud.enemies[0]}
                compact
                reducedMotion={reducedMotion}
                showLastHit={aliveEnemiesCount === 1}
              />
            </div>
          )}

          {matchHud.enemies.length > 1 && (
            <div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-1 sm:grid-cols-4 sm:gap-1.5">
              {matchHud.enemies.map((enemy) => (
                <EnemyCard
                  key={enemy.id}
                  enemy={enemy}
                  compact
                  reducedMotion={reducedMotion}
                  showLastHit={aliveEnemiesCount === 1}
                />
              ))}
            </div>
          )}

          {/* First-Battle Micro-Tip Pill (brand-new players only, auto-dismisses after 8s or on tap) */}
          {showFirstTip && matchHud.phase === 'fighting' && !alert && (
            <div
              role="status"
              onClick={dismissFirstTip}
              className="pointer-events-auto mx-auto flex max-w-md cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/50 bg-[#161013]/92 px-3 py-1 text-center text-[10px] font-bold text-amber-100 shadow-lg transition-opacity hover:border-amber-300 sm:text-[11px]"
            >
              <span>
                Tap ATK 3× for Finisher · Hold ATK to Break Guard · Time Guard for Perfect Parry!
              </span>
              <span className="shrink-0 text-[9px] font-black uppercase text-amber-300/80" aria-hidden="true">
                ✕
              </span>
            </div>
          )}
        </div>

        {/* Deduplicated Non-Blocking Top-Center Interplay Callout (fallback only if not already shown in BattleOverlays) */}
        {showFallbackInterplayCallout && interplayCallout && (
          <div
            key={interplayCallout.id}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-[18%] z-30 flex flex-col items-center px-4 text-center"
          >
            <div
              className={`rounded-xl border-2 px-5 py-2 shadow-2xl ${
                interplayCallout.kind === 'boss_rage'
                  ? 'border-red-400 bg-[#2e060d]/95 text-amber-200'
                  : interplayCallout.kind === 'parry'
                    ? 'border-cyan-300 bg-[#0b2333]/92 text-cyan-200'
                    : interplayCallout.kind === 'guard_break'
                      ? 'border-orange-400 bg-[#2d1208]/92 text-amber-200'
                      : 'border-amber-200 bg-[#201912]/92 text-white'
              }`}
            >
              <div className="text-lg font-black uppercase tracking-[0.16em] sm:text-2xl">
                {interplayCallout.text}
              </div>
              {interplayCallout.subtext && (
                <div className="text-[10px] font-extrabold uppercase tracking-widest opacity-90">
                  {interplayCallout.subtext}
                </div>
              )}
            </div>
          </div>
        )}

        {/* BOTTOM HUD: Urgent Incoming Special Alert + Desktop Action/Potion Bar */}
        <div className={`flex flex-col items-center gap-2 ${touchActive ? 'mb-44' : ''}`}>
          {/* High-Contrast Urgent Counter Alert (flips to COUNTER ARMED! once matching potion drunk) */}
          {alert && player.alive && requiredPotionSpec && (
            <div
              role="alert"
              className={`w-full max-w-md rounded-xl border-2 px-3.5 py-2 text-center shadow-lg ${
                counterAlreadyArmed
                  ? 'border-sky-300 bg-[#0b2434]/95'
                  : 'animate-pulse border-amber-300 bg-[#2b0c0c]/95'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider sm:text-sm">
                {counterAlreadyArmed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                    <span className="text-sky-200">
                      COUNTER ARMED! ({requiredPotionSpec.shortName} vs {alert.abilityName})
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span className="text-amber-200">
                      {alert.abilityName} —{' '}
                      {touchActive
                        ? `TAP ${requiredPotionSpec.shortName.toUpperCase()}!`
                        : `PRESS [${requiredPotionSpec.hotkey}] ${requiredPotionSpec.shortName.toUpperCase()}!`}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/60">
                <div
                  className={`h-full transition-[width] duration-75 ${
                    counterAlreadyArmed
                      ? 'bg-gradient-to-r from-sky-300 to-emerald-400'
                      : 'bg-gradient-to-r from-amber-300 to-red-500'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (alert.timeRemaining / Math.max(0.1, alert.totalDuration)) * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Action Bar: Dash + Special Ability + 3 Reactive Counter Potions (Desktop / non-touch only) */}
          {!touchActive && (
            <>
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {/* Guard / Parry Indicator */}
                <div
                  className={`iron-panel hidden min-h-[50px] min-w-[92px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left lg:flex ${
                    isGuarding
                      ? 'border-cyan-300 bg-[#0f2b3b] text-cyan-100'
                      : guardStamina >= 1
                        ? 'border-cyan-400/45 bg-[#121c24] text-white'
                        : 'border-red-500/40 bg-[#1e1013] text-red-300'
                  }`}
                >
                  <Shield className="h-4 w-4 shrink-0 text-cyan-300" />
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider">[F/RMB]</div>
                    <div className="text-[10px] font-bold">
                      {isGuarding ? (
                        <span className="text-cyan-200">GUARD</span>
                      ) : (
                        <span className="text-sky-300">PARRY</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Heavy Guard-Break Indicator */}
                <div
                  className={`iron-panel hidden min-h-[50px] min-w-[86px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left lg:flex ${
                    isHeavyWindup
                      ? 'border-amber-300 bg-[#361b0a] text-amber-200'
                      : attackReady
                        ? 'border-orange-400/45 bg-[#211510] text-white'
                        : 'border-white/10 bg-[#141012]/90 text-[#8a807a]'
                  }`}
                >
                  <Zap className="h-4 w-4 shrink-0 text-orange-400" />
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider">[R]</div>
                    <div className="text-[10px] font-bold">
                      {isHeavyWindup ? (
                        <span className="text-amber-300">BREAK!</span>
                      ) : (
                        <span className="text-orange-300">HEAVY</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Dash Cooldown Indicator */}
                <div
                  className={`iron-panel flex min-h-[50px] min-w-[92px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left ${
                    dashReady
                      ? 'border-sky-400/50 bg-[#121c24] text-white'
                      : 'border-white/10 bg-[#141012]/90 text-[#8a807a]'
                  }`}
                >
                  <Wind
                    className={`h-4 w-4 shrink-0 ${dashReady ? 'text-sky-300' : 'text-[#6b635e]'}`}
                  />
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider">[Shift]</div>
                    <div className="text-[10px] font-bold">
                      {dashReady ? (
                        <span className="text-sky-300">DASH</span>
                      ) : (
                        <span>{player.dashCooldown.toFixed(1)}s</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Special Ability Button */}
                <button
                  type="button"
                  disabled={!specialReady}
                  onClick={() => onTriggerSpecial?.()}
                  className={`iron-panel flex min-h-[50px] min-w-[136px] items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${FOCUS_RING} ${
                    specialReady
                      ? 'cursor-pointer border-amber-400/80 bg-[#271812] text-white hover:border-amber-300'
                      : 'cursor-not-allowed border-white/10 bg-[#141012]/90 text-[#8a807a]'
                  }`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20"
                    style={{
                      backgroundColor: specialReady ? `${playerSpecial.colorHex}44` : '#1f191c',
                    }}
                  >
                    <Flame
                      className="h-4 w-4"
                      style={{ color: specialReady ? playerSpecial.colorHex : '#6b635e' }}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-black uppercase tracking-wider">
                      [E] {playerSpecial.name}
                    </div>
                    <div className="text-[10px] font-bold">
                      {specialReady ? (
                        <span className="text-amber-300">READY</span>
                      ) : (
                        <span>{player.specialCooldown.toFixed(1)}s</span>
                      )}
                    </div>
                  </div>
                </button>

                {/* Reactive Counter Potion Bar */}
                <div className="flex items-center gap-1.5" role="group" aria-label="Counter Potions">
                  {POTION_LIST.map((potion) => {
                    const count = player.potions[potion.id] ?? 0;
                    const hasStock = player.infinitePotions || count > 0;
                    const isActiveShield = player.activeCounterPotion === potion.id;
                    const isUrgent =
                      alert?.requiredPotion === potion.id && player.alive && !isActiveShield;
                    const isDimmedBySpotlight = hasUrgentUnarmed && !isUrgent;
                    const isDisabled = !hasStock || !player.alive || isActiveShield;

                    return (
                      <button
                        key={potion.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => onDrinkPotion?.(potion.id)}
                        className={`flex min-h-[50px] min-w-[116px] flex-col justify-center rounded-xl border px-2.5 py-1.5 text-left transition-all ${FOCUS_RING} ${
                          isDimmedBySpotlight ? 'opacity-35' : 'opacity-100'
                        } ${
                          isActiveShield
                            ? 'cursor-default border-2 border-sky-300 bg-[#102533] text-sky-100'
                            : isUrgent
                              ? 'scale-105 cursor-pointer border-2 border-amber-300 bg-[#3a1d0c] text-white shadow-lg'
                              : hasStock && player.alive
                                ? 'iron-panel cursor-pointer text-[#f5efe6] hover:border-amber-400/60'
                                : 'cursor-not-allowed border-white/5 bg-[#120e10]/80 text-[#6e6661]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                          <span className="flex items-center gap-1 truncate">
                            {getPotionIcon(potion.id, 'h-3.5 w-3.5 shrink-0')}
                            [{potion.hotkey}] {potion.shortName}
                          </span>
                          <span className="shrink-0 text-[10px] text-amber-300">
                            {player.infinitePotions ? '∞' : `x${count}`}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-wider">
                          {isActiveShield ? (
                            <span className="text-sky-300">COUNTER ARMED!</span>
                          ) : isUrgent ? (
                            <span className="text-amber-300">DRINK NOW!</span>
                          ) : (
                            <span className="text-[#a89f96]">
                              vs {SPECIAL_ABILITIES[potion.countersAbility].name}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop Controls Hint */}
              <div className="hidden items-center gap-2.5 rounded-lg bg-[#0d090b]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#a89f96] md:flex">
                <span>WASD Move</span>
                <span>·</span>
                <span>Click/Space Strike</span>
                <span>·</span>
                <span>F/RMB Guard &amp; Parry</span>
                <span>·</span>
                <span>R Heavy Break</span>
                <span>·</span>
                <span>Shift Dash</span>
                <span>·</span>
                <span>E Special</span>
                <span>·</span>
                <span>1-3 Potions</span>
                <span>·</span>
                <span>V Cam</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Combat Pause & Settings Modal (Houses Dev Wireframe Toggle, Accessibility, Touch Toggle, Controls, Exit) */}
      {paused && (
        <div
          className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#090607]/85 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Battle Menu and Settings"
        >
          <div
            className="iron-panel max-h-[calc(100dvh-1.5rem)] w-full max-w-sm overflow-y-auto overscroll-y-contain rounded-2xl border border-amber-400/40 p-5"
            style={{
              touchAction: 'pan-y',
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 'max(2rem, calc(var(--sab) + 1.5rem))',
            }}
          >
            <h2 className="text-center text-xl font-black uppercase tracking-[0.16em] text-amber-300">
              Battle Menu
            </h2>
            <p className="mt-1 text-center text-xs text-[#a89f96]">
              Press Escape anytime to resume
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => togglePause(false)}
                className={`crimson-cta flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-black uppercase tracking-widest text-white ${FOCUS_RING}`}
              >
                <Play className="h-4 w-4" />
                Resume Battle
              </button>

              {/* Audio & Haptics Controls (Music Volume, SFX Volume, Haptics On/Off) */}
              <div className="rounded-xl border border-white/12 bg-[#161013] p-3">
                <div className="mb-2 text-[10px] font-black uppercase tracking-[0.16em] text-amber-300">
                  Audio &amp; Haptics
                </div>

                <label className="flex min-h-[44px] flex-col justify-center gap-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-[#f5efe6]">
                    <span className="flex items-center gap-1.5">
                      <Music className="h-3.5 w-3.5 text-amber-400" />
                      Music Volume
                    </span>
                    <span className="text-amber-300">{Math.round(musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(musicVolume * 100)}
                    onChange={(e) => setMusicVolume?.(Number(e.target.value) / 100)}
                    aria-label="Music Volume"
                    className="h-2 w-full cursor-pointer accent-amber-400"
                  />
                </label>

                <label className="mt-1 flex min-h-[44px] flex-col justify-center gap-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-[#f5efe6]">
                    <span className="flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                      SFX Volume
                    </span>
                    <span className="text-amber-300">{Math.round(sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(sfxVolume * 100)}
                    onChange={(e) => setSfxVolume?.(Number(e.target.value) / 100)}
                    aria-label="SFX Volume"
                    className="h-2 w-full cursor-pointer accent-amber-400"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    if (!muted) soundEngine.playUiClick();
                    setHapticsEnabled?.(!hapticsEnabled);
                  }}
                  aria-pressed={hapticsEnabled}
                  className={`mt-1.5 flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1d1519] px-3 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
                >
                  <span className="flex items-center gap-2">
                    <Vibrate className="h-4 w-4 text-amber-400" />
                    Tactile Haptics
                  </span>
                  <span className={hapticsEnabled ? 'text-emerald-300' : 'text-[#a89f96]'}>
                    {hapticsEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleTouchControls();
                }}
                aria-pressed={showTouchControls}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1a1316] px-3.5 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
              >
                <span className="flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-amber-400" />
                  On-Screen Touch Controls
                </span>
                <span className="text-amber-300">{showTouchControls ? 'ON' : 'AUTO'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleHighContrast();
                }}
                aria-pressed={highContrast}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1a1316] px-3.5 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
              >
                <span>High-Contrast / Color-Blind HUD</span>
                <span className="text-amber-300">{highContrast ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleReducedMotion();
                }}
                aria-pressed={reducedMotion}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1a1316] px-3.5 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
              >
                <span>Reduced Camera Shake / Motion</span>
                <span className="text-amber-300">{reducedMotion ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleWireframe();
                }}
                aria-pressed={showWireframe}
                className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-[#1a1316] px-3.5 text-xs font-extrabold uppercase text-[#f5efe6] hover:border-amber-400/50 ${FOCUS_RING}`}
              >
                <span className="flex items-center gap-2">
                  <Grid3X3 className="h-4 w-4 text-[#a89f96]" />
                  Wireframe Debug (Dev)
                </span>
                <span className="text-amber-300">{showWireframe ? 'ON' : 'OFF'}</span>
              </button>

              <div className="rounded-xl border border-white/10 bg-[#130f11] p-3 text-[11px] text-[#c7bdb3]">
                <div className="mb-1 font-black uppercase tracking-wider text-amber-300">
                  Quick Controls
                </div>
                <p>WASD / Arrows: Move · Click / Space: Quick Strike · Shift: Dash</p>
                <p className="mt-0.5">
                  F / Right-Click: Guard &amp; Perfect Parry · R / Hold Atk: Heavy Guard-Break
                </p>
                <p className="mt-0.5">
                  E: Special · 1 Flame Res · 2 Water Bottle · 3 Gold Res · V: Camera
                </p>
              </div>

              <button
                type="button"
                onClick={handleExit}
                className={`mt-1 flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-500/45 bg-[#241013] text-xs font-extrabold uppercase tracking-wider text-red-200 hover:border-red-400 ${FOCUS_RING}`}
              >
                <LogOut className="h-4 w-4" />
                Exit to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
