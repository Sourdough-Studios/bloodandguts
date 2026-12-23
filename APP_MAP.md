# Blood and Guts — Application Map

> Living architecture map for **Blood and Guts** (`com.sourdoughstudios.bloodandguts`), maintained per Sourdough Studios policy.

## High-Level Architecture

```mermaid
flowchart TD
    Root["c:/Users/peter/bloodandguts"] --> App["app/ (Vite 7 + React 19 + TS)"]
    App --> UI["UI & HUD Layer (App.tsx, Tailwind v4)"]
    App --> Store["State Store (src/store/gameStore.ts - Zustand)"]
    App --> Three["3D Engine (src/three/)"]
    Three --> Viewport["SceneViewport.tsx (WebGLRenderer, Lighting, Orbit/Stage Cam)"]
    Three --> Materials["materialFactory.ts (Procedural PBR Textures & Shared Materials)"]
    Three --> Models["models/ (Scratch-Built Procedural 3D Assets)"]
    UI <--> Store
    Viewport <--> Store
    Viewport --> Models
    Models --> Materials
```

## Screens & Modes

| Phase | Purpose | Primary Controls |
| --- | --- | --- |
| `title` | Atmospheric 3D showcase stage with title overlay | Enter Arena, Model Inspect toggle |
| `arena` | Live interactive 3D viewport with camera orbit & debug HUD | Drag/Pinch orbit, Wireframe toggle, Stats toggle, Reset Camera, Back to Title |

## Core Modules

- **`app/src/three/SceneViewport.tsx`** — Manages `THREE.WebGLRenderer`, ACES Filmic tone mapping, 3-point lighting rig, interactive pointer/touch orbit camera, `ResizeObserver`, and GPU resource teardown.
- **`app/src/three/materialFactory.ts`** — Generates procedural canvas PBR textures (stone grain, brushed iron, crimson lacquer) and tracks disposable resources.
- **`app/src/three/models/arenaProps.ts`** — Scratch-built procedural 3D starter kit (octagonal stone arena plinth, iron war-blade, spiked round shield, torch braziers).
- **`app/src/store/gameStore.ts`** — Central Zustand store for game phase, camera/debug toggles, and live renderer telemetry.

## Future iOS / iPadOS Path (Capacitor)

The repository uses the standard Sourdough Studios `app/` layout with `app/capacitor.config.ts` pre-configured for `com.sourdoughstudios.bloodandguts`. When ready to target iOS:
1. Ensure repo is under `C:\Users\peter\Development\bloodandguts` (or update path when running `bootstrap-ios-ci.ps1`).
2. Run `npm install @capacitor/ios` and `npx cap add ios` inside `app/`.
3. Run the Sourdough Studios `bootstrap-ios-ci.ps1` and `provision-asc-app.mjs` scripts.
