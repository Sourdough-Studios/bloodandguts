# Blood and Guts — Overnight Continuous Improvement Log

> **Live Public URL:** https://bloodandguts.sourdough-studios.workers.dev  
> **GitHub Repository:** https://github.com/Sourdough-Studios/bloodandguts (`origin/main`)  
> **Quality Floor:** `npm run typecheck` **0 errors** · `npm test -- --run` **52/52 passing (7 test files)** · `npm run build` **0 errors** · **0 console/page errors** across all 6 tested viewports (`1280x800`, `1024x768`, `768x1024`, `390x664`, `375x600`, `844x390`).  
> **AAA Veteran Judge Progression:** `9.52 / 10` (Initial Ship) → `9.75 / 10` (Phases 1–6) → `9.82 / 10` (Cycle 5) → `9.88 / 10` (Cycle 10) → **`9.92 / 10` (Cycle 14)**.

---

## 1. Executive Summary

Following the 20-Blind-Playtester Audit, real-device iPhone/iPad Safari fixes (zero-scroll mobile bottom dock, `100dvh` menus, multi-touch battle zoom lock, true overhead 90° 2D camera), and the 3-expert `COMBAT_UPGRADE_ROADMAP.md` panel, the swarm executed **Phases 1–6** and **14 consecutive Overnight Polish Cycles** — each gated by automated tests, live Playwright Chromium WebGL captures, independent Craft Critic sign-offs (`9.6–9.95 / 10`), and live Cloudflare Workers deployments.

### Headline Wins
- **Higher Depth, LOWER Complexity:** Streamlined mobile controls from **8 → 7** right-thumb buttons by fixing true Hold-to-Heavy (`<220ms` tap = 3-hit rhythmic auto-combo; `>=220ms` hold = Heavy Guard-Break with SVG circular charge ring & `HEAVY! BREAK!` flash), while adding **Dash-Strike (Iaijutsu lunge)**, **Parry Riposte**, **10 distinct weapon loops**, **Contextual Counter-Potion Spotlight**, and **`LAST HIT!` comeback tension** with **zero extra buttons**.
- **True 3D Combat Kinetics & VFX:** Articulated elbow/knee/2-segment spring-damped cape rig (`0` extra draw calls), 5 weapon-specific heroic idle stances, 3-phase Anticipation→Whip→Follow-Through curves + hitstop rig-freeze, feathered quadratic B-spline blade ribbon trails (12-tier elemental signatures), 512-slot dual-blend GPU particles (velocity-stretched directional sparks + dark alpha-blended turf dust/smoke), 16-slot pooled ground scorch/crack decals, multi-stage Lava Rise / Gold Shot / Air Burn VFX, airborne tumble KO, and radial grass/sakura blast waves.
- **60 FPS Mobile WebGL Hygiene:** Slashed 1v1 draw calls **`576 → 205`** (~2.8× cut) and geometries **`393 → 149`** (~2.6× cut) via static arena + per-pivot samurai mesh batching with unit-test regression guards (`<= 24` arena meshes, `<= 45` per-samurai meshes), zero per-entity `PointLight`s, and **zero GPU memory leaks** verified across a 5-match soak test.
- **100% Procedural Adaptive Audio & Haptics:** Scratch-built Japanese soundtrack (`musicEngine.ts` — Title Koto/Shakuhachi, Battle Taiko/Shamisen escalating on `Flow >= 3` & `LAST HIT!`, 3-round Tournament ceremonial Shakuhachi crescendo, Shadow King Boss + Phase 2 Rage), outdoor meadow `ConvolverNode`, blade unsheathe, footsteps, bow draw, grenade bounce/fuse ticks, 12-tier armor impact resonance, choreographed multi-pulse haptics (`hapticsEngine.ts`), and persisted Music/SFX/Haptics Pause controls.

---

## 2. Phases 1–6 (Combat Upgrade Roadmap + Music & Deep Audio)

