import * as THREE from 'three';

export interface Vec3Like {
  x: number;
  y?: number;
  z: number;
}

export interface HazardZoneVisual {
  x: number;
  z: number;
  radius: number;
  remaining: number;
  duration: number;
}

export interface BossRingVisual {
  x: number;
  z: number;
  currentRadius: number;
  maxRadius: number;
  thickness?: number;
}

export type GroundDecalKind = 'scorch' | 'crack' | 'fissure' | 'blood_splat' | 'blood_pool';
export type KoStormMood = 'day' | 'sunset' | 'twilight' | 'shadow_king' | 'dungeon';

export interface CombatVfxManager {
  group: THREE.Group;
  spawnLavaRise: (origin: Vec3Like) => void;
  spawnGoldShot: (from: Vec3Like, to: Vec3Like) => void;
  spawnAirBurn: (origin: Vec3Like) => void;
  spawnPotionBarrier: (origin: Vec3Like, potionType?: string) => void;
  spawnMeleeSlash: (
    origin: Vec3Like,
    yaw: number,
    colorHex?: number,
    scale?: number,
    comboStep?: number
  ) => void;
  spawnHitSparks: (origin: Vec3Like, colorHex?: number) => void;
  spawnBloodSplatter: (origin: Vec3Like, heavy?: boolean, dirX?: number, dirZ?: number) => void;
  /** Occasional dark crimson droplets falling onto the grass from heavily wounded fighters */
  emitWoundDrip: (origin: Vec3Like, dt: number) => void;
  spawnExplosion: (origin: Vec3Like, radius?: number) => void;
  spawnKoShockwave: (origin: Vec3Like, colorHex?: number) => void;
  /** Mood-aware slow-mo KO storm (sakura petals / autumn maple / lunar mist / volcanic embers) */
  spawnKoStorm: (origin: Vec3Like, mood?: KoStormMood) => void;
  /** Live elemental weapon aura particles shed off weapon tipWorld (0 new draw calls, 0 allocations) */
  emitWeaponAura: (tipWorld: Vec3Like, tierId: string, dt: number) => void;
  /** Glowing ember + dark smoke wake trail behind grenades & grenade launcher shells */
  emitEmberTrail: (origin: Vec3Like, colorHex?: number) => void;
  /** Phase C: Pooled 3D Contested Spirit Orb at (x, z) — call every frame with active flag */
  updateSpiritOrb: (active: boolean, x: number, z: number, elapsed: number) => void;
  /** Phase C: Radiant golden-vermilion burst when a fighter claims the Spirit Orb */
  spawnSpiritOrbPickup: (origin: Vec3Like) => void;
  /** Phase C: Stone chips + steel-on-stone spark burst when a projectile hits a shrine pillar */
  spawnPillarImpact: (origin: Vec3Like) => void;
  /** Master Roadmap Phase 1: 12-Tier elemental 3rd-hit finisher signature VFX (scorch / chain-lightning / shadow / radiant crescent) */
  spawnTierFinisher: (origin: Vec3Like, tierId: string, chainTarget?: Vec3Like) => void;
  /** Master Roadmap Phase 1: Rising golden-vermilion Spirit Surge aura motes around a surged warrior */
  emitSpiritSurgeMotes: (origin: Vec3Like, dt: number) => void;
  /** Lead Gameplay 10x Phase 1: Stone-shatter dust + shockwave ring burst on Wall-Slam / Pillar-Slam */
  spawnWallSlamBurst: (x: number, z: number, isPillar?: boolean) => void;
  /** Lead Gameplay 10x Phase 1: Golden-crimson Zen Overdrive rising aura motes */
  emitZenOverdriveMotes: (origin: Vec3Like, dt: number) => void;
  /** Lead Gameplay 10x Phase 2: Pooled lingering Lava Rise molten hazard zones */
  updateHazardZones: (zones: ReadonlyArray<HazardZoneVisual>, elapsed: number) => void;
  /** Lead Gameplay 10x Phase 2: Air Burn inward-pulling Skyfire Vortex funnel */
  spawnVortexSwirl: (origin: Vec3Like, radius?: number) => void;
  /** Lead Gameplay 10x Phase 2: Gold Shot piercing 22u golden rail-beam corridor */
  spawnGoldBeamCorridor: (
    originX: number,
    originZ: number,
    targetX: number,
    targetZ: number,
    length?: number
  ) => void;
  /** Lead Gameplay 10x Phase 2: Pooled Shadow King expanding crimson-obsidian shockwave rings */
  updateBossRings: (rings: ReadonlyArray<BossRingVisual>, elapsed: number) => void;
  /** Lead Gameplay 10x Phase 3: Glowing crimson FFA Sudden-Death Storm Ring boundary (0 idle draw calls) */
  updateStormRing: (active: boolean, radius: number, elapsed: number) => void;
  /** Armor-Enabled Lightning Shooting: crackling electric cast ring + directional forward arc sparks */
  spawnArmorLightningCast: (x: number, z: number, angle: number, colorHex?: string | number) => void;
  /** Armor-Enabled Lightning Shooting: crackling electric impact cross-flash + double shock-rings + zig-zag sparks */
  spawnArmorLightningImpact: (x: number, z: number, colorHex?: string | number) => void;
  /** Boss II Shadow Warlord: blazing furnace fireball cast flash + launch ring + fiery embers */
  spawnFireballCast: (x: number, z: number, angle: number) => void;
  /** Boss IV Shadow Inferno: fiery upward ignition ring + rising sparks on parabolic jump launch */
  spawnBossJumpLaunch: (x: number, z: number) => void;
  /** Boss IV Shadow Inferno: explosive fiery crater shockwave + debris + molten fissure on jump slam */
  spawnBossJumpSlam: (x: number, z: number, radius?: number) => void;
  /** Dungeon Crawl: Stone North Archway / Portal Gate (dim crimson when locked, emerald-gold beacon when open) */
  updateDungeonGate: (active: boolean, open: boolean, x: number, z: number, elapsed: number) => void;
  /** Ultimate Move "Storm": vertical sky-to-ground jagged lightning pillars + swirling cyan-gold storm vortex + 36 sparks */
  spawnStormTempest: (
    x: number,
    z: number,
    radius: number,
    boltTargets: ReadonlyArray<{ x: number; z: number }>
  ) => void;
  spawnDashAfterimage: (origin: Vec3Like, yaw: number, colorHex?: number) => void;
  /** Phase 1 & Interplay VFX */
  spawnPerfectParry: (origin: Vec3Like) => void;
  spawnGuardBlock: (origin: Vec3Like, yaw?: number) => void;
  spawnGuardShatter: (origin: Vec3Like) => void;
  spawnWeaponClash: (origin: Vec3Like) => void;
  spawnHeavyWindup: (origin: Vec3Like, colorHex?: number) => void;
  spawnDustPuffs: (origin: Vec3Like, count?: number, colorHex?: number) => void;
  spawnRageTransition: (origin: Vec3Like) => void;
  /** Champion Victory celebration fountain: golden star burst + radiant ring + swirling sakura petals (0 extra draw calls) */
  spawnVictoryCelebration: (origin: Vec3Like) => void;
  /** 40ms anime 4-point impact cross-flash + strike-plane shock-ring */
  spawnAnimeCrossFlash: (origin: Vec3Like, colorHex?: number, scale?: number) => void;
  /** 16-segment blade-mounted dynamic ribbon trail with 12-tier elemental signatures */
  updateBladeTrail: (
    entityId: string,
    baseWorld: Vec3Like,
    tipWorld: Vec3Like,
    active: boolean,
    colorHex?: number,
    tierId?: string
  ) => void;
  /** Rechargeable Smoke Bomb: billowing 3D multi-puff sumi-e smoke cloud (0 PointLights, 0 allocations) */
  spawnSmokeCloud: (x: number, z: number, radius?: number, duration?: number) => void;
  /** 16-slot pooled polygonOffset ground decals (scorch / crack / molten fissure) */
  spawnGroundDecal: (origin: Vec3Like, kind?: GroundDecalKind, scale?: number) => void;
  update: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

/** Dual-blend 512-slot GPU particle pool (2 draw calls total) */
export const ADDITIVE_PARTICLE_COUNT = 320;
export const ALPHA_PARTICLE_COUNT = 192;
export const GROUND_DECAL_COUNT = 16;
const RIBBON_POOL_SIZE = 6;
const RIBBON_RAW_SAMPLES = 9;
const RIBBON_SEGMENTS = 16;

interface LavaSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  poolGlow: THREE.Mesh;
  poolMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  spires: THREE.Mesh[];
  coreSpires: THREE.Mesh[];
  crustMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshBasicMaterial;
}

interface GoldShotSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  chargeSphere: THREE.Mesh;
  chargeMat: THREE.MeshBasicMaterial;
  innerBeam: THREE.Mesh;
  innerBeamMat: THREE.MeshBasicMaterial;
  outerBeam: THREE.Mesh;
  outerBeamMat: THREE.MeshBasicMaterial;
  shockRings: THREE.Mesh[];
  shockRingMat: THREE.MeshBasicMaterial;
  impactRing: THREE.Mesh;
  impactMat: THREE.MeshBasicMaterial;
  orbs: THREE.Mesh[];
  orbMat: THREE.MeshBasicMaterial;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
}

interface GroundDecalSlot {
  active: boolean;
  age: number;
  duration: number;
  baseScale: number;
  growDuration: number;
  startScaleFactor: number;
  baseOpacity: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

interface AirBurnSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  rings: THREE.Mesh[];
  ringMat: THREE.MeshBasicMaterial;
  core: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
}

interface BarrierSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  dome: THREE.Mesh;
  domeMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

interface SlashSlot {
  active: boolean;
  age: number;
  duration: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseYaw: number;
  baseScale: number;
  sweepDir: number;
}

interface ExplosionSlot {
  active: boolean;
  age: number;
  duration: number;
  maxRadius: number;
  root: THREE.Group;
  flashCore: THREE.Mesh;
  flashMat: THREE.MeshBasicMaterial;
  sphere: THREE.Mesh;
  sphereMat: THREE.MeshBasicMaterial;
  smokeCloud: THREE.Mesh;
  smokeMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

interface DashSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  mat: THREE.MeshBasicMaterial;
}

interface KoSlot {
  active: boolean;
  age: number;
  duration: number;
  root: THREE.Group;
  pillarCore: THREE.Mesh;
  pillarCoreMat: THREE.MeshBasicMaterial;
  pillarAura: THREE.Mesh;
  pillarAuraMat: THREE.MeshBasicMaterial;
  ringInner: THREE.Mesh;
  ringOuter: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

interface BurstRingSlot {
  active: boolean;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
  root: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  flash: THREE.Mesh;
  flashMat: THREE.MeshBasicMaterial;
}

interface CrossFlashSlot {
  active: boolean;
  age: number;
  duration: number;
  baseScale: number;
  root: THREE.Group;
  starMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

interface RibbonSlot {
  entityId: string;
  fadeTimer: number;
  sampleCount: number;
  emitCounter: number;
  colorR: number;
  colorG: number;
  colorB: number;
  mesh: THREE.Mesh;
  posAttr: THREE.BufferAttribute;
  colAttr: THREE.BufferAttribute;
  mat: THREE.MeshBasicMaterial;
  baseHist: Float32Array;
  tipHist: Float32Array;
}

function createRadialGlowTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlashGradientTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(0.85, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHexShieldTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  const r = 16;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = cx + Math.cos(a) * (r - 1.5);
        const py = cy + Math.sin(a) * (r - 1.5);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundDecalTexture(kind: GroundDecalKind, size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  if (kind === 'scorch') {
    const grad = ctx.createRadialGradient(half, half, 4, half, half, half * 0.92);
    grad.addColorStop(0.0, 'rgba(18, 12, 10, 0.92)');
    grad.addColorStop(0.45, 'rgba(32, 22, 16, 0.65)');
    grad.addColorStop(0.78, 'rgba(48, 30, 18, 0.22)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'blood_splat') {
    // Organic asymmetric multi-droplet arterial splatter
    const coreGrad = ctx.createRadialGradient(half, half, 2, half, half, half * 0.42);
    coreGrad.addColorStop(0.0, 'rgba(66, 4, 10, 0.92)');
    coreGrad.addColorStop(0.55, 'rgba(116, 10, 20, 0.72)');
    coreGrad.addColorStop(1.0, 'rgba(92, 6, 14, 0.0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(half, half, half * 0.36, half * 0.26, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Scattered organic blood droplets & directional streaks
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + ((i * 37) % 10) * 0.05;
      const dist = half * (0.24 + ((i * 19) % 11) * 0.058);
      const rx = 2.5 + ((i * 13) % 7) * 1.1;
      const ry = 1.6 + ((i * 7) % 5) * 0.65;
      const dx = half + Math.cos(a) * dist;
      const dy = half + Math.sin(a) * dist;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(59, 3, 8, 0.88)' : 'rgba(132, 12, 24, 0.78)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, rx, ry, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'blood_pool') {
    // Glossy dark-crimson expanding pool beneath a fallen samurai
    ctx.save();
    ctx.translate(half, half);
    ctx.beginPath();
    const lobes = 24;
    for (let i = 0; i <= lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const wobble = 0.76 + Math.sin(a * 3 + 0.5) * 0.09 + Math.cos(a * 5 - 0.8) * 0.06;
      const r = half * wobble;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const poolGrad = ctx.createRadialGradient(-half * 0.08, -half * 0.06, 4, 0, 0, half * 0.86);
    poolGrad.addColorStop(0.0, 'rgba(42, 2, 6, 0.96)');
    poolGrad.addColorStop(0.48, 'rgba(84, 6, 14, 0.92)');
    poolGrad.addColorStop(0.82, 'rgba(116, 10, 20, 0.72)');
    poolGrad.addColorStop(1.0, 'rgba(72, 4, 10, 0.0)');
    ctx.fillStyle = poolGrad;
    ctx.fill();

    // Subtle wet specular sheen crescent on the dark pool
    ctx.fillStyle = 'rgba(195, 58, 70, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-half * 0.16, -half * 0.14, half * 0.24, half * 0.11, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Cracked earth or spider-webbing glowing molten fissure spokes
    const isFissure = kind === 'fissure';
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half * 0.9);
    grad.addColorStop(0.0, isFissure ? 'rgba(255, 130, 28, 0.94)' : 'rgba(28, 22, 18, 0.84)');
    grad.addColorStop(0.38, isFissure ? 'rgba(180, 42, 10, 0.72)' : 'rgba(36, 28, 22, 0.48)');
    grad.addColorStop(0.74, isFissure ? 'rgba(34, 14, 10, 0.45)' : 'rgba(24, 18, 14, 0.2)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const spokes = isFissure ? 10 : 8;
    // Outer scorched fracture rim
    ctx.strokeStyle = isFissure ? 'rgba(255, 120, 20, 0.92)' : 'rgba(14, 10, 8, 0.9)';
    ctx.lineWidth = isFissure ? 3.8 : 2.6;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2 + (i % 2) * 0.16;
      const r1 = half * 0.34;
      const r2 = half * (0.68 + (i % 3) * 0.09);
      const m1x = half + Math.cos(a + 0.14) * r1;
      const m1y = half + Math.sin(a + 0.14) * r1;
      const e1x = half + Math.cos(a - 0.09) * r2;
      const e1y = half + Math.sin(a - 0.09) * r2;
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(m1x, m1y);
      ctx.lineTo(e1x, e1y);
      ctx.stroke();

      // Spider-webbing secondary forked cracks + concentric web arcs for fissure
      if (isFissure) {
        const branchA = a + (i % 2 === 0 ? 0.44 : -0.44);
        const bx = m1x + Math.cos(branchA) * (half * 0.34);
        const by = m1y + Math.sin(branchA) * (half * 0.34);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(m1x, m1y);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Concentric magma web connector to next spoke
        const nextA = ((i + 1) / spokes) * Math.PI * 2 + ((i + 1) % 2) * 0.16;
        const nx = half + Math.cos(nextA + 0.14) * r1;
        const ny = half + Math.sin(nextA + 0.14) * r1;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(m1x, m1y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.lineWidth = 3.8;
      }
    }

    // White-gold molten inner veins for spider-webbing Lava Rise fissures
    if (isFissure) {
      ctx.strokeStyle = 'rgba(255, 232, 128, 0.96)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2 + (i % 2) * 0.16;
        const r1 = half * 0.34;
        const r2 = half * (0.64 + (i % 3) * 0.08);
        ctx.beginPath();
        ctx.moveTo(half, half);
        ctx.lineTo(half + Math.cos(a + 0.14) * r1, half + Math.sin(a + 0.14) * r1);
        ctx.lineTo(half + Math.cos(a - 0.09) * r2, half + Math.sin(a - 0.09) * r2);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBladeRibbonTexture(size = 64): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Calligraphic Sumi-e brush stroke texture: ragged bristle streaks + feathered hilt -> razor tip
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1); // 0 = hilt, 1 = razor tip
    const bristle = 0.84 + Math.sin(v * 29) * 0.16;
    const vAlpha =
      v < 0.68
        ? Math.pow(v / 0.68, 1.6) * 0.8 * bristle
        : v < 0.92
          ? 0.82 + ((v - 0.68) / 0.24) * 0.18
          : Math.max(0, (1 - v) / 0.08);
    // Darker sumi-e ink edge near the inner bristle band, pure bright pigment at the razor tip
    const inkEdge = v < 0.36 ? 0.35 + (v / 0.36) * 0.65 : 1.0;
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const leadIn = u < 0.06 ? u / 0.06 : 1.0;
      const tailOut = Math.pow(1 - u, 1.8) * (0.85 + Math.sin(u * 19 + v * 11) * 0.15);
      const alpha = Math.max(0, Math.min(1, vAlpha * leadIn * tailOut));
      const idx = (y * size + x) * 4;
      const cVal = Math.round(255 * inkEdge);
      data[idx + 0] = cVal;
      data[idx + 1] = cVal;
      data[idx + 2] = cVal;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function parseHexColor(colorHex: string | number | undefined, fallback: number): number {
  if (typeof colorHex === 'number' && Number.isFinite(colorHex)) return colorHex;
  if (typeof colorHex === 'string') {
    const cleaned = colorHex.trim().replace(/^#/, '');
    const parsed = Number.parseInt(cleaned, 16);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

/**
 * Builds a jagged 3D lightning bolt BufferGeometry oriented along +Z (z = -1.15 .. +1.15).
 */
export function buildLightningBoltGeometry(radius = 0.08): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, -1.15),
    new THREE.Vector3(-0.16, 0.1, -0.72),
    new THREE.Vector3(0.18, -0.09, -0.32),
    new THREE.Vector3(-0.14, 0.13, 0.08),
    new THREE.Vector3(0.19, -0.07, 0.52),
    new THREE.Vector3(-0.08, 0.06, 0.86),
    new THREE.Vector3(0.0, 0.0, 1.15),
  ]);
  return new THREE.TubeGeometry(curve, 18, radius, 5, false);
}

/**
 * Creates a jagged, glowing 3D lightning bolt projectile mesh (outer aura + white-hot core + forks + tip,
 * oriented along +Z, zero PointLights, clean dispose()).
 */
export function createLightningBoltGroup(
  colorHex: string | number = 0x38bdf8,
  coreHex: string | number = 0xffffff
): { group: THREE.Group; dispose: () => void } {
  const boltColor = parseHexColor(colorHex, 0x38bdf8);
  const innerColor = parseHexColor(coreHex, 0xffffff);

  const root = new THREE.Group();
  root.name = 'armor_lightning_bolt';

  const outerGeo = buildLightningBoltGeometry(0.085);
  const coreGeo = buildLightningBoltGeometry(0.036);

  const forkACurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, -0.09, -0.32),
    new THREE.Vector3(0.36, 0.12, -0.04),
    new THREE.Vector3(0.28, 0.22, 0.22),
  ]);
  const forkAGeo = new THREE.TubeGeometry(forkACurve, 8, 0.032, 4, false);

  const forkBCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.13, 0.08),
    new THREE.Vector3(-0.34, -0.08, 0.36),
    new THREE.Vector3(-0.24, -0.18, 0.62),
  ]);
  const forkBGeo = new THREE.TubeGeometry(forkBCurve, 8, 0.03, 4, false);

  const tipGeo = new THREE.OctahedronGeometry(0.14, 0);
  tipGeo.scale(0.85, 0.85, 1.85);

