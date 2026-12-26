# Blood and Guts — Combat Animation, VFX & Zero-Complexity Depth Roadmap

> **Panel Chair:** `feedback-lead`  
> **Expert Panelists:** `combat-anim-expert` (3D Animation & Full-Body Kinetics), `vfx-tech-artist` (3D VFX, Blade Trails, Particles & Arena Reactions), `fun-depth-designer` (High-Depth, Zero-Extra-Complexity Combat Systems)  
> **Live Target Audited:** `https://bloodandguts.sourdough-studios.workers.dev`  
> **Design & Technical Guardrails:** 100% faithful to Creator Acer Stanley's `DESIGN_DOC.md` (5/10/15/20 hits, 12 armor tiers, 10 weapons, 3 specials + 3 timed counter potions, `"Blood and Guts, Go!"`, `"<WEAPON> KO!"`) and 60 FPS WebGL budget (100% scratch-built procedural Three.js, zero per-entity `THREE.PointLight`s, zero per-frame heap allocations, `<90` draw calls, DPR capped at `2`).

---

## 1. Panel Diagnosis — Why Battles Currently Feel "Simplistic / 1D"

Across live Playwright Chromium WebGL playtests (3D, 2.5D, 1v1, FFA, Shadow King, Desktop & Mobile) and deep pipeline audits, the panel identified **10 root causes** making combat feel flat despite having Guard, Parry, Heavy, and Flow:

### A. Animation & Rig Kinetics (`samuraiRig.ts`, `SceneViewport.tsx`)
1. **No Elbow or Knee Pivots ("Playmobil" Rig):** `buildArm` and `buildLeg` are single rigid sticks from shoulder-to-hand and hip-to-boot—zero athletic knee-sink, elbow-cock, or recoil bend.
2. **Mushy Damping Kills Anticipation & Snap:** Uniform `damp(..., 18, dt)` combined with `SceneViewport.tsx` never passing normalized `progress` smears every `0.28s` attack into a waist-level wiggle with no coiled windup or follow-through.
3. **Missing & Unreachable States:** `dash` currently maps directly to `run` (samurai jogs sideways instead of lunging); `parry_flash` is 100% unreachable dead code (samurai stands in idle during `PERFECT PARRY!`); `drinking_potion` falls through to `idle`.
4. **Identical Casts, Rigid Plank KO & Stiff Cape:** `special_cast` raises both arms in the exact same Y-pose for Lava Rise, Gold Shot, and Air Burn; `ko` tips backward like a flat plank; `pivot_cape` is a single rigid board (`±0.05 rad` on X only).

### B. 3D VFX, Particles & Living Arena (`combatVfx.ts`, `grasslandsArena.ts`)
5. **Detached 1D Slash Disc:** `spawnMeleeSlash` spins a single flat `RingGeometry` at `y = 1.25`, disconnected from the blade and identical across Sword/Dagger/Spear/Axe/Heavy attacks, with zero tier-elemental identity.
6. **Single-Blend Particle Pool & Isotropic Sparks:** All 260 particles share one `AdditiveBlending` `OctahedronGeometry` `InstancedMesh`—making dust and explosion smoke glow neon instead of adding dark contrast on sunlit grass, while hit sparks spray as uniform dots with no anime cross-flash or velocity-stretched streaks.
7. **Primitive-Soup Specials & Static Arena:** Lava Rise (7 simultaneous cones), Gold Shot (2 static cylinders + 4 spheres), and Air Burn (5 stacked toruses) read as basic primitives; the 820 grass tufts and 120 sakura petals never react to dashes, blasts, or KOs, and combat leaves zero ground scorch/crack decals.

### C. Combat Depth & Control Friction (`combatEngine.ts`, `TouchControls.tsx`, `BattleHud.tsx`)
8. **Broken Hold-to-Heavy & Excess Button Clutter:** `pointerdown` queues a light swing on frame 0 (setting `attackCooldown`), which causes `combatEngine.ts` (`attackCooldown <= 0`) to silently drop the Heavy trigger at `280ms`—forcing a separate `HVY` button and packing 8 right-thumb buttons on mobile.
9. **Flat `0.65s` Post-Hit Invuln Chokes Fast Weapons:** `POST_HIT_INVULN_SECONDS = 0.65s` is longer than Dagger (`0.34s`), Shurikens (`0.36s`), and Sword (`0.55s`) cooldowns—making rapid weapons whiff every second swing into i-frames and flattening all melee weapons into one slow poke rhythm.
10. **Zero Contextual Payoffs & Duplicate Callouts:** Tapping Attack repeats 1 swing forever (no 3-hit combo, no Dash-Strike, no Parry Riposte); 10 weapons share 1 loop; AI strafes predictably with no readable whiff-punish tells; `BattleOverlays` + `BattleHud` stack duplicate `"PERFECT PARRY!"` banners over both fighters.

