import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useGameStore } from '../store/gameStore';
import { createMaterialLibrary } from './materialFactory';
import { createArenaShowcase } from './models/arenaProps';

const DEFAULT_YAW = 0.35;
const DEFAULT_PITCH = 0.3;
const DEFAULT_RADIUS = 5.3;
const TARGET_Y = 1.05;

export function SceneViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phase = useGameStore((s) => s.phase);
  const showWireframe = useGameStore((s) => s.showWireframe);
  const cameraResetNonce = useGameStore((s) => s.cameraResetNonce);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const wireframeRef = useRef(showWireframe);
  wireframeRef.current = showWireframe;

  const orbitRef = useRef({
    yaw: DEFAULT_YAW,
    pitch: DEFAULT_PITCH,
    radius: DEFAULT_RADIUS,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const materialsRef = useRef<ReturnType<typeof createMaterialLibrary> | null>(null);

  useEffect(() => {
    materialsRef.current?.setWireframe(showWireframe);
  }, [showWireframe]);

  useEffect(() => {
    orbitRef.current.yaw = DEFAULT_YAW;
    orbitRef.current.pitch = DEFAULT_PITCH;
    orbitRef.current.radius = DEFAULT_RADIUS;
  }, [cameraResetNonce]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c090a);
    scene.fog = new THREE.FogExp2(0x0c090a, 0.068);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    // Procedural PMREM environment so PBR metals (steel blade, bronze rivets, iron) gleam cleanly
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // 3-point dramatic lighting rig (zero per-entity PointLights)
    const hemiLight = new THREE.HemisphereLight(0xaab8d6, 0x3b1d17, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffbf86, 2.8);
    keyLight.position.set(4.5, 6.8, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6e95d6, 1.8);
    rimLight.position.set(-5.2, 4.2, -4.6);
    scene.add(rimLight);

    const materials = createMaterialLibrary();
    materials.setWireframe(wireframeRef.current);
    materialsRef.current = materials;

    const showcase = createArenaShowcase(materials);
    scene.add(showcase.root);

    // Pointer orbit interaction
    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'arena') return;
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.yaw -= dx * 0.0075;
      orbitRef.current.pitch = Math.max(0.08, Math.min(1.15, orbitRef.current.pitch + dy * 0.006));
    };

    const onPointerUp = (e: PointerEvent) => {
      orbitRef.current.dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== 'arena') return;
      e.preventDefault();
      orbitRef.current.radius = Math.max(
        2.6,
        Math.min(9.5, orbitRef.current.radius + e.deltaY * 0.004)
      );
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    // Pre-allocated animation state (zero per-frame heap allocations)
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameCount = 0;
    let statsTimer = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) * 0.001, 0.1);
      lastTime = now;
      elapsed += dt;

      if (phaseRef.current === 'title') {
        orbitRef.current.yaw += dt * 0.24;
      }

      const { yaw, pitch, radius } = orbitRef.current;
      const cosPitch = Math.cos(pitch);
      camera.position.set(
        Math.sin(yaw) * cosPitch * radius,
        TARGET_Y + Math.sin(pitch) * radius,
        Math.cos(yaw) * cosPitch * radius
      );
      camera.lookAt(0, TARGET_Y, 0);

      // Subtle brazier flame flicker
      for (let i = 0; i < showcase.flames.length; i++) {
        const f = showcase.flames[i];
        const phaseOffset = i * 2.1;
        const pulse = 1 + Math.sin(elapsed * 9.5 + phaseOffset) * 0.1 + Math.cos(elapsed * 16 + phaseOffset) * 0.06;
        f.scale.set(1, pulse, 1);
        f.rotation.y = elapsed * 1.4 + phaseOffset;
      }

      renderer.render(scene, camera);

      frameCount++;
      statsTimer += dt;
      if (statsTimer >= 0.5) {
        const fps = Math.round(frameCount / statsTimer);
        useGameStore.getState().setTelemetry({
          fps,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        });
        frameCount = 0;
        statsTimer = 0;
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      showcase.dispose();
      materials.dispose();
      materialsRef.current = null;
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="scene-viewport"
      className="fixed inset-0 w-full h-full overflow-hidden"
    />
  );
}
