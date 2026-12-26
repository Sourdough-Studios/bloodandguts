# Blood and Guts — Project Lead Master Roadmap (Maximum Fun, Excitement & Delight)

> **Director:** `feedback-lead`  
> **Live Deployment:** https://bloodandguts.sourdough-studios.workers.dev  
> **Repository:** https://github.com/Sourdough-Studios/bloodandguts (`origin/main`)  
> **Core Principle:** Skyrocket moment-to-moment excitement, elemental payoff, punish clarity, and one-more-match momentum with **ZERO extra buttons**, **ZERO UI overflow/overlap across all 5 viewports** (`1280x800`, `1024x768`, `768x1024`, `390x664`, `375x600`), **100% fidelity to Creator Acer Stanley's `DESIGN_DOC.md`**, and strict **60 FPS WebGL hygiene** (0 per-entity `PointLight`s, 0 per-frame allocations, 0 `backdrop-filter`).

---

## Phase 1 — Spirit Surge, Tier Elemental Finishers, Stagger Punish Tells & FFA Multi-Kills *(Active Now)*

**Goal:** Make every Spirit Orb contest, every 3rd-hit combo finisher across all 12 tiers, every stagger opening, and every FFA streak feel electric and unmistakable.

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@game-architect`** | `app/src/game/types.ts`, `app/src/game/combatEngine.ts`, `app/src/store/gameStore.ts`, `app/src/game/combatEngine.test.ts` | 1. **5s "SPIRIT SURGE" Buff:** Picking up the center Spirit Orb grants `spiritSurgeTimer = 5.0` (`+20%` move speed, full `3/3` Guard Stamina refill, `+40%` Special charge, golden aura) — exposed on `FighterState` & `FighterHudSummary`.<br>2. **12-Tier Elemental 3rd-Hit Finisher Signatures (exact 5/10/15/20-hit rules preserved!):**<br>   - `flame` / `amber`: `3.2u` mini scorch-ring AOE knockback.<br>   - `electric` / `adventurene`: **chain-lightning arc** to 1 nearby rival within `6.5u` (`0.45s` stagger + arc coords).<br>   - `obsidian` / `shadow_king`: shadow-pulse heavy knockback shockwave.<br>   - `god` / `infinite` / `golden_crown` / `creative`: `+1.6u` radiant shock-crescent wave.<br>   - Emit `{ type: 'tier_finisher', attackerId, tierId, x, z, chainTargetX?, chainTargetZ? }`.<br>3. **FFA Multi-Kill Tracker:** Track consecutive player KOs within `6.5s` (`2 -> 'DOUBLE KO!'`, `3 -> 'TRIPLE KO!'`, `4+ -> 'RAMPAGE!'`), awarding `+40 HB × (count - 1)` bonus (`0` for Creator `∞`) and emitting `{ type: 'multi_kill', count, label, bonusHb }`.<br>4. **Stagger Punish Exposure:** Expose `enemyStaggered: boolean` on `MatchHudSnapshot` whenever the nearest/active enemy is staggered or guard-broken.<br>5. Unit tests covering Spirit Surge, Tier Finishers, FFA Multi-Kill, and `enemyStaggered`. |
| **`@gfx-artist`** | `app/src/three/models/samuraiRig.ts`, `app/src/three/vfx/combatVfx.ts`, `samuraiRig.test.ts` | 1. **3D Orbiting Golden Stun/Stagger Halo (`samuraiRig.ts`):** Pooled 3-star golden stun ring above the samurai's Kabuto (`y = 2.25`, visible ONLY when `state === 'stagger'`, 0 PointLights, crisp spin).<br>2. **Spirit Surge & Elemental Finisher VFX (`combatVfx.ts`):** `vfx.spawnTierFinisher(origin, tierId, chainTarget?)` (scorch wave, jagged electric chain-lightning bolt between origin & chain target, obsidian shadow shockwave, or radiant golden crescent) + subtle rising golden Spirit Surge motes. |
| **`@sfx-designer`** | `app/src/audio/soundEngine.ts`, `app/src/audio/hapticsEngine.ts`, `soundEngine.test.ts` | Add `playSpiritSurge()` (soaring harmonic power chord), `playMultiKill(count)` (escalating taiko + bronze gong fanfare), `playEquipClang()` (forged-steel equip ring), and `hapticsEngine.multiKill()` (0 raw `square` waves, unit-tested). |
| **`@ui-hud-architect`** | `app/src/components/BattleHud.tsx`, `app/src/components/BattleOverlays.tsx`, `app/src/components/TouchControls.tsx` | 1. Compact glowing **`SURGE 4.2s`** pill on player HUD when `spiritSurgeTimer > 0`.<br>2. Pulse mobile `ATK` label to golden **`PUNISH!`** when `matchHud.enemyStaggered` or `riposteReady` is true.<br>3. Calligraphic **Multi-Kill** banners (`DOUBLE KO!`, `TRIPLE KO!`, `RAMPAGE!`) in the single top-center callout channel (zero overlap across all 5 viewports). |
| **`@integrator`** | `app/src/three/SceneViewport.tsx` | Wire `tier_finisher` VFX, `multi_kill` SFX + haptics + banner, Spirit Surge golden motes + `playSpiritSurge()`, and verify `npm run typecheck`, `npm test -- --run`, and `npm run build` green. |

**Phase 1 Exit Gate:** Tests/build green · Live `@qa-verifier` captures + `@fun-ux-critic` + `@audio-craft-critic` sign-off · `@deployer` pushes `origin/main` & deploys live to `https://bloodandguts.sourdough-studios.workers.dev`.

