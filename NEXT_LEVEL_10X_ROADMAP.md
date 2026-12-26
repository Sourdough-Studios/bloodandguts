# Blood and Guts — 10×10 Next-Level Graphics, VFX & Gameplay Polish Roadmap

> **Director:** `feedback-lead`  
> **Live Deployment:** https://bloodandguts.sourdough-studios.workers.dev  
> **Repository:** https://github.com/Sourdough-Studios/bloodandguts (`origin/main`)  
> **Visual North Star:** **Ghost of Tsushima × Breath of the Wild × Hades** — lush, painterly metallic-lacquer samurai & living woodblock grasslands with **zero harsh black outline lines** around 3D models, next-gen GPU VFX spectacle, and buttery, high-drama combat depth with **zero extra buttons**.  
> **Hard Invariants:** 100% faithful to Creator Acer Stanley's `DESIGN_DOC.md` (5/10/15/20 hits, 12 armor tiers, 10 weapons, 3 specials + 3 timed counter potions, `"Blood and Guts, Go!"`, `"<WEAPON> KO!"`) · 100% procedural Three.js · 60 FPS WebGL (`DPR <= 2`, zero per-entity `THREE.PointLight`s, zero per-frame heap allocations, zero `backdrop-filter` over WebGL, `< 260` draw calls).

---

## Phase A — Eliminate Black Lines + Painterly Cinematic Graphics Upgrade *(Active Now)*

**Goal:** Immediately remove every harsh black line around 3D models while elevating samurai, weapons, grass, and post-processing into luminous painterly metallic-lacquer craft.

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@gfx-artist`** | `app/src/three/models/samuraiRig.ts`, `app/src/three/materialFactory.ts`, `app/src/three/models/grasslandsArena.ts`, `samuraiRig.test.ts` | 1. **Zero Black Outlines:** Remove all `BackSide` inverted-hull outline meshes from `samuraiRig.ts` (and `weapons3D.ts` if present) — slashing samurai mesh count (`countMeshes(rig.root) <= 42`) and eliminating every black line around models.<br>2. **Painterly Metallic-Lacquer PBR (`materialFactory.ts`):** Upgrade samurai armor/weapons from flat toon to rich `MeshStandardMaterial` preserving hand-brushed `256×256` woodblock/lacquer textures, paired bump + roughness maps, gleaming metallic highlights, and silky Fresnel rim-glow (`applyOkamiRimHatchShader` with `hatchStrength: 0.0`).<br>3. **Crisp Painterly Arena (`grasslandsArena.ts`):** Refine the woodblock sun/moon/eclipse, drifting clouds, Torii gates, and wind-bent trees for clean, rich painterly contrast with zero black outline artifacts. |
| **`@shader-engineer`** | `app/src/three/shaders/aaaShaders.ts`, `aaaShaders.test.ts` | 1. **Zero Black Sobel Lines (`WoodblockInkPostShader`):** Default `uEdgeStrength = 0.0`, soften washi paper grain (`uPaperStrength = 0.045` — silky painterly texture, zero noisy speckling), and add cinematic **warm bloom/highlight lift** on bright VFX/gold/embers + crisp filmic contrast.<br>2. **Silky Fresnel Rim (`applyOkamiRimHatchShader`):** Support both `MeshStandardMaterial` and `MeshToonMaterial` with `hatchStrength = 0.0` default — pure Ghost of Tsushima / BotW rim-light.<br>3. **Lush Tsushima Grass (`createTsushimaGrassMaterial`):** Richer multi-tone sunlit meadow variation, backlit translucent blade tips, and sweeping wind-crest highlights. |
| **`@integrator`** | `app/src/three/SceneViewport.tsx` | Enforce `uEdgeStrength = 0.0` on `WoodblockInkPostShader`, sync warm bloom & painterly lighting contrast across all 4 weather/lighting moods (`day`, `sunset`, `twilight`, `shadow_king`). |

**Phase A Exit Gate:** `npm run typecheck`, `npm test -- --run` (`63/63+`), `npm run build` green · Live `@qa-verifier` captures confirm **zero black lines** around 3D models & `0` console/WebGL errors · `@art-director-critic` sign-off (`>= 9.7 / 10`) · `@deployer` pushes `origin/main` & deploys live.

---

## Phase B — 10× Next-Gen VFX Spectacle

**Goal:** Turn every idle blade, parry, clash, explosion, special, and KO into an unforgettable painterly VFX showcase using our pooled GPU particle systems (0 extra PointLights, 0 per-frame allocations).

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@gfx-artist`** | `app/src/three/vfx/combatVfx.ts`, `app/src/three/models/samuraiRig.ts` | 1. **Live Elemental Weapon Auras:** High-tier weapons (`flame`, `electric`, `obsidian`, `god`, `infinite`, `shadow_king`, `golden_crown`) continuously emit subtle pooled elemental embers, micro-arcs, or gold-leaf motes right off the blade tip in idle & combat.<br>2. **10× Hit, Parry, Clash & Explosion Spectacle:** Bouncing directional sparks with turf gravity, shimmering double shockwave rings, crisp luminous slash arcs, glowing ground ember trails on Grenades/Launcher/Lava Rise, and a sweeping slow-mo **sakura / autumn maple / ember storm** on every KO.<br>3. **Cinematic Multi-Wave Specials:** Upgrade **Lava Rise** (spider-webbing magma fissures → sequential volcanic spires + ember rain), **Gold Shot** (solar rail-cannon + orbiting golden rune rings + crackling arcs), and **Air Burn** (towering crimson-gold firestorm vortex). |
| **`@integrator`** | `app/src/three/SceneViewport.tsx` | Wire idle/combat weapon-tip elemental aura emission (`sampleWeaponBladeWorld`), KO petal/ember storm triggers, grenade ember wake trails, and upgraded multi-wave special VFX. |