| Phase | Highlights | Critic / QA Gate | Checkpoint (`main`) |
| --- | --- | --- | --- |
| **Phase 1** | Articulated elbow/knee/2-seg cape rig, 3-phase swing curves + hitstop freeze, low-slung dash lunge, wired `parry_flash`, 16-seg blade ribbons, 512-slot dual-blend GPU particles, anime cross-flash, true Hold-to-Heavy (7-btn mobile cluster), 3-hit auto-combo w/ dynamic i-frames (`0.22s`/`0.65s`), Dash-Strike, Parry Riposte, audio-haptic combo crescendo | `40/40` tests, QA live pass (`#148`) | `b8e1a08` |
| **Phase 2** | Distinct 10-weapon tactical loops & 3-hit archetype choreography (Sword, Dagger Shadow-Step, Spear Tipper, Axe Poise, Bow Power-Shot, Crossbow Dash-Reload, Grenade bounce/fuse, Launcher Mortar, Trident 3rd-hit surge, Shuriken ricochet fan), 12-tier elemental blade signatures, multi-stage Specials, 16-slot pooled ground decals, Counter-Potion Spotlight | `41/41` tests, QA live pass (`#155`) | `a162869` |
| **Phase 3** | 3 elemental Special casting poses, airborne parabolic tumble KO, tapered wind-cone dash, 4-slot radial grass/petal blast waves (`0` extra draw calls), `"LAST HIT!"` climax, Clash Standoffs, weapon-archetype AI + whiff-punish tells | `42/42` tests, QA live pass (`#165`) | `89a3e7b` |
| **Phase 4** | Full 5-form-factor + iPhone Safari (`390x664`, `375x600`) live audit (`0` overlaps, `0` console errors, `5/5` scroll, `4/4` pinch) | `@model-art-critic` **9.6–9.8**, `@audio-craft-critic` **9.7**, `@fun-ux-critic` **9.9** | `89a3e7b` |
| **Phase 5** | Big Procedural Adaptive Samurai Music Engine (`musicEngine.ts`: Title, Battle + Flow/Last-Hit, Shadow King Boss + Phase 2 Rage) + persisted Music/SFX/Haptics Pause controls | `47/47` tests, `@audio-craft-critic` **9.7/10** (`#173`), QA pass (`#174`) | `11c2cf2` |
| **Phase 6** | Deep SFX & Haptics Pass: meadow `ConvolverNode`, blade unsheathe, stride footsteps, bow draw, grenade bounce/fuse ticks, 12-tier armor resonance, weapon-aware multi-pulse haptics | `47/47` tests, `@audio-craft-critic` **9.9/10** (`#179`), **`@aaa-veteran-judge` 9.75/10** (`#183`) | `f48833f` |

---

## 3. Overnight Continuous Polish Cycles (Items 1–14)

