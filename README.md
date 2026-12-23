# Blood and Guts

Web-first 3D game built with **Three.js**, **React 19**, **TypeScript**, **Vite 7**, **Tailwind CSS v4**, and **Zustand**, structured in the Sourdough Studios `app/` layout for seamless future **iOS / iPadOS (Capacitor)** deployment.

## Quick Start

```powershell
cd app
npm install
npm run dev
```

## Scripts (run in `app/`)

- `npm run dev` — Start Vite dev server
- `npm run build` — Typecheck (`tsc -b`) and build production bundle to `app/dist/`
- `npm run preview` — Preview production build
- `npm run typecheck` — Run TypeScript project references check
- `npm test -- --run` — Run Vitest unit test suite

## Adding iOS Later

`app/capacitor.config.ts` is already configured with `appId: 'com.sourdoughstudios.bloodandguts'` and `webDir: 'dist'`. When ready for iOS/TestFlight, install `@capacitor/ios`, run `npx cap add ios`, and run Sourdough Studios' `bootstrap-ios-ci.ps1`.