---

## 2. Core Design Promise — Higher Depth, LOWER Complexity

We will **simplify controls** while multiplying expressive depth and moment-to-moment delight:

- **Fewer Buttons on Mobile (8 → 7 right-thumb buttons):** Fix true Hold-Attack (`<220ms` tap = Quick Strike / Combo chain; `>=220ms` hold = Heavy Guard-Break with zero frame-0 light whiff) and **remove the dedicated `HVY` touch button** (`R` remains an optional desktop alias).
- **Contextual Mastery from 4 Core Actions (`Move`, `Attack`, `Guard`, `Dash`):**
  - **Tap-Tap-Tap Attack** → **3-Hit Rhythmic Auto-Combo** (distinct animations, audio-haptic pitch crescendo, and signature finisher).
  - **Dash → Attack** → **Dash-Strike (Iaijutsu Lunge)** (gap-closing flash-draw slash).
  - **Perfect Parry → Attack** → **Parry Riposte** (auto-closing radiant counter-strike + cinematic hitstop).
  - **Enemy Special Telegraph** → **Contextual Counter-Potion Spotlight** (dims non-matching potions and highlights/enlarges the single matching counter potion for instant reaction).
- **Zero Visual Clutter:** Unify `BattleOverlays` + `BattleHud` into a single non-blocking top-center interplay callout channel.

---

## 3. Multi-Phase Upgrade Roadmap

