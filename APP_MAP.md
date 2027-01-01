# Blood and Guts — Application Map

> Living architecture map for **Blood and Guts** (`com.sourdoughstudios.bloodandguts`), created from Acer Stanley's `DESIGN_DOC.md`.

## High-Level Architecture

```mermaid
flowchart TD
    Root["bloodandguts/"] --> App["app/ (Vite 7 + React 19 + TS 5.9 + Tailwind v4)"]
    App --> UI["UI & HUD Layer (App.tsx + src/components/)"]
    App --> Store["Persisted State Store (src/store/gameStore.ts - Zustand)"]
    App --> Engine["Combat Simulation (src/game/combatEngine.ts & catalog.ts)"]
    App --> Audio["Procedural Audio & Haptics (src/audio/)"]
    Audio --> Music["musicEngine.ts (Adaptive Japanese Soundtrack)"]
    Audio --> SFX["soundEngine.ts (Convolver + Layered Combat SFX)"]
    Audio --> Haptics["hapticsEngine.ts (Capacitor + Web Multi-Pulse Haptics)"]
    App --> Three["3D WebGL Engine (src/three/)"]
    Three --> Viewport["SceneViewport.tsx (60 FPS Loop, EffectComposer, 3D/Ortho-2.5D/2D Cameras, Input)"]
    Three --> Shaders["shaders/aaaShaders.ts (Woodblock Post + Warm Bloom, Fresnel Rim, Tsushima Grass)"]
    Three --> Weather["weather/weatherSystem.ts (Moods: God-Rays, Slanted Rain, Leaves, Ash, Lightning)"]
    Three --> Materials["materialFactory.ts (12-Tier Painterly Metallic-Lacquer PBR, Zero Black Lines)"]
    Three --> Models["models/ (Human Samurai Rig, Wounds, Weighted KO Collapse, 10 Weapons, Living Grasslands)"]
    Three --> VFX["vfx/combatVfx.ts (GPU Particles, Storm Pillars, Smoke Clouds, Blood Pools, Blade Trails)"]
    UI <--> Store
    Viewport <--> Store
    Viewport --> Engine
    Viewport --> Audio
    Viewport --> Models
    Viewport --> VFX
    Models --> Materials
```

## Screens & Phases (`100dvh` Mobile & Responsive)

| Phase | Components | Primary Controls & Features |
| --- | --- | --- |
| `title` | `SceneViewport`, `TitleScreen` | Hero 3D Samurai turntable on living grasslands; **Desktop (`lg+`)** side-rails; **Mobile (`< lg`)** zero-scroll bottom dock (`Mode/Profile` drawer + `Enter Battle` + `Armory`); Profile Switcher (`Normal Challenger` 5 Hits · `Peter (Admin)` 10 Hits + `WONK ×3.5` + Cosmic Admin Halo · `Acer (Creator)` 30 Hits + `∞` HB + 10× Storm Shurikens + Golden Crown + Cosmic Halo, gated behind hashed unlock codes); **9 Combat Modes** (`1v1 Duel`, `Free for All`, `Tournament`, `Shadow King`, `Shadow Warlord II`, `Shadow Storm III`, `Shadow Inferno IV`, `Shadow Gale V`, `Dungeon` Floor 100) + `Team with Acer` toggle; `Sparring Dojo`; View Mode pill (`3D` / `2.5D` / `2D`) |
| `armory` | `SceneViewport`, `ArmoryShopModal` | Live 3D samurai preview + 4 tabs (`Armor` 12 tiers with Creator-Only Golden Crown, `Weapons` 10 weapons, `Specials` 3 abilities, `Counter Potions` 3 reactive potions); `Escape` close + native touch scrolling |
| `battle` | `SceneViewport`, `BattleHud`, `TouchControls`, `BattleOverlays` | Live 3D / 2.5D / 2D combat; **Samurai RPS Moveset** (3-Hit Auto-Combo, Hold-to-Heavy Guard-Break, Guard & Perfect Parry + Riposte, Dash-Strike, Weapon Clash/Standoff, Flow/Zen Overdrive); **Storm Ultimate** (`[Q]` / `STORM` button on Shadow King & Golden Crown armor — one-shot sky-to-ground lightning); **Rechargeable Full-Screen Smoke Bomb** (`[C]` / `SMOKE` button — full-arena smoke shroud, blinds opponents `4.0s` + deals `1` hit/sec blind damage, never blinds user; `0s` recharge for Acer Creator); mobile touch cluster + Pause/Settings menu + Victory/Defeat overlays |

