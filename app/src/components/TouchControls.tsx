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
  guardHeld: boolean;
  heavyQueued: boolean;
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
    guardHeld: false,
    heavyQueued: false,
    dashQueued: false,
    specialQueued: false,
    potionQueued: null,
  };
}

export interface TouchControlsProps {
  inputRef: React.MutableRefObject<TouchInputState>;
  forceVisible?: boolean;
}

const JOYSTICK_RADIUS = 50;
const DEADZONE = 0.12;
const HOLD_HEAVY_MS = 220;
const RING_RADIUS = 35;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);
  const [guardActiveUi, setGuardActiveUi] = useState(false);
  const [atkHeldUi, setAtkHeldUi] = useState(false);
  const [heavyChargedUi, setHeavyChargedUi] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickKnobRef = useRef<HTMLDivElement | null>(null);
  const actionsClusterRef = useRef<HTMLDivElement | null>(null);
  const atkRingCircleRef = useRef<SVGCircleElement | null>(null);
  const atkChargeRafRef = useRef<number | null>(null);
  const atkHoldStartRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);

  const stopAtkChargeRing = () => {
    if (atkChargeRafRef.current !== null) {
      window.cancelAnimationFrame(atkChargeRafRef.current);
      atkChargeRafRef.current = null;
    }
    if (atkRingCircleRef.current) {
      atkRingCircleRef.current.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      atkRingCircleRef.current.style.opacity = '0';
    }
    setHeavyChargedUi(false);
  };

  const startAtkChargeRing = () => {
    stopAtkChargeRing();
    atkHoldStartRef.current = performance.now();
    const tick = (now: number) => {
      const elapsed = now - atkHoldStartRef.current;
      const pct = Math.max(0, Math.min(1, elapsed / HOLD_HEAVY_MS));
      const circle = atkRingCircleRef.current;
      if (circle) {
        circle.style.opacity = pct > 0.08 ? '1' : '0';
        circle.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct));
      }
      if (pct >= 1) {
        setHeavyChargedUi(true);
        atkChargeRafRef.current = null;
        return;
      }
      atkChargeRafRef.current = window.requestAnimationFrame(tick);
    };
    atkChargeRafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (atkChargeRafRef.current !== null) {
        window.cancelAnimationFrame(atkChargeRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(pointer: coarse)');
    const update = () => {
      setIsCoarsePointer(Boolean(mq?.matches));
      setIsShortViewport(window.innerHeight <= 460);
      setIsNarrowViewport(window.innerWidth < 430);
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

  // Non-passive touchstart/touchmove prevention on joystick & action cluster so simultaneous
  // 2-thumb multi-touch on iPad/iPhone Safari NEVER triggers pinch-zoom, double-tap zoom, or selection
  useEffect(() => {
    if (!visible) return;
    const preventSafariMultiTouch = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    const stickEl = stickBaseRef.current;
    const actionsEl = actionsClusterRef.current;
    const opts: AddEventListenerOptions = { passive: false };
    stickEl?.addEventListener('touchstart', preventSafariMultiTouch, opts);
    stickEl?.addEventListener('touchmove', preventSafariMultiTouch, opts);
    actionsEl?.addEventListener('touchstart', preventSafariMultiTouch, opts);
    actionsEl?.addEventListener('touchmove', preventSafariMultiTouch, opts);
    return () => {
      stickEl?.removeEventListener('touchstart', preventSafariMultiTouch);
      stickEl?.removeEventListener('touchmove', preventSafariMultiTouch);
      actionsEl?.removeEventListener('touchstart', preventSafariMultiTouch);
      actionsEl?.removeEventListener('touchmove', preventSafariMultiTouch);
    };
  }, [visible, matchHud?.phase]);

  if (!visible || !matchHud || matchHud.phase === 'ended') return null;

  const player = matchHud.player;
  const alert = matchHud.incomingAlert;
  const specialReady = Boolean(player && player.specialCooldown <= 0.05 && player.alive);
  const dashReady = Boolean(player && player.dashCooldown <= 0.05 && player.alive);
  const hasUrgentUnarmed = Boolean(
    alert && player?.alive && player.activeCounterPotion !== alert.requiredPotion,
  );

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
    const sprinting = mag >= 0.7;

    if (stickKnobRef.current) {
      stickKnobRef.current.style.boxShadow = sprinting
        ? '0 0 18px rgba(251, 191, 36, 0.88), inset 0 0 8px rgba(254, 240, 138, 0.6)'
        : '';
      stickKnobRef.current.style.borderColor = sprinting ? '#fef08a' : '';
    }
    base.style.borderColor = sprinting ? 'rgba(251, 191, 36, 0.88)' : '';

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
      stickKnobRef.current.style.boxShadow = '';
      stickKnobRef.current.style.borderColor = '';
    }
    if (stickBaseRef.current) {
      stickBaseRef.current.style.borderColor = '';
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between"
      style={{
        /* Lifted cleanly above iOS home indicator while hugging bottom corners so center stays 100% open for player samurai */
        paddingBottom: isShortViewport
          ? 'max(0.65rem, var(--sab))'
          : isNarrowViewport
            ? 'max(1.25rem, calc(var(--sab) + 0.9rem))'
            : 'max(1.75rem, calc(var(--sab) + 1.25rem))',
        paddingLeft: 'max(0.65rem, var(--sal))',
        paddingRight: 'max(0.65rem, var(--sar))',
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
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        className={`pointer-events-auto relative flex touch-none select-none items-center justify-center rounded-full border-2 border-amber-400/50 bg-[#140f12]/82 shadow-xl ${
          isShortViewport ? 'h-[100px] w-[100px]' : 'h-[120px] w-[120px]'
        }`}
      >
        <div className="pointer-events-none h-12 w-12 rounded-full border border-white/10" />
        <div
          ref={stickKnobRef}
          className={`pointer-events-none absolute rounded-full border-2 border-amber-300/85 bg-gradient-to-b from-red-600 to-red-900 shadow-lg ${
            isShortViewport ? 'h-[42px] w-[42px]' : 'h-[50px] w-[50px]'
          }`}
        />
      </div>

      {/* Right-Side 7-Button Streamlined Cluster (3 Potions + BLK + SPEC + DASH + Hold-Heavy ATK) */}
      <div
        ref={actionsClusterRef}
        style={{
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
        className="pointer-events-auto flex flex-col items-end select-none touch-none"
      >
        {/* Contextual Counter-Potion Strip — compact 46px icon+stock pills on narrow phones (<430px) so center stays 100% clear */}
        <div
          className={`${isShortViewport || isNarrowViewport ? 'mb-1.5 gap-1' : 'mb-2.5 gap-1.5'} flex items-center`}
          role="group"
          aria-label="Counter Potions"
        >
          {POTION_LIST.map((pot) => {
            const count = player?.potions[pot.id] ?? 0;
            const hasStock = Boolean(player && (player.infinitePotions || count > 0));
            const isActiveShield = player?.activeCounterPotion === pot.id;
            const isUrgent = alert?.requiredPotion === pot.id && !isActiveShield;
            const isDimmedBySpotlight = hasUrgentUnarmed && !isUrgent;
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
                className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-[10px] font-black leading-tight transition-[transform,opacity,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-white/80 ${
                  isNarrowViewport ? 'w-[46px] min-w-[44px] px-1 py-1' : 'min-w-[56px] px-1.5 py-1'
                } ${isDimmedBySpotlight ? 'opacity-35' : 'opacity-100'} ${
                  isActiveShield
                    ? 'border-2 border-sky-300 bg-[#0e2433] text-sky-200'
                    : isUrgent
                      ? 'scale-105 animate-pulse border-2 border-amber-300 bg-[#3d1c0a] text-white shadow-lg'
                      : hasStock
                        ? 'border-white/25 bg-[#181216]/92 text-white'
                        : 'border-white/5 bg-[#120e10]/70 text-[#6e6661]'
                }`}
              >
                <div className="flex items-center gap-1">
                  {getPotionIcon(pot.id)}
                  {!isNarrowViewport && <span>{shortLabel}</span>}
                </div>
                <span className="mt-0.5 text-[9px] text-amber-300">
                  {isActiveShield ? 'ON' : player?.infinitePotions ? '∞' : `x${count}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Upper Row: BLK (Hold Guard/Parry) + SPEC (HVY removed — now Hold ATK!) */}
        <div className={`${isShortViewport ? 'mb-1.5' : 'mb-2'} flex items-center gap-2.5`}>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              inputRef.current.guardHeld = true;
              setGuardActiveUi(true);
            }}
            onPointerUp={() => {
              inputRef.current.guardHeld = false;
              setGuardActiveUi(false);
            }}
            onPointerCancel={() => {
              inputRef.current.guardHeld = false;
              setGuardActiveUi(false);
            }}
            aria-label="Guard and Perfect Parry"
            aria-pressed={guardActiveUi}
            className={`flex flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-white/85 ${
              isShortViewport ? 'h-[48px] w-[48px]' : 'h-[54px] w-[54px]'
            } ${
              guardActiveUi
                ? 'border-2 border-cyan-300 bg-[#0f2c3d] text-cyan-100 shadow-lg ring-2 ring-cyan-200/80'
                : 'border-cyan-400/55 bg-[#121d26]/92 text-cyan-200'
            }`}
          >
            <Shield className="h-4 w-4 text-cyan-300" />
            <span>Blk</span>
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
            className={`flex flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-white/85 ${
              isShortViewport ? 'h-[50px] w-[50px]' : 'h-[56px] w-[56px]'
            } ${
              specialReady
                ? 'border-amber-300 bg-gradient-to-b from-amber-600 to-amber-900 text-white shadow-lg'
                : 'border-white/10 bg-[#151114]/85 text-[#7c736d]'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>{specialReady ? 'Spec' : `${player?.specialCooldown.toFixed(0) ?? ''}s`}</span>
          </button>
        </div>

        {/* Lower Primary Row: DASH + ATK (Tap = Quick/Combo, Hold = Heavy Guard-Break!) */}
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
            className={`mb-1 flex flex-col items-center justify-center rounded-full border text-[10px] font-black uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-white/85 ${
              isShortViewport ? 'h-[48px] w-[48px]' : 'h-[54px] w-[54px]'
            } ${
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
            onPointerDown={(e) => {
              e.preventDefault();
              inputRef.current.attackHeld = true;
              inputRef.current.attackQueued = true;
              setAtkHeldUi(true);
              startAtkChargeRing();
            }}
            onPointerUp={() => {
              inputRef.current.attackHeld = false;
              setAtkHeldUi(false);
              stopAtkChargeRing();
            }}
            onPointerCancel={() => {
              inputRef.current.attackHeld = false;
              setAtkHeldUi(false);
              stopAtkChargeRing();
            }}
            aria-label="Attack (Tap Quick Strike, Hold Heavy Guard-Break)"
            className={`crimson-cta relative flex flex-col items-center justify-center rounded-full text-white transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 ${
              isShortViewport ? 'h-[66px] w-[66px]' : 'h-[74px] w-[74px]'
            } ${
              heavyChargedUi
                ? 'ring-2 ring-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.75)]'
                : atkHeldUi
                  ? 'ring-2 ring-white/85'
                  : 'ring-1 ring-amber-300/45'
            }`}
          >
            {/* Tactile 0 -> 220ms Hold-to-Heavy Circular Progress Ring (zero per-frame React re-renders) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 76 76"
              className="pointer-events-none absolute -inset-[3px] h-[calc(100%+6px)] w-[calc(100%+6px)] -rotate-90"
            >
              <circle
                ref={atkRingCircleRef}
                cx="38"
                cy="38"
                r={RING_RADIUS}
                fill="none"
                stroke={heavyChargedUi ? '#fef08a' : '#f59e0b'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE}
                style={{ opacity: 0 }}
              />
            </svg>
            <Swords className={isShortViewport ? 'h-5 w-5' : 'h-6 w-6'} />
            <span className="text-[11px] font-black uppercase leading-none">
              {heavyChargedUi ? 'Heavy!' : 'Atk'}
            </span>
            <span
              className={`mt-0.5 text-[7px] font-black uppercase tracking-wider ${
                heavyChargedUi ? 'text-yellow-200' : 'text-amber-200/90'
              }`}
            >
              {heavyChargedUi ? 'Break!' : 'Hold=Hvy'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
