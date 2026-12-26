import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore, verifyCreatorAccessCode } from './gameStore';

describe('Creator Access Code Gate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.getState().resetProfiles();
    useGameStore.setState({ creatorUnlocked: false, activeProfileId: 'normal' });
  });

  it('blocks switching to acer_creator while creatorUnlocked is false', () => {
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
    expect(useGameStore.getState().activeProfileId).toBe('normal');

    useGameStore.getState().switchProfile('acer_creator');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
  });

  it('rejects wrong or empty access codes and keeps creatorUnlocked false', () => {
    expect(verifyCreatorAccessCode('')).toBe(false);
    expect(verifyCreatorAccessCode('WRONG')).toBe(false);

    expect(useGameStore.getState().unlockCreatorProfile('')).toBe(false);
    expect(useGameStore.getState().unlockCreatorProfile('WRONG')).toBe(false);
    expect(useGameStore.getState().creatorUnlocked).toBe(false);
    expect(useGameStore.getState().activeProfileId).toBe('normal');
  });

  it('accepts valid code (case-insensitive & trimmed), persists unlock, and switches to acer_creator', () => {
    expect(verifyCreatorAccessCode('ACER2026')).toBe(true);
    expect(verifyCreatorAccessCode(' acer2026 ')).toBe(true);

    const ok = useGameStore.getState().unlockCreatorProfile(' acer2026 ');
    expect(ok).toBe(true);
    expect(useGameStore.getState().creatorUnlocked).toBe(true);
    expect(useGameStore.getState().activeProfileId).toBe('acer_creator');
    expect(useGameStore.getState().allyAcer).toBe(false);
    expect(window.localStorage.getItem('bloodandguts_creator_unlocked_v1')).toBe('1');

    // Once unlocked, switching away and back works seamlessly
    useGameStore.getState().switchProfile('normal');
    expect(useGameStore.getState().activeProfileId).toBe('normal');
    useGameStore.getState().switchProfile('acer_creator');
    expect(useGameStore.getState().activeProfileId).toBe('acer_creator');
  });
});
