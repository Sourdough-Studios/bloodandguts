import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const ARENA_COMBAT_RADIUS = 24;
export const ARENA_TERRAIN_RADIUS = 90;
export const GRASS_TUFT_COUNT = 820;
export const WILDFLOWER_COUNT = 160;
export const MOTE_COUNT = 120;

export type ArenaAtmosphere = 'day' | 'sunset' | 'twilight' | 'shadow_king';

export interface GrasslandsArena {
  group: THREE.Group;
  combatRadius: number;
  terrainRadius: number;
  grassTufts: THREE.InstancedMesh;
  wildflowers: THREE.InstancedMesh;
  motes: THREE.InstancedMesh;
  setAtmosphere: (mode: ArenaAtmosphere) => void;
  /** 4-slot radial blast wave impulse bending nearby grass tufts, wildflowers & sakura petals (0 extra draw calls) */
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
 * Generates a 100% seamless tileable sunlit meadow grass texture by wrapping
 * every patch, grass blade stroke, and wildflower across all 9 toroidal tile offsets.
 */
function createSeamlessGrassTexture(size = 512): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = makeRng(202604);

  ctx.fillStyle = '#4c8f38';
  ctx.fillRect(0, 0, size, size);

  const offsets = [-size, 0, size];

  // Seamless mottled meadow patches
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;
    ctx.fillStyle = i % 3 === 0 ? '#5fa843' : i % 3 === 1 ? '#3b782b' : '#6cb848';
    ctx.globalAlpha = 0.13 + rand() * 0.14;
    for (const ox of offsets) {
      for (const oy of offsets) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Seamless grass strokes
  for (let i = 0; i < 2800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 7;
    const lean = (rand() - 0.5) * 4;
    ctx.strokeStyle = i % 4 === 0 ? '#7acc52' : i % 4 === 1 ? '#2e6322' : '#559c3c';
    ctx.globalAlpha = 0.24 + rand() * 0.34;
    ctx.lineWidth = 1.2;
    for (const ox of offsets) {
      for (const oy of offsets) {
        const sx = x + ox;
        const sy = y + oy;
        if (sx < -10 || sx > size + 10 || sy < -10 || sy > size + 10) continue;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + lean, sy - len);
        ctx.stroke();
      }
    }
  }

