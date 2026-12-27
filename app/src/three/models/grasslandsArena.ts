import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createTsushimaGrassMaterial, updateTsushimaGrassUniforms } from '../shaders/aaaShaders';

export const ARENA_COMBAT_RADIUS = 24;
export const ARENA_TERRAIN_RADIUS = 90;
export const GRASS_TUFT_COUNT = 820;
export const WILDFLOWER_COUNT = 160;
export const MOTE_COUNT = 120;

export type ArenaAtmosphere = 'day' | 'sunset' | 'twilight' | 'shadow_king' | 'dungeon';

export interface ArenaPillarSlot {
  x: number;
  z: number;
  radius?: number;
}

export interface GrasslandsArena {
  group: THREE.Group;
  combatRadius: number;
  terrainRadius: number;
  grassTufts: THREE.InstancedMesh;
  wildflowers: THREE.InstancedMesh;
  motes: THREE.InstancedMesh;
  setAtmosphere: (mode: ArenaAtmosphere) => void;
  /** Lead Gameplay 10x Phase 3: Update dynamic mode-distinct stone/obsidian shrine cover pillars (up to 3) */
  setPillarLayout: (pillars: ReadonlyArray<ArenaPillarSlot>, style?: 'stone' | 'obsidian') => void;
  /** 4-slot radial blast wave impulse bending nearby pampas grass, wildflowers & maple/sakura petals */
  addBlastImpulse: (x: number, z: number, radius?: number, strength?: number) => void;
  update: (elapsedSeconds: number, dt?: number) => void;
  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a 100% seamless tileable painterly Ukiyo-e woodblock meadow texture:
 * warm sage-verdigris, golden-ochre dry patches, subtle washi rice-paper fibers,
 * swirling hand-inked wind brushstrokes, and scattered crimson maple leaf flecks.
 */
function createWoodblockMeadowTexture(size = 512): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = makeRng(202608);

  // Warm painterly Ukiyo-e sage-ochre base (ZERO plastic mint-lime!)
  ctx.fillStyle = '#6f7f4c';
  ctx.fillRect(0, 0, size, size);

  const offsets = [-size, 0, size];

  // Mottled woodblock sage, golden-ochre, and deep moss ink washes
  const patchColors = ['#8a9252', '#586940', '#b59d59', '#7d8a50', '#4a5a38'];
  for (let i = 0; i < 210; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 44;
    ctx.fillStyle = patchColors[i % patchColors.length];
    ctx.globalAlpha = 0.14 + rand() * 0.16;
    for (const ox of offsets) {
      for (const oy of offsets) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Washi rice-paper horizontal & diagonal fibers
  ctx.fillStyle = '#f2e6c9';
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 24;
    ctx.globalAlpha = 0.04 + rand() * 0.06;
    ctx.fillRect(x, y, len, 1.2);
  }

  // Hand-inked Ukiyo-e sweeping wind-grass brushstrokes
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 11;
    const lean = 3 + rand() * 6; // Prevailing wind sweep
    ctx.strokeStyle = i % 7 === 0 ? '#2b3322' : i % 3 === 0 ? '#c4b16e' : '#4a5c36';
    ctx.globalAlpha = i % 7 === 0 ? 0.22 : 0.28 + rand() * 0.28;
    ctx.lineWidth = i % 7 === 0 ? 1.5 : 1.1;
    for (const ox of offsets) {
      for (const oy of offsets) {
        const sx = x + ox;
        const sy = y + oy;
        if (sx < -14 || sx > size + 14 || sy < -14 || sy > size + 14) continue;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + lean * 0.5, sy - len * 0.6, sx + lean, sy - len);
        ctx.stroke();
      }
    }
  }

  // Scattered fallen vermilion Japanese maple leaves & ivory pampas flecks
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = i % 3 === 0 ? '#c42e1d' : i % 3 === 1 ? '#e06b2b' : '#ebe0b8';
    ctx.globalAlpha = 0.52;
    ctx.fillRect(x, y, 3.2, 2.2);
  }

  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWoodLacquerTextures(
  baseHex: string,
  grainHex: string,
  seed: number,
  size = 256
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;
  const cCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  cCan.width = bCan.width = size;
  cCan.height = bCan.height = size;
  const cCtx = cCan.getContext('2d');
  const bCtx = bCan.getContext('2d');
  if (!cCtx || !bCtx) return null;

  const rand = makeRng(seed);
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const w = 1 + rand() * 3.5;
    cCtx.fillStyle = i % 6 === 0 ? '#140e0c' : grainHex;
    cCtx.globalAlpha = 0.1 + rand() * 0.18;
    cCtx.fillRect(x, 0, w, size);

    bCtx.fillStyle = i % 2 === 0 ? '#9e9e9e' : '#606060';
    bCtx.globalAlpha = 0.24;
    bCtx.fillRect(x, 0, w, size);
  }
  cCtx.globalAlpha = bCtx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cCan);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCan);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createWeatheredStoneTextures(
  seed: number,
  size = 256
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;
  const cCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  cCan.width = bCan.width = size;
  cCan.height = bCan.height = size;
  const cCtx = cCan.getContext('2d');
  const bCtx = bCan.getContext('2d');
  if (!cCtx || !bCtx) return null;

  const rand = makeRng(seed);
  cCtx.fillStyle = '#7b7c72';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.8;
    cCtx.fillStyle = i % 9 === 0 ? '#4e633b' : i % 2 === 0 ? '#4a4c45' : '#a8a698';
    cCtx.globalAlpha = 0.16 + rand() * 0.24;
    cCtx.fillRect(x, y, r, r);

    bCtx.fillStyle = i % 2 === 0 ? '#444444' : '#bcbcbc';
    bCtx.globalAlpha = 0.26;
    bCtx.fillRect(x, y, r, r);
  }
  cCtx.globalAlpha = bCtx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cCan);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCan);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

