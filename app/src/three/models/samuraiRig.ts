import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getTierMaterials, normalizeTierId, type TierId, type TierMaterialSet } from '../materialFactory';
import { createWeaponMesh, normalizeWeaponId, type WeaponId, type WeaponModel } from './weapons3D';

export const SAMURAI_ANIM_STATES = [
  'idle',
  'run',
  'dash',
  'jump',
  'melee_slash',
  'melee_thrust',
  'melee_cleave',
  'ranged_aim',
  'ranged_throw',
  'special_cast',
  'drinking_potion',
  'hit_recoil',
  'ko',
  'victory',
  'guard',
  'parry_flash',
  'riposte',
  'heavy_windup',
  'stagger',
] as const;

export type SamuraiAnimState = (typeof SAMURAI_ANIM_STATES)[number];

export interface SamuraiAnimationInput {
  state: SamuraiAnimState | string;
  /** Optional normalized movement speed (0..1+) for run cadence */
  speed?: number;
  /** Optional explicit normalized progress (0..1) for one-shot attacks/casts */
  progress?: number;
  /** Optional 3-hit combo step (0 = opener, 1 = follow-up, 2 = finisher) */
  comboStep?: 0 | 1 | 2;
  /** Optional special ability ID ('lava_rise' | 'gold_shot' | 'air_burn') */
  specialAbility?: string;
  /** When true, freezes rig skeletal motion in a crisp impact hitstop frame */
  hitstopActive?: boolean;
  /** Optional directional hit recoil side (-1 left, 0 front, +1 right) */
  hitDir?: number;
  /** Lead Gameplay 10x: glowing golden-crimson Zen Overdrive aura & blade glow boost (flowCount >= 5) */
  zenOverdrive?: boolean;
  /** Lead Gameplay 10x: dramatic crimson Last Breath heartbeat pulse ring (hitsRemaining === 1 && alive) */
  lastBreath?: boolean;
  /** Progressive damage ratio (0 = full HP, 1 = KO) driving 3D wounds & labored wounded posture */
  damageRatio?: number;
  /** Deterministic 0..1 per-fighter seed for realistic asymmetric KO collapse variation */
  koVariant?: number;
}

export interface SamuraiPivots {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  weaponMount: THREE.Group;
  /** Alias for capeUpper (preserved for backwards compatibility) */
  cape: THREE.Group;
  capeUpper: THREE.Group;
  capeLower: THREE.Group;
}

export type SamuraiRole = 'player' | 'ally' | 'enemy' | 'boss';

export interface SamuraiRig {
  root: THREE.Group;
  tierId: TierId;
  weaponId: WeaponId;
  secondaryWeaponId: WeaponId | null;
  positionRank: string;
  pivots: SamuraiPivots;
  materials: TierMaterialSet;
  weapon: WeaponModel;
  secondaryWeapon: WeaponModel | null;
  crownGroup: THREE.Group | null;
  creatorCosmicHaloGroup: THREE.Group | null;
  adminWonkGroup: THREE.Group | null;
  auraRing: THREE.Mesh | null;
  roleRing: THREE.Mesh;
  zenAuraRing: THREE.Mesh;
  lastBreathRing: THREE.Mesh;
  stunHaloGroup: THREE.Group;
  upperEyelidLeft: THREE.Group | null;
  upperEyelidRight: THREE.Group | null;
  woundStages: {
    stage1: THREE.Mesh[];
    stage2: THREE.Mesh[];
    stage3: THREE.Mesh[];
  };
  contactShadow: THREE.Mesh;
  overheadGroup: THREE.Group;
  animTime: number;
  stateTime: number;
  currentState: SamuraiAnimState;
  /** Internal zero-allocation spring state for 2-segment cape physics */
  _capeUpperAngle: number;
  _capeUpperVel: number;
  _capeLowerAngle: number;
  _capeLowerVel: number;
  _baseBladeEmissive: number;
  setWeapon: (weaponId: string) => void;
  /** Mounts or clears a secondary back-carried weapon (e.g. 'bow' across Shadow Warlord's back/left shoulder) */
  setSecondaryWeapon: (secondaryWeaponId?: string | null) => void;
  setRoleVisual: (role: SamuraiRole, trimHex?: number) => void;
  setRageMode: (enabled: boolean) => void;
  updateOverheadHp: (hp: number, maxHp: number, visible?: boolean, cameraQuaternion?: THREE.Quaternion) => void;
  setWireframe: (enabled: boolean) => void;
  dispose: () => void;
}

function trackGeo<T extends THREE.BufferGeometry>(list: THREE.BufferGeometry[], geo: T): T {
  list.push(geo);
  return geo;
}

function resolveAnimState(raw: string): SamuraiAnimState {
  const s = raw.trim().toLowerCase();
  if ((SAMURAI_ANIM_STATES as readonly string[]).includes(s)) {
    return s as SamuraiAnimState;
  }
  if (s === 'sprint' || s === 'move' || s === 'walk') return 'run';
  if (s === 'lunge' || s === 'evade' || s === 'dodge') return 'dash';
  if (s === 'slash' || s === 'attack' || s === 'melee') return 'melee_slash';
  if (s === 'thrust' || s === 'stab') return 'melee_thrust';
  if (s === 'cleave' || s === 'heavy') return 'melee_cleave';
  if (s === 'aim' || s === 'shoot' || s === 'ranged') return 'ranged_aim';
  if (s === 'throw' || s === 'toss') return 'ranged_throw';
  if (s === 'cast' || s === 'special') return 'special_cast';
  if (s === 'potion' || s === 'drink') return 'drinking_potion';
  if (s === 'hit' || s === 'hurt' || s === 'recoil') return 'hit_recoil';
  if (s === 'dead' || s === 'death' || s === 'down') return 'ko';
  if (s === 'win' || s === 'celebrate') return 'victory';
  if (s === 'block' || s === 'defend') return 'guard';
  if (s === 'parry' || s === 'deflect') return 'parry_flash';
  if (s === 'counter' || s === 'parry_riposte') return 'riposte';
  if (s === 'windup' || s === 'charge' || s === 'heavy_charge') return 'heavy_windup';
  if (s === 'stun' || s === 'daze' || s === 'guard_broken') return 'stagger';
  return 'idle';
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  const t = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
  return current + (target - current) * t;
}

/**
 * Piecewise 3-phase combat curve (Anticipation -> Whip Snap -> Overshoot Follow-Through).
 * Returns signed swing phase in [-0.35 (coil), +1.08 (overshoot snap), +0.92 (settle)].
 */
function evalThreePhaseSwing(p: number): { swing: number; blend: number } {
  if (p < 0.24) {
    // Phase 1: Coiled Anticipation
    const u = p / 0.24;
    const ease = u * u;
    return { swing: -0.35 * ease, blend: 26 };
  }
  if (p < 0.56) {
    // Phase 2: Whip-Snap Strike (high blend = crisp anime snap!)
    const u = (p - 0.24) / 0.32;
    const snap = 1 - Math.pow(1 - u, 3);
    return { swing: -0.35 + snap * 1.43, blend: 48 };
  }
  // Phase 3: Overshoot Follow-Through settle
  const u = Math.min(1, (p - 0.56) / 0.44);
  const settle = u * (2 - u);
  return { swing: 1.08 - settle * 0.16, blend: 22 };
}

/**
 * Samples the world-space base and tip of the samurai's equipped weapon with ZERO allocations.
 */
export function sampleWeaponBladeWorld(
  rig: SamuraiRig,
  outBase: THREE.Vector3,
  outTip: THREE.Vector3
): void {
  rig.root.updateMatrixWorld(true);
  const tip = rig.weapon.tipOffset;
  outBase.set(tip.x * 0.12, tip.y * 0.14, tip.z * 0.14);
  outTip.set(tip.x, tip.y, tip.z);
  rig.pivots.weaponMount.localToWorld(outBase);
  rig.pivots.weaponMount.localToWorld(outTip);
}

function createContactShadowTexture(size = 64): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0.0, 'rgba(10, 14, 10, 0.82)');
  grad.addColorStop(0.52, 'rgba(10, 14, 10, 0.42)');
  grad.addColorStop(1.0, 'rgba(10, 14, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Merges static child meshes inside a single articulated pivot (preserving child pivots/groups
 * like forearms, shins, capeLower, crownGroup, weaponMount) into 1 mesh per material.
 * Zero black outline hulls — pure painterly metallic-lacquer silhouette with minimal draw calls!
 */
function batchPivotStaticMeshes(
  pivot: THREE.Group,
  trackedGeos: THREE.BufferGeometry[],
  preserveGroups: Set<THREE.Object3D>
): void {
  pivot.updateMatrixWorld(true);
  const invPivotWorld = new THREE.Matrix4().copy(pivot.matrixWorld).invert();
  const relMat = new THREE.Matrix4();

  const toRemove: THREE.Mesh[] = [];
  const buckets = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; hasUv: boolean }>();

  const collect = (node: THREE.Object3D) => {
    for (const child of node.children) {
      if (preserveGroups.has(child)) continue;
      if (child instanceof THREE.Mesh && !Array.isArray(child.material)) {
        const mat = child.material;
        let bucket = buckets.get(mat);
        if (!bucket) {
          bucket = { geos: [], hasUv: false };
          buckets.set(mat, bucket);
        }
        const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
        relMat.multiplyMatrices(invPivotWorld, child.matrixWorld);
        g.applyMatrix4(relMat);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (g.attributes.uv) bucket.hasUv = true;
        bucket.geos.push(g);
        toRemove.push(child);
      } else if (child instanceof THREE.Group) {
        collect(child);
      }
    }
  };

  collect(pivot);

  if (toRemove.length <= buckets.size) {
    for (const b of buckets.values()) {
      for (const g of b.geos) g.dispose();
    }
    return;
  }

  for (const m of toRemove) {
    m.parent?.remove(m);
  }

  for (const [mat, bucket] of buckets.entries()) {
    for (const g of bucket.geos) {
      const count = g.attributes.position.count;
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && bucket.hasUv) continue;
        g.deleteAttribute(attrName);
      }
      if (bucket.hasUv && !g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
    }
    const merged = mergeGeometries(bucket.geos, false);
    for (const g of bucket.geos) g.dispose();
    if (merged) {
      trackedGeos.push(merged);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      pivot.add(mesh);
    }
  }
}

