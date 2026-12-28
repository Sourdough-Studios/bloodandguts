import * as THREE from 'three';
import { getTierMaterials, normalizeTierId, type TierId, type TierMaterialSet } from '../materialFactory';

export const WEAPON_IDS = [
  'sword',
  'dagger',
  'spear',
  'axe',
  'bow',
  'crossbow',
  'grenade',
  'grenade_launcher',
  'trident',
  'shurikens',
] as const;

export type WeaponId = (typeof WEAPON_IDS)[number];

export interface WeaponModel {
  group: THREE.Group;
  weaponId: WeaponId;
  tierId: TierId;
  tipOffset: THREE.Vector3;
  /** Default local Euler rotation for samuraiRig's weaponMount so every weapon points forward naturally */
  gripEuler: THREE.Euler;
  dispose: () => void;
}

export interface ProjectileModel {
  group: THREE.Group;
  weaponId: WeaponId;
  tierId: TierId;
  spinAxis: 'x' | 'y' | 'z' | 'none';
  spinSpeed: number;
  dispose: () => void;
}

export function normalizeWeaponId(weaponId: string): WeaponId {
  const cleaned = weaponId.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if ((WEAPON_IDS as readonly string[]).includes(cleaned)) {
    return cleaned as WeaponId;
  }
  return 'sword';
}

