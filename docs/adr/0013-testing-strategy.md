# 0013. Testing strategy

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Correctness matters most in the engine: one ambiguous or unsolvable level
breaks the game's promise. The app also needs tests that behave like a player,
tapping real screens, without a device.

## Decision

| Layer | Tool | Covers |
|---|---|---|
| Engine | Vitest 5 | Determinism, uniqueness for levels 1 to 300 and deep levels, brute-force cross-check of the solver, fake weights, golden level fingerprints, the `Math.random` ban |
| App logic | Jest 30 with `jest-expo` | Layout, tilt direction, bar colours, unit marks, tutorial messages, move rules, save validation, screen fit across levels 1 to 10,000 |
| App screens | React Native Testing Library 14 with Expo Router's testing library | Real routes and screens driven by taps: Home, tray, hooks, undo, reset, solving, next level, fakes, tutorial, resume after reopening |
| Saved progress | Jest with in-memory AsyncStorage | What is saved, what is restored, damaged saves |

Specific choices:

- **The app uses Jest, the engine uses Vitest.** Expo supports Jest
  (`jest-expo` mocks native modules). The engine has no React Native code, and
  Vitest is faster and simpler for pure TypeScript.
- **The Skia board is replaced by a stand-in in screen tests,** with one
  button per hook calling the same callback. Its drawing and hit-testing are
  covered by the logic tests.
- **Testing Library 14 is fully asynchronous.** `render`, `fireEvent` and
  `act` must be awaited.

## Alternatives considered

- **Vitest for the app too.** Expo does not support it, and mocking React
  Native by hand is fragile.
- **Snapshot tests.** They break on every visual change and say little about
  behaviour.
- **End-to-end tests only.** Slow, need a simulator, and harder to run in CI.

## Consequences

- 19 engine tests and 42 app tests run in CI on every pull request.
- A deliberate-bug check confirmed the suite catches real regressions: breaking
  two features made exactly two tests fail.
- **Gap:** taps on the actual drawn board are only tested manually. Maestro
  end-to-end tests on the iOS simulator are planned, which first need
  invisible tap targets per hook (see 0010).
