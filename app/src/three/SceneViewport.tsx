import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { hapticsEngine } from '../audio/hapticsEngine';
import { musicEngine } from '../audio/musicEngine';
import { soundEngine } from '../audio/soundEngine';
import type { InterplayCallout } from '../components/BattleHud';
import type { TouchInputState } from '../components/TouchControls';
import { TIERS, WEAPONS } from '../game/catalog';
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
import { createGrasslandsArena, type ArenaAtmosphere } from './models/grasslandsArena';
import {
  createSamuraiRig,
  sampleWeaponBladeWorld,
  updateSamuraiAnimation,
  type SamuraiAnimState,
  type SamuraiRig,
} from './models/samuraiRig';
import {
  createProjectileMesh,
  createWindBlastGroup,
  type ProjectileModel,
} from './models/weapons3D';
import { WoodblockInkPostShader } from './shaders/aaaShaders';
import {
  createCombatVfx,
  createFireballGroup,
  createLightningBoltGroup,
  createLightningShurikenGroup,
  type BossRingVisual,
  type HazardZoneVisual,
} from './vfx/combatVfx';
import { createWeatherSystem, LIGHTING_PRESETS, type WeatherMood } from './weather/weatherSystem';

export interface HudActionQueue {
  specialQueued: boolean;
  stormQueued?: boolean;
  smokeBombQueued?: boolean;
  potionQueued: PotionId | null;
}

export interface SceneViewportProps {
  touchInputRef: React.MutableRefObject<TouchInputState>;
  hudActionRef: React.MutableRefObject<HudActionQueue>;
  paused?: boolean;
  onTogglePause?: () => void;
  onInterplayCallout?: (callout: InterplayCallout) => void;
}

interface TelegraphRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

interface FloatingPopupSlot {
  active: boolean;
  age: number;
  duration: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  baseScale: number;
}

const MAX_EDGE_INDICATORS = 8;
const MAX_FLOATING_POPUPS = 12;
const RIVAL_TRIM_PALETTE = [0xdc2626, 0x2563eb, 0xd97706, 0x9333ea, 0xe11d48, 0x0891b2];

interface MoodLightingPalette {
  sky: THREE.Color;
  fog: THREE.Color;
  fogDensity: number;
  sun: THREE.Color;
  sunIntensity: number;
  sunPos: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rim: THREE.Color;
  rimIntensity: number;
  rimPos: THREE.Vector3;
  environmentIntensity: number;
  toneMappingExposure: number;
}

function buildMoodPalette(mood: WeatherMood): MoodLightingPalette {
  const p = LIGHTING_PRESETS[mood];
  return {
    sky: new THREE.Color(p.skyHex),
    fog: new THREE.Color(p.fogHex),
    fogDensity: p.fogDensity,
    sun: new THREE.Color(p.sunHex),
    sunIntensity: p.sunIntensity,
    sunPos: new THREE.Vector3(p.sunPos[0], p.sunPos[1], p.sunPos[2]),
    hemiSky: new THREE.Color(p.hemiSkyHex),
    hemiGround: new THREE.Color(p.hemiGroundHex),
    hemiIntensity: p.hemiIntensity,
    rim: new THREE.Color(p.rimHex),
    rimIntensity: p.rimIntensity,
    rimPos: new THREE.Vector3(p.rimPos[0], p.rimPos[1], p.rimPos[2]),
    environmentIntensity: p.environmentIntensity,
    toneMappingExposure: p.toneMappingExposure,
  };
}

const WARM_TINT_PALETTES: Record<ArenaAtmosphere, THREE.Color> = {
  day: new THREE.Color(0xfff4e0),
  sunset: new THREE.Color(0xffd2a6),
  twilight: new THREE.Color(0xc8d8ff),
  shadow_king: new THREE.Color(0xffb0a8),
  dungeon: new THREE.Color(0xd8e4f5),
};

const BLOOM_BY_MOOD: Record<ArenaAtmosphere, number> = {
  day: 0.22,
  sunset: 0.28,
  twilight: 0.26,
  shadow_king: 0.32,
  dungeon: 0.28,
};

// Curated Ukiyo-e Woodblock × Lighting Director Presets (pre-allocated — zero per-frame allocations)
const MOOD_PALETTES: Record<ArenaAtmosphere, MoodLightingPalette> = {
  day: buildMoodPalette('day'),
  sunset: buildMoodPalette('sunset'),
  twilight: buildMoodPalette('twilight'),
  shadow_king: buildMoodPalette('shadow_king'),
  dungeon: buildMoodPalette('dungeon'),
};

function isBossMode(mode: string): boolean {
  return (
    mode === 'shadow_king' ||
    mode === 'shadow_warlord' ||
    mode === 'shadow_storm' ||
    mode === 'shadow_inferno' ||
    mode === 'shadow_gale'
  );
}

function modeToAtmosphere(mode: string): ArenaAtmosphere {
  if (mode === 'ffa') return 'sunset';
  if (mode === 'tournament') return 'twilight';
  if (mode === 'dungeon') return 'dungeon';
  if (isBossMode(mode)) return 'shadow_king';
  return 'day';
}

function hexStringToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

