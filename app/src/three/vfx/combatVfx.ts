import * as THREE from 'three';

export interface Vec3Like {
  x: number;
  y?: number;
  z: number;
}

export interface CombatVfxManager {
  group: THREE.Group;
  spawnLavaRise: (origin: Vec3Like) => void;
  spawnGoldShot: (from: Vec3Like, to: Vec3Like) => void;
  spawnAirBurn: (origin: Vec3Like) => void;
  spawnPotionBarrier: (origin: Vec3Like, potionType?: string) => void;
  spawnMeleeSlash: (origin: Vec3Like, yaw: number, colorHex?: number) => void;
  spawnHitSparks: (origin: Vec3Like, colorHex?: number) => void;
  spawnExplosion: (origin: Vec3Like, radius?: number) => void;
  spawnKoShockwave: (origin: Vec3Like, colorHex?: number) => void;
  spawnDashAfterimage: (origin: Vec3Like, yaw: number, colorHex?: number) => void;
  /** Iteration 2 GPU Particle & Samurai Interplay VFX */
  spawnPerfectParry: (origin: Vec3Like) => void;
  spawnGuardBlock: (origin: Vec3Like, yaw?: number) => void;
  spawnGuardShatter: (origin: Vec3Like) => void;
  spawnWeaponClash: (origin: Vec3Like) => void;
  spawnHeavyWindup: (origin: Vec3Like, colorHex?: number) => void;
  spawnDustPuffs: (origin: Vec3Like, count?: number, colorHex?: number) => void;
  spawnRageTransition: (origin: Vec3Like) => void;
  update: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

const GPU_PARTICLE_COUNT = 260;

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
  innerBeam: THREE.Mesh;
  innerBeamMat: THREE.MeshBasicMaterial;
  outerBeam: THREE.Mesh;
  outerBeamMat: THREE.MeshBasicMaterial;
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
  const slashGeo = trackGeo(new THREE.RingGeometry(0.65, 1.92, 20, 1, -Math.PI * 0.5, Math.PI));
  slashGeo.rotateX(-Math.PI / 2);
  const particleGeo = trackGeo(new THREE.OctahedronGeometry(0.12, 0));
  const explosionSphereGeo = trackGeo(new THREE.SphereGeometry(1, 16, 12));
  const koPillarCoreGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.72, 11, 14, 1, true));
  const koPillarAuraGeo = trackGeo(new THREE.CylinderGeometry(0.9, 1.5, 10, 14, 1, true));
  const dashBodyGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 1.45, 8));
  const dashHeadGeo = trackGeo(new THREE.SphereGeometry(0.22, 8, 6));
  const flashSphereGeo = trackGeo(new THREE.SphereGeometry(0.55, 10, 8));

  // --- GPU INSTANCED PARTICLE SYSTEM (260 pooled particles in 1 draw call, zero per-frame allocations!) ---
  const particleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, GPU_PARTICLE_COUNT);
  particleMesh.name = 'gpu_combat_particles';
  particleMesh.frustumCulled = false;
  particleMesh.castShadow = false;
  particleMesh.receiveShadow = false;
  group.add(particleMesh);

  const pActive = new Uint8Array(GPU_PARTICLE_COUNT);
  const pX = new Float32Array(GPU_PARTICLE_COUNT);
  const pY = new Float32Array(GPU_PARTICLE_COUNT);
  const pZ = new Float32Array(GPU_PARTICLE_COUNT);
  const pVx = new Float32Array(GPU_PARTICLE_COUNT);
  const pVy = new Float32Array(GPU_PARTICLE_COUNT);
  const pVz = new Float32Array(GPU_PARTICLE_COUNT);
  const pAge = new Float32Array(GPU_PARTICLE_COUNT);
  const pMaxAge = new Float32Array(GPU_PARTICLE_COUNT);
  const pSize = new Float32Array(GPU_PARTICLE_COUNT);
  const pGravity = new Float32Array(GPU_PARTICLE_COUNT);
  const pDrag = new Float32Array(GPU_PARTICLE_COUNT);
  const pMatArray = particleMesh.instanceMatrix.array as Float32Array;
  const scratchColor = new THREE.Color();
  let particleCursor = 0;

  // Hide all particle slots initially (scale 0)
  for (let i = 0; i < GPU_PARTICLE_COUNT; i++) {
    const o = i * 16;
    pMatArray[o + 15] = 1;
    particleMesh.setColorAt(i, scratchColor.setHex(0xffffff));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

  function emitParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxAge: number,
    size: number,
    gravity: number,
    drag: number,
    colorHex: number
  ): void {
    const i = particleCursor;
    particleCursor = (particleCursor + 1) % GPU_PARTICLE_COUNT;
    pActive[i] = 1;
    pX[i] = x;
    pY[i] = y;
    pZ[i] = z;
    pVx[i] = vx;
    pVy[i] = vy;
    pVz[i] = vz;
    pAge[i] = 0;
    pMaxAge[i] = maxAge;
    pSize[i] = size;
    pGravity[i] = gravity;
    pDrag[i] = drag;
    particleMesh.setColorAt(i, scratchColor.setHex(colorHex));
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  }

  let rngSeed = 918273;
  function nextRand(): number {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }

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
      active: false,
      age: 0,
      duration: 1.15,
      root,
      poolGlow,
      poolMat,
      ring,
      ringMat,
      spires,
      coreSpires,
      crustMat,
      coreMat,
    });
  }

  // --- POOL 2: GOLD SHOT ---
  const goldShotPool: GoldShotSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const innerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const innerBeam = new THREE.Mesh(innerBeamGeo, innerBeamMat);
    root.add(innerBeam);

    const outerBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffcb2b,
        transparent: true,
        opacity: 0.76,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const outerBeam = new THREE.Mesh(outerBeamGeo, outerBeamMat);
    root.add(outerBeam);

    const impactMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe670,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const impactRing = new THREE.Mesh(ringGeo, impactMat);
    impactRing.rotation.x = -Math.PI / 2;
    root.add(impactRing);

    const orbMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff4a8,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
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
      active: false,
      age: 0,
      duration: 0.72,
      root,
      innerBeam,
      innerBeamMat,
      outerBeam,
      outerBeamMat,
      impactRing,
      impactMat,
      orbs,
      orbMat,
      fromX: 0,
      fromY: 1,
      fromZ: 0,
      toX: 0,
      toY: 1,
      toZ: 5,
    });
  }

  // --- POOL 3: AIR BURN ---
  const airBurnPool: AirBurnSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff451c,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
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
        color: 0xffa62b,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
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
        map: hexShieldTex,
        color: 0x3be8ff,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    root.add(dome);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xb8ffff,
        transparent: true,
        opacity: 0.92,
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
    barrierPool.push({ active: false, age: 0, duration: 0.85, root, dome, domeMat, ring, ringMat });
  }

  // --- POOL 5: MELEE SLASH ARCS ---
  const slashPool: SlashSlot[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: slashGradTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    slashPool.push({ active: false, age: 0, duration: 0.24, mesh, mat, baseYaw: 0 });
  }

  // --- POOL 6: GRENADE EXPLOSIONS ---
  const explosionPool: ExplosionSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const flashMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff8d6,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const flashCore = new THREE.Mesh(explosionSphereGeo, flashMat);
    root.add(flashCore);

    const sphereMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff3b08,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const sphere = new THREE.Mesh(explosionSphereGeo, sphereMat);
    root.add(sphere);

    const smokeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x241916,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      })
    );
    const smokeCloud = new THREE.Mesh(explosionSphereGeo, smokeMat);
    smokeCloud.position.y = 0.65;
    root.add(smokeCloud);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff6b14,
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
    explosionPool.push({
      active: false,
      age: 0,
      duration: 0.62,
      maxRadius: 3.6,
      root,
      flashCore,
      flashMat,
      sphere,
      sphereMat,
      smokeCloud,
      smokeMat,
      ring,
      ringMat,
    });
  }

  // --- POOL 7: DASH AFTERIMAGES ---
  const dashPool: DashSlot[] = [];
  for (let i = 0; i < 6; i++) {
    const root = new THREE.Group();
    root.visible = false;
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x5effa8,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const body = new THREE.Mesh(dashBodyGeo, mat);
    body.position.y = 0.9;
    root.add(body);
    const head = new THREE.Mesh(dashHeadGeo, mat);
    head.position.y = 1.78;
    root.add(head);
    group.add(root);
    dashPool.push({ active: false, age: 0, duration: 0.28, root, mat });
  }

  // --- POOL 8: KO SHOCKWAVES & BOSS RAGE PILLARS ---
  const koPool: KoSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const pillarCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const pillarCore = new THREE.Mesh(koPillarCoreGeo, pillarCoreMat);
    pillarCore.position.y = 5.5;
    root.add(pillarCore);

    const pillarAuraMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff2e4c,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const pillarAura = new THREE.Mesh(koPillarAuraGeo, pillarAuraMat);
    pillarAura.position.y = 5.0;
    root.add(pillarAura);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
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
      active: false,
      age: 0,
      duration: 1.0,
      root,
      pillarCore,
      pillarCoreMat,
      pillarAura,
      pillarAuraMat,
      ringInner,
      ringOuter,
      ringMat,
    });
  }

  // --- POOL 9: INTERPLAY SHOCKWAVE RINGS (Perfect Parry, Guard Block, Guard Shatter, Weapon Clash, Heavy Windup) ---
  const burstPool: BurstRingSlot[] = [];
  for (let i = 0; i < 8; i++) {
    const root = new THREE.Group();
    root.visible = false;

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffdf4d,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);

    const flashMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const flash = new THREE.Mesh(flashSphereGeo, flashMat);
    root.add(flash);

    group.add(root);
    burstPool.push({
      active: false,
      age: 0,
      duration: 0.42,
      startScale: 0.4,
      endScale: 3.2,
      root,
      ring,
      ringMat,
      flash,
      flashMat,
    });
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
    for (let i = 0; i < 16; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 3.2 + nextRand() * 5.2;
      const col = i % 3 === 0 ? 0xffffff : colorHex;
      emitParticle(
        origin.x,
        y0,
        origin.z,
        Math.cos(a) * spd,
        2.2 + nextRand() * 4.5,
        Math.sin(a) * spd,
        0.28 + nextRand() * 0.22,
        0.85 + nextRand() * 0.65,
        -16,
        0.96,
        col
      );
    }
  }

  function spawnDustPuffs(origin: Vec3Like, count = 8, colorHex = 0xc9b489): void {
    for (let i = 0; i < count; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 1.0 + nextRand() * 2.2;
      emitParticle(
        origin.x + (nextRand() - 0.5) * 0.5,
        (origin.y ?? 0) + 0.14,
        origin.z + (nextRand() - 0.5) * 0.5,
        Math.cos(a) * spd,
        0.6 + nextRand() * 1.2,
        Math.sin(a) * spd,
        0.35 + nextRand() * 0.25,
        1.2 + nextRand() * 0.9,
        -1.5,
        0.9,
        colorHex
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
    // Rising glowing magma embers
    for (let i = 0; i < 24; i++) {
      const a = nextRand() * Math.PI * 2;
      const r = nextRand() * 2.2;
      emitParticle(
        origin.x + Math.cos(a) * r,
        0.2 + nextRand() * 0.6,
        origin.z + Math.sin(a) * r,
        Math.cos(a) * (0.8 + nextRand() * 1.8),
        4.2 + nextRand() * 4.5,
        Math.sin(a) * (0.8 + nextRand() * 1.8),
        0.55 + nextRand() * 0.45,
        0.9 + nextRand() * 0.8,
        -3.5,
        0.97,
        i % 2 === 0 ? 0xff771a : 0xffdf4d
      );
    }
  }

  function spawnGoldShot(from: Vec3Like, to: Vec3Like): void {
    const slot = goldShotPool.find((s) => !s.active) ?? goldShotPool[0];
    slot.active = true;
    slot.age = 0;
    slot.fromX = from.x;
    slot.fromY = from.y ?? 1.25;
    slot.fromZ = from.z;
    slot.toX = to.x;
    slot.toY = to.y ?? 1.15;
    slot.toZ = to.z;
    slot.root.visible = true;

    const dx = slot.toX - slot.fromX;
    const dy = slot.toY - slot.fromY;
    const dz = slot.toZ - slot.fromZ;
    const dist = Math.max(0.5, Math.sqrt(dx * dx + dy * dy + dz * dz));

    const midX = (slot.fromX + slot.toX) * 0.5;
    const midY = (slot.fromY + slot.toY) * 0.5;
    const midZ = (slot.fromZ + slot.toZ) * 0.5;

    slot.innerBeam.position.set(midX, midY, midZ);
    slot.innerBeam.lookAt(slot.toX, slot.toY, slot.toZ);
    slot.innerBeam.scale.set(1, 1, dist);

    slot.outerBeam.position.set(midX, midY, midZ);
    slot.outerBeam.lookAt(slot.toX, slot.toY, slot.toZ);
    slot.outerBeam.scale.set(1, 1, dist);

    slot.impactRing.position.set(slot.toX, 0.08, slot.toZ);
    slot.impactRing.scale.setScalar(0.5);

    slot.innerBeamMat.opacity = 0.96;
    slot.outerBeamMat.opacity = 0.78;
    slot.impactMat.opacity = 0.92;
    slot.orbMat.opacity = 0.98;

    // Golden lightning-arc sparks along beam + target impact burst
    for (let i = 0; i < 20; i++) {
      const f = i / 20;
      emitParticle(
        slot.fromX + dx * f + (nextRand() - 0.5) * 0.5,
        slot.fromY + dy * f + (nextRand() - 0.5) * 0.5,
        slot.fromZ + dz * f + (nextRand() - 0.5) * 0.5,
        (nextRand() - 0.5) * 4.0,
        1.5 + nextRand() * 3.0,
        (nextRand() - 0.5) * 4.0,
        0.35 + nextRand() * 0.25,
        1.0 + nextRand() * 0.6,
        -6,
        0.95,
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
    // Swirling skyfire embers
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      emitParticle(
        origin.x + Math.cos(a) * 1.4,
        0.3 + nextRand() * 1.5,
        origin.z + Math.sin(a) * 1.4,
        -Math.sin(a) * 4.5,
        4.5 + nextRand() * 3.0,
        Math.cos(a) * 4.5,
        0.5 + nextRand() * 0.4,
        1.0 + nextRand() * 0.6,
        -1.5,
        0.96,
        i % 2 === 0 ? 0xff451c : 0xffb733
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

  function spawnMeleeSlash(origin: Vec3Like, yaw: number, colorHex = 0xe8faff): void {
    const slot = slashPool.find((s) => !s.active) ?? slashPool[0];
    slot.active = true;
    slot.age = 0;
    slot.baseYaw = yaw;
    slot.mesh.visible = true;
    slot.mesh.position.set(origin.x, (origin.y ?? 0) + 1.15, origin.z);
    slot.mesh.rotation.set(0.18, yaw - 0.85, 0.12);
    slot.mesh.scale.setScalar(0.85);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.95;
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
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 0.8, z: origin.z }, 0xff4d0a);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.1, z: origin.z }, 0xffcc33);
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
    spawnDustPuffs(origin, 6, 0xd4c398);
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
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.1, z: origin.z }, 0xffe066);
  }

  function spawnPerfectParry(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.15, 0xffd700, 0xffffff, 0.45, 4.4, 0.48);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const spd = 5.5 + nextRand() * 4.5;
      emitParticle(
        origin.x,
        (origin.y ?? 0) + 1.2,
        origin.z,
        Math.cos(a) * spd,
        2.0 + nextRand() * 3.8,
        Math.sin(a) * spd,
        0.38 + nextRand() * 0.22,
        1.15 + nextRand() * 0.6,
        -12,
        0.95,
        i % 2 === 0 ? 0xffffff : 0xffd700
      );
    }
  }

  function spawnGuardBlock(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.1, 0x60d5ff, 0xe0f8ff, 0.35, 2.2, 0.28);
    spawnHitSparks({ x: origin.x, y: (origin.y ?? 0) + 1.15, z: origin.z }, 0x7dd3fc);
  }

  function spawnGuardShatter(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.15, 0xff2244, 0xff9944, 0.5, 4.2, 0.5);
    for (let i = 0; i < 24; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 4.5 + nextRand() * 5.0;
      emitParticle(
        origin.x,
        (origin.y ?? 0) + 1.15,
        origin.z,
        Math.cos(a) * spd,
        2.8 + nextRand() * 4.2,
        Math.sin(a) * spd,
        0.42 + nextRand() * 0.25,
        1.25 + nextRand() * 0.7,
        -15,
        0.94,
        i % 2 === 0 ? 0xff1c42 : 0xffaa33
      );
    }
  }

  function spawnWeaponClash(origin: Vec3Like): void {
    spawnBurstRing(origin, 1.2, 0xfff0a8, 0xffffff, 0.4, 3.6, 0.36);
    for (let i = 0; i < 28; i++) {
      const a = nextRand() * Math.PI * 2;
      const spd = 5.0 + nextRand() * 6.0;
      emitParticle(
        origin.x,
        (origin.y ?? 0) + 1.2,
        origin.z,
        Math.cos(a) * spd,
        3.2 + nextRand() * 5.0,
        Math.sin(a) * spd,
        0.34 + nextRand() * 0.24,
        1.0 + nextRand() * 0.7,
        -18,
        0.96,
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
      emitParticle(
        origin.x + Math.cos(a) * 0.8,
        0.4 + nextRand() * 1.2,
        origin.z + Math.sin(a) * 0.8,
        Math.cos(a) * spd,
        4.5 + nextRand() * 5.5,
        Math.sin(a) * spd,
        0.65 + nextRand() * 0.4,
        1.3 + nextRand() * 0.7,
        -5,
        0.96,
        i % 2 === 0 ? 0xff143b : 0xff8833
      );
    }
  }

  function update(dt: number): void {
    const safeDt = Math.max(0.0001, Math.min(dt, 0.1));

    // Update GPU Instanced Particle System (zero allocations)
    let particlesDirty = false;
    for (let i = 0; i < GPU_PARTICLE_COUNT; i++) {
      if (!pActive[i]) continue;
      particlesDirty = true;
      pAge[i] += safeDt;
      const frac = pAge[i] / pMaxAge[i];
      const o = i * 16;
      if (frac >= 1) {
        pActive[i] = 0;
        pMatArray[o + 0] = 0;
        pMatArray[o + 5] = 0;
        pMatArray[o + 10] = 0;
        continue;
      }

      pVy[i] += pGravity[i] * safeDt;
      const dragPow = pDrag[i];
      pVx[i] *= dragPow;
      pVz[i] *= dragPow;
      pX[i] += pVx[i] * safeDt;
      pY[i] += pVy[i] * safeDt;
      pZ[i] += pVz[i] * safeDt;
      if (pY[i] < 0.06) {
        pY[i] = 0.06;
        pVy[i] = Math.abs(pVy[i]) * 0.35;
      }

      const sc = pSize[i] * (1 - frac * 0.85);
      pMatArray[o + 0] = sc;
      pMatArray[o + 1] = 0;
      pMatArray[o + 2] = 0;
      pMatArray[o + 3] = 0;
      pMatArray[o + 4] = 0;
      pMatArray[o + 5] = sc;
      pMatArray[o + 6] = 0;
      pMatArray[o + 7] = 0;
      pMatArray[o + 8] = 0;
      pMatArray[o + 9] = 0;
      pMatArray[o + 10] = sc;
      pMatArray[o + 11] = 0;
      pMatArray[o + 12] = pX[i];
      pMatArray[o + 13] = pY[i];
      pMatArray[o + 14] = pZ[i];
      pMatArray[o + 15] = 1;
    }
    if (particlesDirty) {
      particleMesh.instanceMatrix.needsUpdate = true;
    }

    // Lava Rise
    for (let i = 0; i < lavaPool.length; i++) {
      const s = lavaPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      const rise = p < 0.28 ? p / 0.28 : 1 - ((p - 0.28) / 0.72) * 0.45;
      for (let k = 0; k < s.spires.length; k++) {
        const sp = s.spires[k];
        const co = s.coreSpires[k];
        const hScale = Math.max(0.05, rise * (k === 0 ? 1.35 : 0.85 + (k % 3) * 0.22));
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

    // Gold Shot
    for (let i = 0; i < goldShotPool.length; i++) {
      const s = goldShotPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      const beamScale = 1.35 - p * 0.85;
      s.innerBeam.scale.x = beamScale;
      s.innerBeam.scale.y = beamScale;
      s.outerBeam.scale.x = beamScale * 1.3;
      s.outerBeam.scale.y = beamScale * 1.3;
      s.innerBeamMat.opacity = (1 - p) * 0.96;
      s.outerBeamMat.opacity = (1 - p) * 0.76;
      s.impactRing.scale.setScalar(0.6 + p * 3.4);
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

    // Air Burn
    for (let i = 0; i < airBurnPool.length; i++) {
      const s = airBurnPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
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
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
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
      if (p >= 1) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.rotation.y = s.baseYaw - 0.85 + p * 1.85;
      s.mesh.scale.setScalar(0.85 + p * 0.7);
      s.mat.opacity = (1 - p) * 0.95;
    }

    // Explosions
    for (let i = 0; i < explosionPool.length; i++) {
      const s = explosionPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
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

    // Dash Afterimages
    for (let i = 0; i < dashPool.length; i++) {
      const s = dashPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      s.mat.opacity = (1 - p) * 0.58;
      s.root.scale.set(1 + p * 0.15, 1, 1 + p * 0.15);
    }

    // KO Shockwaves
    for (let i = 0; i < koPool.length; i++) {
      const s = koPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      const easeOut = 1 - (1 - p) * (1 - p);
      s.pillarCore.scale.set(1 - p * 0.7, 1 + p * 0.6, 1 - p * 0.7);
      s.pillarAura.scale.set(1 - p * 0.5, 1 + p * 0.5, 1 - p * 0.5);
      s.ringInner.scale.setScalar(0.8 + easeOut * 4.5);
      s.ringOuter.scale.setScalar(1.2 + easeOut * 7.2);
      s.pillarCoreMat.opacity = (1 - p) * 0.94;
      s.pillarAuraMat.opacity = (1 - p) * 0.8;
      s.ringMat.opacity = (1 - p) * 0.95;
    }

    // Interplay Burst Rings (Perfect Parry, Guard Block, Guard Shatter, Weapon Clash, Heavy Windup)
    for (let i = 0; i < burstPool.length; i++) {
      const s = burstPool[i];
      if (!s.active) continue;
      s.age += safeDt;
      const p = s.age / s.duration;
      if (p >= 1) {
        s.active = false;
        s.root.visible = false;
        continue;
      }
      const easeOut = 1 - (1 - p) * (1 - p);
      s.ring.scale.setScalar(s.startScale + (s.endScale - s.startScale) * easeOut);
      s.flash.scale.setScalar(0.5 + easeOut * 1.4);
      s.ringMat.opacity = (1 - p) * 0.96;
      s.flashMat.opacity = Math.max(0, 1 - p * 2.1);
    }
  }

  function clear(): void {
    pActive.fill(0);
    for (let i = 0; i < GPU_PARTICLE_COUNT; i++) {
      const o = i * 16;
      pMatArray[o + 0] = 0;
      pMatArray[o + 5] = 0;
      pMatArray[o + 10] = 0;
    }
    particleMesh.instanceMatrix.needsUpdate = true;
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
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
    }
  }

  return {
    group,
    spawnLavaRise,
    spawnGoldShot,
    spawnAirBurn,
    spawnPotionBarrier,
    spawnMeleeSlash,
    spawnHitSparks,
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
    update,
    clear,
    dispose,
  };
}
