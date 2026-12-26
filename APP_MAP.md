# Blood and Guts — Application Map

> Living architecture map for **Blood and Guts** (`com.sourdoughstudios.bloodandguts`), created from Acer Stanley's `DESIGN_DOC.md`, deployed live at **https://bloodandguts.sourdough-studios.workers.dev**.

## High-Level Architecture

```mermaid
flowchart TD
    Root["c:/Users/peter/bloodandguts"] --> App["app/ (Vite 7 + React 19 + TS 5.9 + Tailwind v4)"]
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
    Three --> Weather["weather/weatherSystem.ts (4 Moods: God-Rays, Slanted Rain, Leaves, Ash, Lightning)"]
    Three --> Materials["materialFactory.ts (12-Tier Painterly Metallic-Lacquer PBR, Zero Black Lines)"]
    Three --> Models["models/ (Articulated Samurai Rig + 3-Beat KO Collapse, 10 Weapons, Living Grasslands + Cover Pillars)"]
    Three --> VFX["vfx/combatVfx.ts (GPU Particles, Weapon Auras, KO Storms, Spirit Orb, Multi-Wave Specials)"]
    UI <--> Store
    Viewport <--> Store
    Viewport --> Engine
    Viewport --> Audio
    Viewport --> Models
    Viewport --> VFX
    Models --> Materials
```

## Screens & Phases (`100dvh` iOS Safari & 6-Viewport Responsive)

| Phase | Components | Primary Controls & Features |
| --- | --- | --- |
| `title` | `SceneViewport`, `TitleScreen` | Hero 3D Samurai turntable on living grasslands; **Desktop (`lg+`)** spacious side-rails; **Mobile (`< lg`)** zero-scroll bottom dock (`Mode/Profile` drawer + `Enter Battle` + `Armory`) keeping 55%+ of the live 3D samurai unobstructed even on `375x600` iPhone SE Safari; Profile Switcher (`Normal` 5 Hits · `Peter (Admin)` 10 Hits · `Acer (Creator)` 20 Hits + `∞` Hydrobucks + Shurikens + Golden Crown + Gold Shot); 4 Combat Modes (`1v1`, `Free for All`, `Tournament`, `Shadow King`) + `Team with Acer` toggle; View Mode pill (`3D` / `2.5D` / `2D`) |
| `armory` | `SceneViewport`, `ArmoryShopModal` | Desktop split-screen Armory with live 3D samurai preview on the left; 4 tabs (`Armor` 12 tiers worst→best with `* Win Only` Golden Crown, `Weapons` 10 weapons with Starter / `▲ Must Buy` / `* Win Only` / `● Creator Only`, `Specials` 3 abilities, `Counter Potions` 3 reactive potions at 20 HB); `Escape` close + native `touch-action: pan-y` iOS scrolling |
| `battle` | `SceneViewport`, `BattleHud`, `TouchControls`, `BattleOverlays` | Live 3D / 2.5D Smash-style / True 90° Overhead 2D combat; **Samurai RPS Moveset** (3-Hit Rhythmic Auto-Combo, True Hold-to-Heavy `>=220ms` Guard-Break with blade charge glow & mobile SVG progress ring, `F`/RMB/`BLK` Guard & Perfect Parry with `95ms` hitstop + Parry Riposte, Dash-Strike Iaijutsu lunge, Simultaneous Weapon Clash + `0.35s` Standoff, Flow Combo); **Streamlined 7-Button Mobile Touch Cluster** (`ATK HOLD=HVY`, `DASH`, `SPEC`, `BLK`, 3 compact Counter Potions with Contextual Spotlight); multi-touch battle zoom lock (`gesturestart`/`touchmove` prevention); Battle Pause/Settings Menu with persisted Music Volume, SFX Volume, Tactile Haptics, High-Contrast, Reduced Motion, and hidden dev Wireframe toggle; `LAST HIT!` climax pulse; Shadow King Phase 2 Rage & Intro Camera Sweep; Victory Hero Slow-Orbit + Golden Celebration Burst + Style Rank (`S/A/B`) & Highlights |

## Core Modules

