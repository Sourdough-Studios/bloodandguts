import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Eye,
  Flame,
  Gamepad2,
  Grid3X3,
  LogOut,
  Shield,
  Skull,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  COMBAT_MODES,
  POSITIONS_OF_POWER,
  POTION_LIST,
  SPECIAL_ABILITIES,
  TIERS,
} from '../game/catalog';
import type { PotionId } from '../game/types';
import { useGameStore, type FighterHudSummary } from '../store/gameStore';

export interface BattleHudProps {
  onTriggerSpecial?: () => void;
  onDrinkPotion?: (potionId: PotionId) => void;
  onExitBattle?: () => void;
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
            compact ? 'h-2' : 'h-2.5 sm:h-3'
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

const EnemyCard: React.FC<{ enemy: FighterHudSummary }> = ({ enemy }) => {
  const armor = TIERS[enemy.armorTier];
  const isBoss = enemy.isBoss;

  return (
    <div
      className={`rounded-xl border px-2.5 py-1.5 ${
        !enemy.alive
          ? 'border-white/5 bg-[#120d0f]/75 opacity-55'
          : isBoss
            ? 'border-red-500/80 bg-[#1f0b10]/95'
            : 'border-white/15 bg-[#151013]/92'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-white">
          {isBoss ? (
            <Skull className="h-3.5 w-3.5 shrink-0 text-red-400" />
          ) : (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
              style={{ backgroundColor: armor.material.primaryHex }}
            />
          )}
          <span className="truncate uppercase">
            {isBoss ? `SHADOW KING (${enemy.displayName})` : enemy.displayName}
          </span>
        </div>
        <span
          className={`shrink-0 font-black ${
            !enemy.alive ? 'text-red-400' : isBoss ? 'text-red-300' : 'text-[#c7bdb3]'
          }`}
        >
          {enemy.alive ? `${enemy.hitsRemaining}/${enemy.maxHits}` : 'KO'}
        </span>
      </div>
      <HitPipBar
        hitsRemaining={enemy.hitsRemaining}
        maxHits={enemy.maxHits}
        fillColor={isBoss ? '#ef4444' : '#f97316'}
        compact={!isBoss}
      />
    </div>
  );
};

export const BattleHud: React.FC<BattleHudProps> = ({
  onTriggerSpecial,
  onDrinkPotion,
  onExitBattle,
}) => {
  const matchHud = useGameStore((s) => s.matchHud);
  const viewMode = useGameStore((s) => s.viewMode);
  const muted = useGameStore((s) => s.muted);
  const showWireframe = useGameStore((s) => s.showWireframe);
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const tournament = useGameStore((s) => s.tournament);

  const cycleViewMode = useGameStore((s) => s.cycleViewMode);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const toggleWireframe = useGameStore((s) => s.toggleWireframe);
  const toggleTouchControls = useGameStore((s) => s.toggleTouchControls);
  const returnToTitle = useGameStore((s) => s.returnToTitle);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  if (!matchHud || !matchHud.player) return null;

  const touchActive = showTouchControls || isCoarsePointer;

  const player = matchHud.player;
  const playerArmor = TIERS[player.armorTier];
  const playerPos = POSITIONS_OF_POWER[player.positionRank];
  const playerSpecial = SPECIAL_ABILITIES[player.specialAbility];
  const modeSpec = COMBAT_MODES[matchHud.mode];
  const alert = matchHud.incomingAlert;

  const specialReady = player.specialCooldown <= 0.05 && player.alive;
  const viewLabel = viewMode.toUpperCase();

  const handleExit = () => {
    if (!muted) soundEngine.playUiClick();
    if (onExitBattle) {
      onExitBattle();
    } else {
      returnToTitle();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
      style={{
        paddingTop: 'max(0.5rem, var(--sat))',
        paddingBottom: 'max(0.5rem, var(--sab))',
        paddingLeft: 'max(0.5rem, var(--sal))',
        paddingRight: 'max(0.5rem, var(--sar))',
      }}
    >
      {/* TOP HUD ROW */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {/* Top-Left: Player Fighter Card */}
          <div className="pointer-events-auto flex w-full max-w-[190px] flex-col gap-1.5 sm:max-w-[300px]">
            <div className="iron-panel rounded-xl px-3 py-2">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-sm font-black uppercase tracking-wider text-white sm:text-base">
                    {player.displayName}
                  </span>
                  <span
                    className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black uppercase text-black"
                    style={{ backgroundColor: playerPos.badgeColor }}
                  >
                    {playerPos.label}
                  </span>
                </div>
                <span className="shrink-0 text-xs font-black text-emerald-300">
                  {player.hitsRemaining}/{player.maxHits}
                </span>
              </div>

              <HitPipBar
                hitsRemaining={player.hitsRemaining}
                maxHits={player.maxHits}
                fillColor={player.hitsRemaining <= 2 ? '#ef4444' : '#10b981'}
              />

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#a89f96]">
                <span className="flex items-center gap-1 truncate">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                    style={{ backgroundColor: playerArmor.material.primaryHex }}
                  />
                  {playerArmor.name} Armor
                </span>
                {player.activeCounterPotion && (
                  <span className="flex items-center gap-1 text-sky-300">
                    <Shield className="h-3 w-3" />
                    Shielded
                  </span>
                )}
              </div>
            </div>

            {/* Optional Acer Ally Mini Card */}
            {matchHud.allyAcer && (
              <div className="iron-panel flex items-center justify-between gap-2 rounded-lg border-amber-400/40 px-2.5 py-1.5 text-[11px]">
                <div className="flex min-w-0 items-center gap-1.5 font-extrabold text-amber-200">
                  <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">Acer ({matchHud.allyAcer.displayName})</span>
                </div>
                <span className="shrink-0 font-black text-amber-300">
                  {matchHud.allyAcer.alive
                    ? `${matchHud.allyAcer.hitsRemaining}/${matchHud.allyAcer.maxHits}`
                    : 'KO'}
                </span>
              </div>
            )}
          </div>

          {/* Top-Center: Mode / Tournament Round + Alive Count */}
          <div className="iron-panel pointer-events-auto order-3 mx-auto flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-xs sm:order-2">
            <span className="font-black uppercase tracking-wider text-amber-300">
              {matchHud.mode === 'tournament' && tournament
                ? `${tournament.roundName} · R${tournament.round}/3`
                : modeSpec.shortName}
            </span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="font-extrabold text-[#f5efe6]">
              Alive: {matchHud.aliveCount}/{matchHud.totalCount}
            </span>
          </div>

          {/* Top-Right: View Mode Cycle, Audio Mute, Wireframe, Touch Toggle, Exit */}
          <div className="pointer-events-auto order-2 flex items-center gap-1.5 sm:order-3">
            <button
              type="button"
              onClick={() => {
                if (!muted) soundEngine.playUiClick();
                cycleViewMode();
              }}
              title="Cycle Camera View Mode (V)"
              aria-label={`Camera view mode ${viewLabel}, tap to switch`}
              className="iron-panel flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-black uppercase tracking-wider text-amber-300 transition-colors hover:border-amber-400/60"
            >
              <Eye className="h-4 w-4 shrink-0" />
              <span>[V] {viewLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleMute();
                if (muted) {
                  soundEngine.setMuted(false);
                  soundEngine.playUiClick();
                } else {
                  soundEngine.setMuted(true);
                }
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-[#f5efe6] hover:border-amber-400/50"
            >
              {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!muted) soundEngine.playUiClick();
                toggleWireframe();
              }}
              aria-label="Toggle wireframe"
              aria-pressed={showWireframe}
              className={`iron-panel hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl sm:flex ${
                showWireframe ? 'border-amber-400 text-amber-300' : 'text-[#c7bdb3]'
              }`}
            >
              <Grid3X3 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!muted) soundEngine.playUiClick();
                toggleTouchControls();
              }}
              aria-label="Toggle touch controls"
              aria-pressed={showTouchControls}
              className={`iron-panel hidden min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl sm:flex ${
                showTouchControls ? 'border-amber-400 text-amber-300' : 'text-[#c7bdb3]'
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit to Title Screen"
              className="iron-panel flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-extrabold uppercase text-red-300 hover:border-red-400/70 hover:text-red-200"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Enemy Status Strip */}
        {matchHud.enemies.length > 0 && (
          <div
            className={`mx-auto grid w-full gap-1.5 ${
              matchHud.enemies.length === 1
                ? 'max-w-[340px] grid-cols-1'
                : 'max-w-2xl grid-cols-2 sm:grid-cols-4'
            }`}
          >
            {matchHud.enemies.map((enemy) => (
              <EnemyCard key={enemy.id} enemy={enemy} />
            ))}
          </div>
        )}
      </div>

      {/* BOTTOM HUD: Urgent Incoming Special Alert + Desktop Special/Potion Bar (hidden when TouchControls active) */}
      <div className={`flex flex-col items-center gap-2 ${touchActive ? 'mb-36' : ''}`}>
        {/* High-Contrast Urgent Counter Alert */}
        {alert && player.alive && (
          <div
            role="alert"
            className="w-full max-w-md animate-pulse rounded-xl border-2 border-amber-300 bg-[#2b0c0c]/95 px-3.5 py-2 text-center shadow-lg"
          >
            <div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-amber-200 sm:text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                INCOMING {alert.abilityName} ({alert.casterName})!
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/60">
              <div
                className="h-full bg-gradient-to-r from-amber-300 to-red-500 transition-[width] duration-75"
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

        {/* Action Bar: Special Ability + 3 Reactive Counter Potions (Desktop / non-touch only) */}
        {!touchActive && (
          <>
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
              {/* Special Ability Button */}
              <button
                type="button"
                disabled={!specialReady}
                onClick={() => onTriggerSpecial?.()}
                className={`iron-panel flex min-h-[50px] min-w-[132px] items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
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
                  const isUrgent = alert?.requiredPotion === potion.id && player.alive;
                  const isActiveShield = player.activeCounterPotion === potion.id;

                  return (
                    <button
                      key={potion.id}
                      type="button"
                      disabled={!hasStock || !player.alive}
                      onClick={() => onDrinkPotion?.(potion.id)}
                      className={`flex min-h-[48px] min-w-[88px] flex-col justify-center rounded-xl border px-2 py-1.5 text-left transition-transform sm:min-h-[50px] sm:min-w-[116px] sm:px-2.5 ${
                        isUrgent
                          ? 'scale-105 cursor-pointer border-2 border-amber-300 bg-[#3a1d0c] text-white shadow-lg'
                          : isActiveShield
                            ? 'border-sky-300 bg-[#102533] text-sky-100'
                            : hasStock && player.alive
                              ? 'iron-panel cursor-pointer text-[#f5efe6] hover:border-amber-400/60'
                              : 'cursor-not-allowed border-white/5 bg-[#120e10]/80 text-[#6e6661]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                        <span className="flex items-center gap-1 truncate">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: potion.colorHex }}
                          />
                          [{potion.hotkey}] {potion.shortName}
                        </span>
                        <span className="shrink-0 text-[10px] text-amber-300">
                          {player.infinitePotions ? '∞' : `x${count}`}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-wider">
                        {isUrgent ? (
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
            <div className="hidden items-center gap-3 rounded-lg bg-[#0d090b]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#a89f96] md:flex">
              <span>WASD Move</span>
              <span>·</span>
              <span>Click / Space Attack</span>
              <span>·</span>
              <span>Shift Dash</span>
              <span>·</span>
              <span>E Special</span>
              <span>·</span>
              <span>1-3 Potions</span>
              <span>·</span>
              <span>V Camera</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
