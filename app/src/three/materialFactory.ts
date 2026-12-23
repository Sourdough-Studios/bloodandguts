import * as THREE from 'three';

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

  let s = seed >>> 0;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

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
