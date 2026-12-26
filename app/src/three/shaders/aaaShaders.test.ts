import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {
  applyOkamiRimHatchShader,
  createTsushimaGrassMaterial,
  updateOkamiRimColor,
  updateTsushimaGrassUniforms,
  WoodblockInkPostShader,
  type GrassMood,
  type OkamiUniforms,
} from './aaaShaders';

const ALL_MOODS: GrassMood[] = ['day', 'sunset', 'twilight', 'shadow_king'];

describe('AAA Open-Source-Inspired GLSL Shaders', () => {
  describe('1. Ghost of Tsushima / Breath of the Wild Instanced Grass Wind Shader', () => {
    it('creates a ShaderMaterial with complete GLSL sources, multi-tone meadow variation, and uniforms', () => {
      const mat = createTsushimaGrassMaterial();

      expect(mat).toBeInstanceOf(THREE.ShaderMaterial);
      expect(mat.side).toBe(THREE.DoubleSide);
      expect(mat.vertexShader.trim().length).toBeGreaterThan(200);
      expect(mat.fragmentShader.trim().length).toBeGreaterThan(200);

      // Verify key GLSL features are present
      expect(mat.vertexShader).toContain('instanceMatrix');
      expect(mat.vertexShader).toContain('pow(hFactor, 1.8)');
      expect(mat.vertexShader).toContain('uBlasts[4]');
      expect(mat.vertexShader).toContain('uWindDir');
      expect(mat.vertexShader).toContain('uWindStrength');
      expect(mat.vertexShader).toContain('vMeadowPatch');

      expect(mat.fragmentShader).toContain('uBaseColor');
      expect(mat.fragmentShader).toContain('uTipColor');
      expect(mat.fragmentShader).toContain('uPlumeColor');
      expect(mat.fragmentShader).toContain('uFogColor');
      expect(mat.fragmentShader).toContain('uFogDensity');
      expect(mat.fragmentShader).toContain('vWindCrest');
      expect(mat.fragmentShader).toContain('vMeadowPatch');

      // Verify uniform types & defaults
      expect(mat.uniforms.uTime.value).toBe(0);
      expect(mat.uniforms.uWindDir.value).toBeInstanceOf(THREE.Vector2);
      expect(mat.uniforms.uWindStrength.value).toBeGreaterThan(0);
      expect(Array.isArray(mat.uniforms.uBlasts.value)).toBe(true);
      expect(mat.uniforms.uBlasts.value).toHaveLength(4);
      for (const slot of mat.uniforms.uBlasts.value as THREE.Vector4[]) {
        expect(slot).toBeInstanceOf(THREE.Vector4);
        expect(slot.w).toBe(0);
      }

      expect(() => mat.dispose()).not.toThrow();
    });

    it('updates time, all 4 moods, blasts, and fog uniforms with zero object replacement', () => {
      const mat = createTsushimaGrassMaterial('day');
      const baseColorRef = mat.uniforms.uBaseColor.value as THREE.Color;
      const fogColorRef = mat.uniforms.uFogColor.value as THREE.Color;
      const blast0Ref = (mat.uniforms.uBlasts.value as THREE.Vector4[])[0];

      for (const mood of ALL_MOODS) {
        updateTsushimaGrassUniforms(mat, {
          time: 3.5,
          mood,
          blasts: [
            { x: 4.0, z: -2.5, radius: 6.5, strength: 1.2 },
            { x: -3.0, z: 5.0, radius: 5.0, strength: 0.8 },
          ],
          fogColor: 0x112233,
          fogDensity: 0.009,
        });

        expect(mat.uniforms.uTime.value).toBe(3.5);
        expect(mat.userData.grassMood).toBe(mood);
        // Same Color/Vector4 object references mutated in-place (zero per-frame allocs)
        expect(mat.uniforms.uBaseColor.value).toBe(baseColorRef);
        expect(mat.uniforms.uFogColor.value).toBe(fogColorRef);
        expect(fogColorRef.getHex()).toBe(0x112233);
        expect(mat.uniforms.uFogDensity.value).toBe(0.009);
        expect((mat.uniforms.uBlasts.value as THREE.Vector4[])[0]).toBe(blast0Ref);
        expect(blast0Ref.x).toBe(4.0);
        expect(blast0Ref.y).toBe(-2.5);
        expect(blast0Ref.z).toBe(6.5);
        expect(blast0Ref.w).toBe(1.2);
        // Unused slots reset to 0 strength
        expect((mat.uniforms.uBlasts.value as THREE.Vector4[])[2].w).toBe(0);
        expect((mat.uniforms.uBlasts.value as THREE.Vector4[])[3].w).toBe(0);
      }

      mat.dispose();
    });
  });

  describe('2. Tsushima / BotW / Okami Fresnel Rim-Light Shader (Standard + Toon)', () => {
    it('supports MeshStandardMaterial and MeshToonMaterial cleanly with hatchStrength = 0.0 default', () => {
      const targets = [
        new THREE.MeshStandardMaterial({ color: 0x1e8a59, metalness: 0.7, roughness: 0.32 }),
        new THREE.MeshToonMaterial({ color: 0x1e8a59 }),
      ];

      for (const mat of targets) {
        applyOkamiRimHatchShader(mat, {
          rimColor: 0xffd27d,
          rimStrength: 0.68,
        });

        const okamiUniforms = mat.userData.okamiUniforms as OkamiUniforms;
        expect(okamiUniforms).toBeDefined();
        expect(okamiUniforms.uOkamiRimColor.value.getHex()).toBe(0xffd27d);
        expect(okamiUniforms.uOkamiRimStrength.value).toBe(0.68);
        // Default hatchStrength is 0.0 -> zero harsh black line artifacts!
        expect(okamiUniforms.uOkamiHatchStrength.value).toBe(0.0);
        expect(mat.customProgramCacheKey()).toBe('okami-rim-hatch-v2');

        // Simulate Three.js onBeforeCompile invocation
        const mockShader = {
          uniforms: {} as Record<string, THREE.IUniform>,
          vertexShader: 'void main() {}',
          fragmentShader: [
            '#include <common>',
            'void main() {',
            '#include <lights_fragment_end>',
            '#include <dithering_fragment>',
            '}',
          ].join('\n'),
        };
        mat.onBeforeCompile(
          mockShader as unknown as THREE.WebGLProgramParametersWithUniforms,
          {} as THREE.WebGLRenderer
        );

        expect(mockShader.uniforms.uOkamiRimColor).toBe(okamiUniforms.uOkamiRimColor);
        expect(mockShader.uniforms.uOkamiRimStrength).toBe(okamiUniforms.uOkamiRimStrength);
        expect(mockShader.uniforms.uOkamiHatchStrength).toBe(okamiUniforms.uOkamiHatchStrength);
        expect(mockShader.fragmentShader).toContain('uniform vec3 uOkamiRimColor;');
        expect(mockShader.fragmentShader).toContain('okamiCrispRim');

        // Zero-allocation rim color update
        const colorObj = okamiUniforms.uOkamiRimColor.value;
        updateOkamiRimColor(mat, 0xff2436, 0.95);
        expect(okamiUniforms.uOkamiRimColor.value).toBe(colorObj);
        expect(okamiUniforms.uOkamiRimColor.value.getHex()).toBe(0xff2436);
        expect(okamiUniforms.uOkamiRimStrength.value).toBe(0.95);

        expect(() => mat.dispose()).not.toThrow();
      }
    });

    it('is idempotent when applied twice to the same material', () => {
      const mat = new THREE.MeshStandardMaterial({ color: 0xcf2e17 });
      applyOkamiRimHatchShader(mat, { rimColor: 0xffaa44, rimStrength: 0.5 });
      const firstHook = mat.onBeforeCompile;
      applyOkamiRimHatchShader(mat, { rimColor: 0x66ccff, rimStrength: 0.85 });

      expect(mat.onBeforeCompile).toBe(firstHook);
      const uniforms = mat.userData.okamiUniforms as OkamiUniforms;
      expect(uniforms.uOkamiRimColor.value.getHex()).toBe(0x66ccff);
      expect(uniforms.uOkamiRimStrength.value).toBe(0.85);
      expect(uniforms.uOkamiHatchStrength.value).toBe(0.0);

      mat.dispose();
    });
  });

  describe('3. Painterly Washi & Cinematic Warm Bloom Post-Processing Shader', () => {
    it('defaults uEdgeStrength to 0.0 (zero black outlines), softens paper grain, and includes warm bloom', () => {
      expect(WoodblockInkPostShader.vertexShader.trim().length).toBeGreaterThan(50);
      expect(WoodblockInkPostShader.fragmentShader.trim().length).toBeGreaterThan(300);

      const expectedUniforms = [
        'tDiffuse',
        'uResolution',
        'uTime',
        'uEdgeStrength',
        'uPaperStrength',
        'uVignetteStrength',
        'uImpactFlash',
        'uBloomStrength',
        'uWarmTint',
      ] as const;

      for (const name of expectedUniforms) {
        expect(WoodblockInkPostShader.uniforms).toHaveProperty(name);
        expect(WoodblockInkPostShader.fragmentShader).toContain(name);
      }

      // Phase A: Zero black outline lines & silky soft washi paper grain
      expect(WoodblockInkPostShader.uniforms.uEdgeStrength.value).toBe(0.0);
      expect(WoodblockInkPostShader.uniforms.uPaperStrength.value).toBe(0.045);
      expect(WoodblockInkPostShader.uniforms.uBloomStrength.value).toBeGreaterThan(0.15);

      const pass = new ShaderPass(WoodblockInkPostShader);
      expect(pass.material).toBeInstanceOf(THREE.ShaderMaterial);
      expect(pass.uniforms.uResolution.value).toBeInstanceOf(THREE.Vector2);
      expect(pass.uniforms.uWarmTint.value).toBeInstanceOf(THREE.Color);
      expect(pass.uniforms.uEdgeStrength.value).toBe(0.0);
      expect(pass.uniforms.uImpactFlash.value).toBe(0);

      // Cloned uniforms must not mutate the shared shader template
      pass.uniforms.uImpactFlash.value = 0.9;
      expect(WoodblockInkPostShader.uniforms.uImpactFlash.value).toBe(0);

      expect(() => pass.dispose()).not.toThrow();
    });
  });
});
