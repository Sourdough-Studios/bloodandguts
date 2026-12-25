import * as THREE from 'three';
import { getTierMaterials, normalizeTierId, type TierId, type TierMaterialSet } from '../materialFactory';
import { createWeaponMesh, normalizeWeaponId, type WeaponId, type WeaponModel } from './weapons3D';

export const SAMURAI_ANIM_STATES = [
  'idle',
  'run',
  'melee_slash',
  'melee_thrust',
  'melee_cleave',
  'ranged_aim',
  'ranged_throw',
  'special_cast',
  'hit_recoil',
  'ko',
  'victory',
  'guard',
  'parry_flash',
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
}

export interface SamuraiPivots {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
  cape: THREE.Group;
}

export type SamuraiRole = 'player' | 'ally' | 'enemy' | 'boss';

export interface SamuraiRig {
  root: THREE.Group;
  tierId: TierId;
  weaponId: WeaponId;
  positionRank: string;
  pivots: SamuraiPivots;
  materials: TierMaterialSet;
  weapon: WeaponModel;
  crownGroup: THREE.Group | null;
  auraRing: THREE.Mesh | null;
  overheadGroup: THREE.Group;
  animTime: number;
  stateTime: number;
  currentState: SamuraiAnimState;
  setWeapon: (weaponId: string) => void;
  /** Optional contrasting trim/role ring + overhead HP bar (zero per-frame allocations) */
  setRoleVisual: (role: SamuraiRole, trimHex?: number) => void;
  /** Enraged visual state (e.g. Shadow King Phase 2 Rage <= 50% HP or Max Flow) */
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
  if (s === 'slash' || s === 'attack' || s === 'melee') return 'melee_slash';
  if (s === 'thrust' || s === 'stab') return 'melee_thrust';
  if (s === 'cleave' || s === 'heavy') return 'melee_cleave';
  if (s === 'aim' || s === 'shoot' || s === 'ranged') return 'ranged_aim';
  if (s === 'throw' || s === 'toss') return 'ranged_throw';
  if (s === 'cast' || s === 'special') return 'special_cast';
  if (s === 'hit' || s === 'hurt' || s === 'recoil') return 'hit_recoil';
  if (s === 'dead' || s === 'death' || s === 'down') return 'ko';
  if (s === 'win' || s === 'celebrate') return 'victory';
  if (s === 'block' || s === 'defend') return 'guard';
  if (s === 'parry' || s === 'deflect') return 'parry_flash';
  if (s === 'windup' || s === 'charge' || s === 'heavy_charge') return 'heavy_windup';
  if (s === 'stun' || s === 'daze' || s === 'guard_broken') return 'stagger';
  return 'idle';
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  const t = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
  return current + (target - current) * t;
}

