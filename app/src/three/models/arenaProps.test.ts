import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMaterialLibrary } from '../materialFactory';
import { createArenaShowcase } from './arenaProps';

describe('Procedural 3D Arena Showcase Models', () => {
  it('builds valid procedural meshes with non-zero bounding box and flames', () => {
    const materials = createMaterialLibrary();
    const showcase = createArenaShowcase(materials);

    let meshCount = 0;
    let totalVertices = 0;

    showcase.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount++;
        const pos = obj.geometry.getAttribute('position');
        expect(pos).toBeDefined();
        totalVertices += pos.count;
      }
    });

    expect(meshCount).toBeGreaterThanOrEqual(20);
    expect(totalVertices).toBeGreaterThan(500);
    expect(showcase.flames.length).toBe(2);

    const bounds = new THREE.Box3().setFromObject(showcase.root);
    const size = new THREE.Vector3();
    bounds.getSize(size);
    expect(size.x).toBeGreaterThan(4);
    expect(size.y).toBeGreaterThan(2);
    expect(size.z).toBeGreaterThan(4);

    showcase.dispose();
    materials.dispose();
  });

  it('toggles wireframe across all procedural materials cleanly', () => {
    const materials = createMaterialLibrary();
    expect(materials.forgedIron.wireframe).toBe(false);
    materials.setWireframe(true);
    expect(materials.forgedIron.wireframe).toBe(true);
    expect(materials.flameOuter.wireframe).toBe(true);
    materials.setWireframe(false);
    expect(materials.forgedIron.wireframe).toBe(false);
    materials.dispose();
  });
});
