# Blood and Guts

Web-first 3D samurai arena brawler built from Acer Stanley's game design (`DESIGN_DOC.md`) with **Three.js**, **React 19**, **TypeScript 5.9**, **Vite 7**, **Tailwind CSS v4**, and **Zustand 5** — with 100% scratch-built procedural 3D models, shaders, and Web Audio SFX/music, structured in `app/` for future **iOS / iPadOS (Capacitor)** builds.

> **For Antigravity / AI Coding Assistants:** Start by reading [`GEMINI.md`](./GEMINI.md) (project rules & 60 FPS WebGL invariants) and [`APP_MAP.md`](./APP_MAP.md) (full module & screen architecture) before making major changes.

---

## Quick Start (Local Development)

Requires **Node.js 20+ (LTS)** and **Git**.

```bash
git clone <YOUR_REPO_URL>
cd bloodandguts/app
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

---

## Commands (run inside `app/`)

| Command | What It Does |
| --- | --- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm test -- --run` | Run all Vitest unit tests |
| `npm run typecheck` | Run TypeScript typechecking (`tsc -b --noEmit`) |
| `npm run build` | Typecheck + build production bundle into `app/dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run deploy` | Build and publish `app/dist/` to Cloudflare Workers via Wrangler |

---

## Project Structure (Where to Edit What)

- **`GEMINI.md`** — Project rules, invariants, and quick commands for Antigravity.
- **`APP_MAP.md`** — Architecture diagram, screens, and module breakdown.
- **`DESIGN_DOC.md`** — Acer Stanley's original game design notes & requirements.
- **`app/src/game/catalog.ts`** — All 12 Armor/Weapon Tiers, 10 Weapons, 3 Specials (`Lava Rise`, `Air Burn`, `Gold Shot`), 3 Counter Potions, 9 Combat Modes, and Warrior Profiles.
- **`app/src/game/combatEngine.ts`** — Core combat rules, hit detection, AI opponents, Bosses (`Shadow King`, `Shadow Warlord`, `Shadow Storm`, `Shadow Inferno`, `Shadow Gale`), `Dungeon` Floor 100, `Storm` ultimate, and `Smoke Bomb` blind/DoT.
- **`app/src/game/types.ts`** — Shared TypeScript types for fighters, projectiles, combat events, and match state.
- **`app/src/store/gameStore.ts`** — Persisted Zustand state (`localStorage`), Hydrobucks economy, shop unlocks, settings, and Creator/Admin unlock code hashes.
- **`app/src/three/SceneViewport.tsx`** — Main 60 FPS Three.js render loop, cameras (`3D` / `2.5D` / `2D`), keyboard/mouse input, and event-to-VFX/SFX wiring.
- **`app/src/three/models/`** — Procedural 3D Samurai rig (`samuraiRig.ts`, wounds, animations, KO collapse), weapons/projectiles (`weapons3D.ts`), and grasslands/dungeon arena (`grasslandsArena.ts`, `arenaProps.ts`).
- **`app/src/three/vfx/combatVfx.ts`** — Pooled 3D particle effects, blood splatters/pools, smoke clouds, storm pillars, and blade trails.
- **`app/src/three/shaders/aaaShaders.ts` & `weather/weatherSystem.ts`** — Custom GLSL post-processing, rim lighting, grass shaders, and weather moods.
- **`app/src/audio/`** — Procedural Web Audio music (`musicEngine.ts`), SFX (`soundEngine.ts`), and haptics (`hapticsEngine.ts`).
- **`app/src/components/`** — React UI (`TitleScreen.tsx`, `ArmoryShopModal.tsx`, `BattleHud.tsx`, `TouchControls.tsx`, `BattleOverlays.tsx`).

---

## Publishing Live to Cloudflare Workers (Free)

`app/wrangler.jsonc` is pre-configured with no hardcoded account ID, so you can publish directly to your own Cloudflare account:

```bash
cd app
npx wrangler login
npm run deploy
```

Wrangler will deploy `app/dist/` and print your live `https://bloodandguts.<your-subdomain>.workers.dev` URL.

---

## Secret Unlock Codes Note

- No API keys, tokens, or `.env` secrets are stored in this repository.
- The two in-game profile unlock gates (**Acer (Creator)** and **Peter (Admin)**) check against FNV-1a hashes in `app/src/store/gameStore.ts` (`CREATOR_CODE_HASH` and `ADMIN_CODE_HASH`) so plaintext codes never ship in the built game bundle.
- If you want to change those unlock codes after cloning/forking, compute a new 32-bit FNV-1a hash of your chosen uppercase code and update `CREATOR_CODE_HASH` / `ADMIN_CODE_HASH` in `app/src/store/gameStore.ts` (and matching tests in `gameStore.test.ts` / `App.test.tsx`).

---

## Future iOS / iPadOS (Capacitor)

`app/capacitor.config.ts` is already configured with `appId: 'com.sourdoughstudios.bloodandguts'` and `webDir: 'dist'`, and the UI already respects `100dvh`, `safe-area-inset-*`, and `44px+` touch targets. When ready for native iOS on a Mac or CI:

```bash
cd app
npm install @capacitor/ios
npx cap add ios
npm run build
npx cap sync ios
```