| Cycle | Focus & Key Upgrades | Critic Score | Checkpoint (`main`) |
| --- | --- | --- | --- |
| **Cycle 1** | Smooth feathered quadratic B-spline blade ribbons (`2.2u` jump reset, `64x64` double-taper alpha, `0.62` opacity) + iPhone `390x664` compact `46x44px` right-aligned potions & portrait 3D framing (player & rival 100% clear) | `@model-art-critic` **9.8 / 10** (`#192`) | `330021b` |
| **Cycle 2** | Living Grasslands atmosphere & grounding: drifting sunlit/crimson cloud shadows, 160 instanced perimeter wildflowers (`r > 12`, blast-reactive), warm animated lantern glow, dynamic samurai contact shadows | `@model-art-critic` **9.85 / 10** (`#198`) | `79408a8` |
| **Cycle 3** | 12-slot zero-re-render 3D-projected floating impact popups (`-1 HIT`, `FINISHER!`, `TIPPER!`, `POISE!`, `RIPOSTE!`, `COUNTER!`, `BLOCKED`) + blade charge glow + mobile `ATK` SVG Hold-to-Heavy ring (`HEAVY! BREAK!`) | `@fun-ux-critic` **9.85 / 10** (`#204`) | `3a22012` |
| **Cycle 4** | Shadow King low-angle dramatic intro camera sweep + `playBossIntroRoar()`, Victory hero slow-orbit + golden celebration burst (`0` extra draw calls), bespoke Tournament Champion & Shadow King Vanquished crest headers | `@audio-craft-critic` **9.9 / 10** (`#211`), `@fun-ux-critic` **9.9 / 10** (`#217`) | `9f79cdf` |
| **Cycle 5** | 5-Match GPU Disposal Soak Audit (**zero** geometry/texture leaks: `241→241` geometries, `21→21` textures), `roomEnv.dispose()`, `window.__bgRenderInfo` telemetry, `APP_MAP.md` sync | **`@aaa-veteran-judge` 9.82 / 10** (`#223`) | `db66306` |
| **Cycle 6** | **~2.8× Draw-Call Batching:** Merged static arena (`~278 → <=24` meshes) & per-pivot samurai/weapons (`~80+ → <=45` meshes) with regression tests (1v1 `576 → 205` drawCalls, FFA `979 → 466`) + iPhone SE `375x600` intro banner clearance | `@model-art-critic` **9.9 / 10** (`#228`) | `23459c3` |
| **Cycle 7** | Interactive Armory Live 3D Dojo Preview: `TEST SWING` (live finisher flourish + feathered blade ribbon + SFX), `TEST SPECIAL` (live 3D Lava Rise / Gold Shot / Air Burn eruption in dojo), and armor equip aura burst | `@fun-ux-critic` **9.95 / 10** (`#235`) | `d3ece2e` |
| **Cycle 8** | Win-Streak Momentum (`+25 HB × (streak-1)` capped at `+150 HB`, suppressed for Acer `∞`) + Samurai Mastery Titles (`Ronin` → `Eternal Legend` / `The Creator`) + backwards-compatible `localStorage` hydration (`48/48` tests) | `@fun-ux-critic` **9.95 / 10** (`#242`) | `cfc3886` |
| **Cycle 9** | 4-Mode Dynamic Grasslands Atmospheres (`1v1` Sunlit Day, `FFA` Golden-Hour Sunset, `Tournament` Indigo Twilight + glowing lanterns, `Shadow King` Crimson Eclipse) transforming live on mode select (`0` extra draw calls) | `@model-art-critic` **9.95 / 10** (`#248`) | `965f6c3` |
| **Cycle 10** | Tournament Ceremonial Shakuhachi Music Variation + non-blocking First-Battle Micro-Tip Pill (`bloodandguts_tips_seen_v1`) + full 6-viewport live milestone audit | `@audio-craft-critic` **9.95**, `@fun-ux-critic` **9.95**, **`@aaa-veteran-judge` 9.88 / 10** (`#259`) | `e860d77` |
| **Cycle 11** | Armory "Try Before You Buy" live 3D preview of all 12 locked Armor Tiers & 10 Weapons (`Preview 3D` + `Reset`, ephemeral state auto-cleared on `closeArmory()`/`startBattle()`, `49/49` tests) | `@fun-ux-critic` **9.95 / 10** (`#265`) | `087a6aa` |
| **Cycle 12** | Cinematic Final-KO slow-mo camera zoom (`~14%` pull + `-7°` FOV tighten) + `-8°` Perfect Parry/Riposte FOV snap (`reducedMotion`-safe) + 3-stage Tournament Round music crescendo (R1 124 → R2 129 → R3 Grand Final 135/144 BPM) | `@audio-craft-critic` **9.95**, `@fun-ux-critic` **9.95** (`#270`, `#272`) | `eba36bb` |
| **Cycle 13** | 5 Weapon-Specific Heroic Idle Stances (Sword *Chudan-no-kamae*, Spear/Trident pike, Axe power stance, Bow/Crossbow archer, Shurikens/Grenade shinobi crouch) + accentuated `heavy_windup` coil + Sekiro-style weapon-tip parry glint (`0` extra draw calls) | `@model-art-critic` **9.95 / 10** (`#278`) | `1f0847b` |
| **Cycle 14** | Springy touch-control press compression & specular ring flash (`ATK`/`BLK`/`DASH`/`SPEC`/potions) + directional joystick sprint glow rim (>70% deflection) + `OVERNIGHT_LOG.md` morning briefing + Cycle 14 6-viewport Veteran re-certification | `@fun-ux-critic` **9.95 / 10** (`#284`), **`@aaa-veteran-judge` 9.92 / 10** (`#286`) | `e7cec3b` |
| **Cycle 15** | Tournament Champion & Shadow King Hall-of-Fame Trophy Tally (gold Trophy & crimson Skull counters + Best Streak tooltip on Desktop Warrior Profile & Mobile Mode/Profile drawer; iPhone `375x600`/`390x664` zero-scroll bottom dock untouched) | `@fun-ux-critic` **9.95 / 10** (`#291`) | `5b4aa6b` |
| **Cycle 16** | 10-Weapon Tactical Loop Discovery in Armory (1-line **Signature Technique** callout on every weapon card across Desktop, iPad & iPhone) + delicate Japanese *Furin* wind-chime shimmer in Title/Armory Dojo soundtrack | `@audio-craft-critic` **9.95 / 10** (`#297`), `@fun-ux-critic` **9.95 / 10** (`#299`) | `1657841` |
| **Cycle 17** | Deterministic Chaos & Edge-Case Stress Test Suite (100-tick multi-mode/10-weapon NaN/bounds fuzzing, corrupted `localStorage` fallback, rapid profile/shop edge cases, `51/51` tests) + AAA `1024×1024` opaque RGB Samurai App Icon, Favicon & `manifest.webmanifest` for Web & iOS Home Screen | `@model-art-critic` **10 / 10** (`#306`), QA HTTP 200 pass (`#307`) | `212e8af` |
| **Cycle 18** | Smooth Pause Menu Music Ducking (`setDucked` 35% gain over 180ms) + Instant `[Enter]`/`[Space]` Rematch & Next-Round keyboard flow (`Escape` to Title) on Victory/Defeat modal (`52/52` tests) | `@audio-craft-critic` **9.95 / 10** (`#314`), `@fun-ux-critic` **9.95 / 10** (`#316`) | *(pushed w/ Cycle 18)* |
| **Cycle 19** | `"NEW"` Armory Unlock Badge (`hasUnseenArmoryUnlock`, clears on `openArmory()`/`switchProfile()`, zero mobile dock shift) + `"THE SHADOW KING AWAITS..."` Boss Intro flavor subtitle | `@fun-ux-critic` `>= 9.95 / 10` Gate | *(deploying w/ Cycle 19)* |

---

## 4. Creator Spec Compliance (`DESIGN_DOC.md`)

- **100% Honored:** `"YOUR WEAPON IS YOUR NAME"`, exact **5 / 10 / 15 / 20** hit profiles (Normal Challenger, Peter Admin, Shadow King, Acer Creator), all **12 Armor & Weapon Tiers** (Emerald → Golden Crown `*`), all **10 Weapons** (including `▲` must-buy Grenade & Grenade Launcher, `*` win-only Trident & Golden Crown, `●` Creator-only Shurikens), all **3 Specials** (Lava Rise, Air Burn, Gold Shot) + **3 Timed Counter Potions** (Flame Resistance, Water Bottle, Gold Resistance), all **4 Modes** (1v1 Duel, Free for All, Tournament, Shadow King Challenge + `Team with Acer (Creator)` co-op), all **3 Views** (`3D`, `2.5D`, true overhead `2D`), `"Blood and Guts, Go!"`, and `"<WEAPON> KO!"`.
