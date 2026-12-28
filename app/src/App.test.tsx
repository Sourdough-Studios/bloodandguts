import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { useGameStore } from './store/gameStore';

vi.mock('./three/SceneViewport', () => ({
  SceneViewport: () => <div data-testid="mock-scene-viewport" />,
}));

describe('Blood and Guts App Integration', () => {
  beforeEach(() => {
    window.localStorage.removeItem('bloodandguts_creator_unlocked_v1');
    window.localStorage.removeItem('bloodandguts_admin_unlocked_v1');
    useGameStore.getState().resetProfiles();
    useGameStore.setState({
      phase: 'title',
      viewMode: '3d',
      showWireframe: false,
      showStats: true,
      activeMatch: null,
      matchHud: null,
      banners: [],
      creatorUnlocked: false,
      adminUnlocked: false,
    });
  });

  it('renders TitleScreen, opens ArmoryShopModal, and starts live Battle with Blood and Guts, Go!', () => {
    render(<App />);

    expect(screen.getByTestId('mock-scene-viewport')).toBeInTheDocument();
    expect(screen.getByText(/Blood/i)).toBeInTheDocument();

    // Open Armory & Shop
    const armoryBtn = screen.getByRole('button', { name: /Armory/i });
    fireEvent.click(armoryBtn);
    expect(useGameStore.getState().phase).toBe('armory');
    expect(screen.getByText(/Golden Crown/i)).toBeInTheDocument();

    // Close Armory back to Title
    const closeBtn = screen.getByRole('button', { name: /Close/i });
    fireEvent.click(closeBtn);
    expect(useGameStore.getState().phase).toBe('title');

    // Start Battle
    const battleBtn = screen.getByRole('button', { name: /Enter Battle/i });
    fireEvent.click(battleBtn);

    expect(useGameStore.getState().phase).toBe('battle');
    expect(screen.getByText(/Blood and Guts, Go!/i)).toBeInTheDocument();
  });

  it('gates Acer (Creator) profile behind unlock and supports 3D / 2.5D / 2D view mode toggling', () => {
    render(<App />);

    // Locked by default — clicking Acer (Creator) opens the Creator Access modal without switching
    const acerBtn = screen.getByRole('button', { name: /^Acer \(Creator\)/i });
    fireEvent.click(acerBtn);
    expect(useGameStore.getState().getActiveProfile().id).toBe('normal');

    const codeInput = screen.getByPlaceholderText(/Enter access code/i);
    const unlockBtn = screen.getByRole('button', { name: /^Unlock$/i });

    // Wrong code shows error and stays locked
    fireEvent.change(codeInput, { target: { value: 'WRONG' } });
    fireEvent.click(unlockBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid access code/i);
    expect(useGameStore.getState().creatorUnlocked).toBe(false);

    // Valid code unlocks and switches immediately to Acer (Creator)
    fireEvent.change(codeInput, { target: { value: 'ACER2026' } });
    fireEvent.click(unlockBtn);

    const profile = useGameStore.getState().getActiveProfile();
    expect(useGameStore.getState().creatorUnlocked).toBe(true);
    expect(profile.id).toBe('acer_creator');
    expect(profile.position).toBe('creator');
    expect(profile.equippedArmor).toBe('golden_crown');
    expect(profile.equippedWeapon).toBe('shurikens');
    expect(profile.infiniteHydrobucks).toBe(true);

    // Switch View Mode to 2.5D then 2D
    const btn25d = screen.getByRole('button', { name: '2.5D' });
    fireEvent.click(btn25d);
    expect(useGameStore.getState().viewMode).toBe('2.5d');

    const btn2d = screen.getByRole('button', { name: '2D' });
    fireEvent.click(btn2d);
    expect(useGameStore.getState().viewMode).toBe('2d');
  });

  it('gates Peter (Admin) profile behind the Admin Access modal', () => {
    render(<App />);

    // Locked by default — clicking Peter (Admin) opens Admin Access modal without switching
    const peterBtn = screen.getByRole('button', { name: /^Peter \(Admin\)/i });
    fireEvent.click(peterBtn);
    expect(useGameStore.getState().getActiveProfile().id).toBe('normal');
    expect(screen.getByRole('dialog', { name: /Admin Access/i })).toBeInTheDocument();

    const codeInput = screen.getByPlaceholderText(/Enter access code/i);
    const unlockBtn = screen.getByRole('button', { name: /^Unlock$/i });

    // Wrong code shows error and stays locked
    fireEvent.change(codeInput, { target: { value: 'WRONG' } });
    fireEvent.click(unlockBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/Invalid access code/i);
    expect(useGameStore.getState().adminUnlocked).toBe(false);

    // Valid code unlocks and activates Peter (Admin)
    fireEvent.change(codeInput, { target: { value: 'PETER2026' } });
    fireEvent.click(unlockBtn);

    const profile = useGameStore.getState().getActiveProfile();
    expect(useGameStore.getState().adminUnlocked).toBe(true);
    expect(profile.id).toBe('peter_admin');
    expect(profile.position).toBe('admin');
    expect(profile.equippedArmor).toBe('infinite');
  });
});
