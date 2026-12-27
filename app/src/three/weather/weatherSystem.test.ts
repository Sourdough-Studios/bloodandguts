import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createWeatherSystem,
  LIGHTING_PRESETS,
  type WeatherMood,
} from './weatherSystem';

const ALL_MOODS: WeatherMood[] = ['day', 'sunset', 'twilight', 'shadow_king', 'dungeon'];

describe('Procedural Dynamic Weather & Lighting System', () => {
  it('exports complete curated AAA LIGHTING_PRESETS for all 4 moods', () => {
    for (const mood of ALL_MOODS) {
      const preset = LIGHTING_PRESETS[mood];
      expect(preset).toBeDefined();
      expect(preset.sunPos).toHaveLength(3);
      expect(preset.rimPos).toHaveLength(3);
      expect(preset.sunIntensity).toBeGreaterThan(1.5);
      expect(preset.rimIntensity).toBeGreaterThan(1.0);
      expect(preset.fogDensity).toBeGreaterThan(0.004);
      expect(preset.toneMappingExposure).toBeGreaterThan(0.95);
    }
  });

  it('stays strictly within <= 8 total meshes (well under 16) with zero PointLights', () => {
    const scene = new THREE.Scene();
    const weather = createWeatherSystem(scene);

    let meshCount = 0;
    let pointLightCount = 0;
    weather.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) meshCount++;
      if (obj instanceof THREE.PointLight) pointLightCount++;
    });

    expect(meshCount).toBeGreaterThanOrEqual(4);
    expect(meshCount).toBeLessThanOrEqual(8);
    expect(meshCount).toBeLessThanOrEqual(16);
    expect(pointLightCount).toBe(0);

    weather.dispose();
  });

  it('switches cleanly across all 4 moods with expected active layers and finite transforms', () => {
    const scene = new THREE.Scene();
    const weather = createWeatherSystem(scene);

    const findLayer = (name: string) => weather.group.getObjectByName(name);

    for (const mood of ALL_MOODS) {
      weather.setMood(mood);
      expect(weather.getMood()).toBe(mood);

      // Step multiple frames with moving player position
      for (let f = 0; f < 10; f++) {
        const res = weather.update(f * 0.05, 0.05, f * 1.2, -f * 0.8);
        expect(Number.isFinite(res.lightningFlash)).toBe(true);
        expect(res.lightningFlash).toBeGreaterThanOrEqual(0);
        expect(res.lightningFlash).toBeLessThanOrEqual(1);
      }

      if (mood === 'day') {
        expect(findLayer('weather_god_rays')?.visible).toBe(true);
        expect(findLayer('weather_wind_particles')?.visible).toBe(true);
        expect(findLayer('weather_rain_streaks')?.visible).toBe(false);
        expect(findLayer('weather_eclipse_embers')?.visible).toBe(false);
      } else if (mood === 'sunset') {
        expect(findLayer('weather_god_rays')?.visible).toBe(true);
        expect(findLayer('weather_mist_ribbons')?.visible).toBe(true);
        expect(findLayer('weather_wind_particles')?.visible).toBe(true);
        expect(findLayer('weather_rain_streaks')?.visible).toBe(false);
      } else if (mood === 'twilight') {
        expect(findLayer('weather_god_rays')?.visible).toBe(false);
        expect(findLayer('weather_mist_ribbons')?.visible).toBe(true);
        expect(findLayer('weather_rain_streaks')?.visible).toBe(true);
        expect(findLayer('weather_splash_ripples')?.visible).toBe(true);
        expect(findLayer('weather_eclipse_embers')?.visible).toBe(false);
      } else if (mood === 'dungeon') {
        expect(findLayer('weather_god_rays')?.visible).toBe(false);
        expect(findLayer('weather_mist_ribbons')?.visible).toBe(true);
        expect(findLayer('weather_wind_particles')?.visible).toBe(true);
        expect(findLayer('weather_eclipse_embers')?.visible).toBe(true);
        expect(findLayer('weather_rain_streaks')?.visible).toBe(false);
      } else {
        expect(findLayer('weather_god_rays')?.visible).toBe(false);
        expect(findLayer('weather_mist_ribbons')?.visible).toBe(true);
        expect(findLayer('weather_wind_particles')?.visible).toBe(true);
        expect(findLayer('weather_eclipse_embers')?.visible).toBe(true);
        expect(findLayer('weather_rain_streaks')?.visible).toBe(false);
      }
    }

    weather.dispose();
  });

  it('triggers and decays lightning flashes cleanly including custom crimson eclipse color', () => {
    const scene = new THREE.Scene();
    const weather = createWeatherSystem(scene);

    weather.setMood('shadow_king');
    weather.triggerLightningFlash(0xff2a1f);

    const peak = weather.update(0.016, 0.016, 0, 0);
    expect(peak.lightningFlash).toBeGreaterThan(0.8);
    expect(peak.lightningColor).toBe(0xff2a1f);

    // Advance past flash duration (~0.52s)
    let settled = peak;
    for (let i = 0; i < 40; i++) {
      settled = weather.update(0.016 * (i + 2), 0.02, 0, 0);
    }
    expect(settled.lightningFlash).toBe(0);

    // Verify automatic sheet-lightning triggers in twilight within 12s
    weather.setMood('twilight');
    let maxAutoFlash = 0;
    for (let i = 0; i < 240; i++) {
      const r = weather.update(i * 0.05, 0.05, 0, 0);
      if (r.lightningFlash > maxAutoFlash) maxAutoFlash = r.lightningFlash;
    }
    expect(maxAutoFlash).toBeGreaterThan(0.5);

    weather.dispose();
  });

  it('toggles wireframe and removes group cleanly on dispose', () => {
    const scene = new THREE.Scene();
    const weather = createWeatherSystem(scene);

    expect(scene.children).toContain(weather.group);

    weather.setWireframe(true);
    weather.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        expect((obj.material as THREE.MeshBasicMaterial).wireframe).toBe(true);
      }
    });

    weather.setWireframe(false);
    weather.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        expect((obj.material as THREE.MeshBasicMaterial).wireframe).toBe(false);
      }
    });

    weather.dispose();
    expect(scene.children).not.toContain(weather.group);
  });
});
