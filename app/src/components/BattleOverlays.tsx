import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Coins,
  Crown,
  Droplets,
  Flame,
  Home,
  RotateCcw,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { POTIONS, TIERS, WEAPONS, getSamuraiMasteryTitle } from '../game/catalog';
import type { PotionId } from '../game/types';
import { useGameStore } from '../store/gameStore';

export interface BattleOverlaysProps {
  onNextRound?: () => void;
  onRematch?: () => void;
  onOpenArmory?: () => void;
  onReturnToTitle?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0c090a]';

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3 w-3 shrink-0 text-orange-400" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3 w-3 shrink-0 text-sky-400" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3 w-3 shrink-0 text-amber-300" aria-hidden="true" />;
  }
}

export const BattleOverlays: React.FC<BattleOverlaysProps> = ({
  onNextRound,
  onRematch,
  onOpenArmory,
  onReturnToTitle,
}) => {
  const banners = useGameStore((s) => s.banners);
  const pruneBanners = useGameStore((s) => s.pruneBanners);
  const matchHud = useGameStore((s) => s.matchHud);
  const activeMatch = useGameStore((s) => s.activeMatch);
  const matchNonce = useGameStore((s) => s.matchNonce);
  const activeProfileId = useGameStore((s) => s.activeProfileId);
  const profiles = useGameStore((s) => s.profiles);
  const tournament = useGameStore((s) => s.tournament);
  const lastPrize = useGameStore((s) => s.lastPrize);
  const muted = useGameStore((s) => s.muted);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const hasUnseenArmoryUnlock = useGameStore(
    (s) => (s as typeof s & { hasUnseenArmoryUnlock?: boolean }).hasUnseenArmoryUnlock ?? false,
  );

  const nextTournamentRound = useGameStore((s) => s.nextTournamentRound);
  const rematch = useGameStore((s) => s.rematch);
  const openArmory = useGameStore((s) => s.openArmory);
  const returnToTitle = useGameStore((s) => s.returnToTitle);

  const [endModalReady, setEndModalReady] = useState(false);
  const [vignetteTone, setVignetteTone] = useState<'gold' | 'crimson' | null>(null);
  const lastFlashBannerIdRef = React.useRef<number>(0);

  const isMatchEnded = matchHud?.phase === 'ended' && matchHud.outcome !== null;

  useEffect(() => {
    if (!isMatchEnded) {
      setEndModalReady(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setEndModalReady(true);
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [isMatchEnded, matchNonce]);

  useEffect(() => {
    if (banners.length === 0) return;
    const timer = window.setInterval(() => {
      pruneBanners(Date.now());
    }, 200);
    return () => window.clearInterval(timer);
  }, [banners.length, pruneBanners]);

  // Zero-FBO opacity-only CSS radial vignette rim-flash on Perfect Parry (gold) & KO / Guard Break / Boss Rage (crimson)
  useEffect(() => {
    if (reducedMotion || banners.length === 0) return;
    const latest = banners[banners.length - 1];
    if (!latest || latest.id === lastFlashBannerIdRef.current) return;
    lastFlashBannerIdRef.current = latest.id;

    const upper = latest.text.toUpperCase();
    let tone: 'gold' | 'crimson' | null = null;
    if (upper.includes('PARRY') || latest.kind === 'counter' || upper.includes('RIPOSTE')) {
      tone = 'gold';
    } else if (
      latest.kind === 'ko' ||
      upper.includes('GUARD BREAK') ||
      upper.includes('ENRAGED')
    ) {
      tone = 'crimson';
    }
    if (!tone) return;

    setVignetteTone(tone);
    const clearTimer = window.setTimeout(() => setVignetteTone(null), 260);
    return () => window.clearTimeout(clearTimer);
  }, [banners, reducedMotion]);

  const playClick = () => {
    if (!muted) soundEngine.playUiClick();
  };

  const profile = profiles[activeProfileId];
  const activeBanner = banners.length > 0 ? banners[banners.length - 1] : null;
  const showEndModal = isMatchEnded && endModalReady;
  const isVictory = matchHud?.outcome === 'victory';
  const canAdvanceTournament =
    isVictory &&
    matchHud?.mode === 'tournament' &&
    tournament !== null &&
    !tournament.completed;

  // Bind Enter/Space for instant Next Round / Rematch and Escape for Title once the Victory/Defeat modal is visible
  useEffect(() => {
    if (!showEndModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!muted) soundEngine.playUiClick();
        if (canAdvanceTournament) {
          if (onNextRound) onNextRound();
          else nextTournamentRound();
        } else {
          if (onRematch) onRematch();
          else rematch();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (!muted) soundEngine.playUiClick();
        if (onReturnToTitle) onReturnToTitle();
        else returnToTitle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showEndModal,
    canAdvanceTournament,
    muted,
    onNextRound,
    nextTournamentRound,
    onRematch,
    rematch,
    onReturnToTitle,
    returnToTitle,
  ]);
  const isTournamentChampion = Boolean(
    isVictory &&
      matchHud?.mode === 'tournament' &&
      tournament?.completed &&
      tournament.championName,
  );
  const isShadowKingVictory = Boolean(isVictory && matchHud?.mode === 'shadow_king');

  const introCountdownNum =
    matchHud?.phase === 'intro' && matchHud.introCountdown > 0
      ? matchHud.introCountdown
      : matchHud?.phase === 'intro' && activeMatch && activeMatch.introTimer > 0.35
        ? Math.min(3, Math.max(1, Math.ceil(activeMatch.introTimer)))
        : null;

  const nextOpponent =
    tournament && !tournament.completed && tournament.currentOpponentId
      ? tournament.participants.find((p) => p.id === tournament.currentOpponentId) ?? null
      : null;

  // Read Iteration 4 Style Rank & Combat Highlights gracefully
  type CombatHighlights = {
    parries: number;
    guardBreaks: number;
    clashes: number;
    potionCounters: number;
    maxFlow: number;
  };
  const extPrize = lastPrize as
    | (typeof lastPrize & {
        styleRank?: 'S' | 'A' | 'B';
        styleBonusHb?: number;
        highlights?: CombatHighlights;
        winStreak?: number;
        streakBonus?: number;
      })
    | null;
  const winStreak = extPrize?.winStreak ?? profile.winStreak ?? 0;
  const streakBonus = extPrize?.streakBonus ?? 0;
  const masteryTitle = getSamuraiMasteryTitle(profile);
  const highlights: CombatHighlights | null =
    extPrize?.highlights ??
    ((matchHud as (typeof matchHud & { combatStats?: CombatHighlights }) | null)?.combatStats ??
      null);
  const styleRank: 'S' | 'A' | 'B' | null =
    extPrize?.styleRank ??
    (highlights
      ? (() => {
          const score =
            highlights.parries * 3 +
            highlights.guardBreaks * 2 +
            highlights.potionCounters * 3 +
            highlights.clashes * 2 +
            highlights.maxFlow;
          return score >= 8 ? 'S' : score >= 4 ? 'A' : 'B';
        })()
      : null);
  const styleBonusHb = extPrize?.styleBonusHb ?? 0;

  return (
    <>
      {/* Zero-FBO Opacity-Only Radial Vignette Rim-Flash (Gold on Parry/Counter, Crimson on KO/Guard Break) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-15 transition-opacity duration-200"
        style={{
          opacity: vignetteTone ? 1 : 0,
          background:
            vignetteTone === 'gold'
              ? 'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(250,204,21,0.44) 100%)'
              : vignetteTone === 'crimson'
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 54%, rgba(220,38,38,0.48) 100%)'
                : 'none',
        }}
      />

      {/* Single Deduplicated Callout Channel — Start banner clears Boss Bar & Shadow King's head cleanly */}
      {(activeBanner || introCountdownNum !== null) && !showEndModal && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center px-4 text-center ${
            activeBanner?.kind === 'start'
              ? 'bottom-[31%] sm:bottom-[16%]'
              : 'top-[18%]'
          }`}
          role="status"
          aria-live="assertive"
        >
          {activeBanner?.kind === 'start' && (
            <div className="rounded-2xl border-2 border-amber-400 bg-[#1a090c]/94 px-4 py-2 shadow-2xl sm:px-8 sm:py-3.5">
              <div className="text-lg font-black uppercase tracking-[0.14em] text-amber-300 sm:text-3xl sm:tracking-[0.16em]">
                {activeBanner.text}
              </div>
              {matchHud?.mode === 'shadow_king' && (
                <div className="mt-0.5 text-[11px] font-black uppercase tracking-[0.2em] text-red-300 sm:text-xs">
                  THE SHADOW KING AWAITS...
                </div>
              )}
              {introCountdownNum !== null ? (
                <div className="mt-0.5 text-xs font-black uppercase tracking-[0.2em] text-white sm:mt-1 sm:text-sm">
                  FIGHT IN {introCountdownNum}...
                </div>
              ) : (
                activeBanner.subtext && (
                  <div className="mt-0.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-red-200 sm:mt-1 sm:text-xs">
                    {activeBanner.subtext}
                  </div>
                )
              )}
            </div>
          )}

          {activeBanner?.kind === 'ko' && (
            <div className="rounded-2xl border-2 border-red-500 bg-[#1f070a]/95 px-6 py-3.5 shadow-2xl sm:px-9">
              <div className="flex items-center justify-center gap-2 text-2xl font-black uppercase tracking-[0.14em] text-white sm:text-4xl">
                <Skull className="h-7 w-7 text-red-400 sm:h-9 sm:w-9" />
                <span>{activeBanner.text}</span>
              </div>
              {activeBanner.subtext && (
                <div className="mt-0.5 text-xs font-bold uppercase tracking-widest text-red-300">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}

          {activeBanner?.kind === 'counter' && (
            <div className="rounded-2xl border-2 border-sky-400 bg-[#0b1b29]/95 px-6 py-3 shadow-2xl">
              <div className="flex items-center justify-center gap-2 text-xl font-black uppercase tracking-[0.14em] text-sky-200 sm:text-3xl">
                <Shield className="h-6 w-6 text-sky-300" />
                <span>{activeBanner.text}</span>
              </div>
              {activeBanner.subtext && (
                <div className="mt-0.5 text-xs font-bold text-sky-100/85">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}

          {activeBanner?.kind === 'info' && (
            <div
              className="rounded-xl border-2 px-5 py-2.5 shadow-2xl"
              style={{
                borderColor: activeBanner.accentHex ?? '#f59e0b',
                backgroundColor: 'rgba(18, 13, 15, 0.94)',
              }}
            >
              <div
                className="text-lg font-black uppercase tracking-[0.14em] sm:text-2xl"
                style={{ color: activeBanner.accentHex ?? '#fde68a' }}
              >
                {activeBanner.text}
              </div>
              {activeBanner.subtext && (
                <div className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#e5dcd3]">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Victory / Defeat / Tournament Bracket Summary Modal */}
      {showEndModal && matchHud && (
        <div
          className="fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#090607]/85 p-3"
          style={{
            paddingTop: 'max(0.75rem, var(--sat))',
            paddingBottom: 'max(0.75rem, var(--sab))',
            paddingLeft: 'max(0.75rem, var(--sal))',
            paddingRight: 'max(0.75rem, var(--sar))',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={isVictory ? 'Victory Summary' : 'Defeat Summary'}
        >
          <div
            className="iron-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-y-auto overscroll-y-contain rounded-2xl border border-amber-400/40 p-5"
            style={{
              touchAction: 'pan-y',
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 'max(2rem, calc(var(--sab) + 1.5rem))',
            }}
          >
            {/* Outcome Header — Special Crest for Tournament Champion & Shadow King Victory */}
            <div className="text-center">
              <div
                className={`mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border-2 shadow-lg ${
                  isTournamentChampion
                    ? 'border-amber-300 bg-gradient-to-b from-amber-400/40 to-amber-900/60 text-amber-200'
                    : isShadowKingVictory
                      ? 'border-amber-400 bg-gradient-to-b from-red-600/45 to-amber-900/55 text-amber-300'
                      : isVictory
                        ? 'border-amber-300/60 bg-gradient-to-b from-amber-500/30 to-amber-900/40 text-amber-300'
                        : 'border-red-500/60 bg-gradient-to-b from-red-600/30 to-red-950/60 text-red-400'
                }`}
              >
                {isTournamentChampion || isShadowKingVictory ? (
                  <Crown className="h-7 w-7" />
                ) : isVictory ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <Skull className="h-7 w-7" />
                )}
              </div>

              {(isTournamentChampion || isShadowKingVictory) && (
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-gradient-to-r from-amber-900/90 via-red-900/90 to-amber-900/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-amber-200">
                  <Trophy className="h-3 w-3 text-amber-300" />
                  <span>
                    {isTournamentChampion ? 'Grand Final Crest' : 'Shadow King Boss Slain'}
                  </span>
                </div>
              )}

              <h2
                className={`font-black uppercase tracking-[0.14em] sm:tracking-[0.18em] ${
                  isTournamentChampion || isShadowKingVictory
                    ? 'text-2xl text-amber-200 sm:text-3xl'
                    : isVictory
                      ? 'text-3xl text-amber-300'
                      : 'text-3xl text-red-400'
                }`}
              >
                {isTournamentChampion
                  ? 'Tournament Champion!'
                  : isShadowKingVictory
                    ? 'Shadow King Vanquished!'
                    : isVictory
                      ? 'Victory!'
                      : 'Defeat'}
              </h2>

              {matchHud.wonWithAcer && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-950/80 px-3 py-0.5 text-xs font-extrabold text-amber-200">
                  <Crown className="h-3.5 w-3.5 text-amber-400" />
                  Last One Standing with Acer (Creator)!
                </div>
              )}

              {matchHud.winnerNames.length > 0 && (
                <p className="mt-1.5 text-xs font-bold uppercase tracking-wider text-[#c7bdb3]">
                  Winner: {matchHud.winnerNames.join(' & ')}
                </p>
              )}

              {/* Samurai Mastery Title + Win-Streak Momentum Badge */}
              {isVictory && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-[#241a12] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200">
                    <Crown className="h-3 w-3 text-amber-400" />
                    {masteryTitle}
                  </span>
                  {winStreak >= 2 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-orange-400/70 bg-gradient-to-r from-orange-900/90 to-red-900/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-100">
                      🔥 {winStreak} WIN STREAK!
                      {!profile.infiniteHydrobucks && streakBonus > 0
                        ? ` (+${streakBonus} HB)`
                        : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Prize Drops (Hide redundant +HB / +Potions for Acer Creator ∞) */}
            {isVictory && lastPrize && (
              <div className="mt-4 rounded-xl border border-amber-400/30 bg-[#1a1410] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-4 w-4" />
                    {profile.infiniteHydrobucks ? 'Creator Victory' : 'Battle Rewards'}
                  </span>
                  {!profile.infiniteHydrobucks && (
                    <span className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-0.5 text-xs font-black text-amber-200">
                      <Coins className="h-3.5 w-3.5 text-amber-400" />+{lastPrize.hydrobucks} HB
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold text-[#f5efe6]">{lastPrize.headline}</p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {lastPrize.unlockedArmors.map((tierId) => {
                    const tier = TIERS[tierId];
                    return (
                      <span
                        key={tierId}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#261d12] px-2.5 py-1 text-xs font-extrabold text-amber-200"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: tier.material.primaryHex }}
                        />
                        {tier.name} Armor {tier.winOnly ? '(* Win Only!)' : ''}
                      </span>
                    );
                  })}

                  {lastPrize.unlockedWeapons.map((weaponId) => {
                    const weapon = WEAPONS[weaponId];
                    return (
                      <span
                        key={weaponId}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#261d12] px-2.5 py-1 text-xs font-extrabold text-amber-200"
                      >
                        <Trophy className="h-3 w-3 text-amber-400" />
                        {weapon.displayName} {weapon.winOnly ? '(* Win Only!)' : ''}
                      </span>
                    );
                  })}

                  {!profile.infinitePotions &&
                    Object.entries(lastPrize.potions).map(([pid, count]) => {
                      if (!count) return null;
                      const pot = POTIONS[pid as PotionId];
                      return (
                        <span
                          key={pid}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#191418] px-2 py-1 text-[11px] font-bold text-[#e2d8ce]"
                        >
                          {getPotionIcon(pid as PotionId)}+{count} {pot.shortName}
                        </span>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Iteration 4: Style Rank (S / A / B) & Combat Highlights */}
            {isVictory && styleRank && highlights && (
              <div className="mt-3 rounded-xl border border-amber-400/30 bg-[#151014] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      aria-label={`Style Rank ${styleRank}`}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 text-xl font-black shadow-lg ${
                        styleRank === 'S'
                          ? 'border-amber-300 bg-gradient-to-b from-amber-500 to-amber-800 text-black'
                          : styleRank === 'A'
                            ? 'border-red-400 bg-gradient-to-b from-red-600 to-red-900 text-amber-100'
                            : 'border-sky-400 bg-gradient-to-b from-sky-700 to-slate-900 text-sky-100'
                      }`}
                    >
                      {styleRank}
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-[0.16em] text-[#a89f96]">
                        Samurai Style Rank
                      </div>
                      <div className="text-xs font-extrabold text-white">
                        {styleRank === 'S'
                          ? 'Master of Steel!'
                          : styleRank === 'A'
                            ? 'Relentless Duelist'
                            : 'Honorable Victory'}
                      </div>
                    </div>
                  </div>

                  {!profile.infiniteHydrobucks && styleBonusHb > 0 && (
                    <span className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2 py-1 text-[11px] font-black uppercase text-amber-200">
                      +{styleBonusHb} HB Style Bonus
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid grid-cols-5 gap-1 text-center text-[10px]">
                  {[
                    { label: 'Parries', val: highlights.parries },
                    { label: 'Breaks', val: highlights.guardBreaks },
                    { label: 'Clashes', val: highlights.clashes },
                    { label: 'Counters', val: highlights.potionCounters },
                    { label: 'Flow', val: highlights.maxFlow > 0 ? `x${highlights.maxFlow}` : '0' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-white/10 bg-[#100c0e] px-1 py-1.5"
                    >
                      <div className="text-xs font-black text-amber-300">{item.val}</div>
                      <div className="truncate text-[9px] font-bold uppercase text-[#a89f96]">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3-Column Tournament Bracket Tree (QF -> SF -> Final -> Champion) */}
            {matchHud.mode === 'tournament' && tournament && (
              <div className="mt-3 rounded-xl border border-white/10 bg-[#151013] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                  <span>Tournament Bracket</span>
                  {nextOpponent ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-red-400/50 bg-red-950/80 px-2 py-0.5 text-[10px] text-red-200">
                      <Swords className="h-3 w-3" />
                      NEXT: {nextOpponent.displayName}
                    </span>
                  ) : (
                    <span>
                      {tournament.championName
                        ? `Champion: ${tournament.championName}`
                        : 'Eliminated'}
                    </span>
                  )}
                </div>

                {/* 3-Stage Progression Ladder */}
                <div className="mb-2.5 grid grid-cols-3 gap-1.5 text-center text-[10px] font-extrabold uppercase">
                  {[
                    { r: 1, name: 'Quarterfinal', prize: '+150 HB' },
                    { r: 2, name: 'Semifinal', prize: '+250 HB' },
                    { r: 3, name: 'Grand Final', prize: '+350 HB · ★ Drop' },
                  ].map((stage) => {
                    const cleared =
                      tournament.completed && tournament.championName
                        ? true
                        : tournament.round > stage.r;
                    const current = !tournament.completed && tournament.round === stage.r;
                    return (
                      <div
                        key={stage.r}
                        className={`rounded-lg border px-1.5 py-1.5 ${
                          cleared
                            ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200'
                            : current
                              ? 'border-amber-400 bg-[#2b1f12] text-amber-200'
                              : 'border-white/10 bg-[#120e10] text-[#7a706a]'
                        }`}
                      >
                        <div className="truncate">{stage.name}</div>
                        <div className="mt-0.5 text-[9px] opacity-85">{stage.prize}</div>
                      </div>
                    );
                  })}
                </div>

                {/* 8-Fighter Roster Status */}
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {tournament.participants.map((p) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-lg border px-2 py-1 ${
                        p.eliminated
                          ? 'border-white/5 bg-[#110d0f] text-[#756b65] line-through'
                          : p.isPlayer
                            ? 'border-amber-400/60 bg-[#261b12] font-extrabold text-amber-200'
                            : nextOpponent?.id === p.id
                              ? 'border-red-400/60 bg-[#261216] font-extrabold text-red-200'
                              : 'border-white/15 bg-[#1b1518] text-[#e5dcd3]'
                      }`}
                    >
                      <span className="truncate">{p.displayName}</span>
                      <span className="ml-1 shrink-0 text-[10px]">
                        {p.eliminated
                          ? 'KO'
                          : p.isPlayer
                            ? 'YOU'
                            : nextOpponent?.id === p.id
                              ? 'NEXT'
                              : 'IN'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex flex-col gap-2">
              {canAdvanceTournament ? (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    if (onNextRound) onNextRound();
                    else nextTournamentRound();
                  }}
                  className={`crimson-cta flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-black uppercase tracking-widest text-white ${FOCUS_RING}`}
                >
                  <span>Next Tournament Round</span>
                  <ChevronRight className="h-4 w-4" />
                  <span className="hidden rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-bold tracking-normal text-amber-100/90 sm:inline">
                    [Enter]
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    if (onRematch) onRematch();
                    else rematch();
                  }}
                  className={`crimson-cta flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-black uppercase tracking-widest text-white ${FOCUS_RING}`}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Rematch</span>
                  <span className="hidden rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-bold tracking-normal text-amber-100/90 sm:inline">
                    [Enter]
                  </span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    if (onOpenArmory) onOpenArmory();
                    else openArmory();
                  }}
                  className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border bg-[#231a14] text-xs font-extrabold uppercase tracking-wider text-amber-200 hover:border-amber-300 ${
                    hasUnseenArmoryUnlock ? 'border-amber-300' : 'border-amber-400/45'
                  } ${FOCUS_RING}`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Armory</span>
                  {hasUnseenArmoryUnlock && (
                    <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-black">
                      NEW
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    if (onReturnToTitle) onReturnToTitle();
                    else returnToTitle();
                  }}
                  className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#1b1518] text-xs font-extrabold uppercase tracking-wider text-[#e5dcd3] hover:border-white/35 ${FOCUS_RING}`}
                >
                  <Home className="h-4 w-4" />
                  Title
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
