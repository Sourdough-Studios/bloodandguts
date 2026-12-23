import * as THREE from 'three';
import type { MaterialLibrary } from '../materialFactory';

export interface ArenaShowcaseRig {
  root: THREE.Group;
  flames: THREE.Object3D[];
  dispose: () => void;
}

function createGreatsword(materials: MaterialLibrary): THREE.Group {
  const sword = new THREE.Group();
  sword.name = 'ProceduralGreatsword';

  // Extruded tapered blade profile
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(0.11, 0.08);
  bladeShape.lineTo(0.085, 1.32);
  bladeShape.lineTo(0, 1.68);
  bladeShape.lineTo(-0.085, 1.32);
  bladeShape.lineTo(-0.11, 0.08);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.013);
  const bladeMesh = new THREE.Mesh(bladeGeo, materials.polishedSteel);
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  sword.add(bladeMesh);

  // Central dark fuller ridge
  const fullerGeo = new THREE.BoxGeometry(0.036, 1.15, 0.044);
  const fullerMesh = new THREE.Mesh(fullerGeo, materials.forgedIron);
  fullerMesh.position.set(0, 0.72, 0);
  sword.add(fullerMesh);

  // Swept crossguard
  const guardBarGeo = new THREE.BoxGeometry(0.62, 0.075, 0.11);
  const guardBar = new THREE.Mesh(guardBarGeo, materials.forgedIron);
  guardBar.position.set(0, 0.04, 0);
  guardBar.castShadow = true;
  sword.add(guardBar);

  // Guard side finials
  const finialGeo = new THREE.ConeGeometry(0.055, 0.16, 6);
  for (const dir of [-1, 1]) {
    const finial = new THREE.Mesh(finialGeo, materials.agedBronze);
    finial.position.set(dir * 0.34, 0.04, 0);
    finial.rotation.z = -dir * (Math.PI / 2);
    finial.castShadow = true;
    sword.add(finial);
  }

  // Leather-wrapped grip
  const gripGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.42, 10);
  const grip = new THREE.Mesh(gripGeo, materials.wornLeather);
  grip.position.set(0, -0.21, 0);
  grip.castShadow = true;
  sword.add(grip);

  // Bronze grip rings
  const ringGeo = new THREE.TorusGeometry(0.044, 0.01, 6, 12);
  for (const y of [-0.08, -0.21, -0.34]) {
    const ring = new THREE.Mesh(ringGeo, materials.agedBronze);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, y, 0);
    sword.add(ring);
  }

  // Faceted pommel
  const pommelGeo = new THREE.OctahedronGeometry(0.085, 0);
  const pommel = new THREE.Mesh(pommelGeo, materials.forgedIron);
  pommel.position.set(0, -0.47, 0);
  pommel.castShadow = true;
  sword.add(pommel);

  return sword;
}

function createWarShield(materials: MaterialLibrary): THREE.Group {
  const shield = new THREE.Group();
  shield.name = 'ProceduralWarShield';

  // Main crimson lacquered round body
  const bodyGeo = new THREE.CylinderGeometry(0.56, 0.58, 0.07, 24);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, materials.crimsonLacquer);
  body.castShadow = true;
  body.receiveShadow = true;
  shield.add(body);

  // Forged iron outer rim
  const rimGeo = new THREE.TorusGeometry(0.56, 0.045, 8, 24);
  const rim = new THREE.Mesh(rimGeo, materials.forgedIron);
  rim.castShadow = true;
  shield.add(rim);

  // Bronze rivets around rim
  const rivetGeo = new THREE.SphereGeometry(0.024, 6, 6);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const rivet = new THREE.Mesh(rivetGeo, materials.agedBronze);
    rivet.position.set(Math.cos(angle) * 0.49, Math.sin(angle) * 0.49, 0.042);
    shield.add(rivet);
  }

  // Central iron boss & spike
  const bossGeo = new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  bossGeo.rotateX(Math.PI / 2);
  const boss = new THREE.Mesh(bossGeo, materials.forgedIron);
  boss.position.set(0, 0, 0.03);
  boss.castShadow = true;
  shield.add(boss);

  const spikeGeo = new THREE.ConeGeometry(0.045, 0.22, 8);
  spikeGeo.rotateX(Math.PI / 2);
  const spike = new THREE.Mesh(spikeGeo, materials.polishedSteel);
  spike.position.set(0, 0, 0.22);
  spike.castShadow = true;
  shield.add(spike);

  return shield;
}

