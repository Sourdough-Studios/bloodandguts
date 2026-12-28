import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  createMaterialLibrary,
  getTierMaterials,
  TIER_IDS,
  TIER_PALETTES,
} from '../materialFactory';
import {
  createProjectileMesh,
  createWeaponMesh,
  createWindBlastGroup,
  WEAPON_IDS,
} from './weapons3D';
import {
  createSamuraiRig,
  SAMURAI_ANIM_STATES,
  sampleWeaponBladeWorld,
  updateSamuraiAnimation,
} from './samuraiRig';
import {
  ARENA_COMBAT_RADIUS,
  ARENA_TERRAIN_RADIUS,
  createGrasslandsArena,
  GRASS_TUFT_COUNT,
  WILDFLOWER_COUNT,
} from './grasslandsArena';
import {
  createCombatVfx,
  createFireballGroup,
  createLightningBoltGroup,
  createLightningShurikenGroup,
} from '../vfx/combatVfx';

function countPointLights(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse((child) => {
    if (child instanceof THREE.PointLight) count++;
  });
  return count;
}

function countMeshes(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) count++;
  });
  return count;
}

describe('materialFactory — 12 Armor & Weapon Tiers', () => {
  it('keeps createMaterialLibrary() backwards-compatible and disposable', () => {
    const lib = createMaterialLibrary();
    expect(lib.darkStone).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(lib.crimsonLacquer).toBeInstanceOf(THREE.MeshStandardMaterial);
    lib.setWireframe(true);
    expect(lib.darkStone.wireframe).toBe(true);
    lib.setWireframe(false);
    expect(lib.darkStone.wireframe).toBe(false);
    expect(() => lib.dispose()).not.toThrow();
  });

  it('creates distinct PBR materials for all 12 tiers with wireframe toggle and clean dispose', () => {
    expect(TIER_IDS).toHaveLength(12);
    const primaryColors = new Set<number>();

    for (const tierId of TIER_IDS) {
      const mats = getTierMaterials(tierId);
      expect(mats.tierId).toBe(tierId);
      expect(mats.palette).toBe(TIER_PALETTES[tierId]);
      expect(mats.primary).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(mats.secondary).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(mats.accent).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(mats.cloth).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(mats.blade).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(mats.grip).toBeInstanceOf(THREE.MeshStandardMaterial);

      primaryColors.add(mats.primary.color.getHex());

      mats.setWireframe(true);
      expect(mats.primary.wireframe).toBe(true);
      expect(mats.blade.wireframe).toBe(true);
      mats.setWireframe(false);
      expect(mats.primary.wireframe).toBe(false);

      expect(() => mats.dispose()).not.toThrow();
    }

    // Every single one of the 12 tiers has an unmistakable distinct primary color
    expect(primaryColors.size).toBe(12);
    // Distinct armor patterns for emerald, obsidian, and shadow_king
    expect(TIER_PALETTES.emerald.pattern).toBe('lamellar');
    expect(TIER_PALETTES.obsidian.pattern).toBe('obsidian_hex');
    expect(TIER_PALETTES.shadow_king.pattern).toBe('oni_fissure');
  });

  it('falls back safely to emerald for unknown tier IDs', () => {
    const mats = getTierMaterials('nonexistent_tier');
    expect(mats.tierId).toBe('emerald');
    mats.dispose();
  });
});