export function createSamuraiRig(
  tierId = 'emerald',
  weaponId = 'sword',
  positionRank = 'normal'
): SamuraiRig {
  const resolvedTier = normalizeTierId(tierId);
  const resolvedWeapon = normalizeWeaponId(weaponId);
  const normalizedRank = positionRank.trim().toLowerCase();

  const materials = getTierMaterials(resolvedTier);
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];

  // Double-sided clone of primary & secondary for curved open-shell plates (Shikoro / Kusazuri)
  const primaryDouble = materials.primary.clone();
  primaryDouble.side = THREE.DoubleSide;
  const secondaryDouble = materials.secondary.clone();
  secondaryDouble.side = THREE.DoubleSide;
  extraMaterials.push(primaryDouble, secondaryDouble);

  const root = new THREE.Group();
  root.name = `samurai_${resolvedTier}_${resolvedWeapon}`;

  // Rank-based heroic stature (Shadow King boss towers at 1.35x; Creator/God stand tall)
  let statureScale = 1.0;
  if (resolvedTier === 'shadow_king') {
    statureScale = 1.35;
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

  // Sculpted tapered pelvis & Obi waist wrap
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

  // Curved flared Kusazuri waist armor skirt (4 overlapping curved shell plates + gilded hem trim)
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

  // Sculpted elliptical tiered Do lamellar cuirass (tapers heroically from waist to broad chest)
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

  // Horizontal lamellar trim ribs across cuirass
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

  // Watagami curved shoulder straps over clavicles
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

  // Sternum emblem & Nodowa throat gorget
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

  // Sculpted pleated cloth cape banner (replaces rigid pipe cylinder!)
  const cape = new THREE.Group();
  cape.name = 'pivot_cape';
  cape.position.set(0, 0.56, -0.2);
  torso.add(cape);

  const capeGeo = trackGeo(geometries, new THREE.PlaneGeometry(0.46, 1.02, 6, 8));
  const capePos = capeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < capePos.count; i++) {
    const x = capePos.getX(i); // -0.23 .. +0.23
    const y = capePos.getY(i); // -0.51 .. +0.51
    const v = 0.5 - y / 1.02; // 0 at shoulders -> 1 at hem
    const u = x / 0.23; // -1 .. +1
    // Gentle trapezoid flare + vertical fabric pleats + graceful downward drape
    const flaredX = x * (1.0 + v * 0.34);
    const shiftedY = y - 0.51; // anchor top cleanly at y = 0 on shoulders
    const pleatZ = Math.sin(u * Math.PI * 2.5) * 0.022 * (0.25 + v * 0.75);
    const drapeZ = -v * v * 0.14 + pleatZ;
    capePos.setXYZ(i, flaredX, shiftedY, drapeZ);
  }
  capeGeo.computeVertexNormals();

  const capeCloth = new THREE.Mesh(capeGeo, materials.cloth);
  cape.add(capeCloth);

  const capeHemTrim = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.61, 0.045, 0.024)),
    materials.secondary
  );
  capeHemTrim.position.set(0, -1.01, -0.14);
  cape.add(capeHemTrim);

  // --- HEAD PIVOT (Sculpted Kabuto helmet, curved Maedate crest, Oni Menpo mask, glowing eyes) ---
  const head = new THREE.Group();
  head.name = 'pivot_head';
  head.position.set(0, 0.66, 0);
  torso.add(head);

  // Sculpted cranium under-mask
  const faceCore = new THREE.Mesh(
    trackGeo(geometries, new THREE.SphereGeometry(0.145, 12, 10)),
    materials.grip
  );
  faceCore.scale.set(0.95, 1.05, 1.0);
  faceCore.position.y = 0.135;
  head.add(faceCore);

  // Sculpted angular Oni Menpo cheek & jaw armor (kept cleanly below the eyes)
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

  // Fierce, crisp, unobstructed glowing samurai eyes right under the Mabizashi visor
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

  // Ribbed Kabuto helmet dome (Suji-bachi)
  const kabutoDome = new THREE.Mesh(
    trackGeo(geometries, new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    materials.primary
  );
  kabutoDome.position.set(0, 0.17, -0.01);
  head.add(kabutoDome);

  // Decorative Kabuto meridian ribs + Tehen finial
  const tehen = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.042, 0.068, 0.052, 10)),
    materials.secondary
  );
  tehen.position.set(0, 0.375, -0.01);
  head.add(tehen);

  // Curved Mabizashi brow visor (replaces flat box brim)
  const brim = new THREE.Mesh(
    trackGeo(
      geometries,
      new THREE.CylinderGeometry(0.205, 0.255, 0.045, 10, 1, true, -Math.PI * 0.34, Math.PI * 0.68)
    ),
    secondaryDouble
  );
  brim.position.set(0, 0.185, 0.015);
  brim.rotation.x = 0.14;
  head.add(brim);

  // Sweeping Shikoro neck guards (3 tiered flared DoubleSide plates — zero backface culling!)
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

  // Maedate crest: curved sweeping TubeGeometry crescent horns (or Shadow King demon horns!)
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 0.235, 0.17);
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
      const crescentCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.02, 0.02, 0.0),
        new THREE.Vector3(side * 0.15, 0.09, 0.01),
        new THREE.Vector3(side * 0.25, 0.22, 0.0),
        new THREE.Vector3(side * 0.22, 0.34, -0.02),
      ]);
      const crescent = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(crescentCurve, 14, 0.02, 6, false)),
        materials.secondary
      );
      crescent.scale.set(1, 1, 0.45);
      crestGroup.add(crescent);
    }
  }

  // Gleaming floating Golden Crown for golden_crown tier (regal double band + crimson velvet cap + 6 jeweled spires)!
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

    // Inner royal crimson velvet cushion dome
    const velvetCap = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      velvetMat
    );
    velvetCap.position.y = 0.01;
    crownGroup.add(velvetCap);

    // Rich royal-gold circlet band + upper rim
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

  // --- ARMS & CURVED LAYERED SODE SHOULDER PAULDRONS ---
  function buildArm(side: -1 | 1): THREE.Group {
    const armPivot = new THREE.Group();
    armPivot.name = side === -1 ? 'pivot_leftArm' : 'pivot_rightArm';
    armPivot.position.set(side * 0.38, 0.52, 0);
    torso.add(armPivot);

    // 3-tiered curved Sode shoulder pauldrons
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

    // Slightly thicker upper arm sleeve for bold 3D/2.5D/2D silhouette
    const upperArm = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.082, 0.072, 0.27, 10)),
      materials.cloth
    );
    upperArm.position.y = -0.14;
    armPivot.add(upperArm);

    // Hijigane elbow armor cap
    const elbowCap = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.074, 8, 6)),
      materials.secondary
    );
    elbowCap.position.set(0, -0.27, -0.015);
    armPivot.add(elbowCap);

    // Kote armored forearm gauntlet
    const forearm = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.076, 0.064, 0.27, 10)),
      materials.primary
    );
    forearm.position.set(0, -0.39, 0.032);
    forearm.rotation.x = -0.18;
    armPivot.add(forearm);

    const wristGuard = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.072, 0.072, 0.052, 10)),
      materials.secondary
    );
    wristGuard.position.set(0, -0.5, 0.052);
    wristGuard.rotation.x = -0.18;
    armPivot.add(wristGuard);

    // Armored Tekko hand gauntlet (sculpted sphere/bevel + dorsal knuckle plate)
    const hand = new THREE.Mesh(
      trackGeo(geometries, new THREE.DodecahedronGeometry(0.06, 0)),
      materials.grip
    );
    hand.position.set(0, -0.56, 0.068);
    armPivot.add(hand);

    const tekkoPlate = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.052, 0.056, 0.068, 6)),
      materials.primary
    );
    tekkoPlate.scale.set(1.1, 1, 0.5);
    tekkoPlate.position.set(side * 0.025, -0.555, 0.078);
    armPivot.add(tekkoPlate);

    return armPivot;
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Weapon mount attached to right hand
  const weaponMount = new THREE.Group();
  weaponMount.name = 'pivot_weaponMount';
  weaponMount.position.set(0.03, -0.57, 0.1);
  rightArm.add(weaponMount);

  let weapon = createWeaponMesh(resolvedWeapon, resolvedTier, materials);
  weaponMount.rotation.copy(weapon.gripEuler);
  weaponMount.add(weapon.group);

  // --- LEGS (Hakama thighs + Tateage knee guards + Suneate greaves + armored boots) ---
  function buildLeg(side: -1 | 1): THREE.Group {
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

    // Sculpted Tateage knee guard
    const kneeGuard = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.088, 8, 6)),
      materials.secondary
    );
    kneeGuard.scale.set(0.95, 1.15, 0.85);
    kneeGuard.position.set(0, -0.4, 0.045);
    legPivot.add(kneeGuard);

    // Suneate armored shin greave
    const shin = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.09, 0.074, 0.4, 10)),
      materials.primary
    );
    shin.position.y = -0.62;
    legPivot.add(shin);

    // Armored Waraji boot resting cleanly at y = 0 in root space
    const bootHeel = new THREE.Mesh(
      trackGeo(geometries, new THREE.CylinderGeometry(0.068, 0.072, 0.1, 8)),
      materials.grip
    );
    bootHeel.position.set(0, -0.85, 0.0);
    legPivot.add(bootHeel);

    const bootToe = new THREE.Mesh(
      trackGeo(geometries, new THREE.SphereGeometry(0.072, 8, 6)),
      materials.primary
    );
    bootToe.scale.set(0.95, 0.72, 1.45);
    bootToe.position.set(0, -0.85, 0.085);
    legPivot.add(bootToe);

    return legPivot;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Enable shadows on every physical samurai mesh
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // --- GROUND AURA / ROLE RING (zero PointLights, castShadow = false) ---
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

    // Ominous outer dark-crimson boss sigil ring for Shadow King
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

  // Subtle role ground ring (visible during battle for instant player/ally/enemy/boss contrast in 2D/FFA)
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

  // Compact world-space overhead HP bar (hidden by default until updateOverheadHp(..., true) is called)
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

  const rig: SamuraiRig = {
    root,
    tierId: resolvedTier,
    weaponId: resolvedWeapon,
    positionRank: normalizedRank,
    pivots: {
      hips,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      weaponMount,
      cape,
    },
    materials,
    weapon,
    crownGroup,
    auraRing,
    overheadGroup,
    animTime: 0,
    stateTime: 0,
    currentState: 'idle',
    setWeapon(nextWeaponId: string) {
      const normalized = normalizeWeaponId(nextWeaponId);
      if (normalized === rig.weaponId) return;
      weaponMount.remove(rig.weapon.group);
      rig.weapon.dispose();
      weapon = createWeaponMesh(normalized, resolvedTier, materials);
      rig.weapon = weapon;
      rig.weaponId = normalized;
      weaponMount.rotation.copy(weapon.gripEuler);
      weaponMount.add(weapon.group);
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
        // Enemy rival: contrasting crimson-amber trim & ring so rivals never look like emerald mirrors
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
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of extraMaterials) {
        mat.dispose();
      }
      materials.dispose();
    },
  };

  return rig;
}

