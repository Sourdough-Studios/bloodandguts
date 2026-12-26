import * as THREE from 'three';
import { applyOkamiRimHatchShader } from './shaders/aaaShaders';

export const TIER_IDS = [
  'emerald',
  'gold',
  'flame',
  'electric',
  'amber',
  'obsidian',
  'adventurene',
  'creative',
  'god',
  'infinite',
  'shadow_king',
  'golden_crown',
] as const;

export type TierId = (typeof TIER_IDS)[number];

export type ArmorPattern =
  | 'lamellar'
  | 'filigree'
  | 'magma'
  | 'circuit'
  | 'crystal'
  | 'obsidian_hex'
  | 'oni_fissure'
  | 'cosmic';

export interface TierPalette {
  id: TierId;
  primaryColor: number;
  primaryHex: string;
  grainHex: string;
  secondaryColor: number;
  accentColor: number;
  accentEmissive: number;
  accentEmissiveIntensity: number;
  clothColor: number;
  clothAccentHex: string;
  bladeColor: number;
  bladeEmissive: number;
  bladeEmissiveIntensity: number;
  gripColor: number;
  roughness: number;
  metalness: number;
  armorEmissive: number;
  armorEmissiveIntensity: number;
  bumpScale: number;
  pattern: ArmorPattern;
  seed: number;
}