function createSkyDomeTexture(
  mode: ArenaAtmosphere = 'day',
  width = 128,
  height = 256
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (mode === 'dungeon') {
    // Moody vaulted subterranean samurai dungeon shadow dome with warm amber torchlight horizon
    grad.addColorStop(0.0, '#07080d');
    grad.addColorStop(0.3, '#12151f');
    grad.addColorStop(0.5, '#22242e');
    grad.addColorStop(0.6, '#36271e');
    grad.addColorStop(0.76, '#1a1921');
    grad.addColorStop(1.0, '#0b0c12');
  } else if (mode === 'shadow_king') {
    // Kurosawa Ink & Blood Eclipse sky
    grad.addColorStop(0.0, '#0d0910');
    grad.addColorStop(0.28, '#260d18');
    grad.addColorStop(0.48, '#6e1620');
    grad.addColorStop(0.58, '#bd2a1e');
    grad.addColorStop(0.74, '#36191a');
    grad.addColorStop(1.0, '#140c0e');
  } else if (mode === 'sunset') {
    // Vermilion Ukiyo-e Sunset (Hokusai red-ochre horizon)
    grad.addColorStop(0.0, '#2a2248');
    grad.addColorStop(0.26, '#7a334a');
    grad.addColorStop(0.46, '#d9582e');
    grad.addColorStop(0.58, '#f5c06b');
    grad.addColorStop(0.75, '#735036');
    grad.addColorStop(1.0, '#36271c');
  } else if (mode === 'twilight') {
    // Indigo Hiroshige Woodblock Dusk
    grad.addColorStop(0.0, '#0d1430');
    grad.addColorStop(0.28, '#1e2e5c');
    grad.addColorStop(0.48, '#465480');
    grad.addColorStop(0.58, '#c29e8a');
    grad.addColorStop(0.75, '#2b3248');
    grad.addColorStop(1.0, '#141926');
  } else {
    // Warm Ochre-Sage Woodblock Day (aged washi ivory mist + Prussian woodblock blue zenith!)
    grad.addColorStop(0.0, '#28527a');
    grad.addColorStop(0.28, '#5a8ba3');
    grad.addColorStop(0.48, '#dfd7be');
    grad.addColorStop(0.58, '#f5d99e');
    grad.addColorStop(0.75, '#6e7a4e');
    grad.addColorStop(1.0, '#3d4a2d');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal woodblock print wood-grain / cloud-band streaks
  ctx.fillStyle = mode === 'shadow_king' ? '#000000' : '#fff4d6';
  for (let y = 24; y < height * 0.6; y += 14) {
    ctx.globalAlpha = 0.045;
    ctx.fillRect(0, y, width, 3);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Oversized stylized woodblock celestial disc (vermilion-gold sun, silver moon, or blood-eclipse ring)
 * sliced by horizontal sumi-ink cloud bands!
 */
function createWoodblockSunTexture(
  variant: 'sun' | 'moon' | 'eclipse' = 'sun',
  size = 256
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  if (variant === 'eclipse') {
    // Blazing Kurosawa blood-crimson eclipse corona + obsidian black moon core!
    const halo = ctx.createRadialGradient(half, half, half * 0.44, half, half, half);
    halo.addColorStop(0.0, 'rgba(255, 42, 42, 0.95)');
    halo.addColorStop(0.45, 'rgba(196, 22, 32, 0.52)');
    halo.addColorStop(1.0, 'rgba(140, 10, 20, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    // Bright crimson-gold ring rim
    ctx.fillStyle = '#ff3838';
    ctx.beginPath();
    ctx.arc(half, half, half * 0.56, 0, Math.PI * 2);
    ctx.fill();

    // Pitch-black eclipse core
    ctx.fillStyle = '#12080c';
    ctx.beginPath();
    ctx.arc(half, half, half * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'moon') {
    const halo = ctx.createRadialGradient(half, half, half * 0.42, half, half, half);
    halo.addColorStop(0.0, 'rgba(220, 234, 255, 0.65)');
    halo.addColorStop(0.6, 'rgba(130, 165, 225, 0.2)');
    halo.addColorStop(1.0, 'rgba(130, 165, 225, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    const discGrad = ctx.createLinearGradient(0, half * 0.35, 0, half * 1.65);
    discGrad.addColorStop(0.0, '#ffffff');
    discGrad.addColorStop(0.6, '#e2ebf8');
    discGrad.addColorStop(1.0, '#b5c8e6');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.54, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic Ukiyo-e vermilion-and-gold woodblock rising sun
    const halo = ctx.createRadialGradient(half, half, half * 0.42, half, half, half);
    halo.addColorStop(0.0, 'rgba(255, 224, 130, 0.65)');
    halo.addColorStop(0.6, 'rgba(225, 92, 44, 0.24)');
    halo.addColorStop(1.0, 'rgba(225, 92, 44, 0.0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    const discGrad = ctx.createLinearGradient(0, half * 0.35, 0, half * 1.65);
    discGrad.addColorStop(0.0, '#fff3c4');
    discGrad.addColorStop(0.48, '#f09430');
    discGrad.addColorStop(1.0, '#cc2a18');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(half, half, half * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft painterly atmospheric cloud wisps drifting across the celestial disc (zero harsh black stripes!)
  ctx.fillStyle =
    variant === 'moon'
      ? 'rgba(170, 198, 240, 0.36)'
      : variant === 'eclipse'
        ? 'rgba(165, 28, 36, 0.42)'
        : 'rgba(255, 222, 168, 0.42)';
  const bands: Array<[number, number, number, number]> = [
    [size * 0.12, size * 0.57, size * 0.76, size * 0.032],
    [size * 0.24, size * 0.66, size * 0.64, size * 0.038],
    [size * 0.08, size * 0.75, size * 0.82, size * 0.028],
  ];
  for (const [bx, by, bw, bh] of bands) {
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, bh * 0.5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wild uneven sage & golden-plumed Japanese pampas grass (Susuki) cluster!
 */
function createPampasGrassGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const baseColor = new THREE.Color(0x3b4d2b); // Deep sage-olive base
  const midColor = new THREE.Color(0x888d54);  // Dry golden-sage reed
  const tipColor = new THREE.Color(0xebe0b5);  // Sunlit silver-gold Susuki plume

  const bladeCount = 6;
  for (let b = 0; b < bladeCount; b++) {
    const a = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.32;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const tx = -sin;
    const tz = cos;
    const baseOffset = 0.04 + (b % 3) * 0.022;
    const halfW = 0.034;
    const midW = 0.024;
    const hMid = 0.22 + (b % 3) * 0.05;
    const hTip = 0.42 + (b % 3) * 0.1;
    // Dramatic wind-swept reed arch
    const archMid = 0.085;
    const archTip = 0.26;

    const bx = cos * baseOffset;
    const bz = sin * baseOffset;
    const mx = cos * (baseOffset + archMid) + 0.05;
    const mz = sin * (baseOffset + archMid);
    const ex = cos * (baseOffset + archTip) + 0.14;
    const ez = sin * (baseOffset + archTip);

    positions.push(
      bx - tx * halfW, 0, bz - tz * halfW,
      bx + tx * halfW, 0, bz + tz * halfW,
      mx + tx * midW, hMid, mz + tz * midW,

      bx - tx * halfW, 0, bz - tz * halfW,
      mx + tx * midW, hMid, mz + tz * midW,
      mx - tx * midW, hMid, mz - tz * midW
    );
    colors.push(
      baseColor.r, baseColor.g, baseColor.b,
      baseColor.r, baseColor.g, baseColor.b,
      midColor.r, midColor.g, midColor.b,

      baseColor.r, baseColor.g, baseColor.b,
      midColor.r, midColor.g, midColor.b,
      midColor.r, midColor.g, midColor.b
    );

    positions.push(
      mx - tx * midW, hMid, mz - tz * midW,
      mx + tx * midW, hMid, mz + tz * midW,
      ex, hTip, ez
    );
    colors.push(
      midColor.r, midColor.g, midColor.b,
      midColor.r, midColor.g, midColor.b,
      tipColor.r, tipColor.g, tipColor.b
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCloudShadowTexture(size = 256): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const rand = makeRng(99401);
  const offsets = [-size, 0, size];

  for (let i = 0; i < 22; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 34 + rand() * 52;
    for (const ox of offsets) {
      for (const oy of offsets) {
        const x = cx + ox;
        const y = cy + oy;
        if (x + r < 0 || x - r > size || y + r < 0 || y - r > size) continue;
        const grad = ctx.createRadialGradient(x, y, r * 0.12, x, y, r);
        grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
        grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.34)');
        grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWildflowerClusterGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const stems: Array<[number, number, number]> = [
    [0, 0.24, 0],
    [0.09, 0.19, 0.06],
    [-0.08, 0.21, -0.05],
  ];
  for (const [bx, bh, bz] of stems) {
    const r = 0.07;
    positions.push(
      bx, bh - 0.015, bz, bx + r, bh + 0.015, bz, bx, bh + 0.015, bz + r,
      bx, bh - 0.015, bz, bx, bh + 0.015, bz + r, bx - r, bh + 0.015, bz,
      bx, bh - 0.015, bz, bx - r, bh + 0.015, bz, bx, bh + 0.015, bz - r,
      bx, bh - 0.015, bz, bx, bh + 0.015, bz - r, bx + r, bh + 0.015, bz
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createMapleLeafMoteGeometry(): THREE.BufferGeometry {
  // Stylized diamond-maple leaf / sakura petal geometry
  const positions = new Float32Array([
    0, 0, -0.055,
    0.048, 0.008, -0.01,
    0, 0.004, 0.065,
    -0.048, 0.008, -0.01,
  ]);
  const indices = [0, 1, 2, 0, 2, 3];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Stepped Ukiyo-e ink-wash mountain ridge geometry (deep sumi-indigo base -> misty jade -> pale washi peak).
 */
function createMountainRidgeGeometry(seed: number): THREE.BufferGeometry {
  const rand = makeRng(seed);
  const geo = new THREE.ConeGeometry(1, 1, 9, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const baseCol = new THREE.Color(0x28363b); // Deep sumi-indigo base
  const midCol = new THREE.Color(0x4b636b);  // Ink-wash blue-jade
  const peakCol = new THREE.Color(0xd9ceb8); // Warm washi parchment peak
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, y + 0.5));

    const crag = (1 - Math.abs(hNorm - 0.5) * 1.4) * 0.25;
    const nx = x * (1 + (rand() - 0.5) * crag);
    const nz = z * (1 + (rand() - 0.5) * crag);
    const ny = y + (hNorm > 0.15 && hNorm < 0.95 ? (rand() - 0.5) * 0.09 : 0);
    pos.setXYZ(i, nx, ny, nz);

    if (hNorm < 0.45) {
      tmpCol.lerpColors(baseCol, midCol, hNorm / 0.45);
    } else {
      tmpCol.lerpColors(midCol, peakCol, (hNorm - 0.45) / 0.55);
    }
    colors[i * 3 + 0] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildWeatheredToriiGate(
  geometries: THREE.BufferGeometry[],
  crimsonMat: THREE.Material,
  darkWoodMat: THREE.Material,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  ropeMat: THREE.Material,
  paperMat: THREE.Material,
  ofudaRedMat: THREE.Material,
  rand: () => number
): THREE.Group {
  const gate = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.58, 0.65, 10)), stoneMat);
    plinth.position.set(side * 2.55, 0.325, 0);
    gate.add(plinth);

    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.35, 5.9, 10)), crimsonMat);
    pillar.position.set(side * 2.55, 3.25, 0);
    pillar.rotation.z = side * 0.032 + (rand() - 0.5) * 0.015;
    gate.add(pillar);

    const wedge = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.65, 0.46)), darkWoodMat);
    wedge.position.set(side * 2.52, 5.15, 0);
    gate.add(wedge);
  }

  const nuki = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.42, 0.34)), crimsonMat);
  nuki.position.set(0, 5.15, 0);
  gate.add(nuki);

  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.85, 0.52, 0),
    new THREE.Vector3(-2.8, 0.09, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(2.8, 0.09, 0),
    new THREE.Vector3(4.85, 0.52, 0),
  ]);
  const kasagiArch = new THREE.Mesh(
    track(new THREE.TubeGeometry(kasagiCurve, 22, 0.28, 6, false)),
    darkWoodMat
  );
  kasagiArch.scale.set(1, 0.72, 1.35);
  kasagiArch.position.y = 6.55;
  gate.add(kasagiArch);

  const shimakiArch = new THREE.Mesh(
    track(new THREE.TubeGeometry(kasagiCurve, 20, 0.24, 6, false)),
    crimsonMat
  );
  shimakiArch.scale.set(0.92, 0.65, 1.0);
  shimakiArch.position.y = 6.24;
  gate.add(shimakiArch);

  const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.88, 0.26)), darkWoodMat);
  plaque.position.set(0, 5.7, 0);
  gate.add(plaque);

  const plaqueTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.68, 0.3)), goldMat);
  plaqueTrim.position.set(0, 5.7, 0);
  gate.add(plaqueTrim);

  // Frayed sacred Shimenawa rope + fluttering asymmetric Ofuda paper talismans!
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 4.95, 0.16),
    new THREE.Vector3(-1.1, 4.58, 0.18),
    new THREE.Vector3(0, 4.46, 0.18),
    new THREE.Vector3(1.1, 4.58, 0.18),
    new THREE.Vector3(2.35, 4.95, 0.16),
  ]);
  const shimenawa = new THREE.Mesh(
    track(new THREE.TubeGeometry(ropeCurve, 14, 0.09, 6, false)),
    ropeMat
  );
  gate.add(shimenawa);

  for (let t = 0; t < 5; t++) {
    const sx = -1.5 + t * 0.75;
    const shide = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.15, 0.48 + (t % 2) * 0.14, 0.025)),
      t === 2 ? ofudaRedMat : paperMat
    );
    shide.position.set(sx, 4.22 + Math.abs(sx) * 0.09, 0.19);
    shide.rotation.z = 0.18 + (rand() - 0.5) * 0.26; // Wind-flutter tilt!
    shide.rotation.x = 0.12 + rand() * 0.14;
    gate.add(shide);
  }

  // Subtle aged woodblock entropy tilt (±2.5°)
  gate.rotation.z = (rand() - 0.5) * 0.075;
  gate.rotation.x = (rand() - 0.5) * 0.04;

  gate.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return gate;
}