function trackGeo<T extends THREE.BufferGeometry>(list: THREE.BufferGeometry[], geo: T): T {
  list.push(geo);
  return geo;
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Builds a smooth, continuous curved katana blade with authentic Japanese sori curve,
 * diamond cross-section (shinogi ridge), and tapered kissaki tip — zero box seams or kinks.
 */
function createCurvedKatanaBladeGeometry(length = 1.06, segments = 14): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  // Cross-section at each segment: 4 vertices (spine, left-ridge, edge, right-ridge)
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const y = 0.16 + t * length;
    // Smooth quadratic sori curve backward-to-forward
    const curveZ = t * t * 0.085;
    // Taper smoothly near the kissaki tip (t > 0.82)
    const tipTaper = t > 0.82 ? Math.max(0.04, 1 - (t - 0.82) / 0.18) : 1 - t * 0.16;
    const halfWidth = 0.029 * tipTaper;
    const halfThick = 0.0085 * tipTaper;

    // 0: spine (back of blade, -Z)
    positions.push(0, y, curveZ - halfWidth);
    // 1: right ridge (+X)
    positions.push(halfThick, y, curveZ - halfWidth * 0.15);
    // 2: razor cutting edge (+Z)
    positions.push(0, y, curveZ + halfWidth);
    // 3: left ridge (-X)
    positions.push(-halfThick, y, curveZ - halfWidth * 0.15);
  }

  // Stitch quads between rings
  for (let i = 0; i < segments; i++) {
    const base = i * 4;
    const next = (i + 1) * 4;
    for (let side = 0; side < 4; side++) {
      const sNext = (side + 1) % 4;
      const a = base + side;
      const b = base + sNext;
      const c = next + sNext;
      const d = next + side;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Cap kissaki tip apex
  const tipRing = segments * 4;
  const apexIndex = (segments + 1) * 4;
  positions.push(0, 0.16 + length + 0.075, 0.098);
  for (let side = 0; side < 4; side++) {
    const sNext = (side + 1) % 4;
    indices.push(tipRing + side, tipRing + sNext, apexIndex);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildShurikenStar(
  geometries: THREE.BufferGeometry[],
  mats: TierMaterialSet,
  scale = 1
): THREE.Group {
  const star = new THREE.Group();

  const hub = new THREE.Mesh(
    trackGeo(geometries, new THREE.TorusGeometry(0.048 * scale, 0.015 * scale, 6, 12)),
    mats.secondary
  );
  hub.rotation.x = Math.PI / 2;
  star.add(hub);

  const bladeGeo = trackGeo(geometries, new THREE.ConeGeometry(0.044 * scale, 0.165 * scale, 4));
  bladeGeo.scale(1, 1, 0.24);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const arm = new THREE.Group();
    arm.rotation.y = angle;

    const blade = new THREE.Mesh(bladeGeo, mats.blade);
    blade.rotation.z = -Math.PI / 2;
    blade.position.x = 0.118 * scale;
    arm.add(blade);

    const edgeGlow = new THREE.Mesh(
      trackGeo(geometries, new THREE.BoxGeometry(0.08 * scale, 0.01 * scale, 0.014 * scale)),
      mats.accent
    );
    edgeGlow.position.set(0.092 * scale, 0, 0.012 * scale);
    arm.add(edgeGlow);

    star.add(arm);
  }

  return star;
}

function buildGrenadeBody(
  geometries: THREE.BufferGeometry[],
  mats: TierMaterialSet,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    trackGeo(geometries, new THREE.DodecahedronGeometry(0.11 * scale, 0)),
    mats.primary
  );
  body.scale.set(0.95, 1.2, 0.95);
  g.add(body);

  const band = new THREE.Mesh(
    trackGeo(geometries, new THREE.TorusGeometry(0.105 * scale, 0.016 * scale, 6, 12)),
    mats.accent
  );
  band.rotation.x = Math.PI / 2;
  g.add(band);

  const neck = new THREE.Mesh(
    trackGeo(geometries, new THREE.CylinderGeometry(0.036 * scale, 0.045 * scale, 0.06 * scale, 8)),
    mats.secondary
  );
  neck.position.y = 0.135 * scale;
  g.add(neck);

  const lever = new THREE.Mesh(
    trackGeo(geometries, new THREE.BoxGeometry(0.025 * scale, 0.12 * scale, 0.018 * scale)),
    mats.secondary
  );
  lever.position.set(0.07 * scale, 0.09 * scale, 0);
  lever.rotation.z = -0.35;
  g.add(lever);

  const ring = new THREE.Mesh(
    trackGeo(geometries, new THREE.TorusGeometry(0.032 * scale, 0.008 * scale, 6, 10)),
    mats.secondary
  );
  ring.position.set(-0.045 * scale, 0.15 * scale, 0);
  g.add(ring);

  return g;
}

export function createWeaponMesh(
  weaponId: string,
  tierId = 'emerald',
  existingMaterials?: TierMaterialSet
): WeaponModel {
  const resolvedWeapon = normalizeWeaponId(weaponId);
  const resolvedTier = normalizeTierId(tierId);
  const ownsMaterials = !existingMaterials;
  const mats = existingMaterials ?? getTierMaterials(resolvedTier);
  const geometries: THREE.BufferGeometry[] = [];
  const group = new THREE.Group();
  group.name = `weapon_${resolvedWeapon}_${resolvedTier}`;
  const tipOffset = new THREE.Vector3(0, 1.0, 0);
  // Default grip orientation tilts +Y melee/polearm weapons forward-and-slightly-up
  const gripEuler = new THREE.Euler(Math.PI / 2 - 0.18, 0, 0);

  switch (resolvedWeapon) {
    case 'sword': {
      // Samurai Katana with diamond tsuka-ito hilt wrap & seamless curved sori blade
      const hilt = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.022, 0.025, 0.34, 8)),
        mats.grip
      );
      hilt.position.y = -0.05;
      group.add(hilt);

      // Tsuka-ito criss-cross hilt wrap diamonds
      const wrapGeo = trackGeo(geometries, new THREE.TorusGeometry(0.026, 0.0065, 5, 8));
      for (let i = 0; i < 6; i++) {
        const wrap = new THREE.Mesh(wrapGeo, i % 2 === 0 ? mats.cloth : mats.secondary);
        wrap.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.25 : -0.25);
        wrap.position.y = -0.18 + i * 0.052;
        group.add(wrap);
      }

      // Kashira pommel cap
      const pommel = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.028, 0.022, 0.045, 8)),
        mats.secondary
      );
      pommel.position.y = -0.23;
      group.add(pommel);

      // Ornate Tsuba handguard with rim
      const tsuba = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.084, 0.084, 0.022, 16)),
        mats.secondary
      );
      tsuba.position.y = 0.13;
      group.add(tsuba);

      const tsubaRim = new THREE.Mesh(
        trackGeo(geometries, new THREE.TorusGeometry(0.084, 0.01, 6, 16)),
        mats.primary
      );
      tsubaRim.rotation.x = Math.PI / 2;
      tsubaRim.position.y = 0.13;
      group.add(tsubaRim);

      // Habaki blade collar
      const habaki = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.028, 0.052, 0.06)),
        mats.secondary
      );
      habaki.position.y = 0.165;
      group.add(habaki);

      // Seamless multi-segment curved katana blade
      const curvedBlade = new THREE.Mesh(
        trackGeo(geometries, createCurvedKatanaBladeGeometry(1.06, 14)),
        mats.blade
      );
      group.add(curvedBlade);

      // Curved glowing hamon edge accent following the blade sori
      const hamonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.2, 0.032),
        new THREE.Vector3(0, 0.56, 0.044),
        new THREE.Vector3(0, 0.92, 0.072),
        new THREE.Vector3(0, 1.24, 0.102),
      ]);
      const hamonEdge = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(hamonCurve, 14, 0.0055, 5, false)),
        mats.accent
      );
      group.add(hamonEdge);

      tipOffset.set(0, 1.3, 0.1);
      break;
    }

    case 'dagger': {
      // Tanto samurai dagger with tapered blade & wrapped hilt
      const hilt = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.021, 0.023, 0.22, 8)),
        mats.grip
      );
      hilt.position.y = -0.02;
      group.add(hilt);

      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
          trackGeo(geometries, new THREE.TorusGeometry(0.024, 0.005, 5, 8)),
          mats.secondary
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.1 + i * 0.05;
        group.add(ring);
      }

      const guard = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10)),
        mats.secondary
      );
      guard.scale.set(0.75, 1, 1.25);
      guard.position.y = 0.095;
      group.add(guard);

      const blade = new THREE.Mesh(
        trackGeo(geometries, createCurvedKatanaBladeGeometry(0.42, 8)),
        mats.blade
      );
      blade.position.y = -0.05;
      group.add(blade);

      const fuller = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.012, 0.28, 0.012)),
        mats.accent
      );
      fuller.position.set(0, 0.28, 0.024);
      group.add(fuller);

      tipOffset.set(0, 0.58, 0.03);
      break;
    }

    case 'spear': {
      // Yari long-reach samurai spear
      const shaft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.024, 0.027, 1.85, 8)),
        mats.grip
      );
      shaft.position.y = 0.42;
      group.add(shaft);

      for (const yPos of [-0.35, 0.2, 0.85, 1.28]) {
        const band = new THREE.Mesh(
          trackGeo(geometries, new THREE.CylinderGeometry(0.031, 0.031, 0.05, 8)),
          mats.secondary
        );
        band.position.y = yPos;
        group.add(band);
      }

      const tassel = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.075, 0.16, 8)),
        mats.cloth
      );
      tassel.position.y = 1.24;
      group.add(tassel);

      const wings = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.18, 0.035, 0.024)),
        mats.secondary
      );
      wings.position.y = 1.38;
      group.add(wings);

      const spearhead = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.058, 0.48, 4)),
        mats.blade
      );
      spearhead.scale.set(0.45, 1, 1);
      spearhead.position.y = 1.62;
      group.add(spearhead);

      const core = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.016, 0.34, 0.016)),
        mats.accent
      );
      core.position.y = 1.56;
      group.add(core);

      tipOffset.set(0, 1.88, 0);
      break;
    }

    case 'axe': {
      // Ono heavy samurai war-axe
      const haft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.028, 0.032, 1.38, 8)),
        mats.grip
      );
      haft.position.y = 0.42;
      group.add(haft);

      const buttCap = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.036, 0.09, 6)),
        mats.secondary
      );
      buttCap.rotation.x = Math.PI;
      buttCap.position.y = -0.31;
      group.add(buttCap);

      const headSocket = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.056, 0.056, 0.24, 8)),
        mats.primary
      );
      headSocket.position.y = 0.96;
      group.add(headSocket);

      const bladeBody = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.28, 0.28, 0.036, 12, 1, false, -0.85, 1.7)),
        mats.blade
      );
      bladeBody.rotation.z = Math.PI / 2;
      bladeBody.position.set(0, 0.96, 0.14);
      group.add(bladeBody);

      const bladeEdge = new THREE.Mesh(
        trackGeo(geometries, new THREE.TorusGeometry(0.285, 0.014, 6, 12, 1.6)),
        mats.accent
      );
      bladeEdge.rotation.y = Math.PI / 2;
      bladeEdge.rotation.x = -0.8;
      bladeEdge.position.set(0, 0.96, 0.14);
      group.add(bladeEdge);

      const spike = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.04, 0.18, 4)),
        mats.secondary
      );
      spike.rotation.x = -Math.PI / 2;
      spike.position.set(0, 0.96, -0.14);
      group.add(spike);

      tipOffset.set(0, 1.15, 0.35);
      break;
    }

    case 'bow': {
      // Yumi asymmetric Japanese recurve bow — limbs smoothly joined at riser via TubeGeometry!
      // Oriented upright (+Y) with arrow pointing forward (+Z), so gripEuler is (0, 0, 0).
      gripEuler.set(0, 0, 0);

      const riser = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.026, 0.026, 0.28, 8)),
        mats.grip
      );
      group.add(riser);

      // Continuous connected recurve bow stave from lower tip -> riser -> upper tip
      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.62, -0.24),
        new THREE.Vector3(0, -0.44, -0.06),
        new THREE.Vector3(0, -0.14, 0.0),
        new THREE.Vector3(0, 0.14, 0.0),
        new THREE.Vector3(0, 0.48, -0.05),
        new THREE.Vector3(0, 0.74, -0.24),
      ]);
      const stave = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(bowCurve, 24, 0.02, 7, false)),
        mats.primary
      );
      group.add(stave);

      // Decorative gilded limb bands & tips
      const topTip = new THREE.Mesh(
        trackGeo(geometries, new THREE.SphereGeometry(0.028, 8, 6)),
        mats.secondary
      );
      topTip.position.set(0, 0.74, -0.24);
      group.add(topTip);

      const botTip = new THREE.Mesh(
        trackGeo(geometries, new THREE.SphereGeometry(0.028, 8, 6)),
        mats.secondary
      );
      botTip.position.set(0, -0.62, -0.24);
      group.add(botTip);

      // Taut bowstring cleanly joining topTip to botTip
      const bowString = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.005, 0.005, 1.36, 6)),
        mats.accent
      );
      bowString.position.set(0, 0.06, -0.24);
      group.add(bowString);

      // Nocked ready arrow pointing forward (+Z)
      const arrowShaft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.009, 0.009, 0.82, 6)),
        mats.secondary
      );
      arrowShaft.rotation.x = Math.PI / 2;
      arrowShaft.position.set(0.028, 0.04, 0.17);
      group.add(arrowShaft);

      const arrowHead = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.028, 0.11, 4)),
        mats.blade
      );
      arrowHead.rotation.x = Math.PI / 2;
      arrowHead.position.set(0.028, 0.04, 0.62);
      group.add(arrowHead);

      tipOffset.set(0, 0.04, 0.66);
      break;
    }

    case 'crossbow': {
      // Tactical Samurai Crossbow pointing cleanly forward (+Z), upright (+Y)
      gripEuler.set(0, 0, 0);

      const stock = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.075, 0.09, 0.78)),
        mats.grip
      );
      stock.position.set(0, 0.02, 0.22);
      group.add(stock);

      const rail = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.052, 0.032, 0.64)),
        mats.primary
      );
      rail.position.set(0, 0.075, 0.28);
      group.add(rail);

      // Curved recurve prod bow arms
      const prodCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.42, 0.06, 0.42),
        new THREE.Vector3(-0.22, 0.06, 0.56),
        new THREE.Vector3(0, 0.06, 0.58),
        new THREE.Vector3(0.22, 0.06, 0.56),
        new THREE.Vector3(0.42, 0.06, 0.42),
      ]);
      const prod = new THREE.Mesh(
        trackGeo(geometries, new THREE.TubeGeometry(prodCurve, 16, 0.02, 6, false)),
        mats.primary
      );
      group.add(prod);

      const stringLeft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6)),
        mats.accent
      );
      stringLeft.rotation.z = Math.PI / 2;
      stringLeft.rotation.y = -0.35;
      stringLeft.position.set(-0.21, 0.065, 0.34);
      group.add(stringLeft);

      const stringRight = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.006, 0.006, 0.45, 6)),
        mats.accent
      );
      stringRight.rotation.z = Math.PI / 2;
      stringRight.rotation.y = 0.35;
      stringRight.position.set(0.21, 0.065, 0.34);
      group.add(stringRight);

      const bolt = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.01, 0.01, 0.46, 6)),
        mats.secondary
      );
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(0, 0.095, 0.45);
      group.add(bolt);

      const boltTip = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.026, 0.095, 4)),
        mats.blade
      );
      boltTip.rotation.x = Math.PI / 2;
      boltTip.position.set(0, 0.095, 0.72);
      group.add(boltTip);

      tipOffset.set(0, 0.095, 0.75);
      break;
    }

    case 'grenade': {
      gripEuler.set(0.2, 0, 0);
      const g = buildGrenadeBody(geometries, mats, 1.15);
      g.position.set(0, 0.05, 0.04);
      group.add(g);
      tipOffset.set(0, 0.16, 0.04);
      break;
    }

    case 'grenade_launcher': {
      // Heavy rotary-drum Grenade Launcher pointing cleanly forward (+Z), upright (+Y)
      gripEuler.set(0, 0, 0);

      const receiver = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.12, 0.15, 0.52)),
        mats.primary
      );
      receiver.position.set(0, 0.08, 0.22);
      group.add(receiver);

      const stock = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.08, 0.12, 0.3)),
        mats.grip
      );
      stock.position.set(0, 0.04, -0.14);
      group.add(stock);

      const pistolGrip = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.055, 0.15, 0.065)),
        mats.grip
      );
      pistolGrip.position.set(0, -0.04, 0.04);
      pistolGrip.rotation.x = -0.25;
      group.add(pistolGrip);

      const drum = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.115, 0.115, 0.18, 12)),
        mats.secondary
      );
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, 0.05, 0.26);
      group.add(drum);

      const barrel = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.058, 0.064, 0.48, 12)),
        mats.blade
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.095, 0.64);
      group.add(barrel);

      const muzzleRing = new THREE.Mesh(
        trackGeo(geometries, new THREE.TorusGeometry(0.066, 0.014, 6, 12)),
        mats.accent
      );
      muzzleRing.position.set(0, 0.095, 0.88);
      group.add(muzzleRing);

      const sight = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.036, 0.04, 0.12)),
        mats.accent
      );
      sight.position.set(0, 0.18, 0.32);
      group.add(sight);

      tipOffset.set(0, 0.095, 0.92);
      break;
    }

    case 'trident': {
      // Regal 3-pronged war Trident
      const shaft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.025, 0.028, 1.72, 8)),
        mats.primary
      );
      shaft.position.y = 0.42;
      group.add(shaft);

      const crossbar = new THREE.Mesh(
        trackGeo(geometries, new THREE.BoxGeometry(0.42, 0.055, 0.045)),
        mats.secondary
      );
      crossbar.position.y = 1.3;
      group.add(crossbar);

      const gem = new THREE.Mesh(
        trackGeo(geometries, new THREE.OctahedronGeometry(0.06, 0)),
        mats.accent
      );
      gem.position.y = 1.3;
      group.add(gem);

      const centerTine = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.048, 0.56, 4)),
        mats.blade
      );
      centerTine.scale.set(0.55, 1, 0.95);
      centerTine.position.y = 1.62;
      group.add(centerTine);

      for (const side of [-1, 1]) {
        const outerBase = new THREE.Mesh(
          trackGeo(geometries, new THREE.CylinderGeometry(0.018, 0.022, 0.24, 6)),
          mats.secondary
        );
        outerBase.position.set(side * 0.19, 1.42, 0);
        outerBase.rotation.z = side * -0.14;
        group.add(outerBase);

        const outerTip = new THREE.Mesh(
          trackGeo(geometries, new THREE.ConeGeometry(0.036, 0.36, 4)),
          mats.blade
        );
        outerTip.scale.set(0.55, 1, 0.9);
        outerTip.position.set(side * 0.2, 1.68, 0);
        outerTip.rotation.z = side * 0.08;
        group.add(outerTip);
      }

      tipOffset.set(0, 1.92, 0);
      break;
    }

    case 'shurikens': {
      // Creator exclusive: fan of 3 gleaming 4-point throwing stars held ready
      gripEuler.set(0.25, 0, 0);
      const offsets = [
        { x: 0, y: 0.08, z: 0.05, rz: 0, rx: 0.25 },
        { x: -0.09, y: 0.03, z: 0.02, rz: 0.42, rx: 0.35 },
        { x: 0.09, y: 0.03, z: 0.02, rz: -0.42, rx: 0.35 },
      ];
      for (const o of offsets) {
        const star = buildShurikenStar(geometries, mats, 0.95);
        star.position.set(o.x, o.y, o.z);
        star.rotation.set(o.rx, 0, o.rz);
        group.add(star);
      }
      tipOffset.set(0, 0.12, 0.2);
      break;
    }
  }

  enableShadows(group);

  return {
    group,
    weaponId: resolvedWeapon,
    tierId: resolvedTier,
    tipOffset,
    gripEuler,
    dispose() {
      for (const geo of geometries) {
        geo.dispose();
      }
      if (ownsMaterials) {
        mats.dispose();
      }
    },
  };
}