export const TIER_PALETTES: Record<TierId, TierPalette> = {
  emerald: {
    id: 'emerald',
    primaryColor: 0x1e8a59,
    primaryHex: '#1e8a59',
    grainHex: '#0b3824',
    secondaryColor: 0xd9ad4e,
    accentColor: 0x6dffb2,
    accentEmissive: 0x26e883,
    accentEmissiveIntensity: 1.5,
    clothColor: 0x163326,
    clothAccentHex: '#255c42',
    bladeColor: 0xd8f0e2,
    bladeEmissive: 0x0f6b3d,
    bladeEmissiveIntensity: 0.25,
    gripColor: 0x291c16,
    roughness: 0.34,
    metalness: 0.7,
    armorEmissive: 0x052414,
    armorEmissiveIntensity: 0.18,
    bumpScale: 0.04,
    pattern: 'lamellar',
    seed: 101,
  },
  gold: {
    id: 'gold',
    primaryColor: 0xe6ad24,
    primaryHex: '#e6ad24',
    grainHex: '#7d4f08',
    secondaryColor: 0xfff0b5,
    accentColor: 0xffe46b,
    accentEmissive: 0xffb700,
    accentEmissiveIntensity: 1.65,
    clothColor: 0x7d1919,
    clothAccentHex: '#b32828',
    bladeColor: 0xffe89c,
    bladeEmissive: 0x8f5f00,
    bladeEmissiveIntensity: 0.32,
    gripColor: 0x421a14,
    roughness: 0.22,
    metalness: 0.92,
    armorEmissive: 0x3b2400,
    armorEmissiveIntensity: 0.2,
    bumpScale: 0.032,
    pattern: 'filigree',
    seed: 202,
  },
  flame: {
    id: 'flame',
    primaryColor: 0xcf2e17,
    primaryHex: '#cf2e17',
    grainHex: '#4a0b04',
    secondaryColor: 0xff8c1a,
    accentColor: 0xffd24d,
    accentEmissive: 0xff5500,
    accentEmissiveIntensity: 2.3,
    clothColor: 0x380d0b,
    clothAccentHex: '#8a1e10',
    bladeColor: 0xff9452,
    bladeEmissive: 0xff3b00,
    bladeEmissiveIntensity: 0.78,
    gripColor: 0x261210,
    roughness: 0.38,
    metalness: 0.66,
    armorEmissive: 0x8a1800,
    armorEmissiveIntensity: 0.5,
    bumpScale: 0.048,
    pattern: 'magma',
    seed: 303,
  },
  electric: {
    id: 'electric',
    primaryColor: 0x1b7fd4,
    primaryHex: '#1b7fd4',
    grainHex: '#092a59',
    secondaryColor: 0x7cf4ff,
    accentColor: 0xb8ffff,
    accentEmissive: 0x00e5ff,
    accentEmissiveIntensity: 2.4,
    clothColor: 0x0e1f3d,
    clothAccentHex: '#174d8c',
    bladeColor: 0xc2f6ff,
    bladeEmissive: 0x00b8ff,
    bladeEmissiveIntensity: 0.82,
    gripColor: 0x142033,
    roughness: 0.25,
    metalness: 0.84,
    armorEmissive: 0x00468a,
    armorEmissiveIntensity: 0.52,
    bumpScale: 0.035,
    pattern: 'circuit',
    seed: 404,
  },
  amber: {
    id: 'amber',
    primaryColor: 0xcf7414,
    primaryHex: '#cf7414',
    grainHex: '#5e2b04',
    secondaryColor: 0xffd17a,
    accentColor: 0xffe08a,
    accentEmissive: 0xff9d0a,
    accentEmissiveIntensity: 1.85,
    clothColor: 0x45220a,
    clothAccentHex: '#8c4c16',
    bladeColor: 0xffcf78,
    bladeEmissive: 0xb55a00,
    bladeEmissiveIntensity: 0.45,
    gripColor: 0x331b0b,
    roughness: 0.24,
    metalness: 0.62,
    armorEmissive: 0x542400,
    armorEmissiveIntensity: 0.32,
    bumpScale: 0.04,
    pattern: 'crystal',
    seed: 505,
  },
  obsidian: {
    id: 'obsidian',
    primaryColor: 0x221b2e,
    primaryHex: '#221b2e',
    grainHex: '#0a0712',
    secondaryColor: 0x8a5cff,
    accentColor: 0xd0a8ff,
    accentEmissive: 0x8b3dff,
    accentEmissiveIntensity: 2.35,
    clothColor: 0x120d1c,
    clothAccentHex: '#3c1e66',
    bladeColor: 0x514069,
    bladeEmissive: 0x6f2bff,
    bladeEmissiveIntensity: 0.68,
    gripColor: 0x120e17,
    roughness: 0.2,
    metalness: 0.88,
    armorEmissive: 0x260c4d,
    armorEmissiveIntensity: 0.48,
    bumpScale: 0.046,
    pattern: 'obsidian_hex',
    seed: 606,
  },
  adventurene: {
    id: 'adventurene',
    primaryColor: 0x0c9e94,
    primaryHex: '#0c9e94',
    grainHex: '#04423e',
    secondaryColor: 0xffb647,
    accentColor: 0x80ffea,
    accentEmissive: 0x00ffd5,
    accentEmissiveIntensity: 2.0,
    clothColor: 0x103b42,
    clothAccentHex: '#1e7573',
    bladeColor: 0x9ef7ea,
    bladeEmissive: 0x00b39b,
    bladeEmissiveIntensity: 0.58,
    gripColor: 0x3b2618,
    roughness: 0.26,
    metalness: 0.8,
    armorEmissive: 0x00423b,
    armorEmissiveIntensity: 0.38,
    bumpScale: 0.036,
    pattern: 'crystal',
    seed: 707,
  },
  creative: {
    id: 'creative',
    primaryColor: 0xcc33a8,
    primaryHex: '#cc33a8',
    grainHex: '#4a106e',
    secondaryColor: 0x40f2ff,
    accentColor: 0xfff07c,
    accentEmissive: 0xff4df0,
    accentEmissiveIntensity: 2.35,
    clothColor: 0x2a1459,
    clothAccentHex: '#7e22b8',
    bladeColor: 0xf7b8ff,
    bladeEmissive: 0xd926ff,
    bladeEmissiveIntensity: 0.78,
    gripColor: 0x1f143b,
    roughness: 0.2,
    metalness: 0.86,
    armorEmissive: 0x5c1178,
    armorEmissiveIntensity: 0.52,
    bumpScale: 0.034,
    pattern: 'cosmic',
    seed: 808,
  },
  god: {
    id: 'god',
    primaryColor: 0xf2ede0,
    primaryHex: '#f2ede0',
    grainHex: '#b8ad91',
    secondaryColor: 0xf2bd38,
    accentColor: 0xfff8c7,
    accentEmissive: 0xffe066,
    accentEmissiveIntensity: 2.5,
    clothColor: 0xe3dac6,
    clothAccentHex: '#d9b54a',
    bladeColor: 0xffffff,
    bladeEmissive: 0xffd24d,
    bladeEmissiveIntensity: 0.85,
    gripColor: 0x7a5c28,
    roughness: 0.16,
    metalness: 0.9,
    armorEmissive: 0x634f1c,
    armorEmissiveIntensity: 0.38,
    bumpScale: 0.03,
    pattern: 'filigree',
    seed: 909,
  },
  infinite: {
    id: 'infinite',
    primaryColor: 0x262270,
    primaryHex: '#262270',
    grainHex: '#0c0a33',
    secondaryColor: 0x7df9ff,
    accentColor: 0xe2c7ff,
    accentEmissive: 0x7366ff,
    accentEmissiveIntensity: 2.6,
    clothColor: 0x110e3d,
    clothAccentHex: '#4638b8',
    bladeColor: 0xc2d4ff,
    bladeEmissive: 0x5766ff,
    bladeEmissiveIntensity: 0.95,
    gripColor: 0x141230,
    roughness: 0.18,
    metalness: 0.92,
    armorEmissive: 0x261d7a,
    armorEmissiveIntensity: 0.62,
    bumpScale: 0.036,
    pattern: 'cosmic',
    seed: 1010,
  },
  shadow_king: {
    id: 'shadow_king',
    primaryColor: 0x171119,
    primaryHex: '#171119',
    grainHex: '#050307',
    secondaryColor: 0xc71630,
    accentColor: 0xff2949,
    accentEmissive: 0xff143b,
    accentEmissiveIntensity: 2.85,
    clothColor: 0x1c060c,
    clothAccentHex: '#6e0b1c',
    bladeColor: 0x332029,
    bladeEmissive: 0xd90f32,
    bladeEmissiveIntensity: 0.98,
    gripColor: 0x12070a,
    roughness: 0.24,
    metalness: 0.88,
    armorEmissive: 0x450411,
    armorEmissiveIntensity: 0.58,
    bumpScale: 0.055,
    pattern: 'oni_fissure',
    seed: 1111,
  },
  golden_crown: {
    id: 'golden_crown',
    primaryColor: 0xf5be27,
    primaryHex: '#f5be27',
    grainHex: '#9c6600',
    secondaryColor: 0xfff6cf,
    accentColor: 0xffffff,
    accentEmissive: 0xffd700,
    accentEmissiveIntensity: 2.8,
    clothColor: 0x9c0e24,
    clothAccentHex: '#ffd147',
    bladeColor: 0xfff3b8,
    bladeEmissive: 0xffb800,
    bladeEmissiveIntensity: 0.9,
    gripColor: 0x5c0a16,
    roughness: 0.14,
    metalness: 0.96,
    armorEmissive: 0x6e4400,
    armorEmissiveIntensity: 0.48,
    bumpScale: 0.034,
    pattern: 'filigree',
    seed: 1212,
  },
};

