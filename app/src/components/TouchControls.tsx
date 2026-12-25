import React, { useEffect, useRef, useState } from 'react';
import { Flame, Swords, Wind } from 'lucide-react';
import { POTION_LIST } from '../game/catalog';
import type { PotionId } from '../game/types';
import { useGameStore } from '../store/gameStore';

export interface TouchInputState {
  /** -1 (left) to +1 (right) */
  moveX: number;
  /** -1 (forward/up) to +1 (back/down), matching WASD W=-1, S=+1 */
  moveZ: number;
  attackHeld: boolean;
  attackQueued: boolean;
  dashQueued: boolean;
  specialQueued: boolean;
  potionQueued: PotionId | null;
}

export function createEmptyTouchInput(): TouchInputState {
  return {
    moveX: 0,
    moveZ: 0,
    attackHeld: false,
    attackQueued: false,
    dashQueued: false,
    specialQueued: false,
    potionQueued: null,
  };
}

export interface TouchControlsProps {
  inputRef: React.MutableRefObject<TouchInputState>;
  forceVisible?: boolean;
}

const JOYSTICK_RADIUS = 52;
const DEADZONE = 0.12;

export const TouchControls: React.FC<TouchControlsProps> = ({
  inputRef,
  forceVisible = false,
}) => {
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const matchHud = useGameStore((s) => s.matchHud);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickKnobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const visible = forceVisible || showTouchControls || isCoarsePointer;
  if (!visible || !matchHud || matchHud.phase === 'ended') return null;

  const player = matchHud.player;
  const alert = matchHud.incomingAlert;
  const specialReady = Boolean(player && player.specialCooldown <= 0.05 && player.alive);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const base = stickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_RADIUS) {
      dx = (dx / dist) * JOYSTICK_RADIUS;
      dy = (dy / dist) * JOYSTICK_RADIUS;
    }

    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }

    const nx = dx / JOYSTICK_RADIUS;
    const ny = dy / JOYSTICK_RADIUS;
    const mag = Math.hypot(nx, ny);
    if (mag < DEADZONE) {
      inputRef.current.moveX = 0;
      inputRef.current.moveZ = 0;
    } else {
      inputRef.current.moveX = nx;
      inputRef.current.moveZ = ny;
    }
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    inputRef.current.moveX = 0;
    inputRef.current.moveZ = 0;
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between"
      style={{
        paddingBottom: 'max(0.85rem, var(--sab))',
        paddingLeft: 'max(0.75rem, var(--sal))',
        paddingRight: 'max(0.75rem, var(--sar))',
      }}
    >
      {/* Left-Thumb Virtual Movement Joystick */}
      <div
        ref={stickBaseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerIdRef.current = e.pointerId;
          updateStickFromPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          updateStickFromPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (activePointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        role="application"
        aria-label="Virtual movement joystick"
        className="pointer-events-auto relative flex h-[124px] w-[124px] touch-none select-none items-center justify-center rounded-full border-2 border-amber-400/45 bg-[#140f12]/80 shadow-xl"
      >
        <div className="pointer-events-none h-14 w-14 rounded-full border border-white/10" />
        <div
          ref={stickKnobRef}
          className="pointer-events-none absolute h-[52px] w-[52px] rounded-full border-2 border-amber-300/80 bg-gradient-to-b from-red-600 to-red-900 shadow-lg"
        />
      </div>

      {/* Right-Side Combat Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 select-none touch-none">
        {/* Quick Counter Potion Row */}
        <div className="flex items-center gap-1.5">
          {POTION_LIST.map((pot) => {
            const count = player?.potions[pot.id] ?? 0;
            const hasStock = Boolean(player && (player.infinitePotions || count > 0));
            const isUrgent = alert?.requiredPotion === pot.id;
            const shortLabel =
              pot.id === 'flame_resistance_potion'
                ? 'Flame'
                : pot.id === 'water_bottle'
                  ? 'Water'
                  : 'Gold';
            return (
              <button
                key={pot.id}
                type="button"
                disabled={!hasStock}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (!hasStock) return;
                  inputRef.current.potionQueued = pot.id;
                }}
                aria-label={`Drink ${pot.name}`}
                className={`flex min-h-[44px] min-w-[58px] flex-col items-center justify-center rounded-xl border px-1.5 py-1 text-[10px] font-black leading-tight ${
                  isUrgent
                    ? 'animate-pulse border-2 border-amber-300 bg-[#3d1c0a] text-white'
                    : hasStock
                      ? 'border-white/25 bg-[#181216]/90 text-white'
                      : 'border-white/5 bg-[#120e10]/70 text-[#6e6661]'
                }`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: pot.colorHex }}
                  />
                  <span>{shortLabel}</span>
                </div>
                <span className="text-[9px] text-amber-300">
                  {player?.infinitePotions ? '∞' : `x${count}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dash + Special + Attack */}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              inputRef.current.dashQueued = true;
            }}
            aria-label="Dash"
            className="flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full border border-white/25 bg-[#1c1519]/90 text-[10px] font-black uppercase text-[#f5efe6] active:scale-95"
          >
            <Wind className="h-4 w-4 text-sky-300" />
            <span>Dash</span>
          </button>

          <button
            type="button"
            disabled={!specialReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!specialReady) return;
              inputRef.current.specialQueued = true;
            }}
            aria-label="Special Ability"
            className={`flex h-[58px] w-[58px] flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase active:scale-95 ${
              specialReady
                ? 'border-amber-300 bg-gradient-to-b from-amber-600 to-amber-900 text-white'
                : 'border-white/10 bg-[#151114]/85 text-[#7c736d]'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>{specialReady ? 'Spec' : `${player?.specialCooldown.toFixed(0) ?? ''}s`}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              inputRef.current.attackHeld = true;
              inputRef.current.attackQueued = true;
            }}
            onPointerUp={() => {
              inputRef.current.attackHeld = false;
            }}
            onPointerCancel={() => {
              inputRef.current.attackHeld = false;
            }}
            aria-label="Attack"
            className="crimson-cta flex h-[70px] w-[70px] flex-col items-center justify-center rounded-full text-xs font-black uppercase text-white active:scale-95"
          >
            <Swords className="h-6 w-6" />
            <span>Atk</span>
          </button>
        </div>
      </div>
    </div>
  );
};
