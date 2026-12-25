import { useCallback, useEffect, useRef, useState } from 'react';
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

  const handleEnterBattle = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    startBattle();
  }, [startBattle]);

  const handleOpenArmory = useCallback(() => {
    soundEngine.unlock();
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

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0c090a] text-[#f5efe6] select-none">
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
            onDrinkPotion={handleDrinkPotion}
            onExitBattle={handleExitBattle}
            onPauseChange={handlePauseChange}
            interplayCallout={interplayCallout}
          />
          <TouchControls inputRef={touchInputRef} />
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
