# 0003. Monorepo with a pure TypeScript engine package

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The puzzle logic (random numbers, generation, solving, uniqueness checks) is
the most important and most testable part of the game. It must run on phones,
but also in Node: in unit tests, in a command-line tool that analyses
thousands of levels, and possibly on a server or a website later.

## Decision

Use one repository with **pnpm workspaces**:

```
packages/engine/   @fauxweight/engine  (pure TypeScript)
apps/mobile/       @fauxweight/mobile  (Expo app)
```

- The engine imports **nothing** from React or React Native. Its entry point
  is its TypeScript source, which Metro bundles directly, so there is no
  build step.
- pnpm uses the **hoisted** layout (`node-linker=hoisted` in `.npmrc`).
  Expo SDK 58 supports pnpm's default isolated layout, but some React Native
  libraries still fail to resolve with it; hoisting avoids that class of
  problem.

## Alternatives considered

- **Engine code inside the app.** Simpler at first, but the tuning tool and
  tests would have to load React Native, and nothing would stop UI code from
  creeping into the logic.
- **Separate repositories.** Changes that touch both engine and app would need
  coordinated releases. Not worth it for one developer.
- **npm or Yarn workspaces.** Would work. pnpm was already installed and is
  fast and strict about declared dependencies.

## Consequences

- `pnpm analyze` can generate and report on 10,000 levels in seconds.
- The engine runs in a background thread, on a server or on the web without
  changes.
- Two packages use different TypeScript majors (engine 7, app 6, per 0014),
  so a version bump can affect one and not the other.