  // Seamless wildflowers & clover flecks
  for (let i = 0; i < 150; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = i % 5 === 0 ? '#fff2a6' : '#a8e879';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x, y, 2.4, 2.4);
  }

  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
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
    cCtx.fillStyle = grainHex;
    cCtx.globalAlpha = 0.08 + rand() * 0.16;
    cCtx.fillRect(x, 0, w, size);

    bCtx.fillStyle = i % 2 === 0 ? '#9e9e9e' : '#606060';
    bCtx.globalAlpha = 0.22;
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
  cCtx.fillStyle = '#848781';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Granite speckles & subtle moss tint
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    cCtx.fillStyle = i % 11 === 0 ? '#5b754c' : i % 2 === 0 ? '#60635e' : '#a8aba4';
    cCtx.globalAlpha = 0.15 + rand() * 0.22;
    cCtx.fillRect(x, y, r, r);

    bCtx.fillStyle = i % 2 === 0 ? '#484848' : '#b8b8b8';
    bCtx.globalAlpha = 0.25;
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
  if (mode === 'shadow_king') {
    // Moody crimson-violet dusk sky for Shadow King boss fights
    grad.addColorStop(0.0, '#12081c');
    grad.addColorStop(0.3, '#2e102c');
    grad.addColorStop(0.5, '#7a1c2e');
    grad.addColorStop(0.58, '#c93828');
    grad.addColorStop(0.75, '#3b1e24');
    grad.addColorStop(1.0, '#1c0f14');
  } else if (mode === 'sunset') {
    // Warm golden-hour amber-coral sky for Free for All
    grad.addColorStop(0.0, '#3c2b70');
    grad.addColorStop(0.28, '#9c4362');
    grad.addColorStop(0.48, '#e87a48');
    grad.addColorStop(0.58, '#ffd07b');
    grad.addColorStop(0.75, '#7a5338');
    grad.addColorStop(1.0, '#3e2d22');
  } else if (mode === 'twilight') {
    // Deep indigo-violet tournament twilight sky with silver-blue horizon mist
    grad.addColorStop(0.0, '#0c1230');
    grad.addColorStop(0.3, '#1d295c');
    grad.addColorStop(0.5, '#4a3b7a');
    grad.addColorStop(0.58, '#87649c');
    grad.addColorStop(0.75, '#2b314d');
    grad.addColorStop(1.0, '#14182b');
  } else {
    grad.addColorStop(0.0, '#1f64b5');
    grad.addColorStop(0.32, '#4ea3e0');
    grad.addColorStop(0.5, '#bce3f5');
    grad.addColorStop(0.58, '#ffe9b8');
    grad.addColorStop(0.75, '#6b9459');
    grad.addColorStop(1.0, '#3e6132');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSunGlowTexture(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 240, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 240, 175, 0.92)');
  grad.addColorStop(0.62, 'rgba(255, 200, 105, 0.35)');
  grad.addColorStop(1.0, 'rgba(255, 190, 90, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTuftGeometry(): THREE.BufferGeometry {
  // 6 lush, lower, gently arching 2-segment meadow grass blades per tuft
  const positions: number[] = [];
  const colors: number[] = [];
  const baseColor = new THREE.Color(0x2d6423);
  const midColor = new THREE.Color(0x4b9134);
  const tipColor = new THREE.Color(0x88cc4e);

  const bladeCount = 6;
  for (let b = 0; b < bladeCount; b++) {
    const a = (b / bladeCount) * Math.PI * 2 + (b % 2) * 0.25;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    // Perpendicular tangent for blade width
    const tx = -sin;
    const tz = cos;
    const baseOffset = 0.045 + (b % 3) * 0.02;
    const halfW = 0.036;
    const midW = 0.022;
    const hMid = 0.14 + (b % 3) * 0.025;
    const hTip = 0.26 + (b % 3) * 0.045;
    const archMid = 0.065;
    const archTip = 0.165;

    const bx = cos * baseOffset;
    const bz = sin * baseOffset;
    const mx = cos * (baseOffset + archMid);
    const mz = sin * (baseOffset + archMid);
    const ex = cos * (baseOffset + archTip);
    const ez = sin * (baseOffset + archTip);

    // Lower quad (2 triangles)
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

    // Upper tapered tip triangle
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

  // Seamless toroidal soft cloud shadow dappling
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
  // Low-poly 3-blossom meadow wildflower cluster (single draw call via InstancedMesh!)
  const positions: number[] = [];
  const stems: Array<[number, number, number]> = [
    [0, 0.24, 0],
    [0.09, 0.19, 0.06],
    [-0.08, 0.21, -0.05],
  ];
  for (const [bx, bh, bz] of stems) {
    const r = 0.065;
    positions.push(
      bx, bh - 0.015, bz,
      bx + r, bh + 0.015, bz,
      bx, bh + 0.015, bz + r,

      bx, bh - 0.015, bz,
      bx, bh + 0.015, bz + r,
      bx - r, bh + 0.015, bz,

      bx, bh - 0.015, bz,
      bx - r, bh + 0.015, bz,
      bx, bh + 0.015, bz - r,

      bx, bh - 0.015, bz,
      bx, bh + 0.015, bz - r,
      bx + r, bh + 0.015, bz
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createSakuraPetalGeometry(): THREE.BufferGeometry {
  // Soft diamond-tapered cherry blossom petal (replaces rectangular confetti strips)
  const positions = new Float32Array([
    0, 0, -0.05,       // base stem
    0.038, 0.006, 0,   // right lobe
    0, 0.002, 0.055,   // soft tip
    -0.038, 0.006, 0,  // left lobe
  ]);
  const indices = [0, 1, 2, 0, 2, 3];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Multi-ridged vertex-colored mountain cluster geometry (forest base -> blue haze -> warm sunlit ridge).
 */
function createMountainRidgeGeometry(seed: number): THREE.BufferGeometry {
  const rand = makeRng(seed);
  const geo = new THREE.ConeGeometry(1, 1, 9, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const baseCol = new THREE.Color(0x3f6948); // Forest sage base
  const midCol = new THREE.Color(0x52798a); // Misty blue-jade slopes
  const peakCol = new THREE.Color(0xc8d4db); // Warm sunlit hazy ridge
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -0.5 .. +0.5
    const z = pos.getZ(i);
    const hNorm = Math.max(0, Math.min(1, y + 0.5));

    // Organic craggy ridge displacement (keep base anchored cleanly)
    const crag = (1 - Math.abs(hNorm - 0.5) * 1.4) * 0.22;
    const nx = x * (1 + (rand() - 0.5) * crag);
    const nz = z * (1 + (rand() - 0.5) * crag);
    const ny = y + (hNorm > 0.15 && hNorm < 0.95 ? (rand() - 0.5) * 0.08 : 0);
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

function buildToriiGate(
  geometries: THREE.BufferGeometry[],
  crimsonMat: THREE.Material,
  darkWoodMat: THREE.Material,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  ropeMat: THREE.Material,
  paperMat: THREE.Material
): THREE.Group {
  const gate = new THREE.Group();
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  for (const side of [-1, 1]) {
    // Stone plinth (Kamebara) + collar
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.58, 0.65, 10)), stoneMat);
    plinth.position.set(side * 2.55, 0.325, 0);
    gate.add(plinth);

    // Pillar cleanly capped at y = 6.20 right beneath the Shimaki lintel
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 5.9, 10)), crimsonMat);
    pillar.position.set(side * 2.55, 3.25, 0);
    pillar.rotation.z = side * 0.03;
    gate.add(pillar);

    // Kusabi decorative black wedges locking the Nuki tie-beam
    const wedge = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.65, 0.46)), darkWoodMat);
    wedge.position.set(side * 2.52, 5.15, 0);
    gate.add(wedge);
  }

  // Lower tie-beam (Nuki)
  const nuki = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.42, 0.34)), crimsonMat);
  nuki.position.set(0, 5.15, 0);
  gate.add(nuki);

  // Curved Shimaki & upturned Kasagi lintel authored centered at y = 0 so scale.y does not shift height!
  const kasagiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.75, 0.46, 0),
    new THREE.Vector3(-2.8, 0.08, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(2.8, 0.08, 0),
    new THREE.Vector3(4.75, 0.46, 0),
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

  // Central plaque (Gakuzuka) nestled cleanly between Nuki (5.15) and Shimaki (6.24)
  const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.88, 0.26)), darkWoodMat);
  plaque.position.set(0, 5.7, 0);
  gate.add(plaque);

  const plaqueTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.68, 0.3)), goldMat);
  plaqueTrim.position.set(0, 5.7, 0);
  gate.add(plaqueTrim);

  // Sacred Shimenawa rope hanging under Nuki + 3 white Shide paper talismans
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 4.95, 0.16),
    new THREE.Vector3(-1.1, 4.62, 0.18),
    new THREE.Vector3(0, 4.52, 0.18),
    new THREE.Vector3(1.1, 4.62, 0.18),
    new THREE.Vector3(2.35, 4.95, 0.16),
  ]);
  const shimenawa = new THREE.Mesh(
    track(new THREE.TubeGeometry(ropeCurve, 14, 0.085, 6, false)),
    ropeMat
  );
  gate.add(shimenawa);

  for (const sx of [-1.0, 0, 1.0]) {
    const shide = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.44, 0.03)), paperMat);
    shide.position.set(sx, 4.26 + Math.abs(sx) * 0.08, 0.18);
    shide.rotation.z = sx * 0.12;
    gate.add(shide);
  }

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
  glowMat: THREE.Material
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

  // Warm paper-lantern core (emissive only, zero PointLights!)
  const firebox = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 6)), glowMat);
  firebox.position.y = 2.24;
  lantern.add(firebox);

  // 4 carved stone corner window mullions framing the firebox
  const mullionGeo = track(new THREE.BoxGeometry(0.08, 0.6, 0.08));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const mullion = new THREE.Mesh(mullionGeo, stoneMat);
    mullion.position.set(Math.cos(a) * 0.34, 2.24, Math.sin(a) * 0.34);
    lantern.add(mullion);
  }

  const roof = new THREE.Mesh(track(new THREE.ConeGeometry(0.86, 0.52, 6)), stoneMat);
  roof.position.y = 2.76;
  lantern.add(roof);

  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 8, 6)), stoneMat);
  finial.position.y = 3.06;
  lantern.add(finial);

  lantern.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return lantern;
}

