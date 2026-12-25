# Blood and Guts — Application Map

> Living architecture map for **Blood and Guts** (`com.sourdoughstudios.bloodandguts`), maintained per Sourdough Studios policy.

## High-Level Architecture

```mermaid
flowchart TD
    Root["c:/Users/peter/bloodandguts"] --> App["app/ (Vite 7 + React 19 + TS)"]
    App --> UI["UI & HUD Layer (App.tsx + src/components/)"]
    App --> Store["State Store (src/store/gameStore.ts - Zustand)"]
    App --> Engine["Combat Simulation (src/game/combatEngine.ts & catalog.ts)"]
    App --> Audio["Procedural Web Audio (src/audio/soundEngine.ts)"]
    App --> Three["3D Engine (src/three/)"]
    Three --> Viewport["SceneViewport.tsx (Game Loop, 3D/2.5D/2D Camera, Input)"]
    Three --> Materials["materialFactory.ts (12-Tier PBR Materials)"]
    Three --> Models["models/ (Samurai Rig, 10 Weapons, Flat Grasslands Arena)"]
    Three --> VFX["vfx/combatVfx.ts (Lava Rise, Gold Shot, Air Burn, Potions, KO)"]
    UI <--> Store
    Viewport <--> Store
    Viewport --> Engine
    Viewport --> Audio
    Viewport --> Models
    Viewport --> VFX
    Models --> Materials
```

## Screens & Phases

| Phase | Components | Primary Controls & Features |
| --- | --- | --- |
| `title` | `SceneViewport`, `TitleScreen` | 3D Samurai turntable on flat grasslands, Profile Switcher (`Normal` 5 HP / `Peter (Admin)` 10 HP / `Acer (Creator)` 20 HP + ∞ Hydrobucks), 4 Combat Modes (`1v1`, `Free for All`, `Tournament`, `Shadow King`), `Team with Acer` toggle, View Mode pill (`3D` / `2.5D` / `2D`), Enter Battle & Armory CTAs |
| `armory` | `SceneViewport`, `ArmoryShopModal` | 4-tab Armory & Shop: 12 Armor Tiers (`Emerald` → `Golden Crown *`), 10 Weapons (`Sword`..`Shurikens ●` with Starter / `▲ Must Buy` / `* Win Only` / `● Creator Only`), 3 Special Abilities, 3 Counter Potions |
| `battle` | `SceneViewport`, `BattleHud`, `TouchControls`, `BattleOverlays` | Live 3D/2.5D/2D combat, `WASD`/Arrows + Mouse/Space + Shift Dash + `E`/`Q` Special + `1`/`2`/`3` Counter Potions + `V` View Mode cycle, Virtual Touch Joystick & buttons, `"Blood and Guts, Go!"` & `"<WEAPON> KO!"` banners, reactive counter-potion alerts, Victory/Defeat & Prize Drop summary |

## Core Modules

- **`app/src/game/types.ts` & `app/src/game/catalog.ts`** — Canonical definitions for all 12 Armor/Weapon Tiers, 10 Weapons (where your weapon is your display name), 3 Special Abilities (`Lava Rise`, `Air Burn`, `Gold Shot`), 3 Counter Potions (`Flame Resistance Potion`, `Water Bottle`, `Gold Resistance Potion`), Positions of Power (`5/10/15/20` hits), and 3 playable profiles.
- **`app/src/game/combatEngine.ts`** — Pure deterministic-friendly flat grasslands combat engine (radius 24), AI fighters, 1.5s special ability telegraph + reactive counter potion blocking, exact hit-based HP, KO event queue, 8-fighter Tournament bracket, and Victory Prize Drops.
- **`app/src/store/gameStore.ts`** — Persisted Zustand store (`localStorage`) managing profiles, Hydrobucks economy, shop unlocks, loadout, combat modes, `viewMode` (`3d | 2.5d | 2d`), match HUD snapshots, and callout banners.
- **`app/src/three/SceneViewport.tsx`** — Main 60 FPS Three.js WebGL loop: golden-hour lighting + `RoomEnvironment` PMREM reflections, smooth camera interpolation across `3D`, `2.5D`, and `2D` modes, hit-shake, input handling, and clean GPU disposal.
- **`app/src/three/materialFactory.ts`** — Procedural PBR canvas textures & shared materials for all 12 armor/weapon tiers.
- **`app/src/three/models/samuraiRig.ts` & `weapons3D.ts`** — Articulated 3D Samurai warrior (Kabuto helmet, Maedate crest, floating Golden Crown, dark horned Shadow King crest, Menpo, Sode, Do, Kusazuri, cape) and all 10 procedural 3D weapons + projectiles.
- **`app/src/three/models/grasslandsArena.ts`** — Flat sunlit grasslands arena with 820 instanced swaying grass tufts, cardinal Torii gates, stone lanterns, distant misty mountains, and drifting motes.
- **`app/src/three/vfx/combatVfx.ts`** — Pooled zero-allocation 3D VFX for Lava Rise, Gold Shot, Air Burn, Potion Counter Barrier, melee slashes, hit sparks, grenade explosions, and KO shockwaves.
- **`app/src/audio/soundEngine.ts`** — Procedural Web Audio API synthesizer with master DynamicsCompressor and distinct SFX for every weapon, special, potion counter, battle start, and KO.

## Future iOS / iPadOS Path (Capacitor)

The repository uses the standard Sourdough Studios `app/` layout with `app/capacitor.config.ts` pre-configured for `com.sourdoughstudios.bloodandguts`. When ready to target iOS:
1. Ensure repo is under `C:\Users\peter\Development\bloodandguts` (or update path when running `bootstrap-ios-ci.ps1`).
2. Run `npm install @capacitor/ios` and `npx cap add ios` inside `app/`.
3. Run the Sourdough Studios `bootstrap-ios-ci.ps1` and `provision-asc-app.mjs` scripts.
