import * as THREE from 'three';
import type { ArenaAtmosphere } from '../models/grasslandsArena';

export type WeatherMood = ArenaAtmosphere | 'dungeon';

export interface LightingPreset {
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  sunPos: readonly [number, number, number];
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimHex: number;
  rimIntensity: number;
  rimPos: readonly [number, number, number];
  environmentIntensity: number;
  toneMappingExposure: number;
  shadowBias: number;
  lightningColorHex: number;
}

/**
 * Curated AAA Per-Scene Lighting Direction Presets.
 * Aligned with the woodblock sun/moon disc in grasslandsArena.ts for dramatic
 * raking shadows, warm/cool ink harmony, and crisp samurai silhouette rim-lighting.
 */
export const LIGHTING_PRESETS: Record<WeatherMood, LightingPreset> = {
  day: {
    skyHex: 0xe8dcc2,
    fogHex: 0xdfd3b8,
    fogDensity: 0.0062,
    sunHex: 0xfff3d4,
    sunIntensity: 3.15,
    sunPos: [16, 22, -38],
    hemiSkyHex: 0xd8e8f5,
    hemiGroundHex: 0x475230,
    hemiIntensity: 0.98,
    rimHex: 0x5c96cc,
    rimIntensity: 1.25,
    rimPos: [-20, 15, 24],
    environmentIntensity: 0.68,
    toneMappingExposure: 1.08,
    shadowBias: -0.00045,
    lightningColorHex: 0xfff8e0,
  },
  sunset: {
    skyHex: 0xe88652,
    fogHex: 0xd98a58,
    fogDensity: 0.0085,
    sunHex: 0xffa852,
    sunIntensity: 3.45,
    sunPos: [14, 12, -40],
    hemiSkyHex: 0xd6847c,
    hemiGroundHex: 0x3b1f1c,
    hemiIntensity: 0.88,
    rimHex: 0xff5a2b,
    rimIntensity: 1.55,
    rimPos: [-20, 10, 24],
    environmentIntensity: 0.62,
    toneMappingExposure: 1.12,
    shadowBias: -0.0005,
    lightningColorHex: 0xffb366,
  },
  twilight: {
    skyHex: 0x16203b,
    fogHex: 0x1f2e52,
    fogDensity: 0.0105,
    sunHex: 0xcce0ff,
    sunIntensity: 2.45,
    sunPos: [-16, 28, -36],
    hemiSkyHex: 0x5d7db8,
    hemiGroundHex: 0x151e2e,
    hemiIntensity: 0.96,
    rimHex: 0x7cbfff,
    rimIntensity: 1.6,
    rimPos: [20, 16, 24],
    environmentIntensity: 0.56,
    toneMappingExposure: 1.06,
    shadowBias: -0.00045,
    lightningColorHex: 0xcce6ff,
  },
  shadow_king: {
    skyHex: 0x14080e,
    fogHex: 0x260c14,
    fogDensity: 0.0118,
    sunHex: 0xff8a75,
    sunIntensity: 3.05,
    sunPos: [4, 16, -40],
    hemiSkyHex: 0x8f2e42,
    hemiGroundHex: 0x140a0e,
    hemiIntensity: 0.82,
    rimHex: 0xff2436,
    rimIntensity: 1.85,
    rimPos: [-18, 12, 24],
    environmentIntensity: 0.52,
    toneMappingExposure: 1.1,
    shadowBias: -0.0005,
    lightningColorHex: 0xff2a1f,
  },
  dungeon: {
    skyHex: 0x10131c,
    fogHex: 0x181c28,
    fogDensity: 0.0135,
    sunHex: 0xffb86b,
    sunIntensity: 2.65,
    sunPos: [14, 24, 18],
    hemiSkyHex: 0x4b5a78,
    hemiGroundHex: 0x16141a,
    hemiIntensity: 0.88,
    rimHex: 0x6ba8d4,
    rimIntensity: 1.55,
    rimPos: [-18, 14, -26],
    environmentIntensity: 0.54,
    toneMappingExposure: 1.08,
    shadowBias: -0.00048,
    lightningColorHex: 0x5eead4,
  },
};

export interface WeatherUpdateResult {
  lightningFlash: number;
  lightningColor: number;
}

