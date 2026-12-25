import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import type { TouchInputState } from '../components/TouchControls';
import { TIERS } from '../game/catalog';
import { stepMatch } from '../game/combatEngine';
import type {
  CombatEvent,
  FighterState,
  MatchState,
  PlayerInput,
  PotionId,
  SpecialAbilityId,
  ViewMode,
  WeaponId,
} from '../game/types';
import { useGameStore } from '../store/gameStore';
import { createGrasslandsArena } from './models/grasslandsArena';
import {
  createSamuraiRig,
  updateSamuraiAnimation,
  type SamuraiAnimState,
  type SamuraiRig,
} from './models/samuraiRig';
import { createProjectileMesh, type ProjectileModel } from './models/weapons3D';
import { createCombatVfx } from './vfx/combatVfx';

export interface HudActionQueue {
  specialQueued: boolean;
  potionQueued: PotionId | null;
}

export interface SceneViewportProps {
  touchInputRef: React.MutableRefObject<TouchInputState>;
  hudActionRef: React.MutableRefObject<HudActionQueue>;
}

interface TelegraphRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

function hexStringToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

function mapFighterAnimState(fighter: FighterState, match: MatchState): SamuraiAnimState {
  if (!fighter.alive || fighter.action === 'ko') return 'ko';
  if (match.phase === 'ended') {
    if (match.outcome === 'victory' && (fighter.isPlayer || fighter.isAllyAcer)) {
      return 'victory';
    }
    return 'idle';
  }
  switch (fighter.action) {
    case 'hit':
      return 'hit_recoil';
    case 'casting_special':
      return 'special_cast';
    case 'attack': {
      const w: WeaponId = fighter.weaponId;
      if (w === 'spear' || w === 'trident') return 'melee_thrust';
      if (w === 'axe') return 'melee_cleave';
      if (w === 'bow' || w === 'crossbow' || w === 'grenade_launcher') return 'ranged_aim';
      if (w === 'grenade' || w === 'shurikens') return 'ranged_throw';
      return 'melee_slash';
    }
    case 'dash':
    case 'move':
      return 'run';
    default:
      return 'idle';
  }
}

function getSpecialColorHex(abilityId: SpecialAbilityId): number {
  if (abilityId === 'lava_rise') return 0xff4500;
  if (abilityId === 'air_burn') return 0xf97316;
  return 0xffd700;
}