export interface MaterialLibrary {
  darkStone: THREE.MeshStandardMaterial;
  carvedStone: THREE.MeshStandardMaterial;
  forgedIron: THREE.MeshStandardMaterial;
  polishedSteel: THREE.MeshStandardMaterial;
  agedBronze: THREE.MeshStandardMaterial;
  crimsonLacquer: THREE.MeshStandardMaterial;
  wornLeather: THREE.MeshStandardMaterial;
  emberCore: THREE.MeshStandardMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  flameInner: THREE.MeshBasicMaterial;
  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

export interface TierMaterialSet {
  tierId: TierId;
  palette: TierPalette;
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  cloth: THREE.MeshStandardMaterial;
  blade: THREE.MeshStandardMaterial;
  grip: THREE.MeshStandardMaterial;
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
 * Creates a crisp 4-band stepped cel/toon gradient map (`NearestFilter`)
 * for hand-inked Sumi-e / Okami / Afro Samurai shading.
 */
export function createToonGradientMap(): THREE.DataTexture {
  const bands = new Uint8Array([
    58, 58, 58, 255,
    126, 126, 126, 255,
    202, 202, 202, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(bands, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function createNoiseTexture(
  baseHex: string,
  grainHex: string,
  seed: number,
  size = 128
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const nextRand = makeRng(seed);

  ctx.fillStyle = grainHex;
  for (let i = 0; i < size * 10; i++) {
    const x = Math.floor(nextRand() * size);
    const y = Math.floor(nextRand() * size);
    const w = 1 + Math.floor(nextRand() * 3);
    const h = 1 + Math.floor(nextRand() * 3);
    ctx.globalAlpha = 0.08 + nextRand() * 0.16;
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

interface ArmorTextureBundle {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Generates paired 256x256 hand-brushed woodblock crosshatch + washi grain + tier motif
 * textures with subtle weathered battle scratches for unmistakable Sumi-e samurai craft.
 */
function createArmorTextureBundle(palette: TierPalette, size = 256): ArmorTextureBundle | null {
  if (typeof document === 'undefined') return null;

  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!cCtx || !bCtx) return null;

  const nextRand = makeRng(palette.seed);

  cCtx.fillStyle = palette.primaryHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Hand-brushed woodblock dry-brush crosshatching & washi rice-paper fibers
  for (let i = 0; i < size * 4; i++) {
    const x = Math.floor(nextRand() * size);
    const y = Math.floor(nextRand() * size);
    const len = 10 + Math.floor(nextRand() * 28);
    const alpha = 0.08 + nextRand() * 0.14;
    cCtx.fillStyle = i % 5 === 0 ? '#14100e' : palette.grainHex;
    cCtx.globalAlpha = alpha;
    cCtx.fillRect(x, y, len, 1.5);

    bCtx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    bCtx.globalAlpha = alpha;
    bCtx.fillRect(x, y, len, 1.5);
  }

  // Diagonal sumi-e ink woodblock hatching lines & battle-worn scratches
  cCtx.strokeStyle = '#14100e';
  cCtx.lineWidth = 1.2;
  for (let i = 0; i < 42; i++) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    const len = 14 + nextRand() * 26;
    cCtx.globalAlpha = 0.16 + nextRand() * 0.14;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + len * 0.7, y + len * 0.7);
    cCtx.stroke();
  }
  cCtx.globalAlpha = bCtx.globalAlpha = 1;

  if (palette.pattern === 'lamellar') {
    const rowH = 32;
    const colW = 24;
    for (let y = 0; y < size; y += rowH) {
      cCtx.fillStyle = '#fff5dc';
      cCtx.globalAlpha = 0.16;
      cCtx.fillRect(0, y + 2, size, 4);
      cCtx.fillStyle = '#14100e';
      cCtx.globalAlpha = 0.55;
      cCtx.fillRect(0, y, size, 3);

      bCtx.fillStyle = '#dcdcdc';
      bCtx.fillRect(0, y + 3, size, 6);
      bCtx.fillStyle = '#242424';
      bCtx.fillRect(0, y, size, 3);

      const offset = ((y / rowH) % 2) * (colW * 0.5);
      for (let x = offset; x < size + colW; x += colW) {
        cCtx.fillStyle = '#14100e';
        cCtx.globalAlpha = 0.42;
        cCtx.fillRect(x, y, 2, rowH);
        bCtx.fillStyle = '#383838';
        bCtx.fillRect(x, y, 2, rowH);

        cCtx.fillStyle = '#e6c670';
        cCtx.globalAlpha = 0.52;
        cCtx.fillRect(x + colW * 0.5 - 2, y + rowH * 0.5 - 2, 4, 4);
      }
    }
  } else if (palette.pattern === 'filigree') {
    cCtx.strokeStyle = '#fff5cc';
    cCtx.globalAlpha = 0.34;
    cCtx.lineWidth = 2.5;
    bCtx.strokeStyle = '#ffffff';
    bCtx.lineWidth = 3;

    const step = 32;
    for (let i = -size; i < size * 2; i += step) {
      for (const ctx of [cCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(i + size, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
      }
    }
  } else if (palette.pattern === 'magma') {
    cCtx.lineWidth = 3.6;
    bCtx.lineWidth = 5;
    for (let i = 0; i < 14; i++) {
      let cx = nextRand() * size;
      let cy = nextRand() * size;
      const pts: Array<[number, number]> = [[cx, cy]];
      for (let s = 0; s < 6; s++) {
        cx += (nextRand() - 0.5) * 48;
        cy += (nextRand() - 0.5) * 48;
        pts.push([cx, cy]);
      }
      bCtx.strokeStyle = '#181818';
      cCtx.strokeStyle = '#ffbb33';
      cCtx.globalAlpha = 0.78;
      for (const ctx of [cCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
        ctx.stroke();
      }
    }
  } else if (palette.pattern === 'circuit') {
    cCtx.strokeStyle = '#aef8ff';
    cCtx.globalAlpha = 0.62;
    cCtx.lineWidth = 2.4;
    bCtx.strokeStyle = '#ebebeb';
    bCtx.lineWidth = 2.6;

    for (let i = 0; i < 18; i++) {
      let cx = Math.floor(nextRand() * 16) * 16;
      let cy = Math.floor(nextRand() * 16) * 16;
      const pts: Array<[number, number]> = [[cx, cy]];
      for (let s = 0; s < 5; s++) {
        if (s % 2 === 0) cx += (nextRand() > 0.5 ? 1 : -1) * (16 + Math.floor(nextRand() * 2) * 16);
        else cy += (nextRand() > 0.5 ? 1 : -1) * (16 + Math.floor(nextRand() * 2) * 16);
        pts.push([cx, cy]);
      }
      for (const ctx of [cCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
        ctx.stroke();
      }
    }
  } else if (palette.pattern === 'crystal') {
    for (let i = 0; i < 34; i++) {
      const x = nextRand() * size;
      const y = nextRand() * size;
      const r = 16 + nextRand() * 28;
      const shade = nextRand();

      cCtx.fillStyle = shade > 0.5 ? '#fff8e6' : palette.grainHex;
      cCtx.globalAlpha = 0.14 + nextRand() * 0.16;
      bCtx.fillStyle = shade > 0.5 ? '#c8c8c8' : '#4a4a4a';

      for (const ctx of [cCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r * 0.85, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r * 0.85, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (palette.pattern === 'obsidian_hex') {
    const hexR = 26;
    const dx = hexR * 1.5;
    const dy = hexR * Math.sqrt(3);
    cCtx.lineWidth = 2.6;
    bCtx.lineWidth = 3.2;

    for (let row = -1; row < size / dy + 2; row++) {
      for (let col = -1; col < size / dx + 2; col++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
        cCtx.strokeStyle = '#9966ff';
        cCtx.globalAlpha = 0.55;
        bCtx.strokeStyle = '#202020';

        for (const ctx of [cCtx, bCtx]) {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * (hexR - 2);
            const py = cy + Math.sin(a) * (hexR - 2);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    }
  } else if (palette.pattern === 'oni_fissure') {
    cCtx.lineWidth = 3.4;
    bCtx.lineWidth = 5;

    for (let i = 0; i < 16; i++) {
      let cx = nextRand() * size;
      let cy = nextRand() * size;
      const pts: Array<[number, number]> = [[cx, cy]];
      for (let s = 0; s < 5; s++) {
        cx += (nextRand() - 0.5) * 64;
        cy += (nextRand() - 0.5) * 44;
        pts.push([cx, cy]);
      }
      bCtx.strokeStyle = '#101010';
      cCtx.strokeStyle = '#ff1c42';
      cCtx.globalAlpha = 0.88;
      for (const ctx of [cCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);
        ctx.stroke();
      }
    }
  } else if (palette.pattern === 'cosmic') {
    for (let i = 0; i < 95; i++) {
      const x = nextRand() * size;
      const y = nextRand() * size;
      const r = 1 + nextRand() * 3.2;
      cCtx.fillStyle = i % 3 === 0 ? '#7df9ff' : i % 3 === 1 ? '#ff99ff' : '#ffffff';
      cCtx.globalAlpha = 0.38 + nextRand() * 0.6;
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = '#e0e0e0';
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  cCtx.globalAlpha = bCtx.globalAlpha = 1;

  const configure = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    colorMap: configure(colorCanvas, true),
    bumpMap: configure(bumpCanvas, false),
  };
}

function createClothWeaveTexture(
  baseHex: string,
  accentHex: string,
  seed: number,
  size = 128
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const nextRand = makeRng(seed + 77);
  ctx.fillStyle = accentHex;
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      if (((x + y) / 4) % 2 === 0) {
        ctx.globalAlpha = 0.2 + nextRand() * 0.16;
        ctx.fillRect(x, y, 3, 2);
      }
    }
  }
  // Subtle woodblock sumi-ink cloth crease strokes
  ctx.strokeStyle = '#120d0b';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const x = nextRand() * size;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (nextRand() - 0.5) * 14, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function normalizeTierId(tierId: string): TierId {
  const cleaned = tierId.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (cleaned in TIER_PALETTES) {
    return cleaned as TierId;
  }
  return 'emerald';
}

export function getTierMaterials(tierId: string): TierMaterialSet {
  const resolvedId = normalizeTierId(tierId);
  const palette = TIER_PALETTES[resolvedId];
  const textures: THREE.Texture[] = [];

  const armorBundle = createArmorTextureBundle(palette, 256);
  if (armorBundle) {
    textures.push(armorBundle.colorMap, armorBundle.bumpMap);
  }

  const clothHex = '#' + palette.clothColor.toString(16).padStart(6, '0');
  const clothTex = createClothWeaveTexture(clothHex, palette.clothAccentHex, palette.seed);
  if (clothTex) textures.push(clothTex);

  const primary = new THREE.MeshStandardMaterial({
    color: palette.primaryColor,
    map: armorBundle?.colorMap ?? null,
    bumpMap: armorBundle?.bumpMap ?? null,
    bumpScale: palette.bumpScale,
    roughness: palette.roughness,
    metalness: palette.metalness,
    emissive: palette.armorEmissive,
    emissiveIntensity: palette.armorEmissiveIntensity,
  });

  const secondary = new THREE.MeshStandardMaterial({
    color: palette.secondaryColor,
    bumpMap: armorBundle?.bumpMap ?? null,
    bumpScale: palette.bumpScale * 0.5,
    roughness: Math.max(0.14, palette.roughness - 0.08),
    metalness: Math.min(0.98, palette.metalness + 0.12),
    emissive: palette.armorEmissive,
    emissiveIntensity: palette.armorEmissiveIntensity * 0.5,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: palette.accentColor,
    roughness: 0.2,
    metalness: 0.35,
    emissive: palette.accentEmissive,
    emissiveIntensity: palette.accentEmissiveIntensity,
  });

  const cloth = new THREE.MeshStandardMaterial({
    color: palette.clothColor,
    map: clothTex,
    roughness: 0.86,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  // Silky Ghost of Tsushima / BotW Fresnel rim-glow (hatchStrength: 0.0 -> ZERO black line artifacts!)
  applyOkamiRimHatchShader(primary as unknown as THREE.MeshToonMaterial, {
    rimColor: palette.accentEmissive,
    rimStrength: 0.65,
    hatchStrength: 0.0,
  });
  applyOkamiRimHatchShader(secondary as unknown as THREE.MeshToonMaterial, {
    rimColor: 0xfff0c8,
    rimStrength: 0.55,
    hatchStrength: 0.0,
  });
  applyOkamiRimHatchShader(cloth as unknown as THREE.MeshToonMaterial, {
    rimColor: palette.accentEmissive,
    rimStrength: 0.4,
    hatchStrength: 0.0,
  });

  const blade = new THREE.MeshStandardMaterial({
    color: palette.bladeColor,
    roughness: 0.16,
    metalness: 0.95,
    emissive: palette.bladeEmissive,
    emissiveIntensity: palette.bladeEmissiveIntensity,
  });

  const grip = new THREE.MeshStandardMaterial({
    color: palette.gripColor,
    roughness: 0.84,
    metalness: 0.12,
  });

  const allMaterials: THREE.MeshStandardMaterial[] = [
    primary,
    secondary,
    accent,
    cloth,
    blade,
    grip,
  ];

  return {
    tierId: resolvedId,
    palette,
    primary,
    secondary,
    accent,
    cloth,
    blade,
    grip,
    setWireframe(enabled: boolean) {
      for (const mat of allMaterials) {
        mat.wireframe = enabled;
      }
    },
    dispose() {
      for (const mat of allMaterials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}

export function createMaterialLibrary(): MaterialLibrary {
  const textures: THREE.Texture[] = [];

  const stoneTex = createNoiseTexture('#2b2628', '#141012', 1337);
  if (stoneTex) {
    stoneTex.repeat.set(3, 3);
    textures.push(stoneTex);
  }

  const ironTex = createNoiseTexture('#3a373b', '#1b191c', 4242);
  if (ironTex) {
    ironTex.repeat.set(2, 2);
    textures.push(ironTex);
  }

  const darkStone = new THREE.MeshStandardMaterial({
    color: 0x2a2426,
    map: stoneTex,
    roughness: 0.92,
    metalness: 0.06,
  });

  const carvedStone = new THREE.MeshStandardMaterial({
    color: 0x3b3436,
    map: stoneTex,
    roughness: 0.85,
    metalness: 0.08,
  });

  const forgedIron = new THREE.MeshStandardMaterial({
    color: 0x3b393e,
    map: ironTex,
    roughness: 0.54,
    metalness: 0.82,
  });

  const polishedSteel = new THREE.MeshStandardMaterial({
    color: 0xb7bcc4,
    roughness: 0.24,
    metalness: 0.94,
  });

  const agedBronze = new THREE.MeshStandardMaterial({
    color: 0x9c7244,
    roughness: 0.44,
    metalness: 0.78,
  });

  const crimsonLacquer = new THREE.MeshStandardMaterial({
    color: 0x8f161b,
    roughness: 0.36,
    metalness: 0.22,
  });

  const wornLeather = new THREE.MeshStandardMaterial({
    color: 0x47281c,
    roughness: 0.88,
    metalness: 0.04,
  });

  const emberCore = new THREE.MeshStandardMaterial({
    color: 0x3b120c,
    emissive: 0xff4514,
    emissiveIntensity: 2.2,
    roughness: 0.7,
    metalness: 0.1,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.82,
  });

  const flameInner = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.92,
  });

  const allMaterials: THREE.Material[] = [
    darkStone,
    carvedStone,
    forgedIron,
    polishedSteel,
    agedBronze,
    crimsonLacquer,
    wornLeather,
    emberCore,
    flameOuter,
    flameInner,
  ];

  return {
    darkStone,
    carvedStone,
    forgedIron,
    polishedSteel,
    agedBronze,
    crimsonLacquer,
    wornLeather,
    emberCore,
    flameOuter,
    flameInner,
    setWireframe(enabled: boolean) {
      for (const mat of allMaterials) {
        if ('wireframe' in mat) {
          (mat as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial).wireframe = enabled;
        }
      }
    },
    dispose() {
      for (const mat of allMaterials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