**Phase B Exit Gate:** Tests/build green · Live `@qa-verifier` captures of high-tier weapon auras, multi-wave specials, and KO storm (`0` WebGL/console errors, draw calls `< 260`) · `@art-director-critic` sign-off (`>= 9.8 / 10`) · `@deployer` pushes `origin/main` & deploys live.

---

## Phase C — 10× Visceral Gameplay Depth & Strategic Anti-Spam Combat *(Zero Extra Buttons!)*

**Goal:** Eliminate mindless "stand still and shoot 10 projectiles to win" turret play while making every melee & ranged exchange deeply strategic, kinetic, and effortless across Desktop, iPad, and iPhone — with **zero extra buttons**.

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@game-architect`** | `app/src/game/types.ts`, `app/src/game/combatEngine.ts`, `app/src/game/combatEngine.test.ts` | 1. **Smart Anti-Spam AI:** AI detects incoming projectiles & consecutive ranged fire and dynamically chooses between **Perpendicular Side-Dash / Strafe-Weave**, **Raising Guard** (blocking normal arrows/bolts/shurikens → `DEFLECTED!`, forcing Hold-Attack Power-Shot / Cluster Mortar / flanking), or **Aggressive Diagonal Rush-Down** on turret players.<br>2. **Perfect-Parry Projectile Deflect-Back:** Timing existing Guard within `240ms` as an arrow/bolt/shuriken arrives **ricochets the projectile right back at the shooter** (flips ownership, `1.35×` velocity, `+35%` Special charge, emits `projectile_deflect` event — works for both player & high-tier AI!).<br>3. **3-Shot Ranged Volley Rhythm:** Ranged weapons fire in a snappy 3-shot cadence (Shots 1–2 → Shot 3 signature volley → brief `0.55s` re-stance breath that **Dash** cancels cleanly for stylish kite-and-punish movement).<br>4. **Mid-Arena Cover Pillars (`(±10.5, 0)`, `r = 1.15`):** Physical collision for fighters & projectiles (zero overlap with 1v1 spawn `(0, ±8)` or center Spirit Orb `(0, 0)`), emitting `pillar_impact` sparks/stone chips so players weave cover and flush campers with Grenades / Lava Rise / Air Burn.<br>5. **Buttery Melee Target-Magnetism (`~3.8u`):** Subtle directional snap & micro-step magnetism on Quick Strike, 3-Hit Combo, Dash-Strike, and Parry Riposte.<br>6. **Contested Center-Ring "Spirit Orbs":** Periodically spawn a glowing golden-vermilion Spirit Orb at `(0, 0)` in FFA, Tournament, and Shadow King — first samurai to grab it refills `+1` Guard Stamina & `+40%` Special Charge (`spirit_orb_spawn` / `spirit_orb_pickup`).<br>7. **Turf-Skid Knockback State:** Emit knockback skid state for turf-dust trails. |
| **`@gfx-artist`** | `app/src/three/models/grasslandsArena.ts`, `app/src/three/vfx/combatVfx.ts` | 1. **2 Weathered Mid-Arena Stone Shrine Pillars (`(±10.5, 0)`, `r = 1.15`):** Sculpted mossy woodblock shrine pillars batched cleanly into static arena geometry (`0` PointLights).<br>2. **Pooled 3D Spirit Orb & Impact VFX (`combatVfx.ts`):** Floating radiant golden-vermilion Spirit Orb + orbiting ring + pulsing ground light disc + pickup burst + stone-chip sparks on pillar impacts + knockback turf-skid dust puffs. |
| **`@sfx-designer`** | `app/src/audio/soundEngine.ts`, `app/src/audio/hapticsEngine.ts` | Ethereal Spirit Orb spawn chime & radiant pickup surge SFX, crisp stone-ricochet impact SFX, projectile deflect-back chime, and matching tactile haptic pulses (0 raw `square` waves). |
| **`@ui-hud-architect`** | `app/src/components/BattleHud.tsx` | Subtle non-blocking `"SPIRIT ORB APPEARED!"` / `"+40% SPECIAL · +1 GUARD!"` woodblock callout toast (zero extra buttons, zero HUD overlap). |
| **`@integrator`** | `app/src/three/SceneViewport.tsx` | Wire 3D Spirit Orb rendering/pickup VFX/SFX/haptics, `projectile_deflect` (`DEFLECT!` popup + golden spark burst + parry chime), `pillar_impact` stone sparks/audio, turf-skid dust emission during knockback, and HUD callout triggers. |

**Phase C Exit Gate:** Unit tests green (covering Smart Anti-Spam AI dodge/guard/rush, Perfect-Parry Projectile Deflect-Back, 3-Shot Volley + Dash-cancel, Cover Pillar projectile blocking, Target Magnetism, and Spirit Orb spawn/pickup) · Live `@qa-verifier` captures across Desktop & iPhone (`0` overlaps, `0` console errors) · `@fun-ux-critic` sign-off (`>= 9.85 / 10`) · `@deployer` pushes `origin/main` & deploys live.

---

## Phase D — Full 6-Viewport Final Certification & Veteran Gate

1. **6-Viewport Live QA (`@qa-verifier`):** Desktop (`1280x800`), iPad Landscape (`1024x768`), iPad Portrait (`768x1024`), iPhone Safari (`390x664`), iPhone SE (`375x600`), and iPhone Landscape (`844x390`) — verifying `0` black lines, `0` console/page/WebGL errors, `0` overlaps, `0` clipped buttons, zero-scroll mobile dock, and lean draw calls (`< 260`).
2. **Co-Signed Critic Gate (`@art-director-critic` + `@fun-ux-critic`):** Final visual + gameplay craft verification (`>= 9.85 / 10`).
3. **Final Live Deployment (`@deployer`):** Commit, push `origin/main`, deploy live to `https://bloodandguts.sourdough-studios.workers.dev` (verify HTTP 200 on `/`, `/icon.png`, `/favicon.png`, `/manifest.webmanifest`).
4. **Super Skeptical Veteran Re-Certification (`@aaa-veteran-judge`):** Live playtest of the final deployed URL across all 6 viewports and final `@coordinator [done]` sign-off!