## Core Modules

- **`app/src/game/types.ts` & `app/src/game/catalog.ts`** — Canonical definitions for all 12 Armor/Weapon Tiers (including Creator-Only `golden_crown`), 10 Weapons (your weapon is your display name, including `shurikens` at `13.5u` Storm range), 3 Special Abilities (`Lava Rise`, `Air Burn`, `Gold Shot`), 3 Counter Potions, Positions of Power (`5/10/15/30` hits), and 9 Combat Modes.
- **`app/src/game/combatEngine.ts`** — Combat simulation (radius `24`): 3-hit auto-combo, 150ms action input buffer, Wall/Pillar-Slam physics, Guard/Perfect Parry + Projectile Deflect-Back, Armor-Enabled Lightning & Fireballs, Storm Ultimate (`STORM_RADIUS = 13.5`), Rechargeable Smoke Bomb + per-second blind DoT, Elite `god`-rank `15`-HP 1v1 Duelists, 4 Shadow Bosses (`shadow_king`, `shadow_warlord`, `shadow_storm`, `shadow_inferno` with Jump Slam, `shadow_gale` with Wind Blasts & Jump Shot), and 100-floor `dungeon` with `+5` HP North Portal Gate.
- **`app/src/store/gameStore.ts`** — Persisted Zustand store (`localStorage` `bloodandguts_save_v1`) managing profiles, hashed Creator/Admin unlock gates, Hydrobucks economy, shop unlocks, loadout, combat modes, `viewMode`, audio/haptics/accessibility settings, and match HUD snapshots.
- **`app/src/three/SceneViewport.tsx`** — 60 FPS WebGL loop (`EffectComposer` + `WoodblockInkPostShader` with `uEdgeStrength = 0.0`, DPR capped at `2`, zero per-frame allocations, clean GPU disposal): dynamic weather/lighting moods, Perspective `3D` / Orthographic `2.5D` / Overhead `2D` cameras, Storm lightning pillars, Smoke Bomb popups, KO ground-thud dust + expanding blood pools, and floating popups.
- **`app/src/three/models/samuraiRig.ts` & `weapons3D.ts`** — Articulated human-faced Samurai (animated eyelids/blinking, elbows, knees, 2-segment spring cape, Kabuto, floating Golden Crown, Peter Cosmic Admin Halo, Acer Cosmic Halo, **progressive 3-stage 3D on-body wounds**, hunched wounded posture, and **weighted 3-stage KO collapse**) + 10 procedural 3D weapons, Lightning Shurikens, Wind Blasts (`createWindBlastGroup`), Lightning Bolts, and Fireballs.
- **`app/src/three/vfx/combatVfx.ts`** — Zero-allocation pooled VFX: 512-slot Dual-Blend GPU particle pool, directional arterial blood splatter, wound drips, organic `'blood_splat'` & expanding `'blood_pool'` ground decals, billowing arena-wide 3D smoke clouds, Storm lightning pillars, blade ribbon trails, and multi-wave Specials.
- **`app/src/audio/musicEngine.ts`, `soundEngine.ts`, & `hapticsEngine.ts`** — 100% procedural Web Audio adaptive soundtrack, layered SFX (including `playStormCast` and `playSmokeBomb`), and Capacitor/Web haptics.
