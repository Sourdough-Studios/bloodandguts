# Blood and Guts — Project Context

- **App:** Blood and Guts (`com.sourdoughstudios.bloodandguts`) — Web-first 3D samurai arena game built with Three.js and 100% scratch-built procedural 3D models, structured for future iOS/iPadOS Capacitor deployment.
- **Stack:** React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Zustand 5, Three.js, Vitest.
- **Architecture Map:** Read `APP_MAP.md` when adding or changing screens, combat modes, HUDs, 3D systems, or major features. Read `README.md` for project setup and file ownership.

## Quick Commands (run in `app/`)
- Dev server: `npm run dev` (or `npm run dev -- --port 5173 --host --strictPort`)
- Unit tests: `npm test -- --run`
- Typecheck: `npm run typecheck`
- Production build: `npm run build` (`tsc -b && vite build`)
- Deploy to Cloudflare Workers: `npm run deploy` (after `npx wrangler login`)

## Project-Specific Invariants
- **100% Scratch-Built Procedural 3D Models:** All 3D models, props, characters, weapons, and textures are generated procedurally in Three.js under `app/src/three/` with reusable PBR materials and clean GPU disposal.
- **60 FPS WebGL Budget:** Cap `devicePixelRatio` at `2`, avoid `backdrop-filter` over the live WebGL canvas, avoid per-frame heap allocations in `requestAnimationFrame` loops, and avoid per-entity `THREE.PointLight`s.
- **Zero Black Outline Hulls:** Keep `uEdgeStrength = 0.0` in `WoodblockInkPostShader` and never add `BackSide` black outline shells to models.
- **Mobile & iOS-Ready Layout:** Keep the web app inside `app/` with `100dvh`, `safe-area-inset-*` CSS variables, `viewport-fit=cover`, and `44px+` touch targets so wrapping with Capacitor (`npx cap add ios`) requires zero structural refactoring.
- **No Plaintext Access Codes in UI/Bundles:** Creator (`Acer`) and Admin (`Peter`) profile unlock gates in `app/src/store/gameStore.ts` verify against FNV-1a hashes so secret codes are never leaked in the UI or built `dist/assets/*.js`.
