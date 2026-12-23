# Blood and Guts — Project Context

- **App:** Blood and Guts (`com.sourdoughstudios.bloodandguts`, repo: `bloodandguts`) — Web-first 3D game built with Three.js and 100% scratch-built procedural 3D models, structured for future iOS/iPadOS Capacitor deployment.
- **Stack:** React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Zustand 5, Three.js, Vitest.
- **Architecture Map:** Read `APP_MAP.md` when adding/changing screens, modes, HUDs, 3D systems, or major features.

## Quick Commands (run in `app/`)
- Dev server: Allocate a free port via `C:\Users\peter\.gemini\config\scripts\allocate-port.ps1`, then `npm run dev -- --port <PORT> --host --strictPort`
- Unit tests: `npm test -- --run`
- Production build: `npm run build` (`tsc -b && vite build`)
- Typecheck: `npm run typecheck`

## Project-Specific Invariants
- **100% Scratch-Built Procedural 3D Models:** All 3D models, props, characters, and textures are generated procedurally in Three.js under `app/src/three/` with reusable PBR materials and clean GPU disposal.
- **60 FPS WebGL Budget:** Cap `devicePixelRatio` at `2`, avoid `backdrop-filter` over the live WebGL canvas, avoid per-frame heap allocations in `requestAnimationFrame` loops, and avoid per-entity `THREE.PointLight`s.
- **iOS-Ready Layout:** Keep web app inside `app/` with `safe-area-inset-*` CSS variables, `viewport-fit=cover`, and 44pt+ touch targets so adding iOS (`npx cap add ios` + `bootstrap-ios-ci.ps1`) requires zero structural refactoring.
- **Releases:** Push `origin/main` for checkpoints only; never trigger TestFlight tags or `release-ios.ps1` unless explicitly requested.
