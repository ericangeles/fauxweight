# 0012. Expo Router; iOS and Android only

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The MVP has two screens, Home and Play, and will grow to include a daily
puzzle and settings. The Expo template also enables a web version, which
started by accident during testing and failed, because the game does not set
up Skia for the web.

## Decision

- **Navigation:** Expo Router, with routes in `apps/mobile/src/app/`
  (`index.tsx` for Home, `play.tsx` for Play). Non-route code lives outside
  that folder.
- **Platforms:** `app.json` lists only `ios` and `android`. The web target
  and its script were removed.

## Alternatives considered

- **React Navigation configured by hand.** Expo Router is built on it and adds
  file-based routes, deep links and test utilities with less setup.
- **Keep web.** Would require loading Skia's WebAssembly build and testing a
  third platform, for no current benefit.

## Consequences

- New screens are added by creating a file.
- Expo Router's testing library renders the real routes in tests (see 0013).
- A web version of the daily puzzle remains possible later, because the engine
  is platform-independent (see 0003), but it would need its own decision.