function buildSakuraOrPineTree(
  isSakura: boolean,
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

  const trunkH = 3.1 + rand() * 1.3;
  // Tapered organic trunk with root flare
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.42, trunkH, 8)), barkMat);
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.14;
  tree.add(trunk);

  if (isSakura) {
    // 2 angled spreading boughs branching from upper trunk
    const leftBranch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.16, 1.85, 6)), barkMat);
    leftBranch.position.set(-0.72, trunkH * 0.86, 0.25);
    leftBranch.rotation.z = 0.68;
    leftBranch.rotation.x = 0.22;
    tree.add(leftBranch);

    const rightBranch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.15, 1.75, 6)), barkMat);
    rightBranch.position.set(0.75, trunkH * 0.9, -0.22);
    rightBranch.rotation.z = -0.64;
    rightBranch.rotation.x = -0.18;
    tree.add(rightBranch);

    // 5 overlapping varied-pink cherry blossom clusters across the branches
    const canopyClusters: Array<[number, number, number, number, boolean]> = [
      [0.05, trunkH + 0.72, 0.0, 1.65, false],
      [-1.35, trunkH + 0.28, 0.48, 1.32, true],
      [1.38, trunkH + 0.36, -0.4, 1.38, false],
      [-0.45, trunkH + 1.18, -0.55, 1.18, true],
      [0.52, trunkH + 0.85, 0.62, 1.12, true],
    ];
    const puffGeo = track(new THREE.IcosahedronGeometry(1, 1));
    for (const [cx, cy, cz, r, useHighlight] of canopyClusters) {
      const puff = new THREE.Mesh(puffGeo, useHighlight ? foliageHighlightMat : foliageMat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(r * 1.12, r * 0.58, r * 1.05);
      puff.rotation.y = rand() * Math.PI;
      tree.add(puff);
    }
  } else {
    // Tiered Japanese Black Pine with 4 asymmetric sculpted boughs
    const tierGeo = track(new THREE.ConeGeometry(1, 1, 8));
    for (let t = 0; t < 4; t++) {
      const tier = new THREE.Mesh(tierGeo, t % 2 === 0 ? foliageMat : foliageHighlightMat);
      const r = 2.15 - t * 0.38;
      tier.position.set((t % 2 === 0 ? 1 : -1) * 0.12, trunkH - 0.55 + t * 0.95, 0);
      tier.scale.set(r, 1.45, r * 0.94);
      tier.rotation.y = t * 0.85;
      tree.add(tier);
    }
  }

  tree.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return tree;
}