### Phase 1 — Kinetic Foundation, Full-Body Rig & Complexity Cut *(Highest Immediate ROI)*
*Transforms every single swing, dash, parry, and hit from 1D to tactile AAA feel while reducing button clutter.*

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@gfx-artist`** | `samuraiRig.ts`, `combatVfx.ts` | • **Articulated Samurai Rig:** Reparent meshes into elbow (`leftForearm`/`rightForearm`), knee (`leftShin`/`rightShin`), and 2-segment spring-damped `capeUpper`/`capeLower` pivots (0 extra draw calls).<br>• **3-Phase Keyframe Curve Engine:** Piecewise Anticipation → Whip Snap (`blend = 48`) → Overshoot Follow-Through driven by explicit `progress` + **hitstop rig-freeze**.<br>• **Wire Missing States:** Dedicated aerodynamic low-slung `dash` lunge, snappy upward `parry_flash` deflect, `drinking_potion`, and directional hit recoil.<br>• **Blade-Mounted Ribbon Trails:** Pre-allocated 16-segment `DynamicDrawUsage` triangle-strip ribbons sampling world-space `base` & `tip` from `weaponMount` + `tipOffset` (hot-white core → tier tint → alpha tail).<br>• **Dual-Blend 512-Slot GPU Particles (2 draw calls):** 320 `AdditiveBlending` velocity-stretched spark/ember streaks + 192 `NormalBlending` dark smoke/dust/ash puffs.<br>• **Anime Cross-Flash:** 2-plane 4-point `40ms` impact star-flash + strike-plane shock-ring. |
| **`@game-architect`** | `types.ts`, `combatEngine.ts`, `combatEngine.test.ts` | • **3-Hit Rhythmic Auto-Combo (`comboStep: 0 | 1 | 2`, `0.9s` window):** Hit 1 Opener → Hit 2 Fast Follow-up → Hit 3 Signature Finisher (`1.8×` knockback, wider arc, `+1` Flow).<br>• **Dynamic Hit-Type Invuln:** `0.22s` i-frames on Combo 1–2 / rapid weapons (smooth chaining) vs. `0.65s` after Finisher / Heavy / Special (preserves tense 25–45s 5-hit TTK).<br>• **Contextual Dash-Strike** (Attack during/`0.18s` after Dash → `+2.4u` Iaijutsu lunge) & **Parry Riposte** (Attack within `0.45s` of Perfect Parry → auto-closing radiant counter-strike + `+50%` Special refund).<br>• Expose normalized `actionProgress`, `comboStep`, and `riposteReady` for rig/HUD. |
| **`@sfx-designer`** | `soundEngine.ts`, `hapticsEngine.ts` | • **Synced Audio-Haptic Combo Crescendo:** Pitch-lift & harmonic layering across Combo 1 → 2 → 3 (`+0st → +2st → +5st + taiko sub-thump`) paired with `LIGHT → MEDIUM → HEAVY` haptics; koto shimmer on strikes at `Flow x3/x5/x8`; distinct Iaijutsu & Riposte sound/haptic signatures. |
| **`@ui-hud-architect`** | `TouchControls.tsx`, `BattleHud.tsx`, `BattleOverlays.tsx` | • **Delete Mobile `HVY` Button** (8 → 7 right-thumb buttons; add subtle `HOLD = HEAVY` micro-ring on `ATK`).<br>• **Deduplicate Interplay Callouts:** Single top-center channel for `PERFECT PARRY!`, `GUARD BREAK!`, `WEAPON CLASH!`, `RIPOSTE!`.<br>• **Zero-FBO Vignette Rim-Flash:** Opacity-only CSS radial flash (`60ms` gold on Perfect Parry, `120ms` crimson/gold on KO/Guard Break; no `backdrop-filter`). |
| **`@integrator`** | `SceneViewport.tsx`, `App.tsx` | • **Fix True Hold-to-Heavy:** Release `<220ms` = Quick Strike / Combo; Hold `>=220ms` = Heavy Guard-Break (zero frame-0 light whiff).<br>• Pass `actionProgress`, `comboStep`, `specialAbility`, and `hitstopActive` to `samuraiRig.ts` and wire blade ribbon sampling + dual-blend VFX + Parry/KO vignette triggers. |

**Phase 1 Exit Gate:** Unit tests green (`combatEngine`, `samuraiRig`, `soundEngine`, `hapticsEngine`), `0` console errors, live Playwright capture confirms articulated knees/elbows, real dash lunge, wired `parry_flash`, ribbon trails attached to blade, single non-duplicated Parry banner, and 7-button mobile cluster.

---

### Phase 2 — 10-Weapon Identity, Cinematic Specials & Tier Signatures
*Makes every weapon in the Armory feel like a new fighting style and makes all 12 tiers & 3 specials jaw-dropping.*

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@game-architect`** | `combatEngine.ts`, `catalog.ts`, `combatEngine.test.ts` | • **Distinct 10-Weapon Loops (Same 1 Attack Input!):**<br>  - *Sword*: Diagonal → Reverse → Wide Crescent Iaido Finisher; longest Parry Riposte.<br>  - *Dagger*: Blazing 3-slash flurry (`0.18s` i-frames); **Shadow-Step Dash-Strike** flanks behind target.<br>  - *Spear*: Double poke → Sweeping Finisher; **Tipper Sweetspot** (outer 35% reach = `+1` Flow & pushback).<br>  - *Axe*: Heavy chop → Backhand → 360° Whirlwind; **Unstoppable Poise** during Hold-Attack (absorbs 1 light hit).<br>  - *Bow*: Snap arrows; **Hold-Attack = Power-Shot** (tightening focus → fast piercing arrow).<br>  - *Crossbow*: 2-bolt cadence → Heavy 3rd bolt; **Dash-Reload** resets cadence.<br>  - *Grenade* `▲`: Parabolic bomb with **1 crisp ground bounce + `0.55s` blinking fuse**; Hold-Attack = short-fuse airburst.<br>  - *Grenade Launcher* `▲`: Direct concussive shell; Hold-Attack = **Cluster Mortar** arc.<br>  - *Trident* `*`: 2 melee thrusts → **3rd hit hurls piercing surge** (true melee/ranged hybrid).<br>  - *Shurikens* `●`: 3-star fan → Tight line → **5-star Ricochet Fan** (1 arena-edge/clash bounce). |
| **`@gfx-artist`** | `samuraiRig.ts`, `combatVfx.ts` | • **Archetype 3-Hit Choreography:** Sword/Dagger 360° spin finisher, Spear lunging impale, Axe leaping overhead slam (`hipsY` arc), Ranged draw-pullback & recoil kick, Shuriken/Grenade cross-body spin-fan.<br>• **Full 12-Tier Elemental Blade Signatures:** Flame trailing embers, Electric jagged cyan-white arcs, Golden Crown/God star motes, Shadow King/Obsidian dark-core + crimson/violet rim.<br>• **Multi-Stage Cinematic Specials:**<br>  - *Lava Rise*: Cracking magma fissure decal → sequential center-to-outer obsidian-lava spires + dark ash plume → cooling scorch.<br>  - *Gold Shot*: Inward golden charge implosion → blinding rail-beam pierced by 5 perpendicular shock-rings + scorched ground trail.<br>  - *Air Burn*: Spiraling fire-petal updraft funnel → helical flame-ribbons → firestorm detonation + petal blast.<br>• **16-Slot Pooled Ground Decals (`polygonOffset`):** Procedural cracked earth, charred scorch, and molten fissures fading cleanly over 6–10s. |
| **`@ui-hud-architect`** | `BattleHud.tsx`, `TouchControls.tsx` | • **Contextual Counter-Potion Spotlight:** During incoming enemy special telegraphs, subtly dim the 2 non-matching potions and spotlight/enlarge the single matching counter potion (`1/2/3`) for instant zero-friction reaction. |
| **`@integrator`** | `SceneViewport.tsx` | • Wire weapon-specific visual cues (Bow focus tighten, Grenade bounce/blink, Trident 3rd-hit surge, Shuriken ricochet) and multi-stage special + decal spawning. |

