# Fauxweight

A logic puzzle about hanging mobiles. Hang weights from the tray so every bar
balances (weight × arm length equal on both sides). From level 8 on, the tray
also holds fake weights that belong on no hook, so players must work out which
weights are real. React Native (Expo) app plus a pure TypeScript puzzle engine.

The full rules and design are in [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md).
Technical decisions and their reasons are in [docs/adr/](docs/adr/README.md).

## Layout

```
packages/engine/   @fauxweight/engine: rng, model, generator, solver, uniqueness
apps/mobile/       @fauxweight/mobile: Expo app (Expo Router, Skia, Reanimated, Zustand)
```

## Run the app

```
pnpm install
pnpm mobile          # starts the Expo dev server
```

Then either:

- **Your phone:** install **Expo Go** from the App Store or Google Play and scan
  the QR code. Phone and Mac must be on the same Wi-Fi.
- **iOS Simulator:** press `i` (needs Xcode).
- **Android emulator:** press `a` (needs Android Studio).

Everything the app uses ships inside Expo Go, so no native build is needed yet.

## Checks

From the repo root: `pnpm test` and `pnpm typecheck` run both packages.
App tests use Jest with React Native Testing Library: `test/game.test.ts`
(layout, tilt, move rules), `test/store.test.ts` (saved progress) and
`test/screens.test.tsx` (screens driven by taps, as a player would).
In `apps/mobile`: `pnpm doctor` runs Expo's project health checks.

## Engine commands

Run from `packages/engine`:

| Command | What it does |
|---|---|
| `pnpm test` | Unit tests, brute-force solver check, golden level hashes |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm analyze [from] [to] [bucket]` | Difficulty and timing report per level range |
| `pnpm golden:update` | Writes the golden snapshot for a new generator version |

## Rules the engine must keep

- **Determinism.** Only integer math in the PRNG and the difficulty schedule.
  No `Math.random`; a test enforces this.
- **Shipped levels never change.** Levels are keyed by
  `(GENERATOR_VERSION, level)`. Golden hashes cover levels 1-300 plus spot
  checks up to 10,000. To change generation, add a new version.