export function createProjectileMesh(
  weaponId: string,
  tierId = 'emerald',
  existingMaterials?: TierMaterialSet
): ProjectileModel {
  const resolvedWeapon = normalizeWeaponId(weaponId);
  const resolvedTier = normalizeTierId(tierId);
  const ownsMaterials = !existingMaterials;
  const mats = existingMaterials ?? getTierMaterials(resolvedTier);
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const group = new THREE.Group();
  group.name = `projectile_${resolvedWeapon}_${resolvedTier}`;

  // Reusable additive glowing trail material so projectiles pop clearly in 3D, 2.5D, and 2D!
  const trailMat = new THREE.MeshBasicMaterial({
    color: mats.palette.accentEmissive,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  extraMaterials.push(trailMat);

  let spinAxis: 'x' | 'y' | 'z' | 'none' = 'none';
  let spinSpeed = 0;

  switch (resolvedWeapon) {
    case 'bow': {
      const shaft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.015, 0.015, 0.96, 6)),
        mats.secondary
      );
      shaft.rotation.x = Math.PI / 2;
      group.add(shaft);

      const head = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.042, 0.16, 4)),
        mats.blade
      );
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.54;
      group.add(head);

      const fletchGeo = trackGeo(geometries, new THREE.BoxGeometry(0.095, 0.01, 0.18));
      const f1 = new THREE.Mesh(fletchGeo, mats.accent);
      f1.position.z = -0.38;
      group.add(f1);
      const f2 = new THREE.Mesh(fletchGeo, mats.accent);
      f2.position.z = -0.38;
      f2.rotation.z = Math.PI / 2;
      group.add(f2);

      // Glowing arrow wake trail
      const trail = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.065, 0.85, 6)),
        trailMat
      );
      trail.rotation.x = -Math.PI / 2;
      trail.position.z = -0.82;
      group.add(trail);
      break;
    }

    case 'crossbow': {
      const shaft = new THREE.Mesh(
        trackGeo(geometries, new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6)),
        mats.primary
      );
      shaft.rotation.x = Math.PI / 2;
      group.add(shaft);

      const head = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.048, 0.17, 4)),
        mats.blade
      );
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.4;
      group.add(head);

      const trail = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.075, 0.95, 6)),
        trailMat
      );
      trail.rotation.x = -Math.PI / 2;
      trail.position.z = -0.68;
      group.add(trail);
      spinAxis = 'z';
      spinSpeed = 12;
      break;
    }

    case 'grenade':
    case 'grenade_launcher': {
      const body = buildGrenadeBody(geometries, mats, 1.35);
      group.add(body);

      const fuseGlow = new THREE.Mesh(
        trackGeo(geometries, new THREE.SphereGeometry(0.11, 8, 6)),
        trailMat
      );
      fuseGlow.position.y = 0.22;
      group.add(fuseGlow);

      spinAxis = 'x';
      spinSpeed = 10;
      break;
    }

    case 'trident': {
      const sub = createWeaponMesh('trident', resolvedTier, mats);
      sub.group.rotation.x = Math.PI / 2;
      sub.group.position.z = -0.55;
      group.add(sub.group);

      const trail = new THREE.Mesh(
        trackGeo(geometries, new THREE.ConeGeometry(0.16, 1.2, 8)),
        trailMat
      );
      trail.rotation.x = -Math.PI / 2;
      trail.position.z = -1.35;
      group.add(trail);

      return {
        group,
        weaponId: resolvedWeapon,
        tierId: resolvedTier,
        spinAxis: 'z',
        spinSpeed: 8,
        dispose() {
          sub.dispose();
          for (const geo of geometries) geo.dispose();
          for (const m of extraMaterials) m.dispose();
          if (ownsMaterials) mats.dispose();
        },
      };
    }

    case 'shurikens': {
      const star = buildShurikenStar(geometries, mats, 1.48);
      group.add(star);

      // Bright spinning outer motion disc + inner ring so shurikens read crisply in 3D/2.5D/2D
      const halo = new THREE.Mesh(
        trackGeo(geometries, new THREE.RingGeometry(0.18, 0.34, 18)),
        trailMat
      );
      halo.rotation.x = -Math.PI / 2;
      halo.material.side = THREE.DoubleSide;
      group.add(halo);

      spinAxis = 'y';
      spinSpeed = 26;
      break;
    }

    default: {
      const crescent = new THREE.Mesh(
        trackGeo(geometries, new THREE.TorusGeometry(0.28, 0.036, 6, 14, Math.PI)),
        mats.accent
      );
      crescent.rotation.x = Math.PI / 2;
      group.add(crescent);
      break;
    }
  }

  enableShadows(group);

  return {
    group,
    weaponId: resolvedWeapon,
    tierId: resolvedTier,
    spinAxis,
    spinSpeed,
    dispose() {
      for (const geo of geometries) {
        geo.dispose();
      }
      for (const m of extraMaterials) {
        m.dispose();
      }
      if (ownsMaterials) {
        mats.dispose();
      }
    },
  };
}