function buildStoneLantern(
  geometries: THREE.BufferGeometry[],
  stoneMat: THREE.Material,
  glowMat: THREE.Material,
  rand: () => number
): THREE.Group {
  const lantern = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.62, 0.4, 6)), stoneMat);
  base.position.y = 0.2;
  lantern.add(base);

  const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.26, 1.35, 6)), stoneMat);
  post.position.y = 1.05;
  lantern.add(post);

  const platform = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.34, 0.28, 6)), stoneMat);
  platform.position.y = 1.82;
  lantern.add(platform);

  const firebox = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 6)), glowMat);
  firebox.position.y = 2.24;
  lantern.add(firebox);

  const mullionGeo = track(new THREE.BoxGeometry(0.08, 0.6, 0.08));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const mullion = new THREE.Mesh(mullionGeo, stoneMat);
    mullion.position.set(Math.cos(a) * 0.34, 2.24, Math.sin(a) * 0.34);
    lantern.add(mullion);
  }

  const roof = new THREE.Mesh(track(new THREE.ConeGeometry(0.88, 0.52, 6)), stoneMat);
  roof.position.y = 2.76;
  lantern.add(roof);

  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 8, 6)), stoneMat);
  finial.position.y = 3.06;
  lantern.add(finial);

  // Subtle crooked mossy entropy lean (±3°)
  lantern.rotation.z = (rand() - 0.5) * 0.095;
  lantern.rotation.x = (rand() - 0.5) * 0.085;

  lantern.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return lantern;
}

/**
 * Gnarled, wind-bent asymmetric woodblock trees (Vermilion Maple / Pale Washi Sakura / Wind-Sculpted Pine).
 * ZERO symmetrical lollipop cones!
 */