function createBrazier(materials: MaterialLibrary): { group: THREE.Group; flame: THREE.Group } {
  const group = new THREE.Group();
  group.name = 'ProceduralBrazier';

  // Tripod iron legs
  const legGeo = new THREE.CylinderGeometry(0.028, 0.036, 0.95, 6);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(legGeo, materials.forgedIron);
    leg.position.set(Math.cos(angle) * 0.16, 0.44, Math.sin(angle) * 0.16);
    leg.rotation.z = -Math.cos(angle) * 0.18;
    leg.rotation.x = Math.sin(angle) * 0.18;
    leg.castShadow = true;
    group.add(leg);
  }

  // Forged bowl
  const bowlGeo = new THREE.CylinderGeometry(0.28, 0.16, 0.22, 10);
  const bowl = new THREE.Mesh(bowlGeo, materials.forgedIron);
  bowl.position.set(0, 0.88, 0);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  // Glowing ember bed
  const emberGeo = new THREE.DodecahedronGeometry(0.18, 0);
  emberGeo.scale(1.15, 0.45, 1.15);
  const ember = new THREE.Mesh(emberGeo, materials.emberCore);
  ember.position.set(0, 0.99, 0);
  group.add(ember);

  // Stylized multi-cone flame group (animated in render loop)
  const flame = new THREE.Group();
  flame.position.set(0, 1.04, 0);

  const outerFlameGeo = new THREE.ConeGeometry(0.14, 0.44, 7);
  outerFlameGeo.translate(0, 0.22, 0);
  const outerFlame = new THREE.Mesh(outerFlameGeo, materials.flameOuter);
  flame.add(outerFlame);

  const innerFlameGeo = new THREE.ConeGeometry(0.075, 0.28, 6);
  innerFlameGeo.translate(0, 0.14, 0);
  const innerFlame = new THREE.Mesh(innerFlameGeo, materials.flameInner);
  flame.add(innerFlame);

  group.add(flame);

  return { group, flame };
}

export function createArenaShowcase(materials: MaterialLibrary): ArenaShowcaseRig {
  const root = new THREE.Group();
  root.name = 'BloodAndGutsArenaShowcase';
  const flames: THREE.Object3D[] = [];

  // Arena floor disc
  const floorGeo = new THREE.CylinderGeometry(7.5, 7.8, 0.35, 32);
  const floor = new THREE.Mesh(floorGeo, materials.darkStone);
  floor.position.set(0, -0.175, 0);
  floor.receiveShadow = true;
  root.add(floor);

  // Tiered octagonal stone plinth
  const baseTierGeo = new THREE.CylinderGeometry(1.95, 2.25, 0.36, 8);
  const baseTier = new THREE.Mesh(baseTierGeo, materials.carvedStone);
  baseTier.position.set(0, 0.18, 0);
  baseTier.castShadow = true;
  baseTier.receiveShadow = true;
  root.add(baseTier);

  const topTierGeo = new THREE.CylinderGeometry(1.42, 1.58, 0.3, 8);
  const topTier = new THREE.Mesh(topTierGeo, materials.carvedStone);
  topTier.position.set(0, 0.51, 0);
  topTier.castShadow = true;
  topTier.receiveShadow = true;
  root.add(topTier);

  // Crimson inlaid stone altar ring
  const altarRingGeo = new THREE.TorusGeometry(1.18, 0.035, 6, 8);
  altarRingGeo.rotateX(Math.PI / 2);
  altarRingGeo.rotateY(Math.PI / 8);
  const altarRing = new THREE.Mesh(altarRingGeo, materials.crimsonLacquer);
  altarRing.position.set(0, 0.67, 0);
  root.add(altarRing);

  // Greatsword driven blade-first into the center stone plinth
  const sword = createGreatsword(materials);
  sword.position.set(0, 2.02, 0);
  sword.rotation.set(0.06, 0.35, Math.PI + 0.05);
  root.add(sword);

  // Spiked war shield resting cleanly atop the upper plinth tier inside the altar ring
  const shield = createWarShield(materials);
  shield.position.set(0.54, 1.18, 0.36);
  shield.rotation.set(-0.28, -0.45, 0.06);
  root.add(shield);

  // Flanking forged-iron braziers
  const brazierCoords: [number, number][] = [
    [-2.05, -0.85],
    [2.05, -0.85],
  ];
  for (const [bx, bz] of brazierCoords) {
    const { group, flame } = createBrazier(materials);
    group.position.set(bx, 0, bz);
    root.add(group);
    flames.push(flame);
  }

  return {
    root,
    flames,
    dispose() {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
    },
  };
}
