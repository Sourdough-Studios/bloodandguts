# Blood and Guts — Lead Gameplay Designer 10× Depth & Fun Roadmap

> Honest Lead Gameplay Designer Audit & 4-Phase Iterative Plan to elevate **Blood and Guts** from a strong foundation (`66/66` tests, 5-viewport clean UI) to an unforgettable, high-skill, endlessly replayable 3D samurai brawler — **without adding a single extra button** or breaking **100% Acer Stanley Spec Fidelity** (`DESIGN_DOC.md`).

---

## Honest Lead Gameplay Designer Diagnosis (7 Ceilings Identified)

1. **Identical Spatial Specials:** All 3 Special Abilities (`Lava Rise`, `Air Burn`, `Gold Shot`) currently detonate as the exact same static circle, differing only in color and counter potion.
2. **Uniform Non-Boss AI & Thin Boss Phase 2:** Non-boss AI fighters share one generic brain regardless of weapon, and Shadow King Phase 2 (`<= 50% HP`) needs signature multi-pattern boss moves.
3. **No Input Buffering:** Pressing Attack, Heavy, Dash, Guard, Special, or Potion during hitstop or the final frames of recovery drops the input in fast exchanges.
4. **Passive Arena Boundaries & Static Layout:** Arena walls and cover pillars stop movement/projectiles but don't reward tactical **Wall-Slam** positioning, and all 4 combat modes share the same 2-pillar layout.
5. **Passive Flow & Flat 1-HP Endgame:** `Flow` only speeds up special cooldown passively instead of igniting an unmistakable **Zen Overdrive**, and surviving at `1 HP` has no skill-based **Last Breath** comeback edge.
6. **Stale Mid-Late FFA Pacing:** Free-for-All brawls lack an escalating **Sudden-Death Storm Ring** to force dramatic final showdowns.
7. **Missing Per-Match Micro-Goals & Momentum:** Progression lacks **Win-Streak** momentum and per-match **Tactical Bounties** to drive "one more match" replayability.

---

## Core Invariants (Non-Negotiable)
- **Acer Stanley Spec (`DESIGN_DOC.md`):** 5/10/15/20 hit HP (Normal/Admin/God/Creator), 12 tiers (Golden Crown `*` win-only), 10 weapons (`▲`/`*`/`●`), 4 modes, 3 specials + 3 timed counter potions, weapon = display name, flat grasslands, samurai warriors, `"Blood and Guts, Go!"`, `"<WEAPON> KO!"`.
- **Zero New Buttons:** Everything maps to existing controls (Move, Attack/Hold-Heavy, Dash, Guard/Parry, Special, 3 Potions).
- **60 FPS WebGL & 5-Viewport Cleanliness:** DPR ≤ 2, zero `backdrop-filter` over WebGL, zero per-entity `THREE.PointLight`s, zero per-frame allocations in rAF loops, zero black outline hulls (`uEdgeStrength = 0.0`), zero overflows/overlaps/clips across `1280×800`, `1024×768`, `768×1024`, `390×664`, `375×600`.

---

## Phase 1: AAA Combat Feel, 150ms Input Buffer, Wall-Slam Physics, Zen Overdrive & Last Breath
- **150ms Action Input Buffer:** Buffer `attack`, `heavyAttack`, `dash`, `guard`, `useSpecial`, and `drinkPotion` across hitstop & final 150ms of lock/cooldown so inputs fire on the first legal frame.
- **Wall-Slam & Pillar-Slam Physics:** Knockback from `combo_3`, `heavy`, or `parry_riposte` slamming a fighter into the arena rim or a stone pillar rebounds `1.1u` inward, inflicts `0.75s` `staggered`, grants `+1` Flow, `0.075s` hitstop, stone-shatter VFX/SFX, and `WALL SLAM!` callout.
- **Samurai Zen Overdrive (`flowCount >= 5`):** Sets `zenOverdrive = true`, grants `+15%` dash speed/distance, `-0.25s` Special telegraph speedup, golden-crimson aura & blade trail boost, resonant harmonic swell, and compact `ZEN` HUD badge.
- **Last Breath (`hitsRemaining === 1`):** Grants `+10%` move speed and `+0.06s` Parry window forgiveness (pure skill-based comeback), crimson pulse aura, and tense heartbeat sting.
- **Gate:** Unit tests + build + live Playwright verification -> `@fun-ux-critic` & `@audio-craft-critic` sign-off -> `@deployer` live push.

## Phase 2: Signature Spatial Specials, 5 AI Archetypes & Multi-Pattern Shadow King Boss
- **3 Spatially Distinct Specials (1.5s telegraph & Counter Potion negation preserved):**
  - `lava_rise` (*Flame Res*): Spawns a **3.5s lingering molten hazard zone** dealing knockback + 1 stagger pulse to unshielded fighters who step in.
  - `air_burn` (*Water Bottle*): **Skyfire Vortex** pulling enemies within `radius + 2.5u` toward center at `4.2 u/s` during the final `0.55s` of telegraph before exploding outward.
  - `gold_shot` (*Gold Res*): **Piercing Line-Beam Corridor** (`22u` length, `2.6u` half-width) hitting all unshielded enemies along the beam.
- **5 Weapon-Driven AI Archetypes:** Berserker (`axe`), Duelist (`sword`/`trident`), Assassin (`dagger`), Lancer (`spear`), Marksman/Demoman (`bow`/`crossbow`/`grenade`/`grenade_launcher`).
- **Shadow King Phase 2 (`<= 50% HP`):** Cycles all 3 Specials (`lava_rise` -> `air_burn` -> `gold_shot`), fires a deflectable **3-way Trident Storm** fan, and unleashes a telegraphed expanding **Shadow Shockwave Ring** dashable via i-frames.
- **Gate:** Unit tests + build + live Playwright verification -> `@fun-ux-critic` & `@art-director-critic` sign-off -> `@deployer` live push.

## Phase 3: Mode-Distinct Arenas, FFA Sudden-Death Storm, Win Streaks & Match Bounties
- **Mode-Distinct Pillar Layouts:** `1v1`/`tournament` = 2 pillars `(±10.5, 0)`; `ffa` = 3-pillar triangle shrine `(0, -9.5), (-9.5, 6.5), (9.5, 6.5)`; `shadow_king` = 2 obsidian Torii pillars `(±11.5, -2)`.
- **FFA Sudden-Death Storm Ring:** After `45s` in `ffa`, `stormRadius` shrinks from `ARENA_RADIUS` to `8.5u` over `35s`; outside fighters take storm knockback warning & `1` hit every `3.0s` (`storm_tick`) with glowing crimson boundary ring.
- **Win-Streak Momentum & Per-Match Tactical Bounties:** Persistent `winStreak`/`bestWinStreak` (`+25%` HB per streak step, max `+100%` at `5+`) and 1 contextual match bounty (`parry_1`, `wall_slam_1`, `potion_counter_1`, `zen_flow_5`) paying `+60–80 HB` cleanly in Victory payout.
- **Gate:** Full unit tests + build + 5-viewport DOM overflow/overlap scanner (`1280×800`, `1024×768`, `768×1024`, `390×664`, `375×600`) -> `@fun-ux-critic` & `@art-director-critic` inspect real screenshots.

## Phase 4: Final Adversarial Certification & Live Production Push
- `@aaa-veteran-judge` + `@fun-ux-critic` + `@art-director-critic` + `@audio-craft-critic` final 5-viewport sign-off (must score `>= 9.5/10`).
- `@deployer` commits, pushes `origin/main` (zero tags), deploys live to `https://bloodandguts.sourdough-studios.workers.dev` (HTTP 200).