function countMeshes(root: THREE.Object3D): number {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) n++;
  });
  return n;
}

/**
 * Merges static meshes inside `sourceRoot` by (material, castShadow, receiveShadow) bucket
 * into minimal draw calls while preserving exact world transforms and clean GPU disposal.
 */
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
    // Normalize attribute sets across bucket so mergeGeometries never fails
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

  // --- 1. SEAMLESS FLAT VERDANT GRASSLANDS BATTLEGROUND ---
  const grassTex = createSeamlessGrassTexture();
  if (grassTex) textures.push(grassTex);

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: grassTex,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(ARENA_TERRAIN_RADIUS, 64)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'grasslands_ground';
  group.add(ground);

  const dirtRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa6895b,
      roughness: 0.96,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const combatBoundaryRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(ARENA_COMBAT_RADIUS - 0.65, ARENA_COMBAT_RADIUS + 0.35, 64)),
    dirtRingMat
  );
  combatBoundaryRing.rotation.x = -Math.PI / 2;
  combatBoundaryRing.position.y = 0.015;
  combatBoundaryRing.receiveShadow = true;
  group.add(combatBoundaryRing);

  const innerMarkerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd9b36c,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const centerCircle = new THREE.Mesh(trackGeo(new THREE.RingGeometry(5.6, 5.95, 48)), innerMarkerMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.02;
  group.add(centerCircle);

  // Drifting sunlit cloud shadow overlay plane (seamless toroidal UV drift, NormalBlending)
  const cloudShadowTex = createCloudShadowTexture(256);
  if (cloudShadowTex) textures.push(cloudShadowTex);
  const cloudShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: cloudShadowTex,
      color: 0x1c354a,
      transparent: true,
      opacity: 0.13,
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

  // --- 2. INSTANCED SWAYING GRASS TUFTS (castShadow = false for 60 FPS) ---
  const tuftGeo = trackGeo(createGrassTuftGeometry());
  const tuftMat = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    })
  );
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
    const band = i < 420 ? 11 + rand() * 17 : 26 + rand() * 40;
    const x = Math.cos(angle) * band;
    const z = Math.sin(angle) * band;
    const scale = 0.7 + rand() * 0.95;
    const rotY = rand() * Math.PI * 2;

    tuftX[i] = x;
    tuftZ[i] = z;
    tuftScale[i] = scale;
    tuftCos[i] = Math.cos(rotY) * scale;
    tuftSin[i] = Math.sin(rotY) * scale;
    tuftPhase[i] = x * 0.14 + z * 0.11 + rand() * 2.0;

    const o = i * 16;
    matArray[o + 0] = tuftCos[i];
    matArray[o + 1] = 0;
    matArray[o + 2] = -tuftSin[i];
    matArray[o + 3] = 0;
    matArray[o + 4] = 0;
    matArray[o + 5] = scale;
    matArray[o + 6] = 0;
    matArray[o + 7] = 0;
    matArray[o + 8] = tuftSin[i];
    matArray[o + 9] = 0;
    matArray[o + 10] = tuftCos[i];
    matArray[o + 11] = 0;
    matArray[o + 12] = x;
    matArray[o + 13] = 0;
    matArray[o + 14] = z;
    matArray[o + 15] = 1;
  }
  grassTufts.instanceMatrix.needsUpdate = true;
  group.add(grassTufts);

  // --- 2B. INSTANCED PERIMETER WILDFLOWERS (~160 clusters strictly outside r = 12, 1 draw call) ---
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
  const flowerPalette = [0xfffdf2, 0xffe066, 0xffc2d6];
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

    flowerX[i] = x;
    flowerZ[i] = z;
    flowerScale[i] = scale;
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

  // --- 3. TEXTURED TORII GATES, STONE LANTERNS & PERIMETER SAKURA / PINE TREES ---
  const crimsonWood = createWoodLacquerTextures('#b81d18', '#6b0c09', 3101);
  if (crimsonWood) textures.push(crimsonWood.map, crimsonWood.bumpMap);
  const darkWood = createWoodLacquerTextures('#1f1a1c', '#0d0a0b', 3102);
  if (darkWood) textures.push(darkWood.map, darkWood.bumpMap);
  const stoneTex = createWeatheredStoneTextures(3103);
  if (stoneTex) textures.push(stoneTex.map, stoneTex.bumpMap);

  const crimsonLacquerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: crimsonWood?.map ?? null,
      bumpMap: crimsonWood?.bumpMap ?? null,
      bumpScale: 0.03,
      roughness: 0.4,
      metalness: 0.14,
    })
  );
  if (!crimsonWood) crimsonLacquerMat.color.setHex(0xb81d18);

  const blackLacquerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: darkWood?.map ?? null,
      bumpMap: darkWood?.bumpMap ?? null,
      bumpScale: 0.025,
      roughness: 0.46,
      metalness: 0.18,
    })
  );
  if (!darkWood) blackLacquerMat.color.setHex(0x1f1a1c);

  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stoneTex?.map ?? null,
      bumpMap: stoneTex?.bumpMap ?? null,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  if (!stoneTex) stoneMat.color.setHex(0x848781);

  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29e59,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const paperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f5eb,
      roughness: 0.85,
      metalness: 0.0,
    })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffaa33,
      emissiveIntensity: 1.9,
      roughness: 0.35,
      metalness: 0.0,
    })
  );

  // --- 3 & 4. STATIC PERIMETER PROPS (4 Torii Gates, 8 Stone Lanterns, 16 Sakura/Pine Trees, 28 Mountains) ---
  // Built into a temporary hierarchy and merged by (material, castShadow, receiveShadow) for 6x-10x fewer draw calls!
  const staticPropsRoot = new THREE.Group();
  const tempPropGeos: THREE.BufferGeometry[] = [];

  // 4 Torii gates at N, E, S, W
  const toriiRadius = ARENA_COMBAT_RADIUS + 3.8;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const torii = buildToriiGate(
      tempPropGeos,
      crimsonLacquerMat,
      blackLacquerMat,
      stoneMat,
      goldTrimMat,
      ropeMat,
      paperMat
    );
    torii.position.set(Math.sin(a) * toriiRadius, 0, Math.cos(a) * toriiRadius);
    torii.rotation.y = a;
    staticPropsRoot.add(torii);
  }

  // 8 Stone lanterns flanking the perimeter (shared lanternGlowMat retains animated flicker after batching!)
  const lanternRadius = ARENA_COMBAT_RADIUS + 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const lantern = buildStoneLantern(tempPropGeos, stoneMat, lanternGlowMat);
    lantern.position.set(Math.sin(a) * lanternRadius, 0, Math.cos(a) * lanternRadius);
    lantern.rotation.y = a;
    staticPropsRoot.add(lantern);
  }

  // Stylized perimeter Sakura blossom & Japanese Pine trees with textured bark & varied foliage
  const barkTex = createWoodLacquerTextures('#523828', '#2a1a10', 3104);
  if (barkTex) textures.push(barkTex.map, barkTex.bumpMap);
  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: barkTex ? 0xffffff : 0x523828,
      map: barkTex?.map ?? null,
      bumpMap: barkTex?.bumpMap ?? null,
      bumpScale: 0.05,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const sakuraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf49bbf, roughness: 0.82, metalness: 0.02 }));
  const sakuraLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffcde0, roughness: 0.78, metalness: 0.02 }));
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x245632, roughness: 0.88, metalness: 0.02 }));
  const pineLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x316e40, roughness: 0.85, metalness: 0.02 }));

  const treeCount = 16;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2 + 0.18;
    const dist = 33 + (i % 3) * 6.5 + rand() * 4;
    const isSakura = i % 2 === 0;
    const tree = buildSakuraOrPineTree(
      isSakura,
      tempPropGeos,
      barkMat,
      isSakura ? sakuraMat : pineMat,
      isSakura ? sakuraLightMat : pineLightMat,
      rand
    );
    tree.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
    tree.rotation.y = rand() * Math.PI * 2;
    const s = 0.85 + rand() * 0.45;
    tree.scale.setScalar(s);
    staticPropsRoot.add(tree);
  }

  // Multi-ridged vertex-colored misty mountain silhouettes (merged into 1 draw call!)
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

  const peakCount = 28;
  for (let i = 0; i < peakCount; i++) {
    const a = (i / peakCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 76 + rand() * 14;
    const height = 16 + rand() * 24;
    const radius = 14 + rand() * 14;
    const peak = new THREE.Mesh(ridgeGeos[i % ridgeGeos.length], mountainMat);
    peak.position.set(Math.cos(a) * dist, height * 0.44, Math.sin(a) * dist);
    peak.scale.set(radius, height, radius * (0.75 + rand() * 0.45));
    peak.rotation.y = rand() * Math.PI;
    staticPropsRoot.add(peak);
  }

  // Batch all static perimeter props & mountains into minimal merged draw calls and dispose temp source geos!
  batchStaticHierarchy(staticPropsRoot, group, geometries);
  for (const g of tempPropGeos) g.dispose();
  void countMeshes;

  // --- 5. ALL 4 PRE-GENERATED MODE SKY DOMES (day / sunset / twilight / shadow_king — zero runtime allocations) ---
  const daySkyTex = createSkyDomeTexture('day');
  if (daySkyTex) textures.push(daySkyTex);
  const sunsetSkyTex = createSkyDomeTexture('sunset');
  if (sunsetSkyTex) textures.push(sunsetSkyTex);
  const twilightSkyTex = createSkyDomeTexture('twilight');
  if (twilightSkyTex) textures.push(twilightSkyTex);
  const duskSkyTex = createSkyDomeTexture('shadow_king');
  if (duskSkyTex) textures.push(duskSkyTex);

  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: daySkyTex,
      color: daySkyTex ? 0xffffff : 0x87ceeb,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(140, 24, 16)), skyMat);
  skyDome.name = 'sunlit_sky_dome';
  group.add(skyDome);

  const sunGlowTex = createSunGlowTexture();
  if (sunGlowTex) textures.push(sunGlowTex);

  const sunMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunGlowTex,
      color: 0xfff5c0,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sunDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 34)), sunMat);
  sunDisc.position.set(62, 54, -75);
  sunDisc.lookAt(0, 0, 0);
  group.add(sunDisc);

  // --- 6. DRIFTING SAKURA PETALS (tapered petal geometry, castShadow = false, zero allocations) ---
  const moteGeo = trackGeo(createSakuraPetalGeometry());
  const moteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb8d0,
      transparent: true,
      opacity: 0.78,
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

  // 4-slot zero-allocation ring buffer for radial grass & sakura petal blast waves
  const BLAST_SLOTS = 4;
  const blastX = new Float32Array(BLAST_SLOTS);
  const blastZ = new Float32Array(BLAST_SLOTS);
  const blastRadius = new Float32Array(BLAST_SLOTS);
  const blastStrength = new Float32Array(BLAST_SLOTS);
  const blastAge = new Float32Array(BLAST_SLOTS);
  const blastDuration = new Float32Array(BLAST_SLOTS);
  let blastCursor = 0;
  let lanternBaseIntensity = 1.78;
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
    const safeDt = dt !== undefined
      ? Math.max(0.0001, Math.min(dt, 0.1))
      : Math.max(0.0001, Math.min(elapsedSeconds - lastElapsed || 0.016, 0.1));
    lastElapsed = elapsedSeconds;

    let hasActiveBlast = false;
    for (let b = 0; b < BLAST_SLOTS; b++) {
      if (blastDuration[b] > 0) {
        blastAge[b] += safeDt;
        if (blastAge[b] >= blastDuration[b]) {
          blastDuration[b] = 0;
        } else {
          hasActiveBlast = true;
        }
      }
    }

    for (let i = 0; i < GRASS_TUFT_COUNT; i++) {
      const baseSway = Math.sin(elapsedSeconds * 1.9 + tuftPhase[i]) * 0.16 * tuftScale[i];
      let shearX = baseSway;
      let shearZ = baseSway * 0.5;

      if (hasActiveBlast) {
        const gx = tuftX[i];
        const gz = tuftZ[i];
        for (let b = 0; b < BLAST_SLOTS; b++) {
          const dur = blastDuration[b];
          if (dur <= 0) continue;
          const dx = gx - blastX[b];
          const dz = gz - blastZ[b];
          const r = blastRadius[b];
          const distSq = dx * dx + dz * dz;
          if (distSq < r * r && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const env = 1 - blastAge[b] / dur;
            const wave = (1 - dist / r) * env * env * blastStrength[b] * 0.65 * tuftScale[i];
            shearX += (dx / dist) * wave;
            shearZ += (dz / dist) * wave;
          }
        }
      }

      const o = i * 16;
      matArray[o + 4] = shearX;
      matArray[o + 6] = shearZ;
    }
    grassTufts.instanceMatrix.needsUpdate = true;

    // Gentle wind drift on sunlit cloud shadows + warm candle-flicker on stone lanterns (zero PointLights!)
    if (cloudShadowTex) {
      cloudShadowTex.offset.x = (elapsedSeconds * 0.012) % 1;
      cloudShadowTex.offset.y = (elapsedSeconds * 0.007) % 1;
    }
    lanternGlowMat.emissiveIntensity =
      lanternBaseIntensity + Math.sin(elapsedSeconds * 4.3) * 0.2 + Math.sin(elapsedSeconds * 11.7) * 0.08;

    // Wildflower wind sway + radial blast wave bend (zero allocations)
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
      moteArray[o + 0] = c;
      moteArray[o + 1] = s * 0.5;
      moteArray[o + 2] = -s;
      moteArray[o + 3] = 0;
      moteArray[o + 4] = -s * 0.5;
      moteArray[o + 5] = c;
      moteArray[o + 6] = 0;
      moteArray[o + 7] = 0;
      moteArray[o + 8] = s;
      moteArray[o + 9] = 0;
      moteArray[o + 10] = c;
      moteArray[o + 11] = 0;
      moteArray[o + 12] = x;
      moteArray[o + 13] = y;
      moteArray[o + 14] = z;
      moteArray[o + 15] = 1;
    }
    motes.instanceMatrix.needsUpdate = true;
  }

  update(0);

  function setAtmosphere(mode: ArenaAtmosphere): void {
    if (mode === 'shadow_king') {
      skyMat.map = duskSkyTex;
      skyMat.color.setHex(duskSkyTex ? 0xffffff : 0x5c1828);
      skyMat.needsUpdate = true;
      sunMat.color.setHex(0xff3b4a);
      sunDisc.position.set(62, 46, -75);
      sunDisc.lookAt(0, 0, 0);
      groundMat.color.setHex(0x8c7884);
      moteMat.color.setHex(0xff5a6e);
      cloudShadowMat.color.setHex(0x2b0a14);
      cloudShadowMat.opacity = 0.22;
      lanternBaseIntensity = 2.65;
    } else if (mode === 'sunset') {
      skyMat.map = sunsetSkyTex;
      skyMat.color.setHex(sunsetSkyTex ? 0xffffff : 0xe87a48);
      skyMat.needsUpdate = true;
      sunMat.color.setHex(0xffb85c);
      sunDisc.position.set(68, 34, -78);
      sunDisc.lookAt(0, 0, 0);
      groundMat.color.setHex(0xffead4);
      moteMat.color.setHex(0xffcfa8);
      cloudShadowMat.color.setHex(0x4a2430);
      cloudShadowMat.opacity = 0.16;
      lanternBaseIntensity = 2.15;
    } else if (mode === 'twilight') {
      skyMat.map = twilightSkyTex;
      skyMat.color.setHex(twilightSkyTex ? 0xffffff : 0x263268);
      skyMat.needsUpdate = true;
      sunMat.color.setHex(0xe8f2ff);
      sunDisc.position.set(54, 62, -72);
      sunDisc.lookAt(0, 0, 0);
      groundMat.color.setHex(0xc2cce0);
      moteMat.color.setHex(0xdbe8ff);
      cloudShadowMat.color.setHex(0x141a38);
      cloudShadowMat.opacity = 0.19;
      lanternBaseIntensity = 2.85;
    } else {
      skyMat.map = daySkyTex;
      skyMat.color.setHex(daySkyTex ? 0xffffff : 0x87ceeb);
      skyMat.needsUpdate = true;
      sunMat.color.setHex(0xfff5c0);
      sunDisc.position.set(62, 54, -75);
      sunDisc.lookAt(0, 0, 0);
      groundMat.color.setHex(0xffffff);
      moteMat.color.setHex(0xffb8d0);
      cloudShadowMat.color.setHex(0x1c354a);
      cloudShadowMat.opacity = 0.13;
      lanternBaseIntensity = 1.78;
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
    addBlastImpulse,
    update,
    setWireframe(enabled: boolean) {
      for (const mat of materials) {
        if ('wireframe' in mat) {
          (mat as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | THREE.MeshLambertMaterial).wireframe = enabled;
        }
      }
    },
    dispose() {
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
    },
  };
}