export interface WeatherSystem {
  group: THREE.Group;
  getMood: () => WeatherMood;
  setMood: (mood: WeatherMood) => void;
  triggerLightningFlash: (colorHex?: number) => void;
  update: (
    elapsed: number,
    dt: number,
    playerX?: number,
    playerZ?: number,
  ) => WeatherUpdateResult;
  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

const GOD_RAY_COUNT = 5;
const MIST_RIBBON_COUNT = 8;
const RAIN_STREAK_COUNT = 260;
const SPLASH_RIPPLE_COUNT = 36;
const WIND_PARTICLE_COUNT = 160;
const EMBER_COUNT = 64;

const RAIN_AREA_SIZE = 42;
const RAIN_HALF_SIZE = RAIN_AREA_SIZE * 0.5;
const RAIN_MAX_Y = 22;

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapAroundCenter(val: number, center: number, span: number): number {
  const half = span * 0.5;
  let rel = (val - center + half) % span;
  if (rel < 0) rel += span;
  return center - half + rel;
}

/**
 * Soft volumetric crepuscular light-shaft texture with zero hard borders.
 */
function createGodRayTexture(size = 256): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  // Primary vertical taper (bright high up, gently diffusing toward the meadow)
  const vGrad = ctx.createLinearGradient(0, 0, 0, size);
  vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  vGrad.addColorStop(0.14, 'rgba(255, 255, 255, 0.72)');
  vGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.52)');
  vGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.16)');
  vGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  // Layered soft horizontal beams (creates subtle internal crepuscular striations)
  const rays = [
    { cx: 0.5, rx: 0.44, a: 0.55 },
    { cx: 0.36, rx: 0.22, a: 0.35 },
    { cx: 0.64, rx: 0.2, a: 0.32 },
    { cx: 0.52, rx: 0.14, a: 0.38 },
  ];

  for (let i = 0; i < rays.length; i++) {
    const r = rays[i];
    const x0 = r.cx * size;
    const rad = r.rx * size;
    const hGrad = ctx.createLinearGradient(x0 - rad, 0, x0 + rad, 0);
    hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${r.a})`);
    hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, size, size);
  }

  // Mask with vertical fade so top and bottom edges are 100% seamless
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Low-hugging procedural wispy mist ribbon texture (fades cleanly to 0 at all edges).
 */
function createMistRibbonTexture(size = 256): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const rand = makeRng(44921);

  for (let i = 0; i < 20; i++) {
    const cx = size * (0.2 + rand() * 0.6);
    const cy = size * (0.35 + rand() * 0.34);
    const rx = size * (0.14 + rand() * 0.16);
    const ry = size * (0.12 + rand() * 0.14);
    const alpha = 0.09 + rand() * 0.12;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0.0, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(0.55, `rgba(255, 255, 255, ${alpha * 0.45})`);
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Elliptical edge fade mask so no quad seam ever appears
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.08,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  mask.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  mask.addColorStop(0.65, 'rgba(255, 255, 255, 0.72)');
  mask.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Stylized Ukiyo-e concentric rain splash ripple texture.
 */
function createSplashRippleTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  // Outer crisp ring
  ctx.strokeStyle = 'rgba(220, 238, 255, 0.85)';
  ctx.lineWidth = size * 0.045;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Inner secondary ripple
  ctx.strokeStyle = 'rgba(190, 220, 255, 0.48)';
  ctx.lineWidth = size * 0.03;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  // Central impact bead
  const bead = ctx.createRadialGradient(half, half, 0, half, half, half * 0.22);
  bead.addColorStop(0.0, 'rgba(240, 248, 255, 0.65)');
  bead.addColorStop(1.0, 'rgba(240, 248, 255, 0.0)');
  ctx.fillStyle = bead;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.22, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft glowing volcanic ember texture for additive rising embers.
 */
function createEmberGlowTexture(size = 64): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 210, 130, 0.85)');
  grad.addColorStop(0.68, 'rgba(255, 90, 30, 0.35)');
  grad.addColorStop(1.0, 'rgba(255, 40, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crossed 2-plane X-card geometry (4 triangles) so rain needles and glowing embers
 * read clearly from 3D, 2.5D orthographic, and 2D overhead cameras.
 */
function createCrossedCardGeometry(width: number, height: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const positions = new Float32Array([
    // Plane A (XY)
    -hw, -hh, 0, hw, -hh, 0, hw, hh, 0,
    -hw, -hh, 0, hw, hh, 0, -hw, hh, 0,
    // Plane B (ZY)
    0, -hh, -hw, 0, -hh, hw, 0, hh, hw,
    0, -hh, -hw, 0, hh, hw, 0, hh, -hw,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1,
    0, 0, 1, 1, 0, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Gently cupped diamond petal / maple-leaf / volcanic ash flake geometry (2 triangles).
 */
function createOrganicLeafGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array([
    0.0, 0.02, 0.14,
    0.095, -0.012, 0.0,
    0.0, 0.02, -0.14,
    0.0, 0.02, 0.14,
    0.0, 0.02, -0.14,
    -0.095, -0.012, 0.0,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createWeatherSystem(scene: THREE.Scene): WeatherSystem {
  const group = new THREE.Group();
  group.name = 'weather_system';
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

  const rand = makeRng(902107);
  let currentMood: WeatherMood = 'day';

  // Reusable zero-allocation return object
  const updateResult: WeatherUpdateResult = {
    lightningFlash: 0,
    lightningColor: LIGHTING_PRESETS.day.lightningColorHex,
  };

  // Pre-allocated scratch color for mood switches (never allocated in update())
  const scratchColor = new THREE.Color();

  // ── 1. SLANTED VOLUMETRIC GOD-RAYS / LIGHT SHAFTS (1 InstancedMesh, 5 shafts) ──
  const godRayTex = createGodRayTexture(256);
  if (godRayTex) textures.push(godRayTex);

  const godRayGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const godRayMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: godRayTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  );
  const godRaysMesh = new THREE.InstancedMesh(godRayGeo, godRayMat, GOD_RAY_COUNT);
  godRaysMesh.name = 'weather_god_rays';
  godRaysMesh.frustumCulled = false;
  godRaysMesh.renderOrder = 2;
  group.add(godRaysMesh);

  // Pre-allocated shaft descriptors aimed across the north/east Torii gates & duel meadow
  const rayBaseX = new Float32Array([-11.5, -1.5, 8.5, 17.5, -20.0]);
  const rayBaseY = new Float32Array([11.8, 12.6, 11.4, 10.6, 12.2]);
  const rayBaseZ = new Float32Array([-21.0, -14.5, -18.5, -7.5, -10.5]);
  const rayWidth = new Float32Array([9.5, 12.0, 10.5, 8.5, 11.0]);
  const rayHeight = new Float32Array([32.0, 36.0, 33.0, 29.0, 34.0]);
  const rayPhase = new Float32Array([0.0, 1.35, 2.7, 4.05, 5.2]);
  const rayYaw = new Float32Array([-0.38, -0.45, -0.52, -0.62, -0.3]);
  const rayBaseR = new Float32Array(GOD_RAY_COUNT);
  const rayBaseG = new Float32Array(GOD_RAY_COUNT);
  const rayBaseB = new Float32Array(GOD_RAY_COUNT);

  // Initialize instanceColor buffer on godRaysMesh
  for (let i = 0; i < GOD_RAY_COUNT; i++) {
    godRaysMesh.setColorAt(i, scratchColor.setHex(0xffe6a8));
  }
  const godRayMatArr = godRaysMesh.instanceMatrix.array as Float32Array;
  const godRayColArr = godRaysMesh.instanceColor!.array as Float32Array;

  // ── 2. LOW-HUGGING DRIFTING GROUND MIST RIBBONS (1 InstancedMesh, 8 sheets) ──
  const mistTex = createMistRibbonTexture(256);
  if (mistTex) textures.push(mistTex);

  const mistGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: mistTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const mistRibbonsMesh = new THREE.InstancedMesh(mistGeo, mistMat, MIST_RIBBON_COUNT);
  mistRibbonsMesh.name = 'weather_mist_ribbons';
  mistRibbonsMesh.frustumCulled = false;
  mistRibbonsMesh.renderOrder = 1;
  group.add(mistRibbonsMesh);

  const mistAngle = new Float32Array(MIST_RIBBON_COUNT);
  const mistRadius = new Float32Array(MIST_RIBBON_COUNT);
  const mistBaseY = new Float32Array(MIST_RIBBON_COUNT);
  const mistWidth = new Float32Array(MIST_RIBBON_COUNT);
  const mistHeight = new Float32Array(MIST_RIBBON_COUNT);
  const mistDriftSpeed = new Float32Array(MIST_RIBBON_COUNT);
  const mistPhase = new Float32Array(MIST_RIBBON_COUNT);

  for (let i = 0; i < MIST_RIBBON_COUNT; i++) {
    mistAngle[i] = (i / MIST_RIBBON_COUNT) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    mistRadius[i] = i < 4 ? 22 + rand() * 8 : 34 + rand() * 14;
    // Soft bottom hugs y = 0.25..0.9 across outer meadow & mountain foothills
    mistBaseY[i] = 0.28 + (i % 4) * 0.18 + rand() * 0.12;
    mistWidth[i] = 24 + rand() * 14;
    mistHeight[i] = 3.4 + rand() * 2.2;
    mistDriftSpeed[i] = (i % 2 === 0 ? 1 : -1) * (0.018 + rand() * 0.016);
    mistPhase[i] = rand() * Math.PI * 2;
    mistRibbonsMesh.setColorAt(i, scratchColor.setHex(0x8aa4d6));
  }
  const mistMatArr = mistRibbonsMesh.instanceMatrix.array as Float32Array;
  const mistColArr = mistRibbonsMesh.instanceColor!.array as Float32Array;

  // ── 3. HIROSHIGE WOODBLOCK RAIN STREAKS (1 InstancedMesh, 260 streaks) ──
  const rainGeo = trackGeo(createCrossedCardGeometry(0.032, 1.45));
  const rainMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const rainStreaksMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_STREAK_COUNT);
  rainStreaksMesh.name = 'weather_rain_streaks';
  rainStreaksMesh.frustumCulled = false;
  rainStreaksMesh.renderOrder = 3;
  group.add(rainStreaksMesh);

  const rainX = new Float32Array(RAIN_STREAK_COUNT);
  const rainY = new Float32Array(RAIN_STREAK_COUNT);
  const rainZ = new Float32Array(RAIN_STREAK_COUNT);
  const rainSpeed = new Float32Array(RAIN_STREAK_COUNT);
  const rainScaleY = new Float32Array(RAIN_STREAK_COUNT);
  const rainColors = [0xa8c6f0, 0xc8deff, 0x7a9fd4, 0xdcebff];

  for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
    rainX[i] = (rand() - 0.5) * RAIN_AREA_SIZE;
    rainY[i] = rand() * RAIN_MAX_Y;
    rainZ[i] = (rand() - 0.5) * RAIN_AREA_SIZE;
    rainSpeed[i] = 22 + rand() * 10;
    rainScaleY[i] = 0.78 + rand() * 0.58;
    rainStreaksMesh.setColorAt(i, scratchColor.setHex(rainColors[i % rainColors.length]));
  }
  if (rainStreaksMesh.instanceColor) rainStreaksMesh.instanceColor.needsUpdate = true;
  const rainMatArr = rainStreaksMesh.instanceMatrix.array as Float32Array;

  // ── 4. GROUND RAIN SPLASH RIPPLES (1 InstancedMesh, 36 expanding rings) ──
  const splashTex = createSplashRippleTexture(128);
  if (splashTex) textures.push(splashTex);

  const splashGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  splashGeo.rotateX(-Math.PI / 2);
  const splashMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: splashTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const splashRipplesMesh = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_RIPPLE_COUNT);
  splashRipplesMesh.name = 'weather_splash_ripples';
  splashRipplesMesh.frustumCulled = false;
  splashRipplesMesh.renderOrder = 2;
  group.add(splashRipplesMesh);

  const splashX = new Float32Array(SPLASH_RIPPLE_COUNT);
  const splashZ = new Float32Array(SPLASH_RIPPLE_COUNT);
  const splashAge = new Float32Array(SPLASH_RIPPLE_COUNT);
  const splashDur = new Float32Array(SPLASH_RIPPLE_COUNT);
  const splashMaxScale = new Float32Array(SPLASH_RIPPLE_COUNT);

  for (let i = 0; i < SPLASH_RIPPLE_COUNT; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + rand() * 19.5;
    splashX[i] = Math.cos(a) * r;
    splashZ[i] = Math.sin(a) * r;
    splashDur[i] = 0.42 + rand() * 0.3;
    splashAge[i] = rand() * splashDur[i];
    splashMaxScale[i] = 0.65 + rand() * 0.55;
    splashRipplesMesh.setColorAt(i, scratchColor.setHex(0xb8d8ff));
  }
  const splashMatArr = splashRipplesMesh.instanceMatrix.array as Float32Array;
  const splashColArr = splashRipplesMesh.instanceColor!.array as Float32Array;

  // ── 5. WIND-GUST SAKURA PETALS / AUTUMN MAPLE LEAVES / VOLCANIC ASH (1 InstancedMesh, 160) ──
  const leafGeo = trackGeo(createOrganicLeafGeometry());
  const leafMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const windParticlesMesh = new THREE.InstancedMesh(leafGeo, leafMat, WIND_PARTICLE_COUNT);
  windParticlesMesh.name = 'weather_wind_particles';
  windParticlesMesh.frustumCulled = false;
  windParticlesMesh.renderOrder = 3;
  group.add(windParticlesMesh);

  const wpX = new Float32Array(WIND_PARTICLE_COUNT);
  const wpY = new Float32Array(WIND_PARTICLE_COUNT);
  const wpZ = new Float32Array(WIND_PARTICLE_COUNT);
  const wpSpeed = new Float32Array(WIND_PARTICLE_COUNT);
  const wpPhase = new Float32Array(WIND_PARTICLE_COUNT);
  const wpScale = new Float32Array(WIND_PARTICLE_COUNT);

  for (let i = 0; i < WIND_PARTICLE_COUNT; i++) {
    wpX[i] = (rand() - 0.5) * 44;
    wpY[i] = 0.5 + rand() * 11.5;
    wpZ[i] = (rand() - 0.5) * 44;
    wpSpeed[i] = 1.6 + rand() * 2.2;
    wpPhase[i] = rand() * Math.PI * 2;
    wpScale[i] = 0.72 + rand() * 0.75;
    windParticlesMesh.setColorAt(i, scratchColor.setHex(0xffb7c5));
  }
  const wpMatArr = windParticlesMesh.instanceMatrix.array as Float32Array;

  // ── 6. RISING GLOWING CRIMSON-GOLD EMBERS (1 InstancedMesh, 64 embers for shadow_king) ──
  const emberTex = createEmberGlowTexture(64);
  if (emberTex) textures.push(emberTex);

  const emberGeo = trackGeo(createCrossedCardGeometry(0.22, 0.22));
  const emberMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: emberTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const embersMesh = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  embersMesh.name = 'weather_eclipse_embers';
  embersMesh.frustumCulled = false;
  embersMesh.renderOrder = 4;
  group.add(embersMesh);

  const embX = new Float32Array(EMBER_COUNT);
  const embY = new Float32Array(EMBER_COUNT);
  const embZ = new Float32Array(EMBER_COUNT);
  const embRise = new Float32Array(EMBER_COUNT);
  const embPhase = new Float32Array(EMBER_COUNT);
  const embScale = new Float32Array(EMBER_COUNT);
  const embBaseR = new Float32Array(EMBER_COUNT);
  const embBaseG = new Float32Array(EMBER_COUNT);
  const embBaseB = new Float32Array(EMBER_COUNT);
  const emberPalette = [0xff2e1a, 0xff6b1a, 0xffb833, 0xff4526];

  for (let i = 0; i < EMBER_COUNT; i++) {
    embX[i] = (rand() - 0.5) * 38;
    embY[i] = rand() * 11.0;
    embZ[i] = (rand() - 0.5) * 38;
    embRise[i] = 1.4 + rand() * 2.4;
    embPhase[i] = rand() * Math.PI * 2;
    embScale[i] = 0.65 + rand() * 1.1;
    scratchColor.setHex(emberPalette[i % emberPalette.length]);
    embBaseR[i] = scratchColor.r;
    embBaseG[i] = scratchColor.g;
    embBaseB[i] = scratchColor.b;
    embersMesh.setColorAt(i, scratchColor);
  }
  const embMatArr = embersMesh.instanceMatrix.array as Float32Array;
  const embColArr = embersMesh.instanceColor!.array as Float32Array;

  // ── LIGHTNING FLASH STATE ──
  let lightningTimer = 6.5 + rand() * 4.0;
  let flashElapsed = 99;
  let flashDuration = 0.5;
  let flashPeak = 1.0;
  let flashColorHex = LIGHTING_PRESETS.day.lightningColorHex;

  function triggerLightningFlash(colorHex?: number): void {
    flashElapsed = 0;
    flashDuration = 0.52;
    flashPeak = 1.0;
    flashColorHex = colorHex ?? LIGHTING_PRESETS[currentMood].lightningColorHex;
  }

  function applyWindParticlePalette(palette: readonly number[]): void {
    for (let i = 0; i < WIND_PARTICLE_COUNT; i++) {
      scratchColor.setHex(palette[i % palette.length]);
      windParticlesMesh.setColorAt(i, scratchColor);
    }
    if (windParticlesMesh.instanceColor) {
      windParticlesMesh.instanceColor.needsUpdate = true;
    }
  }

  function applyMistPalette(palette: readonly number[], opacity: number): void {
    mistMat.opacity = opacity;
    for (let i = 0; i < MIST_RIBBON_COUNT; i++) {
      scratchColor.setHex(palette[i % palette.length]);
      const cOff = i * 3;
      mistColArr[cOff + 0] = scratchColor.r;
      mistColArr[cOff + 1] = scratchColor.g;
      mistColArr[cOff + 2] = scratchColor.b;
    }
    if (mistRibbonsMesh.instanceColor) {
      mistRibbonsMesh.instanceColor.needsUpdate = true;
    }
  }

  function applyGodRayPalette(palette: readonly number[], opacity: number): void {
    godRayMat.opacity = opacity;
    for (let i = 0; i < GOD_RAY_COUNT; i++) {
      scratchColor.setHex(palette[i % palette.length]);
      rayBaseR[i] = scratchColor.r;
      rayBaseG[i] = scratchColor.g;
      rayBaseB[i] = scratchColor.b;
    }
  }

  const SAKURA_PALETTE = [0xffb7c5, 0xffd6e0, 0xfff0f5, 0xf29cb0] as const;
  const MAPLE_PALETTE = [0xd9341a, 0xff6b26, 0xf2a93b, 0xb81d18] as const;
  const ASH_PALETTE = [0x1c1418, 0x302226, 0x45282a, 0x120c0e] as const;
  const DUNGEON_DUST_PALETTE = [0x4b5563, 0x64748b, 0x334155, 0x78716c] as const;

  const DAY_RAY_PALETTE = [0xffe8b0, 0xfff3cc, 0xf5d68e] as const;
  const SUNSET_RAY_PALETTE = [0xff9640, 0xff6229, 0xffc266] as const;

  const SUNSET_MIST_PALETTE = [0xe89a64, 0xd4764c, 0xf0b57d] as const;
  const TWILIGHT_MIST_PALETTE = [0x7c97c9, 0x5c76ad, 0x9ab4de] as const;
  const SHADOW_MIST_PALETTE = [0x591b24, 0x3b1218, 0x732028] as const;
  const DUNGEON_MIST_PALETTE = [0x3a455c, 0x2a3142, 0x4a556e] as const;

  const ECLIPSE_EMBER_PALETTE = [0xff2e1a, 0xff6b1a, 0xffb833, 0xff4526] as const;
  const TORCH_EMBER_PALETTE = [0xff9e2c, 0xffc857, 0xff6b2b, 0xf59e0b] as const;

  function applyEmberPalette(palette: readonly number[]): void {
    for (let i = 0; i < EMBER_COUNT; i++) {
      scratchColor.setHex(palette[i % palette.length]);
      embBaseR[i] = scratchColor.r;
      embBaseG[i] = scratchColor.g;
      embBaseB[i] = scratchColor.b;
      embersMesh.setColorAt(i, scratchColor);
    }
    if (embersMesh.instanceColor) {
      embersMesh.instanceColor.needsUpdate = true;
    }
  }

  function setMood(mood: WeatherMood): void {
    currentMood = mood;
    flashColorHex = LIGHTING_PRESETS[mood].lightningColorHex;

    if (mood === 'day') {
      godRaysMesh.visible = true;
      mistRibbonsMesh.visible = false;
      rainStreaksMesh.visible = false;
      splashRipplesMesh.visible = false;
      windParticlesMesh.visible = true;
      embersMesh.visible = false;
      leafMat.opacity = 0.88;
      applyGodRayPalette(DAY_RAY_PALETTE, 0.23);
      applyWindParticlePalette(SAKURA_PALETTE);
    } else if (mood === 'sunset') {
      godRaysMesh.visible = true;
      mistRibbonsMesh.visible = true;
      rainStreaksMesh.visible = false;
      splashRipplesMesh.visible = false;
      windParticlesMesh.visible = true;
      embersMesh.visible = false;
      leafMat.opacity = 0.92;
      applyGodRayPalette(SUNSET_RAY_PALETTE, 0.28);
      applyMistPalette(SUNSET_MIST_PALETTE, 0.26);
      applyWindParticlePalette(MAPLE_PALETTE);
    } else if (mood === 'twilight') {
      godRaysMesh.visible = false;
      mistRibbonsMesh.visible = true;
      rainStreaksMesh.visible = true;
      splashRipplesMesh.visible = true;
      windParticlesMesh.visible = false;
      embersMesh.visible = false;
      applyMistPalette(TWILIGHT_MIST_PALETTE, 0.32);
      lightningTimer = 6.0 + rand() * 4.5;
    } else if (mood === 'dungeon') {
      godRaysMesh.visible = false;
      mistRibbonsMesh.visible = true;
      rainStreaksMesh.visible = false;
      splashRipplesMesh.visible = false;
      windParticlesMesh.visible = true;
      embersMesh.visible = true;
      leafMat.opacity = 0.58;
      applyMistPalette(DUNGEON_MIST_PALETTE, 0.38);
      applyWindParticlePalette(DUNGEON_DUST_PALETTE);
      applyEmberPalette(TORCH_EMBER_PALETTE);
    } else {
      // shadow_king
      godRaysMesh.visible = false;
      mistRibbonsMesh.visible = true;
      rainStreaksMesh.visible = false;
      splashRipplesMesh.visible = false;
      windParticlesMesh.visible = true;
      embersMesh.visible = true;
      leafMat.opacity = 0.84;
      applyMistPalette(SHADOW_MIST_PALETTE, 0.36);
      applyWindParticlePalette(ASH_PALETTE);
      applyEmberPalette(ECLIPSE_EMBER_PALETTE);
      lightningTimer = 7.5 + rand() * 5.0;
    }
  }

  function update(
    elapsed: number,
    dt: number,
    playerX = 0,
    playerZ = 0,
  ): WeatherUpdateResult {
    const safeDt = Math.max(0, Math.min(dt, 0.1));

    // ── 1. Volumetric God-Rays (day & sunset) ──
    if (godRaysMesh.visible) {
      const sunSlantZ = currentMood === 'sunset' ? -0.44 : -0.34;
      const cosSlant = Math.cos(sunSlantZ);
      const sinSlant = Math.sin(sunSlantZ);

      for (let i = 0; i < GOD_RAY_COUNT; i++) {
        const ph = rayPhase[i];
        const breathe = 0.68 + 0.32 * Math.sin(elapsed * 0.72 + ph);
        const w = rayWidth[i] * (0.94 + 0.08 * Math.sin(elapsed * 0.45 + ph));
        const h = rayHeight[i];
        const yaw = rayYaw[i] + Math.sin(elapsed * 0.25 + ph) * 0.04;
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);

        // R = Ry(yaw) * Rz(sunSlantZ) * S(w, h, 1)
        const o = i * 16;
        godRayMatArr[o + 0] = cy * cosSlant * w;
        godRayMatArr[o + 1] = sinSlant * w;
        godRayMatArr[o + 2] = -sy * cosSlant * w;
        godRayMatArr[o + 3] = 0;

        godRayMatArr[o + 4] = -cy * sinSlant * h;
        godRayMatArr[o + 5] = cosSlant * h;
        godRayMatArr[o + 6] = sy * sinSlant * h;
        godRayMatArr[o + 7] = 0;

        godRayMatArr[o + 8] = sy;
        godRayMatArr[o + 9] = 0;
        godRayMatArr[o + 10] = cy;
        godRayMatArr[o + 11] = 0;

        godRayMatArr[o + 12] = rayBaseX[i] + Math.sin(elapsed * 0.22 + ph) * 1.1;
        godRayMatArr[o + 13] = rayBaseY[i];
        godRayMatArr[o + 14] = rayBaseZ[i];
        godRayMatArr[o + 15] = 1;

        const cOff = i * 3;
        godRayColArr[cOff + 0] = rayBaseR[i] * breathe;
        godRayColArr[cOff + 1] = rayBaseG[i] * breathe;
        godRayColArr[cOff + 2] = rayBaseB[i] * breathe;
      }
      godRaysMesh.instanceMatrix.needsUpdate = true;
      godRaysMesh.instanceColor!.needsUpdate = true;
    }

    // ── 2. Low-Hugging Ground Mist Ribbons (sunset, twilight, shadow_king) ──
    if (mistRibbonsMesh.visible) {
      for (let i = 0; i < MIST_RIBBON_COUNT; i++) {
        const ang = mistAngle[i] + elapsed * mistDriftSpeed[i];
        const rad = mistRadius[i] + Math.sin(elapsed * 0.35 + mistPhase[i]) * 1.8;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        const h = mistHeight[i];
        const w = mistWidth[i] * (0.95 + 0.08 * Math.sin(elapsed * 0.4 + mistPhase[i]));
        // Center so bottom wispy edge floats at y = 0.25..0.9
        const y = mistBaseY[i] + h * 0.34 + Math.sin(elapsed * 0.6 + mistPhase[i]) * 0.14;

        // Face inward toward arena center
        const yaw = Math.atan2(-x, -z);
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);

        const o = i * 16;
        mistMatArr[o + 0] = cy * w;
        mistMatArr[o + 1] = 0;
        mistMatArr[o + 2] = -sy * w;
        mistMatArr[o + 3] = 0;

        mistMatArr[o + 4] = 0;
        mistMatArr[o + 5] = h;
        mistMatArr[o + 6] = 0;
        mistMatArr[o + 7] = 0;

        mistMatArr[o + 8] = sy;
        mistMatArr[o + 9] = 0;
        mistMatArr[o + 10] = cy;
        mistMatArr[o + 11] = 0;

        mistMatArr[o + 12] = x;
        mistMatArr[o + 13] = y;
        mistMatArr[o + 14] = z;
        mistMatArr[o + 15] = 1;
      }
      mistRibbonsMesh.instanceMatrix.needsUpdate = true;
    }

    // ── 3. Hiroshige Woodblock Rain Streaks (twilight) ──
    if (rainStreaksMesh.visible) {
      // Wind-blown ~14 deg slant
      const tiltCos = 0.968;
      const tiltSin = 0.25;
      const windX = -6.4;
      const windZ = 2.6;

      for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
        const sp = rainSpeed[i];
        rainY[i] -= sp * safeDt;
        rainX[i] += windX * safeDt;
        rainZ[i] += windZ * safeDt;

        if (rainY[i] < 0.2) {
          rainY[i] += RAIN_MAX_Y;
          rainX[i] = playerX + (rand() - 0.5) * RAIN_AREA_SIZE;
          rainZ[i] = playerZ + (rand() - 0.5) * RAIN_AREA_SIZE;
        } else {
          rainX[i] = wrapAroundCenter(rainX[i], playerX, RAIN_AREA_SIZE);
          rainZ[i] = wrapAroundCenter(rainZ[i], playerZ, RAIN_AREA_SIZE);
        }

        const sy = rainScaleY[i];
        const o = i * 16;
        rainMatArr[o + 0] = tiltCos;
        rainMatArr[o + 1] = tiltSin;
        rainMatArr[o + 2] = 0;
        rainMatArr[o + 3] = 0;

        rainMatArr[o + 4] = -tiltSin * sy;
        rainMatArr[o + 5] = tiltCos * sy;
        rainMatArr[o + 6] = 0;
        rainMatArr[o + 7] = 0;

        rainMatArr[o + 8] = 0;
        rainMatArr[o + 9] = 0;
        rainMatArr[o + 10] = 1;
        rainMatArr[o + 11] = 0;

        rainMatArr[o + 12] = rainX[i];
        rainMatArr[o + 13] = rainY[i];
        rainMatArr[o + 14] = rainZ[i];
        rainMatArr[o + 15] = 1;
      }
      rainStreaksMesh.instanceMatrix.needsUpdate = true;
    }

    // ── 4. Expanding Water Splash Ripples (twilight) ──
    if (splashRipplesMesh.visible) {
      for (let i = 0; i < SPLASH_RIPPLE_COUNT; i++) {
        splashAge[i] += safeDt;
        if (splashAge[i] >= splashDur[i]) {
          splashAge[i] -= splashDur[i];
          const a = rand() * Math.PI * 2;
          const r = 1.2 + rand() * (RAIN_HALF_SIZE - 1.5);
          splashX[i] = playerX + Math.cos(a) * r;
          splashZ[i] = playerZ + Math.sin(a) * r;
        }
        const t = Math.min(1, Math.max(0, splashAge[i] / splashDur[i]));
        const sc = (0.16 + 0.84 * t) * splashMaxScale[i];
        // Quick pop-in, smooth fade-out via additive RGB attenuation
        const fade = (1 - t) * (1 - t) * Math.min(1, t * 7);

        const o = i * 16;
        splashMatArr[o + 0] = sc;
        splashMatArr[o + 1] = 0;
        splashMatArr[o + 2] = 0;
        splashMatArr[o + 3] = 0;

        splashMatArr[o + 4] = 0;
        splashMatArr[o + 5] = 1;
        splashMatArr[o + 6] = 0;
        splashMatArr[o + 7] = 0;

        splashMatArr[o + 8] = 0;
        splashMatArr[o + 9] = 0;
        splashMatArr[o + 10] = sc;
        splashMatArr[o + 11] = 0;

        splashMatArr[o + 12] = splashX[i];
        splashMatArr[o + 13] = 0.045;
        splashMatArr[o + 14] = splashZ[i];
        splashMatArr[o + 15] = 1;

        const cOff = i * 3;
        splashColArr[cOff + 0] = 0.72 * fade;
        splashColArr[cOff + 1] = 0.85 * fade;
        splashColArr[cOff + 2] = 1.0 * fade;
      }
      splashRipplesMesh.instanceMatrix.needsUpdate = true;
      splashRipplesMesh.instanceColor!.needsUpdate = true;
    }

    // ── 5. Sweeping Wind-Gust Sakura Petals / Autumn Maple Leaves / Volcanic Ash / Dungeon Dust ──
    if (windParticlesMesh.visible) {
      const isAsh = currentMood === 'shadow_king';
      const isDungeon = currentMood === 'dungeon';
      // Periodic wind-gust swell so petals & leaves surge organically across the arena
      const gust = isDungeon
        ? 0.32 + 0.16 * Math.sin(elapsed * 0.45)
        : 0.7 +
          0.48 * Math.sin(elapsed * 0.52) +
          0.32 * Math.sin(elapsed * 1.28 + 0.7);
      const driftDirX = isDungeon ? 0.45 : isAsh ? -1.4 : 2.35;
      const driftDirZ = isDungeon ? -0.55 : isAsh ? 0.95 : 1.1;
      const fallRate = isDungeon ? 0.35 : isAsh ? 0.65 : 0.92;

      for (let i = 0; i < WIND_PARTICLE_COUNT; i++) {
        const sp = wpSpeed[i];
        const ph = wpPhase[i];
        const swirl = Math.sin(elapsed * 1.6 + ph) * 0.9;

        wpX[i] += (driftDirX * sp * gust + swirl * 0.5) * safeDt;
        wpZ[i] += (driftDirZ * sp * gust + Math.cos(elapsed * 1.3 + ph) * 0.85) * safeDt;
        wpY[i] -= fallRate * (0.6 + 0.4 * Math.sin(elapsed * 2.1 + ph)) * safeDt;

        if (wpY[i] < 0.25) {
          wpY[i] = 9.5 + rand() * 3.5;
        }
        wpX[i] = wrapAroundCenter(wpX[i], playerX, 44);
        wpZ[i] = wrapAroundCenter(wpZ[i], playerZ, 44);

        const rot = elapsed * (2.4 + sp * 0.8) + ph;
        const tilt = elapsed * 1.9 + ph * 1.3;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const ct = Math.cos(tilt);
        const st = Math.sin(tilt);
        const sc = wpScale[i];

        const o = i * 16;
        wpMatArr[o + 0] = c * sc;
        wpMatArr[o + 1] = s * st * sc;
        wpMatArr[o + 2] = -s * ct * sc;
        wpMatArr[o + 3] = 0;

        wpMatArr[o + 4] = -s * sc;
        wpMatArr[o + 5] = c * ct * sc;
        wpMatArr[o + 6] = c * st * sc;
        wpMatArr[o + 7] = 0;

        wpMatArr[o + 8] = st * sc;
        wpMatArr[o + 9] = -ct * sc;
        wpMatArr[o + 10] = c * sc;
        wpMatArr[o + 11] = 0;

        wpMatArr[o + 12] = wpX[i];
        wpMatArr[o + 13] = wpY[i];
        wpMatArr[o + 14] = wpZ[i];
        wpMatArr[o + 15] = 1;
      }
      windParticlesMesh.instanceMatrix.needsUpdate = true;
    }

    // ── 6. Rising Crimson-Gold Volcanic Embers (shadow_king) ──
    if (embersMesh.visible) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        const ph = embPhase[i];
        const rise = embRise[i];
        embY[i] += rise * safeDt;
        embX[i] += Math.sin(elapsed * 1.45 + ph) * 1.25 * safeDt;
        embZ[i] += Math.cos(elapsed * 1.2 + ph) * 1.25 * safeDt;

        if (embY[i] > 11.5) {
          embY[i] = 0.15 + rand() * 0.6;
          embX[i] = playerX + (rand() - 0.5) * 36;
          embZ[i] = playerZ + (rand() - 0.5) * 36;
        } else {
          embX[i] = wrapAroundCenter(embX[i], playerX, 38);
          embZ[i] = wrapAroundCenter(embZ[i], playerZ, 38);
        }

        const heightFade = Math.min(1, embY[i] * 1.4) * Math.max(0, 1 - embY[i] / 11.5);
        const flicker = (0.65 + 0.35 * Math.sin(elapsed * 14.0 + ph * 3.1)) * heightFade;
        const sc = embScale[i] * (0.7 + 0.35 * flicker);

        const o = i * 16;
        embMatArr[o + 0] = sc;
        embMatArr[o + 1] = 0;
        embMatArr[o + 2] = 0;
        embMatArr[o + 3] = 0;

        embMatArr[o + 4] = 0;
        embMatArr[o + 5] = sc * 1.35;
        embMatArr[o + 6] = 0;
        embMatArr[o + 7] = 0;

        embMatArr[o + 8] = 0;
        embMatArr[o + 9] = 0;
        embMatArr[o + 10] = sc;
        embMatArr[o + 11] = 0;

        embMatArr[o + 12] = embX[i];
        embMatArr[o + 13] = embY[i];
        embMatArr[o + 14] = embZ[i];
        embMatArr[o + 15] = 1;

        const cOff = i * 3;
        embColArr[cOff + 0] = embBaseR[i] * flicker;
        embColArr[cOff + 1] = embBaseG[i] * flicker;
        embColArr[cOff + 2] = embBaseB[i] * flicker;
      }
      embersMesh.instanceMatrix.needsUpdate = true;
      embersMesh.instanceColor!.needsUpdate = true;
    }

    // ── 7. Periodic Sheet-Lightning (twilight) & Eclipse Thunder (shadow_king) ──
    if (currentMood === 'twilight' || currentMood === 'shadow_king') {
      lightningTimer -= safeDt;
      if (lightningTimer <= 0) {
        if (currentMood === 'twilight') {
          lightningTimer = 6.0 + rand() * 5.0;
          flashElapsed = 0;
          flashDuration = 0.48;
          flashPeak = 0.92;
          flashColorHex = LIGHTING_PRESETS.twilight.lightningColorHex;
        } else {
          lightningTimer = 8.5 + rand() * 5.5;
          flashElapsed = 0;
          flashDuration = 0.44;
          flashPeak = 0.58;
          flashColorHex = LIGHTING_PRESETS.shadow_king.lightningColorHex;
        }
      }
    }

    let flashVal = 0;
    if (flashElapsed < flashDuration) {
      const t = flashElapsed / flashDuration;
      // Realistic double-strike Kurosawa sheet-lightning envelope
      const primary = Math.exp(-t * 9.5);
      const secondary = Math.exp(-Math.pow((t - 0.28) * 14.0, 2)) * 0.72;
      flashVal = Math.min(1, Math.max(0, (primary + secondary) * flashPeak));
      flashElapsed += safeDt;
    }

    updateResult.lightningFlash = flashVal;
    updateResult.lightningColor = flashColorHex;
    return updateResult;
  }

  // Initialize default day mood & prime instance matrices
  setMood('day');
  update(0, 0.016, 0, 0);

  return {
    group,
    getMood: () => currentMood,
    setMood,
    triggerLightningFlash,
    update,
    setWireframe(enabled: boolean) {
      for (let i = 0; i < materials.length; i++) {
        const m = materials[i];
        if ('wireframe' in m) {
          (m as THREE.MeshBasicMaterial).wireframe = enabled;
        }
      }
    },
    dispose() {
      scene.remove(group);
      for (let i = 0; i < geometries.length; i++) geometries[i].dispose();
      for (let i = 0; i < materials.length; i++) materials[i].dispose();
      for (let i = 0; i < textures.length; i++) textures[i].dispose();
    },
  };
}
