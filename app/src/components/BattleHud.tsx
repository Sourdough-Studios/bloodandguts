import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudLightning,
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
  Sparkles,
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
  kind: 'parry' | 'guard_break' | 'clash' | 'boss_rage' | 'deflect' | 'spirit_orb' | 'multi_kill';
  text: string;
  subtext?: string;
}

export interface BattleHudProps {
  onTriggerSpecial?: () => void;
  onTriggerStorm?: () => void;
  onTriggerSmokeBomb?: () => void;
  onDrinkPotion?: (potionId: PotionId) => void;
  onExitBattle?: () => void;
  onPauseChange?: (paused: boolean) => void;
  interplayCallout?: InterplayCallout | null;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8be5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#120e0c]';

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

function getUrgentPotionClasses(potionId: PotionId, reducedMotion: boolean): string {
  const pulse = reducedMotion ? '' : 'animate-pulse ';
  switch (potionId) {
    case 'flame_resistance_potion':
      return `${pulse}border-2 border-[#ff8c42] bg-[#4a1c08] text-[#fff3e0] ring-2 ring-[#ff8c42]/85 shadow-[0_0_18px_rgba(255,140,66,0.75)]`;
    case 'water_bottle':
      return `${pulse}border-2 border-[#5ce1ff] bg-[#0b2f3d] text-[#e6fbff] ring-2 ring-[#5ce1ff]/85 shadow-[0_0_18px_rgba(92,225,255,0.75)]`;
    case 'gold_resistance_potion':
      return `${pulse}border-2 border-[#ffe066] bg-[#3d2b07] text-[#fffbe6] ring-2 ring-[#ffe066]/85 shadow-[0_0_18px_rgba(255,224,102,0.8)]`;
  }
}

function getUrgentPotionTextClass(potionId: PotionId): string {
  switch (potionId) {
    case 'flame_resistance_potion':
      return 'text-[#ffb37a]';
    case 'water_bottle':
      return 'text-[#8cf0ff]';
    case 'gold_resistance_potion':
      return 'text-[#ffe680]';
  }
}

function getPotionIcon(potionId: PotionId, className = 'h-3.5 w-3.5 shrink-0') {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className={`${className} text-[#f27138]`} aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className={`${className} text-[#58b8d6]`} aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className={`${className} text-[#e8be5a]`} aria-hidden="true" />;
  }
}

