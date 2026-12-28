import { useCallback, useEffect, useRef, useState } from 'react';
import { hapticsEngine } from './audio/hapticsEngine';
import { musicEngine } from './audio/musicEngine';
import { soundEngine } from './audio/soundEngine';
import { ArmoryShopModal } from './components/ArmoryShopModal';
import { BattleHud, type InterplayCallout } from './components/BattleHud';
import { BattleOverlays } from './components/BattleOverlays';
import {
  TouchControls,
  createEmptyTouchInput,
  type TouchInputState,
} from './components/TouchControls';
import { TitleScreen } from './components/TitleScreen';
import type { PotionId } from './game/types';
import { useGameStore } from './store/gameStore';
import { SceneViewport, type HudActionQueue } from './three/SceneViewport';

export default function App() {
  const phase = useGameStore((s) => s.phase);
  const paused = useGameStore((s) => s.paused);
  const muted = useGameStore((s) => s.muted);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const sfxVolume = useGameStore((s) => s.sfxVolume);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const matchHud = useGameStore((s) => s.matchHud);
  const tournament = useGameStore((s) => s.tournament);
  const startBattle = useGameStore((s) => s.startBattle);
  const openArmory = useGameStore((s) => s.openArmory);
  const closeArmory = useGameStore((s) => s.closeArmory);
  const nextTournamentRound = useGameStore((s) => s.nextTournamentRound);
  const rematch = useGameStore((s) => s.rematch);
  const returnToTitle = useGameStore((s) => s.returnToTitle);
  const setPaused = useGameStore((s) => s.setPaused);

  const touchInputRef = useRef<TouchInputState>(createEmptyTouchInput());
  const hudActionRef = useRef<HudActionQueue>({
    specialQueued: false,
    stormQueued: false,
    smokeBombQueued: false,
    potionQueued: null,
  });
  const [interplayCallout, setInterplayCallout] = useState<InterplayCallout | null>(null);

  useEffect(() => {
    if (!interplayCallout) return;
    const timer = window.setTimeout(() => {
      setInterplayCallout((curr) => (curr?.id === interplayCallout.id ? null : curr));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [interplayCallout]);

  // Prevent iOS/iPadOS Safari browser pinch-zoom & multi-touch battle zoom globally
  useEffect(() => {
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventBattleMultiTouch = (e: TouchEvent) => {
      const s = useGameStore.getState();
      if (s.phase === 'battle' && !s.paused && e.touches.length >= 2) {
        e.preventDefault();
      }
    };

    document.addEventListener('gesturestart', preventGesture, { passive: false });
    document.addEventListener('gesturechange', preventGesture, { passive: false });
    document.addEventListener('gestureend', preventGesture, { passive: false });
    document.addEventListener('touchstart', preventBattleMultiTouch, { passive: false });
    document.addEventListener('touchmove', preventBattleMultiTouch, { passive: false });

    return () => {
      document.removeEventListener('gesturestart', preventGesture);
      document.removeEventListener('gesturechange', preventGesture);
      document.removeEventListener('gestureend', preventGesture);
      document.removeEventListener('touchstart', preventBattleMultiTouch);
      document.removeEventListener('touchmove', preventBattleMultiTouch);
    };
  }, []);

  // Sync persisted audio & haptics settings to engines
  useEffect(() => {
    soundEngine.setMuted(muted);
    musicEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    musicEngine.setVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    musicEngine.setDucked(phase === 'battle' && paused);
  }, [phase, paused]);

  useEffect(() => {
    soundEngine.setVolume(sfxVolume);
  }, [sfxVolume]);

  useEffect(() => {
    hapticsEngine.setEnabled(hapticsEnabled && !reducedMotion);
  }, [hapticsEnabled, reducedMotion]);

  // Unlock adaptive music + SFX on user interaction across desktop, iPad, and iPhone Safari
  useEffect(() => {
    const unlockAll = () => {
      soundEngine.unlock();
      musicEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockAll, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockAll, { capture: true, passive: true });
    window.addEventListener('touchend', unlockAll, { capture: true, passive: true });
    window.addEventListener('click', unlockAll, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAll, true);
      window.removeEventListener('touchstart', unlockAll, true);
      window.removeEventListener('touchend', unlockAll, true);
      window.removeEventListener('click', unlockAll, true);
      window.removeEventListener('keydown', unlockAll, true);
    };
  }, []);

  // Drive Adaptive Samurai Soundtrack context across Title, Battle, Tournament, Shadow King Boss, Flow & Last Hit
  const hudMode = matchHud?.mode;
  const hudOutcome = matchHud?.outcome ?? null;
  const hudFlow = matchHud?.player?.flowCount ?? 0;
  const hudLastHit = Boolean(matchHud?.lastHitTension);
  const hudBossPhase = matchHud?.enemies.find((e) => e.isBoss)?.bossPhase ?? 1;
  const hudTournamentRound = matchHud?.tournamentRound ?? tournament?.round ?? 1;

  useEffect(() => {
    if (phase !== 'battle') {
      musicEngine.setContext({ state: 'title' });
      return;
    }
    if (hudOutcome === 'victory') {
      musicEngine.setContext({ state: 'victory' });
      return;
    }
    if (hudOutcome === 'defeat') {
      musicEngine.setContext({ state: 'defeat' });
      return;
    }
    if (
      hudMode === 'shadow_king' ||
      hudMode === 'shadow_warlord' ||
      hudMode === 'shadow_storm' ||
      hudMode === 'shadow_inferno' ||
      hudMode === 'shadow_gale'
    ) {
      musicEngine.setContext({
        state: 'boss',
        flowCount: hudFlow,
        lastHitTension: hudLastHit,
        bossPhase: hudBossPhase,
      });
      return;
    }
    musicEngine.setContext({
      state: 'battle',
      flowCount: hudFlow,
      lastHitTension: hudLastHit,
      isTournament: hudMode === 'tournament',
      tournamentRound: hudMode === 'tournament' ? hudTournamentRound : undefined,
    });
  }, [phase, hudMode, hudOutcome, hudFlow, hudLastHit, hudBossPhase, hudTournamentRound]);

  const handleEnterBattle = useCallback(() => {
    soundEngine.unlock();
    musicEngine.unlock();
    soundEngine.playUiClick();
    startBattle();
  }, [startBattle]);

  const handleOpenArmory = useCallback(() => {
    soundEngine.unlock();
    musicEngine.unlock();
    soundEngine.playUiClick();
    openArmory();
  }, [openArmory]);

  const handleCloseArmory = useCallback(() => {
    soundEngine.playUiClick();
    closeArmory();
  }, [closeArmory]);

  const handleTriggerSpecial = useCallback(() => {
    soundEngine.unlock();
    hudActionRef.current.specialQueued = true;
  }, []);

  const handleTriggerStorm = useCallback(() => {
    soundEngine.unlock();
    hudActionRef.current.stormQueued = true;
  }, []);

  const handleTriggerSmokeBomb = useCallback(() => {
    soundEngine.unlock();
    hudActionRef.current.smokeBombQueued = true;
  }, []);

  const handleDrinkPotion = useCallback((potionId: PotionId) => {
    soundEngine.unlock();
    hudActionRef.current.potionQueued = potionId;
  }, []);

  const handleExitBattle = useCallback(() => {
    setPaused(false);
    soundEngine.playUiClick();
    returnToTitle();
  }, [returnToTitle, setPaused]);

  const handlePauseChange = useCallback(
    (isPaused: boolean) => {
      setPaused(isPaused);
    },
    [setPaused],
  );

  const handleNextRound = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    nextTournamentRound();
  }, [nextTournamentRound]);

  const handleRematch = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    rematch();
  }, [rematch]);

  const isActiveBattle = phase === 'battle' && !paused;

  return (
    <main
      className={`relative h-[100dvh] w-full overflow-hidden bg-[#0c090a] text-[#f5efe6] select-none ${
        isActiveBattle ? 'battle-touch-lock' : ''
      }`}
    >
      <SceneViewport
        touchInputRef={touchInputRef}
        hudActionRef={hudActionRef}
        onInterplayCallout={setInterplayCallout}
      />

      {phase === 'title' && (
        <TitleScreen
          onEnterBattle={handleEnterBattle}
          onOpenArmory={handleOpenArmory}
        />
      )}

      {phase === 'armory' && <ArmoryShopModal onClose={handleCloseArmory} />}

      {phase === 'battle' && (
        <>
          <BattleHud
            onTriggerSpecial={handleTriggerSpecial}
            onTriggerStorm={handleTriggerStorm}
            onTriggerSmokeBomb={handleTriggerSmokeBomb}
            onDrinkPotion={handleDrinkPotion}
            onExitBattle={handleExitBattle}
            onPauseChange={handlePauseChange}
            interplayCallout={interplayCallout}
          />
          <TouchControls
            inputRef={touchInputRef}
            onStormPress={handleTriggerStorm}
            canUseStorm={Boolean(matchHud?.player?.canUseStorm)}
            stormCooldown={matchHud?.player?.stormCooldown ?? 0}
          />
          <BattleOverlays
            onNextRound={handleNextRound}
            onRematch={handleRematch}
            onOpenArmory={handleOpenArmory}
            onReturnToTitle={handleExitBattle}
          />
        </>
      )}
    </main>
  );
}