---

## Phase 2 — Zero-Friction Progression Delight

**Goal:** Turn every Victory screen, battle intro, and Armory visit into an instant dopamine loop with zero menu friction.

| Owner | Files | Concrete Deliverables |
| --- | --- | --- |
| **`@game-architect`** | `app/src/store/gameStore.ts`, `app/src/game/combatEngine.test.ts` | Add `equipPrizeAndRematch()` action: equips newly unlocked armor/weapon from `lastPrize`, plays `soundEngine.playEquipClang()`, clears `hasUnseenArmoryUnlock`, and starts a fresh rematch in 1 tap (unit-tested). |
| **`@ui-hud-architect`** | `app/src/components/BattleOverlays.tsx`, `app/src/components/ArmoryShopModal.tsx` | 1. **`EQUIP & REMATCH` 1-Tap CTA** on the Victory modal whenever `lastPrize` unlocked a new Armor Tier or Weapon.<br>2. **Arcade VS Matchup Line** inside the `BLOOD AND GUTS, GO!` intro banner (`SWORD (EMERALD)  VS  AXE (GOLD)` — compact, zero extra height/overlap even on `375x600` iPhone SE).<br>3. **Armory Collection Progress Counter** (`X/12 Armor · Y/10 Weapons`) cleanly in the Armory subtitle so players feel the collect-em-all pull toward `Trident *` & `Golden Crown *`. |

**Phase 2 Exit Gate:** Tests/build green · `@qa-verifier` 5-viewport zero-overflow/zero-overlap DOM scanner + live captures · `@fun-ux-critic` sign-off · `@deployer` pushes `origin/main` & deploys live.

---

## Phase 3 — Final 5-Viewport Certification & Live Deploy

1. **Exhaustive 5-Viewport DOM & Live Visual Scan (`@qa-verifier`):** Verify `Desktop 1280x800`, `iPad Landscape 1024x768`, `iPad Portrait 768x1024`, `iPhone Safari 390x664`, and `iPhone SE 375x600` — **`0` console/page/WebGL errors, `0` overflows, `0` overlaps, `0` clipped elements**, and all unit tests green.
2. **Final Co-Sign (`@art-director-critic` + `@fun-ux-critic`):** Inspect live captures and sign off clean.
3. **Final Production Deploy (`@deployer`):** Confirm `origin/main` pushed and live HTTP 200 on `https://bloodandguts.sourdough-studios.workers.dev`, then post `@coordinator [done]`!
