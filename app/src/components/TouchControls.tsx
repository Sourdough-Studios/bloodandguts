import React, { useEffect, useRef, useState } from 'react';
import { Droplets, Flame, Shield, Swords, Wind } from 'lucide-react';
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

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />;
  }
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  inputRef,
  forceVisible = false,
}) => {
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const matchHud = useGameStore((s) => s.matchHud);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [isShortViewport, setIsShortViewport] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickKnobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(pointer: coarse)');
    const update = () => {
      setIsCoarsePointer(Boolean(mq?.matches));
      setIsShortViewport(window.innerHeight <= 460);
    };
    update();
    mq?.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const visible = forceVisible || showTouchControls || isCoarsePointer;
  if (!visible || !matchHud || matchHud.phase === 'ended') return null;

  const player = matchHud.player;
  const alert = matchHud.incomingAlert;
  const specialReady = Boolean(player && player.specialCooldown <= 0.05 && player.alive);
  const dashReady = Boolean(player && player.dashCooldown <= 0.05 && player.alive);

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
        /* Lifted >= 32px above iOS home indicator on portrait/iPad; compact on short iPhone landscape (390px tall) */
        paddingBottom: isShortViewport
          ? 'max(0.75rem, var(--sab))'
          : 'max(2rem, calc(var(--sab) + 1.5rem))',
        paddingLeft: 'max(0.85rem, var(--sal))',
        paddingRight: 'max(0.85rem, var(--sar))',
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
        className={`pointer-events-auto relative flex touch-none select-none items-center justify-center rounded-full border-2 border-amber-400/50 bg-[#140f12]/82 shadow-xl ${
          isShortViewport ? 'h-[104px] w-[104px]' : 'h-[124px] w-[124px]'
        }`}
      >
        <div className="pointer-events-none h-12 w-12 rounded-full border border-white/10" />
        <div
          ref={stickKnobRef}
          className={`pointer-events-none absolute rounded-full border-2 border-amber-300/85 bg-gradient-to-b from-red-600 to-red-900 shadow-lg ${
            isShortViewport ? 'h-[44px] w-[44px]' : 'h-[52px] w-[52px]'
          }`}
        />
      </div>

      {/* Right-Side Separate Counter Potion Strip (>=16px gap) + Ergonomic Thumb Arc */}
      <div className="pointer-events-auto flex flex-col items-end select-none touch-none">
        {/* Separate Counter Potion Strip (>=16px / mb-4 separation from ATK/SPEC on portrait/iPad) */}
        <div
          className={`${isShortViewport ? 'mb-2' : 'mb-4'} flex items-center gap-1.5`}
          role="group"
          aria-label="Counter Potions"
        >
          {POTION_LIST.map((pot) => {
            const count = player?.potions[pot.id] ?? 0;
            const hasStock = Boolean(player && (player.infinitePotions || count > 0));
            const isActiveShield = player?.activeCounterPotion === pot.id;
            const isUrgent = alert?.requiredPotion === pot.id && !isActiveShield;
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
                disabled={!hasStock || isActiveShield}
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (!hasStock || isActiveShield) return;
                  inputRef.current.potionQueued = pot.id;
                }}
                aria-label={`Drink ${pot.name}`}
                className={`flex min-h-[46px] min-w-[60px] flex-col items-center justify-center rounded-xl border px-1.5 py-1 text-[10px] font-black leading-tight ${
                  isActiveShield
                    ? 'border-2 border-sky-300 bg-[#0e2433] text-sky-200'
                    : isUrgent
                      ? 'animate-pulse border-2 border-amber-300 bg-[#3d1c0a] text-white'
                      : hasStock
                        ? 'border-white/25 bg-[#181216]/92 text-white'
                        : 'border-white/5 bg-[#120e10]/70 text-[#6e6661]'
                }`}
              >
                <div className="flex items-center gap-1">
                  {getPotionIcon(pot.id)}
                  <span>{shortLabel}</span>
                </div>
                <span className="text-[9px] text-amber-300">
                  {isActiveShield ? 'ARMED' : player?.infinitePotions ? '∞' : `x${count}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ergonomic Thumb Arc: DASH (left) · SPEC (upper-middle) · ATK (bottom-right) */}
        <div className="flex items-end gap-2.5">
          <button
            type="button"
            disabled={!dashReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!dashReady) return;
              inputRef.current.dashQueued = true;
            }}
            aria-label="Dash"
            className={`mb-1 flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase active:scale-95 ${
              dashReady
                ? 'border-sky-400/60 bg-[#162029]/92 text-[#f5efe6]'
                : 'border-white/10 bg-[#151114]/85 text-[#7c736d]'
            }`}
          >
            <Wind className="h-4 w-4 text-sky-300" />
            <span>{dashReady ? 'Dash' : `${player?.dashCooldown.toFixed(0) ?? ''}s`}</span>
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
            className={`mb-5 flex h-[60px] w-[60px] flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase active:scale-95 ${
              specialReady
                ? 'border-amber-300 bg-gradient-to-b from-amber-600 to-amber-900 text-white shadow-lg'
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
            className="crimson-cta flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full text-xs font-black uppercase text-white active:scale-95"
          >
            <Swords className="h-6 w-6" />
            <span>Atk</span>
          </button>
        </div>
      </div>
    </div>
  );
};