function buildGnarledWoodblockTree(
  species: 'maple' | 'sakura' | 'pine',
  geometries: THREE.BufferGeometry[],
  barkMat: THREE.Material,
  foliageMat: THREE.Material,
  foliageHighlightMat: THREE.Material,
  rand: () => number
): THREE.Group {
  const tree = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const trunkH = 3.3 + rand() * 1.5;
  const leanX = 0.45 + rand() * 0.65; // Wind-bent organic curvature!
  const leanZ = (rand() - 0.5) * 0.55;

  // Crooked gnarled trunk via TubeGeometry
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.25, trunkH * 0.36, leanZ * 0.3),
    new THREE.Vector3(leanX * 0.72, trunkH * 0.72, leanZ * 0.7),
    new THREE.Vector3(leanX, trunkH, leanZ),
  ]);
  const trunk = new THREE.Mesh(track(new THREE.TubeGeometry(trunkCurve, 10, 0.24, 7, false)), barkMat);
  tree.add(trunk);

  // Two gnarled asymmetric limbs reaching out
  const b1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(leanX * 0.58, trunkH * 0.64, leanZ * 0.55),
    new THREE.Vector3(leanX + 1.15, trunkH * 0.84, leanZ + 0.45),
    new THREE.Vector3(leanX + 1.95, trunkH * 0.96, leanZ + 0.7),
  ]);
  tree.add(new THREE.Mesh(track(new THREE.TubeGeometry(b1Curve, 7, 0.11, 6, false)), barkMat));

  const b2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(leanX * 0.72, trunkH * 0.75, leanZ * 0.7),
    new THREE.Vector3(leanX - 0.95, trunkH * 0.92, leanZ - 0.55),
    new THREE.Vector3(leanX - 1.55, trunkH * 1.04, leanZ - 0.75),
  ]);
  tree.add(new THREE.Mesh(track(new THREE.TubeGeometry(b2Curve, 7, 0.1, 6, false)), barkMat));

  // Asymmetric layered wind-swept foliage clouds (flat-stepped woodblock boughs!)
  const puffGeo = track(new THREE.IcosahedronGeometry(1, 1));
  const pads: Array<[number, number, number, number, number, boolean]> =
    species === 'pine'
      ? [
          [leanX + 1.85, trunkH * 0.98, leanZ + 0.65, 1.55, 0.34, false],
          [leanX - 1.45, trunkH * 1.06, leanZ - 0.7, 1.38, 0.32, true],
          [leanX + 0.25, trunkH + 0.55, leanZ + 0.1, 1.78, 0.38, false],
          [leanX + 0.85, trunkH + 0.92, leanZ - 0.35, 1.15, 0.3, true],
        ]
      : [
          [leanX + 0.1, trunkH + 0.62, leanZ, 1.72, 0.48, false],
          [leanX + 1.85, trunkH * 0.95, leanZ + 0.68, 1.45, 0.46, true],
          [leanX - 1.42, trunkH * 1.02, leanZ - 0.68, 1.35, 0.44, false],
          [leanX + 0.65, trunkH + 1.05, leanZ - 0.45, 1.22, 0.42, true],
          [leanX - 0.45, trunkH + 0.85, leanZ + 0.58, 1.12, 0.42, true],
        ];

  for (const [cx, cy, cz, rx, ryScale, hi] of pads) {
    const puff = new THREE.Mesh(puffGeo, hi ? foliageHighlightMat : foliageMat);
    puff.position.set(cx, cy, cz);
    puff.scale.set(rx * 1.18, rx * ryScale, rx * 0.95);
    puff.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI, (rand() - 0.5) * 0.18);
    tree.add(puff);
  }

  tree.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return tree;
}

/**
 * Storytelling battlefield props: planted broken katanas & leaning weathered war-banners (Sashimono).
 */
function buildPlantedKatana(
  geometries: THREE.BufferGeometry[],
  bladeMat: THREE.Material,
  darkWoodMat: THREE.Material,
  goldMat: THREE.Material,
  rand: () => number
): THREE.Group {
  const k = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 1.15, 0.085)), bladeMat);
  blade.position.y = 0.55;
  k.add(blade);
  const tsuba = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10)), goldMat);
  tsuba.position.y = 1.12;
  k.add(tsuba);
  const hilt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.038, 0.42, 8)), darkWoodMat);
  hilt.position.y = 1.34;
  k.add(hilt);

  k.rotation.z = (rand() > 0.5 ? 1 : -1) * (0.22 + rand() * 0.34);
  k.rotation.x = (rand() - 0.5) * 0.28;
  k.rotation.y = rand() * Math.PI * 2;
  k.traverse((o) => {
    if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  return k;
}

/**
 * Builds a single merged vertex-colored BufferGeometry for a weathered stone shrine cover pillar
 * (r ≈ 1.15, h ≈ 3.25) so up to 3 dynamic mode-distinct pillars cost only 1 mesh each!
 */
function createShrineCoverPillarGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const addColoredPart = (raw: THREE.BufferGeometry, hex: number): void => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    raw.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    const col = new THREE.Color(hex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3 + 0] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
  };

  // Stepped octagonal granite plinth (base radius ~1.15 matching physics cylinder)
  const plinth = new THREE.CylinderGeometry(1.08, 1.2, 0.42, 8);
  plinth.translate(0, 0.21, 0);
  addColoredPart(plinth, 0x8a8b80);

  // Sculpted weathered octagonal granite shaft
  const shaft = new THREE.CylinderGeometry(0.84, 0.96, 2.02, 8);
  shaft.translate(0, 1.42, 0);
  addColoredPart(shaft, 0x999a8e);

  // Vermilion lacquer shrine band
  const band = new THREE.CylinderGeometry(0.95, 0.96, 0.16, 8);
  band.translate(0, 1.62, 0);
  addColoredPart(band, 0xc83222);

  // Sacred Shimenawa rope wrapped around the pillar waist
  const rope = new THREE.TorusGeometry(0.92, 0.075, 6, 16);
  rope.rotateX(Math.PI / 2);
  rope.translate(0, 1.9, 0);
  addColoredPart(rope, 0xc9a45b);

  // 4 fluttering Ofuda paper talismans
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const talisman = new THREE.BoxGeometry(0.14, 0.42, 0.025);
    talisman.rotateX(0.14);
    talisman.rotateY(-a + Math.PI / 2);
    talisman.translate(Math.cos(a) * 0.98, 1.66, Math.sin(a) * 0.98);
    addColoredPart(talisman, i % 2 === 0 ? 0xf5ecd8 : 0xd62e20);
  }

  // Upper stone collar
  const collar = new THREE.CylinderGeometry(0.98, 0.86, 0.22, 8);
  collar.translate(0, 2.52, 0);
  addColoredPart(collar, 0x85867c);

  // Overhanging carved pagoda stone cap roof
  const roof = new THREE.ConeGeometry(1.24, 0.56, 8);
  roof.translate(0, 2.88, 0);
  addColoredPart(roof, 0x74766c);

  // Gilded finial ring + carved stone orb (total height ~3.28)
  const finialRing = new THREE.CylinderGeometry(0.22, 0.26, 0.08, 8);
  finialRing.translate(0, 3.1, 0);
  addColoredPart(finialRing, 0xe8b546);

  const finialOrb = new THREE.SphereGeometry(0.16, 8, 6);
  finialOrb.translate(0, 3.24, 0);
  addColoredPart(finialOrb, 0x8a8b80);

  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged ?? new THREE.CylinderGeometry(0.9, 1.15, 3.2, 8);
}

