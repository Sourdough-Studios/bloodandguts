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
  Zap,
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
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8be5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#120e0c]';

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3 w-3 shrink-0 text-[#f27138]" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3 w-3 shrink-0 text-[#58b8d6]" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3 w-3 shrink-0 text-[#e8be5a]" aria-hidden="true" />;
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
  const equipPrizeAndRematch = useGameStore((s) => s.equipPrizeAndRematch);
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
    }, 1900);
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
    if (
      upper.includes('PARRY') ||
      latest.kind === 'counter' ||
      upper.includes('RIPOSTE') ||
      upper.includes('SURGE') ||
      upper.includes('ZEN OVERDRIVE') ||
      upper.includes('BOUNTY') ||
      upper.includes('GATE OPEN') ||
      upper.includes('FLOOR')
    ) {
      tone = 'gold';
    } else if (
      latest.kind === 'ko' ||
      upper.includes('GUARD BREAK') ||
      upper.includes('ENRAGED') ||
      upper.includes('DOUBLE KO') ||
      upper.includes('TRIPLE KO') ||
      upper.includes('RAMPAGE') ||
      upper.includes('WALL SLAM') ||
      upper.includes('PILLAR SLAM') ||
      upper.includes('LAST BREATH') ||
      upper.includes('STORM')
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
  const isShadowWarlordVictory = Boolean(isVictory && matchHud?.mode === 'shadow_warlord');
  const isShadowStormVictory = Boolean(isVictory && matchHud?.mode === 'shadow_storm');
  const isShadowInfernoVictory = Boolean(isVictory && matchHud?.mode === 'shadow_inferno');
  const isShadowGaleVictory = Boolean(isVictory && matchHud?.mode === 'shadow_gale');
  const hasEquippablePrize = Boolean(
    isVictory &&
      lastPrize &&
      (lastPrize.unlockedArmors.length > 0 || lastPrize.unlockedWeapons.length > 0),
  );

  // Compact single-line Arcade VS Matchup subtitle for the intro banner
  const arcadeMatchupLine = (() => {
    if (!matchHud?.player) return null;
    if (matchHud.mode === 'ffa') {
      return `${matchHud.totalCount}-SAMURAI FREE FOR ALL`;
    }
    const pTier = TIERS[matchHud.player.armorTier]?.name ?? matchHud.player.armorTier;
    const pLabel = `${matchHud.player.displayName.toUpperCase()} (${pTier.toUpperCase()})`;
    if (matchHud.mode === 'shadow_king') {
      return `${pLabel}  VS  SHADOW KING`;
    }
    if (matchHud.mode === 'shadow_warlord') {
      return `${pLabel}  VS  SHADOW WARLORD`;
    }
    if (matchHud.mode === 'shadow_storm') {
      return `${pLabel}  VS  SHADOW STORM`;
    }
    if (matchHud.mode === 'shadow_inferno') {
      return `${pLabel}  VS  SHADOW INFERNO`;
    }
    if (matchHud.mode === 'shadow_gale') {
      return `${pLabel}  VS  SHADOW GALE`;
    }
    if (matchHud.mode === 'dungeon') {
      return `DUNGEON FLOOR ${matchHud.dungeonFloor ?? 1} · ADVANCE NORTH ▲`;
    }
    const foe = matchHud.enemies[0];
    if (!foe) return null;
    const fTier = TIERS[foe.armorTier]?.name ?? foe.armorTier;
    return `${pLabel}  VS  ${foe.displayName.toUpperCase()} (${fTier.toUpperCase()})`;
  })();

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

  type CombatHighlights = {
    parries: number;
    guardBreaks: number;
    clashes: number;
    potionCounters: number;
    maxFlow: number;
    wallSlams?: number;
  };
  const extPrize = lastPrize as
    | (typeof lastPrize & {
        styleRank?: 'S' | 'A' | 'B';
        styleBonusHb?: number;
        highlights?: CombatHighlights;
        winStreak?: number;
        streakBonus?: number;
        winStreakBonusHb?: number;
      })
    | null;
  const winStreak = extPrize?.winStreak ?? profile.winStreak ?? 0;
  const streakBonus = extPrize?.winStreakBonusHb ?? extPrize?.streakBonus ?? 0;
  const prizeBounty = lastPrize?.bounty ?? matchHud?.bounty ?? null;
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
            (highlights.wallSlams ?? 0) * 2 +
            highlights.maxFlow;
          return score >= 8 ? 'S' : score >= 4 ? 'A' : 'B';
        })()
      : null);
  const styleBonusHb = extPrize?.styleBonusHb ?? 0;

  return (
    <>
      {/* Zero-FBO Opacity-Only Radial Vignette Rim-Flash (Gold on Parry/Counter, Vermilion on KO/Guard Break) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-15 transition-opacity duration-200"
        style={{
          opacity: vignetteTone ? 1 : 0,
          background:
            vignetteTone === 'gold'
              ? 'radial-gradient(circle at center, rgba(0,0,0,0) 56%, rgba(232,190,90,0.44) 100%)'
              : vignetteTone === 'crimson'
                ? 'radial-gradient(circle at center, rgba(0,0,0,0) 54%, rgba(207,42,30,0.5) 100%)'
                : 'none',
        }}
      />

      {/* Single Deduplicated Sumi-e Brush Ribbon Callout Channel */}
      {(activeBanner || introCountdownNum !== null) && !showEndModal && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center px-4 text-center ${
            activeBanner?.kind === 'start'
              ? 'bottom-[22%] sm:bottom-[16%]'
              : 'top-[18%]'
          }`}
          role="status"
          aria-live="assertive"
        >
          {activeBanner?.kind === 'start' && (
            <div className="ink-banner max-w-[94vw] px-4 py-2 shadow-2xl sm:px-10 sm:py-3.5">
              <div className="font-brush text-xl uppercase tracking-[0.08em] text-[#e8be5a] sm:text-4xl sm:tracking-[0.1em]">
                {activeBanner.text}
              </div>
              {arcadeMatchupLine && (
                <div
                  className={`font-stat mx-auto mt-0.5 max-w-[88vw] truncate text-[10px] font-extrabold uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.16em] ${
                    matchHud?.mode === 'shadow_king' ||
                    matchHud?.mode === 'shadow_warlord' ||
                    matchHud?.mode === 'shadow_storm' ||
                    matchHud?.mode === 'shadow_inferno' ||
                    matchHud?.mode === 'shadow_gale'
                      ? 'text-[#f28a80]'
                      : 'text-[#f7de9c]'
                  }`}
                >
                  {arcadeMatchupLine}
                </div>
              )}
              {introCountdownNum !== null ? (
                <div className="font-stat mt-0.5 text-sm font-black uppercase tracking-[0.22em] text-[#f4ead5] sm:mt-1 sm:text-base">
                  FIGHT IN {introCountdownNum}...
                </div>
              ) : (
                activeBanner.subtext && (
                  <div className="font-stat mt-0.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#f2c4b8] sm:mt-1 sm:text-xs">
                    {activeBanner.subtext}
                  </div>
                )
              )}
              {matchHud?.bounty && (
                <div className="font-stat mx-auto mt-1 max-w-[88vw] truncate border border-[#d9a438]/45 bg-[#1b140e]/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#e8be5a]">
                  BOUNTY: {matchHud.bounty.title}
                  {matchHud.bounty.completed
                    ? ' · COMPLETED'
                    : !profile.infiniteHydrobucks && matchHud.bounty.rewardHb > 0
                      ? ` (+${matchHud.bounty.rewardHb} HB)`
                      : ''}
                </div>
              )}
            </div>
          )}

          {activeBanner?.kind === 'ko' && (
            <div className="ink-banner max-w-[94vw] border-[#cf2a1e] px-5 py-3 shadow-2xl sm:px-10 sm:py-3.5">
              <div className="flex items-center justify-center gap-2">
                <span className="hanko-stamp shrink-0 -rotate-6 px-2 py-0.5 text-xs font-black uppercase">
                  KO
                </span>
                <span className="font-brush whitespace-nowrap text-xl uppercase tracking-[0.06em] text-[#f4ead5] sm:text-4xl sm:tracking-[0.1em]">
                  {activeBanner.text}
                </span>
              </div>
              {activeBanner.subtext && (
                <div className="font-stat mt-0.5 text-xs font-bold uppercase tracking-widest text-[#f2958d]">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}

          {activeBanner?.kind === 'counter' && (
            <div className="ink-banner border-[#58b8d6] px-6 py-3 shadow-2xl">
              <div className="flex items-center justify-center gap-2">
                <Shield className="h-6 w-6 text-[#7be2fa]" />
                <span className="font-brush text-xl uppercase tracking-[0.1em] text-[#c5f4ff] sm:text-3xl">
                  {activeBanner.text}
                </span>
              </div>
              {activeBanner.subtext && (
                <div className="font-stat mt-0.5 text-xs font-bold text-[#a8e2f7]">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}

          {activeBanner?.kind === 'info' && (
            <div
              className="ink-banner px-6 py-2.5 shadow-2xl"
              style={{
                borderColor: activeBanner.accentHex ?? '#d9a438',
              }}
            >
              <div className="flex items-center justify-center gap-2">
                {(activeBanner.text.toUpperCase().includes('DOUBLE KO') ||
                  activeBanner.text.toUpperCase().includes('TRIPLE KO') ||
                  activeBanner.text.toUpperCase().includes('RAMPAGE')) && (
                  <span className="hanko-stamp -rotate-6 px-1.5 py-0.5 text-[10px] font-black uppercase">
                    MULTI
                  </span>
                )}
                <div
                  className="font-brush text-xl uppercase tracking-[0.12em] sm:text-3xl"
                  style={{ color: activeBanner.accentHex ?? '#f7de9c' }}
                >
                  {activeBanner.text}
                </div>
              </div>
              {activeBanner.subtext && (
                <div className="font-stat mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#f4ead5]">
                  {activeBanner.subtext}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Victory / Defeat / Tournament Bracket Summary Modal — Woodblock Scroll */}
      {showEndModal && matchHud && (
        <div
          className="fixed inset-x-0 top-0 z-40 flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-[#0c0907]/88 p-3"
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
            className="woodblock-panel flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-y-auto overscroll-y-contain p-5"
            style={{
              touchAction: 'pan-y',
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 'max(2rem, calc(var(--sab) + 1.5rem))',
            }}
          >
            {/* Outcome Header — Hanko Seal Crest for Champion & Shadow King Victory */}
            <div className="text-center">
              <div
                className={`mx-auto mb-2 flex h-14 w-14 -rotate-3 items-center justify-center border-2 shadow-lg ${
                  isTournamentChampion
                    ? 'border-[#f7de88] bg-[#b8860b] text-[#14100e]'
                    : isShadowKingVictory ||
                        isShadowWarlordVictory ||
                        isShadowStormVictory ||
                        isShadowInfernoVictory ||
                        isShadowGaleVictory
                      ? 'hanko-stamp'
                      : isVictory
                        ? 'border-[#e8be5a] bg-[#2a1f10] text-[#e8be5a]'
                        : 'border-[#cf2a1e] bg-[#2b0f0e] text-[#e0382b]'
                }`}
              >
                {isTournamentChampion ||
                isShadowKingVictory ||
                isShadowWarlordVictory ||
                isShadowStormVictory ||
                isShadowInfernoVictory ||
                isShadowGaleVictory ? (
                  <Crown className="h-7 w-7" />
                ) : isVictory ? (
                  <Trophy className="h-7 w-7" />
                ) : (
                  <Skull className="h-7 w-7" />
                )}
              </div>

              {(isTournamentChampion ||
                isShadowKingVictory ||
                isShadowWarlordVictory ||
                isShadowStormVictory ||
                isShadowInfernoVictory ||
                isShadowGaleVictory) && (
                <div className="hanko-stamp mb-1 inline-flex -rotate-2 items-center gap-1.5 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.16em]">
                  <Trophy className="h-3 w-3" />
                  <span>
                    {isTournamentChampion
                      ? 'Grand Final Crest'
                      : isShadowGaleVictory
                        ? 'Shadow Gale Boss Slain'
                        : isShadowInfernoVictory
                          ? 'Shadow Inferno Boss Slain'
                          : isShadowStormVictory
                            ? 'Shadow Storm Boss Slain'
                            : isShadowWarlordVictory
                              ? 'Shadow Warlord Boss Slain'
                              : 'Shadow King Boss Slain'}
                  </span>
                </div>
              )}

              <h2
                className={`font-brush uppercase tracking-[0.1em] sm:tracking-[0.14em] ${
                  isTournamentChampion ||
                  isShadowKingVictory ||
                  isShadowWarlordVictory ||
                  isShadowStormVictory ||
                  isShadowInfernoVictory ||
                  isShadowGaleVictory
                    ? 'text-2xl text-[#f7de9c] sm:text-3xl'
                    : isVictory
                      ? 'text-3xl text-[#e8be5a]'
                      : 'text-3xl text-[#e0382b]'
                }`}
              >
                {isTournamentChampion
                  ? 'Tournament Champion!'
                  : isShadowGaleVictory
                    ? 'Shadow Gale Defeated!'
                    : isShadowInfernoVictory
                      ? 'Shadow Inferno Vanquished!'
                      : isShadowStormVictory
                        ? 'Shadow Storm Vanquished!'
                        : isShadowWarlordVictory
                          ? 'Shadow Warlord Vanquished!'
                          : isShadowKingVictory
                            ? 'Shadow King Vanquished!'
                            : isVictory && matchHud.mode === 'dungeon'
                              ? 'FLOOR 100 CONQUERED!'
                              : isVictory
                                ? 'Victory!'
                                : matchHud.mode === 'dungeon'
                                  ? `Dungeon Run: Floor ${matchHud.dungeonFloor ?? 1}`
                                  : 'Defeat'}
              </h2>

              {matchHud.mode === 'dungeon' && (
                <div className="font-stat mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-extrabold uppercase">
                  <span className="border border-[#34d399]/60 bg-[#0d2b22] px-2.5 py-0.5 text-[#a7f3d0]">
                    Floor {matchHud.dungeonFloor ?? 1} Reached
                  </span>
                  <span className="border border-[#d9a438]/50 bg-[#241a11] px-2.5 py-0.5 text-[#e8be5a]">
                    Cleared: {matchHud.dungeonClearedFloors ?? 0} · Best: F
                    {profile.bestDungeonFloor ?? matchHud.dungeonFloor ?? 1}
                  </span>
                </div>
              )}

              {matchHud.wonWithAcer && (
                <div className="font-stat mt-1.5 inline-flex items-center gap-1.5 border border-[#e8be5a]/55 bg-[#291f10] px-3 py-0.5 text-xs font-extrabold text-[#f7de9c]">
                  <Crown className="h-3.5 w-3.5 text-[#e8be5a]" />
                  Last One Standing with Acer (Creator)!
                </div>
              )}

              {matchHud.winnerNames.length > 0 && (
                <p className="font-stat mt-1.5 text-xs font-bold uppercase tracking-wider text-[#cfc3ae]">
                  Winner: {matchHud.winnerNames.join(' & ')}
                </p>
              )}

              {/* Samurai Mastery Title + Win-Streak Momentum Badge */}
              {isVictory && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <span className="font-stat inline-flex items-center gap-1 border border-[#d9a438]/55 bg-[#241a11] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#e8be5a]">
                    <Crown className="h-3 w-3 text-[#e8be5a]" />
                    {masteryTitle}
                  </span>
                  {winStreak >= 2 && (
                    <span className="hanko-stamp inline-flex -rotate-2 items-center gap-1 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                      🔥 {winStreak} WIN STREAK!
                      {!profile.infiniteHydrobucks && streakBonus > 0
                        ? ` (+${streakBonus} HB)`
                        : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Prize Drops (also shown on Dungeon Run End when floors were cleared) */}
            {(isVictory || matchHud.mode === 'dungeon') && lastPrize && (
              <div className="mt-4 border border-[#d9a438]/35 bg-[#1b1510] p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-woodblock flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#e8be5a]">
                    <Sparkles className="h-4 w-4" />
                    {profile.infiniteHydrobucks ? 'Creator Victory' : 'Battle Rewards'}
                  </span>
                  {!profile.infiniteHydrobucks && (
                    <span className="font-stat flex items-center gap-1 border border-[#d9a438]/50 bg-[#2a1e10] px-2.5 py-0.5 text-xs font-black text-[#e8be5a]">
                      <Coins className="h-3.5 w-3.5 text-[#e8be5a]" />+{lastPrize.hydrobucks} HB
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold text-[#f4ead5]">{lastPrize.headline}</p>

                {/* Win Streak Bonus & Match Bounty Payout Pills */}
                {(streakBonus > 0 || prizeBounty?.completed) && (
                  <div className="font-stat mt-2 flex flex-wrap gap-1.5 text-[11px] font-extrabold uppercase">
                    {!profile.infiniteHydrobucks && streakBonus > 0 && (
                      <span className="inline-flex items-center gap-1 border border-[#e07a32]/60 bg-[#2e170c] px-2 py-0.5 text-[#f7c580]">
                        <Flame className="h-3 w-3 shrink-0 text-[#f2994a]" aria-hidden="true" />
                        Win Streak Bonus +{streakBonus} HB
                      </span>
                    )}
                    {prizeBounty?.completed && (
                      <span className="inline-flex items-center gap-1 border border-[#479c73]/60 bg-[#12261d] px-2 py-0.5 text-[#9de3be]">
                        <Trophy className="h-3 w-3 shrink-0 text-[#89dca8]" aria-hidden="true" />
                        Bounty: {prizeBounty.title}
                        {!profile.infiniteHydrobucks && prizeBounty.rewardHb > 0
                          ? ` (+${prizeBounty.rewardHb} HB)`
                          : ' · Done'}
                      </span>
                    )}
                  </div>
                )}

                <div className="font-stat mt-2.5 flex flex-wrap gap-1.5">
                  {lastPrize.unlockedLightning && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap border-2 border-[#38bdf8] bg-[#0b2a3d] px-2.5 py-1 text-xs font-black uppercase text-[#bae6fd] shadow">
                      <Zap className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" aria-hidden="true" />
                      Lightning Power Unlocked!
                    </span>
                  )}

                  {lastPrize.unlockedFireballs && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap border-2 border-[#f97316] bg-[#3b1508] px-2.5 py-1 text-xs font-black uppercase text-[#fed7aa] shadow">
                      <Flame className="h-3.5 w-3.5 shrink-0 text-[#fb923c]" aria-hidden="true" />
                      Fireball Power Unlocked!
                    </span>
                  )}

                  {lastPrize.unlockedArmors.map((tierId) => {
                    const tier = TIERS[tierId];
                    return (
                      <span
                        key={tierId}
                        className="inline-flex items-center gap-1.5 border border-[#d9a438]/55 bg-[#261c12] px-2.5 py-1 text-xs font-extrabold text-[#f7de9c]"
                      >
                        <span
                          className="h-2.5 w-2.5 border border-[#f4ead5]/50"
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
                        className="inline-flex items-center gap-1.5 border border-[#d9a438]/55 bg-[#261c12] px-2.5 py-1 text-xs font-extrabold text-[#f7de9c]"
                      >
                        <Trophy className="h-3 w-3 text-[#e8be5a]" />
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
                          className="inline-flex items-center gap-1 border border-[#d9a438]/25 bg-[#1b1511] px-2 py-1 text-[11px] font-bold text-[#e5dac6]"
                        >
                          {getPotionIcon(pid as PotionId)}+{count} {pot.shortName}
                        </span>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Style Rank (S / A / B) Hanko Seal & Combat Highlights */}
            {isVictory && styleRank && highlights && (
              <div className="washi-card mt-3 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      aria-label={`Style Rank ${styleRank}`}
                      className={`font-brush flex h-11 w-11 shrink-0 -rotate-4 items-center justify-center border-2 text-2xl shadow-lg ${
                        styleRank === 'S'
                          ? 'border-[#7a520a] bg-[#d9a438] text-[#14100e]'
                          : styleRank === 'A'
                            ? 'hanko-stamp'
                            : 'border-[#1f5d75] bg-[#132b38] text-[#a8e2f7]'
                      }`}
                    >
                      {styleRank}
                    </div>
                    <div>
                      <div className="font-stat text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#5a4633]">
                        Samurai Style Rank
                      </div>
                      <div className="font-woodblock text-xs font-extrabold text-[#17120f]">
                        {styleRank === 'S'
                          ? 'Master of Steel!'
                          : styleRank === 'A'
                            ? 'Relentless Duelist'
                            : 'Honorable Victory'}
                      </div>
                    </div>
                  </div>

                  {!profile.infiniteHydrobucks && styleBonusHb > 0 && (
                    <span className="font-stat shrink-0 border border-[#9c1d13]/50 bg-[#9c1d13] px-2 py-1 text-[11px] font-black uppercase text-[#f8efd9]">
                      +{styleBonusHb} HB Style Bonus
                    </span>
                  )}
                </div>

                <div className="font-stat mt-2.5 grid grid-cols-3 gap-1 text-center text-[10px] sm:grid-cols-6">
                  {[
                    { label: 'Parries', val: highlights.parries },
                    { label: 'Breaks', val: highlights.guardBreaks },
                    { label: 'Wall Slams', val: highlights.wallSlams ?? 0 },
                    { label: 'Clashes', val: highlights.clashes },
                    { label: 'Counters', val: highlights.potionCounters },
                    { label: 'Flow', val: highlights.maxFlow > 0 ? `x${highlights.maxFlow}` : '0' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="border border-[#2b2019]/25 bg-[#17120f] px-1 py-1.5"
                    >
                      <div className="text-xs font-black text-[#e8be5a]">{item.val}</div>
                      <div className="truncate text-[9px] font-bold uppercase text-[#c4b59c]">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3-Column Tournament Bracket Tree */}
            {matchHud.mode === 'tournament' && tournament && (
              <div className="mt-3 border border-[#d9a438]/30 bg-[#18120e] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-[#e8be5a]">
                  <span className="font-woodblock">Tournament Bracket</span>
                  {nextOpponent ? (
                    <span className="hanko-stamp inline-flex -rotate-2 items-center gap-1 px-2 py-0.5 text-[10px]">
                      <Swords className="h-3 w-3" />
                      NEXT: {nextOpponent.displayName}
                    </span>
                  ) : (
                    <span className="font-stat">
                      {tournament.championName
                        ? `Champion: ${tournament.championName}`
                        : 'Eliminated'}
                    </span>
                  )}
                </div>

                <div className="font-stat mb-2.5 grid grid-cols-3 gap-1.5 text-center text-[10px] font-extrabold uppercase">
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
                        className={`border px-1.5 py-1.5 ${
                          cleared
                            ? 'border-[#479c73]/55 bg-[#12261d] text-[#9de3be]'
                            : current
                              ? 'border-[#e8be5a] bg-[#2a1d10] text-[#f7de9c]'
                              : 'border-[#d9a438]/15 bg-[#14100d] text-[#837768]'
                        }`}
                      >
                        <div className="truncate">{stage.name}</div>
                        <div className="mt-0.5 text-[9px] opacity-85">{stage.prize}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="font-stat grid grid-cols-2 gap-1.5 text-[11px]">
                  {tournament.participants.map((p) => (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between border px-2 py-1 ${
                        p.eliminated
                          ? 'border-[#d9a438]/10 bg-[#120e0c] text-[#7a6f62] line-through'
                          : p.isPlayer
                            ? 'border-[#e8be5a]/70 bg-[#281d12] font-extrabold text-[#f7de9c]'
                            : nextOpponent?.id === p.id
                              ? 'border-[#cf2a1e]/70 bg-[#2a1110] font-extrabold text-[#f5b4ae]'
                              : 'border-[#d9a438]/20 bg-[#1b1511] text-[#e5dac6]'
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
              {hasEquippablePrize && (
                <button
                  type="button"
                  onClick={() => {
                    equipPrizeAndRematch();
                  }}
                  className={`font-brush flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#f7de88] bg-gradient-to-r from-[#a66d08] via-[#c42519] to-[#a66d08] px-3 text-sm uppercase tracking-[0.1em] text-[#fff8e7] shadow-lg transition-transform active:scale-[0.99] sm:text-base sm:tracking-widest ${FOCUS_RING}`}
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#f7de88]" />
                  <span>{canAdvanceTournament ? 'Equip & Next Round' : 'Equip & Rematch'}</span>
                  {canAdvanceTournament ? (
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  ) : (
                    <RotateCcw className="h-4 w-4 shrink-0" />
                  )}
                </button>
              )}

              {canAdvanceTournament ? (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    if (onNextRound) onNextRound();
                    else nextTournamentRound();
                  }}
                  className={`${
                    hasEquippablePrize
                      ? 'font-woodblock border border-[#d9a438]/55 bg-[#251a12] text-sm font-extrabold text-[#f4ead5] hover:border-[#e8be5a]'
                      : 'katana-cta font-brush text-base text-[#f8efd9]'
                  } flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 uppercase tracking-widest ${FOCUS_RING}`}
                >
                  <span>Next Tournament Round</span>
                  <ChevronRight className="h-4 w-4" />
                  <span className="font-stat hidden bg-black/30 px-1.5 py-0.5 text-[10px] font-bold tracking-normal text-[#f7de9c] sm:inline">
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
                  className={`${
                    hasEquippablePrize
                      ? 'font-woodblock border border-[#d9a438]/55 bg-[#251a12] text-sm font-extrabold text-[#f4ead5] hover:border-[#e8be5a]'
                      : 'katana-cta font-brush text-base text-[#f8efd9]'
                  } flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 uppercase tracking-widest ${FOCUS_RING}`}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Rematch</span>
                  <span className="font-stat hidden bg-black/30 px-1.5 py-0.5 text-[10px] font-bold tracking-normal text-[#f7de9c] sm:inline">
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
                  className={`font-woodblock flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 border bg-[#221912] text-xs font-extrabold uppercase tracking-wider text-[#e8be5a] hover:border-[#e8be5a] ${
                    hasUnseenArmoryUnlock ? 'border-[#e8be5a]' : 'border-[#d9a438]/50'
                  } ${FOCUS_RING}`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Armory</span>
                  {hasUnseenArmoryUnlock && (
                    <span className="hanko-stamp shrink-0 -rotate-3 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider">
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
                  className={`font-woodblock flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 border border-[#d9a438]/25 bg-[#1b1511] text-xs font-extrabold uppercase tracking-wider text-[#e5dac6] hover:border-[#d9a438]/60 ${FOCUS_RING}`}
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