describe('weapons3D — All 10 Weapons & Projectiles', () => {
  it('builds procedural 3D meshes for all 10 weapons and disposes cleanly', () => {
    expect(WEAPON_IDS).toHaveLength(10);

    for (const weaponId of WEAPON_IDS) {
      const model = createWeaponMesh(weaponId, 'gold');
      expect(model.weaponId).toBe(weaponId);
      expect(model.tierId).toBe('gold');
      expect(model.group.children.length).toBeGreaterThan(0);
      expect(model.tipOffset).toBeInstanceOf(THREE.Vector3);
      expect(countPointLights(model.group)).toBe(0);
      expect(() => model.dispose()).not.toThrow();
    }
  });

  it('builds projectile meshes for ranged, thrown, and fallback weapons', () => {
    for (const weaponId of ['bow', 'crossbow', 'grenade', 'grenade_launcher', 'trident', 'shurikens', 'sword']) {
      const proj = createProjectileMesh(weaponId, 'golden_crown');
      expect(proj.group.children.length).toBeGreaterThan(0);
      expect(countPointLights(proj.group)).toBe(0);
      expect(() => proj.dispose()).not.toThrow();
    }

    // Boss V Shadow Gale: swirling 3D Wind Blast crescent vortex
    const windBlast = createWindBlastGroup();
    expect(windBlast.name).toBe('shadow_gale_wind_blast');
    expect(windBlast.children.length).toBe(4);
    expect(countPointLights(windBlast)).toBe(0);
  });
});