function fighterKoVariant(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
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
    case 'guard':
      return 'guard';
    case 'parry_flash':
      return 'parry_flash';
    case 'parry_riposte':
      return 'riposte';
    case 'heavy_windup':
      return 'heavy_windup';
    case 'heavy_attack':
      return 'melee_cleave';
    case 'dash':
      return 'dash';
    case 'dash_strike':
      return 'melee_thrust';
    case 'jump':
      return 'jump';
    case 'drinking_potion':
      return 'drinking_potion';
    case 'staggered':
    case 'guard_broken':
      return 'stagger';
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

export function SceneViewport({
  touchInputRef,
  hudActionRef,
  paused = false,
  onTogglePause,
  onInterplayCallout,
}: SceneViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const indicatorElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const popupElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const impactFlashRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onTogglePauseRef = useRef(onTogglePause);
  onTogglePauseRef.current = onTogglePause;
  const onInterplayCalloutRef = useRef(onInterplayCallout);
  onInterplayCalloutRef.current = onInterplayCallout;

  const muted = useGameStore((s) => s.muted);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);

  useEffect(() => {
    soundEngine.setMuted(muted);
    musicEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    hapticsEngine.setEnabled(hapticsEnabled && !reducedMotion);
  }, [hapticsEnabled, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Scene, Camera, Renderer ───────────────────────────────────────────────
    const scene = new THREE.Scene();
    const bgColor = MOOD_PALETTES.day.sky.clone();
    const fogColor = MOOD_PALETTES.day.fog.clone();
    scene.background = bgColor;
    const fog = new THREE.FogExp2(fogColor.getHex(), 0.0072);
    scene.fog = fog;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const aspect0 = width / height;
    const camera = new THREE.PerspectiveCamera(45, aspect0, 0.1, 180);
    // Dedicated True Orthographic Camera for unmistakable 2.5D side-scroller / Smash Bros projection
    const orthoCam = new THREE.OrthographicCamera(
      -5 * aspect0,
      5 * aspect0,
      5,
      -5,
      0.1,
      180,
    );
    let activeCam: THREE.Camera = camera;
    let orthoHalfH = 4.6;
    let targetOrthoHalfH = 4.6;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // ── Maxime Heckel / Okami Woodblock Ink-Edge & Washi Paper Post-Processing ──
    const dpr0 = Math.min(window.devicePixelRatio || 1, 2);
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr0);
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    const inkPass = new ShaderPass(WoodblockInkPostShader);
    inkPass.uniforms.uResolution.value.set(width * dpr0, height * dpr0);
    // Phase A: Zero black outline lines around 3D models — silky painterly washi texture + warm cinematic bloom lift
    inkPass.uniforms.uEdgeStrength.value = 0.0;
    inkPass.uniforms.uPaperStrength.value = 0.038;
    inkPass.uniforms.uVignetteStrength.value = 0.20;
    inkPass.uniforms.uBloomStrength.value = BLOOM_BY_MOOD.day;
    (inkPass.uniforms.uWarmTint.value as THREE.Color).copy(WARM_TINT_PALETTES.day);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(inkPass);
    composer.addPass(outputPass);

    // PMREM environment for metallic armor/weapons (dispose RoomEnvironment immediately after baking)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();

    // ── Golden-Hour Lighting Rig (Zero per-entity PointLights) ────────────────
    const hemiLight = new THREE.HemisphereLight(
      MOOD_PALETTES.day.hemiSky.getHex(),
      MOOD_PALETTES.day.hemiGround.getHex(),
      MOOD_PALETTES.day.hemiIntensity,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      MOOD_PALETTES.day.sun.getHex(),
      MOOD_PALETTES.day.sunIntensity,
    );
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

    // ── Flat Grasslands Arena, Combat VFX & Dynamic Weather ───────────────────
    const arena = createGrasslandsArena();
    scene.add(arena.group);

    const vfx = createCombatVfx(scene);
    const weather = createWeatherSystem(scene);
    const baseBgColor = MOOD_PALETTES.day.sky.clone();
    const baseFogColor = MOOD_PALETTES.day.fog.clone();
    const lightningColorTmp = new THREE.Color();
    let baseHemiIntensity = MOOD_PALETTES.day.hemiIntensity;
    let baseRimIntensity = MOOD_PALETTES.day.rimIntensity;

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

    // Desktop mouse ground aim reticle + explosive blast preview ring
    const aimGroup = new THREE.Group();
    aimGroup.visible = false;
    const aimOuterGeo = new THREE.RingGeometry(0.45, 0.62, 24);
    aimOuterGeo.rotateX(-Math.PI / 2);
    const aimOuterMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const aimOuterMesh = new THREE.Mesh(aimOuterGeo, aimOuterMat);
    aimGroup.add(aimOuterMesh);

    const aimBlastGeo = new THREE.RingGeometry(0.92, 1.0, 32);
    aimBlastGeo.rotateX(-Math.PI / 2);
    const aimBlastMat = new THREE.MeshBasicMaterial({
      color: 0xff6b2b,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const aimBlastMesh = new THREE.Mesh(aimBlastGeo, aimBlastMat);
    aimBlastMesh.visible = false;
    aimGroup.add(aimBlastMesh);
    battleGroup.add(aimGroup);

    const hideAllEdgeIndicators = () => {
      for (let i = 0; i < MAX_EDGE_INDICATORS; i++) {
        const el = indicatorElsRef.current[i];
        if (el) el.style.display = 'none';
      }
    };

    // Pre-allocated 12-slot zero-re-render 3D-projected floating combat popups
    const popupSlots: FloatingPopupSlot[] = Array.from({ length: MAX_FLOATING_POPUPS }, () => ({
      active: false,
      age: 0,
      duration: 0.78,
      worldX: 0,
      worldY: 1.85,
      worldZ: 0,
      baseScale: 1,
    }));

    const clearAllPopups = () => {
      for (let i = 0; i < MAX_FLOATING_POPUPS; i++) {
        popupSlots[i].active = false;
        const el = popupElsRef.current[i];
        if (el) el.style.display = 'none';
      }
    };

    const spawnPopup = (
      x: number,
      y: number,
      z: number,
      text: string,
      color: string,
      borderColor: string,
      baseScale = 1.0,
      duration = 0.78,
    ) => {
      let chosen = 0;
      let oldestAge = -1;
      for (let i = 0; i < MAX_FLOATING_POPUPS; i++) {
        if (!popupSlots[i].active) {
          chosen = i;
          break;
        }
        if (popupSlots[i].age > oldestAge) {
          oldestAge = popupSlots[i].age;
          chosen = i;
        }
      }
      const slot = popupSlots[chosen];
      slot.active = true;
      slot.age = 0;
      slot.duration = duration;
      slot.worldX = x + ((chosen % 3) - 1) * 0.28;
      slot.worldY = y;
      slot.worldZ = z;
      slot.baseScale = baseScale;
      const el = popupElsRef.current[chosen];
      if (el) {
        el.textContent = text;
        el.style.color = color;
        el.style.borderColor = borderColor;
        el.style.opacity = '1';
        el.style.display = 'inline-flex';
      }
    };

    const updateFloatingPopups = (dt: number, reduced: boolean) => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;

      for (let i = 0; i < MAX_FLOATING_POPUPS; i++) {
        const slot = popupSlots[i];
        if (!slot.active) continue;
        slot.age += dt;
        const el = popupElsRef.current[i];
        if (slot.age >= slot.duration || !el) {
          slot.active = false;
          if (el) el.style.display = 'none';
          continue;
        }

        const t = slot.age / slot.duration;
        const riseY = reduced ? 0.35 : 0.95 * (1 - (1 - t) * (1 - t));
        projVec.set(slot.worldX, slot.worldY + riseY, slot.worldZ).project(activeCam);
        if (projVec.z > 1) {
          el.style.display = 'none';
          continue;
        }

        const px = (projVec.x * 0.5 + 0.5) * w;
        const py = (-projVec.y * 0.5 + 0.5) * h;
        const popScale = reduced
          ? slot.baseScale
          : t < 0.16
            ? slot.baseScale * (0.72 + (t / 0.16) * 0.44)
            : slot.baseScale * (1.16 - Math.min(1, (t - 0.16) / 0.25) * 0.16);
        const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;

        el.style.display = 'inline-flex';
        el.style.opacity = alpha.toFixed(2);
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${popScale.toFixed(2)})`;
      }
    };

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

      aimGroup.visible = false;
      hideAllEdgeIndicators();
      clearAllPopups();
      vfx.clear();
    };

    let activeMatchNonce = -1;
    let lastWireframe = useGameStore.getState().showWireframe;
    let lastCameraResetNonce = useGameStore.getState().cameraResetNonce;
    let lastAtmosphere: ArenaAtmosphere = 'day';

    const rebuildBattleRigs = (match: MatchState, wireframe: boolean) => {
      clearBattleEntities();
      let enemyIdx = 0;
      for (const f of match.fighters) {
        const rig = createSamuraiRig(
          f.armorTier,
          f.weaponId,
          f.positionRank,
          f.secondaryWeaponId,
        );
        const scale = f.isBoss
          ? 1.35
          : f.positionRank === 'admin'
            ? 1.12
            : f.positionRank === 'creator'
              ? 1.08
              : 1.0;
        rig.root.scale.setScalar(scale);
        rig.root.userData.baseEmissive = rig.materials.primary.emissiveIntensity;
        rig.root.userData.baseBladeEmissive = rig.materials.blade.emissiveIntensity;
        rig.root.position.set(f.x, 0, f.z);
        rig.root.rotation.y = f.facingAngle;
        if (f.isPlayer) {
          rig.setRoleVisual('player');
        } else if (f.isAllyAcer) {
          rig.setRoleVisual('ally');
        } else if (f.isBoss) {
          rig.setRoleVisual('boss');
        } else {
          const trimHex = RIVAL_TRIM_PALETTE[enemyIdx % RIVAL_TRIM_PALETTE.length];
          enemyIdx += 1;
          rig.setRoleVisual('enemy', trimHex);
        }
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
          opacity: f.isPlayer ? 0.68 : f.isBoss ? 0.6 : 0.44,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(sharedIndicatorGeo, ringMat);
        ringMesh.position.set(f.x, 0.04, f.z);
        if (f.isBoss) ringMesh.scale.setScalar(1.35);
        battleGroup.add(ringMesh);
        indicatorRings.set(f.id, ringMesh);
      }
    };

    // ── Input State (Zero per-frame allocations) ──────────────────────────────
    const keysDown = new Set<string>();
    let mouseAttackHeld = false;
    let rmbGuardHeld = false;
    let wasHoldingAttack = false;
    let attackHoldDuration = 0;
    let heavyTriggeredFromHold = false;
    let queuedAttack = false;
    let queuedHeavy = false;
    let queuedDash = false;
    let queuedSpecial = false;
    let queuedStorm = false;
    let queuedSmokeBomb = false;
    let queuedPotion: PotionId | null = null;
    let calloutSeq = 1;

    // Mouse ground aiming & canvas touch pinch-zoom / showcase orbit state
    const pointerNdc = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const aimWorld = new THREE.Vector3();
    let pointerAimActive = false;

    const activeCanvasPointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;
    let showcaseDragging = false;
    let lastDragX = 0;
    let showcaseZoom = 1.0; // clamped [0.62, 1.55]
    let battleZoom = 1.0; // clamped [0.70, 1.45]

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      const code = e.code;
      const key = e.key;
      const store = useGameStore.getState();

      if (code === 'Escape' && !e.repeat) {
        // ArmoryShopModal & BattleHud handle Escape directly; keep onTogglePause fallback if provided
        if (store.phase === 'battle' && onTogglePauseRef.current) {
          onTogglePauseRef.current();
        }
        return;
      }

      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        if (store.phase === 'battle') {
          e.preventDefault();
        }
      }

      if (code === 'KeyV' && !e.repeat) {
        store.cycleViewMode();
        soundEngine.playUiClick();
        return;
      }

      if (code === 'KeyM' && !e.repeat) {
        store.toggleMute();
        const nextMuted = useGameStore.getState().muted;
        soundEngine.setMuted(nextMuted);
        musicEngine.setMuted(nextMuted);
        return;
      }

      keysDown.add(code);

      if (store.phase !== 'battle' || pausedRef.current || store.paused) return;

      if (code === 'KeyR' && !e.repeat) {
        queuedHeavy = true;
      } else if ((code === 'ShiftLeft' || code === 'ShiftRight') && !e.repeat) {
        queuedDash = true;
      } else if ((code === 'KeyE' || key === 'e' || key === 'E') && !e.repeat) {
        queuedSpecial = true;
      } else if ((code === 'KeyQ' || key === 'q' || key === 'Q') && !e.repeat) {
        queuedStorm = true;
      } else if ((code === 'KeyC' || key === 'c' || key === 'C') && !e.repeat) {
        queuedSmokeBomb = true;
      } else if ((code === 'Digit1' || key === '1') && !e.repeat) {
        queuedPotion = 'flame_resistance_potion';
      } else if ((code === 'Digit2' || key === '2') && !e.repeat) {
        queuedPotion = 'water_bottle';
      } else if ((code === 'Digit3' || key === '3') && !e.repeat) {
        queuedPotion = 'gold_resistance_potion';
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && keysDown.has('Space')) {
        if (!heavyTriggeredFromHold && useGameStore.getState().phase === 'battle') {
          queuedAttack = true;
        }
      }
      keysDown.delete(e.code);
    };

    const onWindowBlur = () => {
      keysDown.clear();
      mouseAttackHeld = false;
      rmbGuardHeld = false;
      wasHoldingAttack = false;
      attackHoldDuration = 0;
      heavyTriggeredFromHold = false;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (useGameStore.getState().phase === 'battle') {
        e.preventDefault();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          pointerAimActive = true;
        }
      }

      const tracked = activeCanvasPointers.get(e.pointerId);
      if (!tracked) return;
      tracked.x = e.clientX;
      tracked.y = e.clientY;

      if (activeCanvasPointers.size >= 2) {
        // Two-finger pinch-to-zoom ONLY in Title/Armory showcase (NEVER zoom during battle multi-touch!)
        const phase = useGameStore.getState().phase;
        if (phase !== 'battle') {
          const pts = Array.from(activeCanvasPointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (lastPinchDist > 10 && dist > 10) {
            const ratio = lastPinchDist / dist;
            showcaseZoom = Math.max(0.62, Math.min(1.55, showcaseZoom * ratio));
          }
          lastPinchDist = dist;
        } else {
          lastPinchDist = 0;
        }
        showcaseDragging = false;
      } else if (showcaseDragging && useGameStore.getState().phase !== 'battle') {
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        showcaseYaw -= dx * 0.009;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const store = useGameStore.getState();
      if (store.phase !== 'battle') {
        activeCanvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeCanvasPointers.size >= 2) {
          const pts = Array.from(activeCanvasPointers.values());
          lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          showcaseDragging = false;
          mouseAttackHeld = false;
          return;
        }
        showcaseDragging = true;
        lastDragX = e.clientX;
        return;
      }

      // In battle: never treat multi-touch on canvas as pinch-zoom!
      if (e.pointerType === 'mouse' && e.button === 2) {
        if (!pausedRef.current && !store.paused) {
          soundEngine.unlock();
          rmbGuardHeld = true;
        }
        return;
      }

      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (pausedRef.current || store.paused) return;
      soundEngine.unlock();
      if (e.pointerType === 'mouse') {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          pointerAimActive = true;
        }
        // Hold-to-Heavy: do NOT fire light attack on frame-0 down; fire on <220ms release or >=220ms hold!
        mouseAttackHeld = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 2) {
        rmbGuardHeld = false;
      }
      if (e.pointerType === 'mouse' && e.button === 0 && mouseAttackHeld) {
        if (!heavyTriggeredFromHold && useGameStore.getState().phase === 'battle') {
          queuedAttack = true;
        }
        mouseAttackHeld = false;
      }
      activeCanvasPointers.delete(e.pointerId);
      if (activeCanvasPointers.size < 2) {
        lastPinchDist = 0;
      }
      if (activeCanvasPointers.size === 0) {
        showcaseDragging = false;
        mouseAttackHeld = false;
        rmbGuardHeld = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      // Only zoom when wheel fires directly on the WebGL canvas in Title/Armory showcase
      if (useGameStore.getState().phase === 'battle') return;
      e.preventDefault();
      const delta = 1 + Math.max(-0.25, Math.min(0.25, e.deltaY * 0.0012));
      showcaseZoom = Math.max(0.62, Math.min(1.55, showcaseZoom * delta));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const asp = w / h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      orthoCam.left = -orthoHalfH * asp;
      orthoCam.right = orthoHalfH * asp;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      inkPass.uniforms.uResolution.value.set(w * dpr, h * dpr);
    });
    resizeObserver.observe(container);

    // ── Pre-allocated Camera & Loop Vectors (Zero GC churn) ───────────────────
    const camPos = new THREE.Vector3(0, 4.2, 8.2);
    const camTargetPos = new THREE.Vector3(0, 4.2, 8.2);
    const lookPos = new THREE.Vector3(0, 1.35, 0);
    const lookTargetPos = new THREE.Vector3(0, 1.35, 0);
    const projVec = new THREE.Vector3();
    const bladeBase = new THREE.Vector3();
    const bladeTip = new THREE.Vector3();
    const vfxOriginA = { x: 0, y: 0, z: 0 };
    const vfxOriginB = { x: 0, y: 0, z: 0 };
    const playerInput: PlayerInput = {
      moveX: 0,
      moveZ: 0,
      aimAngle: null,
      aimX: null,
      aimZ: null,
      attack: false,
      heavyAttack: false,
      guard: false,
      dash: false,
      useSpecial: false,
      drinkPotion: null,
    };
    const activeProjIds = new Set<string>();
    const activeCastIds = new Set<string>();

    let showcaseYaw = 0.42;
    let lastPreviewNonce = useGameStore.getState().armoryPreviewEvent?.nonce ?? 0;
    let showcaseAnimKind: 'idle' | 'weapon_flourish' | 'armor_equip' | 'special_preview' = 'idle';
    let showcaseAnimTimer = 0;
    let showcaseAnimDuration = 0.7;
    let showcaseSpecialAbility: SpecialAbilityId = 'lava_rise';
    let victoryOrbitAngle = 0.35;
    let bossIntroRoared = false;
    let victoryCelebrated = false;
    let shakeTrauma = 0;
    let cameraPunch = 0;
    let postImpactFlash = 0;
    let impactFlashAlpha = 0;
    let impactFlashColor = 'rgba(220, 38, 38, 0.48)';
    let lastHitPulseTimer = 0;

    const triggerImpactFlash = (rgba: string, intensity: number) => {
      if (useGameStore.getState().reducedMotion) return;
      impactFlashColor = rgba;
      impactFlashAlpha = Math.max(impactFlashAlpha, Math.min(1, intensity));
      const el = impactFlashRef.current;
      if (el) {
        el.style.boxShadow = `inset 0 0 85px 18px ${impactFlashColor}`;
        el.style.opacity = impactFlashAlpha.toFixed(2);
      }
    };
    let footstepTimer = 0;
    let skidDustTimer = 0;
    let fuseTickTimer = 0;
    let emberTrailTimer = 0;
    let vortexSwirlTimer = 0;
    // Zero-allocation scratch pools for Phase 2 hazardZones & bossRings
    const EMPTY_HAZARDS: readonly HazardZoneVisual[] = [];
    const EMPTY_BOSS_RINGS: readonly BossRingVisual[] = [];
    const hazardScratchSlots: HazardZoneVisual[] = [
      { x: 0, z: 0, radius: 1, remaining: 0, duration: 1 },
      { x: 0, z: 0, radius: 1, remaining: 0, duration: 1 },
      { x: 0, z: 0, radius: 1, remaining: 0, duration: 1 },
      { x: 0, z: 0, radius: 1, remaining: 0, duration: 1 },
    ];
    const hazardScratchView: HazardZoneVisual[] = [];
    const bossRingScratchSlots: BossRingVisual[] = [
      { x: 0, z: 0, currentRadius: 0, maxRadius: 16 },
      { x: 0, z: 0, currentRadius: 0, maxRadius: 16 },
      { x: 0, z: 0, currentRadius: 0, maxRadius: 16 },
      { x: 0, z: 0, currentRadius: 0, maxRadius: 16 },
    ];
    const bossRingScratchView: BossRingVisual[] = [];
    let koThudTimer = -1;
    let koThudX = 0;
    let koThudZ = 0;
    let koEmberTimer = 0;
    let lastStormFeedbackTime = -1;
    const koMidVec = new THREE.Vector3();
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameCount = 0;
    let statsTimer = 0;
    let hudSyncTimer = 0;

    const triggerCombatEffects = (events: CombatEvent[], match: MatchState) => {
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        if (ev.type === 'countdown_tick') {
          soundEngine.playCountdownTick(ev.value);
        } else if (ev.type === 'battle_start') {
          soundEngine.playCountdownTick(0);
          soundEngine.playBladeUnsheathe();
        } else if (ev.type === 'action_feedback') {
          if (ev.kind === 'sparring_reset') {
            soundEngine.playSpiritOrbSpawn();
            const p = match.fighters.find((f) => f.isPlayer);
            if (p) {
              spawnPopup(p.x, 2.25, p.z, 'SPARRING RESET!', '#7dd3fc', '#0ea5e9', 1.18, 0.9);
            }
          } else if (ev.fighterId === 'player') {
            soundEngine.playDenied();
          }
        } else if (ev.type === 'attack') {
          soundEngine.playWeaponAttack(ev.weaponId, ev.comboStep, ev.flowCount);
          if (ev.weaponId === 'shurikens') {
            soundEngine.playArmorLightning();
            vfx.spawnArmorLightningCast(ev.x, ev.z, ev.angle, '#ffd700');
          }
          if (ev.archetype === 'melee') {
            const attacker = match.fighters.find((f) => f.id === ev.attackerId);
            const isFinisher = ev.comboStep >= 2 || ev.attackKind === 'heavy';
            const tierHex = isFinisher
              ? 0xff5a2c
              : attacker
                ? hexStringToNumber(TIERS[attacker.weaponTier].material.emissiveHex)
                : 0xffffff;
            const slashScale =
              ev.attackKind === 'heavy'
                ? 1.72
                : ev.comboStep >= 2
                  ? 1.62
                  : ev.comboStep === 1
                    ? 1.28
                    : 1.05;
            vfxOriginA.x = ev.x + Math.sin(ev.angle) * 0.45;
            vfxOriginA.y = 1.25;
            vfxOriginA.z = ev.z + Math.cos(ev.angle) * 0.45;
            vfx.spawnMeleeSlash(vfxOriginA, ev.angle, tierHex, slashScale, ev.comboStep);
          }
        } else if (ev.type === 'dash_strike') {
          soundEngine.playDashStrike();
          if (ev.attackerId === 'player') {
            hapticsEngine.dashStrike();
          }
          vfxOriginA.x = ev.x + Math.sin(ev.angle) * 0.55;
          vfxOriginA.y = 1.25;
          vfxOriginA.z = ev.z + Math.cos(ev.angle) * 0.55;
          vfx.spawnMeleeSlash(vfxOriginA, ev.angle, 0x38bdf8, 1.48, 2);
        } else if (ev.type === 'parry_riposte') {
          soundEngine.playParryRiposte();
          if (ev.attackerId === 'player' || ev.targetId === 'player') {
            hapticsEngine.parryRiposte();
            cameraPunch = 1.0;
            triggerImpactFlash('rgba(250, 204, 21, 0.55)', 0.95);
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          vfx.spawnAnimeCrossFlash(vfxOriginA, 0xffd700, 1.55);
          vfx.spawnBloodSplatter(vfxOriginA, true);
          spawnPopup(ev.x, 2.05, ev.z, 'RIPOSTE!', '#fef08a', '#eab308', 1.26, 0.9);
          postImpactFlash = Math.max(postImpactFlash, 0.95);
          shakeTrauma = Math.min(1, shakeTrauma + 0.62);
        } else if (ev.type === 'hit') {
          const attacker = match.fighters.find((f) => f.id === ev.attackerId);
          const target = match.fighters.find((f) => f.id === ev.targetId);
          const isFinisherHit = attacker?.comboStep === 2;
          const heavy =
            ev.weaponId === 'axe' ||
            ev.weaponId === 'grenade_launcher' ||
            ev.weaponId === 'trident' ||
            attacker?.action === 'heavy_attack' ||
            attacker?.action === 'parry_riposte';
          soundEngine.playHit(heavy || isFinisherHit, attacker?.comboStep, attacker?.flowCount);
          soundEngine.playArmorImpact(target?.armorTier, heavy || isFinisherHit);
          if (ev.attackerId === 'player' || ev.targetId === 'player') {
            if (ev.attackerId === 'player' && !heavy && attacker) {
              hapticsEngine.comboStrike(attacker.comboStep, ev.weaponId);
            } else if (heavy) {
              hapticsEngine.heavyHit();
            } else {
              hapticsEngine.lightHit();
            }
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          let hitDirX = 0;
          let hitDirZ = 0;
          if (attacker && target) {
            const dx = target.x - attacker.x;
            const dz = target.z - attacker.z;
            const dLen = Math.hypot(dx, dz);
            if (dLen > 0.01) {
              hitDirX = dx / dLen;
              hitDirZ = dz / dLen;
            }
          }
          vfx.spawnHitSparks(vfxOriginA, heavy || isFinisherHit ? 0xff7722 : 0xffe066);
          vfx.spawnBloodSplatter(vfxOriginA, heavy || isFinisherHit, hitDirX, hitDirZ);
          vfxOriginB.x = ev.x + hitDirX * 0.45;
          vfxOriginB.y = 0;
          vfxOriginB.z = ev.z + hitDirZ * 0.45;
          vfx.spawnGroundDecal(vfxOriginB, 'blood_splat', heavy || isFinisherHit ? 1.35 : 0.85);
          if (ev.weaponId === 'shurikens') {
            vfx.spawnArmorLightningImpact(ev.x, ev.z, '#ffd700');
          }
          if (isFinisherHit && !heavy) {
            vfx.spawnAnimeCrossFlash(vfxOriginA, 0xff4d3b, 1.45);
            spawnPopup(ev.x, 1.98, ev.z, 'FINISHER!', '#fde047', '#f59e0b', 1.22, 0.88);
            if (ev.attackerId === 'player') {
              cameraPunch = Math.max(cameraPunch, 0.62);
            }
          } else if (heavy) {
            vfx.spawnAnimeCrossFlash(vfxOriginA, 0xff6b1a, 1.5);
            spawnPopup(ev.x, 1.95, ev.z, 'CRUSH!', '#fdba74', '#ea580c', 1.2, 0.82);
            if (ev.attackerId === 'player') {
              cameraPunch = Math.max(cameraPunch, 0.82);
            }
          } else {
            const hitColor = ev.targetId === 'player' ? '#fca5a5' : '#ffffff';
            const hitBorder = ev.targetId === 'player' ? '#ef4444' : 'rgba(255,255,255,0.45)';
            spawnPopup(ev.x, 1.85, ev.z, '-1 HIT', hitColor, hitBorder, 1.0, 0.72);
          }
          if (ev.targetId === 'player') {
            triggerImpactFlash('rgba(220, 38, 38, 0.6)', heavy ? 0.95 : 0.7);
          }
          if (heavy || isFinisherHit) {
            vfxOriginA.y = 0.03;
            vfx.spawnGroundDecal(vfxOriginA, 'crack', heavy ? 1.45 : 1.15);
            arena.addBlastImpulse(ev.x, ev.z, 5.8, 1.35);
          }
          shakeTrauma = Math.min(
            1,
            shakeTrauma + (ev.targetId === 'player' ? 0.52 : heavy || isFinisherHit ? 0.42 : 0.28),
          );
        } else if (ev.type === 'projectile_bounce') {
          if (ev.weaponId === 'grenade' || ev.weaponId === 'grenade_launcher') {
            soundEngine.playGrenadeBounce();
          } else {
            soundEngine.playGuardBlock();
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.25;
          vfxOriginA.z = ev.z;
          vfx.spawnHitSparks(vfxOriginA, ev.weaponId === 'shurikens' ? 0xfef08a : 0xff8c42);
          vfxOriginA.y = 0.05;
          vfx.spawnDustPuffs(vfxOriginA, 4);
        } else if (ev.type === 'weapon_special_proc') {
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.25;
          vfxOriginA.z = ev.z;
          if (ev.kind === 'shadow_step') {
            soundEngine.playDashStrike();
            vfxOriginA.y = 0.05;
            vfx.spawnDashAfterimage(vfxOriginA, 0, 0x38bdf8);
          } else if (ev.kind === 'tipper') {
            vfx.spawnAnimeCrossFlash(vfxOriginA, 0x38bdf8, 1.05);
            spawnPopup(ev.x, 2.1, ev.z, 'TIPPER!', '#67e8f9', '#06b6d4', 1.12, 0.82);
          } else if (ev.kind === 'poise') {
            soundEngine.playGuardBlock();
            vfx.spawnGuardBlock(vfxOriginA);
            spawnPopup(ev.x, 2.0, ev.z, 'POISE!', '#fdba74', '#f97316', 1.12, 0.82);
          } else if (ev.kind === 'power_shot') {
            vfx.spawnAnimeCrossFlash(vfxOriginA, 0xfef08a, 1.05);
          } else if (ev.kind === 'trident_surge') {
            vfx.spawnAnimeCrossFlash(vfxOriginA, 0x22d3ee, 1.15);
          } else if (ev.kind === 'shuriken_fan') {
            vfx.spawnHitSparks(vfxOriginA, 0xffd700);
          }
        } else if (ev.type === 'heavy_windup') {
          if (ev.weaponId === 'bow' || ev.weaponId === 'crossbow') {
            soundEngine.playBowDraw();
          } else {
            soundEngine.playHeavyCharge();
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.1;
          vfxOriginA.z = ev.z;
          vfx.spawnHeavyWindup(vfxOriginA, 0xf97316);
          // Sekiro-style crimson-gold telegraph glint right on the weapon tip for crisp Perfect Parry timing
          const windupRig = fighterRigs.get(ev.attackerId);
          if (windupRig) {
            sampleWeaponBladeWorld(windupRig, bladeBase, bladeTip);
            vfxOriginA.x = bladeTip.x;
            vfxOriginA.y = bladeTip.y;
            vfxOriginA.z = bladeTip.z;
          } else {
            vfxOriginA.x = ev.x;
            vfxOriginA.y = 1.45;
            vfxOriginA.z = ev.z;
          }
          vfx.spawnAnimeCrossFlash(vfxOriginA, 0xff9e2c, 0.72);
        } else if (ev.type === 'guard_block') {
          soundEngine.playGuardBlock();
          if (ev.defenderId === 'player' || ev.attackerId === 'player') {
            hapticsEngine.guardBlock();
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.25;
          vfxOriginA.z = ev.z;
          vfx.spawnGuardBlock(vfxOriginA);
          spawnPopup(ev.x, 1.9, ev.z, 'BLOCKED', '#cbd5e1', '#38bdf8', 0.95, 0.68);
          shakeTrauma = Math.min(1, shakeTrauma + 0.18);
        } else if (ev.type === 'perfect_parry') {
          soundEngine.playPerfectParry();
          if (ev.defenderId === 'player' || ev.attackerId === 'player') {
            hapticsEngine.perfectParry();
            cameraPunch = 1.0;
            triggerImpactFlash('rgba(56, 189, 248, 0.55)', 0.9);
            onInterplayCalloutRef.current?.({
              id: ++calloutSeq,
              kind: 'parry',
              text: 'PERFECT PARRY!',
              subtext: '+35% SPECIAL · FLOW UP!',
            });
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          vfx.spawnPerfectParry(vfxOriginA);
          postImpactFlash = Math.max(postImpactFlash, 1.0);
          shakeTrauma = Math.min(1, shakeTrauma + 0.48);
        } else if (ev.type === 'guard_break') {
          soundEngine.playGuardBreak();
          if (ev.attackerId === 'player' || ev.defenderId === 'player') {
            hapticsEngine.guardBreak();
            cameraPunch = 0.9;
            triggerImpactFlash('rgba(249, 115, 22, 0.52)', 0.85);
            onInterplayCalloutRef.current?.({
              id: ++calloutSeq,
              kind: 'guard_break',
              text: 'GUARD BREAK!',
              subtext: `${ev.defenderName.toUpperCase()} SHATTERED!`,
            });
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.25;
          vfxOriginA.z = ev.z;
          vfx.spawnGuardShatter(vfxOriginA);
          arena.addBlastImpulse(ev.x, ev.z, 6.0, 1.35);
          postImpactFlash = Math.max(postImpactFlash, 0.85);
          shakeTrauma = Math.min(1, shakeTrauma + 0.62);
        } else if (ev.type === 'weapon_clash') {
          soundEngine.playWeaponClash();
          soundEngine.playClashGrind();
          if (ev.fighterAId === 'player' || ev.fighterBId === 'player') {
            hapticsEngine.weaponClash();
            cameraPunch = 0.7;
            onInterplayCalloutRef.current?.({
              id: ++calloutSeq,
              kind: 'clash',
              text: 'WEAPON CLASH!',
              subtext: 'STEEL MEETS STEEL!',
            });
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          vfx.spawnWeaponClash(vfxOriginA);
          postImpactFlash = Math.max(postImpactFlash, 0.75);
          shakeTrauma = Math.min(1, shakeTrauma + 0.42);
        } else if (ev.type === 'last_hit_tension') {
          soundEngine.playLastHitHeartbeat();
          hapticsEngine.lastHitHeartbeat();
          lastHitPulseTimer = 0;
        } else if (ev.type === 'projectile_deflect') {
          soundEngine.playProjectileDeflect();
          if (ev.defenderId === 'player' || ev.attackerId === 'player') {
            hapticsEngine.projectileDeflect();
            cameraPunch = 0.85;
            triggerImpactFlash('rgba(250, 204, 21, 0.52)', 0.88);
            onInterplayCalloutRef.current?.({
              id: ++calloutSeq,
              kind: 'deflect',
              text: 'DEFLECT!',
              subtext:
                ev.defenderId === 'player'
                  ? 'RICOCHET BACK · +35% SPECIAL!'
                  : 'SHOT DEFLECTED BACK!',
            });
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.3;
          vfxOriginA.z = ev.z;
          vfx.spawnPerfectParry(vfxOriginA);
          spawnPopup(ev.x, 2.05, ev.z, 'DEFLECT!', '#fde047', '#f59e0b', 1.22, 0.85);
          postImpactFlash = Math.max(postImpactFlash, 0.85);
          shakeTrauma = Math.min(1, shakeTrauma + 0.42);
        } else if (ev.type === 'pillar_impact') {
          soundEngine.playPillarImpact();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.25;
          vfxOriginA.z = ev.z;
          vfx.spawnPillarImpact(vfxOriginA);
          shakeTrauma = Math.min(1, shakeTrauma + 0.14);
        } else if (ev.type === 'spirit_orb_spawn') {
          soundEngine.playSpiritOrbSpawn();
          onInterplayCalloutRef.current?.({
            id: ++calloutSeq,
            kind: 'spirit_orb',
            text: 'SPIRIT ORB APPEARED!',
            subtext: 'CONTEST THE CENTER RING!',
          });
        } else if (ev.type === 'spirit_orb_pickup') {
          soundEngine.playSpiritOrbPickup();
          soundEngine.playSpiritSurge();
          if (ev.fighterId === 'player') {
            hapticsEngine.spiritOrbPickup();
            triggerImpactFlash('rgba(251, 191, 36, 0.45)', 0.72);
            onInterplayCalloutRef.current?.({
              id: ++calloutSeq,
              kind: 'spirit_orb',
              text: 'SPIRIT SURGE! +40% SPECIAL!',
              subtext: '5s SPEED BOOST · FULL 3/3 GUARD!',
            });
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.1;
          vfxOriginA.z = ev.z;
          vfx.spawnSpiritOrbPickup(vfxOriginA);
          arena.addBlastImpulse(ev.x, ev.z, 6.0, 1.25);
          spawnPopup(
            ev.x,
            2.15,
            ev.z,
            ev.fighterId === 'player' ? 'SPIRIT SURGE!' : `${ev.displayName.toUpperCase()} SURGE!`,
            '#fde047',
            '#ea580c',
            1.18,
            0.9,
          );
        } else if (ev.type === 'tier_finisher') {
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.05;
          vfxOriginA.z = ev.z;
          if (ev.chainTargetX !== undefined && ev.chainTargetZ !== undefined) {
            vfxOriginB.x = ev.chainTargetX;
            vfxOriginB.y = 1.15;
            vfxOriginB.z = ev.chainTargetZ;
            vfx.spawnTierFinisher(vfxOriginA, ev.tierId, vfxOriginB);
          } else {
            vfx.spawnTierFinisher(vfxOriginA, ev.tierId);
          }
          arena.addBlastImpulse(ev.x, ev.z, 5.5, 1.25);
          shakeTrauma = Math.min(1, shakeTrauma + 0.24);
        } else if (ev.type === 'multi_kill') {
          soundEngine.playMultiKill(ev.count);
          if (ev.fighterId === 'player') {
            hapticsEngine.multiKill(ev.count);
            cameraPunch = 0.9;
            triggerImpactFlash('rgba(220, 38, 38, 0.52)', 0.9);
          }
          spawnPopup(
            ev.x,
            2.35,
            ev.z,
            ev.bonusHb > 0 ? `${ev.label} +${ev.bonusHb} HB` : ev.label,
            '#fde047',
            '#dc2626',
            1.35,
            1.05,
          );
          shakeTrauma = Math.min(1, shakeTrauma + 0.45);
        } else if (ev.type === 'wall_slam') {
          soundEngine.playWallSlam();
          if (ev.attackerId === 'player' || ev.defenderId === 'player') {
            hapticsEngine.wallSlam();
            cameraPunch = 0.92;
            triggerImpactFlash('rgba(249, 115, 22, 0.50)', 0.85);
          }
          vfx.spawnWallSlamBurst(ev.x, ev.z, ev.isPillar);
          arena.addBlastImpulse(ev.x, ev.z, 7.0, 1.6);
          spawnPopup(
            ev.x,
            2.15,
            ev.z,
            ev.isPillar ? 'PILLAR SLAM!' : 'WALL SLAM!',
            '#fde047',
            '#ea580c',
            1.28,
            0.95,
          );
          postImpactFlash = Math.max(postImpactFlash, 0.9);
          shakeTrauma = Math.min(1, shakeTrauma + 0.65);
        } else if (ev.type === 'zen_overdrive') {
          soundEngine.playZenOverdrive();
          if (ev.fighterId === 'player') {
            hapticsEngine.zenOverdrive();
            triggerImpactFlash('rgba(251, 191, 36, 0.45)', 0.72);
          }
          spawnPopup(ev.x, 2.25, ev.z, 'ZEN OVERDRIVE!', '#fde047', '#dc2626', 1.22, 0.95);
          shakeTrauma = Math.min(1, shakeTrauma + 0.28);
        } else if (ev.type === 'last_breath') {
          soundEngine.playLastBreath();
          if (ev.fighterId === 'player') {
            hapticsEngine.lastBreath();
            triggerImpactFlash('rgba(220, 38, 38, 0.52)', 0.8);
          }
          spawnPopup(ev.x, 2.2, ev.z, 'LAST BREATH!', '#fca5a5', '#b91c1c', 1.18, 0.95);
        } else if (ev.type === 'flow_up') {
          if (ev.fighterId === 'player') {
            soundEngine.playFlowUp(ev.flowCount);
          }
        } else if (ev.type === 'boss_rage') {
          soundEngine.playBossRage();
          hapticsEngine.bossRage();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.1;
          vfxOriginA.z = ev.z;
          vfx.spawnRageTransition(vfxOriginA);
          arena.addBlastImpulse(ev.x, ev.z, 12.0, 2.4);
          weather.triggerLightningFlash(0xff2a1f);
          cameraPunch = 1.0;
          shakeTrauma = Math.min(1, shakeTrauma + 0.85);
          onInterplayCalloutRef.current?.({
            id: ++calloutSeq,
            kind: 'boss_rage',
            text: 'SHADOW KING ENRAGED!',
            subtext: 'PHASE II · BRACE FOR HEAVY STRIKES!',
          });
        } else if (ev.type === 'dash') {
          soundEngine.playDash();
          if (ev.fighterId === 'player') {
            hapticsEngine.dash();
          }
          const dasher = match.fighters.find((f) => f.id === ev.fighterId);
          const dashHex = dasher
            ? hexStringToNumber(TIERS[dasher.armorTier].material.emissiveHex)
            : 0x38bdf8;
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.05;
          vfxOriginA.z = ev.z;
          vfx.spawnDashAfterimage(vfxOriginA, ev.angle, dashHex);
          arena.addBlastImpulse(ev.x, ev.z, 4.2, 0.85);
        } else if (ev.type === 'explosion') {
          soundEngine.playExplosion();
          hapticsEngine.explosion();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.25;
          vfxOriginA.z = ev.z;
          vfx.spawnExplosion(vfxOriginA, ev.radius);
          arena.addBlastImpulse(ev.x, ev.z, ev.radius + 3.0, 2.0);
          shakeTrauma = Math.min(1, shakeTrauma + 0.55);
        } else if (ev.type === 'special_telegraph') {
          if (ev.targetIds.includes('player') || ev.casterId === 'player') {
            soundEngine.playSpecialWarning();
            soundEngine.playSpecialTelegraph(ev.abilityId);
            hapticsEngine.specialTelegraph();
          }
        } else if (ev.type === 'special_resolve') {
          soundEngine.playSpecialResolve(ev.abilityId);
          hapticsEngine.specialEruption();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.1;
          vfxOriginA.z = ev.z;
          if (ev.abilityId === 'lava_rise') {
            vfx.spawnLavaRise(vfxOriginA);
          } else if (ev.abilityId === 'air_burn') {
            soundEngine.playAirBurnVortex();
            vfx.spawnAirBurn(vfxOriginA);
            vfx.spawnVortexSwirl(vfxOriginA, ev.radius);
          } else {
            soundEngine.playGoldBeamCorridor();
            const caster = match.fighters.find((f) => f.id === ev.casterId);
            vfxOriginB.x = caster ? caster.x : ev.x;
            vfxOriginB.y = 1.45;
            vfxOriginB.z = caster ? caster.z : ev.z - 6;
            vfxOriginA.y = 1.2;
            vfx.spawnGoldShot(vfxOriginB, vfxOriginA);
            vfx.spawnGoldBeamCorridor(vfxOriginB.x, vfxOriginB.z, ev.x, ev.z, 22);
          }
          arena.addBlastImpulse(ev.x, ev.z, ev.radius + 3.5, 2.2);
          shakeTrauma = Math.min(1, shakeTrauma + 0.6);
        } else if (ev.type === 'boss_ring') {
          soundEngine.playBossShockwaveRing();
          hapticsEngine.bossShockwaveRing();
          arena.addBlastImpulse(ev.x, ev.z, 10.0, 2.0);
          shakeTrauma = Math.min(1, shakeTrauma + 0.58);
          spawnPopup(ev.x, 2.35, ev.z, 'SHADOW WAVE — DASH!', '#f472b6', '#7e22ce', 1.2, 0.9);
        } else if (ev.type === 'storm_tick') {
          if (ev.fighterId === 'player') {
            hapticsEngine.mediumHit();
            triggerImpactFlash('rgba(220, 38, 38, 0.45)', 0.65);
          }
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 1.1;
          vfxOriginA.z = ev.z;
          vfx.spawnHitSparks(vfxOriginA, 0xef4444);
          spawnPopup(ev.x, 2.1, ev.z, 'STORM!', '#fca5a5', '#b91c1c', 1.15, 0.8);
          shakeTrauma = Math.min(1, shakeTrauma + 0.25);
        } else if (ev.type === 'bounty_complete') {
          soundEngine.playSpiritSurge();
          hapticsEngine.spiritOrbPickup();
          triggerImpactFlash('rgba(251, 191, 36, 0.42)', 0.68);
          const p = match.fighters.find((f) => f.isPlayer);
          if (p) {
            spawnPopup(
              p.x,
              2.35,
              p.z,
              ev.rewardHb > 0 ? `BOUNTY +${ev.rewardHb} HB!` : 'BOUNTY COMPLETE!',
              '#fde047',
              '#d97706',
              1.24,
              1.0,
            );
          }
        } else if (ev.type === 'armor_lightning') {
          soundEngine.playArmorLightning();
          if (ev.attackerId === 'player') {
            hapticsEngine.armorLightning();
          }
          vfx.spawnArmorLightningCast(ev.x, ev.z, ev.angle, ev.colorHex);
          shakeTrauma = Math.min(1, shakeTrauma + 0.22);
        } else if (ev.type === 'boss_fireball') {
          soundEngine.playFireballLaunch();
          vfx.spawnFireballCast(ev.x, ev.z, ev.angle);
          shakeTrauma = Math.min(1, shakeTrauma + 0.24);
        } else if (ev.type === 'boss_jump_launch') {
          soundEngine.playBossJumpLaunch();
          vfx.spawnBossJumpLaunch(ev.x, ev.z);
          arena.addBlastImpulse(ev.x, ev.z, 5.5, 1.35);
          shakeTrauma = Math.min(1, shakeTrauma + 0.25);
        } else if (ev.type === 'boss_jump_slam') {
          soundEngine.playBossJumpSlam();
          hapticsEngine.wallSlam();
          vfx.spawnBossJumpSlam(ev.x, ev.z, ev.radius);
          arena.addBlastImpulse(ev.x, ev.z, ev.radius + 3.5, 2.3);
          spawnPopup(ev.x, 2.25, ev.z, 'INFERNO SLAM!', '#fde047', '#dc2626', 1.28, 0.92);
          postImpactFlash = Math.max(postImpactFlash, 0.85);
          shakeTrauma = Math.min(1, shakeTrauma + 0.72);
        } else if (ev.type === 'boss_jump_shot') {
          soundEngine.playAirBurnVortex();
          vfxOriginA.x = ev.x;
          vfxOriginA.y = ev.y;
          vfxOriginA.z = ev.z;
          vfx.spawnVortexSwirl(vfxOriginA, 3.2);
          vfx.spawnAnimeCrossFlash(vfxOriginA, 0x5eead4, 1.45);
          shakeTrauma = Math.min(1, shakeTrauma + 0.28);
          spawnPopup(ev.x, ev.y + 1.15, ev.z, 'JUMP SHOT!', '#99f6e4', '#0ea5e9', 1.25, 0.9);
        } else if (ev.type === 'dungeon_gate_open') {
          soundEngine.playDungeonGateOpen();
          hapticsEngine.spiritOrbPickup();
          triggerImpactFlash('rgba(16, 185, 129, 0.42)', 0.65);
          spawnPopup(ev.x, 2.35, ev.z, 'NORTH GATE OPEN!', '#6ee7b7', '#059669', 1.25, 1.1);
          shakeTrauma = Math.min(1, shakeTrauma + 0.28);
        } else if (ev.type === 'dungeon_advance') {
          soundEngine.playDungeonAdvance();
          hapticsEngine.zenOverdrive();
          triggerImpactFlash('rgba(16, 185, 129, 0.52)', 0.8);
          rebuildBattleRigs(match, lastWireframe);
          const p = match.fighters.find((f) => f.isPlayer);
          if (p) {
            spawnPopup(
              p.x,
              2.25,
              p.z,
              ev.healAmount > 0 ? `FLOOR ${ev.floor} · +${ev.healAmount} HP!` : `FLOOR ${ev.floor}!`,
              '#6ee7b7',
              '#059669',
              1.28,
              1.05,
            );
          }
        } else if (ev.type === 'storm_cast') {
          vfx.spawnStormTempest(ev.x, ev.z, ev.radius, ev.boltTargets);
          arena.addBlastImpulse(ev.x, ev.z, ev.radius, 2.5);
          if (elapsed - lastStormFeedbackTime >= 0.18) {
            lastStormFeedbackTime = elapsed;
            soundEngine.playStormCast();
            hapticsEngine.stormCast();
            weather.triggerLightningFlash(0x7dd3fc);
            triggerImpactFlash('rgba(56, 189, 248, 0.58)', 0.95);
            cameraPunch = 1.0;
            postImpactFlash = Math.max(postImpactFlash, 1.0);
            shakeTrauma = Math.min(1, shakeTrauma + 0.85);
            spawnPopup(ev.x, 2.5, ev.z, 'STORM!', '#7dd3fc', '#facc15', 1.42, 1.1);
          }
        } else if (ev.type === 'smoke_bomb') {
          soundEngine.playSmokeBomb();
          if (ev.fighterId === 'player') {
            hapticsEngine.dash();
          }
          vfx.spawnSmokeCloud(ev.x, ev.z, ev.radius, ev.duration);
          arena.addBlastImpulse(ev.x, ev.z, Math.min(ev.radius, 12), 1.0);
          spawnPopup(ev.x, 2.1, ev.z, 'SMOKE!', '#e2e8f0', '#475569', 1.18, 0.85);
          const caster = match.fighters.find((f) => f.id === ev.fighterId);
          if (caster) {
            let blindedPopups = 0;
            for (let k = 0; k < match.fighters.length && blindedPopups < 4; k++) {
              const other = match.fighters[k];
              if (!other.alive || other.teamId === caster.teamId) continue;
              spawnPopup(other.x, 2.25, other.z, 'BLINDED!', '#cbd5e1', '#334155', 1.12, 0.95);
              blindedPopups++;
            }
          }
          shakeTrauma = Math.min(1, shakeTrauma + 0.18);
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
          spawnPopup(ev.x, 2.1, ev.z, 'COUNTER!', '#7dd3fc', '#0ea5e9', 1.2, 0.9);
        } else if (ev.type === 'ko') {
          soundEngine.playKO();
          hapticsEngine.ko();
          triggerImpactFlash('rgba(250, 204, 21, 0.58)', 0.95);
          vfxOriginA.x = ev.x;
          vfxOriginA.y = 0.2;
          vfxOriginA.z = ev.z;
          const victim = match.fighters.find((f) => f.id === ev.fighterId);
          const killer = ev.killerId ? match.fighters.find((f) => f.id === ev.killerId) : undefined;
          let koDirX = 0;
          let koDirZ = 0;
          if (killer && victim) {
            const dx = victim.x - killer.x;
            const dz = victim.z - killer.z;
            const dLen = Math.hypot(dx, dz);
            if (dLen > 0.01) {
              koDirX = dx / dLen;
              koDirZ = dz / dLen;
            }
          }
          vfx.spawnKoShockwave(vfxOriginA, 0xef4444);
          vfx.spawnKoStorm(vfxOriginA, modeToAtmosphere(match.mode));
          vfxOriginB.x = ev.x;
          vfxOriginB.y = 1.25;
          vfxOriginB.z = ev.z;
          vfx.spawnBloodSplatter(vfxOriginB, true, koDirX, koDirZ);
          arena.addBlastImpulse(ev.x, ev.z, 9.0, 1.85);
          postImpactFlash = Math.max(postImpactFlash, 1.0);
          const vYaw = victim ? victim.facingAngle : 0;
          koThudTimer = 0.6;
          // Match Stage 2 weighted collapse torso landing offset (-1.55u along local -Z)
          koThudX = ev.x - Math.sin(vYaw) * 1.55;
          koThudZ = ev.z - Math.cos(vYaw) * 1.55;
          koEmberTimer = 0;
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

    const computeBattleCameraTargets = (
      match: MatchState,
      viewMode: ViewMode,
      reducedMotion: boolean,
    ) => {
      const player = match.fighters.find((f) => f.isPlayer) ?? match.fighters[0];
      if (!player) return 45;

      // Boss dramatic low-angle intro sweep -> glides seamlessly back to player as countdown hits 0
      if (isBossMode(match.mode) && match.phase === 'intro' && !reducedMotion) {
        const boss = match.fighters.find((f) => f.isBoss);
        if (boss && match.introTimer > 0.55) {
          const isPortraitIntro = camera.aspect < 0.78;
          const introDistZ = isPortraitIntro ? 8.6 : 7.8;
          camTargetPos.set(
            boss.x + Math.sin(elapsed * 0.75) * (isPortraitIntro ? 1.4 : 1.9),
            isPortraitIntro ? 2.85 : 2.75,
            boss.z + introDistZ,
          );
          lookTargetPos.set(boss.x, isPortraitIntro ? 2.2 : 1.95, boss.z);
          return isPortraitIntro ? 44 : 38;
        }
      }

      // Victory Hero Slow-Orbit Camera around the victorious player samurai
      if (match.phase === 'ended' && match.outcome === 'victory') {
        const orbitR = 5.2;
        const angle = reducedMotion ? 0.35 : victoryOrbitAngle;
        camTargetPos.set(
          player.x + Math.sin(angle) * orbitR,
          2.15,
          player.z + Math.cos(angle) * orbitR,
        );
        lookTargetPos.set(player.x, 1.35, player.z);
        return 40;
      }

      const isPortrait = camera.aspect < 0.78;

      // Compute bounding box of alive fighters + nearest rival
      let nearestEnemy: FighterState | null = null;
      let bestDistSq = Infinity;
      let minX = player.x;
      let maxX = player.x;
      let minZ = player.z;
      let maxZ = player.z;

      for (let i = 0; i < match.fighters.length; i++) {
        const f = match.fighters[i];
        if (!f.alive) continue;
        if (f.x < minX) minX = f.x;
        if (f.x > maxX) maxX = f.x;
        if (f.z < minZ) minZ = f.z;
        if (f.z > maxZ) maxZ = f.z;
        if (f.teamId !== player.teamId) {
          const dx = f.x - player.x;
          const dz = f.z - player.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            nearestEnemy = f;
          }
        }
      }

      if (viewMode === '2.5d') {
        // TRUE Orthographic 2.5D side-scroller camera (+X looking strictly -X, ZERO 3D perspective distortion!)
        const focusA = player;
        const focusB = nearestEnemy ?? player;
        const midX = (focusA.x + focusB.x) * 0.5;
        const sepZ = Math.abs(focusA.z - focusB.z);
        const aspect = Math.max(camera.aspect, 0.42);
        const isNarrowPortrait = aspect < 0.85;

        let focusZ: number;
        if (isNarrowPortrait) {
          // On narrow mobile portrait, keep a crisp heroic fighter scale and NEVER clip the player off-screen!
          // Follow the player with look-ahead toward the enemy; smoothly frame both side-by-side once within combat range.
          const desiredHalfW = Math.max(3.6, Math.min(4.6, sepZ * 0.42 + 2.2));
          targetOrthoHalfH = Math.max(5.8, Math.min(8.6, (desiredHalfW / aspect) * battleZoom));
          const visibleHalfW = targetOrthoHalfH * aspect;
          const midZ = (focusA.z + focusB.z) * 0.5;
          const maxOffsetFromPlayer = Math.max(1.0, visibleHalfW * 0.52);
          const rawOffset = midZ - focusA.z;
          focusZ = focusA.z + Math.max(-maxOffsetFromPlayer, Math.min(maxOffsetFromPlayer, rawOffset));
        } else {
          // Desktop / iPad landscape: keep both fighters framed cleanly left-vs-right
          const desiredHalfW = Math.max(6.2, sepZ * 0.5 + 3.4);
          const neededHalfH = desiredHalfW / aspect;
          targetOrthoHalfH = Math.max(4.4, Math.min(8.8, neededHalfH * battleZoom));
          focusZ = (focusA.z + focusB.z) * 0.5;
        }

        // Keep camera at +19 (strictly inside East Torii gate at x=+21 so it never occludes fighters)
        // and guarantee orthographic bottom-frustum ray starts strictly ABOVE y=0 (zero underneath-slab fog void!)
        const stageLookY = Math.max(1.45, targetOrthoHalfH * 0.28);
        const camOffsetY = Math.max(5.2, targetOrthoHalfH * 0.92);
        camTargetPos.set(midX + 19.0, stageLookY + camOffsetY, focusZ);
        lookTargetPos.set(midX, stageLookY, focusZ);
        return 30;
      }

      if (viewMode === '2d') {
        // TRUE overhead top-down 2D Arcade view (near-90° bird's-eye, crisp telephoto FOV 28)
        const spanX = maxX - minX + 9;
        const spanZ = maxZ - minZ + 11;
        const centerX = (minX + maxX) * 0.38 + player.x * 0.24;
        const centerZ = (minZ + maxZ) * 0.38 + player.z * 0.24 + (isPortrait ? -0.8 : 0);
        const aspect = Math.max(camera.aspect, 0.42);
        const fov2d = 28;
        const vHalfTan = Math.tan(THREE.MathUtils.degToRad(fov2d * 0.5));
        const hHalfTan = vHalfTan * aspect;
        const needYForZ = (spanZ * 0.5) / vHalfTan;
        const needYForX = (spanX * 0.5) / hHalfTan;
        const baseCamY = Math.max(isPortrait ? 44 : 38, Math.min(64, Math.max(needYForZ, needYForX)));
        const camY = Math.max(32, Math.min(72, baseCamY * battleZoom));
        camTargetPos.set(centerX, camY, centerZ + 0.8);
        lookTargetPos.set(centerX, 0, centerZ);
        return fov2d;
      }

      // Default: '3d' — Elevated 3rd-person follow cam (bottom HUD / mobile touch controls never cover player!)
      const lookBiasX = nearestEnemy ? (nearestEnemy.x - player.x) * 0.16 : 0;
      const lookBiasZ = nearestEnemy ? (nearestEnemy.z - player.z) * (isPortrait ? 0.12 : 0.16) : 0;
      const zOffset = (isPortrait ? 14.5 : 13.8) * battleZoom;
      const baseY = (isPortrait ? 11.4 : 9.6) * battleZoom;
      const desiredZ = player.z + zOffset;
      const clampedZ = Math.min(22.0, desiredZ);
      const liftY = desiredZ > 22.0 ? (desiredZ - 22.0) * 0.35 : 0;
      camTargetPos.set(player.x + lookBiasX * 0.35, baseY + liftY, clampedZ);
      lookTargetPos.set(
        player.x + lookBiasX,
        isPortrait ? 0.85 : 1.55,
        player.z + lookBiasZ + (isPortrait ? 0.9 : -1.4),
      );
      return isPortrait ? 60 : 46;
    };

    const applyKoFinishCameraZoom = (
      match: MatchState,
      baseFov: number,
      reducedMotion: boolean,
    ): number => {
      if (match.phase !== 'ko_finish' || reducedMotion) return baseFov;
      const player = match.fighters.find((f) => f.isPlayer) ?? match.fighters[0];
      // Frame the collapsing samurai clearly on the grass alongside the victor
      const focusX = player ? player.x * 0.32 + koThudX * 0.68 : koThudX;
      const focusZ = player ? player.z * 0.32 + koThudZ * 0.68 : koThudZ;
      koMidVec.set(focusX, 0.55, focusZ);
      camTargetPos.lerp(koMidVec, 0.18);
      lookTargetPos.lerp(koMidVec, 0.72);
      return Math.max(22, baseFov - 8);
    };

    const updateEdgeIndicators = (match: MatchState) => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) {
        hideAllEdgeIndicators();
        return;
      }

      let slot = 0;
      for (let i = 0; i < match.fighters.length && slot < MAX_EDGE_INDICATORS; i++) {
        const f = match.fighters[i];
        if (!f.alive || f.isPlayer) continue;
        projVec.set(f.x, 1.4, f.z).project(activeCam);
        const behind = projVec.z > 1;
        let nx = projVec.x;
        let ny = projVec.y;
        if (behind) {
          nx = -nx;
          ny = -ny;
        }
        const onScreen = !behind && Math.abs(nx) <= 0.92 && Math.abs(ny) <= 0.88;
        if (onScreen) continue;

        // Clamp onto viewport rim with safe margin
        const angle = Math.atan2(-ny, nx);
        const maxAxis = Math.max(Math.abs(nx), Math.abs(ny), 0.001);
        const rimX = (nx / maxAxis) * 0.88;
        const rimY = (ny / maxAxis) * 0.80;
        const px = (rimX * 0.5 + 0.5) * w;
        const py = (-rimY * 0.5 + 0.5) * h;

        const el = indicatorElsRef.current[slot];
        if (el) {
          el.style.display = 'flex';
          el.style.transform = `translate3d(${px.toFixed(0)}px, ${py.toFixed(0)}px, 0) translate(-50%, -50%)`;
          el.style.borderColor = f.isAllyAcer ? '#facc15' : f.isBoss ? '#ef4444' : '#f97316';
          el.style.color = f.isAllyAcer ? '#fef08a' : '#fecaca';
          const arrow = el.firstElementChild as HTMLElement | null;
          if (arrow) {
            arrow.style.transform = `rotate(${(angle * 180) / Math.PI}deg)`;
          }
          const label = el.lastElementChild as HTMLElement | null;
          if (label) {
            label.textContent = f.isAllyAcer ? 'ACER' : f.isBoss ? 'BOSS' : f.displayName.slice(0, 6).toUpperCase();
          }
        }
        slot++;
      }

      for (let i = slot; i < MAX_EDGE_INDICATORS; i++) {
        const el = indicatorElsRef.current[i];
        if (el) el.style.display = 'none';
      }
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      elapsed += dt;

      const store = useGameStore.getState();
      const { phase, viewMode, showWireframe, cameraResetNonce, activeMatch, matchNonce } = store;

      // Sync wireframe toggle across arena, weather & rigs
      if (showWireframe !== lastWireframe) {
        lastWireframe = showWireframe;
        arena.setWireframe(showWireframe);
        weather.setWireframe(showWireframe);
        showcaseRig?.setWireframe(showWireframe);
        for (const rig of fighterRigs.values()) {
          rig.setWireframe(showWireframe);
        }
      }

      if (cameraResetNonce !== lastCameraResetNonce) {
        lastCameraResetNonce = cameraResetNonce;
        showcaseYaw = 0.42;
        showcaseZoom = 1.0;
        battleZoom = 1.0;
      }

      // Smooth 4-Mode Dynamic Grasslands Atmosphere & Lighting Director Presets
      const activeModeForMood = phase === 'battle' && activeMatch ? activeMatch.mode : store.selectedMode;
      const desiredAtmosphere = modeToAtmosphere(activeModeForMood);
      if (desiredAtmosphere !== lastAtmosphere) {
        lastAtmosphere = desiredAtmosphere;
        arena.setAtmosphere(desiredAtmosphere);
        weather.setMood(desiredAtmosphere);
      }
      const moodTarget = MOOD_PALETTES[desiredAtmosphere];
      const moodAlpha = 1 - Math.exp(-4.2 * dt);
      baseBgColor.lerp(moodTarget.sky, moodAlpha);
      baseFogColor.lerp(moodTarget.fog, moodAlpha);
      fog.density += (moodTarget.fogDensity - fog.density) * moodAlpha;
      sunLight.color.lerp(moodTarget.sun, moodAlpha);
      sunLight.intensity += (moodTarget.sunIntensity - sunLight.intensity) * moodAlpha;
      sunLight.position.lerp(moodTarget.sunPos, moodAlpha);
      hemiLight.color.lerp(moodTarget.hemiSky, moodAlpha);
      hemiLight.groundColor.lerp(moodTarget.hemiGround, moodAlpha);
      baseHemiIntensity += (moodTarget.hemiIntensity - baseHemiIntensity) * moodAlpha;
      rimLight.color.lerp(moodTarget.rim, moodAlpha);
      rimLight.position.lerp(moodTarget.rimPos, moodAlpha);
      baseRimIntensity += (moodTarget.rimIntensity - baseRimIntensity) * moodAlpha;
      scene.environmentIntensity +=
        (moodTarget.environmentIntensity - scene.environmentIntensity) * moodAlpha;
      renderer.toneMappingExposure +=
        (moodTarget.toneMappingExposure - renderer.toneMappingExposure) * moodAlpha;

      // Update dynamic weather (volumetric god-rays, Hiroshige rain + ripples, mist, petals/ash, sheet-lightning)
      const weatherFocus =
        phase === 'battle' && activeMatch
          ? activeMatch.fighters.find((f) => f.isPlayer) ?? activeMatch.fighters[0]
          : null;
      const weatherDt = pausedRef.current || store.paused ? 0 : dt;
      const weatherResult = weather.update(
        elapsed,
        weatherDt,
        weatherFocus ? weatherFocus.x : 0,
        weatherFocus ? weatherFocus.z : 0,
      );

      const flashAmt = store.reducedMotion ? 0 : weatherResult.lightningFlash;
      if (flashAmt > 0.005) {
        lightningColorTmp.setHex(weatherResult.lightningColor);
        bgColor.copy(baseBgColor).lerp(lightningColorTmp, flashAmt * 0.36);
        fogColor.copy(baseFogColor).lerp(lightningColorTmp, flashAmt * 0.36);
        fog.color.copy(fogColor);
        hemiLight.intensity = baseHemiIntensity + flashAmt * 1.55;
        rimLight.intensity = baseRimIntensity + flashAmt * 2.35;
      } else {
        bgColor.copy(baseBgColor);
        fogColor.copy(baseFogColor);
        fog.color.copy(fogColor);
        hemiLight.intensity = baseHemiIntensity;
        rimLight.intensity = baseRimIntensity;
      }

      // Update grasslands swaying grass & motes
      arena.update(elapsed, dt);

      let targetFov = 45;

      if (phase === 'battle' && activeMatch) {
        showcaseGroup.visible = false;
        battleGroup.visible = true;

        if (matchNonce !== activeMatchNonce) {
          activeMatchNonce = matchNonce;
          bossIntroRoared = false;
          victoryCelebrated = false;
          victoryOrbitAngle = 0.35;
          arena.setPillarLayout(
            activeMatch.pillars,
            isBossMode(activeMatch.mode) || activeMatch.mode === 'dungeon' ? 'obsidian' : 'stone',
          );
          rebuildBattleRigs(activeMatch, showWireframe);
        }

        // Boss arrival roar + crimson sheet-lightning once at match intro start
        if (isBossMode(activeMatch.mode) && activeMatch.phase === 'intro' && !bossIntroRoared) {
          bossIntroRoared = true;
          soundEngine.playBossIntroRoar();
          weather.triggerLightningFlash(0xff2a1f);
        }

        // Victory celebration golden confetti/petal burst + slow hero orbit
        if (activeMatch.phase === 'ended' && activeMatch.outcome === 'victory') {
          victoryOrbitAngle += dt * 0.45;
          if (!victoryCelebrated) {
            victoryCelebrated = true;
            const victoriousPlayer = activeMatch.fighters.find((f) => f.isPlayer);
            if (victoriousPlayer) {
              vfxOriginA.x = victoriousPlayer.x;
              vfxOriginA.y = 0.1;
              vfxOriginA.z = victoriousPlayer.z;
              vfx.spawnVictoryCelebration(vfxOriginA);
              arena.addBlastImpulse(victoriousPlayer.x, victoriousPlayer.z, 7.0, 1.1);
            }
          }
        }

        const isPaused = pausedRef.current || store.paused;

        if (!isPaused) {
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
            pointerAimActive = false;
          }

          const hudQ = hudActionRef.current;

          // Camera-oriented movement mapping (2.5D uses tight belt-scroller depth scaling)
          if (viewMode === '2.5d') {
            playerInput.moveX = mz * 0.58;
            playerInput.moveZ = -mx;
          } else {
            playerInput.moveX = mx;
            playerInput.moveZ = mz;
          }

          // Desktop mouse ground aim raycast + reticle
          const playerFighter = activeMatch.fighters.find((f) => f.isPlayer);
          let computedAimAngle: number | null = null;
          if (pointerAimActive && playerFighter && playerFighter.alive) {
            raycaster.setFromCamera(pointerNdc, activeCam);
            if (raycaster.ray.intersectPlane(groundPlane, aimWorld)) {
              const dx = aimWorld.x - playerFighter.x;
              const dz = aimWorld.z - playerFighter.z;
              if (dx * dx + dz * dz > 0.25) {
                computedAimAngle = Math.atan2(dx, dz);
              }
              const wSpec = WEAPONS[playerFighter.weaponId];
              const showReticle = wSpec.archetype !== 'melee';
              aimGroup.visible = showReticle && activeMatch.phase === 'fighting';
              if (aimGroup.visible) {
                aimGroup.position.set(aimWorld.x, 0.06, aimWorld.z);
                aimOuterMesh.rotation.z = elapsed * 1.8;
                if (wSpec.aoeRadius > 0) {
                  aimBlastMesh.visible = true;
                  aimBlastMesh.scale.setScalar(wSpec.aoeRadius);
                } else {
                  aimBlastMesh.visible = false;
                }
              }
            } else {
              aimGroup.visible = false;
            }
          } else {
            aimGroup.visible = false;
          }

          // True Hold-to-Heavy (<180ms snappy tap release = Quick Strike/Combo, >=180ms hold = Heavy Guard-Break)
          const holdingAttack = mouseAttackHeld || keysDown.has('Space') || touch.attackHeld;
          if (holdingAttack) {
            attackHoldDuration += dt;
            if (attackHoldDuration >= 0.18 && !heavyTriggeredFromHold) {
              queuedHeavy = true;
              heavyTriggeredFromHold = true;
            }
          } else {
            if (wasHoldingAttack && !heavyTriggeredFromHold) {
              queuedAttack = true;
            } else if (touch.attackQueued && !heavyTriggeredFromHold) {
              // Sub-frame ultra-fast touch tap (down + up within same rAF)
              queuedAttack = true;
            }
            attackHoldDuration = 0;
            heavyTriggeredFromHold = false;
          }
          wasHoldingAttack = holdingAttack;

          playerInput.aimAngle = computedAimAngle;
          playerInput.aimX = computedAimAngle !== null ? aimWorld.x : null;
          playerInput.aimZ = computedAimAngle !== null ? aimWorld.z : null;
          playerInput.guard = keysDown.has('KeyF') || rmbGuardHeld || touch.guardHeld;
          playerInput.heavyAttack = queuedHeavy || touch.heavyQueued;
          playerInput.attack = !playerInput.heavyAttack && queuedAttack;
          playerInput.dash = queuedDash || touch.dashQueued;
          playerInput.useSpecial = queuedSpecial || touch.specialQueued || hudQ.specialQueued;
          playerInput.useStorm = queuedStorm || Boolean(hudQ.stormQueued);
          playerInput.useSmokeBomb =
            queuedSmokeBomb || Boolean(touch.smokeBombQueued) || Boolean(hudQ.smokeBombQueued);
          playerInput.drinkPotion = queuedPotion ?? touch.potionQueued ?? hudQ.potionQueued;

          // Clear one-shot input latches
          queuedAttack = false;
          queuedHeavy = false;
          queuedDash = false;
          queuedSpecial = false;
          queuedStorm = false;
          queuedSmokeBomb = false;
          queuedPotion = null;
          touch.attackQueued = false;
          touch.heavyQueued = false;
          touch.dashQueued = false;
          touch.specialQueued = false;
          touch.smokeBombQueued = false;
          touch.potionQueued = null;
          hudQ.specialQueued = false;
          hudQ.stormQueued = false;
          hudQ.smokeBombQueued = false;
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

          // Stride-synced meadow turf footsteps for the player
          if (playerFighter && playerFighter.alive && activeMatch.phase === 'fighting') {
            const pSpeed = Math.hypot(playerFighter.vx, playerFighter.vz);
            if (pSpeed > 2.2) {
              const sprinting = pSpeed > 7.5 || playerFighter.action === 'dash';
              footstepTimer += dt;
              if (footstepTimer >= (sprinting ? 0.22 : 0.30)) {
                footstepTimer = 0;
                soundEngine.playFootstep(sprinting);
              }
            } else {
              footstepTimer = 0.2;
            }
          }

          // Periodic LAST HIT! heartbeat & KO airborne-tumble ground-bounce thud
          if (activeMatch.lastHitTension && activeMatch.phase === 'fighting') {
            lastHitPulseTimer += dt;
            if (lastHitPulseTimer >= 0.95) {
              lastHitPulseTimer = 0;
              soundEngine.playLastHitHeartbeat();
              hapticsEngine.lastHitHeartbeat();
            }
          } else {
            lastHitPulseTimer = 0;
          }

          if (koThudTimer > 0) {
            koThudTimer -= dt;
            if (koThudTimer <= 0) {
              koThudTimer = -1;
              soundEngine.playKoGroundThud();
              hapticsEngine.koGroundThud();
              vfxOriginA.x = koThudX;
              vfxOriginA.y = 0.08;
              vfxOriginA.z = koThudZ;
              vfx.spawnDustPuffs(vfxOriginA, 18);
              vfx.spawnGroundDecal(vfxOriginA, 'blood_pool', 1.85);
              arena.addBlastImpulse(koThudX, koThudZ, 7.0, 1.55);
              shakeTrauma = Math.min(1, shakeTrauma + 0.36);
              koEmberTimer = 1.4;
            }
          }

          if (koEmberTimer > 0) {
            koEmberTimer = Math.max(0, koEmberTimer - dt);
            if (!store.reducedMotion) {
              vfxOriginA.x = koThudX;
              vfxOriginA.y = 0.32;
              vfxOriginA.z = koThudZ;
              vfx.emitWeaponAura(vfxOriginA, 'shadow_king', dt);
              vfx.emitWeaponAura(vfxOriginA, 'golden_crown', dt);
            }
          }

          // Sync 3D Samurai rigs & ground indicators
          skidDustTimer += dt;
          const emitSkidDustNow = !store.reducedMotion && skidDustTimer >= 0.055;
          if (emitSkidDustNow) skidDustTimer = 0;
          for (let i = 0; i < activeMatch.fighters.length; i++) {
            const f = activeMatch.fighters[i];
            const rig = fighterRigs.get(f.id);
            if (rig) {
              rig.root.position.set(f.x, f.jumpY ?? 0, f.z);
              rig.root.rotation.y = f.facingAngle;

              const baseScale = f.isBoss
                ? 1.35
                : f.positionRank === 'admin'
                  ? 1.12
                  : f.positionRank === 'creator'
                    ? 1.08
                    : 1.0;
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

              // Smooth 0 -> 100% Hold-to-Heavy blade charge glow on player samurai
              const baseBladeEmissive =
                typeof rig.root.userData.baseBladeEmissive === 'number'
                  ? rig.root.userData.baseBladeEmissive
                  : 0.35;
              if (f.isPlayer && attackHoldDuration > 0.02 && !heavyTriggeredFromHold) {
                const chargePct = Math.min(1, attackHoldDuration / 0.18);
                rig.materials.blade.emissiveIntensity = baseBladeEmissive + chargePct * 2.1;
              } else if (f.action === 'heavy_windup') {
                rig.materials.blade.emissiveIntensity = baseBladeEmissive + 2.2;
              } else {
                rig.materials.blade.emissiveIntensity = baseBladeEmissive;
              }

              const animState = mapFighterAnimState(f, activeMatch);
              const speedMag = Math.hypot(f.vx, f.vz) / 8;
              const damageRatio = !f.alive
                ? 1
                : f.maxHits > 0
                  ? Math.max(0, Math.min(1, 1 - f.hitsRemaining / f.maxHits))
                  : 0;
              updateSamuraiAnimation(
                rig,
                {
                  state: animState,
                  speed: speedMag,
                  progress: animState === 'ko' ? undefined : f.actionProgress,
                  comboStep: f.comboStep,
                  hitstopActive: animState === 'ko' ? false : activeMatch.hitstopActive,
                  specialAbility: f.specialAbility,
                  zenOverdrive: f.zenOverdrive,
                  lastBreath: f.lastBreath,
                  damageRatio,
                  koVariant: fighterKoVariant(f.id),
                },
                dt,
              );
              if (f.alive && damageRatio >= 0.55 && !store.reducedMotion) {
                vfxOriginA.x = f.x;
                vfxOriginA.y = 1.05;
                vfxOriginA.z = f.z;
                vfx.emitWoundDrip(vfxOriginA, dt);
              }
              rig.setRageMode(f.bossPhase === 2 || f.flowCount >= 5);

              // Keep contactShadow grounded on the grass & subtly scaled while airborne during Boss Jump Slam
              const jumpY = f.jumpY ?? 0;
              if (jumpY > 0.01 && f.alive) {
                rig.contactShadow.position.y = -jumpY / baseScale + 0.02;
                const shadowScale = Math.max(0.45, 1 - jumpY * 0.08);
                rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
              } else if (f.alive) {
                rig.contactShadow.position.y = 0.02;
              }

              // 16-segment blade-mounted dynamic ribbon trails + 12-tier elemental signatures
              const bladeActive =
                f.alive &&
                (f.action === 'attack' ||
                  f.action === 'heavy_attack' ||
                  f.action === 'dash_strike' ||
                  f.action === 'parry_riposte');
              sampleWeaponBladeWorld(rig, bladeBase, bladeTip);
              const trailHex = hexStringToNumber(TIERS[f.weaponTier].material.emissiveHex);
              vfx.updateBladeTrail(f.id, bladeBase, bladeTip, bladeActive, trailHex, f.weaponTier);
              if (f.alive && !store.reducedMotion) {
                vfx.emitWeaponAura(bladeTip, f.weaponTier, dt);
              }
              if (f.alive && f.skidTimer > 0 && emitSkidDustNow) {
                vfxOriginA.x = f.x;
                vfxOriginA.y = 0.08;
                vfxOriginA.z = f.z;
                vfx.spawnDustPuffs(vfxOriginA, 3);
              }
              if (f.alive && f.spiritSurgeTimer > 0 && !store.reducedMotion) {
                vfxOriginA.x = f.x;
                vfxOriginA.y = 0.2;
                vfxOriginA.z = f.z;
                vfx.emitSpiritSurgeMotes(vfxOriginA, dt);
              }
              if (f.alive && f.zenOverdrive && !store.reducedMotion) {
                vfxOriginA.x = f.x;
                vfxOriginA.y = 0.25;
                vfxOriginA.z = f.z;
                vfx.emitZenOverdriveMotes(vfxOriginA, dt);
              }

              const showOverhead =
                f.alive &&
                !f.isPlayer &&
                (viewMode === '2d' || activeMatch.mode === 'ffa' || f.isAllyAcer);
              rig.updateOverheadHp(f.hitsRemaining, f.maxHits, showOverhead, activeCam.quaternion);
            }
            const ring = indicatorRings.get(f.id);
            if (ring) {
              ring.visible = f.alive;
              if (
                f.action === 'jump' &&
                f.jumpTargetX !== undefined &&
                f.jumpTargetZ !== undefined
              ) {
                ring.position.set(f.jumpTargetX, 0.08, f.jumpTargetZ);
                const slamPulse = 3.5 + Math.sin(elapsed * 26) * 0.25;
                ring.scale.setScalar(slamPulse);
              } else {
                ring.position.set(f.x, 0.04, f.z);
                const baseRingScale = f.isBoss ? 1.35 : 1.0;
                if (f.activeCounterPotion) {
                  const pulse = baseRingScale * (1.15 + Math.sin(elapsed * 16) * 0.12);
                  ring.scale.setScalar(pulse);
                } else {
                  ring.scale.setScalar(baseRingScale);
                }
              }
            }
          }

          // Sync 3D Projectiles & grenade blinking fuse ticks + glowing ember trails
          activeProjIds.clear();
          let minFuseRemaining = Infinity;
          emberTrailTimer += dt;
          const emitEmberNow = !store.reducedMotion && emberTrailTimer >= 0.036;
          if (emitEmberNow) emberTrailTimer = 0;
          for (let i = 0; i < activeMatch.projectiles.length; i++) {
            const p = activeMatch.projectiles[i];
            activeProjIds.add(p.id);
            let mesh = projectileMeshes.get(p.id);
            if (!mesh) {
              if (p.isArmorLightning) {
                const bolt = createLightningBoltGroup(p.boltColorHex ?? '#ffd700');
                bolt.group.userData.isArmorLightning = true;
                bolt.group.userData.boltColorHex = p.boltColorHex ?? '#ffd700';
                mesh = {
                  group: bolt.group,
                  weaponId: p.weaponId,
                  tierId: p.weaponTier,
                  spinAxis: 'none',
                  spinSpeed: 0,
                  dispose: bolt.dispose,
                };
              } else if (p.isLightningShuriken) {
                const star = createLightningShurikenGroup(p.boltColorHex ?? '#ffd700');
                mesh = {
                  group: star.group,
                  weaponId: p.weaponId,
                  tierId: p.weaponTier,
                  spinAxis: 'y',
                  spinSpeed: 22,
                  dispose: star.dispose,
                };
              } else if (p.isWindBlast) {
                const windGrp = createWindBlastGroup();
                windGrp.userData.isWindBlast = true;
                mesh = {
                  group: windGrp,
                  weaponId: p.weaponId,
                  tierId: p.weaponTier,
                  spinAxis: 'none',
                  spinSpeed: 0,
                  dispose: () => {},
                };
              } else if (p.isFireball) {
                const fb = createFireballGroup();
                mesh = {
                  group: fb.group,
                  weaponId: p.weaponId,
                  tierId: p.weaponTier,
                  spinAxis: 'none',
                  spinSpeed: 0,
                  dispose: fb.dispose,
                };
              } else {
                mesh = createProjectileMesh(p.weaponId, p.weaponTier);
              }
              battleGroup.add(mesh.group);
              projectileMeshes.set(p.id, mesh);
            }
            mesh.group.position.set(p.x, p.y, p.z);
            if (
              emitEmberNow &&
              (p.isArmorLightning ||
                p.isLightningShuriken ||
                p.isWindBlast ||
                p.isFireball ||
                p.weaponId === 'grenade' ||
                p.weaponId === 'grenade_launcher')
            ) {
              vfxOriginA.x = p.x;
              vfxOriginA.y = p.y;
              vfxOriginA.z = p.z;
              vfx.emitEmberTrail(
                vfxOriginA,
                p.isWindBlast
                  ? 0x5eead4
                  : p.isFireball
                    ? 0xff5a1f
                    : (p.isArmorLightning || p.isLightningShuriken) && p.boltColorHex
                      ? hexStringToNumber(p.boltColorHex)
                      : hexStringToNumber(TIERS[p.weaponTier].material.emissiveHex),
              );
            }
            if ((p.fuseTimer ?? 0) > 0) {
              const ft = p.fuseTimer ?? 0;
              if (ft < minFuseRemaining) minFuseRemaining = ft;
              const blinkScale = 1 + Math.sin(elapsed * 34) * 0.18;
              mesh.group.scale.setScalar(blinkScale);
            } else if (p.isPowerShot) {
              mesh.group.scale.setScalar(1.35);
            } else {
              mesh.group.scale.setScalar(1);
            }
            if (mesh.spinAxis === 'y') {
              mesh.group.rotation.y += mesh.spinSpeed * dt;
            } else if (mesh.spinAxis === 'x') {
              mesh.group.rotation.x += mesh.spinSpeed * dt;
            } else {
              mesh.group.rotation.y = Math.atan2(p.vx, p.vz);
              if (p.isWindBlast) {
                mesh.group.rotation.z += 14 * dt;
              }
            }
          }
          if (minFuseRemaining < Infinity) {
            const urgent = minFuseRemaining < 0.25;
            fuseTickTimer += dt;
            if (fuseTickTimer >= (urgent ? 0.11 : 0.18)) {
              fuseTickTimer = 0;
              soundEngine.playFuseTick(urgent);
            }
          } else {
            fuseTickTimer = 0.18;
          }
          for (const [id, mesh] of projectileMeshes.entries()) {
            if (!activeProjIds.has(id)) {
              if (mesh.group.userData.isArmorLightning) {
                vfx.spawnArmorLightningImpact(
                  mesh.group.position.x,
                  mesh.group.position.z,
                  (mesh.group.userData.boltColorHex as string | undefined) ?? '#ffd700',
                );
              } else if (mesh.group.userData.isWindBlast) {
                vfxOriginA.x = mesh.group.position.x;
                vfxOriginA.y = mesh.group.position.y;
                vfxOriginA.z = mesh.group.position.z;
                vfx.spawnHitSparks(vfxOriginA, 0x99f6e4);
              }
              battleGroup.remove(mesh.group);
              mesh.dispose();
              projectileMeshes.delete(id);
            }
          }

          // Sync Special Telegraph Warning Rings on the ground (+ Air Burn Skyfire Vortex pull swirl)
          activeCastIds.clear();
          vortexSwirlTimer += dt;
          const emitVortexNow = !store.reducedMotion && vortexSwirlTimer >= 0.22;
          if (emitVortexNow) vortexSwirlTimer = 0;
          for (let i = 0; i < activeMatch.specialCasts.length; i++) {
            const cast = activeMatch.specialCasts[i];
            if (cast.resolved) continue;
            activeCastIds.add(cast.id);
            if (
              emitVortexNow &&
              cast.abilityId === 'air_burn' &&
              cast.telegraphDuration - cast.elapsed <= 0.6
            ) {
              vfxOriginA.x = cast.targetX;
              vfxOriginA.y = 0.08;
              vfxOriginA.z = cast.targetZ;
              vfx.spawnVortexSwirl(vfxOriginA, cast.radius + 2.0);
            }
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

          // Sync 3D Spirit Orb, Lava Rise Molten Hazard Zones & Shadow King Expanding Rings (zero allocations)
          vfx.updateSpiritOrb(
            Boolean(activeMatch.spiritOrb?.active),
            activeMatch.spiritOrb?.x ?? 0,
            activeMatch.spiritOrb?.z ?? 0,
            elapsed,
          );

          hazardScratchView.length = 0;
          const hzList = activeMatch.hazardZones;
          for (let i = 0; i < hzList.length && i < hazardScratchSlots.length; i++) {
            const hz = hzList[i];
            const slot = hazardScratchSlots[i];
            slot.x = hz.x;
            slot.z = hz.z;
            slot.radius = hz.radius;
            slot.remaining = hz.remaining;
            slot.duration = hz.maxDuration;
            hazardScratchView.push(slot);
          }
          vfx.updateHazardZones(hazardScratchView, activeMatch.elapsedTime);

          bossRingScratchView.length = 0;
          const brList = activeMatch.bossRings;
          for (let i = 0; i < brList.length && i < bossRingScratchSlots.length; i++) {
            const br = brList[i];
            const slot = bossRingScratchSlots[i];
            slot.x = br.x;
            slot.z = br.z;
            slot.currentRadius = br.radius;
            slot.maxRadius = br.maxRadius;
            bossRingScratchView.push(slot);
          }
          vfx.updateBossRings(bossRingScratchView, activeMatch.elapsedTime);
          vfx.updateStormRing(
            Boolean(activeMatch.stormActive),
            activeMatch.stormRadius,
            activeMatch.elapsedTime,
          );
          vfx.updateDungeonGate(
            activeMatch.mode === 'dungeon',
            Boolean(activeMatch.dungeonGateOpen),
            activeMatch.dungeonGateX ?? 0,
            activeMatch.dungeonGateZ ?? -19.5,
            activeMatch.elapsedTime,
          );

          vfx.update(dt);
        }

        const baseBattleFov = computeBattleCameraTargets(activeMatch, viewMode, store.reducedMotion);
        targetFov = applyKoFinishCameraZoom(activeMatch, baseBattleFov, store.reducedMotion);
      } else {
        // Title / Armory Showcase Phase (Always medium heroic framing — zero high aerial slab exposure)
        if (fighterRigs.size > 0) {
          clearBattleEntities();
          activeMatchNonce = -1;
        }
        battleGroup.visible = false;
        showcaseGroup.visible = true;
        hideAllEdgeIndicators();

        const profile = store.getActiveProfile();
        const showcaseArmor =
          phase === 'armory' && store.armoryPreviewArmor
            ? store.armoryPreviewArmor
            : profile.equippedArmor;
        const showcaseWeapon =
          phase === 'armory' && store.armoryPreviewWeapon
            ? store.armoryPreviewWeapon
            : profile.equippedWeapon;
        const showcaseWeaponTier =
          phase === 'armory' && store.armoryPreviewArmor
            ? store.armoryPreviewArmor
            : profile.equippedWeaponTier;

        ensureShowcaseRig(
          showcaseArmor,
          showcaseWeapon,
          profile.position,
          showWireframe,
        );

        // React to Armory equip / buy / preview / Test Swing / Test Special triggers
        const previewEv = store.armoryPreviewEvent;
        if (previewEv && previewEv.nonce !== lastPreviewNonce) {
          lastPreviewNonce = previewEv.nonce;
          const previewTier = previewEv.tierId ?? showcaseArmor;
          const previewWeapon = previewEv.weaponId ?? showcaseWeapon;
          const previewAbility = previewEv.abilityId ?? profile.equippedSpecial;
          const tierHex = hexStringToNumber(TIERS[previewTier].material.emissiveHex);

          if (previewEv.kind === 'weapon_flourish') {
            showcaseAnimKind = 'weapon_flourish';
            showcaseAnimTimer = 0;
            showcaseAnimDuration = 0.68;
            soundEngine.playWeaponAttack(previewWeapon, 2, 3);
            vfxOriginA.x = 0;
            vfxOriginA.y = 1.25;
            vfxOriginA.z = 0.9;
            vfx.spawnMeleeSlash(vfxOriginA, 0, tierHex);
            arena.addBlastImpulse(0, 0, 4.5, 0.8);
          } else if (previewEv.kind === 'armor_equip') {
            showcaseAnimKind = 'armor_equip';
            showcaseAnimTimer = 0;
            showcaseAnimDuration = 0.58;
            soundEngine.playArmorImpact(previewTier, true);
            vfxOriginA.x = 0;
            vfxOriginA.y = 1.35;
            vfxOriginA.z = 0;
            vfx.spawnAnimeCrossFlash(vfxOriginA, tierHex, 1.35);
            vfxOriginA.y = 0.15;
            vfx.spawnPotionBarrier(vfxOriginA, 'gold_resistance_potion');
            arena.addBlastImpulse(0, 0, 5.2, 0.95);
          } else if (previewEv.kind === 'special_preview') {
            showcaseAnimKind = 'special_preview';
            showcaseAnimTimer = 0;
            showcaseAnimDuration = 1.05;
            showcaseSpecialAbility = previewAbility;
            soundEngine.playSpecialResolve(previewAbility);
            if (previewAbility === 'lava_rise') {
              vfxOriginA.x = 0;
              vfxOriginA.y = 0.1;
              vfxOriginA.z = 2.0;
              vfx.spawnLavaRise(vfxOriginA);
            } else if (previewAbility === 'air_burn') {
              vfxOriginA.x = 0;
              vfxOriginA.y = 0.1;
              vfxOriginA.z = 0.3;
              vfx.spawnAirBurn(vfxOriginA);
            } else {
              vfxOriginB.x = 0;
              vfxOriginB.y = 1.4;
              vfxOriginB.z = 0.5;
              vfxOriginA.x = 0;
              vfxOriginA.y = 1.2;
              vfxOriginA.z = 7.5;
              vfx.spawnGoldShot(vfxOriginB, vfxOriginA);
            }
            arena.addBlastImpulse(0, 0, 8.0, 1.6);
          }
        }

        if (showcaseRig) {
          showcaseRig.root.position.set(0, 0, 0);
          // In 2.5D mode, face cleanly in heroic side-profile toward the right (-Z) like a 2.5D fighter select!
          showcaseRig.root.rotation.y = viewMode === '2.5d' ? Math.PI * 0.84 : 0;

          if (showcaseAnimKind !== 'idle') {
            showcaseAnimTimer += dt;
            const prog = Math.min(1, showcaseAnimTimer / Math.max(showcaseAnimDuration, 0.1));
            const tierHex = hexStringToNumber(TIERS[showcaseWeaponTier].material.emissiveHex);

            if (showcaseAnimKind === 'weapon_flourish') {
              const w = showcaseWeapon;
              const animState: SamuraiAnimState =
                w === 'spear' || w === 'trident'
                  ? 'melee_thrust'
                  : w === 'axe'
                    ? 'melee_cleave'
                    : w === 'bow' || w === 'crossbow' || w === 'grenade_launcher'
                      ? 'ranged_aim'
                      : w === 'grenade' || w === 'shurikens'
                        ? 'ranged_throw'
                        : 'melee_slash';
              updateSamuraiAnimation(
                showcaseRig,
                { state: animState, progress: prog, comboStep: 2 },
                dt,
              );
              sampleWeaponBladeWorld(showcaseRig, bladeBase, bladeTip);
              vfx.updateBladeTrail(
                'showcase',
                bladeBase,
                bladeTip,
                prog < 0.88,
                tierHex,
                showcaseWeaponTier,
              );
            } else if (showcaseAnimKind === 'special_preview') {
              updateSamuraiAnimation(
                showcaseRig,
                {
                  state: 'special_cast',
                  progress: prog,
                  specialAbility: showcaseSpecialAbility,
                },
                dt,
              );
              sampleWeaponBladeWorld(showcaseRig, bladeBase, bladeTip);
              vfx.updateBladeTrail('showcase', bladeBase, bladeTip, false);
            } else {
              updateSamuraiAnimation(showcaseRig, { state: 'victory', progress: prog }, dt);
              sampleWeaponBladeWorld(showcaseRig, bladeBase, bladeTip);
              vfx.updateBladeTrail('showcase', bladeBase, bladeTip, false);
            }

            if (showcaseAnimTimer >= showcaseAnimDuration) {
              showcaseAnimKind = 'idle';
              showcaseAnimTimer = 0;
              sampleWeaponBladeWorld(showcaseRig, bladeBase, bladeTip);
              vfx.updateBladeTrail('showcase', bladeBase, bladeTip, false);
            }
          } else {
            updateSamuraiAnimation(showcaseRig, 'idle', dt);
            sampleWeaponBladeWorld(showcaseRig, bladeBase, bladeTip);
            vfx.updateBladeTrail('showcase', bladeBase, bladeTip, false);
          }

          if (!store.reducedMotion) {
            vfx.emitWeaponAura(bladeTip, showcaseWeaponTier, dt);
          }
        }

        if (!showcaseDragging) {
          showcaseYaw += dt * 0.28;
        }
        const isPortraitShowcase = camera.aspect < 0.78;
        const isDesktopArmory = phase === 'armory' && camera.aspect >= 1.1;
        const lookShiftX = isDesktopArmory ? 1.55 : 0;

        if (viewMode === '2.5d') {
          // TRUE Orthographic 2.5D side-profile showcase (crisp parallel ground extending cleanly to bottom edge!)
          targetOrthoHalfH = (isPortraitShowcase ? 3.25 : 2.65) * showcaseZoom;
          const zShift = isDesktopArmory ? -1.25 : 0;
          const showcaseLookY = isPortraitShowcase ? 1.35 : 1.48;
          const showcaseCamOffsetY = Math.max(2.6, targetOrthoHalfH * 0.92);
          camTargetPos.set(18.5, showcaseLookY + showcaseCamOffsetY, zShift);
          lookTargetPos.set(0, showcaseLookY, zShift);
          targetFov = 30;
        } else if (viewMode === '2d') {
          // TRUE overhead top-down 2D Arcade bird's-eye view (near-90° vertical, FOV 28)
          const topY = (isPortraitShowcase ? 16.5 : 14.0) * showcaseZoom;
          camTargetPos.set(lookShiftX, topY, 1.0);
          lookTargetPos.set(lookShiftX, 0.2, 0);
          targetFov = 28;
        } else {
          // Heroic 3D 3rd-person turntable showcase (centered in open mobile viewport window)
          const r = (isPortraitShowcase ? 6.6 : 6.0) * showcaseZoom;
          camTargetPos.set(
            Math.sin(showcaseYaw) * r + lookShiftX,
            (isPortraitShowcase ? 2.25 : 2.45) * Math.sqrt(showcaseZoom),
            Math.cos(showcaseYaw) * r,
          );
          lookTargetPos.set(lookShiftX, isPortraitShowcase ? 1.05 : 1.35, 0);
          targetFov = 44;
        }

        vfx.updateSpiritOrb(false, 0, 0, elapsed);
        vfx.updateHazardZones(EMPTY_HAZARDS, elapsed);
        vfx.updateBossRings(EMPTY_BOSS_RINGS, elapsed);
        vfx.updateStormRing(false, 24, elapsed);
        vfx.updateDungeonGate(false, false, 0, -19.5, elapsed);
        vfx.update(dt);
      }

      // Smooth camera interpolation + dramatic parry/clash FOV punch + subtle hit-shake
      const camLerp = 1 - Math.exp(-8 * dt);
      camPos.lerp(camTargetPos, camLerp);
      lookPos.lerp(lookTargetPos, camLerp);

      if (cameraPunch > 0.001 && !store.reducedMotion) {
        cameraPunch = Math.max(0, cameraPunch - dt * 4.2);
      } else if (store.reducedMotion) {
        cameraPunch = 0;
      }

      if (impactFlashAlpha > 0.001) {
        impactFlashAlpha = Math.max(0, impactFlashAlpha - dt * 3.6);
        const flashEl = impactFlashRef.current;
        if (flashEl) {
          flashEl.style.opacity = impactFlashAlpha > 0.01 ? impactFlashAlpha.toFixed(2) : '0';
        }
      }

      const useOrtho25D =
        viewMode === '2.5d' &&
        !(
          phase === 'battle' &&
          activeMatch &&
          ((isBossMode(activeMatch.mode) &&
            activeMatch.phase === 'intro' &&
            activeMatch.introTimer > 0.55) ||
            (activeMatch.phase === 'ended' && activeMatch.outcome === 'victory'))
        );

      const punchedFov = Math.max(22, targetFov - cameraPunch * 8.0);
      if (Math.abs(camera.fov - punchedFov) > 0.05) {
        camera.fov += (punchedFov - camera.fov) * camLerp;
        camera.updateProjectionMatrix();
      }

      const punchedOrthoH = Math.max(1.8, targetOrthoHalfH * (1 - cameraPunch * 0.14));
      orthoHalfH += (punchedOrthoH - orthoHalfH) * camLerp;
      const aspNow = Math.max(camera.aspect, 0.42);
      orthoCam.left = -orthoHalfH * aspNow;
      orthoCam.right = orthoHalfH * aspNow;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();

      activeCam = useOrtho25D ? orthoCam : camera;

      if (shakeTrauma > 0.001 && !pausedRef.current && !store.paused && !store.reducedMotion) {
        const shake = shakeTrauma * shakeTrauma * 0.42;
        activeCam.position.set(
          camPos.x + Math.sin(elapsed * 57) * shake,
          camPos.y + Math.cos(elapsed * 63) * shake * 0.7,
          camPos.z + Math.sin(elapsed * 49) * shake,
        );
        shakeTrauma = Math.max(0, shakeTrauma - dt * 2.6);
      } else {
        if (store.reducedMotion) shakeTrauma = 0;
        activeCam.position.copy(camPos);
      }
      activeCam.lookAt(lookPos);

      if (phase === 'battle' && activeMatch) {
        updateEdgeIndicators(activeMatch);
        updateFloatingPopups(pausedRef.current || store.paused ? 0 : dt, store.reducedMotion);
      } else {
        clearAllPopups();
      }

      // Update Woodblock Ink-Edge & Washi Paper post-processing uniforms (zero allocations)
      if (postImpactFlash > 0.001 && !store.reducedMotion) {
        postImpactFlash = Math.max(0, postImpactFlash - dt * 5.2);
      } else if (store.reducedMotion) {
        postImpactFlash = 0;
      }
      inkPass.uniforms.uTime.value = elapsed;
      inkPass.uniforms.uEdgeStrength.value = 0.0;
      inkPass.uniforms.uImpactFlash.value = store.reducedMotion ? 0 : postImpactFlash;
      const targetBloom = BLOOM_BY_MOOD[desiredAtmosphere] + (store.reducedMotion ? 0 : postImpactFlash * 0.14);
      inkPass.uniforms.uBloomStrength.value +=
        (targetBloom - inkPass.uniforms.uBloomStrength.value) * moodAlpha;
      (inkPass.uniforms.uWarmTint.value as THREE.Color).lerp(
        WARM_TINT_PALETTES[desiredAtmosphere],
        moodAlpha,
      );

      renderPass.camera = activeCam;
      composer.render();

      frameCount++;
      statsTimer += dt;
      if (statsTimer >= 0.5) {
        const fps = Math.round(frameCount / statsTimer);
        const drawCalls = renderer.info.render.calls;
        const triangles = renderer.info.render.triangles;
        useGameStore.getState().setTelemetry({
          fps,
          drawCalls,
          triangles,
        });
        (
          window as unknown as {
            __bgRenderInfo?: {
              fps: number;
              drawCalls: number;
              triangles: number;
              geometries: number;
              textures: number;
            };
          }
        ).__bgRenderInfo = {
          fps,
          drawCalls,
          triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
        };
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
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);

      clearBattleEntities();
      if (showcaseRig) {
        showcaseGroup.remove(showcaseRig.root);
        showcaseRig.dispose();
        showcaseRig = null;
      }
      sharedIndicatorGeo.dispose();
      sharedTelegraphGeo.dispose();
      aimOuterGeo.dispose();
      aimOuterMat.dispose();
      aimBlastGeo.dispose();
      aimBlastMat.dispose();
      weather.dispose();
      vfx.dispose();
      arena.dispose();
      composer.dispose();
      envRT.dispose();
      renderer.dispose();
      delete (window as unknown as { __bgRenderInfo?: unknown }).__bgRenderInfo;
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
    >
      {/* Zero-re-render GPU-composited combat impact vignette flash (crimson hit / cyan parry / gold riposte) */}
      <div
        ref={impactFlashRef}
        aria-hidden="true"
        style={{ opacity: 0, willChange: 'opacity' }}
        className="pointer-events-none fixed inset-0 z-15"
      />
      {/* Off-screen enemy / boss / ally edge indicators & 3D-projected floating combat popups (zero React re-renders) */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {Array.from({ length: MAX_EDGE_INDICATORS }, (_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              indicatorElsRef.current[idx] = el;
            }}
            style={{ display: 'none' }}
            className="font-stat absolute left-0 top-0 items-center gap-1 border-2 bg-[#14100e]/95 px-2 py-0.5 text-[10px] font-extrabold tracking-wider shadow-[2px_3px_0_rgba(0,0,0,0.8)]"
          >
            <span className="inline-block text-xs leading-none">➤</span>
            <span />
          </div>
        ))}
        {Array.from({ length: MAX_FLOATING_POPUPS }, (_, idx) => (
          <div
            key={`popup-${idx}`}
            ref={(el) => {
              popupElsRef.current[idx] = el;
            }}
            style={{ display: 'none', willChange: 'transform, opacity' }}
            className="font-brush absolute left-0 top-0 items-center justify-center border-2 bg-[#14100e]/95 px-2.5 py-0.5 text-[11px] uppercase tracking-[0.08em] shadow-[3px_4px_0_rgba(0,0,0,0.85)]"
          />
        ))}
      </div>
    </div>
  );
}