- **`app/src/game/types.ts` & `app/src/game/catalog.ts`** — Canonical definitions for all 12 Armor/Weapon Tiers, 10 Weapons (where your weapon is your display name), 3 Special Abilities (`Lava Rise`, `Air Burn`, `Gold Shot`), 3 Counter Potions (`Flame Resistance Potion`, `Water Bottle`, `Gold Resistance Potion`), Positions of Power (`5/10/15/20` hits), and 3 playable profiles.
- **`app/src/game/combatEngine.ts`** — Deterministic-friendly flat grasslands combat engine (radius 24): 3-hit auto-combo with `3.8u` melee target-magnetism and dynamic hit-type i-frames (`0.22s` combo / `0.65s` finisher/heavy), all 10 distinct weapon tactical loops, Guard/Perfect Parry + **Perfect-Parry Projectile Deflect-Back** (`1.35x` ricochet), Heavy Guard-Break, Weapon Clash/Standoff/Flow, **3-Shot Ranged Volley Rhythm** (Dash-cancelable), **Smart Anti-Spam AI** (side-dash, guard/deflect, diagonal rush-down, reactive counter potions), **2 Mid-Arena Cover Pillars** (`ARENA_PILLARS` at `(±10.5, 0)`), **Contested Center-Ring Spirit Orbs** (`+40%` Special + `+1` Guard), Turf-Skid knockback, `LAST HIT!` climax, Shadow King Phase 2 Rage (`<=50% HP`), 8-fighter 3-round Tournament bracket, and Style Rank (`S/A/B`) Victory Prize Drops.
- **`app/src/store/gameStore.ts`** — Persisted Zustand store (`localStorage` `bloodandguts_save_v1`) managing profiles, Hydrobucks economy, shop unlocks, loadout, combat modes, `viewMode`, `paused`, `musicVolume`, `sfxVolume`, `hapticsEnabled`, `reducedMotion`, `highContrast`, match HUD snapshots (including `spiritOrb`), and callout banners.
- **`app/src/three/SceneViewport.tsx`** — 60 FPS WebGL loop (`EffectComposer` + `RenderPass` + `WoodblockInkPostShader` with `uEdgeStrength = 0.0` & mood-synced warm bloom + `OutputPass`, DPR capped at `2`, zero per-frame allocations, clean GPU disposal): 4 dynamic weather/lighting moods (`day`, `sunset`, `twilight`, `shadow_king`) + `RoomEnvironment` PMREM reflections, true Perspective `3D` / Orthographic `2.5D` / Overhead `2D` cameras, Shadow King intro sweep, Victory hero slow-orbit, mouse aim reticle + grenade blast preview, live weapon auras, Spirit Orb + pillar/deflect/turf-skid VFX, KO ground-thud dust burst, 12-slot zero-re-render floating popups, and off-screen edge arrows.
- **`app/src/three/shaders/aaaShaders.ts` & `app/src/three/weather/weatherSystem.ts`** — Painterly `WoodblockInkPostShader` (zero black outlines, soft washi grain, 4-tap warm bloom), `applyOkamiRimHatchShader` (silky Ghost of Tsushima / BotW Fresnel rim-glow), `createTsushimaGrassMaterial` (multi-tone sunlit meadow), and 4-mood `createWeatherSystem` (volumetric god-rays, Hiroshige slanted rain + ground ripples, drifting mist, maple/sakura gusts, volcanic ash, lightning flashes).
- **`app/src/three/materialFactory.ts`** — Procedural `256x256` painterly metallic-lacquer PBR materials (albedo + bump + roughness + Fresnel rim, zero black outlines) for all 12 armor/weapon tiers.
- **`app/src/three/models/samuraiRig.ts` & `weapons3D.ts`** — Full-body articulated 3D Samurai (zero `BackSide` outline hulls, `<=45` meshes, elbows, knees, 2-segment spring cape, Kabuto, curved Maedate, floating Golden Crown, Shadow King horns, grounded radial contact shadow, overhead HP bar) with 3-phase Anticipation→Whip→Follow-Through curve engine, hitstop rig-freeze, archetype 3-hit choreography, 3 distinct elemental special poses, **dramatic 3-beat fall-to-the-ground KO death collapse** (warriors remain lying flat on the grass), and all 10 procedural 3D weapons + projectiles.
- **`app/src/three/models/grasslandsArena.ts`** — Living sunlit flat grasslands with painterly `MeshStandardMaterial`s, drifting cloud shadows, 820 instanced Tsushima grass tufts + 160 perimeter wildflowers reacting to a 4-slot radial blast-impulse ring buffer, **2 weathered mid-arena stone shrine cover pillars** (`(±10.5, 0)`), curved Torii gates + `Shimenawa`, animated stone lanterns, multi-branch Sakura/Maple/Pine trees, misty mountains, and fog-free celestial sun/moon/eclipse.
- **`app/src/three/vfx/combatVfx.ts`** — Zero-allocation pooled VFX: 512-slot Dual-Blend GPU particle pool with ground-bouncing sparks, **12-tier live elemental weapon-tip auras**, grenade ember trails, **mood-aware KO storms** (sakura / maple / rain-mist / ember vortex), **3D floating Spirit Orb + pickup burst**, granite **pillar impact** chips/sparks, 6×16-segment blade ribbon trails, 16-slot ground decals, multi-wave Lava Rise / Solar Rail-Cannon Gold Shot / 7-ring Air Burn firestorm, and Victory celebration burst.
- **`app/src/audio/musicEngine.ts`, `soundEngine.ts`, & `hapticsEngine.ts`** — 100% procedural Web Audio Adaptive Samurai Soundtrack (Title Hirajoshi Koto/Shakuhachi, Battle Taiko/Shamisen + Flow/Last-Hit escalation, Shadow King Boss + Phase 2 Rage, `visibilitychange` auto-suspend), outdoor meadow `ConvolverNode` + layered combat SFX (zero raw square waves, master DynamicsCompressor), and choreographed Capacitor/Web multi-pulse haptics.

## Deployment & Future iOS / iPadOS Path

- **Web Live URL:** `https://bloodandguts.sourdough-studios.workers.dev` (Cloudflare Workers static assets via `app/wrangler.jsonc`, `npm run deploy`).
- **iOS / iPadOS Capacitor:** Pre-configured in `app/capacitor.config.ts` (`com.sourdoughstudios.bloodandguts`) with `100dvh`, `safe-area-inset-*`, `44px+` touch targets, and Capacitor Haptics support.
