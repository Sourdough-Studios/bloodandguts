import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudLightning, Droplets, Flame, Shield, Swords, Wind } from 'lucide-react';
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
  stormQueued?: boolean;
  smokeBombQueued?: boolean;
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
    stormQueued: false,
    smokeBombQueued: false,
    potionQueued: null,
  };
}

export interface TouchControlsProps {
  inputRef: React.MutableRefObject<TouchInputState>;
  forceVisible?: boolean;
  onStormPress?: () => void;
  canUseStorm?: boolean;
  stormCooldown?: number;
}

const JOYSTICK_RADIUS = 50;
const DEADZONE = 0.12;
const HOLD_HEAVY_MS = 180;
const RING_RADIUS = 35;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getUrgentPotionClasses(potionId: PotionId, reducedMotion: boolean): string {
  const pulse = reducedMotion ? '' : 'animate-pulse ';
  switch (potionId) {
    case 'flame_resistance_potion':
      return `${pulse}border-2 border-[#ff8c42] bg-[#4a1c08] text-[#fff3e0] ring-2 ring-[#ff8c42]/85 shadow-[0_0_16px_rgba(255,140,66,0.8)]`;
    case 'water_bottle':
      return `${pulse}border-2 border-[#5ce1ff] bg-[#0b2f3d] text-[#e6fbff] ring-2 ring-[#5ce1ff]/85 shadow-[0_0_16px_rgba(92,225,255,0.8)]`;
    case 'gold_resistance_potion':
      return `${pulse}border-2 border-[#ffe066] bg-[#3d2b07] text-[#fffbe6] ring-2 ring-[#ffe066]/85 shadow-[0_0_16px_rgba(255,224,102,0.85)]`;
  }
}