/**
 * Updates hierarchical samurai rig animation with zero per-frame heap allocations.
 */
export function updateSamuraiAnimation(
  rig: SamuraiRig,
  stateOrInput: SamuraiAnimState | SamuraiAnimationInput | string,
  dt: number
): void {
  const safeDt = Math.max(0.0001, Math.min(dt, 0.1));
  const rawState = typeof stateOrInput === 'string' ? stateOrInput : stateOrInput.state;
  const speed = typeof stateOrInput === 'string' ? 1 : (stateOrInput.speed ?? 1);
  const explicitProgress = typeof stateOrInput === 'string' ? undefined : stateOrInput.progress;

  const nextState = resolveAnimState(rawState);
  if (nextState !== rig.currentState) {
    rig.currentState = nextState;
    rig.stateTime = 0;
  }

  rig.animTime += safeDt;
  rig.stateTime += safeDt;

  const t = rig.animTime;
  const st = rig.stateTime;
  const p = rig.pivots;
  const baseGripX = rig.weapon.gripEuler.x;
  const baseGripZ = rig.weapon.gripEuler.z;
  const isForwardRanged =
    rig.weaponId === 'bow' || rig.weaponId === 'crossbow' || rig.weaponId === 'grenade_launcher';

  // Target pose scalars (all stack primitives — zero allocations)
  let hipsY = 0.96;
  let hipsRotX = 0;
  let hipsRotZ = 0;
  let torsoRotX = 0.04;
  let torsoRotY = 0;
  let torsoRotZ = 0;
  let headRotX = 0;
  let headRotY = 0;
  let leftArmX = -0.18;
  let leftArmZ = 0.16;
  let rightArmX = isForwardRanged ? -0.95 : -0.35;
  let rightArmY = 0;
  let rightArmZ = -0.14;
  let leftLegX = 0;
  let rightLegX = 0;
  let leftLegY = 0;
  let rightLegY = 0;
  let leftLegZ = 0;
  let rightLegZ = 0;
  let capeRotX = 0.14 + Math.sin(t * 2.6) * 0.05;
  let weaponMountX = baseGripX;
  let weaponMountZ = baseGripZ;

  switch (nextState) {
    case 'idle': {
      // Heroic, grounded samurai stance: wider leg stance + slight torso turn + weapon held clearly to the right
      const breathe = Math.sin(t * 2.4);
      hipsY = 0.945 + breathe * 0.016;
      torsoRotX = 0.05 + breathe * 0.022;
      torsoRotY = -0.16 + Math.sin(t * 1.1) * 0.05;
      headRotY = 0.14;
      leftLegX = 0.08;
      rightLegX = -0.1;
      leftLegY = 0.22;
      rightLegY = -0.22;
      leftLegZ = -0.13;
      rightLegZ = 0.13;
      leftArmX = isForwardRanged ? -0.82 + breathe * 0.04 : -0.28 + breathe * 0.04;
      rightArmX = isForwardRanged ? -0.98 - breathe * 0.04 : -0.52 - breathe * 0.04;
      leftArmZ = 0.28;
      rightArmY = isForwardRanged ? 0 : -0.26;
      rightArmZ = isForwardRanged ? -0.18 : -0.34;
      // Counter-pitch ranged weapon slightly so barrel/arrow stays level in hand
      if (isForwardRanged) weaponMountX = 0.98;
      break;
    }

    case 'run': {
      const strideRate = 10.5 * Math.max(0.55, Math.min(speed, 1.8));
      const cycle = t * strideRate;
      const swing = Math.sin(cycle);
      hipsY = 0.93 + Math.abs(Math.cos(cycle)) * 0.075;
      torsoRotX = 0.28;
      torsoRotY = swing * 0.18;
      headRotX = -0.18;
      leftLegX = swing * 0.85;
      rightLegX = -swing * 0.85;
      leftArmX = -swing * 0.78 - 0.15;
      rightArmX = isForwardRanged ? -0.95 + swing * 0.18 : swing * 0.52 - 0.55;
      if (isForwardRanged) weaponMountX = 0.72;
      capeRotX = 0.28 + Math.sin(cycle * 2) * 0.07;
      break;
    }

    case 'melee_slash': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.34);
      const slash = Math.sin(prog * Math.PI);
      const sweep = -1.1 + prog * 2.4;
      hipsY = 0.92;
      torsoRotX = 0.18 + slash * 0.14;
      torsoRotY = -0.75 + prog * 1.65;
      rightArmX = -1.35 + slash * 0.45;
      rightArmY = sweep * 0.75;
      rightArmZ = -0.45 - slash * 0.35;
      leftArmX = -0.45;
      leftArmZ = 0.55;
      leftLegX = -0.28;
      rightLegX = 0.32;
      weaponMountX = baseGripX + 0.42;
      capeRotX = 0.26;
      break;
    }

    case 'melee_thrust': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.3);
      const lunge = Math.sin(prog * Math.PI);
      hipsY = 0.88;
      torsoRotX = 0.24 + lunge * 0.2;
      torsoRotY = -0.45 * lunge;
      rightArmX = -1.45 - lunge * 0.25;
      rightArmZ = -0.05;
      leftArmX = 0.35 * lunge;
      leftLegX = -0.45 * lunge;
      rightLegX = 0.48 * lunge;
      weaponMountX = baseGripX + 0.25;
      capeRotX = 0.3;
      break;
    }

    case 'melee_cleave': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.45);
      const slam = prog < 0.4 ? -prog / 0.4 : -1 + ((prog - 0.4) / 0.6) * 2.4;
      hipsY = 0.94 - Math.max(0, slam) * 0.12;
      torsoRotX = -0.25 + (slam + 1) * 0.36;
      rightArmX = -2.45 + (slam + 1) * 1.15;
      leftArmX = -2.1 + (slam + 1) * 0.95;
      rightArmZ = -0.08;
      leftArmZ = 0.08;
      weaponMountX = baseGripX + 0.25;
      capeRotX = 0.32;
      break;
    }

    case 'ranged_aim': {
      hipsY = 0.94;
      torsoRotY = -0.32;
      torsoRotX = 0.06;
      headRotY = 0.3;
      leftArmX = -1.38;
      leftArmZ = 0.18;
      rightArmX = -1.38;
      rightArmZ = -0.22;
      leftLegX = -0.18;
      rightLegX = 0.2;
      // Counter-rotate rightArm's -1.38 X pitch so bow/crossbow/launcher aims dead-level forward (+Z)!
      weaponMountX = isForwardRanged ? 1.38 : baseGripX;
      break;
    }

    case 'ranged_throw': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.28);
      const flick = Math.sin(prog * Math.PI);
      hipsY = 0.94;
      torsoRotY = -0.5 + prog * 1.15;
      torsoRotX = 0.14;
      rightArmX = -2.1 + prog * 1.95;
      rightArmZ = -0.4 - flick * 0.25;
      leftArmX = -0.5;
      leftArmZ = 0.45;
      capeRotX = 0.45;
      break;
    }

    case 'special_cast': {
      const pulse = Math.sin(st * 14);
      hipsY = 1.0 + Math.sin(st * 6) * 0.04;
      torsoRotX = -0.18;
      headRotX = -0.2;
      leftArmX = -2.2 + pulse * 0.08;
      rightArmX = -2.2 - pulse * 0.08;
      leftArmZ = 0.65;
      rightArmZ = -0.65;
      capeRotX = 0.36 + pulse * 0.06;
      break;
    }

    case 'hit_recoil': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.25);
      const knock = Math.sin(prog * Math.PI);
      hipsY = 0.92;
      torsoRotX = -0.45 * knock;
      torsoRotZ = 0.22 * knock;
      headRotX = -0.35 * knock;
      leftArmX = -0.8 * knock;
      rightArmX = -0.7 * knock;
      leftArmZ = 0.65 * knock;
      rightArmZ = -0.65 * knock;
      capeRotX = 0.05;
      break;
    }

    case 'ko': {
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.55);
      const fall = 1 - Math.pow(1 - prog, 3);
      hipsY = 0.96 - fall * 0.78;
      hipsRotX = -fall * (Math.PI * 0.48);
      hipsRotZ = fall * 0.18;
      torsoRotX = -0.15 * fall;
      leftArmX = -0.6 * fall;
      rightArmX = -0.4 * fall;
      leftArmZ = 0.95 * fall;
      rightArmZ = -0.95 * fall;
      leftLegX = 0.22 * fall;
      rightLegX = -0.18 * fall;
      capeRotX = 0.02;
      break;
    }

    case 'victory': {
      const cheer = Math.sin(t * 4.5);
      hipsY = 0.98 + Math.max(0, cheer) * 0.05;
      torsoRotX = -0.12;
      torsoRotY = Math.sin(t * 1.8) * 0.18;
      rightArmX = -2.65 + cheer * 0.14;
      rightArmZ = -0.25;
      leftArmX = -0.35;
      leftArmZ = 0.45;
      weaponMountX = isForwardRanged ? 0.55 : baseGripX - 0.2;
      capeRotX = 0.32 + Math.sin(t * 5) * 0.1;
      break;
    }

    case 'guard': {
      // Braced samurai guard stance: weapon held diagonally across chest to intercept strikes
      hipsY = 0.9;
      torsoRotX = 0.12;
      torsoRotY = -0.35;
      headRotY = 0.32;
      leftLegX = -0.26;
      rightLegX = 0.24;
      leftLegZ = -0.12;
      rightLegZ = 0.12;
      rightArmX = -1.32;
      rightArmY = 0.55;
      rightArmZ = 0.42;
      leftArmX = -1.15;
      leftArmZ = -0.35;
      weaponMountX = isForwardRanged ? 1.15 : baseGripX - 0.55;
      weaponMountZ = -0.72;
      capeRotX = 0.18;
      break;
    }

    case 'parry_flash': {
      // Snappy upward/outward deflection riposte!
      const prog = explicitProgress !== undefined ? explicitProgress : Math.min(1, st / 0.26);
      const snap = Math.sin(prog * Math.PI);
      hipsY = 0.96 + snap * 0.04;
      torsoRotX = -0.14 * snap;
      torsoRotY = 0.48 * snap;
      rightArmX = -1.95 - snap * 0.45;
      rightArmY = -0.65 * snap;
      rightArmZ = -0.65;
      leftArmX = -0.5;
      leftArmZ = 0.55;
      weaponMountX = baseGripX - 0.25;
      capeRotX = 0.36;
      break;
    }

    case 'heavy_windup': {
      // Dramatic coiled Heavy Guard-Break charge — unmistakable telegraph!
      const tremor = Math.sin(st * 28) * 0.04;
      hipsY = 0.88;
      torsoRotX = -0.22;
      torsoRotY = -0.68;
      headRotY = 0.52;
      leftLegX = -0.3;
      rightLegX = 0.34;
      rightArmX = -2.35 + tremor;
      rightArmY = -0.35;
      rightArmZ = -0.35;
      leftArmX = -1.55 + tremor;
      leftArmZ = 0.25;
      weaponMountX = baseGripX - 0.15;
      capeRotX = 0.34;
      break;
    }

    case 'stagger': {
      // Wide-open guard-broken / parried daze sway
      const sway = Math.sin(st * 11);
      hipsY = 0.91;
      torsoRotX = -0.32;
      torsoRotZ = sway * 0.24;
      headRotX = -0.25;
      headRotY = sway * 0.35;
      leftArmX = -0.45;
      rightArmX = -0.4;
      leftArmZ = 0.82;
      rightArmZ = -0.82;
      capeRotX = 0.08;
      break;
    }
  }

  const blend = nextState === 'ko' ? 14 : 18;
  p.hips.position.y = damp(p.hips.position.y, hipsY, blend, safeDt);
  p.hips.rotation.x = damp(p.hips.rotation.x, hipsRotX, blend, safeDt);
  p.hips.rotation.z = damp(p.hips.rotation.z, hipsRotZ, blend, safeDt);

  p.torso.rotation.x = damp(p.torso.rotation.x, torsoRotX, blend, safeDt);
  p.torso.rotation.y = damp(p.torso.rotation.y, torsoRotY, blend, safeDt);
  p.torso.rotation.z = damp(p.torso.rotation.z, torsoRotZ, blend, safeDt);

  p.head.rotation.x = damp(p.head.rotation.x, headRotX, blend, safeDt);
  p.head.rotation.y = damp(p.head.rotation.y, headRotY, blend, safeDt);

  p.leftArm.rotation.x = damp(p.leftArm.rotation.x, leftArmX, blend, safeDt);
  p.leftArm.rotation.z = damp(p.leftArm.rotation.z, leftArmZ, blend, safeDt);

  p.rightArm.rotation.x = damp(p.rightArm.rotation.x, rightArmX, blend, safeDt);
  p.rightArm.rotation.y = damp(p.rightArm.rotation.y, rightArmY, blend, safeDt);
  p.rightArm.rotation.z = damp(p.rightArm.rotation.z, rightArmZ, blend, safeDt);

  p.leftLeg.rotation.x = damp(p.leftLeg.rotation.x, leftLegX, blend, safeDt);
  p.leftLeg.rotation.y = damp(p.leftLeg.rotation.y, leftLegY, blend, safeDt);
  p.leftLeg.rotation.z = damp(p.leftLeg.rotation.z, leftLegZ, blend, safeDt);
  p.rightLeg.rotation.x = damp(p.rightLeg.rotation.x, rightLegX, blend, safeDt);
  p.rightLeg.rotation.y = damp(p.rightLeg.rotation.y, rightLegY, blend, safeDt);
  p.rightLeg.rotation.z = damp(p.rightLeg.rotation.z, rightLegZ, blend, safeDt);

  p.cape.rotation.x = damp(p.cape.rotation.x, capeRotX, blend, safeDt);
  p.weaponMount.rotation.x = damp(p.weaponMount.rotation.x, weaponMountX, blend, safeDt);
  p.weaponMount.rotation.z = damp(p.weaponMount.rotation.z, weaponMountZ, blend, safeDt);

  if (rig.crownGroup) {
    rig.crownGroup.position.y = 0.56 + Math.sin(t * 3.1) * 0.04;
    rig.crownGroup.rotation.y = t * 1.4;
  }

  if (rig.auraRing) {
    const pulseScale =
      nextState === 'special_cast' ? 1.25 + Math.sin(t * 14) * 0.15 : 1 + Math.sin(t * 2.5) * 0.06;
    rig.auraRing.scale.setScalar(pulseScale);
    rig.auraRing.rotation.z = t * 0.6;
  }
}