function buildWarBanner(
  geometries: THREE.BufferGeometry[],
  bambooMat: THREE.Material,
  flagMat: THREE.Material,
  goldMat: THREE.Material,
  rand: () => number
): THREE.Group {
  const b = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.06, 4.4, 7)), bambooMat);
  pole.position.y = 2.2;
  b.add(pole);

  const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.035, 1.15, 6)), bambooMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.55, 4.25, 0);
  b.add(arm);

  const flag = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 2.55, 0.035)), flagMat);
  flag.position.set(0.56, 2.95, 0);
  flag.rotation.y = 0.12;
  b.add(flag);

  const mon = new THREE.Mesh(track(new THREE.RingGeometry(0.18, 0.28, 12)), goldMat);
  mon.position.set(0.56, 3.2, 0.025);
  b.add(mon);

  b.rotation.z = 0.08 + (rand() - 0.5) * 0.16;
  b.rotation.x = (rand() - 0.5) * 0.14;
  b.rotation.y = rand() * Math.PI * 2;
  b.traverse((o) => {
    if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  return b;
}

function batchStaticHierarchy(
  sourceRoot: THREE.Group,
  targetGroup: THREE.Group,
  trackedGeos: THREE.BufferGeometry[]
): void {
  sourceRoot.updateMatrixWorld(true);

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geos: THREE.BufferGeometry[];
    hasUv: boolean;
    hasColor: boolean;
  }

  const buckets = new Map<string, Bucket>();
  const materialIds = new Map<THREE.Material, number>();
  let nextMatId = 1;

  sourceRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;
    let matId = materialIds.get(mat);
    if (!matId) {
      matId = nextMatId++;
      materialIds.set(mat, matId);
    }
    const key = `${matId}_${obj.castShadow ? 1 : 0}_${obj.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: mat,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        geos: [],
        hasUv: false,
        hasColor: false,
      };
      buckets.set(key, bucket);
    }

    const raw = obj.geometry;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    g.applyMatrix4(obj.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) bucket.hasUv = true;
    if (g.attributes.color) bucket.hasColor = true;
    bucket.geos.push(g);
  });

  for (const bucket of buckets.values()) {
    for (const g of bucket.geos) {
      const count = g.attributes.position.count;
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && bucket.hasUv) continue;
        if (attrName === 'color' && bucket.hasColor) continue;
        g.deleteAttribute(attrName);
      }
      if (bucket.hasUv && !g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      if (bucket.hasColor && !g.attributes.color) {
        const white = new Float32Array(count * 3);
        white.fill(1);
        g.setAttribute('color', new THREE.BufferAttribute(white, 3));
      }
    }

    const merged = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (merged) {
      trackedGeos.push(merged);
      const mesh = new THREE.Mesh(merged, bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.name = 'arena_batched_props';
      targetGroup.add(mesh);
    }
  }
}

export function createGrasslandsArena(): GrasslandsArena {
  const group = new THREE.Group();
  group.name = 'grasslands_arena';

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

  // --- 1. PAINTERLY MEADOW BATTLEGROUND (Ghost of Tsushima + BotW richness, zero black outlines!) ---
  const meadowTex = createWoodblockMeadowTexture(512);
  if (meadowTex) textures.push(meadowTex);

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: meadowTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(ARENA_TERRAIN_RADIUS, 64)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'grasslands_ground';
  group.add(ground);

  // Scarred ochre-clay duel boundary ring
  const dirtRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa48050,
      roughness: 0.95,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const combatBoundaryRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(ARENA_COMBAT_RADIUS - 0.72, ARENA_COMBAT_RADIUS + 0.42, 64)),
    dirtRingMat
  );
  combatBoundaryRing.rotation.x = -Math.PI / 2;
  combatBoundaryRing.position.y = 0.015;
  combatBoundaryRing.receiveShadow = true;
  group.add(combatBoundaryRing);

  const innerMarkerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x261d17,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const centerCircle = new THREE.Mesh(trackGeo(new THREE.RingGeometry(5.65, 5.92, 48)), innerMarkerMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.02;
  group.add(centerCircle);

  // Drifting woodblock cloud shadow overlay plane
  const cloudShadowTex = createCloudShadowTexture(256);
  if (cloudShadowTex) textures.push(cloudShadowTex);
  const cloudShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: cloudShadowTex,
      color: 0x24333d,
      transparent: true,
      opacity: 0.14,
      blending: THREE.NormalBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const cloudShadowPlane = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(ARENA_TERRAIN_RADIUS, 48)),
    cloudShadowMat
  );
  cloudShadowPlane.rotation.x = -Math.PI / 2;
  cloudShadowPlane.position.y = 0.032;
  cloudShadowPlane.castShadow = false;
  cloudShadowPlane.receiveShadow = false;
  cloudShadowPlane.name = 'drifting_cloud_shadows';
  group.add(cloudShadowPlane);

  // --- 2. WILD UNEVEN SAGE & GOLDEN-PLUMED PAMPAS GRASS (SUSUKI, 820 tufts — Ghost of Tsushima GPU Wind Shader!) ---
  const tuftGeo = trackGeo(createPampasGrassGeometry());
  const tuftMat = trackMat(createTsushimaGrassMaterial('day'));
  const grassTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, GRASS_TUFT_COUNT);
  grassTufts.name = 'grasslands_tufts';
  grassTufts.castShadow = false;
  grassTufts.receiveShadow = true;
  grassTufts.frustumCulled = false;

  const tuftX = new Float32Array(GRASS_TUFT_COUNT);
  const tuftZ = new Float32Array(GRASS_TUFT_COUNT);
  const tuftScale = new Float32Array(GRASS_TUFT_COUNT);
  const tuftCos = new Float32Array(GRASS_TUFT_COUNT);
  const tuftSin = new Float32Array(GRASS_TUFT_COUNT);
  const tuftPhase = new Float32Array(GRASS_TUFT_COUNT);

  const rand = makeRng(88421);
  const matArray = grassTufts.instanceMatrix.array as Float32Array;

  for (let i = 0; i < GRASS_TUFT_COUNT; i++) {
    const angle = rand() * Math.PI * 2;
    const band = i < 420 ? 11.2 + rand() * 17 : 26 + rand() * 40;
    const x = Math.cos(angle) * band;
    const z = Math.sin(angle) * band;
    // Wild uneven pampas height entropy (0.65 .. 1.85)
    const scale = 0.65 + Math.pow(rand(), 1.3) * 1.2;
    const rotY = rand() * Math.PI * 2;

    tuftX[i] = x;
    tuftZ[i] = z;
    tuftScale[i] = scale;
    tuftCos[i] = Math.cos(rotY) * scale;
    tuftSin[i] = Math.sin(rotY) * scale;
    tuftPhase[i] = x * 0.14 + z * 0.11 + rand() * 2.0;

    const o = i * 16;
    matArray[o + 0] = tuftCos[i]; matArray[o + 1] = 0; matArray[o + 2] = -tuftSin[i]; matArray[o + 3] = 0;
    matArray[o + 4] = 0; matArray[o + 5] = scale; matArray[o + 6] = 0; matArray[o + 7] = 0;
    matArray[o + 8] = tuftSin[i]; matArray[o + 9] = 0; matArray[o + 10] = tuftCos[i]; matArray[o + 11] = 0;
    matArray[o + 12] = x; matArray[o + 13] = 0; matArray[o + 14] = z; matArray[o + 15] = 1;
  }
  grassTufts.instanceMatrix.needsUpdate = true;
  group.add(grassTufts);

  // --- 2B. INSTANCED PERIMETER WILDFLOWERS (160 clusters: ivory, ochre-gold, vermilion maple blooms) ---
  const flowerGeo = trackGeo(createWildflowerClusterGeometry());
  const flowerMat = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const wildflowers = new THREE.InstancedMesh(flowerGeo, flowerMat, WILDFLOWER_COUNT);
  wildflowers.name = 'grasslands_wildflowers';
  wildflowers.castShadow = false;
  wildflowers.receiveShadow = false;
  wildflowers.frustumCulled = false;

  const flowerX = new Float32Array(WILDFLOWER_COUNT);
  const flowerZ = new Float32Array(WILDFLOWER_COUNT);
  const flowerScale = new Float32Array(WILDFLOWER_COUNT);
  const flowerPhase = new Float32Array(WILDFLOWER_COUNT);
  const flowerArray = wildflowers.instanceMatrix.array as Float32Array;
  const flowerPalette = [0xf5ead2, 0xe8b84a, 0xd43b2a];
  const flowerColor = new THREE.Color();

  for (let i = 0; i < WILDFLOWER_COUNT; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 12.6 + rand() * 36;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const scale = 0.8 + rand() * 0.65;
    const rotY = rand() * Math.PI * 2;
    const c = Math.cos(rotY) * scale;
    const s = Math.sin(rotY) * scale;

    flowerX[i] = x; flowerZ[i] = z; flowerScale[i] = scale;
    flowerPhase[i] = x * 0.16 + z * 0.12 + rand() * 2.0;

    const o = i * 16;
    flowerArray[o + 0] = c; flowerArray[o + 1] = 0; flowerArray[o + 2] = -s; flowerArray[o + 3] = 0;
    flowerArray[o + 4] = 0; flowerArray[o + 5] = scale; flowerArray[o + 6] = 0; flowerArray[o + 7] = 0;
    flowerArray[o + 8] = s; flowerArray[o + 9] = 0; flowerArray[o + 10] = c; flowerArray[o + 11] = 0;
    flowerArray[o + 12] = x; flowerArray[o + 13] = 0; flowerArray[o + 14] = z; flowerArray[o + 15] = 1;

    wildflowers.setColorAt(i, flowerColor.setHex(flowerPalette[i % flowerPalette.length]));
  }
  wildflowers.instanceMatrix.needsUpdate = true;
  if (wildflowers.instanceColor) wildflowers.instanceColor.needsUpdate = true;
  group.add(wildflowers);

  // --- 3 & 4. BATCHED WOODBLOCK PERIMETER PROPS (Torii, Lanterns, Gnarled Trees, Broken Katanas, War Banners, Mountains) ---
  const crimsonWood = createWoodLacquerTextures('#b82b1d', '#5c0f08', 3101);
  if (crimsonWood) textures.push(crimsonWood.map, crimsonWood.bumpMap);
  const darkWood = createWoodLacquerTextures('#1f1a18', '#0a0807', 3102);
  if (darkWood) textures.push(darkWood.map, darkWood.bumpMap);
  const stoneTex = createWeatheredStoneTextures(3103);
  if (stoneTex) textures.push(stoneTex.map, stoneTex.bumpMap);

  const crimsonLacquerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: crimsonWood ? 0xffffff : 0xb82b1d,
      map: crimsonWood?.map ?? null,
      bumpMap: crimsonWood?.bumpMap ?? null,
      bumpScale: 0.035,
      roughness: 0.42,
      metalness: 0.14,
    })
  );
  const blackLacquerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: darkWood ? 0xffffff : 0x1f1a18,
      map: darkWood?.map ?? null,
      bumpMap: darkWood?.bumpMap ?? null,
      bumpScale: 0.025,
      roughness: 0.48,
      metalness: 0.18,
    })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: stoneTex ? 0xffffff : 0x7b7c72,
      map: stoneTex?.map ?? null,
      bumpMap: stoneTex?.bumpMap ?? null,
      bumpScale: 0.055,
      roughness: 0.9,
      metalness: 0.05,
    })
  );
  const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2ae3f, roughness: 0.28, metalness: 0.86 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb89652, roughness: 0.92, metalness: 0.02 }));
  const paperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.86, metalness: 0.0 }));
  const ofudaRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcf2a1e, roughness: 0.78, metalness: 0.04 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xff9e2c,
      emissiveIntensity: 1.9,
      roughness: 0.35,
      metalness: 0.0,
    })
  );

  const staticPropsRoot = new THREE.Group();
  const tempPropGeos: THREE.BufferGeometry[] = [];

  // 4 Pre-Allocated Dynamic Mode-Distinct Shrine/Corridor Cover Pillars (1 merged mesh each, 0 PointLights, 0 black hulls!)
  const dynamicPillarGeo = trackGeo(createShrineCoverPillarGeometry());
  const dynamicPillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: stoneTex?.map ?? null,
      bumpMap: stoneTex?.bumpMap ?? null,
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.08,
      emissive: 0x000000,
      emissiveIntensity: 0,
    })
  );
  const dynamicPillars: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pMesh = new THREE.Mesh(dynamicPillarGeo, dynamicPillarMat);
    pMesh.name = `dynamic_shrine_pillar_${i}`;
    pMesh.castShadow = true;
    pMesh.receiveShadow = true;
    pMesh.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.022;
    pMesh.rotation.x = (i === 1 ? -1 : 1) * 0.018;
    pMesh.visible = false;
    group.add(pMesh);
    dynamicPillars.push(pMesh);
  }

  function setPillarLayout(
    pillars: ReadonlyArray<ArenaPillarSlot>,
    style: 'stone' | 'obsidian' = 'stone'
  ): void {
    if (style === 'obsidian') {
      dynamicPillarMat.color.setHex(0x3a2038);
      dynamicPillarMat.emissive.setHex(0x9e122b);
      dynamicPillarMat.emissiveIntensity = 0.52;
      dynamicPillarMat.roughness = 0.42;
      dynamicPillarMat.metalness = 0.58;
    } else {
      dynamicPillarMat.color.setHex(0xffffff);
      dynamicPillarMat.emissive.setHex(0x000000);
      dynamicPillarMat.emissiveIntensity = 0;
      dynamicPillarMat.roughness = 0.88;
      dynamicPillarMat.metalness = 0.08;
    }

    for (let i = 0; i < dynamicPillars.length; i++) {
      const pMesh = dynamicPillars[i];
      if (i < pillars.length) {
        const slot = pillars[i];
        pMesh.visible = true;
        pMesh.position.set(slot.x, 0, slot.z);
        const radScale = slot.radius ? slot.radius / 1.15 : 1;
        pMesh.scale.set(radScale, 1, radScale);
        pMesh.rotation.y = slot.x < 0 ? Math.PI * 0.12 : slot.x > 0 ? -Math.PI * 0.12 : 0;
      } else {
        pMesh.visible = false;
      }
    }
  }

  // Default 1v1 / Tournament 2-pillar layout
  setPillarLayout(
    [
      { x: -10.5, z: 0, radius: 1.15 },
      { x: 10.5, z: 0, radius: 1.15 },
    ],
    'stone'
  );

  // 4 Weathered Asymmetric Torii Gates
  const toriiRadius = ARENA_COMBAT_RADIUS + 3.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const torii = buildWeatheredToriiGate(
      tempPropGeos, crimsonLacquerMat, blackLacquerMat, stoneMat, goldTrimMat, ropeMat, paperMat, ofudaRedMat, rand
    );
    torii.position.set(Math.sin(a) * toriiRadius, 0, Math.cos(a) * toriiRadius);
    torii.rotation.y = a;
    staticPropsRoot.add(torii);
  }

  // 8 Crooked Mossy Stone Lanterns
  const lanternRadius = ARENA_COMBAT_RADIUS + 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const lantern = buildStoneLantern(tempPropGeos, stoneMat, lanternGlowMat, rand);
    lantern.position.set(Math.sin(a) * lanternRadius, 0, Math.cos(a) * lanternRadius);
    lantern.rotation.y = a;
    staticPropsRoot.add(lantern);
  }

  // 16 Gnarled Wind-Bent Trees (Vermilion Japanese Maples, Pale Washi Sakura, Charcoal-Jade Pines)
  const barkTex = createWoodLacquerTextures('#3d2a1f', '#1a110c', 3104);
  if (barkTex) textures.push(barkTex.map, barkTex.bumpMap);
  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: barkTex ? 0xffffff : 0x3d2a1f,
      map: barkTex?.map ?? null,
      bumpMap: barkTex?.bumpMap ?? null,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const mapleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc4281c, roughness: 0.8, metalness: 0.02 }));
  const mapleLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe65929, roughness: 0.76, metalness: 0.02 }));
  const sakuraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebbac4, roughness: 0.78, metalness: 0.02 }));
  const sakuraLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfaf0e6, roughness: 0.74, metalness: 0.02 }));
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x263b30, roughness: 0.86, metalness: 0.02 }));
  const pineLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3a5443, roughness: 0.82, metalness: 0.02 }));

  const speciesOrder: Array<'maple' | 'sakura' | 'pine'> = ['maple', 'pine', 'sakura'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.19;
    const dist = 33 + (i % 3) * 6.5 + rand() * 4;
    const sp = speciesOrder[i % speciesOrder.length];
    const fMat = sp === 'maple' ? mapleMat : sp === 'sakura' ? sakuraMat : pineMat;
    const hMat = sp === 'maple' ? mapleLightMat : sp === 'sakura' ? sakuraLightMat : pineLightMat;
    const tree = buildGnarledWoodblockTree(sp, tempPropGeos, barkMat, fMat, hMat, rand);
    tree.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
    tree.rotation.y = rand() * Math.PI * 2;
    tree.scale.setScalar(0.85 + rand() * 0.45);
    staticPropsRoot.add(tree);
  }

  // Storytelling Battlefield Perimeter Props: 12 Planted Broken Katanas + 6 Leaning War-Banners (Sashimono)
  const steelBladeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.22, metalness: 0.92 }));
  const indigoBannerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x253559, roughness: 0.84, metalness: 0.04 }));

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.32 + (rand() - 0.5) * 0.15;
    const dist = 25.2 + rand() * 6.5;
    const katana = buildPlantedKatana(tempPropGeos, steelBladeMat, blackLacquerMat, goldTrimMat, rand);
    katana.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
    staticPropsRoot.add(katana);
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const dist = 26.5 + rand() * 5.0;
    const banner = buildWarBanner(
      tempPropGeos,
      ropeMat,
      i % 2 === 0 ? ofudaRedMat : indigoBannerMat,
      goldTrimMat,
      rand
    );
    banner.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
    staticPropsRoot.add(banner);
  }

  // Painterly atmospheric layered mountain silhouettes
  const mountainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      flatShading: true,
    })
  );
  const ridgeGeos = [
    createMountainRidgeGeometry(7001),
    createMountainRidgeGeometry(7002),
    createMountainRidgeGeometry(7003),
  ];
  tempPropGeos.push(...ridgeGeos);

  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 76 + rand() * 14;
    const height = 17 + rand() * 25;
    const radius = 14 + rand() * 14;
    const peak = new THREE.Mesh(ridgeGeos[i % ridgeGeos.length], mountainMat);
    peak.position.set(Math.cos(a) * dist, height * 0.44, Math.sin(a) * dist);
    peak.scale.set(radius, height, radius * (0.75 + rand() * 0.45));
    peak.rotation.y = rand() * Math.PI;
    staticPropsRoot.add(peak);
  }

  // Merge all static props, trees, katanas, war banners, and mountains into minimal draw calls!
  batchStaticHierarchy(staticPropsRoot, group, geometries);
  for (const g of tempPropGeos) g.dispose();

  // --- 5. ALL 4 PRE-GENERATED UKIYO-E SKY DOMES + OVERSIZED WOODBLOCK RISING SUN ---
  const daySkyTex = createSkyDomeTexture('day');
  if (daySkyTex) textures.push(daySkyTex);
  const sunsetSkyTex = createSkyDomeTexture('sunset');
  if (sunsetSkyTex) textures.push(sunsetSkyTex);
  const twilightSkyTex = createSkyDomeTexture('twilight');
  if (twilightSkyTex) textures.push(twilightSkyTex);
  const duskSkyTex = createSkyDomeTexture('shadow_king');
  if (duskSkyTex) textures.push(duskSkyTex);
  const dungeonSkyTex = createSkyDomeTexture('dungeon');
  if (dungeonSkyTex) textures.push(dungeonSkyTex);

  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: daySkyTex,
      color: daySkyTex ? 0xffffff : 0x5a8ba3,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(140, 24, 16)), skyMat);
  skyDome.name = 'sunlit_sky_dome';
  group.add(skyDome);

  const woodblockSunTex = createWoodblockSunTexture('sun', 256);
  if (woodblockSunTex) textures.push(woodblockSunTex);
  const woodblockMoonTex = createWoodblockSunTexture('moon', 256);
  if (woodblockMoonTex) textures.push(woodblockMoonTex);
  const woodblockEclipseTex = createWoodblockSunTexture('eclipse', 256);
  if (woodblockEclipseTex) textures.push(woodblockEclipseTex);

  const sunMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: woodblockSunTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      fog: false,
    })
  );
  // Framed squarely in the iconic -Z horizon sightline above the distant mountains & Torii!
  const sunDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 46)), sunMat);
  sunDisc.position.set(14, 17, -112);
  sunDisc.lookAt(0, 8, 0);
  group.add(sunDisc);

  // --- 6. DRIFTING CRIMSON MAPLE LEAVES & SAKURA PETALS ---
  const moteGeo = trackGeo(createMapleLeafMoteGeometry());
  const moteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd9462b,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  motes.name = 'drifting_sakura_motes';
  motes.castShadow = false;
  motes.receiveShadow = false;
  motes.frustumCulled = false;

  const moteBaseX = new Float32Array(MOTE_COUNT);
  const moteBaseY = new Float32Array(MOTE_COUNT);
  const moteBaseZ = new Float32Array(MOTE_COUNT);
  const moteSpeed = new Float32Array(MOTE_COUNT);
  const motePhase = new Float32Array(MOTE_COUNT);

  for (let i = 0; i < MOTE_COUNT; i++) {
    moteBaseX[i] = (rand() - 0.5) * 58;
    moteBaseY[i] = 0.8 + rand() * 8.5;
    moteBaseZ[i] = (rand() - 0.5) * 58;
    moteSpeed[i] = 0.7 + rand() * 1.1;
    motePhase[i] = rand() * Math.PI * 2;
  }
  group.add(motes);

  const moteArray = motes.instanceMatrix.array as Float32Array;

  const BLAST_SLOTS = 4;
  const blastX = new Float32Array(BLAST_SLOTS);
  const blastZ = new Float32Array(BLAST_SLOTS);
  const blastRadius = new Float32Array(BLAST_SLOTS);
  const blastStrength = new Float32Array(BLAST_SLOTS);
  const blastAge = new Float32Array(BLAST_SLOTS);
  const blastDuration = new Float32Array(BLAST_SLOTS);
  // Pre-allocated GPU blast uniform vectors for Tsushima grass shader (zero per-frame allocations!)
  const gpuBlasts: THREE.Vector4[] = [
    new THREE.Vector4(0, 0, 1, 0),
    new THREE.Vector4(0, 0, 1, 0),
    new THREE.Vector4(0, 0, 1, 0),
    new THREE.Vector4(0, 0, 1, 0),
  ];
  let currentMood: ArenaAtmosphere = 'day';
  let blastCursor = 0;
  let lanternBaseIntensity = 1.9;
  let lastElapsed = 0;

  function addBlastImpulse(x: number, z: number, radius = 6.5, strength = 1.0): void {
    const idx = blastCursor;
    blastCursor = (blastCursor + 1) % BLAST_SLOTS;
    blastX[idx] = x;
    blastZ[idx] = z;
    blastRadius[idx] = Math.max(1.5, radius);
    blastStrength[idx] = Math.max(0.2, Math.min(2.2, strength));
    blastAge[idx] = 0;
    blastDuration[idx] = 0.72;
  }

  function update(elapsedSeconds: number, dt?: number): void {
    const safeDt =
      dt !== undefined
        ? Math.max(0.0001, Math.min(dt, 0.1))
        : Math.max(0.0001, Math.min(elapsedSeconds - lastElapsed || 0.016, 0.1));
    lastElapsed = elapsedSeconds;

    let hasActiveBlast = false;
    for (let b = 0; b < BLAST_SLOTS; b++) {
      if (blastDuration[b] > 0) {
        blastAge[b] += safeDt;
        if (blastAge[b] >= blastDuration[b]) {
          blastDuration[b] = 0;
          gpuBlasts[b].set(0, 0, 1, 0);
        } else {
          hasActiveBlast = true;
          const env = 1 - blastAge[b] / blastDuration[b];
          gpuBlasts[b].set(blastX[b], blastZ[b], blastRadius[b], blastStrength[b] * env * env);
        }
      } else {
        gpuBlasts[b].set(0, 0, 1, 0);
      }
    }

    // Ghost of Tsushima / BotW GPU rolling wind waves + GPU radial blast deflection (0 CPU matrix uploads!)
    updateTsushimaGrassUniforms(tuftMat, {
      time: elapsedSeconds,
      mood: currentMood === 'dungeon' ? 'twilight' : currentMood,
      blasts: gpuBlasts,
    });

    if (cloudShadowTex) {
      cloudShadowTex.offset.x = (elapsedSeconds * 0.012) % 1;
      cloudShadowTex.offset.y = (elapsedSeconds * 0.007) % 1;
    }
    lanternGlowMat.emissiveIntensity =
      lanternBaseIntensity + Math.sin(elapsedSeconds * 4.3) * 0.2 + Math.sin(elapsedSeconds * 11.7) * 0.08;

    for (let i = 0; i < WILDFLOWER_COUNT; i++) {
      const baseSway = Math.sin(elapsedSeconds * 2.1 + flowerPhase[i]) * 0.14 * flowerScale[i];
      let shearX = baseSway;
      let shearZ = baseSway * 0.5;
      if (hasActiveBlast) {
        const fx = flowerX[i];
        const fz = flowerZ[i];
        for (let b = 0; b < BLAST_SLOTS; b++) {
          const dur = blastDuration[b];
          if (dur <= 0) continue;
          const dx = fx - blastX[b];
          const dz = fz - blastZ[b];
          const r = blastRadius[b];
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const env = 1 - blastAge[b] / dur;
            const wave = (1 - dist / r) * env * env * blastStrength[b] * 0.6 * flowerScale[i];
            shearX += (dx / dist) * wave;
            shearZ += (dz / dist) * wave;
          }
        }
      }
      const o = i * 16;
      flowerArray[o + 4] = shearX;
      flowerArray[o + 6] = shearZ;
    }
    wildflowers.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < MOTE_COUNT; i++) {
      const ph = motePhase[i];
      const sp = moteSpeed[i];
      let x = ((moteBaseX[i] + elapsedSeconds * sp * 1.4 + 29) % 58) - 29;
      let y = 0.6 + ((moteBaseY[i] - elapsedSeconds * sp * 0.28 + 9) % 9);
      let z = moteBaseZ[i] + Math.sin(elapsedSeconds * 0.9 + ph) * 1.8;

      if (hasActiveBlast) {
        for (let b = 0; b < BLAST_SLOTS; b++) {
          const dur = blastDuration[b];
          if (dur <= 0) continue;
          const dx = x - blastX[b];
          const dz = z - blastZ[b];
          const r = blastRadius[b] * 1.35;
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const env = 1 - blastAge[b] / dur;
            const push = (1 - dist / r) * env * blastStrength[b] * 2.4;
            x += (dx / dist) * push;
            z += (dz / dist) * push;
            y += push * 0.45;
          }
        }
      }

      const rot = elapsedSeconds * (1.8 + sp) + ph;
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const o = i * 16;
      moteArray[o + 0] = c; moteArray[o + 1] = s * 0.5; moteArray[o + 2] = -s; moteArray[o + 3] = 0;
      moteArray[o + 4] = -s * 0.5; moteArray[o + 5] = c; moteArray[o + 6] = 0; moteArray[o + 7] = 0;
      moteArray[o + 8] = s; moteArray[o + 9] = 0; moteArray[o + 10] = c; moteArray[o + 11] = 0;
      moteArray[o + 12] = x; moteArray[o + 13] = y; moteArray[o + 14] = z; moteArray[o + 15] = 1;
    }
    motes.instanceMatrix.needsUpdate = true;
  }

  update(0, 0.016);

  function setAtmosphere(mode: ArenaAtmosphere): void {
    currentMood = mode;
    updateTsushimaGrassUniforms(tuftMat, {
      time: lastElapsed,
      mood: currentMood === 'dungeon' ? 'twilight' : currentMood,
      blasts: gpuBlasts,
    });
    if (mode === 'dungeon') {
      skyMat.map = dungeonSkyTex;
      skyMat.color.setHex(dungeonSkyTex ? 0xffffff : 0x181b24);
      skyMat.needsUpdate = true;
      sunDisc.visible = false;
      groundMat.color.setHex(0x6d7380);
      moteMat.color.setHex(0xff9b38);
      cloudShadowMat.color.setHex(0x0c0e16);
      cloudShadowMat.opacity = 0.28;
      lanternBaseIntensity = 3.2;
      setPillarLayout(
        [
          { x: -9.5, z: -6.5, radius: 1.15 },
          { x: 9.5, z: -6.5, radius: 1.15 },
          { x: -9.5, z: 6.5, radius: 1.15 },
          { x: 9.5, z: 6.5, radius: 1.15 },
        ],
        'obsidian'
      );
    } else if (mode === 'shadow_king') {
      skyMat.map = duskSkyTex;
      skyMat.color.setHex(duskSkyTex ? 0xffffff : 0x5c1828);
      skyMat.needsUpdate = true;
      sunDisc.visible = true;
      sunMat.map = woodblockEclipseTex;
      sunMat.color.setHex(0xffffff);
      sunMat.needsUpdate = true;
      sunDisc.position.set(0, 16, -112);
      sunDisc.lookAt(0, 6, 0);
      groundMat.color.setHex(0x826c75);
      moteMat.color.setHex(0xff4252);
      cloudShadowMat.color.setHex(0x210810);
      cloudShadowMat.opacity = 0.24;
      lanternBaseIntensity = 2.75;
      setPillarLayout(
        [
          { x: -11.5, z: -2, radius: 1.15 },
          { x: 11.5, z: -2, radius: 1.15 },
        ],
        'obsidian'
      );
    } else if (mode === 'sunset') {
      skyMat.map = sunsetSkyTex;
      skyMat.color.setHex(sunsetSkyTex ? 0xffffff : 0xd9582e);
      skyMat.needsUpdate = true;
      sunDisc.visible = true;
      sunMat.map = woodblockSunTex;
      sunMat.color.setHex(0xffd0a0);
      sunMat.needsUpdate = true;
      sunDisc.position.set(10, 13, -112);
      sunDisc.lookAt(0, 6, 0);
      groundMat.color.setHex(0xffe0c2);
      moteMat.color.setHex(0xe85a2a);
      cloudShadowMat.color.setHex(0x4a202a);
      cloudShadowMat.opacity = 0.17;
      lanternBaseIntensity = 2.25;
      setPillarLayout(
        [
          { x: 0, z: -9.5, radius: 1.15 },
          { x: -9.5, z: 6.5, radius: 1.15 },
          { x: 9.5, z: 6.5, radius: 1.15 },
        ],
        'stone'
      );
    } else if (mode === 'twilight') {
      skyMat.map = twilightSkyTex;
      skyMat.color.setHex(twilightSkyTex ? 0xffffff : 0x263268);
      skyMat.needsUpdate = true;
      sunDisc.visible = true;
      sunMat.map = woodblockMoonTex;
      sunMat.color.setHex(0xffffff);
      sunMat.needsUpdate = true;
      sunDisc.position.set(-14, 21, -110);
      sunDisc.lookAt(0, 8, 0);
      groundMat.color.setHex(0xb8c2d6);
      moteMat.color.setHex(0xe6eefc);
      cloudShadowMat.color.setHex(0x141a38);
      cloudShadowMat.opacity = 0.2;
      lanternBaseIntensity = 2.95;
      setPillarLayout(
        [
          { x: -10.5, z: 0, radius: 1.15 },
          { x: 10.5, z: 0, radius: 1.15 },
        ],
        'stone'
      );
    } else {
      skyMat.map = daySkyTex;
      skyMat.color.setHex(daySkyTex ? 0xffffff : 0x5a8ba3);
      skyMat.needsUpdate = true;
      sunDisc.visible = true;
      sunMat.map = woodblockSunTex;
      sunMat.color.setHex(0xffffff);
      sunMat.needsUpdate = true;
      sunDisc.position.set(14, 17, -112);
      sunDisc.lookAt(0, 8, 0);
      groundMat.color.setHex(0xffffff);
      moteMat.color.setHex(0xd9462b);
      cloudShadowMat.color.setHex(0x24333d);
      cloudShadowMat.opacity = 0.14;
      lanternBaseIntensity = 1.9;
      setPillarLayout(
        [
          { x: -10.5, z: 0, radius: 1.15 },
          { x: 10.5, z: 0, radius: 1.15 },
        ],
        'stone'
      );
    }
  }

  return {
    group,
    combatRadius: ARENA_COMBAT_RADIUS,
    terrainRadius: ARENA_TERRAIN_RADIUS,
    grassTufts,
    wildflowers,
    motes,
    setAtmosphere,
    setPillarLayout,
    addBlastImpulse,
    update,
    setWireframe(enabled: boolean) {
      for (const mat of materials) {
        if ('wireframe' in mat) {
          (
            mat as
              | THREE.MeshStandardMaterial
              | THREE.MeshToonMaterial
              | THREE.MeshBasicMaterial
              | THREE.MeshLambertMaterial
          ).wireframe = enabled;
        }
      }
    },
    dispose() {
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