interface WindBlastResourceCache {
  outerCrescentGeo: THREE.BufferGeometry;
  innerCrescentGeo: THREE.BufferGeometry;
  swirlRingGeo: THREE.BufferGeometry;
  slipstreamGeo: THREE.BufferGeometry;
  tealMat: THREE.MeshBasicMaterial;
  whiteMat: THREE.MeshBasicMaterial;
  cyanMat: THREE.MeshBasicMaterial;
  slipMat: THREE.MeshBasicMaterial;
}

let windBlastCache: WindBlastResourceCache | null = null;

function getWindBlastCache(): WindBlastResourceCache {
  if (windBlastCache) return windBlastCache;

  const outerCrescentGeo = new THREE.TorusGeometry(0.62, 0.085, 6, 18, Math.PI * 1.12);
  outerCrescentGeo.rotateX(Math.PI / 2);
  outerCrescentGeo.rotateY(-Math.PI * 0.56);

  const innerCrescentGeo = new THREE.TorusGeometry(0.46, 0.06, 6, 16, Math.PI * 1.05);
  innerCrescentGeo.rotateX(Math.PI / 2);
  innerCrescentGeo.rotateY(-Math.PI * 0.525);

  const swirlRingGeo = new THREE.TorusGeometry(0.32, 0.036, 6, 20);
  const slipstreamGeo = new THREE.ConeGeometry(0.28, 1.1, 8, 1, true);
  slipstreamGeo.rotateX(-Math.PI / 2);

  const tealMat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const whiteMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cyanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const slipMat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  windBlastCache = {
    outerCrescentGeo,
    innerCrescentGeo,
    swirlRingGeo,
    slipstreamGeo,
    tealMat,
    whiteMat,
    cyanMat,
    slipMat,
  };
  return windBlastCache;
}

/**
 * Creates a scratch-built procedural 3D swirling emerald-cyan/white Wind Blast crescent vortex
 * for Boss V (Shadow Gale), oriented along +Z with shared GPU geometries/materials,
 * zero PointLights, and zero black hulls.
 */
export function createWindBlastGroup(): THREE.Group {
  const c = getWindBlastCache();
  const group = new THREE.Group();
  group.name = 'shadow_gale_wind_blast';
  group.userData.sharedResources = true;

  const outerCrescent = new THREE.Mesh(c.outerCrescentGeo, c.tealMat);
  outerCrescent.position.z = 0.14;
  outerCrescent.rotation.z = 0.18;

  const innerCrescent = new THREE.Mesh(c.innerCrescentGeo, c.whiteMat);
  innerCrescent.position.z = -0.1;
  innerCrescent.rotation.z = -0.26;

  const swirlRing = new THREE.Mesh(c.swirlRingGeo, c.cyanMat);
  swirlRing.rotation.set(0.55, 0.35, 0);

  const slipstream = new THREE.Mesh(c.slipstreamGeo, c.slipMat);
  slipstream.position.z = -0.45;

  group.add(outerCrescent, innerCrescent, swirlRing, slipstream);
  return group;
}