function getPotionIcon(potionId: PotionId) {
  switch (potionId) {
    case 'flame_resistance_potion':
      return <Flame className="h-3.5 w-3.5 shrink-0 text-[#f27138]" aria-hidden="true" />;
    case 'water_bottle':
      return <Droplets className="h-3.5 w-3.5 shrink-0 text-[#58b8d6]" aria-hidden="true" />;
    case 'gold_resistance_potion':
      return <Shield className="h-3.5 w-3.5 shrink-0 text-[#e8be5a]" aria-hidden="true" />;
  }
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  inputRef,
  forceVisible = false,
  onStormPress,
  canUseStorm,
  stormCooldown,
}) => {
  const showTouchControls = useGameStore((s) => s.showTouchControls);
  const matchHud = useGameStore((s) => s.matchHud);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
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
  const smokeBombCooldown =
    (player as (typeof player & { smokeBombCooldown?: number }) | null)?.smokeBombCooldown ?? 0;
  const smokeReady = Boolean(player && smokeBombCooldown <= 0.05 && player.alive);
  const effectiveCanUseStorm = canUseStorm ?? Boolean(player?.canUseStorm);
  const effectiveStormCooldown = stormCooldown ?? player?.stormCooldown ?? 0;
  const stormReady = Boolean(effectiveCanUseStorm && effectiveStormCooldown <= 0.05 && player?.alive);
  const hasUrgentUnarmed = Boolean(
    alert && player?.alive && player.activeCounterPotion !== alert.requiredPotion,
  );
  const riposteReady = Boolean(
    (player as (typeof player & { riposteReady?: boolean }) | null)?.riposteReady,
  );
  const enemyStaggered = Boolean(
    (matchHud as typeof matchHud & { enemyStaggered?: boolean }).enemyStaggered,
  );
  const punishActive = Boolean(player?.alive && (riposteReady || enemyStaggered));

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
        ? '0 0 18px rgba(232, 190, 90, 0.9), inset 0 0 8px rgba(247, 222, 156, 0.65)'
        : '';
      stickKnobRef.current.style.borderColor = sprinting ? '#f7de9c' : '';
    }
    base.style.borderColor = sprinting ? 'rgba(232, 190, 90, 0.9)' : '';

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
        paddingBottom: isShortViewport
          ? 'max(0.65rem, var(--sab))'
          : isNarrowViewport
            ? 'max(1.25rem, calc(var(--sab) + 0.9rem))'
            : 'max(1.75rem, calc(var(--sab) + 1.25rem))',
        paddingLeft: 'max(0.65rem, var(--sal))',
        paddingRight: 'max(0.65rem, var(--sar))',
      }}
    >
      {/* Left-Thumb Lacquer & Brass Virtual Movement Joystick */}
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
        className={`pointer-events-auto relative flex touch-none select-none items-center justify-center rounded-full border-2 border-[#d9a438]/60 bg-[#14100d]/88 shadow-xl ${
          isShortViewport ? 'h-[100px] w-[100px]' : 'h-[120px] w-[120px]'
        }`}
      >
        <div className="pointer-events-none h-12 w-12 rounded-full border border-[#d9a438]/25" />
        <div
          ref={stickKnobRef}
          className={`pointer-events-none absolute rounded-full border-2 border-[#e8be5a] bg-gradient-to-b from-[#cf2a1e] to-[#7d150e] shadow-lg ${
            isShortViewport ? 'h-[42px] w-[42px]' : 'h-[50px] w-[50px]'
          }`}
        />
      </div>

      {/* Right-Side 7-Button Lacquer & Brass Medallion Cluster */}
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
        {/* Woodblock Charm Counter-Potion Strip */}
        <div
          className={`${isShortViewport || isNarrowViewport ? 'mb-1.5 gap-1' : 'mb-2.5 gap-1.5'} flex items-center`}
          role="group"
          aria-label="Counter Potions"
        >
          {POTION_LIST.map((pot) => {
            const count = player?.potions[pot.id] ?? 0;
            const hasStock = Boolean(player && (player.infinitePotions || count > 0));
            const isActiveShield = player?.activeCounterPotion === pot.id;
            const isUrgent = Boolean(
              alert && !alert.counterArmed && alert.requiredPotion === pot.id && !isActiveShield,
            );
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
                className={`font-stat flex min-h-[44px] flex-col items-center justify-center border text-[10px] font-extrabold leading-tight transition-[transform,opacity,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/80 ${
                  isNarrowViewport ? 'w-[46px] min-w-[44px] px-1 py-1' : 'min-w-[56px] px-1.5 py-1'
                } ${isDimmedBySpotlight ? 'opacity-35' : 'opacity-100'} ${
                  isActiveShield
                    ? 'border-2 border-[#58b8d6] bg-[#102530] text-[#c5f4ff]'
                    : isUrgent
                      ? getUrgentPotionClasses(pot.id, reducedMotion)
                      : hasStock
                        ? 'border-[#d9a438]/45 bg-[#17120f]/94 text-[#f4ead5]'
                        : 'border-[#d9a438]/12 bg-[#14100d]/75 text-[#72685d]'
                }`}
              >
                <div className="flex items-center gap-1">
                  {getPotionIcon(pot.id)}
                  {!isNarrowViewport && <span>{shortLabel}</span>}
                </div>
                <span
                  className={`mt-0.5 text-[9px] font-black uppercase ${
                    isUrgent ? 'text-[#fff8e7]' : 'text-[#e8be5a]'
                  }`}
                >
                  {isActiveShield
                    ? 'ON'
                    : isUrgent
                      ? 'DRINK!'
                      : player?.infinitePotions
                        ? '∞'
                        : `x${count}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Upper Row: [STORM] + BLK (Guard/Parry) + SPEC */}
        <div
          className={`${isShortViewport ? 'mb-1.5' : 'mb-2'} flex items-center ${
            effectiveCanUseStorm && isNarrowViewport ? 'gap-1.5' : 'gap-2.5'
          }`}
        >
          {effectiveCanUseStorm && (
            <button
              type="button"
              disabled={!stormReady}
              onPointerDown={(e) => {
                e.preventDefault();
                if (!stormReady) return;
                inputRef.current.stormQueued = true;
                onStormPress?.();
              }}
              aria-label="Ultimate Storm Move"
              className={`font-stat flex min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-full border-2 text-[9px] font-extrabold uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/85 ${
                isShortViewport || isNarrowViewport ? 'h-[48px] w-[48px]' : 'h-[54px] w-[54px]'
              } ${
                stormReady
                  ? 'border-[#67e8f9] bg-gradient-to-b from-[#0e4a63] to-[#1a2840] text-[#e6fbff] shadow-[0_0_14px_rgba(103,232,249,0.55)] ring-1 ring-[#f7de88]/70'
                  : 'border-[#67e8f9]/25 bg-[#121a20]/88 text-[#7c949e]'
              }`}
            >
              <CloudLightning
                className={`h-4 w-4 ${stormReady ? 'text-[#67e8f9]' : 'text-[#5b717a]'}`}
                aria-hidden="true"
              />
              <span>{stormReady ? 'Storm' : `${Math.ceil(effectiveStormCooldown)}s`}</span>
            </button>
          )}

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
            className={`font-stat flex flex-col items-center justify-center rounded-full border-2 text-[10px] font-extrabold uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/85 ${
              isShortViewport ? 'h-[48px] w-[48px]' : 'h-[54px] w-[54px]'
            } ${
              guardActiveUi
                ? 'border-[#7be2fa] bg-[#102e3e] text-[#c5f4ff] shadow-lg ring-2 ring-[#7be2fa]/80'
                : 'border-[#58b8d6]/70 bg-[#121e26]/94 text-[#a8e2f7]'
            }`}
          >
            <Shield className="h-4 w-4 text-[#7be2fa]" />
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
            className={`font-stat flex flex-col items-center justify-center rounded-full border-2 text-[10px] font-extrabold uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/85 ${
              isShortViewport ? 'h-[50px] w-[50px]' : 'h-[56px] w-[56px]'
            } ${
              specialReady
                ? 'border-[#e8be5a] bg-gradient-to-b from-[#b87b1e] to-[#6e3d0c] text-[#f8efd9] shadow-lg'
                : 'border-[#d9a438]/20 bg-[#17120f]/88 text-[#837768]'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>{specialReady ? 'Spec' : `${player?.specialCooldown.toFixed(0) ?? ''}s`}</span>
          </button>
        </div>

        {/* Lower Primary Row: SMOKE + DASH + ATK (Tap = Quick/Combo, Hold = Heavy Guard-Break!) */}
        <div className={`flex items-end ${isNarrowViewport ? 'gap-1.5' : 'gap-2.5'}`}>
          <button
            type="button"
            disabled={!smokeReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!smokeReady) return;
              inputRef.current.smokeBombQueued = true;
            }}
            aria-label="Throw Smoke Bomb"
            className={`font-stat mb-1 flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-full border-2 text-[9px] font-extrabold uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/85 ${
              isShortViewport || isNarrowViewport ? 'h-[44px] w-[44px]' : 'h-[48px] w-[48px]'
            } ${
              smokeReady
                ? 'border-[#94a3b8]/85 bg-[#1e293b]/94 text-[#e2e8f0] shadow-md'
                : 'border-[#94a3b8]/20 bg-[#16181c]/88 text-[#7c8591]'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{smokeReady ? 'Smoke' : `${Math.ceil(smokeBombCooldown)}s`}</span>
          </button>

          <button
            type="button"
            disabled={!dashReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (!dashReady) return;
              inputRef.current.dashQueued = true;
            }}
            aria-label="Dash"
            className={`font-stat mb-1 flex flex-col items-center justify-center rounded-full border-2 text-[10px] font-extrabold uppercase transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 active:ring-2 active:ring-[#f4ead5]/85 ${
              isShortViewport ? 'h-[48px] w-[48px]' : 'h-[54px] w-[54px]'
            } ${
              dashReady
                ? 'border-[#d9a438]/65 bg-[#1b1511]/94 text-[#f4ead5]'
                : 'border-[#d9a438]/15 bg-[#16120f]/88 text-[#837768]'
            }`}
          >
            <Wind className="h-4 w-4 text-[#e8be5a]" />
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
            className={`relative flex flex-col items-center justify-center rounded-full border-2 border-[#e8be5a] bg-gradient-to-b from-[#cf2a1e] to-[#7f1610] text-[#f8efd9] shadow-xl transition-[transform,filter] duration-75 active:scale-[0.92] active:brightness-125 ${
              isShortViewport ? 'h-[66px] w-[66px]' : 'h-[74px] w-[74px]'
            } ${
              heavyChargedUi
                ? 'ring-2 ring-[#f7de9c] shadow-[0_0_20px_rgba(232,190,90,0.8)]'
                : punishActive
                  ? 'animate-pulse ring-2 ring-[#f7de9c] shadow-[0_0_18px_rgba(232,190,90,0.85)]'
                  : atkHeldUi
                    ? 'ring-2 ring-[#f4ead5]/85'
                    : 'ring-1 ring-[#d9a438]/50'
            }`}
          >
            {/* Tactile 0 -> 180ms Hold-to-Heavy Circular Progress Ring */}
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
                stroke={heavyChargedUi ? '#f7de9c' : '#e8be5a'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE}
                style={{ opacity: 0 }}
              />
            </svg>
            <Swords className={isShortViewport ? 'h-5 w-5' : 'h-6 w-6'} />
            <span
              className={`font-brush uppercase leading-none ${
                punishActive && !heavyChargedUi
                  ? 'text-[9.5px] text-[#f7de9c]'
                  : 'text-[11px]'
              }`}
            >
              {heavyChargedUi
                ? 'Heavy!'
                : riposteReady
                  ? 'Riposte'
                  : enemyStaggered
                    ? 'Punish!'
                    : 'Atk'}
            </span>
            <span
              className={`font-stat mt-0.5 text-[7px] font-extrabold uppercase leading-none tracking-normal ${
                heavyChargedUi || punishActive ? 'text-[#f7de9c]' : 'text-[#f4ead5]/90'
              }`}
            >
              {heavyChargedUi ? 'Break!' : punishActive ? 'Tap Now!' : 'Hold=Hvy'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