**Phase 2 Exit Gate:** All 10 weapons play distinctly in automated + live verification, all 3 specials render multi-stage VFX with ground scars, and all 12 tiers display unique blade ribbon trails.

---

### Phase 3 — Environmental Delight, Dramatic Finishers & Tactile Micro-Drama
*Adds the unmistakable "best-selling game" polish—making the grasslands react to every clash and turning final hits into anime climaxes.*

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@gfx-artist`** | `grasslandsArena.ts`, `samuraiRig.ts`, `combatVfx.ts` | • **3 Distinct Elemental Special Casting Poses:** Lava Rise (two-hand weapon plunge into earth), Gold Shot (sideways braced rail-stance + recoil kick), Air Burn (levitating spin-spiral before detonation).<br>• **Dramatic Airborne Tumble KO:** Knockback-directional launch parabola (`hipsY` arc + backward tumble + ground bounce-settle during KO slow-mo).<br>• **Living Grasslands Blast Waves:** 4-slot `blastImpulses(x, z, radius, strength, age)` ring buffer in `grasslandsArena.update()` so dashes, heavy slams, explosions, specials, and KOs bend nearby `grassTufts` radially outward and whip sakura petals into swirling gusts (`0` new draw calls, `~0.1ms` CPU).<br>• **Wind-Cone Dash:** Replace cylinder-mannequin afterimage with tapered directional wind-cone + speed-streak ribbon. |
| **`@game-architect`** | `combatEngine.ts`, `gameStore.ts` | • **"LAST HIT!" Comeback Climax:** When player or final rival/Boss reaches `1 HP`, emit `last_hit_tension` state.<br>• **Clash Standoff Tension:** `0.35s` spark-locked recoil after `weapon_clash` where first Attack tap wins a micro-advantage lunge.<br>• **Readable AI Archetypes & Whiff-Punish Windows:** Weapon-aware AI behaviors (Dagger flanks, Spear spaces, Axe telegraphs heavy), `0.35s` open whiff-recovery tells after missed Heavy/Dash, and a 1-beat Shadow King Phase 2 fake-out dash before Heavy Trident strikes. |
| **`@sfx-designer`** | `soundEngine.ts`, `hapticsEngine.ts` | • Subtle **taiko heartbeat pulse** + tension shimmer on `"LAST HIT!"`, Clash Standoff steel-grind audio/haptic rattle, and airborne KO ground-thud impact. |
| **`@ui-hud-architect`** | `BattleHud.tsx` | • Compact crimson/gold **`LAST HIT!`** micro-badge + subtle low-HP pulse on the player/boss bar (respecting `reducedMotion`). |

**Phase 3 Exit Gate:** Live Playwright captures verify distinct Lava Rise/Gold Shot/Air Burn poses, airborne tumble KO, radial grass/petal blast reaction, `"LAST HIT!"` climax, and Clash Standoff flow.

---

### Phase 4 — Multi-Device Verification, Live Deploy & AAA Veteran Re-Certification
*Proves 60 FPS WebGL hygiene, zero regressions across all 5 form factors, and ruthless AAA approval.*

1. **5-Form-Factor + Safari Live Verification (`@qa-verifier`):** Playwright WebGL frame-by-frame audit across Desktop (`1280x800`), iPad Landscape (`1024x768`), iPad Portrait (`768x1024`), iPhone Portrait (`390x844` + Safari `390x664` & `375x600`), and iPhone Landscape (`844x390`) — verifying mid-combo swings, dash lunge, `parry_flash`, blade ribbon trails, multi-stage specials, airborne KO, 7-button mobile cluster, zero overlap, zero console errors, and draw-call (`<90`) / zero-GC budget.
2. **Craft Critics Sign-Off (`@model-art-critic`, `@audio-craft-critic`, `@fun-ux-critic`):** Re-audit animations, VFX, audio-haptic crescendo, and zero-complexity combat depth (`>= 9.5/10`).
3. **Live Cloudflare Workers Deploy (`@deployer`):** Commit & push `origin/main` to `Sourdough-Studios/bloodandguts` (no tags) and deploy live to `https://bloodandguts.sourdough-studios.workers.dev` (verify HTTP 200).
4. **Super Skeptical AAA Veteran Judge Final Gate (`@aaa-veteran-judge`):** Live playtest of the upgraded combat on `https://bloodandguts.sourdough-studios.workers.dev` across all 5 form factors to confirm genuine AAA combat feel, animation craft, and VFX spectacle.