  const outerMat = new THREE.MeshBasicMaterial({
    color: boltColor,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: innerColor,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  const forkAMesh = new THREE.Mesh(forkAGeo, outerMat);
  const forkBMesh = new THREE.Mesh(forkBGeo, outerMat);
  const tipMesh = new THREE.Mesh(tipGeo, coreMat);
  tipMesh.position.z = 1.08;

  root.add(outerMesh, coreMesh, forkAMesh, forkBMesh, tipMesh);

  return {
    group: root,
    dispose() {
      outerGeo.dispose();
      coreGeo.dispose();
      forkAGeo.dispose();
      forkBGeo.dispose();
      tipGeo.dispose();
      outerMat.dispose();
      coreMat.dispose();
    },
  };
}

/**
 * Creates a blazing 3D Fireball projectile mesh for Boss II (Shadow Warlord):
 * molten-gold core + fiery vermilion flame corona + swept trailing flame tail + ember halo ring
 * (oriented along +Z, zero PointLights, clean dispose()).
 */
export function createFireballGroup(): { group: THREE.Group; dispose: () => void } {
  const root = new THREE.Group();
  root.name = 'shadow_warlord_fireball';

  const coreGeo = new THREE.SphereGeometry(0.28, 12, 10);
  const coronaGeo = new THREE.IcosahedronGeometry(0.46, 1);
  const tailGeo = new THREE.ConeGeometry(0.36, 1.15, 10);
  tailGeo.rotateX(-Math.PI / 2);
  const haloGeo = new THREE.TorusGeometry(0.42, 0.045, 6, 16);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff4c2,
    transparent: true,
    opacity: 0.98,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0xff4d0a,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tailMat = new THREE.MeshBasicMaterial({
    color: 0xff881a,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffcc33,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
  const tailMesh = new THREE.Mesh(tailGeo, tailMat);
  tailMesh.position.z = -0.58;
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);

  root.add(coreMesh, coronaMesh, tailMesh, haloMesh);

  return {
    group: root,
    dispose() {
      coreGeo.dispose();
      coronaGeo.dispose();
      tailGeo.dispose();
      haloGeo.dispose();
      coreMat.dispose();
      coronaMat.dispose();
      tailMat.dispose();
      haloMat.dispose();
    },
  };
}

/**
 * Creates a crisp 4-point spinning metallic-gold/electric Lightning Shuriken mesh for Acer (Creator):
 * 4 razor metallic-gold blades + glowing white-cyan plasma core ring + jagged electric fork tips
 * (horizontal XZ plane for Y-spin, zero PointLights, zero black hulls, clean dispose()).
 */
export function createLightningShurikenGroup(
  colorHex: string | number = 0xffd700
): { group: THREE.Group; dispose: () => void } {
  const starColor = parseHexColor(colorHex, 0xffd700);
  const root = new THREE.Group();
  root.name = 'acer_lightning_shuriken';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const bladeGeo = new THREE.ConeGeometry(0.105, 0.36, 4);
  bladeGeo.scale(1.0, 1.0, 0.26);
  bladeGeo.rotateX(Math.PI / 2);
  geometries.push(bladeGeo);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: starColor,
    emissive: starColor,
    emissiveIntensity: 1.35,
    metalness: 0.86,
    roughness: 0.22,
  });
  materials.push(bladeMat);

  const plasmaCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe0fbff,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const electricForkMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(plasmaCoreMat, electricForkMat);

  const ringGeo = new THREE.TorusGeometry(0.16, 0.032, 6, 18);
  ringGeo.rotateX(Math.PI / 2);
  const coreGeo = new THREE.SphereGeometry(0.082, 8, 6);
  const forkGeo = new THREE.ConeGeometry(0.042, 0.22, 4);
  forkGeo.rotateX(Math.PI / 2);
  geometries.push(ringGeo, coreGeo, forkGeo);

  const coreRing = new THREE.Mesh(ringGeo, plasmaCoreMat);
  const coreCenter = new THREE.Mesh(coreGeo, plasmaCoreMat);
  root.add(coreRing, coreCenter);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const arm = new THREE.Group();
    arm.rotation.y = a;

    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.z = 0.24;
    arm.add(blade);

    // Jagged electric fork tip crackling off the leading edge of each star point
    const fork = new THREE.Mesh(forkGeo, electricForkMat);
    fork.position.set(0.055, 0.015, 0.39);
    fork.rotation.y = 0.34;
    arm.add(fork);

    root.add(arm);
  }

