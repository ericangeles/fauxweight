# Fulcrum

A logic puzzle about balancing hanging mobiles. React Native (Expo) app plus a
pure TypeScript puzzle engine.

## Layout

```
packages/engine/   @fulcrum/engine: rng, model, generator, solver, uniqueness
apps/mobile/       Expo app (not created yet)
```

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