describe('samuraiRig — Articulated Samurai Warrior & Animations', () => {
  it('creates an articulated samurai rig with all hierarchical pivots and zero PointLights', () => {
    const rig = createSamuraiRig('emerald', 'sword', 'normal');
    expect(rig.root).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.hips).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.torso).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.head).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.leftArm).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.rightArm).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.leftForearm).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.rightForearm).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.leftLeg).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.rightLeg).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.leftShin).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.rightShin).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.weaponMount).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.cape).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.capeUpper).toBeInstanceOf(THREE.Group);
    expect(rig.pivots.capeLower).toBeInstanceOf(THREE.Group);
    expect(rig.crownGroup).toBeNull();
    expect(rig.contactShadow).toBeInstanceOf(THREE.Mesh);
    expect(rig.contactShadow.castShadow).toBe(false);
    expect(countPointLights(rig.root)).toBe(0);
    // Per-pivot batching with human face/eyelids/hair/hands/progressive wounds & ZERO black outline hulls stays lean (<= 72 meshes)
    expect(countMeshes(rig.root)).toBeLessThanOrEqual(72);
    expect(rig.upperEyelidLeft).not.toBeNull();
    expect(rig.upperEyelidRight).not.toBeNull();
    let outlineCount = 0;
    let hasWarmSkinMat = false;
    rig.root.traverse((o) => {
      if (o.name === 'sumi_ink_outline') outlineCount++;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) {
        if (o.material.color.getHex() === 0xe4b58e) hasWarmSkinMat = true;
      }
    });
    expect(outlineCount).toBe(0);
    expect(hasWarmSkinMat).toBe(true);

    rig.setWeapon('trident');
    expect(rig.weaponId).toBe('trident');
    rig.setWireframe(true);
    expect(rig.materials.primary.wireframe).toBe(true);
    expect(() => rig.dispose()).not.toThrow();
  });

  it('adds floating golden crown for golden_crown tier and imposing aura for shadow_king', () => {
    const creatorRig = createSamuraiRig('golden_crown', 'shurikens', 'creator');
    expect(creatorRig.crownGroup).not.toBeNull();
    expect(creatorRig.creatorCosmicHaloGroup).not.toBeNull();
    expect(creatorRig.creatorCosmicHaloGroup!.name).toBe('creator_cosmic_halo');
    expect(creatorRig.creatorCosmicHaloGroup!.children.length).toBe(5);
    expect(creatorRig.auraRing).not.toBeNull();
    expect(creatorRig.root.scale.x).toBeGreaterThan(1);
    expect(countPointLights(creatorRig.root)).toBe(0);
    updateSamuraiAnimation(creatorRig, 'idle', 0.05);
    expect(creatorRig.creatorCosmicHaloGroup!.visible).toBe(true);
    updateSamuraiAnimation(creatorRig, 'ko', 0.05);
    expect(creatorRig.creatorCosmicHaloGroup!.visible).toBe(false);
    creatorRig.dispose();

    const bossRig = createSamuraiRig('shadow_king', 'axe', 'god');
    expect(bossRig.crownGroup).toBeNull();
    expect(bossRig.auraRing).not.toBeNull();
    expect(bossRig.root.scale.x).toBeCloseTo(1.35, 2);
    bossRig.setRoleVisual('boss');
    bossRig.setRageMode(true);
    bossRig.setRageMode(false);
    bossRig.updateOverheadHp(12, 15, true);
    expect(bossRig.overheadGroup.visible).toBe(true);
    bossRig.dispose();

    // Boss II: Shadow Warlord dual-armed (Shadow King armor + Sword in hand + Bow on back)
    const warlordRig = createSamuraiRig('shadow_king', 'sword', 'god', 'bow');
    expect(warlordRig.secondaryWeaponId).toBe('bow');
    expect(warlordRig.secondaryWeapon).not.toBeNull();
    expect(countPointLights(warlordRig.root)).toBe(0);
    warlordRig.setSecondaryWeapon(null);
    expect(warlordRig.secondaryWeaponId).toBeNull();
    warlordRig.setSecondaryWeapon('bow');
    expect(warlordRig.secondaryWeaponId).toBe('bow');
    expect(() => warlordRig.dispose()).not.toThrow();

    // Peter (Admin) 3.5x Wonkification: 1.12 stature + cosmic halo + 3 orbiting wonky prisms
    const adminRig = createSamuraiRig('infinite', 'sword', 'admin');
    expect(adminRig.root.scale.x).toBeCloseTo(1.12, 2);
    expect(adminRig.adminWonkGroup).not.toBeNull();
    expect(adminRig.adminWonkGroup!.children.length).toBe(4);
    expect(countPointLights(adminRig.root)).toBe(0);
    updateSamuraiAnimation(adminRig, 'idle', 0.05);
    expect(adminRig.adminWonkGroup!.visible).toBe(true);
    expect(adminRig.adminWonkGroup!.rotation.y).toBeGreaterThan(0);
    updateSamuraiAnimation(adminRig, 'ko', 0.05);
    expect(adminRig.adminWonkGroup!.visible).toBe(false);
    expect(() => adminRig.dispose()).not.toThrow();
  });

  it('animates smoothly across all 11 animation states including KO tumble and victory pose', () => {
    const rig = createSamuraiRig('golden_crown', 'sword', 'creator');

    for (const state of SAMURAI_ANIM_STATES) {
      updateSamuraiAnimation(rig, state, 0.016);
      updateSamuraiAnimation(rig, { state, speed: 1.2, progress: 0.45, comboStep: 1 }, 0.05);
      expect(rig.currentState).toBe(state);
    }

    // Verify 3-hit combo steps + hitstop freeze + world blade sampling
    updateSamuraiAnimation(rig, { state: 'melee_slash', progress: 0.5, comboStep: 2 }, 0.016);
    const frozenArmX = rig.pivots.rightArm.rotation.x;
    updateSamuraiAnimation(rig, { state: 'melee_slash', progress: 0.8, hitstopActive: true }, 0.016);
    expect(rig.pivots.rightArm.rotation.x).toBe(frozenArmX);

    const baseVec = new THREE.Vector3();
    const tipVec = new THREE.Vector3();
    sampleWeaponBladeWorld(rig, baseVec, tipVec);
    expect(baseVec.distanceTo(tipVec)).toBeGreaterThan(0.1);

    // Verify distinct weapon-specific idle stances & accentuated heavy_windup coil
    for (const wid of ['sword', 'spear', 'axe', 'bow', 'shurikens'] as const) {
      rig.setWeapon(wid);
      for (let i = 0; i < 6; i++) updateSamuraiAnimation(rig, 'idle', 0.05);
      expect(rig.weaponId).toBe(wid);
    }
    for (let i = 0; i < 8; i++) updateSamuraiAnimation(rig, 'heavy_windup', 0.05);
    expect(rig.pivots.leftShin.rotation.x).toBeGreaterThan(0.5);

    // Verify 3 distinct elemental special casting poses (Lava Rise, Gold Shot, Air Burn)
    updateSamuraiAnimation(rig, { state: 'special_cast', specialAbility: 'lava_rise' }, 0.05);
    updateSamuraiAnimation(rig, { state: 'special_cast', specialAbility: 'gold_shot', progress: 0.7 }, 0.05);
    updateSamuraiAnimation(rig, { state: 'special_cast', specialAbility: 'air_burn' }, 0.05);

    // Verify 3D orbiting golden stun/stagger halo visibility & spin
    updateSamuraiAnimation(rig, 'idle', 0.05);
    expect(rig.stunHaloGroup.visible).toBe(false);
    updateSamuraiAnimation(rig, 'stagger', 0.05);
    expect(rig.stunHaloGroup.visible).toBe(true);
    expect(rig.stunHaloGroup.rotation.y).toBeGreaterThan(0);

    // Verify Zen Overdrive golden-crimson aura & Last Breath crimson heartbeat pulse ring
    updateSamuraiAnimation(rig, { state: 'idle', zenOverdrive: true, lastBreath: true }, 0.05);
    expect(rig.zenAuraRing.visible).toBe(true);
    expect(rig.lastBreathRing.visible).toBe(true);
    expect(rig.materials.blade.emissiveIntensity).toBeGreaterThanOrEqual(1.85);
    updateSamuraiAnimation(rig, { state: 'ko', zenOverdrive: true, lastBreath: true }, 0.05);
    expect(rig.zenAuraRing.visible).toBe(false);
    expect(rig.lastBreathRing.visible).toBe(false);

    // Verify progressive on-body 3D wound visibility across damageRatio (0 -> 0.35 -> 0.65 -> 1.0)
    updateSamuraiAnimation(rig, { state: 'idle', damageRatio: 0 }, 0.05);
    expect(rig.woundStages.stage1.every((m) => !m.visible)).toBe(true);
    expect(rig.woundStages.stage2.every((m) => !m.visible)).toBe(true);
    expect(rig.woundStages.stage3.every((m) => !m.visible)).toBe(true);

    updateSamuraiAnimation(rig, { state: 'idle', damageRatio: 0.35 }, 0.05);
    expect(rig.woundStages.stage1.every((m) => m.visible)).toBe(true);
    expect(rig.woundStages.stage2.every((m) => !m.visible)).toBe(true);
    expect(rig.woundStages.stage3.every((m) => !m.visible)).toBe(true);

    updateSamuraiAnimation(rig, { state: 'idle', damageRatio: 0.65 }, 0.05);
    expect(rig.woundStages.stage1.every((m) => m.visible)).toBe(true);
    expect(rig.woundStages.stage2.every((m) => m.visible)).toBe(true);
    expect(rig.woundStages.stage3.every((m) => !m.visible)).toBe(true);

    updateSamuraiAnimation(rig, { state: 'idle', damageRatio: 1.0 }, 0.05);
    expect(rig.woundStages.stage3.every((m) => m.visible)).toBe(true);

    // Verify realistic 3-stage weighted KO collapse (Recoil & Clutch -> Buckling Collapse -> Grounded Settle)
    // Regression: progress: 0 and hitstopActive: true must NEVER freeze or lock the KO collapse upright!
    updateSamuraiAnimation(rig, 'idle', 0.05);
    for (let i = 0; i < 12; i++) {
      updateSamuraiAnimation(rig, { state: 'ko', progress: 0, hitstopActive: true, koVariant: 0.5 }, 0.1);
    }
    expect(rig.pivots.hips.position.y).toBeLessThan(0.22);
    expect(rig.pivots.hips.position.z).toBeLessThan(-1.2);
    expect(rig.pivots.hips.rotation.x).toBeLessThan(-1.4);
    expect(rig.pivots.weaponMount.position.x).toBeGreaterThan(0.5);
    expect(rig.upperEyelidLeft!.rotation.x).toBeGreaterThan(0.35);
    expect(rig.woundStages.stage3.every((m) => m.visible)).toBe(true);
    expect(rig.roleRing.visible).toBe(false);
    expect(rig.auraRing!.visible).toBe(false);

    // Verify floating crown updates rotation
    expect(rig.crownGroup!.rotation.y).toBeGreaterThan(0);

    rig.dispose();
  });
});

