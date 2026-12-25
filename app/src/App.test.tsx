import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { useGameStore } from './store/gameStore';

vi.mock('./three/SceneViewport', () => ({
  SceneViewport: () => <div data-testid="mock-scene-viewport" />,
}));

describe('Blood and Guts App Integration', () => {
  beforeEach(() => {
    useGameStore.getState().resetProfiles();
    useGameStore.setState({
      phase: 'title',
      viewMode: '3d',
      showWireframe: false,
      showStats: true,
      activeMatch: null,
      matchHud: null,
      banners: [],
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

  it('switches to Acer (Creator) profile and supports 3D / 2.5D / 2D view mode toggling', () => {
    render(<App />);

    const acerBtn = screen.getByRole('button', { name: /^Acer \(Creator\)/i });
    fireEvent.click(acerBtn);

    const profile = useGameStore.getState().getActiveProfile();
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
});