const HitPipBar: React.FC<{
  hitsRemaining: number;
  maxHits: number;
  fillColor: string;
  compact?: boolean;
}> = ({ hitsRemaining, maxHits, fillColor, compact = false }) => {
  const pips = Array.from({ length: maxHits }, (_, idx) => idx < hitsRemaining);
  const isDense = maxHits >= 25;
  const gapClass = isDense
    ? 'gap-[1px]'
    : maxHits >= 15
      ? 'gap-[1.5px]'
      : compact
        ? 'gap-[2px]'
        : 'gap-[3px]';
  return (
    <div
      className={`flex w-full items-center overflow-hidden ${gapClass}`}
      aria-label={`${hitsRemaining} of ${maxHits} hits remaining`}
    >
      {pips.map((filled, idx) => (
        <span
          key={idx}
          className={`min-w-0 flex-1 -skew-x-12 transition-colors ${
            isDense ? '' : 'border '
          }${compact ? 'h-1.5 sm:h-2' : 'h-2.5 sm:h-3'}`}
          style={{
            backgroundColor: filled ? fillColor : '#261e19',
            borderColor: filled ? 'rgba(244,234,213,0.45)' : 'rgba(217,164,56,0.14)',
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
  const isBlinded = Boolean(
    (enemy as FighterHudSummary & { smokeBlinded?: boolean }).smokeBlinded && enemy.alive,
  );

  return (
    <div
      className={`border ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${
        !enemy.alive
          ? 'border-[#d9a438]/10 bg-[#14100e]/75 opacity-55'
          : isLastHit
            ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-[#e8be5a] bg-[#2e0c0c]/96 shadow-xl`
            : isBossEnraged
              ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-[#e0382b] bg-[#2b0a0c]/96 shadow-xl`
              : isBoss
                ? 'woodblock-panel border-[#cf2a1e]/85 bg-[#210c0d]/95'
                : 'woodblock-panel'
      }`}
    >
      <div
        className={`mb-1 flex items-center justify-between gap-1.5 ${
          compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'
        }`}
      >
        <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-[#f4ead5]">
          {isBoss ? (
            <Skull
              className={`h-3.5 w-3.5 shrink-0 ${isBossEnraged ? 'text-[#e8be5a]' : 'text-[#e0382b]'}`}
            />
          ) : (
            <span
              className="h-2.5 w-2.5 shrink-0 border border-[#f4ead5]/45"
              style={{ backgroundColor: armor.material.primaryHex }}
            />
          )}
          <span className="font-woodblock truncate uppercase leading-tight">
            {isBoss
              ? enemy.id === 'boss_shadow_gale'
                ? 'SHADOW GALE · BOSS V'
                : `${
                    enemy.id.includes('dungeon')
                      ? 'DUNGEON OVERLORD'
                      : enemy.id === 'boss_shadow_inferno'
                        ? 'SHADOW INFERNO'
                        : enemy.id === 'boss_shadow_storm'
                          ? 'SHADOW STORM'
                          : enemy.id === 'boss_shadow_warlord'
                            ? 'SHADOW WARLORD'
                            : 'SHADOW KING'
                  } (${enemy.displayName})`
              : enemy.displayName}
          </span>
          {isLastHit ? (
            <span className="hanko-stamp shrink-0 -rotate-2 px-1.5 py-0 text-[9px] font-black uppercase tracking-wider">
              LAST HIT!
            </span>
          ) : isBlinded ? (
            <span className="font-stat shrink-0 whitespace-nowrap border border-[#94a3b8] bg-[#1e293b] px-1.5 py-0 text-[9px] font-black uppercase tracking-wider text-[#e2e8f0]">
              BLINDED
            </span>
          ) : isBossEnraged ? (
            <span className="hanko-stamp shrink-0 -rotate-2 px-1.5 py-0 text-[9px] font-black uppercase tracking-wider">
              PHASE II · RAGE
            </span>
          ) : null}
        </div>
        <span
          className={`font-stat shrink-0 font-black ${
            !enemy.alive
              ? 'text-[#e0382b]'
              : isBossEnraged
                ? 'text-[#f7d894]'
                : isBoss
                  ? 'text-[#f2958d]'
                  : 'text-[#cfc3ae]'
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
        fillColor={isBossEnraged ? '#e67e22' : isBoss ? '#cf2a1e' : '#df6a2e'}
        compact={compact || (!isBoss && !mirrored)}
      />
      {mirrored && (
        <div className="font-stat mt-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#b4a68e]">
          <span className="truncate">{armor.name} Armor</span>
          <span>Rival</span>
        </div>
      )}
    </div>
  );
};

export const BattleHud: React.FC<BattleHudProps> = ({
  onTriggerSpecial,
  onTriggerStorm,
  onTriggerSmokeBomb,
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

  // Read samurai interplay & Spirit Surge fields gracefully
  const extPlayer = player as FighterHudSummary & {
    guardStamina?: number;
    maxGuardStamina?: number;
    isGuarding?: boolean;
    isHeavyWindup?: boolean;
    flowCombo?: number;
    staggerTimer?: number;
    comboStep?: number;
    riposteReady?: boolean;
    spiritSurgeTimer?: number;
  };
  const guardStamina = extPlayer.guardStamina ?? 3;
  const maxGuardStamina = extPlayer.maxGuardStamina ?? 3;
  const isGuarding = Boolean(extPlayer.isGuarding);
  const isHeavyWindup = Boolean(extPlayer.isHeavyWindup);
  const flowCombo = extPlayer.flowCombo ?? 0;
  const isStaggered = (extPlayer.staggerTimer ?? 0) > 0.05;
  const riposteReady = Boolean(extPlayer.riposteReady);
  const spiritSurgeTimer = extPlayer.spiritSurgeTimer ?? 0;
  const zenOverdrive = Boolean(player.zenOverdrive);
  const lastBreath = Boolean(player.lastBreath || (player.alive && player.hitsRemaining === 1));

  // Deduplicate interplayCallout against BattleOverlays active banner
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
  const stormReady = Boolean(player.canUseStorm && player.stormCooldown <= 0.05 && player.alive);
  const dashReady = player.dashCooldown <= 0.05 && player.alive;
  const smokeBombCooldown = player.smokeBombCooldown ?? 0;
  const smokeReady = Boolean(smokeBombCooldown <= 0.05 && player.alive);
  const smokeActive = Boolean(player.smokeStealthActive && player.alive);
  const playerBlinded = Boolean(
    (player as FighterHudSummary & { smokeBlinded?: boolean }).smokeBlinded && player.alive,
  );
  const playerBlindTimer =
    (player as FighterHudSummary & { smokeBlindTimer?: number }).smokeBlindTimer ?? 0;
  const playerSmokeScreenActive = Boolean(
    (matchHud as typeof matchHud & { playerSmokeScreenActive?: boolean }).playerSmokeScreenActive,
  );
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
  const spiritOrbActive = Boolean(matchHud.spiritOrb?.active);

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
      {/* Full-Screen Sumi-e Smoke Screen Overlay (Zero backdrop-filter, behind z-20 HUD controls) */}
      {(playerBlinded || playerSmokeScreenActive) && (
        <div
          aria-hidden={!playerBlinded}
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-300"
          style={
            playerBlinded
              ? {
                  opacity: Math.max(0.25, Math.min(1, 0.35 + playerBlindTimer * 0.45)),
                  background:
                    'radial-gradient(circle at 30% 35%, rgba(71,85,105,0.42) 0%, transparent 50%), radial-gradient(circle at 72% 65%, rgba(51,65,85,0.48) 0%, transparent 55%), radial-gradient(circle at 50% 48%, rgba(28,36,48,0.84) 0%, rgba(15,23,34,0.92) 65%, rgba(9,13,20,0.96) 100%)',
                }
              : {
                  opacity: 1,
                  background:
                    'radial-gradient(circle at 22% 28%, rgba(148,163,184,0.22) 0%, transparent 45%), radial-gradient(circle at 78% 72%, rgba(100,116,139,0.24) 0%, transparent 48%), radial-gradient(circle at 50% 50%, rgba(71,85,105,0.14) 0%, rgba(51,65,85,0.28) 58%, rgba(15,23,42,0.54) 100%)',
                }
          }
        >
          {playerBlinded && (
            <div className="flex h-full w-full items-center justify-center px-4">
              <div
                role="status"
                className={`${
                  reducedMotion ? '' : 'animate-pulse '
                }woodblock-panel font-stat flex items-center gap-2 border-2 border-[#94a3b8] bg-[#0f172a]/95 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#e2e8f0] shadow-2xl sm:text-sm`}
              >
                <Cloud className="h-4 w-4 shrink-0 text-[#cbd5e1]" aria-hidden="true" />
                <span>BLINDED BY SMOKE!</span>
                {playerBlindTimer > 0.05 && (
                  <span className="text-[#94a3b8]">{playerBlindTimer.toFixed(1)}s</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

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
            {/* Top-Left: Player Fighter Woodblock Card */}
            <div className="pointer-events-auto flex w-full max-w-[195px] flex-col gap-1 sm:max-w-[300px]">
              <div
                className={`woodblock-panel px-2.5 py-1.5 sm:px-3 sm:py-2 ${
                  playerLastHit
                    ? `${reducedMotion ? '' : 'animate-pulse '}border-2 border-[#cf2a1e] bg-[#2a0b0c]/95`
                    : ''
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-1 sm:gap-1.5">
                  <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
                    <span className="font-woodblock truncate text-[11px] font-extrabold uppercase leading-tight tracking-normal text-[#f4ead5] sm:text-sm sm:tracking-wide">
                      {player.displayName}
                    </span>
                    <span
                      className="font-stat shrink-0 border border-black/40 px-1 py-0.5 text-[9px] font-extrabold uppercase text-[#14100e] sm:px-1.5 sm:text-[10px]"
                      style={{ backgroundColor: playerPos.badgeColor }}
                    >
                      {playerPos.label}
                    </span>
                  </div>
                  <span
                    className={`font-stat shrink-0 text-[10px] font-black sm:text-xs ${
                      lastBreath ? 'text-[#f7de9c]' : 'text-[#89dca8]'
                    }`}
                  >
                    {lastBreath ? (
                      'LAST BREATH'
                    ) : (
                      <>
                        {player.hitsRemaining}/{player.maxHits}
                        <span className="hidden sm:inline"> HITS</span>
                      </>
                    )}
                  </span>
                </div>

                <HitPipBar
                  hitsRemaining={player.hitsRemaining}
                  maxHits={player.maxHits}
                  fillColor={player.hitsRemaining <= 2 ? '#cf2a1e' : '#3fb97e'}
                />

                {/* 3 Guard Stamina Pips + FLOW xN / RIPOSTE Stamp */}
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`Guard stamina ${Math.floor(guardStamina)} of ${maxGuardStamina}`}
                  >
                    <Shield
                      className={`h-3 w-3 shrink-0 ${
                        isStaggered
                          ? 'text-[#e0382b]'
                          : isGuarding
                            ? 'text-[#7be2fa]'
                            : 'text-[#58b8d6]/85'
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
                            className={`h-1.5 w-4 -skew-x-12 border transition-colors sm:w-5 ${
                              isStaggered
                                ? 'border-[#e0382b]/60 bg-[#361010]'
                                : filled
                                  ? isGuarding
                                    ? 'border-[#b3f1ff] bg-[#7be2fa]'
                                    : 'border-[#8fd9f2]/75 bg-[#58b8d6]'
                                  : partial
                                    ? 'border-[#58b8d6]/40 bg-[#183847]'
                                    : 'border-[#d9a438]/15 bg-[#221b17]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {spiritSurgeTimer > 0.05 && (
                      <span
                        className={`${
                          reducedMotion ? '' : 'animate-pulse '
                        }font-stat shrink-0 border border-[#f7de9c] bg-[#36240c] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#f7de9c] shadow`}
                      >
                        SURGE {spiritSurgeTimer.toFixed(1)}s
                      </span>
                    )}
                    {riposteReady ? (
                      <span className="font-stat shrink-0 animate-pulse border border-[#7be2fa] bg-[#102d3a] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#c5f4ff]">
                        RIPOSTE!
                      </span>
                    ) : zenOverdrive ? (
                      <span
                        className={`${
                          reducedMotion ? '' : 'animate-pulse '
                        }font-stat shrink-0 border border-[#f7de88] bg-gradient-to-r from-[#a66d08] via-[#cf2a1e] to-[#a66d08] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#fff8e7] shadow`}
                      >
                        ZEN{flowCombo >= 5 ? ` x${flowCombo}` : ''}
                      </span>
                    ) : flowCombo >= 2 ? (
                      <span className="hanko-stamp shrink-0 -rotate-2 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                        FLOW x{flowCombo}
                      </span>
                    ) : isStaggered ? (
                      <span className="font-stat shrink-0 border border-[#cf2a1e]/60 bg-[#30100e] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#f59c95]">
                        BROKEN!
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="font-stat mt-1 flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#b4a68e]">
                  <span className="flex items-center gap-1 truncate">
                    <span
                      className="h-2 w-2 shrink-0 border border-[#f4ead5]/45"
                      style={{ backgroundColor: playerArmor.material.primaryHex }}
                    />
                    {playerArmor.name}
                  </span>
                  {player.activeCounterPotion && (
                    <span className="flex shrink-0 items-center gap-1 border border-[#58b8d6]/55 bg-[#10242e] px-1.5 py-0.5 text-[9px] font-black text-[#a8e2f7]">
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

              {/* Optional Acer Ally Mini Card */}
              {matchHud.allyAcer && (
                <div className="woodblock-panel border-[#e8be5a]/55 px-2.5 py-1 text-[10px]">
                  <div className="mb-0.5 flex items-center justify-between gap-1.5">
                    <div className="font-woodblock flex min-w-0 items-center gap-1 font-extrabold text-[#f7de9c]">
                      <Crown className="h-3 w-3 shrink-0 text-[#e8be5a]" />
                      <span className="font-stat bg-[#e8be5a] px-1 py-0 text-[9px] font-black uppercase text-[#14100e]">
                        ALLY
                      </span>
                      <span className="truncate">Acer ({matchHud.allyAcer.displayName})</span>
                    </div>
                    <span className="font-stat shrink-0 font-black text-[#e8be5a]">
                      {matchHud.allyAcer.alive
                        ? `${matchHud.allyAcer.hitsRemaining}/${matchHud.allyAcer.maxHits}`
                        : 'KO'}
                    </span>
                  </div>
                  <HitPipBar
                    hitsRemaining={matchHud.allyAcer.hitsRemaining}
                    maxHits={matchHud.allyAcer.maxHits}
                    fillColor="#e8be5a"
                    compact
                  />
                </div>
              )}
            </div>

            {/* Top-Center: Mode / Round + Enemies Left OR Mirrored 1v1 Center Seal */}
            <div
              className={`woodblock-panel pointer-events-auto order-3 mx-auto flex items-center gap-2 px-2.5 py-1 text-[11px] sm:order-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                lastHitTension ? 'border-[#e8be5a] bg-[#2a0c0c]/95' : ''
              }`}
            >
              <span
                className={`font-woodblock whitespace-nowrap font-extrabold uppercase tracking-wider ${
                  matchHud.practiceMode
                    ? 'text-[#7be2fa]'
                    : matchHud.mode === 'dungeon'
                      ? 'text-[10px] text-[#6ee7b7] sm:text-xs'
                      : 'text-[#e8be5a]'
                }`}
              >
                {matchHud.practiceMode
                  ? 'Sparring Dojo'
                  : matchHud.mode === 'dungeon'
                    ? `Dungeon · Floor ${matchHud.dungeonFloor ?? 1}/100`
                    : matchHud.mode === 'tournament' && tournament
                      ? `${tournament.roundName} · R${tournament.round}/3`
                      : modeSpec.shortName}
              </span>
              <span className="h-3 w-px bg-[#d9a438]/30" />
              {matchHud.practiceMode ? (
                <span className="font-stat font-extrabold uppercase tracking-wider text-[#a8e2f7]">
                  Practice · ∞ Potions
                </span>
              ) : matchHud.mode === 'dungeon' && matchHud.dungeonGateOpen ? (
                <span
                  className={`${
                    reducedMotion ? '' : 'animate-pulse '
                  }font-stat inline-flex items-center gap-1 whitespace-nowrap border border-[#34d399] bg-[#0b2e22] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#a7f3d0]`}
                >
                  GATE OPEN ▲
                </span>
              ) : lastHitTension ? (
                <span
                  className={`${
                    reducedMotion ? '' : 'animate-pulse '
                  }hanko-stamp -rotate-2 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider`}
                >
                  LAST HIT!
                </span>
              ) : matchHud.stormActive ? (
                <span
                  className={`${
                    reducedMotion ? '' : 'animate-pulse '
                  }font-stat inline-flex items-center gap-1 border border-[#e0382b] bg-[#360d0d] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ffb4ad]`}
                >
                  <AlertTriangle className="h-3 w-3 shrink-0 text-[#ff6b5e]" aria-hidden="true" />
                  <span>STORM CLOSING</span>
                </span>
              ) : spiritOrbActive ? (
                <span
                  className={`${
                    reducedMotion ? '' : 'animate-pulse '
                  }font-stat inline-flex items-center gap-1 border border-[#e8be5a] bg-[#2c1d0d] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#f7de9c]`}
                >
                  <Sparkles className="h-3 w-3 text-[#e8be5a]" aria-hidden="true" />
                  <span>SPIRIT ORB</span>
                </span>
              ) : (
                <span className="font-stat font-extrabold uppercase tracking-wider text-[#f4ead5]">
                  {isMirroredDuel ? 'VS' : `Enemies Left: ${aliveEnemiesCount}`}
                </span>
              )}
            </div>

            {/* Top-Right: Mirrored P2 Card (Desktop 1v1) + Controls Cluster */}
            <div className="pointer-events-auto order-2 flex items-start gap-1.5 sm:order-3">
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
                  className={`woodblock-panel font-stat flex min-h-[44px] cursor-pointer items-center gap-1 px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#e8be5a] transition-colors hover:border-[#e8be5a] ${FOCUS_RING}`}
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
                  className={`woodblock-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#f4ead5] hover:border-[#e8be5a]/70 ${FOCUS_RING}`}
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4 text-[#e0382b]" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => togglePause(!paused)}
                  aria-label="Pause and Settings"
                  aria-expanded={paused}
                  className={`woodblock-panel font-stat flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 px-2.5 text-xs font-extrabold uppercase tracking-wider text-[#f4ead5] hover:border-[#e8be5a]/70 ${FOCUS_RING}`}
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

          {/* Dungeon Gate Open Forward-Advance Prompt */}
          {matchHud.mode === 'dungeon' && matchHud.dungeonGateOpen && matchHud.phase === 'fighting' && (
            <div
              role="status"
              className={`${
                reducedMotion ? '' : 'animate-pulse '
              }woodblock-panel font-stat mx-auto flex max-w-[92vw] items-center justify-center gap-1.5 border-[#34d399] bg-[#0a261d]/95 px-3 py-1 text-center text-[10px] font-black uppercase tracking-wider text-[#a7f3d0] sm:text-xs`}
            >
              <span>GATE OPEN — MOVE NORTH ▲ (+5 HP HEAL)</span>
            </div>
          )}

          {/* First-Battle Micro-Tip Scroll Strip (brand-new players only) */}
          {showFirstTip && matchHud.phase === 'fighting' && !alert && (
            <div
              role="status"
              onClick={dismissFirstTip}
              className="woodblock-panel font-stat pointer-events-auto mx-auto flex max-w-md cursor-pointer items-center gap-1.5 border-[#d9a438]/60 px-3 py-1 text-center text-[10px] font-bold text-[#f4ead5] transition-opacity hover:border-[#e8be5a] sm:text-[11px]"
            >
              <span>
                Tap ATK 3× for Finisher · Hold ATK to Break Guard · Time Guard for Perfect Parry!
              </span>
              <span
                className="shrink-0 text-[9px] font-black uppercase text-[#e8be5a]"
                aria-hidden="true"
              >
                ✕
              </span>
            </div>
          )}
        </div>

        {/* Deduplicated Non-Blocking Top-Center Sumi-e Callout */}
        {showFallbackInterplayCallout && interplayCallout && (
          <div
            key={interplayCallout.id}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-[18%] z-30 flex flex-col items-center px-4 text-center"
          >
            <div
              className={`ink-banner px-6 py-2.5 shadow-2xl ${
                interplayCallout.kind === 'boss_rage' || interplayCallout.kind === 'multi_kill'
                  ? 'border-[#e0382b] text-[#f7de9c]'
                  : interplayCallout.kind === 'parry' || interplayCallout.kind === 'deflect'
                    ? 'border-[#7be2fa] text-[#c5f4ff]'
                    : interplayCallout.kind === 'spirit_orb'
                      ? 'border-[#e8be5a] text-[#f7de9c]'
                      : interplayCallout.kind === 'guard_break'
                        ? 'border-[#f2994a] text-[#f7d894]'
                        : 'border-[#e8be5a] text-[#f4ead5]'
              }`}
            >
              <div className="font-brush text-xl uppercase tracking-[0.12em] sm:text-3xl">
                {interplayCallout.text}
              </div>
              {interplayCallout.subtext && (
                <div className="font-stat text-[11px] font-extrabold uppercase tracking-widest opacity-90">
                  {interplayCallout.subtext}
                </div>
              )}
            </div>
          </div>
        )}

        {/* BOTTOM HUD: Urgent Incoming Special Alert + Desktop Action/Potion Bar */}
        <div className={`flex flex-col items-center gap-2 ${touchActive ? 'mb-44' : ''}`}>
          {/* High-Contrast Urgent Counter Alert */}
          {alert && player.alive && requiredPotionSpec && (
            <div
              role="alert"
              className={`w-full max-w-md border-2 px-3.5 py-2 text-center shadow-xl ${
                counterAlreadyArmed
                  ? 'border-[#58b8d6] bg-[#0e232e]/96'
                  : 'animate-pulse border-[#e8be5a] bg-[#2c0b0a]/96'
              }`}
            >
              <div className="font-woodblock flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-wider sm:text-sm">
                {counterAlreadyArmed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7be2fa]" />
                    <span className="text-[#a8e2f7]">
                      COUNTER ARMED! ({requiredPotionSpec.shortName} vs {alert.abilityName})
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#e8be5a]" />
                    <span className="text-[#f7de9c]">
                      {alert.abilityName} —{' '}
                      {touchActive
                        ? `TAP ${requiredPotionSpec.shortName.toUpperCase()}!`
                        : `PRESS [${requiredPotionSpec.hotkey}] ${requiredPotionSpec.shortName.toUpperCase()}!`}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden bg-black/65">
                <div
                  className={`h-full transition-[width] duration-75 ${
                    counterAlreadyArmed
                      ? 'bg-gradient-to-r from-[#58b8d6] to-[#47b881]'
                      : 'bg-gradient-to-r from-[#e8be5a] to-[#cf2a1e]'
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

          {/* Action Bar: Guard, Heavy, Dash, Special Ability + 3 Reactive Counter Potions (Desktop only) */}
          {!touchActive && (
            <>
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                {/* Guard / Parry Indicator */}
                <div
                  className={`woodblock-panel font-stat hidden min-h-[50px] min-w-[92px] items-center gap-1.5 px-2.5 py-1.5 text-left lg:flex ${
                    isGuarding
                      ? 'border-[#7be2fa] bg-[#102b38] text-[#c5f4ff]'
                      : guardStamina >= 1
                        ? 'border-[#58b8d6]/45 text-[#f4ead5]'
                        : 'border-[#cf2a1e]/50 bg-[#241010] text-[#f59c95]'
                  }`}
                >
                  <Shield className="h-4 w-4 shrink-0 text-[#58b8d6]" />
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider">[F/RMB]</div>
                    <div className="text-[10px] font-bold">
                      {isGuarding ? (
                        <span className="text-[#7be2fa]">GUARD</span>
                      ) : (
                        <span className="text-[#9ad5ea]">PARRY</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Heavy Guard-Break Indicator */}
                <div
                  className={`woodblock-panel font-stat hidden min-h-[50px] min-w-[86px] items-center gap-1.5 px-2.5 py-1.5 text-left lg:flex ${
                    isHeavyWindup
                      ? 'border-[#e8be5a] bg-[#361c0b] text-[#f7de9c]'
                      : attackReady
                        ? 'border-[#e07a32]/55 text-[#f4ead5]'
                        : 'border-[#d9a438]/15 text-[#8d8070]'
                  }`}
                >
                  <Zap className="h-4 w-4 shrink-0 text-[#f2994a]" />
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider">[R]</div>
                    <div className="text-[10px] font-bold">
                      {isHeavyWindup ? (
                        <span className="text-[#e8be5a]">BREAK!</span>
                      ) : (
                        <span className="text-[#f2994a]">HEAVY</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Dash Cooldown Indicator */}
                <div
                  className={`woodblock-panel font-stat flex min-h-[50px] min-w-[92px] items-center gap-2 px-2.5 py-2 text-left ${
                    dashReady
                      ? 'border-[#58b8d6]/50 text-[#f4ead5]'
                      : 'border-[#d9a438]/15 text-[#8d8070]'
                  }`}
                >
                  <Wind
                    className={`h-4 w-4 shrink-0 ${dashReady ? 'text-[#58b8d6]' : 'text-[#6e6459]'}`}
                  />
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider">[Shift]</div>
                    <div className="text-[10px] font-bold">
                      {dashReady ? (
                        <span className="text-[#9ad5ea]">DASH</span>
                      ) : (
                        <span>{player.dashCooldown.toFixed(1)}s</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Rechargeable Smoke Bomb Button */}
                <button
                  type="button"
                  disabled={!smokeReady}
                  onClick={() => onTriggerSmokeBomb?.()}
                  aria-label="Throw Smoke Bomb"
                  className={`woodblock-panel font-stat flex min-h-[50px] min-w-[98px] items-center gap-1.5 px-2.5 py-2 text-left transition-colors ${FOCUS_RING} ${
                    smokeActive
                      ? 'cursor-default border-[#cbd5e1] bg-[#1e293b] text-[#f1f5f9] shadow-[0_0_12px_rgba(148,163,184,0.45)]'
                      : smokeReady
                        ? 'cursor-pointer border-[#94a3b8]/75 bg-[#1a222d] text-[#e2e8f0] hover:border-[#e2e8f0]'
                        : 'cursor-not-allowed border-[#d9a438]/15 text-[#8d8070]'
                  }`}
                >
                  <Cloud
                    className={`h-4 w-4 shrink-0 ${
                      smokeActive
                        ? 'text-[#f8fafc]'
                        : smokeReady
                          ? 'text-[#cbd5e1]'
                          : 'text-[#6e6459]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="whitespace-nowrap text-[10px] font-extrabold uppercase tracking-wider">
                      [C] Smoke
                    </div>
                    <div className="text-[10px] font-bold">
                      {smokeActive ? (
                        <span className="text-[#f8fafc]">STEALTH</span>
                      ) : smokeReady ? (
                        <span className="text-[#cbd5e1]">READY</span>
                      ) : (
                        <span>{smokeBombCooldown.toFixed(1)}s</span>
                      )}
                    </div>
                  </div>
                </button>

                {/* Special Ability Button */}
                <button
                  type="button"
                  disabled={!specialReady}
                  onClick={() => onTriggerSpecial?.()}
                  className={`woodblock-panel font-stat flex min-h-[50px] min-w-[136px] items-center gap-2 px-3 py-2 text-left transition-colors ${FOCUS_RING} ${
                    specialReady
                      ? 'cursor-pointer border-[#e8be5a]/85 bg-[#291810] text-[#f4ead5] hover:border-[#e8be5a]'
                      : 'cursor-not-allowed border-[#d9a438]/15 text-[#8d8070]'
                  }`}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#f4ead5]/25"
                    style={{
                      backgroundColor: specialReady ? `${playerSpecial.colorHex}44` : '#1f1916',
                    }}
                  >
                    <Flame
                      className="h-4 w-4"
                      style={{ color: specialReady ? playerSpecial.colorHex : '#6e6459' }}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-extrabold uppercase tracking-wider">
                      [E] {playerSpecial.name}
                    </div>
                    <div className="text-[10px] font-bold">
                      {specialReady ? (
                        <span className="text-[#e8be5a]">READY</span>
                      ) : (
                        <span>{player.specialCooldown.toFixed(1)}s</span>
                      )}
                    </div>
                  </div>
                </button>

                {/* Dedicated Ultimate Move: Storm Button (Shadow King & Golden Crown Armor) */}
                {player.canUseStorm && (
                  <button
                    type="button"
                    disabled={!stormReady}
                    onClick={() => onTriggerStorm?.()}
                    aria-label="Cast Ultimate Storm Move"
                    className={`woodblock-panel font-stat flex min-h-[50px] min-w-[114px] items-center gap-2 px-2.5 py-2 text-left transition-colors ${FOCUS_RING} ${
                      stormReady
                        ? 'cursor-pointer border-[#67e8f9] bg-[#0b2736] text-[#e6fbff] shadow-[0_0_14px_rgba(103,232,249,0.45)] hover:border-[#f7de88]'
                        : 'cursor-not-allowed border-[#67e8f9]/20 bg-[#121a20] text-[#7c949e]'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                        stormReady
                          ? 'border-[#f7de88]/70 bg-[#123d52]'
                          : 'border-[#67e8f9]/20 bg-[#182229]'
                      }`}
                    >
                      <CloudLightning
                        className={`h-4 w-4 ${stormReady ? 'text-[#67e8f9]' : 'text-[#5b717a]'}`}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="whitespace-nowrap text-[11px] font-extrabold uppercase tracking-wider">
                        [Q] Storm
                      </div>
                      <div className="text-[10px] font-bold">
                        {stormReady ? (
                          <span className="text-[#f7de88]">READY</span>
                        ) : (
                          <span>{player.stormCooldown.toFixed(1)}s</span>
                        )}
                      </div>
                    </div>
                  </button>
                )}

                {/* Reactive Counter Potion Bar */}
                <div className="flex items-center gap-1 sm:gap-1.5" role="group" aria-label="Counter Potions">
                  {POTION_LIST.map((potion) => {
                    const count = player.potions[potion.id] ?? 0;
                    const hasStock = player.infinitePotions || count > 0;
                    const isActiveShield = player.activeCounterPotion === potion.id;
                    const isUrgent = Boolean(
                      alert &&
                        !alert.counterArmed &&
                        alert.requiredPotion === potion.id &&
                        player.alive &&
                        !isActiveShield,
                    );
                    const isDimmedBySpotlight = hasUrgentUnarmed && !isUrgent;
                    const isDisabled = !hasStock || !player.alive || isActiveShield;

                    return (
                      <button
                        key={potion.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => onDrinkPotion?.(potion.id)}
                        className={`font-stat flex min-h-[50px] min-w-[104px] flex-col justify-center border px-2 py-1.5 text-left transition-all sm:min-w-[116px] sm:px-2.5 ${FOCUS_RING} ${
                          isDimmedBySpotlight ? 'opacity-35' : 'opacity-100'
                        } ${
                          isActiveShield
                            ? 'cursor-default border-2 border-[#58b8d6] bg-[#102530] text-[#c5f4ff]'
                            : isUrgent
                              ? `cursor-pointer ${getUrgentPotionClasses(potion.id, reducedMotion)}`
                              : hasStock && player.alive
                                ? 'woodblock-panel cursor-pointer text-[#f4ead5] hover:border-[#e8be5a]/70'
                                : 'cursor-not-allowed border-[#d9a438]/10 bg-[#14100e]/80 text-[#72685d]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                          <span className="flex items-center gap-1 truncate">
                            {getPotionIcon(potion.id, 'h-3.5 w-3.5 shrink-0')}
                            [{potion.hotkey}] {potion.shortName}
                          </span>
                          <span className="shrink-0 text-[10px] text-[#e8be5a]">
                            {player.infinitePotions ? '∞' : `x${count}`}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-wider">
                          {isActiveShield ? (
                            <span className="text-[#7be2fa]">COUNTER ARMED!</span>
                          ) : isUrgent ? (
                            <span className={`font-black ${getUrgentPotionTextClass(potion.id)}`}>
                              DRINK! COUNTER!
                            </span>
                          ) : (
                            <span className="text-[#b4a68e]">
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
              <div className="font-stat hidden items-center gap-2.5 border border-[#d9a438]/20 bg-[#120e0c]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#b4a68e] md:flex">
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
                <span>C Smoke</span>
                <span>·</span>
                <span>E Special</span>
                {player.canUseStorm && (
                  <>
                    <span>·</span>
                    <span className="text-[#67e8f9]">Q Storm</span>
                  </>
                )}
                <span>·</span>
                <span>1-3 Potions</span>
                <span>·</span>
                <span>V Cam</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Combat Pause & Settings Modal — 3-Zone Flex Column (Pinned Header + Scrollable Settings + Pinned Actions) */}
      {paused && (
        <div
          className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#0c0907]/88 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Battle Menu and Settings"
        >
          <div className="woodblock-panel flex max-h-[88dvh] w-full max-w-sm flex-col overflow-hidden">
            {/* Pinned Header */}
            <div className="shrink-0 border-b border-[#d9a438]/25 bg-[#17110e] px-4 py-3 text-center">
              <h2 className="font-brush text-xl uppercase tracking-[0.12em] text-[#e8be5a] sm:text-2xl">
                Battle Menu
              </h2>
              <p className="font-stat mt-0.5 text-[11px] text-[#b4a68e]">
                {matchHud.practiceMode
                  ? 'Sparring Dojo — Auto-Refill · ∞ Potions'
                  : touchActive
                    ? 'Audio, Haptics & Controls'
                    : 'Press Escape anytime to resume'}
              </p>
            </div>

            {/* Scrollable Settings Body */}
            <div
              className="min-h-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden overscroll-y-contain p-3.5"
              style={{
                touchAction: 'pan-y',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {/* Match Bounty Status Pill */}
              {matchHud.bounty && (
                <div
                  className={`font-stat flex items-center justify-between gap-2 border px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider ${
                    matchHud.bounty.completed
                      ? 'border-[#479c73]/60 bg-[#12261d] text-[#9de3be]'
                      : 'border-[#d9a438]/45 bg-[#221911] text-[#f7de9c]'
                  }`}
                >
                  <span className="truncate">
                    BOUNTY: {matchHud.bounty.title}
                  </span>
                  <span className="shrink-0">
                    {matchHud.bounty.completed
                      ? 'COMPLETED'
                      : matchHud.bounty.rewardHb > 0
                        ? `+${matchHud.bounty.rewardHb} HB`
                        : 'ACTIVE'}
                  </span>
                </div>
              )}

              {/* Audio & Haptics Controls */}
              <div className="border border-[#d9a438]/25 bg-[#1a1410] p-3">
                <div className="font-woodblock mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#e8be5a]">
                  Audio &amp; Haptics
                </div>

                <label className="font-stat flex min-h-[44px] flex-col justify-center gap-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-[#f4ead5]">
                    <span className="flex items-center gap-1.5">
                      <Music className="h-3.5 w-3.5 text-[#e8be5a]" />
                      Music Volume
                    </span>
                    <span className="text-[#e8be5a]">{Math.round(musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(musicVolume * 100)}
                    onChange={(e) => setMusicVolume?.(Number(e.target.value) / 100)}
                    aria-label="Music Volume"
                    className="h-2 w-full cursor-pointer accent-[#d9a438]"
                  />
                </label>

                <label className="font-stat mt-1 flex min-h-[44px] flex-col justify-center gap-1">
                  <div className="flex items-center justify-between text-[11px] font-extrabold uppercase text-[#f4ead5]">
                    <span className="flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-[#e8be5a]" />
                      SFX Volume
                    </span>
                    <span className="text-[#e8be5a]">{Math.round(sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(sfxVolume * 100)}
                    onChange={(e) => setSfxVolume?.(Number(e.target.value) / 100)}
                    aria-label="SFX Volume"
                    className="h-2 w-full cursor-pointer accent-[#d9a438]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    if (!muted) soundEngine.playUiClick();
                    setHapticsEnabled?.(!hapticsEnabled);
                  }}
                  aria-pressed={hapticsEnabled}
                  className={`font-stat mt-1.5 flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#d9a438]/25 bg-[#1d1612] px-3 text-xs font-extrabold uppercase text-[#f4ead5] hover:border-[#e8be5a]/65 ${FOCUS_RING}`}
                >
                  <span className="flex items-center gap-2">
                    <Vibrate className="h-4 w-4 text-[#e8be5a]" />
                    Tactile Haptics
                  </span>
                  <span className={hapticsEnabled ? 'text-[#89dca8]' : 'text-[#b4a68e]'}>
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
                className={`font-stat flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#d9a438]/25 bg-[#1b1511] px-3.5 text-xs font-extrabold uppercase text-[#f4ead5] hover:border-[#e8be5a]/65 ${FOCUS_RING}`}
              >
                <span className="flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-[#e8be5a]" />
                  On-Screen Touch Controls
                </span>
                <span className="text-[#e8be5a]">{showTouchControls ? 'ON' : 'AUTO'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleHighContrast();
                }}
                aria-pressed={highContrast}
                className={`font-stat flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#d9a438]/25 bg-[#1b1511] px-3.5 text-xs font-extrabold uppercase text-[#f4ead5] hover:border-[#e8be5a]/65 ${FOCUS_RING}`}
              >
                <span>High-Contrast / Color-Blind HUD</span>
                <span className="text-[#e8be5a]">{highContrast ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleReducedMotion();
                }}
                aria-pressed={reducedMotion}
                className={`font-stat flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#d9a438]/25 bg-[#1b1511] px-3.5 text-xs font-extrabold uppercase text-[#f4ead5] hover:border-[#e8be5a]/65 ${FOCUS_RING}`}
              >
                <span>Reduced Camera Shake / Motion</span>
                <span className="text-[#e8be5a]">{reducedMotion ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!muted) soundEngine.playUiClick();
                  toggleWireframe();
                }}
                aria-pressed={showWireframe}
                className={`font-stat flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#d9a438]/25 bg-[#1b1511] px-3.5 text-xs font-extrabold uppercase text-[#f4ead5] hover:border-[#e8be5a]/65 ${FOCUS_RING}`}
              >
                <span className="flex items-center gap-2">
                  <Grid3X3 className="h-4 w-4 text-[#b4a68e]" />
                  Wireframe Debug (Dev)
                </span>
                <span className="text-[#e8be5a]">{showWireframe ? 'ON' : 'OFF'}</span>
              </button>

              {!touchActive && (
                <div className="washi-card font-stat p-3 text-[11px] font-bold text-[#2b2019]">
                  <div className="font-woodblock mb-1 font-extrabold uppercase tracking-wider text-[#9c1d13]">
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
              )}
            </div>

            {/* Pinned Footer — Resume & Exit ALWAYS Visible on 375x600 & 390x664 */}
            <div className="flex shrink-0 flex-col gap-2 border-t border-[#d9a438]/25 bg-[#17110e] p-3">
              <button
                type="button"
                onClick={() => togglePause(false)}
                className={`katana-cta font-brush flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 text-sm uppercase tracking-widest text-[#f8efd9] sm:text-base ${FOCUS_RING}`}
              >
                <Play className="h-4 w-4" />
                {matchHud.practiceMode ? 'Resume Sparring' : 'Resume Battle'}
              </button>

              <button
                type="button"
                onClick={handleExit}
                className={`font-stat flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 border border-[#cf2a1e]/60 bg-[#2a100e] text-xs font-extrabold uppercase tracking-wider text-[#f5b4ae] hover:border-[#e0382b] ${FOCUS_RING}`}
              >
                <LogOut className="h-4 w-4" />
                {matchHud.practiceMode ? 'Exit Dojo' : 'Exit to Title Screen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