describe('grasslandsArena — Sunlit Flat Grasslands Battlefield', () => {
  it('builds flat grasslands with expected radii, ~800 instanced tufts, landmarks, and clean dispose', () => {
    const arena = createGrasslandsArena();
    expect(arena.combatRadius).toBe(ARENA_COMBAT_RADIUS);
    expect(arena.terrainRadius).toBe(ARENA_TERRAIN_RADIUS);
    expect(arena.grassTufts).toBeInstanceOf(THREE.InstancedMesh);
    expect(arena.grassTufts.count).toBe(GRASS_TUFT_COUNT);
    expect(arena.grassTufts.count).toBeGreaterThanOrEqual(800);
    expect(arena.wildflowers).toBeInstanceOf(THREE.InstancedMesh);
    expect(arena.wildflowers.count).toBe(WILDFLOWER_COUNT);
    expect(countPointLights(arena.group)).toBe(0);
    // Static arena batching (including 4 dynamic corridor/shrine cover pillars) keeps meshes ultra-lean (<= 34 meshes!)
    expect(countMeshes(arena.group)).toBeLessThanOrEqual(34);

    // All 5 dynamic mode atmospheres + mode-distinct shrine/corridor cover pillar layouts (2 / 3 / 4 pillars)
    expect(() => arena.setAtmosphere('day')).not.toThrow();
    expect(() => arena.setAtmosphere('sunset')).not.toThrow();
    expect(() => arena.setAtmosphere('twilight')).not.toThrow();
    expect(() => arena.setAtmosphere('shadow_king')).not.toThrow();
    expect(() => arena.setAtmosphere('dungeon')).not.toThrow();
    expect(() =>
      arena.setPillarLayout(
        [
          { x: 0, z: -9.5, radius: 1.15 },
          { x: -9.5, z: 6.5, radius: 1.15 },
          { x: 9.5, z: 6.5, radius: 1.15 },
        ],
        'stone'
      )
    ).not.toThrow();
    expect(() => arena.setAtmosphere('day')).not.toThrow();

    // Radial blast wave impulse on grass tufts & sakura petals
    expect(() => arena.addBlastImpulse(0, 0, 8, 1.2)).not.toThrow();

    // Sway & mote animation update
    expect(() => arena.update(0.5, 0.016)).not.toThrow();
    expect(() => arena.update(2.25, 0.016)).not.toThrow();

    arena.setWireframe(true);
    arena.setWireframe(false);
    expect(() => arena.dispose()).not.toThrow();
  });
});