export function createSamuraiRig(
  tierId = 'emerald',
  weaponId = 'sword',
  positionRank = 'normal',
  secondaryWeaponId?: string | null
): SamuraiRig {
  const resolvedTier = normalizeTierId(tierId);
  const resolvedWeapon = normalizeWeaponId(weaponId);
  const resolvedSecondary: WeaponId | null = secondaryWeaponId ? normalizeWeaponId(secondaryWeaponId) : null;
  const normalizedRank = positionRank.trim().toLowerCase();

  const materials = getTierMaterials(resolvedTier);
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const extraTextures: THREE.Texture[] = [];

  // Use DoubleSide directly on primary/secondary so open curved plates (Shikoro/Kusazuri/Sode)
  // batch into the same per-pivot draw call with zero backface culling and zero extra materials!
  materials.primary.side = THREE.DoubleSide;
  materials.secondary.side = THREE.DoubleSide;
  const primaryDouble = materials.primary;
  const secondaryDouble = materials.secondary;

  const root = new THREE.Group();
  root.name = `samurai_${resolvedTier}_${resolvedWeapon}`;

  let statureScale = 1.0;
  if (resolvedTier === 'shadow_king') {
    statureScale = 1.35;
  } else if (normalizedRank === 'admin') {
    statureScale = 1.12;
  } else if (normalizedRank === 'creator' || normalizedRank === 'acer') {
    statureScale = 1.08;
  } else if (normalizedRank === 'god') {
    statureScale = 1.05;
  }
  root.scale.setScalar(statureScale);

  // --- HIPS PIVOT (center of gravity, y = 0.96 so feet rest firmly at y = 0) ---
  const hips = new THREE.Group();
  hips.name = 'pivot_hips';
  hips.position.set(0, 0.96, 0);
  root.add(hips);

  const pelvis = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.21, 0.19, 0.18, 12)),
    materials.cloth
  );
  pelvis.scale.set(1.1, 1, 0.78);
  hips.add(pelvis);

  const obiBelt = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.225, 0.22, 0.095, 14)),
    materials.secondary
  );
  obiBelt.scale.set(1.12, 1, 0.82);
  obiBelt.position.y = 0.055;
  hips.add(obiBelt);

  const beltBuckle = new THREE.Mesh(
    trackGeo(geometries, new THREE.OctahedronGeometry(0.058, 0)),
    materials.accent
  );
  beltBuckle.position.set(0, 0.055, 0.19);
  hips.add(beltBuckle);

  // Curved flared Kusazuri waist armor skirt
  const tassetAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  for (let i = 0; i < 4; i++) {
    const startAngle = tassetAngles[i] - Math.PI * 0.21;
    const tassetShell = new THREE.Mesh(
      trackGeo(
        geometries,
        new THREE.CylinderGeometry(0.21, 0.31, 0.32, 8, 1, true, startAngle, Math.PI * 0.42)
      ),
      primaryDouble
    );
    tassetShell.scale.set(1.12, 1, 0.86);
    tassetShell.position.y = -0.15;
    hips.add(tassetShell);

    const hemTrim = new THREE.Mesh(
      trackGeo(
        geometries,
        new THREE.CylinderGeometry(0.305, 0.32, 0.045, 8, 1, true, startAngle, Math.PI * 0.42)
      ),
      secondaryDouble
    );
    hemTrim.scale.set(1.12, 1, 0.86);
    hemTrim.position.y = -0.31;
    hips.add(hemTrim);
  }

  // --- TORSO PIVOT ---
  const torso = new THREE.Group();
  torso.name = 'pivot_torso';
  torso.position.set(0, 0.1, 0);
  hips.add(torso);

  const lowerDo = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.24, 0.205, 0.18, 12)),
    materials.primary
  );
  lowerDo.scale.set(1.08, 1, 0.76);
  lowerDo.position.y = 0.12;
  torso.add(lowerDo);

  const midDo = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.275, 0.238, 0.2, 12)),
    materials.primary
  );
  midDo.scale.set(1.1, 1, 0.78);
  midDo.position.y = 0.29;
  torso.add(midDo);

  const upperDo = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.285, 0.275, 0.22, 12)),
    materials.primary
  );
  upperDo.scale.set(1.16, 1, 0.8);
  upperDo.position.y = 0.47;
  torso.add(upperDo);

  for (const ribY of [0.21, 0.39]) {
    const rib = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.255, 0.015, 6, 16)),
      materials.secondary
    );
    rib.rotation.x = Math.PI / 2;
    rib.scale.set(1.12, 0.79, 1);
    rib.position.y = ribY;
    torso.add(rib);
  }

  for (const side of [-1, 1]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.16, 0.5, 0.19),
      new THREE.Vector3(side * 0.2, 0.61, 0.05),
      new THREE.Vector3(side * 0.18, 0.56, -0.17),
    ]);
    const strap = new THREE.Mesh(
      trackGeo(geometries, new THREE.TubeGeometry(strapCurve, 10, 0.038, 6, false)),
      materials.secondary
    );
    torso.add(strap);
  }

  const chestCrest = new THREE.Mesh(
    trackGeo(geometries, new THREE.OctahedronGeometry(0.082, 0)),
    materials.accent
  );
  chestCrest.scale.set(1.1, 1.38, 0.42);
  chestCrest.position.set(0, 0.45, 0.22);
  torso.add(chestCrest);

  const collar = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.145, 0.195, 0.11, 12)),
    materials.secondary
  );
  collar.position.y = 0.61;
  torso.add(collar);

  // --- 2-SEGMENT SPRING-DAMPED PLEATED CAPE (capeUpper -> capeLower) ---
  const capeUpper = new THREE.Group();
  capeUpper.name = 'pivot_capeUpper';
  capeUpper.position.set(0, 0.56, -0.2);
  torso.add(capeUpper);

  const upperCapeGeo = trackGeo(geometries, new THREE.PlaneGeometry(0.46, 0.52, 6, 4));
  const uPos = upperCapeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uPos.count; i++) {
    const x = uPos.getX(i);
    const y = uPos.getY(i);
    const v = 0.5 - y / 0.52;
    const u = x / 0.23;
    uPos.setXYZ(
      i,
      x * (1.0 + v * 0.16),
      y - 0.26,
      -v * 0.05 + Math.sin(u * Math.PI * 2.5) * 0.018 * (0.25 + v * 0.75)
    );
  }
  upperCapeGeo.computeVertexNormals();
  capeUpper.add(new THREE.Mesh(upperCapeGeo, materials.cloth));

  const capeLower = new THREE.Group();
  capeLower.name = 'pivot_capeLower';
  capeLower.position.set(0, -0.51, -0.05);
  capeUpper.add(capeLower);

  const lowerCapeGeo = trackGeo(geometries, new THREE.PlaneGeometry(0.54, 0.56, 8, 5));
  const lPos = lowerCapeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    const v = 0.5 - y / 0.56;
    const u = x / 0.27;
    // Asymmetric battle-tattered V-notches along bottom hem for authentic Samurai entropy!
    const notch =
      v > 0.78
        ? (Math.sin(u * 4.7 + 0.6) * 0.055 + (u > 0.2 && u < 0.55 ? 0.085 : 0) + (u < -0.45 ? 0.06 : 0))
        : 0;
    lPos.setXYZ(
      i,
      x * (1.0 + v * 0.2),
      y - 0.28 + notch,
      -v * 0.09 + Math.sin(u * Math.PI * 2.5) * 0.026
    );
  }
  lowerCapeGeo.computeVertexNormals();
  capeLower.add(new THREE.Mesh(lowerCapeGeo, materials.cloth));

  const capeHemTrim = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.58, 0.036, 0.02)),
    materials.secondary
  );
  capeHemTrim.position.set(-0.02, -0.48, -0.075);
  capeHemTrim.rotation.z = 0.04;
  capeLower.add(capeHemTrim);

  // --- HEAD PIVOT ---
  const head = new THREE.Group();
  head.name = 'pivot_head';
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const isHuman = resolvedTier !== 'shadow_king';
  let skinMat: THREE.MeshStandardMaterial | null = null;
  let upperEyelidLeft: THREE.Group | null = null;
  let upperEyelidRight: THREE.Group | null = null;
  if (isHuman) {
    skinMat = new THREE.MeshStandardMaterial({
      color: 0xe4b58e,
      roughness: 0.72,
      metalness: 0.02,
    });
    const eyelidMat = new THREE.MeshStandardMaterial({
      color: 0xd49c76,
      roughness: 0.75,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1e1815,
      roughness: 0.82,
      metalness: 0.04,
    });
    const scleraMat = new THREE.MeshStandardMaterial({
      color: 0xf6f3ec,
      roughness: 0.35,
      metalness: 0.0,
    });
    const irisMat = new THREE.MeshStandardMaterial({
      color: 0x1a1412,
      roughness: 0.25,
      metalness: 0.05,
    });
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xb87a62,
      roughness: 0.78,
      metalness: 0.0,
    });
    extraMaterials.push(skinMat, eyelidMat, hairMat, scleraMat, irisMat, lipMat);

    // Visible human neck rising cleanly from armor collar into jawline
    const neck = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.072, 0.084, 0.13, 10)),
      skinMat
    );
    neck.position.set(0, 0.015, 0.0);
    head.add(neck);

    // Sculpted human cranium + tapered jaw/chin
    const cranium = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.142, 14, 12)),
      skinMat
    );
    cranium.scale.set(0.94, 1.04, 0.98);
    cranium.position.set(0, 0.155, 0.0);
    head.add(cranium);

    const jaw = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.105, 12, 10)),
      skinMat
    );
    jaw.scale.set(0.86, 0.92, 0.92);
    jaw.position.set(0, 0.075, 0.024);
    head.add(jaw);

    // Subtle sculpted human nose
    const nose = new THREE.Mesh(
      trackGeo(geometries, new THREE.ConeGeometry(0.02, 0.048, 6)),
      skinMat
    );
    nose.rotation.x = Math.PI * 0.44;
    nose.position.set(0, 0.112, 0.152);
    head.add(nose);

    // Left & right human ears
    const earGeo = trackGeo(geometries, new THREE.SphereGeometry(0.032, 8, 6));
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.45, 1.05, 0.72);
      ear.position.set(side * 0.142, 0.142, 0.005);
      head.add(ear);
    }

    // Expressive human eyes (proud of cranium surface: crisp white sclera + bold dark irises),
    // sculpted warm-skin lower eyelids, animated upper eyelids with crisp dark lash-line rim, & angled eyebrows
    const scleraGeo = trackGeo(geometries, new THREE.SphereGeometry(0.032, 8, 6));
    const irisGeo = trackGeo(geometries, new THREE.SphereGeometry(0.018, 8, 6));
    const lowerLidGeo = trackGeo(
      geometries,
      new THREE.SphereGeometry(0.0345, 10, 6, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.34)
    );
    const upperLidGeo = trackGeo(
      geometries,
      new THREE.SphereGeometry(0.0355, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.48)
    );
    const lashRimGeo = trackGeo(geometries, new THREE.BoxGeometry(0.072, 0.0075, 0.012));
    const browGeo = trackGeo(geometries, new THREE.BoxGeometry(0.058, 0.015, 0.02));
    for (const side of [-1, 1] as const) {
      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(1.25, 0.78, 0.45);
      sclera.position.set(side * 0.052, 0.142, 0.134);
      sclera.rotation.y = side * 0.16;
      head.add(sclera);

      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.scale.set(1.0, 1.0, 0.55);
      iris.position.set(side * 0.051, 0.142, 0.144);
      head.add(iris);

      // Sculpted lower eyelid rim cradling the bottom edge of the eye
      const lowerLid = new THREE.Mesh(lowerLidGeo, eyelidMat);
      lowerLid.scale.set(1.26, 0.8, 0.54);
      lowerLid.position.set(side * 0.052, 0.141, 0.135);
      lowerLid.rotation.y = side * 0.16;
      head.add(lowerLid);

      // Animated upper eyelid pivot (hooded samurai gaze + natural periodic blink + peaceful close on KO)
      const lidPivot = new THREE.Group();
      lidPivot.name = side === -1 ? 'pivot_upperEyelidLeft' : 'pivot_upperEyelidRight';
      lidPivot.position.set(side * 0.052, 0.142, 0.134);
      lidPivot.rotation.y = side * 0.16;
      lidPivot.rotation.x = -0.32;

      const upperLid = new THREE.Mesh(upperLidGeo, eyelidMat);
      upperLid.scale.set(1.26, 0.84, 0.58);
      lidPivot.add(upperLid);

      const lashRim = new THREE.Mesh(lashRimGeo, hairMat);
      lashRim.position.set(0, 0.002, 0.02);
      lidPivot.add(lashRim);

      head.add(lidPivot);
      if (side === -1) upperEyelidLeft = lidPivot;
      else upperEyelidRight = lidPivot;

      const brow = new THREE.Mesh(browGeo, hairMat);
      brow.position.set(side * 0.054, 0.178, 0.138);
      brow.rotation.z = side * -0.16;
      brow.rotation.y = side * 0.15;
      head.add(brow);
    }

    // Determined human mouth line
    const mouth = new THREE.Mesh(
      trackGeo(geometries, new THREE.BoxGeometry(0.054, 0.012, 0.016)),
      lipMat
    );
    mouth.position.set(0, 0.068, 0.128);
    head.add(mouth);

    // Samurai hair: framing temple sideburns, forehead fringe tucked under upturned brim, and tied back ponytail tuft
    const sideburnGeo = trackGeo(geometries, new THREE.BoxGeometry(0.032, 0.115, 0.055));
    for (const side of [-1, 1] as const) {
      const sideburn = new THREE.Mesh(sideburnGeo, hairMat);
      sideburn.position.set(side * 0.122, 0.146, 0.052);
      sideburn.rotation.z = side * -0.12;
      head.add(sideburn);
    }

    const bangs = new THREE.Mesh(
      trackGeo(geometries, new THREE.BoxGeometry(0.2, 0.028, 0.044)),
      hairMat
    );
    bangs.position.set(0, 0.222, 0.102);
    head.add(bangs);

    const ponytail = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.032, 0.056, 0.19, 8)),
      hairMat
    );
    ponytail.position.set(0, 0.065, -0.185);
    ponytail.rotation.x = 0.42;
    head.add(ponytail);
  } else {
    // Supernatural demonic-masked Shadow King bosses
    const faceCore = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.145, 12, 10)),
      materials.grip
    );
    faceCore.scale.set(0.95, 1.05, 1.0);
    faceCore.position.y = 0.135;
    head.add(faceCore);

    const menpoJaw = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.142, 0.102, 0.11, 8, 1, false, -Math.PI * 0.45, Math.PI * 0.9)),
      materials.primary
    );
    menpoJaw.position.set(0, 0.055, 0.02);
    head.add(menpoJaw);

    const menpoNose = new THREE.Mesh(
      trackGeo(geometries, new THREE.ConeGeometry(0.028, 0.062, 4)),
      materials.secondary
    );
    menpoNose.rotation.x = Math.PI * 0.45;
    menpoNose.position.set(0, 0.095, 0.152);
    head.add(menpoNose);

    const menpoFangs = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.084, 0.013, 5, 10, Math.PI * 0.72)),
      materials.secondary
    );
    menpoFangs.rotation.x = Math.PI / 2;
    menpoFangs.rotation.z = -Math.PI * 0.36;
    menpoFangs.position.set(0, 0.048, 0.085);
    head.add(menpoFangs);

    const eyeGeo = trackGeo(geometries, new THREE.BoxGeometry(0.064, 0.024, 0.032));
    const leftEye = new THREE.Mesh(eyeGeo, materials.accent);
    leftEye.position.set(-0.056, 0.148, 0.138);
    leftEye.rotation.z = -0.18;
    leftEye.rotation.y = -0.18;
    head.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, materials.accent);
    rightEye.position.set(0.056, 0.148, 0.138);
    rightEye.rotation.z = 0.18;
    rightEye.rotation.y = 0.18;
    head.add(rightEye);
  }

  const kabutoDome = new THREE.Mesh(
    trackGeo(geometries, new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    materials.primary
  );
  kabutoDome.position.set(0, isHuman ? 0.205 : 0.17, -0.01);
  head.add(kabutoDome);

  const tehen = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.042, 0.068, 0.052, 10)),
    materials.secondary
  );
  tehen.position.set(0, isHuman ? 0.405 : 0.375, -0.01);
  head.add(tehen);

  const brim = new THREE.Mesh(
    trackGeo(
      geometries,
      new THREE.CylinderGeometry(0.205, 0.255, 0.045, 10, 1, true, -Math.PI * 0.34, Math.PI * 0.68)
    ),
    secondaryDouble
  );
  brim.position.set(0, isHuman ? 0.232 : 0.185, isHuman ? 0.015 : 0.015);
  brim.rotation.x = isHuman ? -0.26 : 0.14;
  head.add(brim);

  for (let i = 0; i < 3; i++) {
    const r = 0.21 + i * 0.038;
    const shikoro = new THREE.Mesh(
      trackGeo(
        geometries,
        new THREE.CylinderGeometry(r - 0.02, r + 0.03, 0.064, 14, 1, true, Math.PI * 0.32, Math.PI * 1.36)
      ),
      i === 2 ? secondaryDouble : primaryDouble
    );
    shikoro.position.set(0, 0.148 - i * 0.056, -0.01);
    head.add(shikoro);
  }

  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, isHuman ? 0.265 : 0.235, 0.17);
  head.add(crestGroup);

  if (resolvedTier === 'shadow_king') {
    const sigil = new THREE.Mesh(
      trackGeo(geometries, new THREE.OctahedronGeometry(0.068, 0)),
      materials.accent
    );
    sigil.position.set(0, 0.04, 0.02);
    crestGroup.add(sigil);

    for (const side of [-1, 1]) {
      const demonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.05, 0.02, 0.0),
        new THREE.Vector3(side * 0.18, 0.12, -0.03),
        new THREE.Vector3(side * 0.28, 0.28, -0.02),
        new THREE.Vector3(side * 0.22, 0.44, 0.05),
      ]);
      const horn = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(demonCurve, 14, 0.028, 7, false)),
        materials.secondary
      );
      crestGroup.add(horn);

      const hornTip = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.028, 0.12, 6)),
        materials.accent
      );
      hornTip.position.set(side * 0.2, 0.48, 0.065);
      hornTip.rotation.z = side * 0.32;
      crestGroup.add(hornTip);
    }
  } else {
    const crestCenter = new THREE.Mesh(
      trackGeo(geometries, new THREE.OctahedronGeometry(0.052, 0)),
      materials.accent
    );
    crestCenter.position.set(0, 0.02, 0.018);
    crestGroup.add(crestCenter);

    for (const side of [-1, 1]) {
      // Bolder sweeping Afro Samurai / Okami Maedate crescent horns
      const crescentCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.02, 0.02, 0.0),
        new THREE.Vector3(side * 0.19, 0.1, 0.02),
        new THREE.Vector3(side * 0.31, 0.27, 0.0),
        new THREE.Vector3(side * 0.26, 0.42, -0.03),
      ]);
      const crescent = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(crescentCurve, 14, 0.023, 6, false)),
        materials.secondary
      );
      crescent.scale.set(1, 1, 0.48);
      crestGroup.add(crescent);
    }
  }

  let crownGroup: THREE.Group | null = null;
  if (resolvedTier === 'golden_crown') {
    crownGroup = new THREE.Group();
    crownGroup.name = 'golden_crown_floating';
    crownGroup.position.set(0, 0.56, -0.01);

    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x8f0c24,
      roughness: 0.78,
      metalness: 0.08,
    });
    extraMaterials.push(velvetMat);

    const velvetCap = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      velvetMat
    );
    velvetCap.position.y = 0.01;
    crownGroup.add(velvetCap);

    const circlet = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.178, 0.165, 0.075, 18, 1, true)),
      secondaryDouble
    );
    circlet.position.y = 0.02;
    crownGroup.add(circlet);

    const band = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.172, 0.028, 8, 18)),
      materials.primary
    );
    band.rotation.x = Math.PI / 2;
    crownGroup.add(band);

    const spireCount = 6;
    for (let i = 0; i < spireCount; i++) {
      const a = (i / spireCount) * Math.PI * 2;
      const spire = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.036, 0.145, 4)),
        materials.primary
      );
      spire.position.set(Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17);
      crownGroup.add(spire);

      const jewel = new THREE.Mesh(
        trackGeo(geometries, new THREE.OctahedronGeometry(0.024, 0)),
        materials.accent
      );
      jewel.position.set(Math.cos(a) * 0.17, 0.18, Math.sin(a) * 0.17);
      crownGroup.add(jewel);
    }

    head.add(crownGroup);
  }

  // --- ACER (CREATOR) FLOATING COSMIC HALO (frames Golden Crown at y=0.64 with zero clipping, 0 PointLights) ---
  let creatorCosmicHaloGroup: THREE.Group | null = null;
  if (normalizedRank === 'creator' || normalizedRank === 'acer') {
    creatorCosmicHaloGroup = new THREE.Group();
    creatorCosmicHaloGroup.name = 'creator_cosmic_halo';
    creatorCosmicHaloGroup.position.set(0, 0.64, -0.01);

    const primaryHaloMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerGoldHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    extraMaterials.push(primaryHaloMat, outerGoldHaloMat);

    const primaryHalo = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.34, 0.024, 8, 32)),
      primaryHaloMat
    );
    primaryHalo.rotation.set(Math.PI / 2 + 0.22, 0, 0.14);
    primaryHalo.castShadow = false;
    primaryHalo.receiveShadow = false;
    creatorCosmicHaloGroup.add(primaryHalo);

    const outerGoldHalo = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.42, 0.011, 8, 32)),
      outerGoldHaloMat
    );
    outerGoldHalo.rotation.set(Math.PI / 2 - 0.24, 0, -0.18);
    outerGoldHalo.castShadow = false;
    outerGoldHalo.receiveShadow = false;
    creatorCosmicHaloGroup.add(outerGoldHalo);

    const cosmicPrismColors = [0xffd700, 0x38bdf8, 0xe879f9];
    const cosmicPrismGeo = trackGeo(geometries, new THREE.OctahedronGeometry(0.078, 0));
    cosmicPrismGeo.scale(0.85, 1.4, 0.85);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const pMat = new THREE.MeshStandardMaterial({
        color: cosmicPrismColors[i],
        emissive: cosmicPrismColors[i],
        emissiveIntensity: 2.2,
        metalness: 0.72,
        roughness: 0.16,
      });
      extraMaterials.push(pMat);
      const prism = new THREE.Mesh(cosmicPrismGeo, pMat);
      prism.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
      prism.rotation.set(0.35 * (i + 1), a, -0.25 * (i + 1));
      prism.castShadow = false;
      prism.receiveShadow = false;
      creatorCosmicHaloGroup.add(prism);
    }

    head.add(creatorCosmicHaloGroup);
  }

  // --- PETER (ADMIN) 3.5x WONKY COSMIC HALO & 3 TILTED ORBITING PRISMS (0 PointLights, 0 black hulls) ---
  let adminWonkGroup: THREE.Group | null = null;
  if (normalizedRank === 'admin') {
    adminWonkGroup = new THREE.Group();
    adminWonkGroup.name = 'admin_wonky_cosmic_halo';
    adminWonkGroup.position.set(0, 0.58, -0.01);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    extraMaterials.push(haloMat);

    const haloRing = new THREE.Mesh(
      trackGeo(geometries, new THREE.TorusGeometry(0.28, 0.024, 8, 28)),
      haloMat
    );
    haloRing.rotation.set(Math.PI / 2 + 0.24, 0, 0.18);
    haloRing.castShadow = false;
    haloRing.receiveShadow = false;
    adminWonkGroup.add(haloRing);

    const prismColors = [0x67e8f9, 0xf472b6, 0xffd700];
    const prismGeo = trackGeo(geometries, new THREE.OctahedronGeometry(0.088, 0));
    prismGeo.scale(0.85, 1.45, 0.85);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const pMat = new THREE.MeshStandardMaterial({
        color: prismColors[i],
        emissive: prismColors[i],
        emissiveIntensity: 2.2,
        metalness: 0.7,
        roughness: 0.18,
      });
      extraMaterials.push(pMat);
      const prism = new THREE.Mesh(prismGeo, pMat);
      prism.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
      prism.rotation.set(0.45 * (i + 1), a, -0.35 * (i + 1));
      prism.castShadow = false;
      prism.receiveShadow = false;
      adminWonkGroup.add(prism);
    }

    head.add(adminWonkGroup);
  }

  // --- ARTICULATED ARMS WITH ELBOW FOREARM PIVOTS (0 extra draw calls!) ---
  function buildArm(side: -1 | 1): { armPivot: THREE.Group; forearmPivot: THREE.Group } {
    const armPivot = new THREE.Group();
    armPivot.name = side === -1 ? 'pivot_leftArm' : 'pivot_rightArm';
    armPivot.position.set(side * 0.38, 0.52, 0);
    torso.add(armPivot);

    for (let i = 0; i < 3; i++) {
      const sodeArc = new THREE.Mesh(
        trackGeo(
          geometries,
          new THREE.CylinderGeometry(
            0.135 + i * 0.012,
            0.15 + i * 0.012,
            0.115,
            8,
            1,
            true,
            side === 1 ? Math.PI * 0.15 : Math.PI * 1.15,
            Math.PI * 0.7
          )
        ),
        i === 1 ? secondaryDouble : primaryDouble
      );
      sodeArc.position.set(side * 0.01, 0.045 - i * 0.095, 0);
      sodeArc.rotation.z = side * (0.14 + i * 0.04);
      armPivot.add(sodeArc);
    }

    const upperArm = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.082, 0.072, 0.27, 10)),
      materials.cloth
    );
    upperArm.position.y = -0.14;
    armPivot.add(upperArm);

    // Articulated Elbow Pivot at y = -0.27
    const forearmPivot = new THREE.Group();
    forearmPivot.name = side === -1 ? 'pivot_leftForearm' : 'pivot_rightForearm';
    forearmPivot.position.set(0, -0.27, 0);
    armPivot.add(forearmPivot);

    const elbowCap = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.074, 8, 6)),
      materials.secondary
    );
    elbowCap.position.set(0, 0, -0.015);
    forearmPivot.add(elbowCap);

    const forearm = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.076, 0.064, 0.27, 10)),
      materials.primary
    );
    forearm.position.set(0, -0.125, 0.018);
    forearmPivot.add(forearm);

    const wristGuard = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.072, 0.072, 0.052, 10)),
      materials.secondary
    );
    wristGuard.position.set(0, -0.235, 0.025);
    forearmPivot.add(wristGuard);

    if (skinMat) {
      // Warm sculpted human hand (palm + curled finger grip + opposing thumb) emerging from Kote bracer
      const palm = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.076, 0.08, 0.046)),
        skinMat
      );
      palm.position.set(0, -0.295, 0.034);
      forearmPivot.add(palm);

      const fingers = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.03, 0.028, 0.074, 8)),
        skinMat
      );
      fingers.rotation.z = Math.PI / 2;
      fingers.position.set(0, -0.334, 0.046);
      forearmPivot.add(fingers);

      const thumb = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.017, 0.019, 0.05, 6)),
        skinMat
      );
      thumb.position.set(-side * 0.04, -0.296, 0.054);
      thumb.rotation.z = side * 0.55;
      thumb.rotation.x = 0.38;
      forearmPivot.add(thumb);

      const tekkoPlate = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.048, 0.052, 0.062, 6)),
        materials.primary
      );
      tekkoPlate.scale.set(1.0, 1, 0.42);
      tekkoPlate.position.set(side * 0.022, -0.286, 0.014);
      forearmPivot.add(tekkoPlate);
    } else {
      const hand = new THREE.Mesh(
        trackGeo(geometries, new THREE.DodecahedronGeometry(0.06, 0)),
        materials.grip
      );
      hand.position.set(0, -0.295, 0.032);
      forearmPivot.add(hand);

      const tekkoPlate = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.052, 0.056, 0.068, 6)),
        materials.primary
      );
      tekkoPlate.scale.set(1.1, 1, 0.5);
      tekkoPlate.position.set(side * 0.025, -0.29, 0.042);
      forearmPivot.add(tekkoPlate);
    }

    return { armPivot, forearmPivot };
  }

  const { armPivot: leftArm, forearmPivot: leftForearm } = buildArm(-1);
  const { armPivot: rightArm, forearmPivot: rightForearm } = buildArm(1);

  // Weapon mount attached to right forearm wrist/hand
  const weaponMount = new THREE.Group();
  weaponMount.name = 'pivot_weaponMount';
  weaponMount.position.set(0.03, -0.305, 0.052);
  rightForearm.add(weaponMount);

  let weapon = createWeaponMesh(resolvedWeapon, resolvedTier, materials);
  weaponMount.rotation.copy(weapon.gripEuler);
  weaponMount.add(weapon.group);

  // Back/left-shoulder mount for dual-armed bosses (e.g., Shadow Warlord carrying Yumi Bow on back + Katana in hand)
  const backWeaponMount = new THREE.Group();
  backWeaponMount.name = 'pivot_backWeaponMount';
  backWeaponMount.position.set(-0.15, 0.34, -0.27);
  backWeaponMount.rotation.set(0.16, Math.PI * 0.52, -0.64);
  torso.add(backWeaponMount);

  let secondaryWeapon: WeaponModel | null = null;
  if (resolvedSecondary) {
    secondaryWeapon = createWeaponMesh(resolvedSecondary, resolvedTier, materials);
    backWeaponMount.add(secondaryWeapon.group);
  }

  // --- ARTICULATED LEGS WITH KNEE SHIN PIVOTS (0 extra draw calls!) ---
  function buildLeg(side: -1 | 1): { legPivot: THREE.Group; shinPivot: THREE.Group } {
    const legPivot = new THREE.Group();
    legPivot.name = side === -1 ? 'pivot_leftLeg' : 'pivot_rightLeg';
    legPivot.position.set(side * 0.15, -0.06, 0);
    hips.add(legPivot);

    const thigh = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.118, 0.096, 0.4, 10)),
      materials.cloth
    );
    thigh.position.y = -0.2;
    legPivot.add(thigh);

    // Articulated Knee Pivot at y = -0.40
    const shinPivot = new THREE.Group();
    shinPivot.name = side === -1 ? 'pivot_leftShin' : 'pivot_rightShin';
    shinPivot.position.set(0, -0.4, 0);
    legPivot.add(shinPivot);

    const kneeGuard = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.088, 8, 6)),
      materials.secondary
    );
    kneeGuard.scale.set(0.95, 1.15, 0.85);
    kneeGuard.position.set(0, 0, 0.045);
    shinPivot.add(kneeGuard);

    const shin = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.09, 0.074, 0.4, 10)),
      materials.primary
    );
    shin.position.y = -0.22;
    shinPivot.add(shin);

    const bootHeel = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.068, 0.072, 0.1, 8)),
      materials.grip
    );
    bootHeel.position.set(0, -0.45, 0.0);
    shinPivot.add(bootHeel);

    const bootToe = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.072, 8, 6)),
      materials.primary
    );
    bootToe.scale.set(0.95, 0.72, 1.45);
    bootToe.position.set(0, -0.45, 0.085);
    shinPivot.add(bootToe);

    return { legPivot, shinPivot };
  }

  const { legPivot: leftLeg, shinPivot: leftShin } = buildLeg(-1);
  const { legPivot: rightLeg, shinPivot: rightShin } = buildLeg(1);

  // Batch static meshes inside each articulated pivot (zero black outline hulls -> <= 42 meshes!)
  const preservePivots = new Set<THREE.Object3D>([
    hips, torso, head, leftArm, rightArm, leftForearm, rightForearm,
    leftLeg, rightLeg, leftShin, rightShin, weaponMount, backWeaponMount, capeUpper, capeLower,
  ]);
  if (crownGroup) preservePivots.add(crownGroup);
  if (creatorCosmicHaloGroup) preservePivots.add(creatorCosmicHaloGroup);
  if (adminWonkGroup) preservePivots.add(adminWonkGroup);
  if (upperEyelidLeft) preservePivots.add(upperEyelidLeft);
  if (upperEyelidRight) preservePivots.add(upperEyelidRight);

  const pivotsToBatch = [
    hips, torso, head, leftArm, leftForearm, rightArm, rightForearm,
    leftLeg, leftShin, rightLeg, rightShin, capeUpper, capeLower, weapon.group,
  ];
  if (secondaryWeapon) pivotsToBatch.push(secondaryWeapon.group);
  if (crownGroup) pivotsToBatch.push(crownGroup);
  for (const pv of pivotsToBatch) {
    batchPivotStaticMeshes(pv, geometries, preservePivots);
  }

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // --- PROGRESSIVE ON-BODY 3D WOUNDS (built post-batching so stages toggle cleanly, 0 z-fighting, 0 PointLights) ---
  const woundCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x6e0812,
    roughness: 0.26,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const woundDarkMat = new THREE.MeshStandardMaterial({
    color: 0x3f0409,
    roughness: 0.32,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const woundScuffMat = new THREE.MeshStandardMaterial({
    color: 0xb8bec6,
    roughness: 0.35,
    metalness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  extraMaterials.push(woundCrimsonMat, woundDarkMat, woundScuffMat);

  const stage1Wounds: THREE.Mesh[] = [];
  const stage2Wounds: THREE.Mesh[] = [];
  const stage3Wounds: THREE.Mesh[] = [];

  const registerWound = (list: THREE.Mesh[], parent: THREE.Object3D, mesh: THREE.Mesh): void => {
    mesh.visible = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    list.push(mesh);
  };

  // Stage 1 (damageRatio > 0.20): diagonal chestplate slash scar + scuffed steel line
  const chestSlash1 = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.32, 0.028, 0.018)),
    woundCrimsonMat
  );
  chestSlash1.position.set(0.02, 0.34, 0.218);
  chestSlash1.rotation.z = -0.58;
  registerWound(stage1Wounds, torso, chestSlash1);

  const chestScuff = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.34, 0.012, 0.014)),
    woundScuffMat
  );
  chestScuff.position.set(0.026, 0.356, 0.221);
  chestScuff.rotation.z = -0.58;
  registerWound(stage1Wounds, torso, chestScuff);

  // Stage 2 (damageRatio > 0.50): cross-slash on chest + arm crimson streaks + human cheek/brow cut
  const chestSlash2 = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.28, 0.026, 0.018)),
    woundDarkMat
  );
  chestSlash2.position.set(-0.02, 0.32, 0.221);
  chestSlash2.rotation.z = 0.52;
  registerWound(stage2Wounds, torso, chestSlash2);

  const armWoundGeo = trackGeo(geometries, new THREE.BoxGeometry(0.09, 0.022, 0.016));
  const leftArmWound = new THREE.Mesh(armWoundGeo, woundCrimsonMat);
  leftArmWound.position.set(-0.015, -0.09, 0.096);
  leftArmWound.rotation.z = 0.45;
  registerWound(stage2Wounds, leftArm, leftArmWound);

  const rightArmWound = new THREE.Mesh(armWoundGeo, woundCrimsonMat);
  rightArmWound.position.set(0.015, -0.11, 0.096);
  rightArmWound.rotation.z = -0.52;
  registerWound(stage2Wounds, rightArm, rightArmWound);

  if (isHuman) {
    const cheekCut = new THREE.Mesh(
      trackGeo(geometries, new THREE.BoxGeometry(0.048, 0.01, 0.01)),
      woundCrimsonMat
    );
    cheekCut.position.set(0.068, 0.114, 0.132);
    cheekCut.rotation.set(0, 0.32, -0.42);
    registerWound(stage2Wounds, head, cheekCut);
  }

  // Stage 3 (damageRatio > 0.78 or KO): mortal chest seepage stain + lower tasset & cape hem crimson stains
  const chestSeepGeo = trackGeo(geometries, new THREE.SphereGeometry(0.11, 10, 8));
  chestSeepGeo.scale(1.22, 1.32, 0.18);
  const chestSeep = new THREE.Mesh(chestSeepGeo, woundDarkMat);
  chestSeep.position.set(0.01, 0.27, 0.214);
  registerWound(stage3Wounds, torso, chestSeep);

  const tassetStain = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.24, 0.11, 0.02)),
    woundDarkMat
  );
  tassetStain.position.set(-0.04, -0.055, 0.218);
  tassetStain.rotation.z = 0.14;
  registerWound(stage3Wounds, hips, tassetStain);

  const capeStain = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.46, 0.13, 0.024)),
    woundDarkMat
  );
  capeStain.position.set(0.01, -0.41, -0.078);
  registerWound(stage3Wounds, capeLower, capeStain);

  const woundStages = {
    stage1: stage1Wounds,
    stage2: stage2Wounds,
    stage3: stage3Wounds,
  };

  // --- GROUND AURA / ROLE RING ---
  const isEliteAura =
    resolvedTier === 'golden_crown' ||
    resolvedTier === 'shadow_king' ||
    resolvedTier === 'god' ||
    resolvedTier === 'infinite' ||
    normalizedRank === 'creator' ||
    normalizedRank === 'acer' ||
    normalizedRank === 'god';

  const auraMat = new THREE.MeshBasicMaterial({
    color: materials.palette.accentEmissive,
    transparent: true,
    opacity: resolvedTier === 'shadow_king' ? 0.72 : isEliteAura ? 0.46 : 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  extraMaterials.push(auraMat);

  let auraRing: THREE.Mesh | null = null;
  if (isEliteAura) {
    auraRing = new THREE.Mesh(
      trackGeo(geometries, new THREE.RingGeometry(0.58, 0.78, 28)),
      auraMat
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.03;
    auraRing.castShadow = false;
    auraRing.receiveShadow = false;
    root.add(auraRing);

    if (resolvedTier === 'shadow_king') {
      const bossOuterMat = new THREE.MeshBasicMaterial({
        color: 0xff143b,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      extraMaterials.push(bossOuterMat);
      const bossOuterRing = new THREE.Mesh(
        trackGeo(geometries, new THREE.RingGeometry(0.95, 1.18, 28)),
        bossOuterMat
      );
      bossOuterRing.rotation.x = -Math.PI / 2;
      bossOuterRing.position.y = 0.025;
      bossOuterRing.castShadow = false;
      bossOuterRing.receiveShadow = false;
      root.add(bossOuterRing);
    }
  }

  // Soft radial alpha-blended contact shadow disc (scales dynamically with hipsY during jumps/airborne KO)
  const contactShadowTex = createContactShadowTexture(64);
  if (contactShadowTex) extraTextures.push(contactShadowTex);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    color: contactShadowTex ? 0xffffff : 0x0b100b,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  extraMaterials.push(contactShadowMat);
  const contactShadow = new THREE.Mesh(
    trackGeo(geometries, new THREE.CircleGeometry(0.68, 20)),
    contactShadowMat
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;
  contactShadow.name = 'samurai_contact_shadow';
  root.add(contactShadow);

  const roleRingMat = new THREE.MeshBasicMaterial({
    color: 0x38f29b,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  extraMaterials.push(roleRingMat);
  const roleRing = new THREE.Mesh(
    trackGeo(geometries, new THREE.RingGeometry(0.52, 0.64, 24)),
    roleRingMat
  );
  roleRing.rotation.x = -Math.PI / 2;
  roleRing.position.y = 0.022;
  roleRing.castShadow = false;
  roleRing.receiveShadow = false;
  root.add(roleRing);

  // --- ZEN OVERDRIVE GOLDEN-CRIMSON AURA RING (visible ONLY when zenOverdrive === true, 0 PointLights) ---
  const zenAuraMat = new THREE.MeshBasicMaterial({
    color: 0xffb830,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  extraMaterials.push(zenAuraMat);
  const zenAuraRing = new THREE.Mesh(
    trackGeo(geometries, new THREE.RingGeometry(0.68, 0.96, 28)),
    zenAuraMat
  );
  zenAuraRing.rotation.x = -Math.PI / 2;
  zenAuraRing.position.y = 0.036;
  zenAuraRing.visible = false;
  zenAuraRing.castShadow = false;
  zenAuraRing.receiveShadow = false;
  zenAuraRing.name = 'zen_overdrive_ring';
  root.add(zenAuraRing);

  // --- LAST BREATH DRAMATIC CRIMSON HEARTBEAT PULSE RING (visible ONLY when hitsRemaining === 1 && alive) ---
  const lastBreathMat = new THREE.MeshBasicMaterial({
    color: 0xff143b,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  extraMaterials.push(lastBreathMat);
  const lastBreathRing = new THREE.Mesh(
    trackGeo(geometries, new THREE.RingGeometry(0.56, 0.84, 28)),
    lastBreathMat
  );
  lastBreathRing.rotation.x = -Math.PI / 2;
  lastBreathRing.position.y = 0.032;
  lastBreathRing.visible = false;
  lastBreathRing.castShadow = false;
  lastBreathRing.receiveShadow = false;
  lastBreathRing.name = 'last_breath_ring';
  root.add(lastBreathRing);

  // --- 3D ORBITING GOLDEN STUN/STAGGER HALO (visible ONLY during 'stagger', 1 merged mesh, 0 PointLights) ---
  const stunHaloGroup = new THREE.Group();
  stunHaloGroup.name = 'stun_stagger_halo';
  stunHaloGroup.position.set(0, 2.25, 0);
  stunHaloGroup.visible = false;

  const stunHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffe047,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  extraMaterials.push(stunHaloMat);

  const stunRingRaw = new THREE.TorusGeometry(0.42, 0.022, 6, 24);
  stunRingRaw.rotateX(Math.PI / 2);
  const stunParts: THREE.BufferGeometry[] = [stunRingRaw.index ? stunRingRaw.toNonIndexed() : stunRingRaw.clone()];
  stunRingRaw.dispose();
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * Math.PI * 2;
    const starRaw = new THREE.OctahedronGeometry(0.11, 0);
    starRaw.scale(1.15, 0.72, 1.15);
    starRaw.translate(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    stunParts.push(starRaw.index ? starRaw.toNonIndexed() : starRaw.clone());
    starRaw.dispose();
  }
  const mergedStunGeo = mergeGeometries(stunParts, false);
  for (const part of stunParts) part.dispose();
  if (mergedStunGeo) {
    trackGeo(geometries, mergedStunGeo);
    const stunHaloMesh = new THREE.Mesh(mergedStunGeo, stunHaloMat);
    stunHaloMesh.castShadow = false;
    stunHaloMesh.receiveShadow = false;
    stunHaloGroup.add(stunHaloMesh);
  }
  root.add(stunHaloGroup);

  const overheadGroup = new THREE.Group();
  overheadGroup.name = 'overhead_hp_bar';
  overheadGroup.position.set(0, 2.38, 0);
  overheadGroup.visible = false;
  root.add(overheadGroup);

  const hpBgMat = new THREE.MeshBasicMaterial({
    color: 0x0b0c10,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hpFillMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  extraMaterials.push(hpBgMat, hpFillMat);

  const hpBgMesh = new THREE.Mesh(trackGeo(geometries, new THREE.PlaneGeometry(1.16, 0.16)), hpBgMat);
  hpBgMesh.castShadow = false;
  hpBgMesh.receiveShadow = false;
  hpBgMesh.renderOrder = 10;
  overheadGroup.add(hpBgMesh);

  const hpFillMesh = new THREE.Mesh(trackGeo(geometries, new THREE.PlaneGeometry(1.08, 0.1)), hpFillMat);
  hpFillMesh.position.z = 0.025;
  hpFillMesh.castShadow = false;
  hpFillMesh.receiveShadow = false;
  hpFillMesh.renderOrder = 11;
  overheadGroup.add(hpFillMesh);

  let isRageMode = false;
  const baseAccentIntensity = materials.accent.emissiveIntensity;
  const basePrimaryIntensity = materials.primary.emissiveIntensity;
  const baseBladeEmissive = materials.blade.emissiveIntensity;

  const rig: SamuraiRig = {
    root,
    tierId: resolvedTier,
    weaponId: resolvedWeapon,
    secondaryWeaponId: resolvedSecondary,
    positionRank: normalizedRank,
    pivots: {
      hips,
      torso,
      head,
      leftArm,
      rightArm,
      leftForearm,
      rightForearm,
      leftLeg,
      rightLeg,
      leftShin,
      rightShin,
      weaponMount,
      cape: capeUpper,
      capeUpper,
      capeLower,
    },
    materials,
    weapon,
    secondaryWeapon,
    crownGroup,
    creatorCosmicHaloGroup,
    adminWonkGroup,
    auraRing,
    roleRing,
    zenAuraRing,
    lastBreathRing,
    stunHaloGroup,
    upperEyelidLeft,
    upperEyelidRight,
    woundStages,
    contactShadow,
    overheadGroup,
    animTime: 0,
    stateTime: 0,
    currentState: 'idle',
    _capeUpperAngle: 0.14,
    _capeUpperVel: 0,
    _capeLowerAngle: 0.08,
    _capeLowerVel: 0,
    _baseBladeEmissive: baseBladeEmissive,
    setWeapon(nextWeaponId: string) {
      const normalized = normalizeWeaponId(nextWeaponId);
      if (normalized === rig.weaponId) return;
      weaponMount.remove(rig.weapon.group);
      rig.weapon.dispose();
      weapon = createWeaponMesh(normalized, resolvedTier, materials);
      batchPivotStaticMeshes(weapon.group, geometries, preservePivots);
      rig.weapon = weapon;
      rig.weaponId = normalized;
      weaponMount.rotation.copy(weapon.gripEuler);
      weaponMount.add(weapon.group);
    },
    setSecondaryWeapon(nextSecondaryId?: string | null) {
      const normalized: WeaponId | null = nextSecondaryId ? normalizeWeaponId(nextSecondaryId) : null;
      if (normalized === rig.secondaryWeaponId) return;
      if (rig.secondaryWeapon) {
        backWeaponMount.remove(rig.secondaryWeapon.group);
        rig.secondaryWeapon.dispose();
        rig.secondaryWeapon = null;
      }
      rig.secondaryWeaponId = normalized;
      if (normalized) {
        const nextSec = createWeaponMesh(normalized, resolvedTier, materials);
        batchPivotStaticMeshes(nextSec.group, geometries, preservePivots);
        nextSec.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        rig.secondaryWeapon = nextSec;
        backWeaponMount.add(nextSec.group);
      }
    },
    setRoleVisual(role: SamuraiRole, trimHex?: number) {
      if (role === 'player') {
        roleRingMat.color.setHex(0x34f59a);
        roleRingMat.opacity = 0.62;
        hpFillMat.color.setHex(0x34d399);
      } else if (role === 'ally') {
        roleRingMat.color.setHex(0x38d9ff);
        roleRingMat.opacity = 0.72;
        hpFillMat.color.setHex(0x38bdf8);
      } else if (role === 'boss') {
        roleRingMat.color.setHex(0xff1c42);
        roleRingMat.opacity = 0.78;
        hpFillMat.color.setHex(0xff2949);
      } else {
        const contrastHex = trimHex ?? 0xff5a36;
        roleRingMat.color.setHex(contrastHex);
        roleRingMat.opacity = 0.62;
        hpFillMat.color.setHex(0xf97316);
        if (trimHex !== undefined) {
          materials.secondary.color.setHex(trimHex);
          secondaryDouble.color.setHex(trimHex);
          materials.cloth.color.setHex(trimHex).multiplyScalar(0.45);
        }
      }
    },
    setRageMode(enabled: boolean) {
      if (isRageMode === enabled) return;
      isRageMode = enabled;
      if (enabled) {
        materials.accent.emissiveIntensity = Math.max(3.8, baseAccentIntensity * 1.6);
        materials.primary.emissiveIntensity = Math.max(1.05, basePrimaryIntensity * 1.8);
        if (auraRing) {
          (auraRing.material as THREE.MeshBasicMaterial).opacity = 0.88;
        }
      } else {
        materials.accent.emissiveIntensity = baseAccentIntensity;
        materials.primary.emissiveIntensity = basePrimaryIntensity;
        if (auraRing) {
          (auraRing.material as THREE.MeshBasicMaterial).opacity = resolvedTier === 'shadow_king' ? 0.72 : 0.46;
        }
      }
    },
    updateOverheadHp(hp: number, maxHp: number, visible = true, cameraQuaternion?: THREE.Quaternion) {
      overheadGroup.visible = visible && hp > 0;
      if (!overheadGroup.visible) return;
      const ratio = Math.max(0.001, Math.min(1, maxHp > 0 ? hp / maxHp : 0));
      hpFillMesh.scale.x = ratio;
      hpFillMesh.position.x = -0.54 * (1 - ratio);
      if (cameraQuaternion) {
        overheadGroup.quaternion.copy(cameraQuaternion);
      }
    },
    setWireframe(enabled: boolean) {
      materials.setWireframe(enabled);
      for (const m of extraMaterials) {
        if ('wireframe' in m) {
          (m as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial).wireframe = enabled;
        }
      }
    },
    dispose() {
      rig.weapon.dispose();
      if (rig.secondaryWeapon) {
        rig.secondaryWeapon.dispose();
      }
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of extraMaterials) {
        mat.dispose();
      }
      for (const tex of extraTextures) {
        tex.dispose();
      }
      materials.dispose();
    },
  };

  return rig;
}

/**
 * Updates full-body articulated samurai rig animation (elbows, knees, 2-segment spring cape,
 * 3-phase anticipation->snap->follow-through curves, hitstop rig-freeze) with ZERO heap allocations.
 */
export function updateSamuraiAnimation(
  rig: SamuraiRig,
  stateOrInput: SamuraiAnimState | SamuraiAnimationInput | string,
  dt: number
): void {
  const safeDt = Math.max(0.0001, Math.min(dt, 0.1));
  const isObj = typeof stateOrInput !== 'string';
  const rawState = isObj ? stateOrInput.state : stateOrInput;
  const speed = isObj ? (stateOrInput.speed ?? 1) : 1;
  const explicitProgress = isObj ? stateOrInput.progress : undefined;
  const comboStep = isObj ? (stateOrInput.comboStep ?? 0) : 0;
  const specialAbility = isObj ? (stateOrInput.specialAbility ?? '') : '';
  const hitstopActive = isObj ? Boolean(stateOrInput.hitstopActive) : false;
  const hitDir = isObj ? (stateOrInput.hitDir ?? 0) : 0;
  const zenOverdrive = isObj ? Boolean(stateOrInput.zenOverdrive) : false;
  const lastBreath = isObj ? Boolean(stateOrInput.lastBreath) : false;
  const damageRatio = isObj ? Math.max(0, Math.min(1, stateOrInput.damageRatio ?? 0)) : 0;
  const koVariant = isObj ? Math.max(0, Math.min(1, stateOrInput.koVariant ?? 0.5)) : 0.5;

  const p = rig.pivots;
  const nextState = resolveAnimState(rawState);

  // Hitstop Rig-Freeze: lock skeletal pose on impact frame with crisp micro-vibration!
  // Never freeze a 'ko' rig so the 3-beat death collapse plays smoothly right through KO slow-mo.
  if (hitstopActive && nextState !== 'ko') {
    rig.animTime += safeDt;
    const vib = Math.sin(rig.animTime * 110) * 0.015;
    p.torso.rotation.z += vib * 0.5;
    return;
  }

  if (nextState !== rig.currentState) {
    rig.currentState = nextState;
    rig.stateTime = 0;
  }

  rig.animTime += safeDt;
  rig.stateTime += safeDt;

  const t = rig.animTime;
  const st = rig.stateTime;
  const baseGripX = rig.weapon.gripEuler.x;
  const baseGripY = rig.weapon.gripEuler.y;
  const baseGripZ = rig.weapon.gripEuler.z;
  const isForwardRanged =
    rig.weaponId === 'bow' || rig.weaponId === 'crossbow' || rig.weaponId === 'grenade_launcher';

  // Target pose scalars (stack primitives — zero allocations)
  let hipsY = 0.96;
  let hipsZ = 0;
  let hipsRotX = 0;
  let hipsRotY = 0;
  let hipsRotZ = 0;
  let torsoRotX = 0.04;
  let torsoRotY = 0;
  let torsoRotZ = 0;
  let headRotX = 0;
  let headRotY = 0;
  let leftArmX = -0.18;
  let leftArmZ = 0.16;
  let leftElbowX = -0.25;
  let rightArmX = isForwardRanged ? -0.95 : -0.35;
  let rightArmY = 0;
  let rightArmZ = -0.14;
  let rightElbowX = -0.28;
  let leftLegX = 0;
  let rightLegX = 0;
  let leftLegY = 0;
  let rightLegY = 0;
  let leftLegZ = 0;
  let rightLegZ = 0;
  let leftKneeX = 0.12;
  let rightKneeX = 0.12;
  let capeTarget = 0.12 + Math.sin(t * 2.6) * 0.04;
  let capeRoll = 0;
  let weaponMountX = baseGripX;
  let weaponMountY = baseGripY;
  let weaponMountZ = baseGripZ;
  let weaponPosX = 0.03;
  let weaponPosY = -0.305;
  let weaponPosZ = 0.052;
  let blend = 20;

  switch (nextState) {
    case 'idle': {
      // Weapon-specific heroic martial stances (0 extra draw calls, zero allocations!)
      const breathe = Math.sin(t * 2.4);
      const wid = rig.weaponId;
      if (wid === 'spear' || wid === 'trident') {
        // Athletic angled pike stance: wider planted footwork, polearm angled forward-high
        hipsY = 0.91 + breathe * 0.015;
        torsoRotX = 0.08 + breathe * 0.02;
        torsoRotY = -0.3 + Math.sin(t * 1.1) * 0.04;
        headRotY = 0.28;
        leftLegX = -0.24;
        rightLegX = 0.22;
        leftLegY = 0.26;
        rightLegY = -0.24;
        leftLegZ = -0.16;
        rightLegZ = 0.16;
        leftKneeX = 0.34;
        rightKneeX = 0.26;
        leftArmX = -0.68 + breathe * 0.04;
        leftElbowX = -0.58;
        leftArmZ = 0.24;
        rightArmX = -0.62 - breathe * 0.04;
        rightElbowX = -0.45;
        rightArmY = -0.18;
        rightArmZ = -0.32;
        weaponMountX = baseGripX - 0.32;
      } else if (wid === 'axe') {
        // Heavy power-rested stance: grounded low hips, axe held high/diagonal ready to cleave
        hipsY = 0.89 + breathe * 0.014;
        torsoRotX = 0.07 + breathe * 0.02;
        torsoRotY = -0.24 + Math.sin(t * 1.0) * 0.04;
        headRotY = 0.22;
        leftLegX = -0.18;
        rightLegX = 0.16;
        leftLegY = 0.24;
        rightLegY = -0.24;
        leftLegZ = -0.18;
        rightLegZ = 0.18;
        leftKneeX = 0.38;
        rightKneeX = 0.36;
        leftArmX = -0.42 + breathe * 0.03;
        leftElbowX = -0.55;
        leftArmZ = 0.34;
        rightArmX = -0.94 - breathe * 0.04;
        rightElbowX = -0.72;
        rightArmY = -0.22;
        rightArmZ = -0.42;
        weaponMountX = baseGripX - 0.42;
      } else if (wid === 'bow' || wid === 'crossbow') {
        // Focused archer ready posture: body angled sideways, weapon poised dead-level
        hipsY = 0.92 + breathe * 0.014;
        torsoRotX = 0.04 + breathe * 0.018;
        torsoRotY = -0.44 + Math.sin(t * 1.0) * 0.03;
        headRotY = 0.42;
        leftLegX = -0.2;
        rightLegX = 0.18;
        leftLegY = 0.28;
        rightLegY = -0.26;
        leftLegZ = -0.14;
        rightLegZ = 0.14;
        leftKneeX = 0.26;
        rightKneeX = 0.24;
        leftArmX = -0.96 + breathe * 0.03;
        leftElbowX = -0.35;
        leftArmZ = 0.22;
        rightArmX = -1.04 - breathe * 0.03;
        rightElbowX = -0.32;
        rightArmZ = -0.16;
        weaponMountX = 1.24;
      } else if (wid === 'shurikens' || wid === 'grenade' || wid === 'grenade_launcher') {
        // Nimble low shinobi / grenadier crouch with poised throwing/firing arm
        hipsY = 0.87 + breathe * 0.015;
        torsoRotX = 0.15 + breathe * 0.022;
        torsoRotY = -0.26 + Math.sin(t * 1.3) * 0.05;
        headRotX = -0.1;
        headRotY = 0.24;
        leftLegX = -0.26;
        rightLegX = 0.22;
        leftLegY = 0.26;
        rightLegY = -0.26;
        leftLegZ = -0.17;
        rightLegZ = 0.17;
        leftKneeX = 0.46;
        rightKneeX = 0.42;
        leftArmX = isForwardRanged ? -0.82 + breathe * 0.03 : -0.58 + breathe * 0.04;
        leftElbowX = -0.78;
        leftArmZ = 0.36;
        rightArmX = isForwardRanged ? -0.98 - breathe * 0.03 : -0.72 - breathe * 0.04;
        rightElbowX = isForwardRanged ? -0.28 : -0.68;
        rightArmY = isForwardRanged ? 0 : -0.32;
        rightArmZ = isForwardRanged ? -0.18 : -0.44;
        if (isForwardRanged) weaponMountX = 1.18;
      } else {
        // Sword / Dagger: Crisp martial Chudan-no-kamae ready guard
        hipsY = 0.93 + breathe * 0.016;
        torsoRotX = 0.06 + breathe * 0.022;
        torsoRotY = -0.18 + Math.sin(t * 1.1) * 0.05;
        headRotY = 0.16;
        leftLegX = -0.12;
        rightLegX = 0.08;
        leftLegY = 0.22;
        rightLegY = -0.22;
        leftLegZ = -0.14;
        rightLegZ = 0.14;
        leftKneeX = 0.22;
        rightKneeX = 0.18;
        leftArmX = -0.32 + breathe * 0.04;
        leftElbowX = -0.44;
        rightArmX = -0.48 - breathe * 0.04;
        rightElbowX = -0.44;
        leftArmZ = 0.28;
        rightArmY = -0.26;
        rightArmZ = -0.34;
      }
      break;
    }

    case 'run': {
      const strideRate = 11.2 * Math.max(0.55, Math.min(speed, 1.8));
      const cycle = t * strideRate;
      const swing = Math.sin(cycle);
      const lift = Math.cos(cycle);
      hipsY = 0.9 + Math.abs(lift) * 0.08;
      torsoRotX = 0.3;
      torsoRotY = swing * 0.2;
      headRotX = -0.2;
      leftLegX = swing * 0.85 - 0.12;
      rightLegX = -swing * 0.85 - 0.12;
      // Athletic knee fold on backswing / drive
      leftKneeX = Math.max(0.12, -swing * 0.95 + 0.35);
      rightKneeX = Math.max(0.12, swing * 0.95 + 0.35);
      leftArmX = -swing * 0.72 - 0.15;
      leftElbowX = -0.78;
      rightArmX = isForwardRanged ? -0.9 + swing * 0.16 : swing * 0.46 - 0.52;
      rightElbowX = isForwardRanged ? -0.3 : -0.68;
      if (isForwardRanged) weaponMountX = 1.02;
      capeTarget = 0.32 + Math.sin(cycle * 2) * 0.08;
      capeRoll = swing * 0.08;
      blend = 24;
      break;
    }

    case 'dash': {
      // Aerodynamic low-slung samurai dash lunge (Iaijutsu sprint posture!)
      hipsY = 0.78;
      torsoRotX = 0.58;
      torsoRotY = -0.38;
      headRotX = -0.42;
      headRotY = 0.34;
      leftLegX = -0.78;
      leftKneeX = 0.95;
      rightLegX = 0.68;
      rightKneeX = 0.35;
      leftArmX = -0.72;
      leftElbowX = -0.95;
      leftArmZ = 0.42;
      rightArmX = 0.52;
      rightElbowX = -0.55;
      rightArmZ = -0.45;
      weaponMountX = baseGripX + 0.45;
      capeTarget = 0.42;
      blend = 36;
      break;
    }

    case 'melee_slash': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.32);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = curveBlend;

      if (rig.weaponId === 'axe') {
        // Axe 3-Hit Archetype: Under-cleave -> Horizontal backhand smash -> Leaping overhead slam!
        if (comboStep === 1) {
          hipsY = 0.85;
          torsoRotX = 0.24;
          torsoRotY = 1.05 - swing * 2.15;
          rightArmX = -1.45;
          rightArmY = 0.9 - swing * 1.9;
          rightElbowX = -0.35;
          leftArmX = -1.15;
          leftElbowX = -0.45;
          leftLegX = -0.48;
          leftKneeX = 0.62;
          rightLegX = 0.42;
          rightKneeX = 0.35;
          weaponMountX = baseGripX + 0.35;
          capeTarget = 0.36;
          capeRoll = -0.26;
        } else if (comboStep === 2) {
          // Leaping overhead earth-shattering Axe slam!
          const leap = prog > 0.12 && prog < 0.56 ? Math.sin(((prog - 0.12) / 0.44) * Math.PI) * 0.38 : 0;
          hipsY = 0.86 + leap - Math.max(0, swing) * 0.16;
          torsoRotX = -0.38 + (swing + 0.35) * 0.78;
          rightArmX = -2.75 + (swing + 0.35) * 1.65;
          rightElbowX = -0.5 + Math.max(0, swing) * 0.45;
          leftArmX = -2.55 + (swing + 0.35) * 1.5;
          leftElbowX = -0.55 + Math.max(0, swing) * 0.45;
          leftLegX = -0.52;
          leftKneeX = 0.72;
          rightLegX = 0.44;
          rightKneeX = 0.52;
          weaponMountX = baseGripX + 0.35;
          capeTarget = 0.42;
        } else {
          // Heavy upward-diagonal under-cleave opener
          hipsY = 0.84;
          torsoRotX = 0.28 - Math.max(0, swing) * 0.35;
          torsoRotY = -0.82 + swing * 1.65;
          rightArmX = -0.65 - swing * 1.45;
          rightElbowX = -0.45;
          leftArmX = -0.55 - swing * 1.15;
          leftElbowX = -0.55;
          leftLegX = -0.44;
          leftKneeX = 0.58;
          rightLegX = 0.38;
          rightKneeX = 0.34;
          weaponMountX = baseGripX + 0.28;
          capeTarget = 0.34;
        }
      } else if (comboStep === 1) {
        // Sword/Dagger Combo Hit 2: Snappy reverse backhand diagonal slash (left -> right)
        hipsY = 0.87;
        torsoRotX = 0.22;
        torsoRotY = 0.92 - swing * 1.92;
        headRotY = -torsoRotY * 0.45;
        rightArmX = -1.25 - swing * 0.28;
        rightArmY = 0.85 - swing * 1.75;
        rightArmZ = 0.35 - swing * 0.95;
        rightElbowX = -0.55 + swing * 0.45;
        leftArmX = -0.45;
        leftElbowX = -0.65;
        leftLegX = -0.42;
        leftKneeX = 0.55;
        rightLegX = 0.38;
        rightKneeX = 0.32;
        weaponMountX = baseGripX + 0.48;
        capeTarget = 0.34;
        capeRoll = -0.22;
      } else if (comboStep === 2) {
        // Sword/Dagger Combo Hit 3: Signature 360° spinning crescent Finisher!
        hipsY = 0.86 + Math.sin(prog * Math.PI) * 0.14;
        hipsRotY = prog * Math.PI * 2;
        torsoRotX = 0.26;
        rightArmX = -1.42;
        rightArmY = -0.6 + swing * 1.6;
        rightArmZ = -0.82;
        rightElbowX = -0.15;
        leftArmX = -0.65;
        leftArmZ = 0.72;
        leftElbowX = -0.55;
        leftLegX = -0.36;
        leftKneeX = 0.48;
        rightLegX = 0.36;
        rightKneeX = 0.48;
        weaponMountX = baseGripX + 0.55;
        capeTarget = 0.4;
        capeRoll = 0.32;
      } else {
        // Combo Hit 1: Crisp right-to-left diagonal katana opener
        hipsY = 0.88;
        torsoRotX = 0.18 + Math.max(0, swing) * 0.14;
        torsoRotY = -0.88 + swing * 1.85;
        headRotY = -torsoRotY * 0.4;
        rightArmX = -1.48 + swing * 0.65;
        rightArmY = -0.85 + swing * 1.72;
        rightArmZ = -0.48 - Math.max(0, swing) * 0.32;
        rightElbowX = -0.62 + Math.max(0, swing) * 0.5;
        leftArmX = -0.45;
        leftElbowX = -0.75;
        leftArmZ = 0.55;
        leftLegX = -0.42;
        leftKneeX = 0.55;
        rightLegX = 0.36;
        rightKneeX = 0.28;
        weaponMountX = baseGripX + 0.42;
        capeTarget = 0.32;
        capeRoll = 0.2;
      }
      break;
    }

    case 'melee_thrust': {
      // Spear / Trident 3-Hit Archetype: Double jab -> Deep lunging impale / hurl!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.28);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = curveBlend;
      const lunge = Math.max(-0.35, swing);
      const isFinisher = comboStep === 2;
      const isSecondJab = comboStep === 1;
      hipsY = isFinisher ? 0.76 : 0.84;
      torsoRotX = (isFinisher ? 0.42 : 0.26) + lunge * 0.24;
      torsoRotY = (isSecondJab ? 0.45 : -0.58) + lunge * 0.22;
      headRotY = -torsoRotY * 0.65;
      rightArmX = (isSecondJab ? -1.72 : -1.52) - lunge * (isFinisher ? 0.38 : 0.22);
      rightElbowX = -0.92 + Math.max(0, lunge) * 0.88;
      rightArmZ = -0.05;
      leftArmX = isFinisher ? 0.65 * lunge : -0.85 + lunge * 0.45;
      leftElbowX = -0.55;
      leftLegX = (isFinisher ? -0.85 : -0.62) * Math.max(0.2, lunge);
      leftKneeX = isFinisher ? 0.96 : 0.78;
      rightLegX = (isFinisher ? 0.72 : 0.52) * Math.max(0.2, lunge);
      rightKneeX = 0.25;
      weaponMountX = baseGripX + (isFinisher ? 0.34 : 0.22);
      capeTarget = isFinisher ? 0.42 : 0.34;
      break;
    }

    case 'melee_cleave': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.44);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = curveBlend;
      // High leaping overhead windup -> earth-shattering slam!
      const airborne = prog > 0.15 && prog < 0.55 ? Math.sin(((prog - 0.15) / 0.4) * Math.PI) * 0.26 : 0;
      hipsY = 0.88 + airborne - Math.max(0, swing) * 0.14;
      torsoRotX = -0.35 + (swing + 0.35) * 0.68;
      rightArmX = -2.65 + (swing + 0.35) * 1.55;
      rightElbowX = -0.55 + Math.max(0, swing) * 0.48;
      leftArmX = -2.35 + (swing + 0.35) * 1.35;
      leftElbowX = -0.6 + Math.max(0, swing) * 0.48;
      rightArmZ = -0.08;
      leftArmZ = 0.08;
      leftLegX = -0.45;
      leftKneeX = 0.65;
      rightLegX = 0.35;
      rightKneeX = 0.45;
      weaponMountX = baseGripX + 0.3;
      capeTarget = 0.38;
      break;
    }

    case 'ranged_aim': {
      // Draw-pullback + firing recoil kick when progress advances
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.35);
      const recoil = prog > 0.55 ? Math.sin(((prog - 0.55) / 0.45) * Math.PI) * 0.22 : 0;
      hipsY = 0.9;
      torsoRotY = -0.38;
      torsoRotX = 0.08 - recoil;
      headRotY = 0.36;
      leftArmX = -1.38 - recoil * 0.6;
      leftElbowX = -0.25;
      leftArmZ = 0.18;
      rightArmX = -1.32 - recoil * 0.7;
      rightElbowX = -0.45 - (1 - recoil) * 0.25;
      rightArmZ = -0.22;
      leftLegX = -0.28;
      leftKneeX = 0.38;
      rightLegX = 0.24;
      rightKneeX = 0.22;
      weaponMountX = isForwardRanged ? 1.65 - recoil * 0.4 : baseGripX;
      break;
    }

    case 'ranged_throw': {
      // Shurikens / Grenade 3-Hit Archetype: Sidearm flick -> Cross-body whip -> 360° Spin-Fan toss!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.26);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = curveBlend;
      if (comboStep === 2) {
        hipsY = 0.9 + Math.sin(prog * Math.PI) * 0.16;
        hipsRotY = prog * Math.PI * 2;
        torsoRotX = 0.14;
        rightArmX = -1.35;
        rightArmZ = -0.85;
        rightElbowX = -0.15;
        leftArmX = -1.25;
        leftArmZ = 0.85;
        leftElbowX = -0.2;
        capeTarget = 0.4;
        capeRoll = 0.28;
      } else {
        const flip = comboStep === 1 ? -1 : 1;
        hipsY = 0.9;
        torsoRotY = flip * (-0.65 + swing * 1.35);
        torsoRotX = 0.16;
        rightArmX = -2.15 + (swing + 0.35) * 1.45;
        rightElbowX = -0.85 + Math.max(0, swing) * 0.78;
        rightArmZ = flip * -0.42;
        leftArmX = -0.5;
        leftElbowX = -0.65;
        leftArmZ = 0.45;
        leftLegX = -0.34;
        leftKneeX = 0.45;
        rightLegX = 0.3;
        rightKneeX = 0.25;
        capeTarget = 0.32;
      }
      break;
    }

    case 'special_cast': {
      const spKey = specialAbility.toLowerCase();
      const pulse = Math.sin(st * 16);
      if (spKey.includes('lava')) {
        // Lava Rise: Two-handed weapon plunge straight into the earth (deep kneel + ground-slam tremor)
        const tremor = Math.sin(st * 42) * 0.035;
        hipsY = 0.62;
        torsoRotX = 0.54 + tremor;
        torsoRotY = 0;
        headRotX = -0.35;
        leftLegX = -0.82;
        leftKneeX = 1.18;
        rightLegX = 0.62;
        rightKneeX = 1.05;
        rightArmX = -0.92;
        rightElbowX = -0.25;
        rightArmZ = 0.25;
        leftArmX = -0.92;
        leftElbowX = -0.25;
        leftArmZ = -0.25;
        weaponMountX = Math.PI + 0.12;
        capeTarget = 0.34;
        blend = 28;
      } else if (spKey.includes('gold')) {
        // Gold Shot: Focused sideways two-hand rail-stance + sharp firing recoil kick
        const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.65);
        const recoil = prog > 0.6 ? Math.sin(((prog - 0.6) / 0.4) * Math.PI) * 0.28 : 0;
        hipsY = 0.86;
        torsoRotX = 0.08 - recoil;
        torsoRotY = -0.72;
        headRotY = 0.68;
        leftLegX = -0.45;
        leftKneeX = 0.56;
        rightLegX = 0.42;
        rightKneeX = 0.32;
        rightArmX = -1.52 - recoil * 0.6;
        rightElbowX = -0.12;
        rightArmY = 0.58;
        leftArmX = -1.48 - recoil * 0.6;
        leftElbowX = -0.22;
        leftArmZ = -0.48;
        weaponMountX = isForwardRanged ? 1.52 : baseGripX + 0.15;
        capeTarget = 0.38;
        blend = 30;
      } else if (spKey.includes('air')) {
        // Air Burn: Levitating spin-spiral before thermal firestorm detonation!
        hipsY = 1.18 + Math.sin(st * 8) * 0.08;
        hipsRotY = st * 9.5;
        torsoRotX = -0.22;
        headRotX = -0.28;
        leftArmX = -1.45;
        leftElbowX = -0.22;
        leftArmZ = 1.12;
        rightArmX = -1.45;
        rightElbowX = -0.22;
        rightArmZ = -1.12;
        leftLegX = -0.28;
        leftKneeX = 0.62;
        rightLegX = 0.28;
        rightKneeX = 0.55;
        capeTarget = 0.44;
        capeRoll = 0.35;
        blend = 26;
      } else {
        hipsY = 0.96 + Math.sin(st * 6) * 0.05;
        torsoRotX = -0.18;
        headRotX = -0.2;
        leftArmX = -2.2 + pulse * 0.08;
        leftElbowX = -0.35;
        rightArmX = -2.2 - pulse * 0.08;
        rightElbowX = -0.35;
        leftArmZ = 0.65;
        rightArmZ = -0.65;
        leftKneeX = 0.28;
        rightKneeX = 0.28;
        capeTarget = 0.38 + pulse * 0.06;
      }
      break;
    }

    case 'drinking_potion': {
      // Left hand raises potion to Menpo mask while right arm stays defensively poised
      const sip = Math.sin(Math.min(1, st / 0.45) * Math.PI);
      hipsY = 0.92;
      torsoRotX = -0.12 * sip;
      headRotX = -0.28 * sip;
      leftArmX = -1.65 * sip - 0.3;
      leftElbowX = -1.25 * sip - 0.3;
      leftArmZ = -0.35 * sip;
      rightArmX = -0.85;
      rightElbowX = -0.65;
      rightArmZ = -0.25;
      leftKneeX = 0.22;
      rightKneeX = 0.22;
      blend = 26;
      break;
    }

    case 'hit_recoil': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.25);
      const knock = Math.sin(prog * Math.PI);
      const sideTwist = hitDir !== 0 ? Math.sign(hitDir) * 0.42 : 0.22;
      hipsY = 0.88;
      torsoRotX = -0.48 * knock;
      torsoRotY = sideTwist * knock;
      torsoRotZ = sideTwist * 0.55 * knock;
      headRotX = -0.38 * knock;
      leftArmX = -0.8 * knock;
      leftElbowX = -0.65 * knock;
      rightArmX = -0.7 * knock;
      rightElbowX = -0.65 * knock;
      leftArmZ = 0.65 * knock;
      rightArmZ = -0.65 * knock;
      leftKneeX = 0.38 * knock;
      rightKneeX = 0.38 * knock;
      capeTarget = 0.06;
      blend = 38;
      break;
    }

    case 'ko': {
      // Realistic 3-stage gravity-weighted samurai death collapse with per-fighter asymmetric variation (koVariant)!
      // ALWAYS drive KO from rig.stateTime (never let explicitProgress=0 lock the warrior upright!)
      const koT = st;
      const koSide = koVariant < 0.34 ? -1 : koVariant < 0.68 ? 1 : 0;
      const sideSign = koSide === 0 ? 1 : koSide;
      const slideDepth = 1.38 + koVariant * 0.36; // -1.38 .. -1.74 (centered ~-1.55u)

      if (koT < 0.22) {
        // Stage 1 (0.00-0.22s): Fatal Impact Recoil & Chest-Wound Clutch + Slack Weapon Slip
        const u = koT / 0.22;
        const ease = 1 - (1 - u) * (1 - u);
        hipsY = 0.96 - ease * 0.16;
        hipsZ = -ease * 0.24;
        hipsRotX = -ease * 0.18;
        hipsRotZ = koSide * 0.12 * ease;
        torsoRotX = -0.34 * ease;
        torsoRotY = sideSign * 0.42 * ease;
        headRotX = -0.45 * ease;
        headRotY = sideSign * 0.22 * ease;
        // Off-hand instinctively clutches chest wound; weapon arm goes slack
        leftArmX = -1.18 * ease;
        leftElbowX = -1.25 * ease;
        leftArmZ = -0.35 * ease;
        rightArmX = -0.45 * ease;
        rightElbowX = -0.25 * ease;
        rightArmZ = -0.68 * ease;
        // Knees begin buckling under sudden loss of balance
        leftLegX = 0.22 * ease;
        leftKneeX = 0.56 * ease;
        rightLegX = -0.14 * ease;
        rightKneeX = 0.46 * ease;
        // Weapon slips out of slack hand
        weaponPosX = 0.03 + 0.32 * ease;
        weaponPosY = -0.305 - 0.14 * ease;
        weaponPosZ = 0.052 + 0.16 * ease;
        weaponMountX = baseGripX + 0.9 * ease;
        capeTarget = 0.34;
        blend = 30;
      } else if (koT < 0.6) {
        // Stage 2 (0.22-0.60s): Knees Buckle & Heavy Gravity Collapse onto Turf
        const u = (koT - 0.22) / 0.38;
        const fall = u * u;
        const kneeBuckle = Math.sin(u * Math.PI) * 0.72;
        hipsY = 0.8 - fall * 0.67; // 0.80 -> 0.13
        hipsZ = -0.24 - u * (slideDepth - 0.24);
        hipsRotX = -0.18 - fall * (Math.PI * 0.49 - 0.18);
        hipsRotZ = koSide * 0.28 * fall + 0.14 * fall;
        torsoRotX = -0.34 + fall * 0.3;
        torsoRotY = sideSign * (0.42 * (1 - fall * 0.65));
        headRotX = -0.45 + fall * 0.63;
        headRotY = sideSign * (0.22 + fall * 0.44);
        // Asymmetric limp arms: off-arm resting across torso/ground, weapon arm splayed wide
        leftArmX = -1.18 + fall * 0.62;
        leftElbowX = -1.25 + fall * 0.42;
        leftArmZ = -0.35 + fall * 0.68;
        rightArmX = -0.45 + fall * 0.3;
        rightElbowX = -0.25 + fall * 0.1;
        rightArmZ = -0.68 - fall * 0.64;
        // Asymmetric limp legs: one knee bent, one leg extended flat
        leftLegX = 0.22 + fall * 0.04;
        leftKneeX = 0.56 + kneeBuckle * 0.45 - fall * 0.08;
        leftLegZ = -0.16 * fall;
        rightLegX = -0.14 * (1 - fall * 0.65);
        rightKneeX = 0.46 + kneeBuckle * 0.3 - fall * 0.34;
        rightLegZ = 0.2 * fall;
        // Weapon tumbles out onto the grass beside the fallen body
        weaponPosX = 0.35 + u * 0.46;
        weaponPosY = -0.445 - fall * 0.2 + Math.sin(u * Math.PI) * 0.18;
        weaponPosZ = 0.212 + u * 0.3;
        weaponMountX = baseGripX + 0.9 + u * 1.95;
        weaponMountY = baseGripY + u * 0.85;
        weaponMountZ = baseGripZ + u * 1.1;
        capeTarget = 0.04;
        blend = 26;
      } else {
        // Stage 3 (0.60-1.30s+): Heavy Grounded Thud Settle (no cartoon bounce!) & Faint Final Exhale
        const b = Math.min(1, (koT - 0.6) / 0.18);
        const thudSettle = Math.sin(b * Math.PI) * 0.055 * (1 - b * 0.55);
        const exhale = Math.min(1, (koT - 0.6) / 0.65);
        hipsY = 0.13 + thudSettle - exhale * 0.012;
        hipsZ = -slideDepth - b * 0.08;
        hipsRotX = -Math.PI * 0.49 - thudSettle * 0.18;
        hipsRotZ = koSide * 0.28 + 0.14 + exhale * 0.03 * sideSign;
        torsoRotX = -0.04 + exhale * 0.05;
        torsoRotY = sideSign * (0.15 + exhale * 0.04);
        headRotX = 0.18 + exhale * 0.06;
        headRotY = sideSign * (0.66 + exhale * 0.12);
        // Settled asymmetric limp pose
        leftArmX = -0.56 + exhale * 0.08;
        leftElbowX = -0.83 + exhale * 0.12;
        leftArmZ = 0.33 + exhale * 0.08;
        rightArmX = -0.15;
        rightElbowX = -0.15;
        rightArmZ = -1.32 - exhale * 0.06;
        leftLegX = 0.26;
        leftKneeX = 0.48 - exhale * 0.05;
        leftLegZ = -0.16;
        rightLegX = -0.05;
        rightKneeX = 0.12;
        rightLegZ = 0.2;
        weaponPosX = 0.81;
        weaponPosY = -0.645 + thudSettle * 0.4;
        weaponPosZ = 0.512;
        weaponMountX = baseGripX + 2.85;
        weaponMountY = baseGripY + 0.85;
        weaponMountZ = baseGripZ + 1.1;
        capeTarget = 0.0;
        blend = 18;
      }
      break;
    }

    case 'victory': {
      const cheer = Math.sin(t * 4.5);
      hipsY = 0.96 + Math.max(0, cheer) * 0.05;
      torsoRotX = -0.12;
      torsoRotY = Math.sin(t * 1.8) * 0.18;
      rightArmX = -2.65 + cheer * 0.14;
      rightElbowX = -0.15;
      rightArmZ = -0.25;
      leftArmX = -0.35;
      leftElbowX = -0.55;
      leftArmZ = 0.45;
      leftKneeX = 0.14;
      rightKneeX = 0.14;
      weaponMountX = isForwardRanged ? 0.55 : baseGripX - 0.2;
      capeTarget = 0.32 + Math.sin(t * 5) * 0.1;
      break;
    }

    case 'guard': {
      hipsY = 0.86;
      torsoRotX = 0.14;
      torsoRotY = -0.38;
      headRotY = 0.34;
      leftLegX = -0.32;
      leftKneeX = 0.48;
      rightLegX = 0.24;
      rightKneeX = 0.36;
      leftLegZ = -0.14;
      rightLegZ = 0.14;
      rightArmX = -1.25;
      rightElbowX = -0.82;
      rightArmY = 0.55;
      rightArmZ = 0.42;
      leftArmX = -1.1;
      leftElbowX = -0.9;
      leftArmZ = -0.35;
      weaponMountX = isForwardRanged ? 1.15 : baseGripX - 0.55;
      weaponMountZ = -0.72;
      capeTarget = 0.16;
      blend = 30;
      break;
    }

    case 'parry_flash': {
      // Snappy upward/outward katana deflection riposte!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.24);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = Math.max(36, curveBlend);
      hipsY = 0.94 + Math.max(0, swing) * 0.05;
      torsoRotX = -0.16 * Math.max(0, swing);
      torsoRotY = 0.58 * Math.max(0, swing);
      rightArmX = -1.95 - swing * 0.48;
      rightElbowX = -0.65 + Math.max(0, swing) * 0.55;
      rightArmY = -0.68 * Math.max(0, swing);
      rightArmZ = -0.68;
      leftArmX = -0.5;
      leftElbowX = -0.7;
      leftArmZ = 0.55;
      leftKneeX = 0.24;
      rightKneeX = 0.24;
      weaponMountX = baseGripX - 0.25;
      capeTarget = 0.36;
      break;
    }

    case 'riposte': {
      // Radiant auto-closing Parry Riposte flash-thrust/slash!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.3);
      const { swing, blend: curveBlend } = evalThreePhaseSwing(prog);
      blend = Math.max(44, curveBlend);
      hipsY = 0.84;
      torsoRotX = 0.32;
      torsoRotY = -0.95 + swing * 2.1;
      rightArmX = -1.55;
      rightElbowX = -0.75 + Math.max(0, swing) * 0.72;
      rightArmY = -0.9 + swing * 1.85;
      rightArmZ = -0.55;
      leftArmX = 0.35;
      leftElbowX = -0.6;
      leftLegX = -0.58;
      leftKneeX = 0.72;
      rightLegX = 0.48;
      rightKneeX = 0.32;
      weaponMountX = baseGripX + 0.48;
      capeTarget = 0.4;
      break;
    }

    case 'heavy_windup': {
      // Accentuated shoulder/elbow pullback & athletic knee sink for unmistakable Sekiro-style Heavy Guard-Break telegraph!
      const tremor = Math.sin(st * 30) * 0.045;
      hipsY = 0.8;
      torsoRotX = -0.3;
      torsoRotY = -0.88;
      headRotY = 0.72;
      leftLegX = -0.46;
      leftKneeX = 0.72;
      rightLegX = 0.42;
      rightKneeX = 0.56;
      rightArmX = -2.55 + tremor;
      rightElbowX = -0.95;
      rightArmY = -0.48;
      rightArmZ = -0.42;
      leftArmX = -1.68 + tremor;
      leftElbowX = -0.86;
      leftArmZ = 0.3;
      weaponMountX = baseGripX - 0.22;
      capeTarget = 0.38;
      blend = 28;
      break;
    }

    case 'jump': {
      // Airborne meteoric plunge-leap pose: tucked knees, sword raised overhead -> snapping downward cleave, billowing cape!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.78);
      if (prog < 0.65) {
        const u = prog / 0.65;
        const coil = Math.sin(u * Math.PI * 0.5);
        hipsY = 0.96 + coil * 0.08;
        torsoRotX = 0.22 * coil;
        headRotX = -0.18 * coil;
        // Tucked airborne knees
        leftLegX = -0.78 * coil;
        leftKneeX = 1.25 * coil;
        rightLegX = -0.35 * coil;
        rightKneeX = 1.05 * coil;
        // Sword raised high overhead in a two-handed meteoric cleave
        rightArmX = -2.65 * coil;
        rightElbowX = -0.52 * coil;
        rightArmZ = -0.22;
        leftArmX = -2.25 * coil;
        leftElbowX = -0.68 * coil;
        leftArmZ = 0.28;
        weaponMountX = baseGripX - 0.35 * coil;
        capeTarget = 0.45;
        blend = 26;
      } else {
        // Plunge descent: snapping downward meteoric cleave into the turf!
        const u = Math.min(1, (prog - 0.65) / 0.35);
        const snap = u * u;
        hipsY = 0.96 - snap * 0.14;
        torsoRotX = 0.22 + snap * 0.28;
        headRotX = -0.18 + snap * 0.24;
        leftLegX = -0.78 + snap * 0.52;
        leftKneeX = 1.25 - snap * 0.65;
        rightLegX = -0.35 + snap * 0.65;
        rightKneeX = 1.05 - snap * 0.55;
        rightArmX = -2.65 + snap * 2.15;
        rightElbowX = -0.52 + snap * 0.35;
        rightArmZ = -0.22;
        leftArmX = -2.25 + snap * 1.65;
        leftElbowX = -0.68 + snap * 0.35;
        leftArmZ = 0.28;
        weaponMountX = baseGripX - 0.35 + snap * 0.9;
        capeTarget = 0.45;
        blend = 36;
      }
      break;
    }

    case 'stagger': {
      const sway = Math.sin(st * 11);
      hipsY = 0.86;
      torsoRotX = -0.34;
      torsoRotZ = sway * 0.24;
      headRotX = -0.25;
      headRotY = sway * 0.35;
      leftArmX = -0.45;
      leftElbowX = -0.45;
      rightArmX = -0.4;
      rightElbowX = -0.45;
      leftArmZ = 0.82;
      rightArmZ = -0.82;
      leftKneeX = 0.42;
      rightKneeX = 0.42;
      capeTarget = 0.08;
      break;
    }
  }

  // Wounded posture & labored heavy breathing when battered (damageRatio > 0.45 while alive)
  if (nextState !== 'ko' && damageRatio > 0.45) {
    const woundIntensity = Math.min(1, (damageRatio - 0.45) / 0.55);
    const laboredBreath = Math.sin(t * (3.6 + woundIntensity * 1.8));
    torsoRotX += (0.14 + laboredBreath * 0.035) * woundIntensity;
    headRotX += 0.12 * woundIntensity;
    leftArmX += 0.16 * woundIntensity;
    leftArmZ -= 0.06 * woundIntensity;
    hipsY -= (0.025 - laboredBreath * 0.012) * woundIntensity;
  }

  // Progressive on-body 3D wound mesh visibility (zero allocations)
  const showWound1 = nextState === 'ko' || damageRatio > 0.2;
  const showWound2 = nextState === 'ko' || damageRatio > 0.5;
  const showWound3 = nextState === 'ko' || damageRatio > 0.78;
  for (let i = 0; i < rig.woundStages.stage1.length; i++) rig.woundStages.stage1[i].visible = showWound1;
  for (let i = 0; i < rig.woundStages.stage2.length; i++) rig.woundStages.stage2[i].visible = showWound2;
  for (let i = 0; i < rig.woundStages.stage3.length; i++) rig.woundStages.stage3[i].visible = showWound3;

  // Peter (Admin) 3.5x super-cool swagger lean & buoyant bounce on idle, run, and victory!
  if (rig.positionRank === 'admin') {
    if (nextState === 'idle') {
      hipsY += Math.abs(Math.sin(t * 3.5)) * 0.038;
      torsoRotZ += Math.sin(t * 2.4) * 0.085;
      headRotY += Math.sin(t * 1.9) * 0.1;
    } else if (nextState === 'run') {
      hipsY += Math.abs(Math.sin(t * 10.5)) * 0.042;
      torsoRotZ += Math.sin(t * 7.0) * 0.1;
    } else if (nextState === 'victory') {
      hipsY += Math.abs(Math.sin(t * 6.2)) * 0.085;
      torsoRotZ += Math.sin(t * 4.5) * 0.14;
    }
  }

  p.hips.position.y = damp(p.hips.position.y, hipsY, blend, safeDt);
  p.hips.position.z = damp(p.hips.position.z, hipsZ, blend, safeDt);
  p.hips.rotation.x = damp(p.hips.rotation.x, hipsRotX, blend, safeDt);
  p.hips.rotation.y = damp(p.hips.rotation.y, hipsRotY, blend, safeDt);
  p.hips.rotation.z = damp(p.hips.rotation.z, hipsRotZ, blend, safeDt);

  p.torso.rotation.x = damp(p.torso.rotation.x, torsoRotX, blend, safeDt);
  p.torso.rotation.y = damp(p.torso.rotation.y, torsoRotY, blend, safeDt);
  p.torso.rotation.z = damp(p.torso.rotation.z, torsoRotZ, blend, safeDt);

  p.head.rotation.x = damp(p.head.rotation.x, headRotX, blend, safeDt);
  p.head.rotation.y = damp(p.head.rotation.y, headRotY, blend, safeDt);

  p.leftArm.rotation.x = damp(p.leftArm.rotation.x, leftArmX, blend, safeDt);
  p.leftArm.rotation.z = damp(p.leftArm.rotation.z, leftArmZ, blend, safeDt);
  p.leftForearm.rotation.x = damp(p.leftForearm.rotation.x, leftElbowX, blend, safeDt);

  p.rightArm.rotation.x = damp(p.rightArm.rotation.x, rightArmX, blend, safeDt);
  p.rightArm.rotation.y = damp(p.rightArm.rotation.y, rightArmY, blend, safeDt);
  p.rightArm.rotation.z = damp(p.rightArm.rotation.z, rightArmZ, blend, safeDt);
  p.rightForearm.rotation.x = damp(p.rightForearm.rotation.x, rightElbowX, blend, safeDt);

  p.leftLeg.rotation.x = damp(p.leftLeg.rotation.x, leftLegX, blend, safeDt);
  p.leftLeg.rotation.y = damp(p.leftLeg.rotation.y, leftLegY, blend, safeDt);
  p.leftLeg.rotation.z = damp(p.leftLeg.rotation.z, leftLegZ, blend, safeDt);
  p.leftShin.rotation.x = damp(p.leftShin.rotation.x, leftKneeX, blend, safeDt);

  p.rightLeg.rotation.x = damp(p.rightLeg.rotation.x, rightLegX, blend, safeDt);
  p.rightLeg.rotation.y = damp(p.rightLeg.rotation.y, rightLegY, blend, safeDt);
  p.rightLeg.rotation.z = damp(p.rightLeg.rotation.z, rightLegZ, blend, safeDt);
  p.rightShin.rotation.x = damp(p.rightShin.rotation.x, rightKneeX, blend, safeDt);

  // 2-segment spring-damped cape simulation (zero allocations)
  const kUpper = 42;
  const dUpper = 8.5;
  const accU = (capeTarget - rig._capeUpperAngle) * kUpper - rig._capeUpperVel * dUpper;
  rig._capeUpperVel += accU * safeDt;
  rig._capeUpperAngle += rig._capeUpperVel * safeDt;

  const lowerTarget = rig._capeUpperAngle * 0.55 + Math.sin(t * 5.2) * 0.06;
  const kLower = 34;
  const dLower = 7.2;
  const accL = (lowerTarget - rig._capeLowerAngle) * kLower - rig._capeLowerVel * dLower;
  rig._capeLowerVel += accL * safeDt;
  rig._capeLowerAngle += rig._capeLowerVel * safeDt;

  p.capeUpper.rotation.x = Math.max(-0.05, Math.min(0.45, rig._capeUpperAngle));
  p.capeUpper.rotation.z = damp(p.capeUpper.rotation.z, capeRoll, 14, safeDt);
  p.capeLower.rotation.x = Math.max(-0.15, Math.min(0.42, rig._capeLowerAngle));

  p.weaponMount.position.x = damp(p.weaponMount.position.x, weaponPosX, blend, safeDt);
  p.weaponMount.position.y = damp(p.weaponMount.position.y, weaponPosY, blend, safeDt);
  p.weaponMount.position.z = damp(p.weaponMount.position.z, weaponPosZ, blend, safeDt);
  p.weaponMount.rotation.x = damp(p.weaponMount.rotation.x, weaponMountX, blend, safeDt);
  p.weaponMount.rotation.y = damp(p.weaponMount.rotation.y, weaponMountY, blend, safeDt);
  p.weaponMount.rotation.z = damp(p.weaponMount.rotation.z, weaponMountZ, blend, safeDt);

  if (rig.crownGroup) {
    rig.crownGroup.position.y = 0.56 + Math.sin(t * 3.1) * 0.04;
    rig.crownGroup.rotation.y = t * 1.4;
  }

  // Acer (Creator) regal Cosmic Halo counter-rotation & hover bob (hides cleanly on 'ko', 0 allocations!)
  if (rig.creatorCosmicHaloGroup) {
    const showCreatorHalo = nextState !== 'ko';
    rig.creatorCosmicHaloGroup.visible = showCreatorHalo;
    if (showCreatorHalo) {
      rig.creatorCosmicHaloGroup.position.y = 0.64 + Math.sin(t * 2.8) * 0.045;
      rig.creatorCosmicHaloGroup.rotation.y = -t * 1.15;
      const children = rig.creatorCosmicHaloGroup.children;
      if (children.length > 1) {
        children[1].rotation.z = t * 1.9;
      }
      for (let i = 2; i < children.length; i++) {
        const prism = children[i];
        prism.rotation.y += safeDt * 2.4;
        prism.rotation.x += safeDt * 1.5;
        prism.position.y = Math.sin(t * 3.6 + i * 2.09) * 0.055;
      }
    }
  }

  // Peter (Admin) 3.5x wonky cosmic halo spin + playful 3-prism wobble (0 allocations!)
  if (rig.adminWonkGroup) {
    const showWonk = nextState !== 'ko';
    rig.adminWonkGroup.visible = showWonk;
    if (showWonk) {
      rig.adminWonkGroup.position.y = 0.58 + Math.sin(t * 5.2) * 0.065;
      rig.adminWonkGroup.rotation.y = t * 3.5;
      rig.adminWonkGroup.rotation.x = Math.sin(t * 4.2) * 0.28;
      rig.adminWonkGroup.rotation.z = Math.cos(t * 3.1) * 0.24;
      const children = rig.adminWonkGroup.children;
      for (let i = 1; i < children.length; i++) {
        const prism = children[i];
        prism.rotation.x += safeDt * (4.2 + i * 0.7);
        prism.rotation.z += safeDt * (3.2 + i * 0.6);
        prism.position.y = Math.sin(t * 6.5 + i * 2.1) * 0.075;
      }
    }
  }

  // Natural periodic human samurai blink (~120ms every ~3.8s while alive, closed peacefully on 'ko', 0 allocations!)
  if (rig.upperEyelidLeft && rig.upperEyelidRight) {
    let targetLidX = -0.32;
    if (nextState === 'ko') {
      targetLidX = 0.54;
    } else {
      const blinkCycle = (t + 0.7) % 3.8;
      if (blinkCycle < 0.12) {
        const blinkFrac = Math.sin((blinkCycle / 0.12) * Math.PI);
        targetLidX = -0.32 + blinkFrac * 0.86;
      }
    }
    const lidBlend = nextState === 'ko' ? 12 : 46;
    rig.upperEyelidLeft.rotation.x = damp(rig.upperEyelidLeft.rotation.x, targetLidX, lidBlend, safeDt);
    rig.upperEyelidRight.rotation.x = damp(rig.upperEyelidRight.rotation.x, targetLidX, lidBlend, safeDt);
  }

  if (rig.auraRing) {
    rig.auraRing.visible = nextState !== 'ko';
    const pulseScale =
      nextState === 'special_cast' ? 1.25 + Math.sin(t * 14) * 0.15 : 1 + Math.sin(t * 2.5) * 0.06;
    rig.auraRing.scale.setScalar(pulseScale);
    rig.auraRing.rotation.z = t * 0.6;
  }
  rig.roleRing.visible = nextState !== 'ko';

  // Orbiting 3-star golden stun/stagger halo (visible ONLY during 'stagger' so punish windows read instantly!)
  const isStaggered = nextState === 'stagger';
  rig.stunHaloGroup.visible = isStaggered;
  if (isStaggered) {
    rig.stunHaloGroup.position.y = 2.25 + Math.sin(t * 9.0) * 0.05;
    rig.stunHaloGroup.rotation.y = t * 5.8;
    rig.stunHaloGroup.rotation.x = Math.sin(t * 7.5) * 0.14;
  }

  // Glowing golden-crimson Zen Overdrive aura & blade glow boost (flowCount >= 5)
  const showZen = zenOverdrive && nextState !== 'ko';
  rig.zenAuraRing.visible = showZen;
  if (showZen) {
    const zenPulse = 0.5 + 0.5 * Math.sin(t * 9.5);
    rig.zenAuraRing.scale.setScalar(1.0 + zenPulse * 0.18);
    rig.zenAuraRing.rotation.z = t * 2.4;
    const zenMat = rig.zenAuraRing.material as THREE.MeshBasicMaterial;
    zenMat.color.setHex(zenPulse > 0.45 ? 0xffc83d : 0xff3b2f);
    zenMat.opacity = 0.62 + zenPulse * 0.3;
    rig.materials.blade.emissiveIntensity = Math.max(1.85, rig._baseBladeEmissive * 2.2 + 0.9);
  } else {
    rig.materials.blade.emissiveIntensity = rig._baseBladeEmissive;
  }

  // Dramatic crimson Last Breath double-beat heartbeat pulse ring (hitsRemaining === 1 && alive)
  const showLastBreath = lastBreath && nextState !== 'ko';
  rig.lastBreathRing.visible = showLastBreath;
  if (showLastBreath) {
    // Double-thump cardiac rhythm (lub-dub at ~1.6 Hz)
    const phase = (t * 1.6) % 1;
    const beat1 = Math.exp(-Math.pow((phase - 0.14) / 0.06, 2));
    const beat2 = Math.exp(-Math.pow((phase - 0.32) / 0.055, 2)) * 0.72;
    const hb = Math.min(1, beat1 + beat2);
    rig.lastBreathRing.scale.setScalar(0.95 + hb * 0.42);
    rig.lastBreathRing.rotation.z = -t * 1.4;
    (rig.lastBreathRing.material as THREE.MeshBasicMaterial).opacity = 0.34 + hb * 0.58;
  }

  // Grounded contact shadow follows knocked-back body & stretches along fallen torso on KO
  rig.contactShadow.position.z = p.hips.position.z;
  const lift = Math.max(0, p.hips.position.y - 0.96);
  if (nextState === 'ko' && p.hips.position.y < 0.45) {
    rig.contactShadow.scale.set(1.3, 1.95, 1);
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.48;
  } else {
    const shadowScale = Math.max(0.52, 1.0 - lift * 0.36);
    rig.contactShadow.scale.setScalar(shadowScale);
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.2, 0.54 - lift * 0.26);
  }
}
