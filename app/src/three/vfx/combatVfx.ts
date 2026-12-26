import * as THREE from 'three';

export interface Vec3Like {
  x: number;
  y?: number;
  z: number;
}

export type GroundDecalKind = 'scorch' | 'crack' | 'fissure';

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
  spawnBloodSplatter: (origin: Vec3Like, heavy?: boolean) => void;
  spawnExplosion: (origin: Vec3Like, radius?: number) => void;
  spawnKoShockwave: (origin: Vec3Like, colorHex?: number) => void;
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
  } else {
    // Cracked earth or glowing molten fissure spokes
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half * 0.85);
    grad.addColorStop(0.0, kind === 'fissure' ? 'rgba(255, 96, 16, 0.88)' : 'rgba(28, 22, 18, 0.82)');
    grad.addColorStop(0.55, kind === 'fissure' ? 'rgba(60, 18, 8, 0.52)' : 'rgba(36, 28, 22, 0.4)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = kind === 'fissure' ? 'rgba(255, 175, 45, 0.95)' : 'rgba(14, 10, 8, 0.9)';
    ctx.lineWidth = kind === 'fissure' ? 3.2 : 2.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.18;
      ctx.beginPath();
      ctx.moveTo(half, half);
      const midR = half * 0.42;
      const endR = half * (0.72 + (i % 3) * 0.08);
      ctx.lineTo(half + Math.cos(a + 0.12) * midR, half + Math.sin(a + 0.12) * midR);
      ctx.lineTo(half + Math.cos(a - 0.08) * endR, half + Math.sin(a - 0.08) * endR);
      ctx.stroke();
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
    decalPool.push({ active: false, age: 0, duration: 7.5, mesh, mat });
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
    for (let r = 0; r < 5; r++) {
      const mesh = new THREE.Mesh(vortexRingGeo, ringMat);
      mesh.position.y = 0.35 + r * 0.68;
      mesh.scale.setScalar(0.8 + r * 0.26);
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
    core.position.y = 1.65;
    root.add(core);

    group.add(root);
    airBurnPool.push({ active: false, age: 0, duration: 1.05, root, rings, ringMat, core, coreMat });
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

  // --- POOL 9: INTERPLAY SHOCKWAVE RINGS ---
  const burstPool: BurstRingSlot[] = [];
  for (let i = 0; i < 8; i++) {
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
    slot.duration = kind === 'fissure' ? 8.5 : 7.0;
    slot.mesh.visible = true;
    slot.mesh.position.set(origin.x, 0.025 + (decalCursor % 4) * 0.002, origin.z);
    slot.mesh.rotation.z = nextRand() * Math.PI * 2;
    slot.mesh.scale.setScalar(scale);
    slot.mat.map = kind === 'fissure' ? fissureDecalTex : kind === 'crack' ? crackDecalTex : scorchDecalTex;
    slot.mat.needsUpdate = true;
    slot.mat.opacity = 0.88;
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

  function spawnHitSparks(origin: Vec3Like, colorHex = 0xffe066): void {
    const y0 = origin.y ?? 1.1;
    spawnAnimeCrossFlash({ x: origin.x, y: y0, z: origin.z }, colorHex, 1.2);
    // Vermilion & gold-leaf sparks (Additive Pool A)
    for (let i = 0; i < 14; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 4.2 + nextRand() * 6.5;
      const col = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xd9301e : colorHex;
      emitAdditive(
        origin.x, y0, origin.z,
        Math.cos(a) * spd, 2.4 + nextRand() * 5.0, Math.sin(a) * spd,
        0.26 + nextRand() * 0.2, 0.85 + nextRand() * 0.65, -18, 0.95, col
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
    // Dark volcanic ash plume + molten fissure ground decal
    spawnDustPuffs(origin, 12, 0x2c2220);
    spawnGroundDecal(origin, 'fissure', 2.4);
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

    spawnAnimeCrossFlash({ x: slot.toX, y: slot.toY, z: slot.toZ }, 0xffd700, 1.85);
    spawnGroundDecal({ x: midX, z: midZ }, 'scorch', 1.4);
    spawnGroundDecal({ x: slot.toX, z: slot.toZ }, 'scorch', 1.8);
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

  function spawnBloodSplatter(origin: Vec3Like, heavy = false): void {
    const y0 = origin.y ?? 1.2;
    const count = heavy ? 22 : 13;
    // Stylized crimson-scarlet slash droplets (Pool B dark crimson + Pool A hot scarlet streaks)
    for (let i = 0; i < count; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = (heavy ? 4.4 : 3.0) + nextRand() * (heavy ? 6.2 : 4.2);
      const col = i % 3 === 0 ? 0x8a0718 : i % 3 === 1 ? 0xdc143c : 0xff2a4b;
      emitAlpha(
        origin.x + (nextRand() - 0.5) * 0.25,
        y0 + (nextRand() - 0.5) * 0.25,
        origin.z + (nextRand() - 0.5) * 0.25,
        Math.cos(a) * spd,
        2.0 + nextRand() * (heavy ? 5.2 : 3.6),
        Math.sin(a) * spd,
        0.34 + nextRand() * 0.26,
        (heavy ? 0.95 : 0.72) + nextRand() * 0.55,
        -16,
        0.93,
        col
      );
      if (i % 2 === 0) {
        emitAdditive(
          origin.x,
          y0,
          origin.z,
          Math.cos(a) * spd * 1.15,
          2.2 + nextRand() * 4.5,
          Math.sin(a) * spd * 1.15,
          0.22 + nextRand() * 0.16,
          0.75 + nextRand() * 0.5,
          -18,
          0.95,
          heavy ? 0xff4d3b : 0xff2a4b
        );
      }
    }
    if (heavy) {
      spawnBurstRing(origin, 1.15, 0xff2a4b, 0xffd166, 0.35, 3.6, 0.34);
    } else {
      spawnBurstRing(origin, 1.15, 0xdc143c, 0xff5a5f, 0.28, 2.2, 0.24);
    }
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
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.0, z: origin.z }, 0xff771a, 2.0);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 0.8, z: origin.z }, 0xff4d0a);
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
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xffd700, 2.2);
    spawnBurstRing(origin, 1.15, 0xffd700, 0xffffff, 0.45, 4.4, 0.48);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const spd = 6.0 + nextRand() * 5.0;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.2, origin.z,
        Math.cos(a) * spd, 2.2 + nextRand() * 4.0, Math.sin(a) * spd,
        0.38 + nextRand() * 0.22, 1.15 + nextRand() * 0.6, -12, 0.95,
        i % 2 === 0 ? 0xffffff : 0xffd700
      );
    }
  }

  function spawnGuardBlock(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.1, 0x60d5ff, 0xe0f8ff, 0.35, 2.2, 0.28);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.15, z: origin.z }, 0x7dd3fc);
  }

  function spawnGuardShatter(origin: Vec3Like): void {
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xff2244, 1.9);
    spawnBurstRing(origin, 1.15, 0xff2244, 0xff9944, 0.5, 4.2, 0.5);
    spawnGroundDecal(origin, 'crack', 1.45);
    for (let i = 0; i < 24; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 5.0 + nextRand() * 5.5;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.15, origin.z,
        Math.cos(a) * spd, 2.8 + nextRand() * 4.4, Math.sin(a) * spd,
        0.42 + nextRand() * 0.25, 1.25 + nextRand() * 0.7, -15, 0.94,
        i % 2 === 0 ? 0xff1c42 : 0xffaa33
      );
    }
  }

  function spawnWeaponClash(origin: Vec3Like): void {
    spawnAnimeCrossFlash({ x: origin.x, y: (origin.y ?? 0) + 1.2, z: origin.z }, 0xfff0a8, 2.1);
    spawnBurstRing(origin, 1.2, 0xfff0a8, 0xffffff, 0.4, 3.6, 0.36);
    for (let i = 0; i < 28; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 5.5 + nextRand() * 6.5;
      emitAdditive(
        origin.x, (origin.y ?? 0) + 1.2, origin.z,
        Math.cos(a) * spd, 3.2 + nextRand() * 5.2, Math.sin(a) * spd,
        0.34 + nextRand() * 0.24, 1.0 + nextRand() * 0.7, -18, 0.96,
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
        aVy[i] = Math.abs(aVy[i]) * 0.35;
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
    }

    // Multi-Stage Gold Shot (inward charge implosion -> rail-beam + 5 expanding shock-rings)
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

      const beamScale = 1.4 - p * 0.9;
      s.innerBeam.scale.x = beamScale; s.innerBeam.scale.y = beamScale;
      s.outerBeam.scale.x = beamScale * 1.35; s.outerBeam.scale.y = beamScale * 1.35;
      s.innerBeamMat.opacity = (1 - p) * 0.96;
      s.outerBeamMat.opacity = (1 - p) * 0.78;
      s.shockRingMat.opacity = (1 - p) * 0.92;
      for (let r = 0; r < s.shockRings.length; r++) {
        const ringDelay = r * 0.06;
        const rp = Math.max(0, Math.min(1, (p - ringDelay) / 0.7));
        s.shockRings[r].scale.setScalar(0.35 + rp * 2.1);
      }
      s.impactRing.scale.setScalar(0.6 + p * 3.6);
      s.impactMat.opacity = (1 - p) * 0.92;
      s.orbMat.opacity = (1 - p) * 0.98;
      for (let k = 0; k < s.orbs.length; k++) {
        const frac = Math.min(1, p * 1.35 - k * 0.12);
        const f = Math.max(0, frac);
        const swirl = p * 12 + k * 1.6;
        const spread = Math.sin(f * Math.PI) * 0.45;
        s.orbs[k].position.set(
          s.fromX + (s.toX - s.fromX) * f + Math.cos(swirl) * spread,
          s.fromY + (s.toY - s.fromY) * f + Math.sin(swirl) * spread,
          s.fromZ + (s.toZ - s.fromZ) * f
        );
        s.orbs[k].scale.setScalar(0.8 + Math.sin(f * Math.PI) * 0.6);
      }
    }

    // Ground Decals (fade cleanly over 6-9s)
    for (let i = 0; i < decalPool.length; i++) {
      const d = decalPool[i];
      if (!d.active) continue;
      d.age += safeDt;
      const p = d.age / d.duration;
      if (p >= 1) { d.active = false; d.mesh.visible = false; continue; }
      d.mat.opacity = p > 0.65 ? ((1 - p) / 0.35) * 0.88 : 0.88;
    }

    // Air Burn
    for (let i = 0; i < airBurnPool.length; i++) {
      const s = airBurnPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) { s.active = false; s.root.visible = false; continue; }
      s.root.rotation.y += safeDt * 12;
      const expand = 0.7 + p * 1.65;
      s.core.scale.set(expand, 0.8 + p * 0.8, expand);
      for (let k = 0; k < s.rings.length; k++) {
        const r = s.rings[k];
        r.scale.setScalar((0.7 + k * 0.24) * expand);
        r.position.y = 0.25 + k * 0.68 + p * 1.1;
      }
      s.ringMat.opacity = (1 - p) * 0.9;
      s.coreMat.opacity = (1 - p) * 0.5;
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
    spawnExplosion,
    spawnKoShockwave,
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
    update,
    clear,
    dispose,
  };
}