export function SceneViewport({ touchInputRef, hudActionRef }: SceneViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const muted = useGameStore((s) => s.muted);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Scene, Camera, Renderer ───────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9ec8e8);
    scene.fog = new THREE.FogExp2(0xd8e6d5, 0.0085);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 180);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // PMREM environment for metallic armor/weapons
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    // ── Golden-Hour Lighting Rig (Zero per-entity PointLights) ────────────────
    const hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x3e6b2d, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.65);
    sunLight.position.set(18, 28, 16);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x88b4e8, 0.85);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);

    // ── Flat Grasslands Arena & Combat VFX ────────────────────────────────────
    const arena = createGrasslandsArena();
    scene.add(arena.group);

    const vfx = createCombatVfx(scene);

    // ── Showcase Samurai Group (Title / Armory) ───────────────────────────────
    const showcaseGroup = new THREE.Group();
    scene.add(showcaseGroup);
    let showcaseRig: SamuraiRig | null = null;
    let showcaseKey = '';

    const ensureShowcaseRig = (
      armorTier: string,
      weaponId: string,
      positionRank: string,
      wireframe: boolean,
    ) => {
      const nextKey = `${armorTier}|${weaponId}|${positionRank}`;
      if (showcaseKey === nextKey && showcaseRig) return;
      if (showcaseRig) {
        showcaseGroup.remove(showcaseRig.root);
        showcaseRig.dispose();
        showcaseRig = null;
      }
      const rig = createSamuraiRig(armorTier, weaponId, positionRank);
      const scale = positionRank === 'creator' ? 1.08 : 1.0;
      rig.root.scale.setScalar(scale);
      rig.setWireframe(wireframe);
      showcaseGroup.add(rig.root);
      showcaseRig = rig;
      showcaseKey = nextKey;
    };

    // ── Battle Entities Groups ────────────────────────────────────────────────
    const battleGroup = new THREE.Group();
    scene.add(battleGroup);

    const fighterRigs = new Map<string, SamuraiRig>();
    const indicatorRings = new Map<string, THREE.Mesh>();
    const projectileMeshes = new Map<string, ProjectileModel>();
    const telegraphRings = new Map<string, TelegraphRing>();

    const sharedIndicatorGeo = new THREE.RingGeometry(0.75, 1.02, 24);
    sharedIndicatorGeo.rotateX(-Math.PI / 2);

    const sharedTelegraphGeo = new THREE.RingGeometry(0.84, 1.0, 32);
    sharedTelegraphGeo.rotateX(-Math.PI / 2);

    const clearBattleEntities = () => {
      for (const rig of fighterRigs.values()) {
        battleGroup.remove(rig.root);
        rig.dispose();
      }
      fighterRigs.clear();

      for (const ring of indicatorRings.values()) {
        battleGroup.remove(ring);
        (ring.material as THREE.Material).dispose();
      }
      indicatorRings.clear();

      for (const proj of projectileMeshes.values()) {
        battleGroup.remove(proj.group);
        proj.dispose();
      }
      projectileMeshes.clear();

      for (const t of telegraphRings.values()) {
        battleGroup.remove(t.mesh);
        t.mat.dispose();
      }
      telegraphRings.clear();

      vfx.clear();
    };

    let activeMatchNonce = -1;
    let lastWireframe = useGameStore.getState().showWireframe;
    let lastCameraResetNonce = useGameStore.getState().cameraResetNonce;

    const rebuildBattleRigs = (match: MatchState, wireframe: boolean) => {
      clearBattleEntities();
      for (const f of match.fighters) {
        const rig = createSamuraiRig(f.armorTier, f.weaponId, f.positionRank);
        const scale = f.isBoss ? 1.18 : f.positionRank === 'creator' ? 1.07 : 1.0;
        rig.root.scale.setScalar(scale);
        rig.root.userData.baseEmissive = rig.materials.primary.emissiveIntensity;
        rig.root.position.set(f.x, 0, f.z);
        rig.root.rotation.y = f.facingAngle;
        rig.setWireframe(wireframe);
        battleGroup.add(rig.root);
        fighterRigs.set(f.id, rig);

        const ringColor = f.isPlayer
          ? 0x10b981
          : f.isAllyAcer
            ? 0xffd700
            : f.isBoss
              ? 0xdc2626
              : 0xef4444;
        const ringMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: f.isPlayer ? 0.65 : 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(sharedIndicatorGeo, ringMat);
        ringMesh.position.set(f.x, 0.04, f.z);
        battleGroup.add(ringMesh);
        indicatorRings.set(f.id, ringMesh);
      }
    };

    // ── Input State (Zero per-frame allocations) ──────────────────────────────
    const keysDown = new Set<string>();
    let mouseAttackHeld = false;
    let queuedAttack = false;
    let queuedDash = false;
    let queuedSpecial = false;
    let queuedPotion: PotionId | null = null;

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        if (useGameStore.getState().phase === 'battle') {
          e.preventDefault();
        }
      }

      const store = useGameStore.getState();

      if (code === 'KeyV' && !e.repeat) {
        store.cycleViewMode();
        soundEngine.playUiClick();
        return;
      }

      if (code === 'KeyM' && !e.repeat) {
        store.toggleMute();
        const nextMuted = useGameStore.getState().muted;
        soundEngine.setMuted(nextMuted);
        if (!nextMuted) {
          soundEngine.playUiClick();
        }
        return;
      }

      keysDown.add(code);

      if (store.phase !== 'battle') return;

      if (code === 'Space' && !e.repeat) {
        queuedAttack = true;
      } else if ((code === 'ShiftLeft' || code === 'ShiftRight') && !e.repeat) {
        queuedDash = true;
      } else if ((code === 'KeyE' || code === 'KeyQ') && !e.repeat) {
        queuedSpecial = true;
      } else if (code === 'Digit1' && !e.repeat) {
        queuedPotion = 'flame_resistance_potion';
      } else if (code === 'Digit2' && !e.repeat) {
        queuedPotion = 'water_bottle';
      } else if (code === 'Digit3' && !e.repeat) {
        queuedPotion = 'gold_resistance_potion';
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
    };

    const onWindowBlur = () => {
      keysDown.clear();
      mouseAttackHeld = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (useGameStore.getState().phase !== 'battle') return;
      soundEngine.unlock();
      mouseAttackHeld = true;
      queuedAttack = true;
    };

    const onPointerUp = () => {
      mouseAttackHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // ── Pre-allocated Camera & Loop Vectors (Zero GC churn) ───────────────────
    const camPos = new THREE.Vector3(0, 4.2, 8.2);
    const camTargetPos = new THREE.Vector3(0, 4.2, 8.2);
    const lookPos = new THREE.Vector3(0, 1.35, 0);
    const lookTargetPos = new THREE.Vector3(0, 1.35, 0);
    const vfxOriginA = { x: 0, y: 0, z: 0 };
    const vfxOriginB = { x: 0, y: 0, z: 0 };
    const playerInput: PlayerInput = {
      moveX: 0,
      moveZ: 0,
      aimAngle: null,
      attack: false,
      dash: false,
      useSpecial: false,
      drinkPotion: null,
    };
    const activeProjIds = new Set<string>();
    const activeCastIds = new Set<string>();

    let showcaseYaw = 0.42;
    let shakeTrauma = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameCount = 0;
    let statsTimer = 0;
    let hudSyncTimer = 0;

    const triggerCombatEffects = (events: CombatEvent[], match: MatchState) => {
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.type === 'battle_start') {
          soundEngine.playBattleStart();
        } else if (ev.type === 'attack') {
          soundEngine.playWeaponAttack(ev.weaponId);
          if (ev.archetype === 'melee') {
            const attacker = match.fighters.find((f) => f.id === ev.attackerId);
            const tierHex = attacker
              ? hexStringToNumber(TIERS[attacker.weaponTier].material.emissiveHex)
              : 0xffffff;
            vfxOriginA.x = ev.x + Math.sin(ev.angle) * 1.1;
            vfxOriginA.y = 1.25;
            vfxOriginA.z = ev.z + Math.cos(ev.angle) * 1.1;
            vfx.spawnMeleeSlash(vfxOriginA, ev.angle, tierHex);
          }
        } else if (ev.type === 'hit') {
          const heavy =
            ev.weaponId === 'axe' ||
            ev.weaponId === 'grenade_launcher' ||
            ev.weaponId === 'trident';
          soundEngine.playHit(heavy);
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          vfx.spawnHitSparks(vfxOriginA, heavy ? 0xff7722 : 0xffe066);
          shakeTrauma = Math.min(1, shakeTrauma + (ev.targetId === 'player' ? 0.45 : 0.22));
        } else if (ev.type === 'dash') {
          soundEngine.playDash();
        } else if (ev.type === 'explosion') {
          soundEngine.playExplosion();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.25;
          vfxOriginA.z = ev.z;
          vfx.spawnExplosion(vfxOriginA, ev.radius);
          shakeTrauma = Math.min(1, shakeTrauma + 0.55);
        } else if (ev.type === 'special_telegraph') {
          if (ev.targetIds.includes('player') || ev.casterId === 'player') {
            soundEngine.playSpecialWarning();
          }
        } else if (ev.type === 'special_resolve') {
          soundEngine.playSpecialCast(ev.abilityId);
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.1;
          vfxOriginA.z = ev.z;
          if (ev.abilityId === 'lava_rise') {
            vfx.spawnLavaRise(vfxOriginA);
          } else if (ev.abilityId === 'air_burn') {
            vfx.spawnAirBurn(vfxOriginA);
          } else {
            const caster = match.fighters.find((f) => f.id === ev.casterId);
            vfxOriginB.x = caster ? caster.x : ev.x;
            vfxOriginB.y = 1.45;
            vfxOriginB.z = caster ? caster.z : ev.z - 6;
            vfxOriginA.y = 1.2;
            vfx.spawnGoldShot(vfxOriginB, vfxOriginA);
          }
          shakeTrauma = Math.min(1, shakeTrauma + 0.6);
        } else if (ev.type === 'potion_drink') {
          soundEngine.playPotionDrink();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.15;
          vfxOriginA.z = ev.z;
          vfx.spawnPotionBarrier(vfxOriginA, ev.potionId);
        } else if (ev.type === 'special_countered') {
          soundEngine.playPotionCounter();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.2;
          vfxOriginA.z = ev.z;
          vfx.spawnPotionBarrier(vfxOriginA, ev.potionId);
        } else if (ev.type === 'ko') {
          soundEngine.playKO();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.2;
          vfxOriginA.z = ev.z;
          vfx.spawnKoShockwave(vfxOriginA, 0xef4444);
          shakeTrauma = Math.min(1, shakeTrauma + 0.72);
        } else if (ev.type === 'match_end') {
          if (ev.outcome === 'victory') {
            soundEngine.playVictory();
          } else {
            soundEngine.playDefeat();
          }
        }
      }
    };

    const computeBattleCameraTargets = (match: MatchState, viewMode: ViewMode) => {
      const player = match.fighters.find((f) => f.isPlayer) ?? match.fighters[0];
      if (!player) return 45;

      // Find nearest alive opponent for smart framing
      let nearestEnemy: FighterState | null = null;
      let bestDistSq = Infinity;
      for (let i = 0; i < match.fighters.length; i++) {
        const f = match.fighters[i];
        if (!f.alive || f.teamId === player.teamId) continue;
        const dx = f.x - player.x;
        const dz = f.z - player.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearestEnemy = f;
        }
      }

      if (viewMode === '2.5d') {
        // True Smash Bros / Samurai Shodown side-on telephoto camera (+X looking toward -X)
        // Clamped strictly inside <= 20.5 so no Torii gate pillar ever blocks the lens!
        const midX = nearestEnemy ? (player.x + nearestEnemy.x) * 0.5 : player.x;
        const midZ = nearestEnemy ? (player.z + nearestEnemy.z) * 0.5 : player.z;
        const sep = nearestEnemy ? Math.sqrt(bestDistSq) : 8;
        const distX = Math.max(15, Math.min(20.5, 14 + sep * 0.65));
        const camX = Math.min(20.5, midX + distX);
        camTargetPos.set(camX, 4.1 + sep * 0.08, midZ);
        lookTargetPos.set(midX, 1.35, midZ);
        return 34;
      }

      if (viewMode === '2d') {
        // Crisp high-angle 2D arcade top-down arena view (pulled higher on portrait mobile)
        const isPortrait = camera.aspect < 0.78;
        const focusX = player.x * 0.45;
        const focusZ = player.z * 0.45 + (isPortrait ? -1.5 : 0);
        const camY = isPortrait ? 40 : 32;
        camTargetPos.set(focusX, camY, focusZ + 5.5);
        lookTargetPos.set(focusX, 0, focusZ);
        return 42;
      }

      // Default: '3d' — Heroic 3rd-person follow cam behind player (clamped inside Torii ring)
      const lookBiasX = nearestEnemy ? (nearestEnemy.x - player.x) * 0.16 : 0;
      const lookBiasZ = nearestEnemy ? (nearestEnemy.z - player.z) * 0.16 : 0;
      const desiredZ = player.z + 13.4;
      const clampedZ = Math.min(22.0, desiredZ);
      const liftY = desiredZ > 22.0 ? (desiredZ - 22.0) * 0.35 : 0;
      camTargetPos.set(player.x + lookBiasX * 0.35, 8.6 + liftY, clampedZ);
      lookTargetPos.set(player.x + lookBiasX, 1.35, player.z + lookBiasZ - 1.2);
      return 46;
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      elapsed += dt;

      const store = useGameStore.getState();
      const { phase, viewMode, showWireframe, cameraResetNonce, activeMatch, matchNonce } = store;

      // Sync wireframe toggle across arena & rigs
      if (showWireframe !== lastWireframe) {
        lastWireframe = showWireframe;
        arena.setWireframe(showWireframe);
        showcaseRig?.setWireframe(showWireframe);
        for (const rig of fighterRigs.values()) {
          rig.setWireframe(showWireframe);
        }
      }

      if (cameraResetNonce !== lastCameraResetNonce) {
        lastCameraResetNonce = cameraResetNonce;
        showcaseYaw = 0.42;
      }

      // Update grasslands swaying grass & motes
      arena.update(elapsed, dt);

      let targetFov = 45;

      if (phase === 'battle' && activeMatch) {
        showcaseGroup.visible = false;
        battleGroup.visible = true;

        if (matchNonce !== activeMatchNonce) {
          activeMatchNonce = matchNonce;
          rebuildBattleRigs(activeMatch, showWireframe);
        }

        // Gather combined keyboard + mouse + touch + HUD action inputs
        let mx = 0;
        let mz = 0;
        if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) mx -= 1;
        if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) mx += 1;
        if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) mz -= 1;
        if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) mz += 1;

        const touch = touchInputRef.current;
        if (Math.abs(touch.moveX) > 0.05 || Math.abs(touch.moveZ) > 0.05) {
          mx = touch.moveX;
          mz = touch.moveZ;
        }

        const hudQ = hudActionRef.current;

        // Camera-oriented movement mapping: in 2.5D (+X looking -X), D/Right -> -Z, A/Left -> +Z, W/Up -> -X, S/Down -> +X
        if (viewMode === '2.5d') {
          playerInput.moveX = mz;
          playerInput.moveZ = -mx;
        } else {
          playerInput.moveX = mx;
          playerInput.moveZ = mz;
        }
        playerInput.aimAngle = null;
        playerInput.attack =
          queuedAttack || mouseAttackHeld || touch.attackHeld || touch.attackQueued;
        playerInput.dash = queuedDash || touch.dashQueued;
        playerInput.useSpecial = queuedSpecial || touch.specialQueued || hudQ.specialQueued;
        playerInput.drinkPotion = queuedPotion ?? touch.potionQueued ?? hudQ.potionQueued;

        // Clear one-shot input latches
        queuedAttack = false;
        queuedDash = false;
        queuedSpecial = false;
        queuedPotion = null;
        touch.attackQueued = false;
        touch.dashQueued = false;
        touch.specialQueued = false;
        touch.potionQueued = null;
        hudQ.specialQueued = false;
        hudQ.potionQueued = null;

        // Step combat simulation
        const events = stepMatch(activeMatch, playerInput, dt);
        if (events.length > 0) {
          triggerCombatEffects(events, activeMatch);
          store.handleCombatEvents(events, activeMatch);
          hudSyncTimer = 0;
        } else {
          hudSyncTimer += dt;
          if (hudSyncTimer >= 0.05) {
            hudSyncTimer = 0;
            store.syncMatchHud(activeMatch);
          }
        }

        // Sync 3D Samurai rigs & ground indicators
        for (let i = 0; i < activeMatch.fighters.length; i++) {
          const f = activeMatch.fighters[i];
          const rig = fighterRigs.get(f.id);
          if (rig) {
            rig.root.position.set(f.x, 0, f.z);
            rig.root.rotation.y = f.facingAngle;

            // Punchy brief hit-flash scale pop & emissive boost
            const baseScale = f.isBoss ? 1.18 : f.positionRank === 'creator' ? 1.07 : 1.0;
            const baseEmissive =
              typeof rig.root.userData.baseEmissive === 'number'
                ? rig.root.userData.baseEmissive
                : 0.2;
            if (f.hitFlashTimer > 0) {
              const flashNorm = Math.min(1, f.hitFlashTimer / 0.18);
              rig.root.scale.setScalar(baseScale * (1 + flashNorm * 0.09));
              rig.materials.primary.emissiveIntensity = baseEmissive + flashNorm * 1.45;
            } else {
              rig.root.scale.setScalar(baseScale);
              rig.materials.primary.emissiveIntensity = baseEmissive;
            }

            const animState = mapFighterAnimState(f, activeMatch);
            const speedMag = Math.hypot(f.vx, f.vz) / 8;
            updateSamuraiAnimation(rig, { state: animState, speed: speedMag }, dt);
          }
          const ring = indicatorRings.get(f.id);
          if (ring) {
            ring.visible = f.alive;
            ring.position.set(f.x, 0.04, f.z);
            if (f.activeCounterPotion) {
              const pulse = 1.15 + Math.sin(elapsed * 16) * 0.12;
              ring.scale.setScalar(pulse);
            } else {
              ring.scale.setScalar(1);
            }
          }
        }

        // Sync 3D Projectiles
        activeProjIds.clear();
        for (let i = 0; i < activeMatch.projectiles.length; i++) {
          const p = activeMatch.projectiles[i];
          activeProjIds.add(p.id);
          let mesh = projectileMeshes.get(p.id);
          if (!mesh) {
            mesh = createProjectileMesh(p.weaponId, p.weaponTier);
            battleGroup.add(mesh.group);
            projectileMeshes.set(p.id, mesh);
          }
          mesh.group.position.set(p.x, p.y, p.z);
          if (mesh.spinAxis === 'y') {
            mesh.group.rotation.y += mesh.spinSpeed * dt;
          } else if (mesh.spinAxis === 'x') {
            mesh.group.rotation.x += mesh.spinSpeed * dt;
          } else {
            mesh.group.rotation.y = Math.atan2(p.vx, p.vz);
          }
        }
        for (const [id, mesh] of projectileMeshes.entries()) {
          if (!activeProjIds.has(id)) {
            battleGroup.remove(mesh.group);
            mesh.dispose();
            projectileMeshes.delete(id);
          }
        }

        // Sync Special Telegraph Warning Rings on the ground
        activeCastIds.clear();
        for (let i = 0; i < activeMatch.specialCasts.length; i++) {
          const cast = activeMatch.specialCasts[i];
          if (cast.resolved) continue;
          activeCastIds.add(cast.id);
          let tRing = telegraphRings.get(cast.id);
          if (!tRing) {
            const mat = new THREE.MeshBasicMaterial({
              color: getSpecialColorHex(cast.abilityId),
              transparent: true,
              opacity: 0.72,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            const mesh = new THREE.Mesh(sharedTelegraphGeo, mat);
            battleGroup.add(mesh);
            tRing = { mesh, mat };
            telegraphRings.set(cast.id, tRing);
          }
          const progress = Math.min(1, cast.elapsed / Math.max(cast.telegraphDuration, 0.1));
          const pulse = 1 + Math.sin(elapsed * 22) * 0.04;
          tRing.mesh.position.set(cast.targetX, 0.08, cast.targetZ);
          tRing.mesh.scale.setScalar(cast.radius * (0.45 + 0.55 * progress) * pulse);
          tRing.mat.opacity = 0.45 + 0.45 * Math.abs(Math.sin(elapsed * 14));
        }
        for (const [id, tRing] of telegraphRings.entries()) {
          if (!activeCastIds.has(id)) {
            battleGroup.remove(tRing.mesh);
            tRing.mat.dispose();
            telegraphRings.delete(id);
          }
        }

        targetFov = computeBattleCameraTargets(activeMatch, viewMode);
      } else {
        // Title / Armory Showcase Phase
        if (fighterRigs.size > 0) {
          clearBattleEntities();
          activeMatchNonce = -1;
        }
        battleGroup.visible = false;
        showcaseGroup.visible = true;

        const profile = store.getActiveProfile();
        ensureShowcaseRig(
          profile.equippedArmor,
          profile.equippedWeapon,
          profile.position,
          showWireframe,
        );

        if (showcaseRig) {
          showcaseRig.root.position.set(0, 0, 0);
          showcaseRig.root.rotation.y = 0;
          updateSamuraiAnimation(showcaseRig, 'idle', dt);
        }

        showcaseYaw += dt * 0.28;
        const isPortraitShowcase = camera.aspect < 0.78;
        if (viewMode === '2.5d') {
          camTargetPos.set(
            Math.sin(showcaseYaw * 0.35) * 1.4,
            isPortraitShowcase ? 1.85 : 2.0,
            isPortraitShowcase ? 10.6 : 9.2,
          );
          lookTargetPos.set(0, isPortraitShowcase ? -0.35 : 1.35, 0);
          targetFov = 32;
        } else if (viewMode === '2d') {
          camTargetPos.set(0, isPortraitShowcase ? 17.5 : 15.5, 4.2);
          lookTargetPos.set(0, isPortraitShowcase ? -0.35 : 0.8, 0);
          targetFov = 42;
        } else {
          const r = isPortraitShowcase ? 7.4 : 6.2;
          camTargetPos.set(
            Math.sin(showcaseYaw) * r,
            isPortraitShowcase ? 2.0 : 2.6,
            Math.cos(showcaseYaw) * r,
          );
          lookTargetPos.set(0, isPortraitShowcase ? -0.35 : 1.35, 0);
          targetFov = 44;
        }
      }

      // Update pooled 3D VFX
      vfx.update(dt);

      // Smooth camera interpolation + subtle hit-shake
      const camLerp = 1 - Math.exp(-8 * dt);
      camPos.lerp(camTargetPos, camLerp);
      lookPos.lerp(lookTargetPos, camLerp);

      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * camLerp;
        camera.updateProjectionMatrix();
      }

      if (shakeTrauma > 0.001) {
        const shake = shakeTrauma * shakeTrauma * 0.42;
        camera.position.set(
          camPos.x + Math.sin(elapsed * 57) * shake,
          camPos.y + Math.cos(elapsed * 63) * shake * 0.7,
          camPos.z + Math.sin(elapsed * 49) * shake,
        );
        shakeTrauma = Math.max(0, shakeTrauma - dt * 2.6);
      } else {
        camera.position.copy(camPos);
      }
      camera.lookAt(lookPos);

      renderer.render(scene, camera);

      frameCount++;
      statsTimer += dt;
      if (statsTimer >= 0.5) {
        const fps = Math.round(frameCount / statsTimer);
        useGameStore.getState().setTelemetry({
          fps,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        });
        frameCount = 0;
        statsTimer = 0;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);

      clearBattleEntities();
      if (showcaseRig) {
        showcaseGroup.remove(showcaseRig.root);
        showcaseRig.dispose();
        showcaseRig = null;
      }
      sharedIndicatorGeo.dispose();
      sharedTelegraphGeo.dispose();
      vfx.dispose();
      arena.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [touchInputRef, hudActionRef]);

  return (
    <div
      ref={containerRef}
      data-testid="scene-viewport"
      className="fixed inset-0 h-full w-full overflow-hidden"
    />
  );
}