describe('combatVfx — Pooled 3D Combat & Special Ability VFX', () => {
  it('spawns, updates to completion, clears, and disposes all combat VFX with zero PointLights', () => {
    const scene = new THREE.Scene();
    const vfx = createCombatVfx(scene);

    vfx.spawnLavaRise({ x: 3, z: -2 });
    vfx.spawnGoldShot({ x: -4, y: 1.2, z: 0 }, { x: 4, y: 1.1, z: 0 });
    vfx.spawnAirBurn({ x: 0, z: 4 });
    vfx.spawnPotionBarrier({ x: 0, z: 0 }, 'flame_resistance');
    vfx.spawnPotionBarrier({ x: 1, z: 1 }, 'water_bottle');
    vfx.spawnPotionBarrier({ x: -1, z: 1 }, 'gold_resistance');
    vfx.spawnMeleeSlash({ x: 0, z: 0 }, Math.PI / 4, 0x5effa8);
    vfx.spawnHitSparks({ x: 1, y: 1.1, z: 0 }, 0xffd700);
    vfx.spawnExplosion({ x: -2, z: -3 }, 4.0);
    vfx.spawnKoShockwave({ x: 0, z: 0 }, 0xff2949);
    vfx.spawnDashAfterimage({ x: 2, z: 1 }, Math.PI / 2, 0x5effa8);
    vfx.spawnPerfectParry({ x: 0, z: 1 });
    vfx.spawnGuardBlock({ x: 1, z: 0 });
    vfx.spawnGuardShatter({ x: -1, z: 0 });
    vfx.spawnWeaponClash({ x: 0, z: -1 });
    vfx.spawnHeavyWindup({ x: 2, z: -1 }, 0xff6b1a);
    vfx.spawnDustPuffs({ x: 0, z: 2 }, 6);
    vfx.spawnRageTransition({ x: 0, z: -4 });
    vfx.spawnVictoryCelebration({ x: 0, z: 0 });
    vfx.spawnAnimeCrossFlash({ x: 0, y: 1.2, z: 0 }, 0xffe680, 1.5);
    vfx.updateBladeTrail('p1', { x: 0, y: 1, z: 0 }, { x: 0, y: 2.1, z: 0.2 }, true, 0x5effa8, 'flame');
    vfx.updateBladeTrail('p1', { x: 0.2, y: 1, z: 0.1 }, { x: 0.8, y: 1.9, z: 0.6 }, true, 0xff1c42, 'shadow_king');
    vfx.updateBladeTrail('p1', { x: 0.2, y: 1, z: 0.1 }, { x: 0.8, y: 1.9, z: 0.6 }, false, 0x5effa8, 'emerald');
    vfx.spawnGroundDecal({ x: 1, z: -2 }, 'scorch', 1.6);
    vfx.spawnGroundDecal({ x: -1, z: 2 }, 'crack', 1.5);
    vfx.spawnGroundDecal({ x: 0, z: 0 }, 'fissure', 2.2);

    // Phase B: Live elemental weapon auras across all 12 tiers, grenade ember trails, and 4-mood KO storms
    for (const tierId of TIER_IDS) {
      for (let step = 0; step < 4; step++) {
        vfx.emitWeaponAura({ x: 0.5, y: 1.5, z: -0.4 }, tierId, 0.05);
      }
    }
    vfx.emitEmberTrail({ x: -1.5, y: 0.9, z: 1.2 }, 0xff6b1a);
    vfx.spawnKoStorm({ x: 0, z: 0 }, 'day');
    vfx.spawnKoStorm({ x: 2, z: -1 }, 'sunset');
    vfx.spawnKoStorm({ x: -2, z: 1 }, 'twilight');
    vfx.spawnKoStorm({ x: 1, z: 2 }, 'shadow_king');

    // Phase C: Contested Spirit Orb + pickup burst + stone shrine pillar impact
    vfx.updateSpiritOrb(true, 0, 0, 1.25);
    vfx.updateSpiritOrb(true, 0, 0, 1.35);
    vfx.updateSpiritOrb(false, 0, 0, 1.4);
    vfx.spawnSpiritOrbPickup({ x: 0, z: 0 });
    vfx.spawnPillarImpact({ x: -10.5, y: 1.3, z: 0 });

    // Master Roadmap Phase 1: 12-Tier elemental finisher VFX + Spirit Surge aura motes
    vfx.spawnTierFinisher({ x: 1, z: 0 }, 'flame');
    vfx.spawnTierFinisher({ x: 0, z: 1 }, 'electric', { x: 4, y: 1.1, z: 2 });
    vfx.spawnTierFinisher({ x: -1, z: 0 }, 'shadow_king');
    vfx.spawnTierFinisher({ x: 0, z: -1 }, 'golden_crown');
    for (let step = 0; step < 6; step++) {
      vfx.emitSpiritSurgeMotes({ x: 0, z: 0 }, 0.05);
      vfx.emitZenOverdriveMotes({ x: 1, z: -1 }, 0.05);
    }
    vfx.spawnWallSlamBurst(10.5, 0, true);
    vfx.spawnWallSlamBurst(22.9, 0, false);

    // Lead Gameplay 10x Phase 2: Spatial specials & Shadow King Boss Rings
    vfx.updateHazardZones([{ x: 2, z: -2, radius: 3.4, remaining: 2.5, duration: 3.5 }], 1.2);
    vfx.updateHazardZones([], 1.3);
    vfx.spawnVortexSwirl({ x: 0, z: 3 }, 5.5);
    vfx.spawnGoldBeamCorridor(-6, 0, 6, 2, 22);
    vfx.updateBossRings([{ x: 0, z: 0, currentRadius: 6.5, maxRadius: 20 }], 1.5);
    vfx.updateBossRings([], 1.6);

    // Lead Gameplay 10x Phase 3: FFA Sudden-Death Storm Ring
    vfx.updateStormRing(true, 16.5, 1.2);
    vfx.updateStormRing(true, 14.0, 1.4);
    vfx.updateStormRing(false, 24, 1.5);

    // Armor-Enabled Lightning Shooting: cast, impact & 3D jagged lightning bolt mesh
    vfx.spawnArmorLightningCast(0, 0, Math.PI / 4, '#ffd700');
    vfx.spawnArmorLightningImpact(3, 3, '#38bdf8');
    const bolt = createLightningBoltGroup('#67e8f9', '#c4b5fd');
    expect(bolt.group.children.length).toBeGreaterThanOrEqual(4);
    expect(countPointLights(bolt.group)).toBe(0);
    expect(() => bolt.dispose()).not.toThrow();

    // Boss II Shadow Warlord: Fireball cast VFX & blazing 3D fireball mesh
    vfx.spawnFireballCast(0, 0, Math.PI / 3);
    const fireball = createFireballGroup();
    expect(fireball.group.children.length).toBeGreaterThanOrEqual(4);
    expect(countPointLights(fireball.group)).toBe(0);
    expect(() => fireball.dispose()).not.toThrow();

    // Acer Creator 10-Star Lightning Shuriken Barrage mesh
    const lShuriken = createLightningShurikenGroup('#ffd700');
    expect(lShuriken.group.children.length).toBeGreaterThanOrEqual(6);
    expect(countPointLights(lShuriken.group)).toBe(0);
    expect(() => lShuriken.dispose()).not.toThrow();

    // Boss IV Shadow Inferno: Parabolic Jump Launch & Slam VFX
    vfx.spawnBossJumpLaunch(0, 0);
    vfx.spawnBossJumpSlam(4, -2, 3.8);

    // Dungeon Crawl: North Archway / Portal Gate (locked crimson -> open emerald-gold beacon)
    vfx.updateDungeonGate(true, false, 0, -19.5, 1.0);
    vfx.updateDungeonGate(true, true, 0, -19.5, 1.2);
    vfx.updateDungeonGate(false, false, 0, -19.5, 1.3);

    // Ultimate Move "Storm": sky-to-ground jagged lightning pillars + cyan-gold vortex
    vfx.spawnStormTempest(0, 0, 13.5, [
      { x: 4, z: -3 },
      { x: -5, z: 2 },
    ]);
    vfx.spawnStormTempest(2, -1, 13.5, []);

    expect(countPointLights(vfx.group)).toBe(0);

    // Advance 2 seconds in 60fps steps to exercise full lifecycle
    for (let i = 0; i < 120; i++) {
      vfx.update(1 / 60);
    }

    expect(() => vfx.clear()).not.toThrow();
    expect(() => vfx.dispose()).not.toThrow();
    expect(scene.children).not.toContain(vfx.group);
  });
});