  return {
    group: root,
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

function createCrossStarGeometry(): THREE.BufferGeometry {
  // Razor-sharp 4-point anime impact star (8 triangles, centered at origin)
  const positions = new Float32Array([
    0, 0, 0,
    0, 1.0, 0,
    0.11, 0.11, 0,
    1.0, 0, 0,
    0.11, -0.11, 0,
    0, -1.0, 0,
    -0.11, -0.11, 0,
    -1.0, 0, 0,
    -0.11, 0.11, 0,
  ]);
  const indices = [
    0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5,
    0, 5, 6, 0, 6, 7, 0, 7, 8, 0, 8, 1,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createCombatVfx(scene: THREE.Scene): CombatVfxManager {
  const group = new THREE.Group();
  group.name = 'combat_vfx_pool';
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const radialGlowTex = createRadialGlowTexture();
  if (radialGlowTex) textures.push(radialGlowTex);
  const slashGradTex = createSlashGradientTexture();
  if (slashGradTex) textures.push(slashGradTex);
  const hexShieldTex = createHexShieldTexture();
  if (hexShieldTex) textures.push(hexShieldTex);
  const scorchDecalTex = createGroundDecalTexture('scorch');
  if (scorchDecalTex) textures.push(scorchDecalTex);
  const crackDecalTex = createGroundDecalTexture('crack');
  if (crackDecalTex) textures.push(crackDecalTex);
  const fissureDecalTex = createGroundDecalTexture('fissure');
  if (fissureDecalTex) textures.push(fissureDecalTex);
  const bloodSplatDecalTex = createGroundDecalTexture('blood_splat');
  if (bloodSplatDecalTex) textures.push(bloodSplatDecalTex);
  const bloodPoolDecalTex = createGroundDecalTexture('blood_pool');
  if (bloodPoolDecalTex) textures.push(bloodPoolDecalTex);
  const bladeRibbonTex = createBladeRibbonTexture(64);
  if (bladeRibbonTex) textures.push(bladeRibbonTex);

  // Shared reusable geometries
  const spireGeo = trackGeo(new THREE.ConeGeometry(0.54, 3.6, 5));
  const spireCoreGeo = trackGeo(new THREE.ConeGeometry(0.36, 3.85, 5));
  const poolPlaneGeo = trackGeo(new THREE.PlaneGeometry(6.4, 6.4));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.68, 1.0, 28));
  const innerBeamGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 1, 10));
  innerBeamGeo.rotateX(Math.PI / 2);
  const outerBeamGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.56, 1, 12));
  outerBeamGeo.rotateX(Math.PI / 2);
  const orbGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const vortexRingGeo = trackGeo(new THREE.TorusGeometry(1.25, 0.11, 6, 22));
  vortexRingGeo.rotateX(Math.PI / 2);
  const vortexCoreGeo = trackGeo(new THREE.CylinderGeometry(0.7, 1.55, 3.8, 12, 1, true));
  const domeGeo = trackGeo(new THREE.SphereGeometry(1.62, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65));
  // Center crescent arc on +Z after rotateX(-PI/2) so rotation.y = fighter.facingAngle aligns 1:1 with the samurai's blade sweep
  const slashGeo = trackGeo(new THREE.RingGeometry(0.65, 1.98, 22, 1, Math.PI, Math.PI));
  slashGeo.rotateX(-Math.PI / 2);
  // Velocity-stretched spark diamond (oriented along +Y, stretched dynamically by speed!)
  const streakGeo = trackGeo(new THREE.OctahedronGeometry(0.08, 0));
  streakGeo.scale(0.65, 2.4, 0.65);
  const puffGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
  const explosionSphereGeo = trackGeo(new THREE.SphereGeometry(1, 16, 12));
  const koPillarCoreGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.72, 11, 14, 1, true));
  const koPillarAuraGeo = trackGeo(new THREE.CylinderGeometry(0.9, 1.5, 10, 14, 1, true));
  const windConeOuterGeo = trackGeo(new THREE.ConeGeometry(0.62, 2.35, 12, 1, true));
  windConeOuterGeo.rotateX(Math.PI / 2);
  const windConeCoreGeo = trackGeo(new THREE.ConeGeometry(0.26, 2.8, 8, 1, true));
  windConeCoreGeo.rotateX(Math.PI / 2);
  const flashSphereGeo = trackGeo(new THREE.SphereGeometry(0.55, 10, 8));
  const crossStarGeo = trackGeo(createCrossStarGeometry());

  // --- DUAL-BLEND 512-SLOT GPU PARTICLE POOL (2 draw calls total, zero allocations) ---
  // Pool A: 320 AdditiveBlending velocity-stretched sparks/embers
  const addMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const addMesh = new THREE.InstancedMesh(streakGeo, addMat, ADDITIVE_PARTICLE_COUNT);
  addMesh.name = 'gpu_particles_additive';
  addMesh.frustumCulled = false;
  addMesh.castShadow = false;
  addMesh.receiveShadow = false;
  group.add(addMesh);

  // Pool B: 192 NormalBlending dark smoke/dust/ash puffs (non-glowing contrast on sunlit grass!)
  const alphaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
      blending: THREE.NormalBlending,
      depthWrite: false,
    })
  );
  const alphaMesh = new THREE.InstancedMesh(puffGeo, alphaMat, ALPHA_PARTICLE_COUNT);
  alphaMesh.name = 'gpu_particles_alpha';
  alphaMesh.frustumCulled = false;
  alphaMesh.castShadow = false;
  alphaMesh.receiveShadow = false;
  group.add(alphaMesh);

  const aActive = new Uint8Array(ADDITIVE_PARTICLE_COUNT);
  const aX = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aY = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aZ = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aVx = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aVy = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aVz = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aAge = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aMaxAge = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aSize = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aGravity = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aDrag = new Float32Array(ADDITIVE_PARTICLE_COUNT);
  const aMatArray = addMesh.instanceMatrix.array as Float32Array;
  let addCursor = 0;

  const nActive = new Uint8Array(ALPHA_PARTICLE_COUNT);
  const nX = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nY = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nZ = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nVx = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nVy = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nVz = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nAge = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nMaxAge = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nSize = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nGravity = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nDrag = new Float32Array(ALPHA_PARTICLE_COUNT);
  const nMatArray = alphaMesh.instanceMatrix.array as Float32Array;
  let alphaCursor = 0;

  const scratchColor = new THREE.Color();

  // Hide all 512 GPU particle instances initially (zero scale so no idle puff/streak sits at world origin!)
  for (let i = 0; i < ADDITIVE_PARTICLE_COUNT; i++) {
    const o = i * 16;
    aMatArray[o + 0] = 0;
    aMatArray[o + 5] = 0;
    aMatArray[o + 10] = 0;
    aMatArray[o + 15] = 1;
    addMesh.setColorAt(i, scratchColor.setHex(0xffffff));
  }
  addMesh.instanceMatrix.needsUpdate = true;
  if (addMesh.instanceColor) addMesh.instanceColor.needsUpdate = true;

  for (let i = 0; i < ALPHA_PARTICLE_COUNT; i++) {
    const o = i * 16;
    nMatArray[o + 0] = 0;
    nMatArray[o + 5] = 0;
    nMatArray[o + 10] = 0;
    nMatArray[o + 15] = 1;
    alphaMesh.setColorAt(i, scratchColor.setHex(0xbca988));
  }
  alphaMesh.instanceMatrix.needsUpdate = true;
  if (alphaMesh.instanceColor) alphaMesh.instanceColor.needsUpdate = true;

  function emitAdditive(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    maxAge: number, size: number, gravity: number, drag: number, colorHex: number
  ): void {
    const i = addCursor;
    addCursor = (addCursor + 1) % ADDITIVE_PARTICLE_COUNT;
    aActive[i] = 1;
    aX[i] = x; aY[i] = y; aZ[i] = z;
    aVx[i] = vx; aVy[i] = vy; aVz[i] = vz;
    aAge[i] = 0; aMaxAge[i] = maxAge; aSize[i] = size;
    aGravity[i] = gravity; aDrag[i] = drag;
    addMesh.setColorAt(i, scratchColor.setHex(colorHex));
    if (addMesh.instanceColor) addMesh.instanceColor.needsUpdate = true;
  }

  function emitAlpha(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    maxAge: number, size: number, gravity: number, drag: number, colorHex: number
  ): void {
    const i = alphaCursor;
    alphaCursor = (alphaCursor + 1) % ALPHA_PARTICLE_COUNT;
    nActive[i] = 1;
    nX[i] = x; nY[i] = y; nZ[i] = z;
    nVx[i] = vx; nVy[i] = vy; nVz[i] = vz;
    nAge[i] = 0; nMaxAge[i] = maxAge; nSize[i] = size;
    nGravity[i] = gravity; nDrag[i] = drag;
    alphaMesh.setColorAt(i, scratchColor.setHex(colorHex));
    if (alphaMesh.instanceColor) alphaMesh.instanceColor.needsUpdate = true;
  }

  let rngSeed = 918273;
  function nextRand(): number {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }

  // --- 16-SEGMENT DYNAMIC BLADE-MOUNTED RIBBON TRAILS (6 pooled slots) ---
  const ribbonPool: RibbonSlot[] = [];
  const ribbonIndexCount = (RIBBON_SEGMENTS - 1) * 6;
  const sharedRibbonIndices = new Uint16Array(ribbonIndexCount);
  for (let s = 0; s < RIBBON_SEGMENTS - 1; s++) {
    const v = s * 2;
    const o = s * 6;
    sharedRibbonIndices[o + 0] = v;
    sharedRibbonIndices[o + 1] = v + 1;
    sharedRibbonIndices[o + 2] = v + 2;
    sharedRibbonIndices[o + 3] = v + 1;
    sharedRibbonIndices[o + 4] = v + 3;
    sharedRibbonIndices[o + 5] = v + 2;
  }

  const sharedRibbonUvs = new Float32Array(RIBBON_SEGMENTS * 2 * 2);
  for (let s = 0; s < RIBBON_SEGMENTS; s++) {
    const u = s / (RIBBON_SEGMENTS - 1);
    const uvBase = s * 4;
    sharedRibbonUvs[uvBase + 0] = u;
    sharedRibbonUvs[uvBase + 1] = 0; // hilt
    sharedRibbonUvs[uvBase + 2] = u;
    sharedRibbonUvs[uvBase + 3] = 1; // razor tip
  }

  for (let r = 0; r < RIBBON_POOL_SIZE; r++) {
    const positions = new Float32Array(RIBBON_SEGMENTS * 2 * 3);
    const colors = new Float32Array(RIBBON_SEGMENTS * 2 * 3);
    const geo = trackGeo(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(colors, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', colAttr);
    geo.setAttribute('uv', new THREE.BufferAttribute(sharedRibbonUvs, 2));
    geo.setIndex(new THREE.BufferAttribute(sharedRibbonIndices, 1));

    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: bladeRibbonTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);

    ribbonPool.push({
      entityId: '',
      fadeTimer: 0,
      sampleCount: 0,
      emitCounter: 0,
      colorR: 1,
      colorG: 1,
      colorB: 1,
      mesh,
      posAttr,
      colAttr,
      mat,
      baseHist: new Float32Array(RIBBON_RAW_SAMPLES * 3),
      tipHist: new Float32Array(RIBBON_RAW_SAMPLES * 3),
    });
  }

  // --- 4-SLOT POOLED SMOKE BOMB CLOUDS (billowing sumi-e puffs, 0 PointLights, 0 allocations) ---
  interface SmokeCloudSlot {
    active: boolean;
    age: number;
    duration: number;
    radius: number;
    root: THREE.Group;
    puffs: THREE.Mesh[];
    mats: THREE.MeshBasicMaterial[];
    baseRing: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
  }
  const smokePuffGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 1));
  const smokeColors = [0x334155, 0x475569, 0x94a3b8, 0x475569, 0x334155, 0x64748b];
  const smokeOffsets: ReadonlyArray<readonly [number, number, number, number]> = [
    [0.0, 0.95, 0.0, 0.56],
    [0.42, 0.72, 0.24, 0.44],
    [-0.44, 0.78, 0.18, 0.46],
    [0.14, 0.68, -0.44, 0.43],
    [-0.28, 0.85, -0.36, 0.41],
    [0.04, 1.38, 0.08, 0.39],
  ];
  const smokeCloudPool: SmokeCloudSlot[] = [];
  for (let s = 0; s < 4; s++) {
    const root = new THREE.Group();
    root.visible = false;
    const puffs: THREE.Mesh[] = [];
    const mats: THREE.MeshBasicMaterial[] = [];
    for (let k = 0; k < smokeOffsets.length; k++) {
      const m = trackMat(
        new THREE.MeshBasicMaterial({
          color: smokeColors[k % smokeColors.length],
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        })
      );
      const puff = new THREE.Mesh(smokePuffGeo, m);
      const [ox, oy, oz, sc] = smokeOffsets[k];
      puff.position.set(ox, oy, oz);
      puff.scale.set(sc, sc * 0.82, sc);
      root.add(puff);
      puffs.push(puff);
      mats.push(m);
    }
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const baseRing = new THREE.Mesh(ringGeo, ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.05;
    root.add(baseRing);
    group.add(root);
    smokeCloudPool.push({
      active: false,
      age: 0,
      duration: 4.0,
      radius: 4.2,
      root,
      puffs,
      mats,
      baseRing,
      ringMat,
    });
  }
  let smokeCloudCursor = 0;

  function spawnSmokeCloud(x: number, z: number, radius = 26.0, duration = 4.0): void {
    const slot = smokeCloudPool[smokeCloudCursor];
    smokeCloudCursor = (smokeCloudCursor + 1) % smokeCloudPool.length;
    slot.active = true;
    slot.age = 0;
    slot.duration = Math.max(0.5, duration);
    slot.radius = Math.max(2.0, Math.min(radius, 18.0));
    slot.root.visible = true;
    slot.root.position.set(x, 0, z);
    slot.root.rotation.y = nextRand() * Math.PI * 2;
    slot.root.scale.set(slot.radius * 0.45, slot.radius * 0.14, slot.radius * 0.45);
    for (let k = 0; k < slot.mats.length; k++) {
      slot.mats[k].opacity = 0.36;
    }
    slot.ringMat.opacity = 0.32;

    // Instant wide-spreading ninja POOF! blanket across the arena
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + nextRand() * 0.25;
      const spd = 4.5 + nextRand() * 7.5;
      const col = i % 3 === 0 ? 0x334155 : i % 3 === 1 ? 0x475569 : 0x94a3b8;
      emitAlpha(
        x + Math.cos(a) * 0.65,
        0.5 + nextRand() * 1.1,
        z + Math.sin(a) * 0.65,
        Math.cos(a) * spd,
        0.9 + nextRand() * 1.8,
        Math.sin(a) * spd,
        0.75 + nextRand() * 0.55,
        1.65 + nextRand() * 1.15,
        -1.2,
        0.93,
        col
      );
    }
  }

  // --- 16-SLOT POOLED GROUND DECALS (scorch / crack / molten fissure, polygonOffset, 6-9s fade) ---
  const decalPlaneGeo = trackGeo(new THREE.PlaneGeometry(2.6, 2.6));
  const decalPool: GroundDecalSlot[] = [];
  for (let d = 0; d < GROUND_DECAL_COUNT; d++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: scorchDecalTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const mesh = new THREE.Mesh(decalPlaneGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.025 + (d % 4) * 0.002;
    mesh.visible = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    decalPool.push({
      active: false,
      age: 0,
      duration: 7.5,
      baseScale: 1.4,
      growDuration: 0,
      startScaleFactor: 1,
      baseOpacity: 0.88,
      mesh,
      mat,
    });
  }
  let decalCursor = 0;

  // --- POOL 1: LAVA RISE ---
  const lavaPool: LavaSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const poolMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: radialGlowTex,
        color: 0xff5500,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const poolGlow = new THREE.Mesh(poolPlaneGeo, poolMat);
    poolGlow.rotation.x = -Math.PI / 2;
    poolGlow.position.y = 0.04;
    root.add(poolGlow);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff8822,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    root.add(ring);

    const crustMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x26120d,
        emissive: 0xcc2900,
        emissiveIntensity: 1.4,
        roughness: 0.85,
        metalness: 0.1,
        transparent: true,
        opacity: 0.95,
      })
    );
    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffcc33,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const spires: THREE.Mesh[] = [];
    const coreSpires: THREE.Mesh[] = [];
    for (let s = 0; s < 7; s++) {
      const angle = (s / 7) * Math.PI * 2;
      const dist = s === 0 ? 0 : 1.15 + (s % 2) * 0.78;
      const spire = new THREE.Mesh(spireGeo, crustMat);
      spire.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
      spire.rotation.z = (s % 2 === 0 ? 1 : -1) * 0.16;
      root.add(spire);
      spires.push(spire);

      const core = new THREE.Mesh(spireCoreGeo, coreMat);
      core.position.copy(spire.position);
      core.rotation.copy(spire.rotation);
      root.add(core);
      coreSpires.push(core);
    }

    group.add(root);
    lavaPool.push({
      active: false, age: 0, duration: 1.15, root, poolGlow, poolMat, ring, ringMat,
      spires, coreSpires, crustMat, coreMat,
    });
  }

  // --- POOL 2: MULTI-STAGE GOLD SHOT (inward charge implosion -> rail-beam pierced by 5 perpendicular shock-rings) ---
  const goldShotPool: GoldShotSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const chargeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe066, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const chargeSphere = new THREE.Mesh(flashSphereGeo, chargeMat);
    root.add(chargeSphere);

    const innerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.96,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const innerBeam = new THREE.Mesh(innerBeamGeo, innerBeamMat);
    root.add(innerBeam);

    const outerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffcb2b, transparent: true, opacity: 0.76,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const outerBeam = new THREE.Mesh(outerBeamGeo, outerBeamMat);
    root.add(outerBeam);

    const shockRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff0a8, transparent: true, opacity: 0.9,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const shockRings: THREE.Mesh[] = [];
    for (let r = 0; r < 5; r++) {
      const sr = new THREE.Mesh(ringGeo, shockRingMat);
      root.add(sr);
      shockRings.push(sr);
    }

    const impactMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe670, transparent: true, opacity: 0.9,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const impactRing = new THREE.Mesh(ringGeo, impactMat);
    impactRing.rotation.x = -Math.PI / 2;
    root.add(impactRing);

    const orbMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff4a8, transparent: true, opacity: 0.95,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const orbs: THREE.Mesh[] = [];
    for (let o = 0; o < 4; o++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      root.add(orb);
      orbs.push(orb);
    }

    group.add(root);
    goldShotPool.push({
      active: false, age: 0, duration: 0.8, root, chargeSphere, chargeMat,
      innerBeam, innerBeamMat, outerBeam, outerBeamMat, shockRings, shockRingMat,
      impactRing, impactMat, orbs, orbMat, fromX: 0, fromY: 1, fromZ: 0, toX: 0, toY: 1, toZ: 5,
    });
  }

  // --- POOL 3: AIR BURN ---
  const airBurnPool: AirBurnSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff451c, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const rings: THREE.Mesh[] = [];
    for (let r = 0; r < 7; r++) {
      const mesh = new THREE.Mesh(vortexRingGeo, ringMat);
      mesh.position.y = 0.28 + r * 0.58;
      mesh.scale.setScalar(0.72 + r * 0.24);
      root.add(mesh);
      rings.push(mesh);
    }

    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffa62b, transparent: true, opacity: 0.48,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const core = new THREE.Mesh(vortexCoreGeo, coreMat);
    core.position.y = 1.85;
    root.add(core);

    group.add(root);
    airBurnPool.push({ active: false, age: 0, duration: 1.15, root, rings, ringMat, core, coreMat });
  }

  // --- POOL 4: POTION COUNTER BARRIER ---
  const barrierPool: BarrierSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const domeMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: hexShieldTex, color: 0x3be8ff, transparent: true, opacity: 0.62,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    root.add(dome);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xb8ffff, transparent: true, opacity: 0.92,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    group.add(root);
    barrierPool.push({ active: false, age: 0, duration: 0.85, root, dome, domeMat, ring, ringMat });
  }

  // --- POOL 5: MELEE SLASH ARCS ---
  const slashPool: SlashSlot[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: slashGradTex, color: 0xffffff, transparent: true, opacity: 0.95,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    slashPool.push({ active: false, age: 0, duration: 0.24, mesh, mat, baseYaw: 0, baseScale: 1.0, sweepDir: 1 });
  }

  // --- POOL 6: GRENADE EXPLOSIONS ---
  const explosionPool: ExplosionSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const flashMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6, transparent: true, opacity: 0.98,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const flashCore = new THREE.Mesh(explosionSphereGeo, flashMat);
    root.add(flashCore);

    const sphereMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff3b08, transparent: true, opacity: 0.88,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const sphere = new THREE.Mesh(explosionSphereGeo, sphereMat);
    root.add(sphere);

    const smokeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x241916, transparent: true, opacity: 0.58, depthWrite: false,
      })
    );
    const smokeCloud = new THREE.Mesh(explosionSphereGeo, smokeMat);
    smokeCloud.position.y = 0.65;
    root.add(smokeCloud);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff6b14, transparent: true, opacity: 0.94,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    group.add(root);
    explosionPool.push({
      active: false, age: 0, duration: 0.62, maxRadius: 3.6, root,
      flashCore, flashMat, sphere, sphereMat, smokeCloud, smokeMat, ring, ringMat,
    });
  }

  // --- POOL 7: TAPERED WIND-CONE DASH SHEATH + SPEED-STREAK CORE ---
  const dashPool: DashSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.visible = false;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x5effa8, transparent: true, opacity: 0.62,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const outerCone = new THREE.Mesh(windConeOuterGeo, mat);
    outerCone.position.set(0, 1.0, -0.35);
    root.add(outerCone);

    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.72,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const innerCone = new THREE.Mesh(windConeCoreGeo, coreMat);
    innerCone.position.set(0, 1.0, -0.55);
    root.add(innerCone);

    group.add(root);
    dashPool.push({ active: false, age: 0, duration: 0.26, root, mat });
  }

  // --- POOL 8: KO SHOCKWAVES ---
  const koPool: KoSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const pillarCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.92,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const pillarCore = new THREE.Mesh(koPillarCoreGeo, pillarCoreMat);
    pillarCore.position.y = 5.5;
    root.add(pillarCore);

    const pillarAuraMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff2e4c, transparent: true, opacity: 0.76,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const pillarAura = new THREE.Mesh(koPillarAuraGeo, pillarAuraMat);
    pillarAura.position.y = 5.0;
    root.add(pillarAura);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe066, transparent: true, opacity: 0.95,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const ringInner = new THREE.Mesh(ringGeo, ringMat);
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.1;
    root.add(ringInner);

    const ringOuter = new THREE.Mesh(ringGeo, ringMat);
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.12;
    root.add(ringOuter);

    group.add(root);
    koPool.push({
      active: false, age: 0, duration: 1.0, root,
      pillarCore, pillarCoreMat, pillarAura, pillarAuraMat, ringInner, ringOuter, ringMat,
    });
  }

  // --- POOL 9: INTERPLAY SHOCKWAVE RINGS (14 slots for double concentric shockwaves) ---
  const burstPool: BurstRingSlot[] = [];
  for (let i = 0; i < 14; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffdf4d, transparent: true, opacity: 0.95,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);

    const flashMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    const flash = new THREE.Mesh(flashSphereGeo, flashMat);
    root.add(flash);

    group.add(root);
    burstPool.push({
      active: false, age: 0, duration: 0.42, startScale: 0.4, endScale: 3.2,
      root, ring, ringMat, flash, flashMat,
    });
  }

  // --- POOL 10: 40ms ANIME 4-POINT IMPACT CROSS-FLASH + STRIKE-PLANE SHOCK-RING ---
  const crossFlashPool: CrossFlashSlot[] = [];
  for (let i = 0; i < 8; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const starMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const starA = new THREE.Mesh(crossStarGeo, starMat);
    const starB = new THREE.Mesh(crossStarGeo, starMat);
    starB.rotation.y = Math.PI / 2;
    root.add(starA, starB);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe680,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);

    group.add(root);
    crossFlashPool.push({
      active: false,
      age: 0,
      duration: 0.14,
      baseScale: 1.2,
      root,
      starMat,
      ring,
      ringMat,
    });
  }

  // --- POOL 11: CONTESTED CENTER-RING SPIRIT ORB (0 PointLights, 0 per-frame allocations) ---
  const spiritOrbGroup = new THREE.Group();
  spiritOrbGroup.name = 'contested_spirit_orb';
  spiritOrbGroup.visible = false;

  const orbCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff4c2,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const orbCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 16, 12)), orbCoreMat);
  orbCore.position.y = 1.35;
  spiritOrbGroup.add(orbCore);

  const orbAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff8c1a,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const orbAura = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 16, 12)), orbAuraMat);
  orbAura.position.y = 1.35;
  spiritOrbGroup.add(orbAura);

  const orbRingAMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const orbRingA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.92, 0.045, 6, 28)), orbRingAMat);
  orbRingA.position.y = 1.35;
  spiritOrbGroup.add(orbRingA);

  const orbRingBMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff451c,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const orbRingB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.036, 6, 28)), orbRingBMat);
  orbRingB.position.y = 1.35;
  spiritOrbGroup.add(orbRingB);

  const orbGroundMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: radialGlowTex,
      color: 0xffb326,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const orbGroundDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.75, 28)), orbGroundMat);
  orbGroundDisc.rotation.x = -Math.PI / 2;
  orbGroundDisc.position.y = 0.045;
  spiritOrbGroup.add(orbGroundDisc);
  group.add(spiritOrbGroup);

  // --- POOL 12: LINGERING LAVA RISE MOLTEN HAZARD ZONES (4 pooled slots, 0 PointLights) ---
  const hazardCircleGeo = trackGeo(new THREE.CircleGeometry(1, 28));
  const hazardPool: Array<{
    root: THREE.Group;
    disc: THREE.Mesh;
    discMat: THREE.MeshBasicMaterial;
    rim: THREE.Mesh;
    rimMat: THREE.MeshBasicMaterial;
  }> = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.name = `lava_hazard_zone_${i}`;
    root.visible = false;

    const discMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: radialGlowTex,
        color: 0xff4d00,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const disc = new THREE.Mesh(hazardCircleGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.042;
    root.add(disc);

    const rimMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb833,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const rim = new THREE.Mesh(ringGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.052;
    root.add(rim);

    group.add(root);
    hazardPool.push({ root, disc, discMat, rim, rimMat });
  }

  // --- POOL 13: SHADOW KING EXPANDING CRIMSON-OBSIDIAN SHOCKWAVE RINGS (4 pooled slots) ---
  const bossTorusOuterGeo = trackGeo(new THREE.TorusGeometry(1, 0.065, 6, 40));
  bossTorusOuterGeo.rotateX(Math.PI / 2);
  const bossTorusInnerGeo = trackGeo(new THREE.TorusGeometry(1, 0.038, 6, 36));
  bossTorusInnerGeo.rotateX(Math.PI / 2);
  const bossRingPool: Array<{
    root: THREE.Group;
    outer: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
    inner: THREE.Mesh;
    innerMat: THREE.MeshBasicMaterial;
    floorRing: THREE.Mesh;
    floorMat: THREE.MeshBasicMaterial;
  }> = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.name = `boss_shockwave_ring_${i}`;
    root.visible = false;

    const outerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff143b,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const outer = new THREE.Mesh(bossTorusOuterGeo, outerMat);
    outer.position.y = 0.24;
    root.add(outer);

    const innerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xaa22ff,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const inner = new THREE.Mesh(bossTorusInnerGeo, innerMat);
    inner.position.y = 0.36;
    root.add(inner);

    const floorMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff3b52,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const floorRing = new THREE.Mesh(ringGeo, floorMat);
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.06;
    root.add(floorRing);

    group.add(root);
    bossRingPool.push({ root, outer, outerMat, inner, innerMat, floorRing, floorMat });
  }

  // --- POOL 14: FFA SUDDEN-DEATH CRIMSON STORM RING BOUNDARY (0 idle draw calls, 0 PointLights) ---
  const stormRingGroup = new THREE.Group();
  stormRingGroup.name = 'ffa_sudden_death_storm_ring';
  stormRingGroup.visible = false;

  const stormWallMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff143b,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const stormWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1, 1, 3.6, 48, 1, true)),
    stormWallMat
  );
  stormWall.position.y = 1.8;
  stormRingGroup.add(stormWall);

  const stormBaseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const stormBaseGeo = trackGeo(new THREE.TorusGeometry(1, 0.045, 6, 56));
  stormBaseGeo.rotateX(Math.PI / 2);
  const stormBase = new THREE.Mesh(stormBaseGeo, stormBaseMat);
  stormBase.position.y = 0.14;
  stormRingGroup.add(stormBase);

  const stormUpperMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7733,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const stormUpperGeo = trackGeo(new THREE.TorusGeometry(1, 0.024, 6, 48));
  stormUpperGeo.rotateX(Math.PI / 2);
  const stormUpper = new THREE.Mesh(stormUpperGeo, stormUpperMat);
  stormUpper.position.y = 1.55;
  stormRingGroup.add(stormUpper);

  group.add(stormRingGroup);

  // --- POOL 15: DUNGEON CRAWL NORTH ARCHWAY / PORTAL GATE (0 idle draw calls outside dungeon, 0 PointLights) ---
  const dungeonGateGroup = new THREE.Group();
  dungeonGateGroup.name = 'dungeon_north_portal_gate';
  dungeonGateGroup.visible = false;

  const gateStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4c525e,
      roughness: 0.88,
      metalness: 0.14,
    })
  );
  const gateColGeo = trackGeo(new THREE.BoxGeometry(0.95, 5.4, 0.95));
  const gateLeftCol = new THREE.Mesh(gateColGeo, gateStoneMat);
  gateLeftCol.position.set(-2.55, 2.7, 0);
  gateLeftCol.castShadow = true;
  gateLeftCol.receiveShadow = true;
  const gateRightCol = new THREE.Mesh(gateColGeo, gateStoneMat);
  gateRightCol.position.set(2.55, 2.7, 0);
  gateRightCol.castShadow = true;
  gateRightCol.receiveShadow = true;

  const gateLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.85, 1.1)), gateStoneMat);
  gateLintel.position.set(0, 5.55, 0);
  gateLintel.castShadow = true;
  gateLintel.receiveShadow = true;

  const gateCapstone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.42, 1.35)), gateStoneMat);
  gateCapstone.position.set(0, 6.1, 0);
  gateCapstone.castShadow = true;
  gateCapstone.receiveShadow = true;

  const gatePortalMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: radialGlowTex,
      color: 0xb8182e,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const gatePortalPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.2, 5.0)), gatePortalMat);
  gatePortalPlane.position.set(0, 2.6, 0);

  const gateBeaconRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xb8182e,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const gateBeaconRing = new THREE.Mesh(ringGeo, gateBeaconRingMat);
  gateBeaconRing.rotation.x = -Math.PI / 2;
  gateBeaconRing.position.set(0, 0.06, 0.65);

  const gateBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x34f59a,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const gateBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.3, 2.1, 8.5, 16, 1, true)),
    gateBeamMat
  );
  gateBeam.position.set(0, 4.25, 0.4);
  gateBeam.visible = false;

  dungeonGateGroup.add(
    gateLeftCol,
    gateRightCol,
    gateLintel,
    gateCapstone,
    gatePortalPlane,
    gateBeaconRing,
    gateBeam
  );
  group.add(dungeonGateGroup);

  // --- POOL 16: ULTIMATE "STORM" VERTICAL SKY-TO-GROUND JAGGED LIGHTNING PILLARS (6 pooled slots, 0 PointLights) ---
  const skyBoltCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 14.0, 0.0),
    new THREE.Vector3(-0.65, 11.4, 0.42),
    new THREE.Vector3(0.72, 8.8, -0.38),
    new THREE.Vector3(-0.52, 6.2, 0.46),
    new THREE.Vector3(0.58, 3.6, -0.32),
    new THREE.Vector3(-0.34, 1.4, 0.22),
    new THREE.Vector3(0.0, 0.0, 0.0),
  ]);
  const skyBoltOuterGeo = trackGeo(new THREE.TubeGeometry(skyBoltCurve, 22, 0.24, 6, false));
  const skyBoltCoreGeo = trackGeo(new THREE.TubeGeometry(skyBoltCurve, 22, 0.1, 5, false));

  const stormPillarPool: Array<{
    active: boolean;
    age: number;
    duration: number;
    root: THREE.Group;
    outer: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
    core: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
  }> = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.name = `storm_sky_bolt_${i}`;
    root.visible = false;

    const outerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const outer = new THREE.Mesh(skyBoltOuterGeo, outerMat);
    root.add(outer);

    const coreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const core = new THREE.Mesh(skyBoltCoreGeo, coreMat);
    root.add(core);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffd700,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    group.add(root);
    stormPillarPool.push({
      active: false,
      age: 0,
      duration: 0.48,
      root,
      outer,
      outerMat,
      core,
      coreMat,
      ring,
      ringMat,
    });
  }

  function spawnSkyLightningPillar(tx: number, tz: number, isGold = false): void {
    const slot = stormPillarPool.find((s) => !s.active) ?? stormPillarPool[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = 0.48;
    slot.root.visible = true;
    slot.root.position.set(tx, 0, tz);
    slot.root.rotation.y = nextRand() * Math.PI * 2;
    slot.outerMat.color.setHex(isGold ? 0xffd700 : 0x38bdf8);
    slot.outerMat.opacity = 0.94;
    slot.coreMat.opacity = 1.0;
    slot.ringMat.color.setHex(isGold ? 0xfff4a8 : 0x67e8f9);
    slot.ringMat.opacity = 0.96;
    slot.ring.scale.setScalar(0.5);
  }

  function spawnStormTempest(
    x: number,
    z: number,
    radius: number,
    boltTargets: ReadonlyArray<{ x: number; z: number }>
  ): void {
    const r = Math.max(4, radius);
    const origin: Vec3Like = { x, y: 0, z };

    // Expanding swirling cyan-gold storm vortex rings at caster
    spawnAnimeCrossFlash({ x, y: 1.5, z }, 0x67e8f9, 2.45);
    spawnBurstRing(origin, 0.2, 0x38bdf8, 0xffffff, 0.7, r * 1.12, 0.62);
    spawnBurstRing(origin, 0.55, 0xffd700, 0x67e8f9, 0.45, r * 0.8, 0.48);

    // Strike each target (or 4 surrounding ring points if empty) with vertical sky-to-ground jagged lightning pillars
    const count = boltTargets.length > 0 ? Math.min(6, boltTargets.length) : 4;
    for (let i = 0; i < count; i++) {
      const tx = boltTargets.length > 0 ? boltTargets[i].x : x + Math.cos((i / 4) * Math.PI * 2) * (r * 0.48);
      const tz = boltTargets.length > 0 ? boltTargets[i].z : z + Math.sin((i / 4) * Math.PI * 2) * (r * 0.48);
      spawnSkyLightningPillar(tx, tz, i % 2 === 1);
      spawnGroundDecal({ x: tx, z: tz }, 'scorch', 1.75);
      spawnAnimeCrossFlash({ x: tx, y: 1.25, z: tz }, i % 2 === 1 ? 0xffd700 : 0x38bdf8, 1.9);
    }

    // 36 swirling electric tempest sparks across the storm radius
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + (nextRand() - 0.5) * 0.2;
      const dist = 0.6 + nextRand() * (r * 0.65);
      const swirlSpd = 6.2 + nextRand() * 5.2;
      const outSpd = 3.2 + nextRand() * 4.5;
      const col = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0x38bdf8 : 0xffd700;
      emitAdditive(
        x + Math.cos(a) * dist,
        0.3 + nextRand() * 2.4,
        z + Math.sin(a) * dist,
        -Math.sin(a) * swirlSpd + Math.cos(a) * outSpd,
        2.8 + nextRand() * 5.4,
        Math.cos(a) * swirlSpd + Math.sin(a) * outSpd,
        0.36 + nextRand() * 0.28,
        0.92 + nextRand() * 0.58,
        -6,
        0.94,
        col
      );
    }

    // 12 dark thundercloud swirl puffs for painterly daylight contrast
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 1.2 + nextRand() * (r * 0.45);
      emitAlpha(
        x + Math.cos(a) * dist,
        0.4 + nextRand() * 1.4,
        z + Math.sin(a) * dist,
        -Math.sin(a) * 3.6 + Math.cos(a) * 1.8,
        1.6 + nextRand() * 2.2,
        Math.cos(a) * 3.6 + Math.sin(a) * 1.8,
        0.55 + nextRand() * 0.25,
        0.95 + nextRand() * 0.55,
        -1.2,
        0.94,
        0x1c2433
      );
    }
  }

  let lastGateElapsed = 0;

  function updateDungeonGate(
    active: boolean,
    open: boolean,
    x: number,
    z: number,
    elapsed: number
  ): void {
    dungeonGateGroup.visible = active;
    if (!active) return;

    const dtGate = Math.max(0.001, Math.min(0.05, Math.abs(elapsed - lastGateElapsed) || 0.016));
    lastGateElapsed = elapsed;

    dungeonGateGroup.position.set(x, 0, z);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (open ? 6.2 : 2.6));

    if (open) {
      gatePortalMat.color.setHex(pulse > 0.45 ? 0x34f59a : 0xffd700);
      gatePortalMat.opacity = 0.7 + pulse * 0.24;
      gateBeaconRingMat.color.setHex(pulse > 0.5 ? 0x5effb8 : 0xffe066);
      gateBeaconRingMat.opacity = 0.72 + pulse * 0.24;
      gateBeaconRing.scale.setScalar(2.65 + pulse * 0.42);
      gateBeaconRing.rotation.z = elapsed * 1.4;
      gateBeam.visible = true;
      gateBeam.rotation.y = elapsed * 1.1;
      gateBeamMat.opacity = 0.32 + pulse * 0.2;

      // Rising emerald-gold beacon motes inviting the warrior into the next dungeon chamber
      if (nextRand() < 20 * dtGate) {
        const ox = (nextRand() - 0.5) * 3.8;
        const oz = (nextRand() - 0.5) * 1.4;
        emitAdditive(
          x + ox,
          0.25 + nextRand() * 1.4,
          z + 0.4 + oz,
          (nextRand() - 0.5) * 0.8,
          2.6 + nextRand() * 2.8,
          (nextRand() - 0.5) * 0.8,
          0.58 + nextRand() * 0.32,
          0.72 + nextRand() * 0.42,
          -0.4,
          0.97,
          nextRand() < 0.6 ? 0x34f59a : 0xffd700
        );
      }
    } else {
      gatePortalMat.color.setHex(0xb8182e);
      gatePortalMat.opacity = 0.24 + pulse * 0.14;
      gateBeaconRingMat.color.setHex(0xb8182e);
      gateBeaconRingMat.opacity = 0.34 + pulse * 0.16;
      gateBeaconRing.scale.setScalar(2.2 + pulse * 0.12);
      gateBeam.visible = false;
    }
  }

  let lastStormElapsed = 0;

  function updateStormRing(active: boolean, radius: number, elapsed: number): void {
    stormRingGroup.visible = active;
    if (!active) return;

    const dtSt = Math.max(0.001, Math.min(0.05, Math.abs(elapsed - lastStormElapsed) || 0.016));
    lastStormElapsed = elapsed;

    const rad = Math.max(1.5, radius);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 6.5);
    stormRingGroup.scale.set(rad, 1, rad);
    stormWall.rotation.y = elapsed * 0.25;
    stormWallMat.opacity = 0.18 + pulse * 0.12;
    stormBaseMat.opacity = 0.78 + pulse * 0.2;
    stormUpperMat.opacity = 0.45 + pulse * 0.3;
    stormUpper.position.y = 1.45 + Math.sin(elapsed * 3.8) * 0.22;

    // Crimson ember sparks drifting upward along the shrinking sudden-death boundary
    if (nextRand() < 22 * dtSt) {
      const a = nextRand() * Math.PI * 2;
      emitAdditive(
        Math.cos(a) * rad,
        0.2 + nextRand() * 2.2,
        Math.sin(a) * rad,
        -Math.sin(a) * 1.4,
        2.0 + nextRand() * 2.2,
        Math.cos(a) * 1.4,
        0.48 + nextRand() * 0.26,
        0.75 + nextRand() * 0.45,
        -0.5,
        0.97,
        nextRand() < 0.6 ? 0xff143b : 0xff8833
      );
    }
  }

  function spawnArmorLightningCast(
    x: number,
    z: number,
    angle: number,
    colorHex?: string | number
  ): void {
    const hex = parseHexColor(colorHex, 0x38bdf8);
    const fx = Math.sin(angle);
    const fz = Math.cos(angle);
    const origin: Vec3Like = { x, y: 0, z };

    spawnAnimeCrossFlash({ x: x + fx * 0.65, y: 1.25, z: z + fz * 0.65 }, hex, 1.55);
    spawnBurstRing(origin, 1.22, hex, 0xffffff, 0.25, 2.5, 0.28);

    // 16 crackling forward-arcing electric sparks along launch angle
    for (let i = 0; i < 16; i++) {
      const spread = (nextRand() - 0.5) * 1.15;
      const a = angle + spread;
      const spd = 6.5 + nextRand() * 7.5;
      emitAdditive(
        x + fx * 0.55 + (nextRand() - 0.5) * 0.3,
        1.15 + (nextRand() - 0.5) * 0.35,
        z + fz * 0.55 + (nextRand() - 0.5) * 0.3,
        Math.sin(a) * spd,
        (nextRand() - 0.35) * 4.2,
        Math.cos(a) * spd,
        0.16 + nextRand() * 0.12,
        0.78 + nextRand() * 0.45,
        0,
        0.88,
        i % 2 === 0 ? 0xffffff : hex
      );
    }
  }

  function spawnArmorLightningImpact(
    x: number,
    z: number,
    colorHex?: string | number
  ): void {
    const hex = parseHexColor(colorHex, 0x38bdf8);
    const origin: Vec3Like = { x, y: 0, z };

    spawnAnimeCrossFlash({ x, y: 1.2, z }, hex, 1.85);
    spawnBurstRing(origin, 1.18, hex, 0xffffff, 0.35, 3.6, 0.36);
    spawnBurstRing(origin, 0.18, 0xffffff, hex, 0.22, 2.3, 0.24);
    spawnGroundDecal(origin, 'scorch', 1.2);

    // 22 crackling radial zig-zag electric impact sparks
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (nextRand() - 0.5) * 0.25;
      const spd = 5.5 + nextRand() * 7.5;
      emitAdditive(
        x + (nextRand() - 0.5) * 0.25,
        1.15 + (nextRand() - 0.5) * 0.35,
        z + (nextRand() - 0.5) * 0.25,
        Math.cos(a) * spd,
        1.2 + (nextRand() - 0.35) * 5.2,
        Math.sin(a) * spd,
        0.18 + nextRand() * 0.14,
        0.85 + nextRand() * 0.5,
        -2,
        0.86,
        i % 3 === 0 ? 0xffffff : hex
      );
    }
  }

  function spawnFireballCast(x: number, z: number, angle: number): void {
    const fx = Math.sin(angle);
    const fz = Math.cos(angle);
    const origin: Vec3Like = { x, y: 0, z };

    spawnAnimeCrossFlash({ x: x + fx * 0.7, y: 1.25, z: z + fz * 0.7 }, 0xff5500, 1.65);
    spawnBurstRing(origin, 1.22, 0xff4d0a, 0xffe066, 0.28, 2.6, 0.32);

    // 18 forward-blasting fiery embers
    for (let i = 0; i < 18; i++) {
      const spread = (nextRand() - 0.5) * 1.1;
      const a = angle + spread;
      const spd = 4.8 + nextRand() * 6.4;
      emitAdditive(
        x + fx * 0.6 + (nextRand() - 0.5) * 0.3,
        1.18 + (nextRand() - 0.5) * 0.3,
        z + fz * 0.6 + (nextRand() - 0.5) * 0.3,
        Math.sin(a) * spd,
        0.8 + (nextRand() - 0.3) * 3.2,
        Math.cos(a) * spd,
        0.26 + nextRand() * 0.18,
        0.82 + nextRand() * 0.48,
        -5,
        0.94,
        i % 3 === 0 ? 0xffe066 : 0xff4d0a
      );
    }

    // 8 dark furnace smoke puffs
    for (let i = 0; i < 8; i++) {
      const spread = (nextRand() - 0.5) * 1.2;
      const a = angle + spread;
      const spd = 2.0 + nextRand() * 2.8;
      emitAlpha(
        x + fx * 0.5,
        1.15 + (nextRand() - 0.5) * 0.25,
        z + fz * 0.5,
        Math.sin(a) * spd,
        0.8 + nextRand() * 1.2,
        Math.cos(a) * spd,
        0.38 + nextRand() * 0.2,
        0.72 + nextRand() * 0.42,
        -1.0,
        0.92,
        0x241614
      );
    }
  }

  function spawnBossJumpLaunch(x: number, z: number): void {
    const origin: Vec3Like = { x, y: 0, z };
    spawnAnimeCrossFlash({ x, y: 0.65, z }, 0xff6b1a, 1.6);
    spawnBurstRing(origin, 0.14, 0xff4d0a, 0xffe066, 0.45, 3.8, 0.4);
    spawnBurstRing(origin, 0.3, 0xffcc33, 0xffffff, 0.25, 2.4, 0.28);

    // 22 upward-jetting molten ignition sparks
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (nextRand() - 0.5) * 0.2;
      const r = 0.2 + nextRand() * 0.9;
      emitAdditive(
        x + Math.cos(a) * r,
        0.18 + nextRand() * 0.5,
        z + Math.sin(a) * r,
        Math.cos(a) * (1.2 + nextRand() * 2.2),
        5.5 + nextRand() * 5.2,
        Math.sin(a) * (1.2 + nextRand() * 2.2),
        0.42 + nextRand() * 0.26,
        0.82 + nextRand() * 0.48,
        -8,
        0.96,
        i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xff4d0a : 0xffd23f
      );
    }

    // 10 radial launch ash/dust puffs
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spd = 2.4 + nextRand() * 2.8;
      emitAlpha(
        x + Math.cos(a) * 0.35,
        0.18,
        z + Math.sin(a) * 0.35,
        Math.cos(a) * spd,
        1.2 + nextRand() * 1.4,
        Math.sin(a) * spd,
        0.44 + nextRand() * 0.22,
        0.85 + nextRand() * 0.55,
        -2.5,
        0.92,
        0x2a1d1a
      );
    }
  }

  function spawnBossJumpSlam(x: number, z: number, radius = 3.8): void {
    const origin: Vec3Like = { x, y: 0, z };
    const r = Math.max(2.5, radius);
    spawnAnimeCrossFlash({ x, y: 0.95, z }, 0xff5500, 2.35);
    spawnBurstRing(origin, 0.16, 0xff3b08, 0xffe066, 0.55, r * 1.48, 0.56);
    spawnBurstRing(origin, 0.34, 0xffd700, 0xffffff, 0.35, r * 0.98, 0.38);
    spawnGroundDecal(origin, 'fissure', Math.max(2.0, r * 0.65));

    // 30 explosive radial molten sparks & crater shrapnel
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + (nextRand() - 0.5) * 0.18;
      const spd = 4.6 + nextRand() * 7.2;
      emitAdditive(
        x + Math.cos(a) * 0.3,
        0.25 + nextRand() * 0.55,
        z + Math.sin(a) * 0.3,
        Math.cos(a) * spd,
        3.4 + nextRand() * 5.8,
        Math.sin(a) * spd,
        0.44 + nextRand() * 0.28,
        0.92 + nextRand() * 0.6,
        -16,
        0.95,
        i % 4 === 0 ? 0xffffff : i % 2 === 0 ? 0xff4500 : 0xffe066
      );
    }

    // 16 dark volcanic crater dust & stone debris puffs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (nextRand() - 0.5) * 0.2;
      const spd = 2.6 + nextRand() * 4.6;
      const col = i % 3 === 0 ? 0x241614 : i % 3 === 1 ? 0x55574f : 0x3b2620;
      emitAlpha(
        x + Math.cos(a) * 0.45,
        0.22 + nextRand() * 0.45,
        z + Math.sin(a) * 0.45,
        Math.cos(a) * spd,
        1.8 + nextRand() * 3.4,
        Math.sin(a) * spd,
        0.52 + nextRand() * 0.28,
        0.95 + nextRand() * 0.68,
        -12,
        0.92,
        col
      );
    }
  }

  let lastHazardElapsed = 0;

  function updateHazardZones(zones: ReadonlyArray<HazardZoneVisual>, elapsed: number): void {
    const dtHz = Math.max(0.001, Math.min(0.05, Math.abs(elapsed - lastHazardElapsed) || 0.016));
    lastHazardElapsed = elapsed;

    for (let i = 0; i < hazardPool.length; i++) {
      const slot = hazardPool[i];
      if (i < zones.length && zones[i].remaining > 0) {
        const z = zones[i];
        slot.root.visible = true;
        slot.root.position.set(z.x, 0, z.z);
        const fade = Math.min(1, z.remaining / 0.65);
        const pulse = 0.96 + Math.sin(elapsed * 7.5 + i * 1.4) * 0.05;
        const r = Math.max(0.5, z.radius) * pulse;
        slot.disc.scale.set(r, r, 1);
        slot.rim.scale.set(r, r, 1);
        slot.rim.rotation.z = elapsed * 1.2;
        slot.discMat.opacity = (0.58 + Math.sin(elapsed * 6.0 + i) * 0.14) * fade;
        slot.rimMat.opacity = 0.86 * fade;

        // Bubbling molten magma embers rising from the lingering pool
        if (nextRand() < 14 * dtHz) {
          const a = nextRand() * Math.PI * 2;
          const dist = nextRand() * z.radius * 0.88;
          emitAdditive(
            z.x + Math.cos(a) * dist,
            0.12,
            z.z + Math.sin(a) * dist,
            (nextRand() - 0.5) * 0.9,
            1.8 + nextRand() * 2.2,
            (nextRand() - 0.5) * 0.9,
            0.42 + nextRand() * 0.24,
            0.62 + nextRand() * 0.38,
            -4.5,
            0.96,
            nextRand() < 0.5 ? 0xff4d00 : 0xffd23f
          );
        }
      } else {
        slot.root.visible = false;
      }
    }
  }

  function spawnVortexSwirl(origin: Vec3Like, radius = 5.5): void {
    const ox = origin.x;
    const oz = origin.z;
    const rOuter = Math.max(3.2, radius);
    // Inward-contracting suction ring telegraphing Air Burn Skyfire Vortex pull
    spawnBurstRing(origin, 0.22, 0xff5522, 0xffcc44, rOuter * 0.85, 0.65, 0.48);

    // 18 inward-spiraling fiery wind streaks
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + (nextRand() - 0.5) * 0.2;
      const dist = rOuter * (0.55 + nextRand() * 0.45);
      const px = ox + Math.cos(a) * dist;
      const pz = oz + Math.sin(a) * dist;
      const pullSpd = 5.2 + nextRand() * 2.8;
      const swirlSpd = 4.6 + nextRand() * 2.4;
      emitAdditive(
        px,
        0.25 + nextRand() * 1.4,
        pz,
        -Math.cos(a) * pullSpd - Math.sin(a) * swirlSpd,
        1.8 + nextRand() * 2.4,
        -Math.sin(a) * pullSpd + Math.cos(a) * swirlSpd,
        0.42 + nextRand() * 0.22,
        0.78 + nextRand() * 0.45,
        -0.8,
        0.96,
        i % 3 === 0 ? 0xffe066 : i % 2 === 0 ? 0xff451c : 0xff9433
      );
    }

    // 8 dark inward-pulled charcoal/ash wisps
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dist = rOuter * 0.72;
      emitAlpha(
        ox + Math.cos(a) * dist,
        0.2 + nextRand() * 0.8,
        oz + Math.sin(a) * dist,
        -Math.cos(a) * 3.8 - Math.sin(a) * 3.2,
        1.2 + nextRand() * 1.4,
        -Math.sin(a) * 3.8 + Math.cos(a) * 3.2,
        0.48 + nextRand() * 0.2,
        0.75 + nextRand() * 0.4,
        -0.4,
        0.94,
        0x241614
      );
    }
  }

  function spawnGoldBeamCorridor(
    originX: number,
    originZ: number,
    targetX: number,
    targetZ: number,
    length = 22
  ): void {
    const dx = targetX - originX;
    const dz = targetZ - originZ;
    const rawLen = Math.sqrt(dx * dx + dz * dz);
    const nx = rawLen > 0.001 ? dx / rawLen : 0;
    const nz = rawLen > 0.001 ? dz / rawLen : 1;
    const beamLen = Math.max(4, length);
    const endX = originX + nx * beamLen;
    const endZ = originZ + nz * beamLen;

    spawnGoldShot({ x: originX, y: 1.22, z: originZ }, { x: endX, y: 1.22, z: endZ });

    // Staggered scorch decals & golden sparks along the full piercing corridor
    for (let k = 1; k <= 3; k++) {
      const f = k / 4;
      const cx = originX + nx * beamLen * f;
      const cz = originZ + nz * beamLen * f;
      spawnGroundDecal({ x: cx, z: cz }, 'scorch', 1.35);
      for (let s = 0; s < 4; s++) {
        emitAdditive(
          cx + (nextRand() - 0.5) * 1.2,
          0.35 + nextRand() * 1.1,
          cz + (nextRand() - 0.5) * 1.2,
          nx * 4.5 + (nextRand() - 0.5) * 4.0,
          2.2 + nextRand() * 3.2,
          nz * 4.5 + (nextRand() - 0.5) * 4.0,
          0.32 + nextRand() * 0.2,
          0.85 + nextRand() * 0.5,
          -6,
          0.95,
          s % 2 === 0 ? 0xffffff : 0xffd700
        );
      }
    }
  }

  function updateBossRings(rings: ReadonlyArray<BossRingVisual>, elapsed: number): void {
    for (let i = 0; i < bossRingPool.length; i++) {
      const slot = bossRingPool[i];
      if (i < rings.length && rings[i].currentRadius > 0.05) {
        const r = rings[i];
        slot.root.visible = true;
        slot.root.position.set(r.x, 0, r.z);
        const rad = Math.max(0.1, r.currentRadius);
        const prog = Math.min(1, rad / Math.max(1, r.maxRadius));
        const fade = prog > 0.8 ? (1 - prog) / 0.2 : 1;
        const pulse = 1 + Math.sin(elapsed * 18 + i) * 0.06;

        slot.outer.scale.set(rad, pulse, rad);
        slot.outer.rotation.y = elapsed * 2.2;
        slot.inner.scale.set(rad * 0.94, pulse, rad * 0.94);
        slot.inner.rotation.y = -elapsed * 3.0;
        slot.floorRing.scale.set(rad, rad, 1);

        slot.outerMat.opacity = 0.92 * fade;
        slot.innerMat.opacity = 0.78 * fade;
        slot.floorMat.opacity = 0.58 * fade;
      } else {
        slot.root.visible = false;
      }
    }
  }

  let lastOrbElapsed = 0;

  function updateSpiritOrb(active: boolean, x: number, z: number, elapsed: number): void {
    spiritOrbGroup.visible = active;
    if (!active) return;

    const dtOrb = Math.max(0.001, Math.min(0.05, Math.abs(elapsed - lastOrbElapsed) || 0.016));
    lastOrbElapsed = elapsed;

    spiritOrbGroup.position.set(x, 0, z);
    const bobY = 1.38 + Math.sin(elapsed * 3.4) * 0.22;
    const pulse = 1 + Math.sin(elapsed * 6.2) * 0.1;

    orbCore.position.y = bobY;
    orbCore.scale.setScalar(pulse);
    orbAura.position.y = bobY;
    orbAura.scale.setScalar(1.0 + Math.sin(elapsed * 4.5 + 1.0) * 0.14);

    orbRingA.position.y = bobY;
    orbRingA.rotation.set(elapsed * 2.1, elapsed * 1.6, 0.45);
    orbRingB.position.y = bobY;
    orbRingB.rotation.set(-elapsed * 1.7, elapsed * 2.4, -0.65);

    const discScale = 0.94 + Math.sin(elapsed * 4.2) * 0.14;
    orbGroundDisc.scale.setScalar(discScale);
    orbGroundMat.opacity = 0.65 + Math.sin(elapsed * 4.2) * 0.18;

    // Gentle rising golden-vermilion spirit motes off the contested orb
    if (nextRand() < 12 * dtOrb) {
      const a = nextRand() * Math.PI * 2;
      const r = 0.25 + nextRand() * 0.75;
      emitAdditive(
        x + Math.cos(a) * r,
        bobY - 0.3 + nextRand() * 0.5,
        z + Math.sin(a) * r,
        -Math.sin(a) * 0.9,
        1.4 + nextRand() * 1.4,
        Math.cos(a) * 0.9,
        0.55 + nextRand() * 0.3,
        0.65 + nextRand() * 0.35,
        -0.4,
        0.97,
        nextRand() < 0.6 ? 0xffd700 : 0xff5522
      );
    }
  }

  function spawnSpiritOrbPickup(origin: Vec3Like): void {
    const ox = origin.x;
    const oy = origin.y ?? 0;
    const oz = origin.z;
    spawnAnimeCrossFlash({ x: ox, y: oy + 1.35, z: oz }, 0xffd700, 2.25);
    spawnBurstRing(origin, 0.18, 0xffd700, 0xffffff, 0.45, 5.2, 0.62);
    spawnBurstRing(origin, 1.1, 0xff5522, 0xffe885, 0.3, 3.6, 0.44);

    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (nextRand() - 0.5) * 0.16;
      const spd = 2.8 + nextRand() * 4.4;
      emitAdditive(
        ox + Math.cos(a) * 0.35,
        oy + 1.1 + nextRand() * 0.5,
        oz + Math.sin(a) * 0.35,
        -Math.sin(a) * spd * 0.65 + Math.cos(a) * spd * 0.75,
        3.4 + nextRand() * 4.6,
        Math.cos(a) * spd * 0.65 + Math.sin(a) * spd * 0.75,
        0.55 + nextRand() * 0.35,
        0.95 + nextRand() * 0.6,
        -5.5,
        0.96,
        i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xffd700 : 0xff5e1a
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      emitAlpha(
        ox + Math.cos(a) * 0.5,
        oy + 0.9 + nextRand() * 0.8,
        oz + Math.sin(a) * 0.5,
        -Math.sin(a) * 2.2,
        2.0 + nextRand() * 2.0,
        Math.cos(a) * 2.2,
        0.75 + nextRand() * 0.4,
        0.7 + nextRand() * 0.4,
        -1.5,
        0.96,
        i % 2 === 0 ? 0xffd27d : 0xff9e7d
      );
    }
  }

  function spawnPillarImpact(origin: Vec3Like): void {
    const ox = origin.x;
    const oy = origin.y ?? 1.25;
    const oz = origin.z;
    spawnAnimeCrossFlash({ x: ox, y: oy, z: oz }, 0xffe6a3, 1.15);
    spawnBurstRing(origin, oy - (origin.y ?? 0), 0xffe6a3, 0xffffff, 0.2, 1.5, 0.22);

    // Steel-on-stone bright spark ricochet
    for (let i = 0; i < 12; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 3.8 + nextRand() * 5.2;
      emitAdditive(
        ox, oy, oz,
        Math.cos(a) * spd, 2.0 + nextRand() * 3.8, Math.sin(a) * spd,
        0.22 + nextRand() * 0.16, 0.72 + nextRand() * 0.45, -18, 0.94,
        i % 2 === 0 ? 0xffffff : 0xffd978
      );
    }

    // Weathered granite chips & stone dust puffs
    for (let i = 0; i < 10; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 2.2 + nextRand() * 3.8;
      const col = i % 3 === 0 ? 0x7b7c72 : i % 3 === 1 ? 0x55574f : 0xa8a698;
      emitAlpha(
        ox + (nextRand() - 0.5) * 0.2,
        oy + (nextRand() - 0.5) * 0.2,
        oz + (nextRand() - 0.5) * 0.2,
        Math.cos(a) * spd, 1.6 + nextRand() * 3.2, Math.sin(a) * spd,
        0.36 + nextRand() * 0.22, 0.68 + nextRand() * 0.48, -14, 0.93, col
      );
    }
  }

  function spawnTierFinisher(origin: Vec3Like, tierId: string, chainTarget?: Vec3Like): void {
    const ox = origin.x;
    const oy = origin.y ?? 1.1;
    const oz = origin.z;
    const tier = tierId ? tierId.toLowerCase() : 'emerald';

    if (tier === 'flame' || tier === 'amber') {
      // Scorch-ring AOE knockback wave
      const primaryCol = tier === 'flame' ? 0xff4d0a : 0xff9922;
      spawnAnimeCrossFlash({ x: ox, y: oy, z: oz }, primaryCol, 1.9);
      spawnBurstRing(origin, 0.14, primaryCol, 0xffe066, 0.45, 4.0, 0.48);
      spawnBurstRing(origin, 0.28, 0xffd24d, 0xffffff, 0.25, 2.7, 0.34);
      spawnGroundDecal(origin, 'scorch', 1.65);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + (nextRand() - 0.5) * 0.16;
        const spd = 4.2 + nextRand() * 5.2;
        emitAdditive(
          ox, 0.45 + nextRand() * 0.7, oz,
          Math.cos(a) * spd, 2.4 + nextRand() * 4.2, Math.sin(a) * spd,
          0.38 + nextRand() * 0.24, 0.88 + nextRand() * 0.55, -14, 0.95,
          i % 2 === 0 ? primaryCol : 0xffe066
        );
      }
    } else if (tier === 'electric' || tier === 'adventurene') {
      // Chain-lightning arc between origin and chainTarget (or radial electric storm if solo)
      const col = tier === 'electric' ? 0x6ef6ff : 0x44f5b8;
      spawnAnimeCrossFlash({ x: ox, y: oy, z: oz }, col, 1.85);
      spawnBurstRing(origin, 0.9, col, 0xffffff, 0.35, 3.2, 0.36);

      if (chainTarget) {
        const tx = chainTarget.x;
        const ty = chainTarget.y ?? 1.1;
        const tz = chainTarget.z;
        const dx = tx - ox;
        const dy = ty - oy;
        const dz = tz - oz;
        // 14 jagged midpoint-displaced velocity-stretched lightning bolt segments (0 extra draw calls!)
        for (let s = 0; s < 14; s++) {
          const f = (s + 0.5) / 14;
          const jitter = Math.sin(f * Math.PI) * 0.55;
          const jx = (nextRand() - 0.5) * jitter;
          const jy = (nextRand() - 0.5) * jitter * 0.8;
          const jz = (nextRand() - 0.5) * jitter;
          emitAdditive(
            ox + dx * f + jx, oy + dy * f + jy, oz + dz * f + jz,
            dx * 1.6 + (nextRand() - 0.5) * 4.0,
            dy * 1.6 + (nextRand() - 0.5) * 3.5,
            dz * 1.6 + (nextRand() - 0.5) * 4.0,
            0.22 + nextRand() * 0.1,
            0.95 + nextRand() * 0.45,
            0,
            0.86,
            s % 2 === 0 ? 0xffffff : col
          );
        }
        spawnAnimeCrossFlash({ x: tx, y: ty, z: tz }, col, 1.75);
        spawnBurstRing(chainTarget, 1.0, col, 0xffffff, 0.3, 2.8, 0.34);
      } else {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const spd = 5.5 + nextRand() * 5.0;
          emitAdditive(
            ox, oy, oz,
            Math.cos(a) * spd, (nextRand() - 0.2) * 4.2, Math.sin(a) * spd,
            0.2 + nextRand() * 0.12, 0.82 + nextRand() * 0.45, 0, 0.88,
            i % 2 === 0 ? 0xffffff : col
          );
        }
      }
    } else if (tier === 'obsidian' || tier === 'shadow_king') {
      // Shadow-pulse heavy knockback shockwave
      const col = tier === 'shadow_king' ? 0xff1a3c : 0x9b5cff;
      spawnAnimeCrossFlash({ x: ox, y: oy, z: oz }, col, 2.05);
      spawnBurstRing(origin, 0.16, col, 0xffffff, 0.45, 4.6, 0.52);
      spawnBurstRing(origin, 0.95, 0x261028, col, 0.3, 3.3, 0.38);
      spawnGroundDecal(origin, 'crack', 1.75);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const spd = 4.6 + nextRand() * 5.2;
        emitAdditive(
          ox, oy, oz,
          Math.cos(a) * spd, 1.8 + nextRand() * 3.8, Math.sin(a) * spd,
          0.34 + nextRand() * 0.2, 0.9 + nextRand() * 0.55, -10, 0.95,
          i % 3 === 0 ? 0xffffff : col
        );
      }
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const spd = 2.8 + nextRand() * 3.8;
        emitAlpha(
          ox, 0.4 + nextRand() * 0.9, oz,
          Math.cos(a) * spd, 1.2 + nextRand() * 2.2, Math.sin(a) * spd,
          0.48 + nextRand() * 0.25, 0.95 + nextRand() * 0.55, -2, 0.93,
          0x160a1c
        );
      }
    } else if (tier === 'god' || tier === 'infinite' || tier === 'golden_crown' || tier === 'creative') {
      // Radiant golden/prismatic shock-crescent wave
      const col = tier === 'infinite' ? 0x66f7ff : tier === 'creative' ? 0xff62e8 : 0xffd700;
      spawnAnimeCrossFlash({ x: ox, y: oy, z: oz }, col, 2.15);
      spawnBurstRing(origin, 0.18, col, 0xffffff, 0.5, 4.8, 0.54);
      spawnBurstRing(origin, 1.15, 0xffffff, col, 0.32, 3.4, 0.38);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + (nextRand() - 0.5) * 0.15;
        const spd = 4.5 + nextRand() * 5.5;
        emitAdditive(
          ox, oy, oz,
          Math.cos(a) * spd, 2.6 + nextRand() * 4.4, Math.sin(a) * spd,
          0.42 + nextRand() * 0.24, 0.95 + nextRand() * 0.6, -9, 0.96,
          i % 2 === 0 ? 0xffffff : col
        );
      }
    } else {
      // Crisp emerald / gold finisher glint wave
      const col = tier === 'gold' ? 0xffd700 : 0x5effa8;
      spawnBurstRing(origin, 0.9, col, 0xffffff, 0.3, 2.8, 0.34);
      spawnHitSparks({ x: ox, y: oy, z: oz }, col);
    }
  }

  function emitSpiritSurgeMotes(origin: Vec3Like, dt: number): void {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    if (nextRand() >= 18 * safeDt) return;
    const a = nextRand() * Math.PI * 2;
    const r = 0.35 + nextRand() * 0.65;
    emitAdditive(
      origin.x + Math.cos(a) * r,
      (origin.y ?? 0) + 0.25 + nextRand() * 1.2,
      origin.z + Math.sin(a) * r,
      -Math.sin(a) * 1.4,
      2.2 + nextRand() * 2.2,
      Math.cos(a) * 1.4,
      0.48 + nextRand() * 0.26,
      0.62 + nextRand() * 0.35,
      -0.8,
      0.97,
      nextRand() < 0.55 ? 0xffd700 : nextRand() < 0.8 ? 0xfff4c2 : 0xff7722
    );
  }

  function spawnWallSlamBurst(x: number, z: number, isPillar = false): void {
    const origin: Vec3Like = { x, y: 0, z };
    const ringScale = isPillar ? 3.8 : 4.4;
    spawnAnimeCrossFlash({ x, y: 1.15, z }, 0xffe6a3, isPillar ? 1.85 : 2.1);
    spawnBurstRing(origin, 1.05, 0xffe6a3, 0xffffff, 0.35, ringScale, 0.44);
    spawnBurstRing(origin, 0.16, 0xff6b22, 0xffe066, 0.4, ringScale * 0.82, 0.38);
    spawnGroundDecal(origin, 'crack', isPillar ? 1.6 : 1.9);

    // Bright directional stone-crash sparks
    for (let i = 0; i < 18; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 4.4 + nextRand() * 6.0;
      emitAdditive(
        x, 1.05 + (nextRand() - 0.5) * 0.4, z,
        Math.cos(a) * spd, 2.2 + nextRand() * 4.6, Math.sin(a) * spd,
        0.28 + nextRand() * 0.2, 0.82 + nextRand() * 0.52, -18, 0.95,
        i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffd978 : 0xff7722
      );
    }

    // Heavy stone-shatter debris & granite dust cloud
    for (let i = 0; i < 14; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 2.4 + nextRand() * 4.5;
      const col = i % 3 === 0 ? 0x7b7c72 : i % 3 === 1 ? 0x55574f : 0x9e8c6c;
      emitAlpha(
        x + (nextRand() - 0.5) * 0.4,
        0.5 + nextRand() * 0.9,
        z + (nextRand() - 0.5) * 0.4,
        Math.cos(a) * spd, 1.8 + nextRand() * 3.6, Math.sin(a) * spd,
        0.44 + nextRand() * 0.26, 0.85 + nextRand() * 0.65, -14, 0.92, col
      );
    }
  }

  function emitZenOverdriveMotes(origin: Vec3Like, dt: number): void {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    if (nextRand() >= 20 * safeDt) return;
    const a = nextRand() * Math.PI * 2;
    const r = 0.42 + nextRand() * 0.58;
    emitAdditive(
      origin.x + Math.cos(a) * r,
      (origin.y ?? 0) + 0.18 + nextRand() * 1.35,
      origin.z + Math.sin(a) * r,
      -Math.sin(a) * 1.8,
      2.5 + nextRand() * 2.4,
      Math.cos(a) * 1.8,
      0.42 + nextRand() * 0.24,
      0.66 + nextRand() * 0.36,
      -0.6,
      0.97,
      nextRand() < 0.5 ? 0xffd23f : 0xff2a44
    );
  }

  function spawnAnimeCrossFlash(origin: Vec3Like, colorHex = 0xffe680, scale = 1.25): void {
    const slot = crossFlashPool.find((s) => !s.active) ?? crossFlashPool[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = 0.14;
    slot.baseScale = scale;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 1.15, origin.z);
    slot.root.rotation.set(0, nextRand() * Math.PI, (nextRand() - 0.5) * 0.5);
    slot.starMat.color.setHex(0xffffff);
    slot.starMat.opacity = 1.0;
    slot.ringMat.color.setHex(colorHex);
    slot.ringMat.opacity = 0.94;
  }

  function spawnGroundDecal(origin: Vec3Like, kind: GroundDecalKind = 'scorch', scale = 1.4): void {
    const slot = decalPool[decalCursor];
    decalCursor = (decalCursor + 1) % decalPool.length;
    slot.active = true;
    slot.age = 0;
    slot.baseScale = scale;
    if (kind === 'blood_pool') {
      slot.duration = 26.0;
      slot.growDuration = 1.8;
      slot.startScaleFactor = 0.32;
      slot.baseOpacity = 0.94;
      slot.mat.map = bloodPoolDecalTex;
    } else if (kind === 'blood_splat') {
      slot.duration = 12.0;
      slot.growDuration = 0.14;
      slot.startScaleFactor = 0.72;
      slot.baseOpacity = 0.88;
      slot.mat.map = bloodSplatDecalTex;
    } else if (kind === 'fissure') {
      slot.duration = 8.5;
      slot.growDuration = 0;
      slot.startScaleFactor = 1.0;
      slot.baseOpacity = 0.88;
      slot.mat.map = fissureDecalTex;
    } else if (kind === 'crack') {
      slot.duration = 7.0;
      slot.growDuration = 0;
      slot.startScaleFactor = 1.0;
      slot.baseOpacity = 0.88;
      slot.mat.map = crackDecalTex;
    } else {
      slot.duration = 7.0;
      slot.growDuration = 0;
      slot.startScaleFactor = 1.0;
      slot.baseOpacity = 0.88;
      slot.mat.map = scorchDecalTex;
    }
    slot.mesh.visible = true;
    slot.mesh.position.set(origin.x, 0.024 + (decalCursor % 4) * 0.002, origin.z);
    slot.mesh.rotation.z = nextRand() * Math.PI * 2;
    slot.mesh.scale.setScalar(scale * slot.startScaleFactor);
    slot.mat.needsUpdate = true;
    slot.mat.opacity = slot.baseOpacity;
  }

  function updateBladeTrail(
    entityId: string,
    baseWorld: Vec3Like,
    tipWorld: Vec3Like,
    active: boolean,
    colorHex = 0x5effa8,
    tierId?: string
  ): void {
    let slot = ribbonPool.find((r) => r.entityId === entityId);
    if (!slot) {
      if (!active) return;
      slot = ribbonPool.find((r) => r.entityId === '' || r.fadeTimer <= 0) ?? ribbonPool[0];
      slot.entityId = entityId;
      slot.sampleCount = 0;
      slot.emitCounter = 0;
    }

    if (active) {
      slot.fadeTimer = 0.14;
      const tier = tierId ? tierId.toLowerCase() : '';
      scratchColor.setHex(colorHex);
      slot.colorR = scratchColor.r;
      slot.colorG = scratchColor.g;
      slot.colorB = scratchColor.b;

      const bx = baseWorld.x;
      const by = baseWorld.y ?? 1.0;
      const bz = baseWorld.z;
      const tx = tipWorld.x;
      const ty = tipWorld.y ?? 1.6;
      const tz = tipWorld.z;

      // Reset ribbon cleanly on dash / teleport / large angle snap (> 2.2u) to prevent jagged polygons!
      if (slot.sampleCount > 0) {
        const jx = tx - slot.tipHist[0];
        const jy = ty - slot.tipHist[1];
        const jz = tz - slot.tipHist[2];
        if (jx * jx + jy * jy + jz * jz > 2.2 * 2.2) {
          slot.sampleCount = 0;
        }
      }

      if (slot.sampleCount === 0) {
        for (let s = 0; s < RIBBON_RAW_SAMPLES; s++) {
          const o = s * 3;
          slot.baseHist[o] = bx; slot.baseHist[o + 1] = by; slot.baseHist[o + 2] = bz;
          slot.tipHist[o] = tx; slot.tipHist[o + 1] = ty; slot.tipHist[o + 2] = tz;
        }
      } else {
        for (let s = RIBBON_RAW_SAMPLES - 1; s > 0; s--) {
          const dst = s * 3;
          const src = (s - 1) * 3;
          slot.baseHist[dst] = slot.baseHist[src];
          slot.baseHist[dst + 1] = slot.baseHist[src + 1];
          slot.baseHist[dst + 2] = slot.baseHist[src + 2];
          slot.tipHist[dst] = slot.tipHist[src];
          slot.tipHist[dst + 1] = slot.tipHist[src + 1];
          slot.tipHist[dst + 2] = slot.tipHist[src + 2];
        }
        slot.baseHist[0] = bx; slot.baseHist[1] = by; slot.baseHist[2] = bz;
        slot.tipHist[0] = tx; slot.tipHist[1] = ty; slot.tipHist[2] = tz;
      }
      slot.sampleCount = Math.min(RIBBON_RAW_SAMPLES, slot.sampleCount + 1);

      const isDarkTier = tier === 'shadow_king' || tier === 'obsidian';
      const pArr = slot.posAttr.array as Float32Array;
      const cArr = slot.colAttr.array as Float32Array;

      // Smooth quadratic B-spline subdivision across 16 segments + silky width taper toward tail
      const maxRawIdx = RIBBON_RAW_SAMPLES - 1;
      for (let s = 0; s < RIBBON_SEGMENTS; s++) {
        const u = s / (RIBBON_SEGMENTS - 1);
        const f = u * (maxRawIdx - 1);
        const idx = Math.min(maxRawIdx - 2, Math.floor(f));
        const localT = f - idx;
        const i0 = idx * 3;
        const i1 = (idx + 1) * 3;
        const i2 = (idx + 2) * 3;

        // Quadratic midpoint spline: P(t) = (1-t)^2 * M0 + 2(1-t)t * P1 + t^2 * M1
        const omt = 1 - localT;
        const w0 = omt * omt;
        const w1 = 2 * omt * localT;
        const w2 = localT * localT;

        const bM0x = 0.5 * (slot.baseHist[i0] + slot.baseHist[i1]);
        const bM0y = 0.5 * (slot.baseHist[i0 + 1] + slot.baseHist[i1 + 1]);
        const bM0z = 0.5 * (slot.baseHist[i0 + 2] + slot.baseHist[i1 + 2]);
        const bM1x = 0.5 * (slot.baseHist[i1] + slot.baseHist[i2]);
        const bM1y = 0.5 * (slot.baseHist[i1 + 1] + slot.baseHist[i2 + 1]);
        const bM1z = 0.5 * (slot.baseHist[i1 + 2] + slot.baseHist[i2 + 2]);

        const tM0x = 0.5 * (slot.tipHist[i0] + slot.tipHist[i1]);
        const tM0y = 0.5 * (slot.tipHist[i0 + 1] + slot.tipHist[i1 + 1]);
        const tM0z = 0.5 * (slot.tipHist[i0 + 2] + slot.tipHist[i1 + 2]);
        const tM1x = 0.5 * (slot.tipHist[i1] + slot.tipHist[i2]);
        const tM1y = 0.5 * (slot.tipHist[i1 + 1] + slot.tipHist[i2 + 1]);
        const tM1z = 0.5 * (slot.tipHist[i1 + 2] + slot.tipHist[i2 + 2]);

        const sbX = s === 0 ? slot.baseHist[0] : w0 * bM0x + w1 * slot.baseHist[i1] + w2 * bM1x;
        const sbY = s === 0 ? slot.baseHist[1] : w0 * bM0y + w1 * slot.baseHist[i1 + 1] + w2 * bM1y;
        const sbZ = s === 0 ? slot.baseHist[2] : w0 * bM0z + w1 * slot.baseHist[i1 + 2] + w2 * bM1z;

        const stX = s === 0 ? slot.tipHist[0] : w0 * tM0x + w1 * slot.tipHist[i1] + w2 * tM1x;
        const stY = s === 0 ? slot.tipHist[1] : w0 * tM0y + w1 * slot.tipHist[i1 + 1] + w2 * tM1y;
        const stZ = s === 0 ? slot.tipHist[2] : w0 * tM0z + w1 * slot.tipHist[i1 + 2] + w2 * tM1z;

        // Graceful width taper: pull hilt edge toward razor tip along trailing tail
        const widthPull = Math.pow(u, 1.45) * 0.88;
        const finalBx = sbX + (stX - sbX) * widthPull;
        const finalBy = sbY + (stY - sbY) * widthPull;
        const finalBz = sbZ + (stZ - sbZ) * widthPull;

        const vBase = s * 6;
        pArr[vBase + 0] = finalBx;
        pArr[vBase + 1] = finalBy;
        pArr[vBase + 2] = finalBz;
        pArr[vBase + 3] = stX;
        pArr[vBase + 4] = stY;
        pArr[vBase + 5] = stZ;

        const life = Math.pow(1 - u, 1.9);
        if (isDarkTier) {
          cArr[vBase + 0] = slot.colorR * life * 0.2;
          cArr[vBase + 1] = slot.colorG * life * 0.1;
          cArr[vBase + 2] = slot.colorB * life * 0.2;
          cArr[vBase + 3] = (0.2 + slot.colorR * 0.72) * life;
          cArr[vBase + 4] = (0.08 + slot.colorG * 0.72) * life;
          cArr[vBase + 5] = (0.2 + slot.colorB * 0.72) * life;
        } else {
          // Soft feathered tier glow at hilt -> bright razor edge at tip (never blown-out solid white)
          cArr[vBase + 0] = slot.colorR * life * 0.42;
          cArr[vBase + 1] = slot.colorG * life * 0.42;
          cArr[vBase + 2] = slot.colorB * life * 0.42;
          cArr[vBase + 3] = (0.22 + slot.colorR * 0.74) * life;
          cArr[vBase + 4] = (0.22 + slot.colorG * 0.74) * life;
          cArr[vBase + 5] = (0.22 + slot.colorB * 0.74) * life;
        }
      }
      slot.posAttr.needsUpdate = true;
      slot.colAttr.needsUpdate = true;
      slot.mat.opacity = 0.62;
      slot.mesh.visible = slot.sampleCount >= 2;

      // 12-Tier elemental trailing micro-particles + calligraphic Sumi-e black ink droplets & gold-leaf flecks
      slot.emitCounter++;
      if (slot.sampleCount >= 2 && slot.emitCounter % 2 === 0) {
        // Calligraphic Sumi-e ink droplet trailing off every blade swing!
        emitAlpha(
          tx, ty, tz,
          (nextRand() - 0.5) * 1.8, 0.9 + nextRand() * 1.2, (nextRand() - 0.5) * 1.8,
          0.3, 0.55, -8, 0.94, 0x120d0c
        );
        if (tier === 'flame') {
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 1.4, 1.8 + nextRand() * 1.8, (nextRand() - 0.5) * 1.4, 0.32, 0.7, -2, 0.96, 0xff6b1a);
        } else if (tier === 'electric') {
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 4.5, (nextRand() - 0.5) * 3.5, (nextRand() - 0.5) * 4.5, 0.18, 0.65, 0, 0.92, 0x7cf4ff);
        } else if (tier === 'golden_crown' || tier === 'god' || tier === 'gold') {
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 1.6, 1.2 + nextRand() * 1.4, (nextRand() - 0.5) * 1.6, 0.34, 0.72, -1, 0.96, 0xffe46b);
        } else if (tier === 'shadow_king' || tier === 'obsidian') {
          emitAlpha(tx, ty, tz, (nextRand() - 0.5) * 1.2, 0.8 + nextRand() * 1.0, (nextRand() - 0.5) * 1.2, 0.36, 0.8, 0, 0.94, 0x180e1c);
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 2.0, 1.2, (nextRand() - 0.5) * 2.0, 0.24, 0.6, -4, 0.95, tier === 'shadow_king' ? 0xff1c42 : 0x9b5cff);
        } else if (tier === 'infinite' || tier === 'creative') {
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 2.2, 1.4, (nextRand() - 0.5) * 2.2, 0.32, 0.68, -1, 0.96, tier === 'infinite' ? 0x7df9ff : 0xff5ef0);
        } else {
          // Gold-leaf fleck & tier glint
          emitAdditive(tx, ty, tz, (nextRand() - 0.5) * 1.6, 1.0, (nextRand() - 0.5) * 1.6, 0.24, 0.55, -5, 0.95, 0xffd24d);
        }
      }
    } else if (slot.sampleCount > 0) {
      slot.sampleCount = 0;
    }
  }

  function spawnBurstRing(
    origin: Vec3Like,
    yOffset: number,
    ringColor: number,
    flashColor: number,
    startScale: number,
    endScale: number,
    duration: number
  ): void {
    const slot = burstPool.find((s) => !s.active) ?? burstPool[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = duration;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.root.visible = true;
    slot.root.position.set(origin.x, (origin.y ?? 0) + yOffset, origin.z);
    slot.ringMat.color.setHex(ringColor);
    slot.flashMat.color.setHex(flashColor);
    slot.ringMat.opacity = 0.96;
    slot.flashMat.opacity = 0.92;
  }

  function emitWeaponAura(tipWorld: Vec3Like, tierId: string, dt: number): void {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    const tier = tierId ? tierId.toLowerCase() : 'emerald';
    const tx = tipWorld.x;
    const ty = tipWorld.y ?? 1.4;
    const tz = tipWorld.z;

    let rate = 6.5;
    if (tier === 'shadow_king') rate = 22;
    else if (tier === 'electric' || tier === 'golden_crown') rate = 20;
    else if (tier === 'flame' || tier === 'god' || tier === 'infinite') rate = 18;
    else if (tier === 'obsidian' || tier === 'creative') rate = 14;
    else if (tier === 'adventurene') rate = 11;
    else if (tier === 'gold' || tier === 'amber') rate = 9;

    if (nextRand() >= rate * safeDt) return;

    const ox = (nextRand() - 0.5) * 0.16;
    const oy = (nextRand() - 0.5) * 0.16;
    const oz = (nextRand() - 0.5) * 0.16;

    if (tier === 'flame') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 0.9, 1.4 + nextRand() * 1.6, (nextRand() - 0.5) * 0.9,
        0.34 + nextRand() * 0.2, 0.62 + nextRand() * 0.35, -1.2, 0.96,
        nextRand() < 0.55 ? 0xff5500 : 0xffc13b
      );
      if (nextRand() < 0.35) {
        emitAlpha(
          tx + ox, ty + oy, tz + oz,
          (nextRand() - 0.5) * 0.6, 0.9 + nextRand() * 0.8, (nextRand() - 0.5) * 0.6,
          0.36, 0.45, -0.4, 0.95, 0x221412
        );
      }
    } else if (tier === 'electric') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 5.2, (nextRand() - 0.5) * 4.4, (nextRand() - 0.5) * 5.2,
        0.14 + nextRand() * 0.08, 0.58 + nextRand() * 0.35, 0, 0.88,
        nextRand() < 0.45 ? 0xffffff : 0x6ef6ff
      );
    } else if (tier === 'obsidian') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.1, 0.8 + nextRand() * 1.2, (nextRand() - 0.5) * 1.1,
        0.32 + nextRand() * 0.18, 0.58 + nextRand() * 0.3, -0.6, 0.95,
        nextRand() < 0.6 ? 0xa76bff : 0x6b28ff
      );
      if (nextRand() < 0.45) {
        emitAlpha(
          tx + ox, ty + oy, tz + oz,
          (nextRand() - 0.5) * 0.8, 0.7 + nextRand() * 0.8, (nextRand() - 0.5) * 0.8,
          0.38, 0.55, -0.2, 0.94, 0x160f24
        );
      }
    } else if (tier === 'shadow_king') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.5, 1.3 + nextRand() * 1.8, (nextRand() - 0.5) * 1.5,
        0.32 + nextRand() * 0.22, 0.68 + nextRand() * 0.38, -1.0, 0.95,
        nextRand() < 0.7 ? 0xff1a3c : 0xff9b33
      );
      if (nextRand() < 0.5) {
        emitAlpha(
          tx + ox, ty + oy, tz + oz,
          (nextRand() - 0.5) * 0.9, 1.0 + nextRand() * 0.9, (nextRand() - 0.5) * 0.9,
          0.42, 0.62, -0.2, 0.94, 0x14080e
        );
      }
    } else if (tier === 'golden_crown') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.1, 1.1 + nextRand() * 1.5, (nextRand() - 0.5) * 1.1,
        0.38 + nextRand() * 0.24, 0.65 + nextRand() * 0.35, -0.8, 0.96,
        nextRand() < 0.5 ? 0xffd700 : 0xfff6c2
      );
    } else if (tier === 'god') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.3, 1.2 + nextRand() * 1.4, (nextRand() - 0.5) * 1.3,
        0.36 + nextRand() * 0.22, 0.62 + nextRand() * 0.34, -0.6, 0.96,
        nextRand() < 0.5 ? 0xffffff : 0xffe885
      );
    } else if (tier === 'infinite') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.6, 1.0 + nextRand() * 1.5, (nextRand() - 0.5) * 1.6,
        0.34 + nextRand() * 0.2, 0.6 + nextRand() * 0.35, -0.4, 0.96,
        nextRand() < 0.5 ? 0x66f7ff : 0xd57bff
      );
    } else if (tier === 'creative') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.4, 1.0 + nextRand() * 1.2, (nextRand() - 0.5) * 1.4,
        0.32 + nextRand() * 0.18, 0.56 + nextRand() * 0.3, -0.8, 0.96,
        nextRand() < 0.5 ? 0xff62e8 : 0xffe066
      );
    } else if (tier === 'adventurene') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 1.0, 0.9 + nextRand() * 1.1, (nextRand() - 0.5) * 1.0,
        0.32 + nextRand() * 0.18, 0.54 + nextRand() * 0.28, -0.8, 0.96,
        nextRand() < 0.5 ? 0x44f5b8 : 0x9effe0
      );
    } else if (tier === 'gold' || tier === 'amber') {
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 0.8, 0.8 + nextRand() * 1.0, (nextRand() - 0.5) * 0.8,
        0.3 + nextRand() * 0.16, 0.5 + nextRand() * 0.25, -1.0, 0.96,
        tier === 'gold' ? 0xffcf40 : 0xff9933
      );
    } else {
      // Subtle sunlit jade glint on starter emerald tier
      emitAdditive(
        tx + ox, ty + oy, tz + oz,
        (nextRand() - 0.5) * 0.7, 0.7 + nextRand() * 0.8, (nextRand() - 0.5) * 0.7,
        0.26 + nextRand() * 0.14, 0.45 + nextRand() * 0.22, -1.0, 0.96,
        0x5effa8
      );
    }
  }

  function emitEmberTrail(origin: Vec3Like, colorHex = 0xff6b1a): void {
    const ox = origin.x;
    const oy = origin.y ?? 0.6;
    const oz = origin.z;
    for (let i = 0; i < 2; i++) {
      emitAdditive(
        ox + (nextRand() - 0.5) * 0.18,
        oy + (nextRand() - 0.5) * 0.18,
        oz + (nextRand() - 0.5) * 0.18,
        (nextRand() - 0.5) * 1.4,
        0.6 + nextRand() * 1.4,
        (nextRand() - 0.5) * 1.4,
        0.26 + nextRand() * 0.16,
        0.58 + nextRand() * 0.35,
        -6.5,
        0.94,
        i === 0 ? colorHex : 0xffe066
      );
    }
    emitAlpha(
      ox + (nextRand() - 0.5) * 0.14,
      oy + (nextRand() - 0.5) * 0.14,
      oz + (nextRand() - 0.5) * 0.14,
      (nextRand() - 0.5) * 0.8,
      0.5 + nextRand() * 0.7,
      (nextRand() - 0.5) * 0.8,
      0.32 + nextRand() * 0.18,
      0.62 + nextRand() * 0.35,
      -0.8,
      0.92,
      0x261d1a
    );
  }

  function spawnKoStorm(origin: Vec3Like, mood: KoStormMood = 'day'): void {
    const ox = origin.x;
    const oy = origin.y ?? 0;
    const oz = origin.z;

    let ringA = 0xffd700;
    let ringB = 0xffb8d0;
    let alphaC0 = 0xffb4cc;
    let alphaC1 = 0xffdce8;
    let alphaC2 = 0xf794b8;
    let addC0 = 0xffe88a;
    let addC1 = 0xffffff;
    let addCount = 18;

    if (mood === 'sunset') {
      ringA = 0xff8c24;
      ringB = 0xd9381e;
      alphaC0 = 0xd9381e;
      alphaC1 = 0xf27d16;
      alphaC2 = 0xffb833;
      addC0 = 0xff8822;
      addC1 = 0xffd966;
    } else if (mood === 'twilight') {
      ringA = 0x99d8ff;
      ringB = 0xffffff;
      alphaC0 = 0x9bb8d6;
      alphaC1 = 0xcce2f5;
      alphaC2 = 0x6b8cae;
      addC0 = 0xb8e8ff;
      addC1 = 0xffffff;
      addCount = 20;
    } else if (mood === 'dungeon') {
      ringA = 0xff9b38;
      ringB = 0x34f59a;
      alphaC0 = 0x383d4a;
      alphaC1 = 0x5c6270;
      alphaC2 = 0x242833;
      addC0 = 0xff9b38;
      addC1 = 0xffe066;
      addCount = 22;
    } else if (mood === 'shadow_king') {
      ringA = 0xff1e3c;
      ringB = 0xffc83d;
      alphaC0 = 0x221016;
      alphaC1 = 0x8c1224;
      alphaC2 = 0x3a1820;
      addC0 = 0xff1e3c;
      addC1 = 0xffc83d;
      addCount = 24;
    }

    // Double concentric sweeping KO storm rings
    spawnBurstRing(origin, 0.16, ringA, 0xffffff, 0.6, 5.8, 0.85);
    spawnBurstRing(origin, 0.55, ringB, ringA, 0.35, 4.1, 0.62);

    // 34 swirling slow-mo petals / autumn leaves / rain-mist / volcanic ash
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + (nextRand() - 0.5) * 0.22;
      const r = 0.5 + nextRand() * 1.9;
      const swirlSpd = 2.4 + nextRand() * 2.2;
      const outSpd = 0.8 + nextRand() * 1.6;
      const col = i % 3 === 0 ? alphaC0 : i % 3 === 1 ? alphaC1 : alphaC2;
      emitAlpha(
        ox + Math.cos(a) * r,
        oy + 0.3 + nextRand() * 1.7,
        oz + Math.sin(a) * r,
        -Math.sin(a) * swirlSpd + Math.cos(a) * outSpd,
        2.2 + nextRand() * 2.8,
        Math.cos(a) * swirlSpd + Math.sin(a) * outSpd,
        1.05 + nextRand() * 0.7,
        0.72 + nextRand() * 0.55,
        -1.6,
        0.96,
        col
      );
    }

    // Rising swirling luminous motes / embers
    for (let i = 0; i < addCount; i++) {
      const a = (i / addCount) * Math.PI * 2 + (nextRand() - 0.5) * 0.25;
      const r = 0.4 + nextRand() * 1.5;
      const swirlSpd = 3.0 + nextRand() * 2.6;
      emitAdditive(
        ox + Math.cos(a) * r,
        oy + 0.4 + nextRand() * 1.4,
        oz + Math.sin(a) * r,
        -Math.sin(a) * swirlSpd + Math.cos(a) * 1.4,
        3.0 + nextRand() * 3.8,
        Math.cos(a) * swirlSpd + Math.sin(a) * 1.4,
        0.75 + nextRand() * 0.55,
        0.9 + nextRand() * 0.65,
        -2.4,
        0.96,
        i % 2 === 0 ? addC0 : addC1
      );
    }
  }

  function spawnHitSparks(origin: Vec3Like, colorHex = 0xffe066): void {
    const y0 = origin.y ?? 1.1;
    spawnAnimeCrossFlash({ x: origin.x, y: y0, z: origin.z }, colorHex, 1.25);
    // Crisp bouncing directional vermilion & gold-leaf sparks (Additive Pool A)
    for (let i = 0; i < 18; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 4.6 + nextRand() * 6.8;
      const col = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xd9301e : colorHex;
      emitAdditive(
        origin.x, y0, origin.z,
        Math.cos(a) * spd, 2.5 + nextRand() * 5.2, Math.sin(a) * spd,
        0.28 + nextRand() * 0.24, 0.85 + nextRand() * 0.65, -18, 0.95, col
      );
    }
    // Bold black Sumi-e ink splatter droplets (NormalBlending Pool B — Okami / Afro Samurai impact!)
    for (let i = 0; i < 8; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 3.0 + nextRand() * 4.8;
      emitAlpha(
        origin.x, y0, origin.z,
        Math.cos(a) * spd, 2.0 + nextRand() * 4.2, Math.sin(a) * spd,
        0.34 + nextRand() * 0.2, 0.72 + nextRand() * 0.5, -14, 0.94, 0x120d0c
      );
    }
  }

  function spawnDustPuffs(origin: Vec3Like, count = 8, colorHex = 0x9e8c6c): void {
    // Uses NormalBlending Pool B so meadow dust & smoke add rich dark contrast (never neon!)
    for (let i = 0; i < count; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 1.2 + nextRand() * 2.4;
      emitAlpha(
        origin.x + (nextRand() - 0.5) * 0.55,
        (origin.y ?? 0) + 0.14,
        origin.z + (nextRand() - 0.5) * 0.55,
        Math.cos(a) * spd, 0.65 + nextRand() * 1.2, Math.sin(a) * spd,
        0.4 + nextRand() * 0.28, 1.15 + nextRand() * 0.95, -1.2, 0.91, colorHex
      );
    }
  }

  function spawnLavaRise(origin: Vec3Like): void {
    const slot = lavaPool.find((s) => !s.active) ?? lavaPool[0];
    slot.active = true;
    slot.age = 0;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0, origin.z);
    slot.poolMat.opacity = 0.92;
    slot.ringMat.opacity = 0.94;
    slot.crustMat.opacity = 0.96;
    slot.coreMat.opacity = 0.92;
    for (let i = 0; i < 24; i++) {
      const a = nextRand() * Math.PI * 2;
      const r = nextRand() * 2.2;
      emitAdditive(
        origin.x + Math.cos(a) * r, 0.2 + nextRand() * 0.6, origin.z + Math.sin(a) * r,
        Math.cos(a) * (0.8 + nextRand() * 1.8), 4.5 + nextRand() * 4.8, Math.sin(a) * (0.8 + nextRand() * 1.8),
        0.55 + nextRand() * 0.45, 0.9 + nextRand() * 0.8, -3.5, 0.97,
        i % 2 === 0 ? 0xff771a : 0xffdf4d
      );
    }
    // Dark volcanic ash plume + spider-webbing molten fissure ground decal + double magma shock-rings
    spawnBurstRing(origin, 0.14, 0xff5500, 0xffe066, 0.6, 5.2, 0.62);
    spawnBurstRing(origin, 0.22, 0xffbb33, 0xffffff, 0.35, 3.6, 0.44);
    spawnDustPuffs(origin, 12, 0x2c2220);
    spawnGroundDecal(origin, 'fissure', 2.6);
  }

  function spawnGoldShot(from: Vec3Like, to: Vec3Like): void {
    const slot = goldShotPool.find((s) => !s.active) ?? goldShotPool[0];
    slot.active = true;
    slot.age = 0;
    slot.fromX = from.x; slot.fromY = from.y ?? 1.25; slot.fromZ = from.z;
    slot.toX = to.x; slot.toY = to.y ?? 1.15; slot.toZ = to.z;
    slot.root.visible = true;

    const dx = slot.toX - slot.fromX;
    const dy = slot.toY - slot.fromY;
    const dz = slot.toZ - slot.fromZ;
    const dist = Math.max(0.5, Math.sqrt(dx * dx + dy * dy + dz * dz));
    const midX = (slot.fromX + slot.toX) * 0.5;
    const midY = (slot.fromY + slot.toY) * 0.5;
    const midZ = (slot.fromZ + slot.toZ) * 0.5;

    slot.chargeSphere.position.set(slot.fromX, slot.fromY, slot.fromZ);
    slot.chargeSphere.scale.setScalar(1.8);
    slot.chargeMat.opacity = 0.92;

    slot.innerBeam.position.set(midX, midY, midZ);
    slot.innerBeam.lookAt(slot.toX, slot.toY, slot.toZ);
    slot.innerBeam.scale.set(1, 1, dist);

    slot.outerBeam.position.set(midX, midY, midZ);
    slot.outerBeam.lookAt(slot.toX, slot.toY, slot.toZ);
    slot.outerBeam.scale.set(1, 1, dist);

    // 5 perpendicular expanding shock-rings piercing the rail-beam
    for (let r = 0; r < slot.shockRings.length; r++) {
      const f = (r + 1) / (slot.shockRings.length + 1);
      const sr = slot.shockRings[r];
      sr.position.set(slot.fromX + dx * f, slot.fromY + dy * f, slot.fromZ + dz * f);
      sr.lookAt(slot.toX, slot.toY, slot.toZ);
      sr.scale.setScalar(0.35);
    }

    slot.impactRing.position.set(slot.toX, 0.08, slot.toZ);
    slot.impactRing.scale.setScalar(0.5);
    slot.innerBeamMat.opacity = 0.96;
    slot.outerBeamMat.opacity = 0.78;
    slot.shockRingMat.opacity = 0.92;
    slot.impactMat.opacity = 0.92;
    slot.orbMat.opacity = 0.98;

    spawnAnimeCrossFlash({ x: slot.toX, y: slot.toY, z: slot.toZ }, 0xffd700, 1.95);
    spawnBurstRing({ x: slot.toX, y: 0, z: slot.toZ }, 0.16, 0xffd700, 0xffffff, 0.45, 4.4, 0.52);
    spawnBurstRing({ x: slot.toX, y: 0.3, z: slot.toZ }, 0.22, 0xfff4a8, 0xffd700, 0.25, 2.8, 0.36);
    spawnGroundDecal({ x: midX, z: midZ }, 'scorch', 1.4);
    spawnGroundDecal({ x: slot.toX, z: slot.toZ }, 'scorch', 1.9);
    for (let i = 0; i < 20; i++) {
      const f = i / 20;
      emitAdditive(
        slot.fromX + dx * f + (nextRand() - 0.5) * 0.5,
        slot.fromY + dy * f + (nextRand() - 0.5) * 0.5,
        slot.fromZ + dz * f + (nextRand() - 0.5) * 0.5,
        (nextRand() - 0.5) * 4.5, 1.5 + nextRand() * 3.2, (nextRand() - 0.5) * 4.5,
        0.35 + nextRand() * 0.25, 1.0 + nextRand() * 0.6, -6, 0.95,
        i % 2 === 0 ? 0xffffff : 0xffd700
      );
    }
  }

  function spawnAirBurn(origin: Vec3Like): void {
    const slot = airBurnPool.find((s) => !s.active) ?? airBurnPool[0];
    slot.active = true;
    slot.age = 0;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0, origin.z);
    slot.ringMat.opacity = 0.92;
    slot.coreMat.opacity = 0.52;
    spawnGroundDecal(origin, 'scorch', 2.0);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      emitAdditive(
        origin.x + Math.cos(a) * 1.4, 0.3 + nextRand() * 1.5, origin.z + Math.sin(a) * 1.4,
        -Math.sin(a) * 4.8, 4.8 + nextRand() * 3.2, Math.cos(a) * 4.8,
        0.5 + nextRand() * 0.4, 1.0 + nextRand() * 0.6, -1.5, 0.96,
        i % 3 === 0 ? 0xffb8d0 : i % 2 === 0 ? 0xff451c : 0xffb733
      );
    }
  }

  function spawnPotionBarrier(origin: Vec3Like, potionType = 'water_bottle'): void {
    const slot = barrierPool.find((s) => !s.active) ?? barrierPool[0];
    slot.active = true;
    slot.age = 0;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0, origin.z);

    const key = potionType.toLowerCase();
    let sparkCol = 0x3be8ff;
    if (key.includes('gold')) {
      slot.domeMat.color.setHex(0xffd700);
      slot.ringMat.color.setHex(0xfff6b8);
      sparkCol = 0xffd700;
    } else if (key.includes('flame') || key.includes('lava')) {
      slot.domeMat.color.setHex(0x2e9bff);
      slot.ringMat.color.setHex(0xffa64d);
      sparkCol = 0x4cc9ff;
    } else {
      slot.domeMat.color.setHex(0x29e3ff);
      slot.ringMat.color.setHex(0xb8fbff);
    }

    slot.domeMat.opacity = 0.65;
    slot.ringMat.opacity = 0.94;
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, sparkCol);
  }

  function spawnBloodSplatter(origin: Vec3Like, heavy = false, dirX = 0, dirZ = 0): void {
    const y0 = origin.y ?? 1.2;
    const count = heavy ? 24 : 14;
    const dirLen = Math.hypot(dirX, dirZ);
    const hasDir = dirLen > 0.01;
    const baseAngle = hasDir ? Math.atan2(dirZ, dirX) : nextRand() * Math.PI * 2;
    const coneHalf = hasDir ? (heavy ? 0.82 : 0.62) : Math.PI * 0.85;

    // Realistic deep arterial/venous crimson tones (zero neon pink!)
    for (let i = 0; i < count; i++) {
      const spread = (nextRand() - 0.5) * 2 * coneHalf;
      const a = baseAngle + spread + (i % 5 === 0 ? (nextRand() - 0.5) * 1.1 : 0);
      const spd = (heavy ? 3.8 : 2.5) + nextRand() * (heavy ? 5.6 : 3.6);
      const pick = i % 4;
      const col =
        pick === 0 ? 0x3b0308 : pick === 1 ? 0x6b0711 : pick === 2 ? 0x940c1a : 0xb01522;
      const grav = -19.0 - nextRand() * 4.0;
      const isFineMist = i % 3 === 2;
      emitAlpha(
        origin.x + (nextRand() - 0.5) * 0.22,
        y0 + (nextRand() - 0.5) * 0.22,
        origin.z + (nextRand() - 0.5) * 0.22,
        Math.cos(a) * spd,
        (heavy ? 1.8 : 1.2) + nextRand() * (heavy ? 3.8 : 2.4),
        Math.sin(a) * spd,
        (isFineMist ? 0.22 : 0.34) + nextRand() * 0.22,
        (isFineMist ? 0.42 : heavy ? 0.82 : 0.62) + nextRand() * 0.38,
        grav,
        0.92,
        col
      );
    }
    if (heavy) {
      // Subtle dark arterial mist ring only on heavy/fatal impacts (skip cartoon rings on light hits)
      spawnBurstRing(origin, 1.1, 0x6b0711, 0x940c1a, 0.22, 2.2, 0.24);
    }
  }

  function emitWoundDrip(origin: Vec3Like, dt: number): void {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    if (nextRand() >= 4.2 * safeDt) return;
    const col = nextRand() < 0.5 ? 0x4d040b : 0x7a0814;
    emitAlpha(
      origin.x + (nextRand() - 0.5) * 0.32,
      (origin.y ?? 1.05) + (nextRand() - 0.5) * 0.24,
      origin.z + (nextRand() - 0.5) * 0.32,
      (nextRand() - 0.5) * 0.45,
      -0.35 - nextRand() * 0.55,
      (nextRand() - 0.5) * 0.45,
      0.32 + nextRand() * 0.16,
      0.34 + nextRand() * 0.18,
      -18.0,
      0.95,
      col
    );
  }

  function spawnMeleeSlash(
    origin: Vec3Like,
    yaw: number,
    colorHex = 0xe8faff,
    scale = 1.0,
    comboStep = 0
  ): void {
    const slot = slashPool.find((s) => !s.active) ?? slashPool[0];
    slot.active = true;
    slot.age = 0;
    slot.duration = comboStep >= 2 || scale >= 1.4 ? 0.3 : 0.24;
    slot.baseYaw = yaw;
    slot.baseScale = Math.max(0.75, scale);
    slot.sweepDir = comboStep === 1 ? -1 : 1;
    slot.mesh.visible = true;
    slot.mesh.position.set(origin.x, (origin.y ?? 0) + 1.15, origin.z);
    const tiltX = comboStep === 1 ? -0.34 : comboStep >= 2 ? 0.08 : 0.24;
    const tiltZ = comboStep === 1 ? -0.28 : comboStep >= 2 ? 0.04 : 0.18;
    slot.mesh.rotation.set(tiltX, yaw - 0.92 * slot.sweepDir, tiltZ);
    slot.mesh.scale.setScalar(0.95 * slot.baseScale);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.98;
  }

  function spawnExplosion(origin: Vec3Like, radius = 3.6): void {
    const slot = explosionPool.find((s) => !s.active) ?? explosionPool[0];
    slot.active = true;
    slot.age = 0;
    slot.maxRadius = radius;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0.2, origin.z);
    slot.flashCore.scale.setScalar(0.28);
    slot.sphere.scale.setScalar(0.4);
    slot.smokeCloud.scale.setScalar(0.32);
    slot.ring.scale.setScalar(0.45);
    slot.flashMat.opacity = 0.98;
    slot.sphereMat.opacity = 0.9;
    slot.smokeMat.opacity = 0.62;
    slot.ringMat.opacity = 0.95;
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.0, z: origin.z }, 0xff771a, 2.05);
    // Double concentric fire-and-gold blast shockwave rings
    spawnBurstRing(origin, 0.14, 0xff5500, 0xfff4c2, 0.45, Math.max(3.6, radius * 1.4), 0.52);
    spawnBurstRing(origin, 0.36, 0xffcc33, 0xffffff, 0.3, Math.max(2.6, radius * 0.95), 0.36);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 0.8, z: origin.z }, 0xff4d0a);
    // Bouncing fiery shrapnel embers
    for (let i = 0; i < 16; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 4.2 + nextRand() * 6.8;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 0.5, origin.z,
        Math.cos(a) * spd, 3.6 + nextRand() * 5.6, Math.sin(a) * spd,
        0.44 + nextRand() * 0.28, 0.9 + nextRand() * 0.65, -16, 0.95,
        i % 2 === 0 ? 0xff5500 : 0xffdf4d
      );
    }
    // Dark billowing explosion smoke puffs (NormalBlending Pool B!) + scorch decal
    spawnDustPuffs({ x: origin.x, y: (origin.y ?? 0) + 0.5, z: origin.z }, 14, 0x261d1a);
    spawnGroundDecal(origin, 'scorch', Math.max(1.4, radius * 0.55));
  }

  function spawnDashAfterimage(origin: Vec3Like, yaw: number, colorHex = 0x5effa8): void {
    const slot = dashPool.find((s) => !s.active) ?? dashPool[0];
    slot.active = true;
    slot.age = 0;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0, origin.z);
    slot.root.rotation.y = yaw;
    slot.root.scale.set(1, 1, 1);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.58;
    spawnDustPuffs(origin, 7, 0x9e8c6c);
  }

  function spawnKoShockwave(origin: Vec3Like, colorHex = 0xff2e4c): void {
    const slot = koPool.find((s) => !s.active) ?? koPool[0];
    slot.active = true;
    slot.age = 0;
    slot.root.visible = true;
    slot.root.position.set(origin.x, origin.y ?? 0, origin.z);
    slot.pillarAuraMat.color.setHex(colorHex);
    slot.pillarCoreMat.opacity = 0.94;
    slot.pillarAuraMat.opacity = 0.8;
    slot.ringMat.opacity = 0.96;
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xffe066, 2.4);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.1, z: origin.z }, 0xffe066);
    spawnDustPuffs(origin, 12, 0x7d6d54);
    spawnGroundDecal(origin, 'crack', 2.2);
  }

  function spawnPerfectParry(origin: Vec3Like): void {
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xffd700, 2.3);
    // Shimmering double concentric golden-white shockwave rings
    spawnBurstRing(origin, 1.15, 0xffd700, 0xffffff, 0.45, 4.8, 0.52);
    spawnBurstRing(origin, 1.15, 0xffffff, 0xffe680, 0.25, 3.1, 0.34);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2 + (nextRand() - 0.5) * 0.14;
      const spd = 6.2 + nextRand() * 5.5;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.2, origin.z,
        Math.cos(a) * spd, 2.4 + nextRand() * 4.4, Math.sin(a) * spd,
        0.4 + nextRand() * 0.24, 1.15 + nextRand() * 0.65, -13, 0.95,
        i % 2 === 0 ? 0xffffff : 0xffd700
      );
    }
  }

  function spawnGuardBlock(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.1, 0x60d5ff, 0xe0f8ff, 0.35, 2.2, 0.28);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.15, z: origin.z }, 0x7dd3fc);
  }

  function spawnGuardShatter(origin: Vec3Like): void {
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xff2244, 2.0);
    // Double concentric crimson-amber shatter shockwave rings
    spawnBurstRing(origin, 1.15, 0xff2244, 0xff9944, 0.5, 4.6, 0.54);
    spawnBurstRing(origin, 1.15, 0xffaa33, 0xffffff, 0.3, 2.9, 0.34);
    spawnGroundDecal(origin, 'crack', 1.55);
    for (let i = 0; i < 28; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 5.2 + nextRand() * 5.8;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.15, origin.z,
        Math.cos(a) * spd, 2.8 + nextRand() * 4.8, Math.sin(a) * spd,
        0.44 + nextRand() * 0.26, 1.25 + nextRand() * 0.7, -15, 0.94,
        i % 2 === 0 ? 0xff1c42 : 0xffaa33
      );
    }
  }

  function spawnWeaponClash(origin: Vec3Like): void {
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xfff0a8, 2.2);
    // Double concentric clash shockwave rings
    spawnBurstRing(origin, 1.2, 0xfff0a8, 0xffffff, 0.4, 4.0, 0.42);
    spawnBurstRing(origin, 1.2, 0xffd700, 0xffffff, 0.22, 2.5, 0.26);
    for (let i = 0; i < 34; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 5.8 + nextRand() * 6.8;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.2, origin.z,
        Math.cos(a) * spd, 3.2 + nextRand() * 5.4, Math.sin(a) * spd,
        0.36 + nextRand() * 0.26, 1.0 + nextRand() * 0.7, -18, 0.96,
        i % 3 === 0 ? 0xffffff : 0xffdf4d
      );
    }
  }

  function spawnHeavyWindup(origin: Vec3Like, colorHex = 0xff6b1a): void {
    spawnBurstRing(origin, 0.12, colorHex, 0xfff0c0, 2.2, 0.55, 0.36);
  }

  function spawnRageTransition(origin: Vec3Like): void {
    spawnKoShockwave(origin, 0xff143b);
    spawnBurstRing(origin, 0.2, 0xff143b, 0xff6680, 0.8, 6.5, 0.75);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const spd = 3.5 + nextRand() * 4.5;
      emitAdditive(
        origin.x + Math.cos(a) * 0.8, 0.4 + nextRand() * 1.2, origin.z + Math.sin(a) * 0.8,
        Math.cos(a) * spd, 4.5 + nextRand() * 5.5, Math.sin(a) * spd,
        0.65 + nextRand() * 0.4, 1.3 + nextRand() * 0.7, -5, 0.96,
        i % 2 === 0 ? 0xff143b : 0xff8833
      );
    }
  }

  function spawnVictoryCelebration(origin: Vec3Like): void {
    // 0 new draw calls: reuses existing burstPool, crossFlashPool & dual-blend 512-slot GPU particle pool!
    spawnBurstRing(origin, 0.14, 0xffd700, 0xfff8c7, 0.65, 5.4, 0.95);
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.85, z: origin.z }, 0xffd700, 1.9);

    // 34 golden star/confetti fountain streaks
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + (nextRand() - 0.5) * 0.2;
      const spd = 2.2 + nextRand() * 4.4;
      const col = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffd700 : 0xffe885;
      emitAdditive(
        origin.x + Math.cos(a) * 0.35,
        (origin.y ?? 0) + 1.0 + nextRand() * 0.7,
        origin.z + Math.sin(a) * 0.35,
        Math.cos(a) * spd,
        5.0 + nextRand() * 5.2,
        Math.sin(a) * spd,
        0.85 + nextRand() * 0.55,
        1.05 + nextRand() * 0.65,
        -7.2,
        0.97,
        col
      );
    }

    // 20 swirling sakura blossom petals floating around the champion
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = 0.85 + nextRand() * 1.4;
      emitAlpha(
        origin.x + Math.cos(a) * r,
        (origin.y ?? 0) + 0.5 + nextRand() * 1.6,
        origin.z + Math.sin(a) * r,
        -Math.sin(a) * (1.8 + nextRand() * 1.4) + Math.cos(a) * 0.8,
        2.2 + nextRand() * 2.0,
        Math.cos(a) * (1.8 + nextRand() * 1.4) + Math.sin(a) * 0.8,
        1.1 + nextRand() * 0.65,
        0.75 + nextRand() * 0.45,
        -1.6,
        0.96,
        i % 2 === 0 ? 0xffb8d0 : 0xffdce8
      );
    }
  }

  function update(dt: number): void {
    const safeDt = Math.max(0.0001, Math.min(dt, 0.1));

    // --- Pool A: 320 Additive Velocity-Stretched Sparks/Embers (zero allocations) ---
    let addDirty = false;
    for (let i = 0; i < ADDITIVE_PARTICLE_COUNT; i++) {
      if (!aActive[i]) continue;
      addDirty = true;
      aAge[i] += safeDt;
      const frac = aAge[i] / aMaxAge[i];
      const o = i * 16;
      if (frac >= 1) {
        aActive[i] = 0;
        aMatArray[o + 0] = 0; aMatArray[o + 5] = 0; aMatArray[o + 10] = 0;
        continue;
      }

      aVy[i] += aGravity[i] * safeDt;
      const dragPow = aDrag[i];
      aVx[i] *= dragPow;
      aVz[i] *= dragPow;
      aX[i] += aVx[i] * safeDt;
      aY[i] += aVy[i] * safeDt;
      aZ[i] += aVz[i] * safeDt;
      if (aY[i] < 0.06) {
        aY[i] = 0.06;
        aVy[i] = Math.abs(aVy[i]) * 0.48;
        aVx[i] *= 0.86;
        aVz[i] *= 0.86;
      }

      const vx = aVx[i];
      const vy = aVy[i];
      const vz = aVz[i];
      const spd = Math.sqrt(vx * vx + vy * vy + vz * vz) + 0.0001;
      const sc = aSize[i] * (1 - frac * 0.85);
      const stretch = Math.min(2.6, 0.8 + spd * 0.22);

      // Align local Y-axis along velocity vector (zero allocations!)
      const uyX = vx / spd;
      const uyY = vy / spd;
      const uyZ = vz / spd;
      // Arbitrary perpendicular X-axis
      let rx = uyZ;
      let ry = 0;
      let rz = -uyX;
      const rLen = Math.sqrt(rx * rx + rz * rz);
      if (rLen < 0.01) {
        rx = 1; ry = 0; rz = 0;
      } else {
        rx /= rLen; rz /= rLen;
      }
      // Z-axis = cross(X, Y)
      const zx = ry * uyZ - rz * uyY;
      const zy = rz * uyX - rx * uyZ;
      const zz = rx * uyY - ry * uyX;

      aMatArray[o + 0] = rx * sc;
      aMatArray[o + 1] = ry * sc;
      aMatArray[o + 2] = rz * sc;
      aMatArray[o + 3] = 0;
      aMatArray[o + 4] = uyX * sc * stretch;
      aMatArray[o + 5] = uyY * sc * stretch;
      aMatArray[o + 6] = uyZ * sc * stretch;
      aMatArray[o + 7] = 0;
      aMatArray[o + 8] = zx * sc;
      aMatArray[o + 9] = zy * sc;
      aMatArray[o + 10] = zz * sc;
      aMatArray[o + 11] = 0;
      aMatArray[o + 12] = aX[i];
      aMatArray[o + 13] = aY[i];
      aMatArray[o + 14] = aZ[i];
      aMatArray[o + 15] = 1;
    }
    if (addDirty) addMesh.instanceMatrix.needsUpdate = true;

    // --- Pool B: 192 Alpha-Blended Dark Smoke/Dust/Ash Puffs (zero allocations) ---
    let alphaDirty = false;
    for (let i = 0; i < ALPHA_PARTICLE_COUNT; i++) {
      if (!nActive[i]) continue;
      alphaDirty = true;
      nAge[i] += safeDt;
      const frac = nAge[i] / nMaxAge[i];
      const o = i * 16;
      if (frac >= 1) {
        nActive[i] = 0;
        nMatArray[o + 0] = 0; nMatArray[o + 5] = 0; nMatArray[o + 10] = 0;
        continue;
      }

      nVy[i] += nGravity[i] * safeDt;
      const dragPow = nDrag[i];
      nVx[i] *= dragPow;
      nVz[i] *= dragPow;
      nX[i] += nVx[i] * safeDt;
      nY[i] += nVy[i] * safeDt;
      nZ[i] += nVz[i] * safeDt;
      if (nY[i] < 0.08) nY[i] = 0.08;

      // Expand puff as it dissipates then shrink cleanly at end
      const env = frac < 0.35 ? 0.65 + (frac / 0.35) * 0.75 : (1 - frac) / 0.65 * 1.4;
      const sc = nSize[i] * Math.max(0.01, env);
      nMatArray[o + 0] = sc; nMatArray[o + 1] = 0; nMatArray[o + 2] = 0; nMatArray[o + 3] = 0;
      nMatArray[o + 4] = 0; nMatArray[o + 5] = sc * 0.85; nMatArray[o + 6] = 0; nMatArray[o + 7] = 0;
      nMatArray[o + 8] = 0; nMatArray[o + 9] = 0; nMatArray[o + 10] = sc; nMatArray[o + 11] = 0;
      nMatArray[o + 12] = nX[i]; nMatArray[o + 13] = nY[i]; nMatArray[o + 14] = nZ[i]; nMatArray[o + 15] = 1;
    }
    if (alphaDirty) alphaMesh.instanceMatrix.needsUpdate = true;

    // --- Fade Inactive Blade Ribbon Trails ---
    for (let i = 0; i < ribbonPool.length; i++) {
      const r = ribbonPool[i];
      if (!r.mesh.visible) continue;
      if (r.sampleCount === 0) {
        r.fadeTimer -= safeDt;
        if (r.fadeTimer <= 0) {
          r.mesh.visible = false;
          r.entityId = '';
        } else {
          r.mat.opacity = (r.fadeTimer / 0.14) * 0.62;
        }
      }
    }

    // --- 40ms Anime Cross-Flash Star + Strike-Plane Shock-Ring ---
    for (let i = 0; i < crossFlashPool.length; i++) {
      const s = crossFlashPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      // Razor-sharp 45ms star flash + rapid shock-ring expansion
      const starFade = Math.max(0, 1 - s.age / 0.055);
      const starScale = s.baseScale * (0.7 + (1 - starFade) * 0.9);
      s.root.scale.setScalar(starScale);
      s.starMat.opacity = starFade;
      s.ring.scale.setScalar(0.45 + p * 2.3);
      s.ringMat.opacity = (1 - p) * 0.9;
    }

    // Multi-Stage Lava Rise (sequential center-to-outer obsidian-lava spire eruptions!)
    for (let i = 0; i < lavaPool.length; i++) {
      const s = lavaPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      for (let k = 0; k < s.spires.length; k++) {
        const delay = k === 0 ? 0.0 : 0.06 + (k % 3) * 0.055;
        const localP = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
        const rise = localP < 0.25 ? localP / 0.25 : 1 - ((localP - 0.25) / 0.75) * 0.45;
        const sp = s.spires[k];
        const co = s.coreSpires[k];
        const hScale = Math.max(0.02, rise * (k === 0 ? 1.42 : 0.85 + (k % 3) * 0.24));
        sp.scale.set(1, hScale, 1);
        sp.position.y = hScale * 1.1;
        co.scale.set(1, hScale * 1.04, 1);
        co.position.y = hScale * 1.14;
      }
      s.poolGlow.scale.setScalar(0.85 + p * 0.55);
      s.poolMat.opacity = (1 - p) * 0.9;
      s.ring.scale.setScalar(1.2 + p * 3.8);
      s.ringMat.opacity = (1 - p) * 0.92;
      const fade = p > 0.7 ? (1 - p) / 0.3 : 1;
      s.crustMat.opacity = fade * 0.96;
      s.coreMat.opacity = fade * 0.92;

      // Active glowing ember rain arching out of the erupting spires
      if (p < 0.72 && nextRand() < 26 * safeDt) {
        const a = nextRand() * Math.PI * 2;
        const r = 0.4 + nextRand() * 2.4;
        emitAdditive(
          s.root.position.x + Math.cos(a) * r,
          2.2 + nextRand() * 2.2,
          s.root.position.z + Math.sin(a) * r,
          Math.cos(a) * (1.2 + nextRand() * 2.0),
          1.5 + nextRand() * 2.8,
          Math.sin(a) * (1.2 + nextRand() * 2.0),
          0.55 + nextRand() * 0.35,
          0.78 + nextRand() * 0.5,
          -12,
          0.96,
          nextRand() < 0.5 ? 0xff5500 : 0xffdf4d
        );
      }
    }

    // Multi-Stage Gold Shot (inward charge implosion -> solar rail-cannon + orbiting rune rings + electric arcs)
    for (let i = 0; i < goldShotPool.length; i++) {
      const s = goldShotPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }

      // Stage 0: Inward charge implosion (0..0.18)
      const chargeP = Math.min(1, p / 0.18);
      s.chargeSphere.scale.setScalar(Math.max(0.01, (1 - chargeP) * 1.8));
      s.chargeMat.opacity = (1 - chargeP) * 0.92;

      const beamScale = 1.45 - p * 0.9;
      s.innerBeam.scale.x = beamScale; s.innerBeam.scale.y = beamScale;
      s.outerBeam.scale.x = beamScale * 1.4; s.outerBeam.scale.y = beamScale * 1.4;
      s.innerBeamMat.opacity = (1 - p) * 0.96;
      s.outerBeamMat.opacity = (1 - p) * 0.78;
      s.shockRingMat.opacity = (1 - p) * 0.92;
      for (let r = 0; r < s.shockRings.length; r++) {
        const ringDelay = r * 0.055;
        const rp = Math.max(0, Math.min(1, (p - ringDelay) / 0.7));
        s.shockRings[r].scale.setScalar(0.35 + rp * 2.25);
        s.shockRings[r].rotation.z += safeDt * (r % 2 === 0 ? 7.5 : -7.5);
      }
      s.impactRing.scale.setScalar(0.6 + p * 3.8);
      s.impactMat.opacity = (1 - p) * 0.92;
      s.orbMat.opacity = (1 - p) * 0.98;
      for (let k = 0; k < s.orbs.length; k++) {
        const frac = Math.min(1, p * 1.35 - k * 0.12);
        const f = Math.max(0, frac);
        const swirl = p * 14 + k * 1.6;
        const spread = Math.sin(f * Math.PI) * 0.55;
        s.orbs[k].position.set(
          s.fromX + (s.toX - s.fromX) * f + Math.cos(swirl) * spread,
          s.fromY + (s.toY - s.fromY) * f + Math.sin(swirl) * spread,
          s.fromZ + (s.toZ - s.fromZ) * f
        );
        s.orbs[k].scale.setScalar(0.85 + Math.sin(f * Math.PI) * 0.65);
      }

      // Crackling golden electric arcs darting along the solar rail-cannon beam
      if (p > 0.1 && p < 0.68 && nextRand() < 30 * safeDt) {
        const f = nextRand();
        emitAdditive(
          s.fromX + (s.toX - s.fromX) * f + (nextRand() - 0.5) * 0.45,
          s.fromY + (s.toY - s.fromY) * f + (nextRand() - 0.5) * 0.45,
          s.fromZ + (s.toZ - s.fromZ) * f + (nextRand() - 0.5) * 0.45,
          (nextRand() - 0.5) * 7.5,
          (nextRand() - 0.5) * 6.5,
          (nextRand() - 0.5) * 7.5,
          0.16 + nextRand() * 0.1,
          0.72 + nextRand() * 0.45,
          0,
          0.88,
          nextRand() < 0.5 ? 0xffffff : 0xffe46b
        );
      }
    }

    // Ground Decals (fade cleanly + smooth expansion for expanding blood_pool decals)
    for (let i = 0; i < decalPool.length; i++) {
      const d = decalPool[i];
      if (!d.active) continue;
      d.age += safeDt;
      const p = d.age / d.duration;
      if (p >= 1) { d.active = false; d.mesh.visible = false; continue; }
      if (d.growDuration > 0 && d.age < d.growDuration) {
        const gt = d.age / d.growDuration;
        const eased = 1 - (1 - gt) * (1 - gt);
        d.mesh.scale.setScalar(
          d.baseScale * (d.startScaleFactor + (1 - d.startScaleFactor) * eased)
        );
      } else if (d.growDuration > 0) {
        d.mesh.scale.setScalar(d.baseScale);
      }
      d.mat.opacity = p > 0.72 ? ((1 - p) / 0.28) * d.baseOpacity : d.baseOpacity;
    }

    // Air Burn (towering crimson-gold firestorm vortex + swirling ember hurricane)
    for (let i = 0; i < airBurnPool.length; i++) {
      const s = airBurnPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      s.root.rotation.y += safeDt * 14;
      const expand = 0.72 + p * 1.78;
      s.core.scale.set(expand, 0.9 + p * 0.95, expand);
      for (let k = 0; k < s.rings.length; k++) {
        const r = s.rings[k];
        r.scale.setScalar((0.68 + k * 0.22) * expand);
        r.position.y = 0.25 + k * 0.58 + p * 1.35;
      }
      s.ringMat.opacity = (1 - p) * 0.92;
      s.coreMat.opacity = (1 - p) * 0.54;

      // Continuous swirling ember hurricane + charcoal ash spiral
      if (p < 0.78 && nextRand() < 32 * safeDt) {
        const a = nextRand() * Math.PI * 2;
        const rad = (0.9 + nextRand() * 1.6) * expand;
        const tanSpd = 5.4 + nextRand() * 2.8;
        emitAdditive(
          s.root.position.x + Math.cos(a) * rad,
          0.25 + nextRand() * 2.6,
          s.root.position.z + Math.sin(a) * rad,
          -Math.sin(a) * tanSpd,
          4.2 + nextRand() * 3.6,
          Math.cos(a) * tanSpd,
          0.45 + nextRand() * 0.3,
          0.85 + nextRand() * 0.55,
          -1.2,
          0.96,
          nextRand() < 0.5 ? 0xff451c : 0xffcc33
        );
        if (nextRand() < 0.35) {
          emitAlpha(
            s.root.position.x + Math.cos(a) * rad * 1.05,
            0.3 + nextRand() * 1.8,
            s.root.position.z + Math.sin(a) * rad * 1.05,
            -Math.sin(a) * (tanSpd * 0.6),
            2.4 + nextRand() * 2.0,
            Math.cos(a) * (tanSpd * 0.6),
            0.52,
            0.78,
            -0.5,
            0.94,
            0x241614
          );
        }
      }
    }

    // Potion Barrier
    for (let i = 0; i < barrierPool.length; i++) {
      const s = barrierPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const pop = p < 0.2 ? 0.4 + (p / 0.2) * 0.75 : 1.15 + (p - 0.2) * 0.25;
      s.dome.scale.setScalar(pop);
      s.dome.rotation.y += safeDt * 3.8;
      s.ring.scale.setScalar(1.0 + p * 2.9);
      s.domeMat.opacity = (1 - p) * 0.66;
      s.ringMat.opacity = (1 - p) * 0.92;
    }

    // Melee Slash
    for (let i = 0; i < slashPool.length; i++) {
      const s = slashPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.mesh.visible = false; continue; }
      s.mesh.rotation.y = s.baseYaw + (-0.92 + p * 1.95) * s.sweepDir;
      s.mesh.scale.setScalar((0.95 + p * 0.78) * s.baseScale);
      s.mat.opacity = (1 - p) * 0.98;
    }

    // Explosions
    for (let i = 0; i < explosionPool.length; i++) {
      const s = explosionPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const easeOut = 1 - (1 - p) * (1 - p);
      s.flashCore.scale.setScalar(0.28 + easeOut * s.maxRadius * 0.48);
      s.flashMat.opacity = Math.max(0, 1 - p * 2.3);
      s.sphere.scale.setScalar(0.4 + easeOut * s.maxRadius * 0.82);
      s.smokeCloud.scale.setScalar(0.38 + easeOut * s.maxRadius * 0.95);
      s.smokeCloud.position.y = 0.45 + p * 1.65;
      s.smokeMat.opacity = Math.max(0, (1 - p) * 0.62);
      s.ring.scale.setScalar(0.55 + easeOut * s.maxRadius * 1.3);
      s.sphereMat.opacity = (1 - p) * 0.88;
      s.ringMat.opacity = (1 - p) * 0.95;
    }

    // Tapered Wind-Cone Dash
    for (let i = 0; i < dashPool.length; i++) {
      const s = dashPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      s.mat.opacity = (1 - p) * 0.64;
      s.root.scale.set(1 - p * 0.25, 1 - p * 0.25, 1 + p * 0.75);
    }

    // KO Shockwaves
    for (let i = 0; i < koPool.length; i++) {
      const s = koPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const easeOut = 1 - (1 - p) * (1 - p);
      s.pillarCore.scale.set(1 - p * 0.7, 1 + p * 0.6, 1 - p * 0.7);
      s.pillarAura.scale.set(1 - p * 0.5, 1 + p * 0.5, 1 - p * 0.5);
      s.ringInner.scale.setScalar(0.8 + easeOut * 4.5);
      s.ringOuter.scale.setScalar(1.2 + easeOut * 7.2);
      s.pillarCoreMat.opacity = (1 - p) * 0.94;
      s.pillarAuraMat.opacity = (1 - p) * 0.8;
      s.ringMat.opacity = (1 - p) * 0.95;
    }

    // Interplay Burst Rings
    for (let i = 0; i < burstPool.length; i++) {
      const s = burstPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const easeOut = 1 - (1 - p) * (1 - p);
      s.ring.scale.setScalar(s.startScale + (s.endScale - s.startScale) * easeOut);
      s.flash.scale.setScalar(0.5 + easeOut * 1.4);
      s.ringMat.opacity = (1 - p) * 0.96;
      s.flashMat.opacity = Math.max(0, 1 - p * 2.1);
    }

    // Ultimate "Storm" Vertical Sky-to-Ground Lightning Pillars
    for (let i = 0; i < stormPillarPool.length; i++) {
      const s = stormPillarPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const flicker = 0.78 + Math.sin(s.age * 95 + i * 2.1) * 0.32;
      const widthScale = (1.25 - p * 0.75) * flicker;
      s.outer.scale.set(widthScale, 1, widthScale);
      s.core.scale.set(widthScale * 0.85, 1, widthScale * 0.85);
      const fade = 1 - p;
      s.outerMat.opacity = fade * 0.94;
      s.coreMat.opacity = Math.max(0, 1 - p * 1.25);
      s.ring.scale.setScalar(0.5 + (1 - fade * fade) * 3.8);
      s.ringMat.opacity = fade * 0.94;
    }

    // Rechargeable Smoke Bomb Clouds (slow swirl + gentle expansion + clean fade-out)
    for (let i = 0; i < smokeCloudPool.length; i++) {
      const s = smokeCloudPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      const expandT = Math.min(1, s.age / 0.48);
      const easedExpand = 1 - (1 - expandT) * (1 - expandT);
      const cloudScale = s.radius * (0.45 + 0.55 * easedExpand) * (1 + p * 0.12);
      s.root.scale.set(cloudScale, Math.min(3.8, cloudScale * 0.24), cloudScale);
      s.root.rotation.y += safeDt * 0.36;
      const fadeOut = p > 0.7 ? (1 - p) / 0.3 : 1.0;
      for (let k = 0; k < s.puffs.length; k++) {
        const puff = s.puffs[k];
        const [, oy] = smokeOffsets[k];
        puff.position.y = oy + Math.sin(s.age * 2.1 + k * 1.3) * 0.08;
        puff.rotation.y += safeDt * (k % 2 === 0 ? 0.5 : -0.45);
        s.mats[k].opacity = (k === 5 ? 0.28 : 0.36) * fadeOut;
      }
      s.baseRing.scale.setScalar(0.96 + Math.sin(s.age * 3.2) * 0.04);
      s.ringMat.opacity = 0.28 * fadeOut;
    }
  }

  function clear(): void {
    aActive.fill(0);
    for (let i = 0; i < ADDITIVE_PARTICLE_COUNT; i++) {
      const o = i * 16;
      aMatArray[o + 0] = 0; aMatArray[o + 5] = 0; aMatArray[o + 10] = 0;
    }
    addMesh.instanceMatrix.needsUpdate = true;

    nActive.fill(0);
    for (let i = 0; i < ALPHA_PARTICLE_COUNT; i++) {
      const o = i * 16;
      nMatArray[o + 0] = 0; nMatArray[o + 5] = 0; nMatArray[o + 10] = 0;
    }
    alphaMesh.instanceMatrix.needsUpdate = true;

    for (const r of ribbonPool) { r.entityId = ''; r.sampleCount = 0; r.fadeTimer = 0; r.mesh.visible = false; }
    for (const d of decalPool) { d.active = false; d.mesh.visible = false; }
    for (const s of smokeCloudPool) { s.active = false; s.root.visible = false; }
    for (const s of crossFlashPool) { s.active = false; s.root.visible = false; }
    for (const s of lavaPool) { s.active = false; s.root.visible = false; }
    for (const s of goldShotPool) { s.active = false; s.root.visible = false; }
    for (const s of airBurnPool) { s.active = false; s.root.visible = false; }
    for (const s of barrierPool) { s.active = false; s.root.visible = false; }
    for (const s of slashPool) { s.active = false; s.mesh.visible = false; }
    for (const s of explosionPool) { s.active = false; s.root.visible = false; }
    for (const s of dashPool) { s.active = false; s.root.visible = false; }
    for (const s of koPool) { s.active = false; s.root.visible = false; }
    for (const s of burstPool) { s.active = false; s.root.visible = false; }
    for (const h of hazardPool) { h.root.visible = false; }
    for (const b of bossRingPool) { b.root.visible = false; }
    for (const sp of stormPillarPool) { sp.active = false; sp.root.visible = false; }
    stormRingGroup.visible = false;
    dungeonGateGroup.visible = false;
    spiritOrbGroup.visible = false;
  }

  function dispose(): void {
    clear();
    scene.remove(group);
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
    for (const tex of textures) tex.dispose();
  }

  return {
    group,
    spawnLavaRise,
    spawnGoldShot,
    spawnAirBurn,
    spawnPotionBarrier,
    spawnMeleeSlash,
    spawnHitSparks,
    spawnBloodSplatter,
    emitWoundDrip,
    spawnExplosion,
    spawnKoShockwave,
    spawnKoStorm,
    emitWeaponAura,
    emitEmberTrail,
    updateSpiritOrb,
    spawnSpiritOrbPickup,
    spawnPillarImpact,
    spawnTierFinisher,
    emitSpiritSurgeMotes,
    spawnWallSlamBurst,
    emitZenOverdriveMotes,
    updateHazardZones,
    spawnVortexSwirl,
    spawnGoldBeamCorridor,
    updateBossRings,
    updateStormRing,
    spawnArmorLightningCast,
    spawnArmorLightningImpact,
    spawnFireballCast,
    spawnBossJumpLaunch,
    spawnBossJumpSlam,
    updateDungeonGate,
    spawnStormTempest,
    spawnDashAfterimage,
    spawnPerfectParry,
    spawnGuardBlock,
    spawnGuardShatter,
    spawnWeaponClash,
    spawnHeavyWindup,
    spawnDustPuffs,
    spawnRageTransition,
    spawnVictoryCelebration,
    spawnAnimeCrossFlash,
    updateBladeTrail,
    spawnGroundDecal,
    spawnSmokeCloud,
    update,
    clear,
    dispose,
  };
}
