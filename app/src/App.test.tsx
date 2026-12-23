import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { useGameStore } from './store/gameStore';

vi.mock('./three/SceneViewport', () => ({
  SceneViewport: () => <div data-testid="mock-scene-viewport" />,
}));

describe('Blood and Guts App Shell', () => {
  it('renders title overlay and transitions cleanly to arena HUD', () => {
    useGameStore.setState({ phase: 'title', showWireframe: false, showStats: true });
    render(<App />);

    expect(screen.getByText(/Blood/i)).toBeInTheDocument();
    const enterBtn = screen.getByRole('button', { name: /Enter 3D Arena/i });
    fireEvent.click(enterBtn);

    expect(useGameStore.getState().phase).toBe('arena');
    expect(screen.getByRole('button', { name: /Wireframe/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reset Cam/i })).toBeInTheDocument();
  });
});
