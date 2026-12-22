# 0002. Build the app with React Native and Expo

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The game must ship on iOS and Android from one codebase. It is a 2D puzzle:
mostly interface, one animated board, no 3D and no real physics engine. The
developer preferred TypeScript.

## Decision

Use **React Native** with **Expo** (SDK 58, React Native 0.88, React 19.3),
written in strict TypeScript.

Expo provides:

- **Expo Go**, which runs the app on a real phone without Xcode or Android
  Studio. Every library the MVP uses is included in Expo Go.
- **Expo's build and submit services** (formerly EAS), which build and sign
  store releases in the cloud.
- **Continuous Native Generation**: the `ios/` and `android/` folders are
  generated on demand and are not committed.

## Alternatives considered

| Option | Why not |
|---|---|
| Flutter | Originally recommended for its consistent rendering. Rejected because the developer prefers TypeScript, and React Native with Skia renders custom 2D graphics just as well. |
| Unity | Large app size and slow start-up for a 2D puzzle; awkward for menus and settings. |
| Godot | Good 2D engine, but weaker support for in-app purchases, accessibility and store services on mobile. |
| Native Swift and Kotlin | Best platform feel, but everything is built twice. |

## Consequences

- One TypeScript codebase serves both platforms, and the puzzle engine can
  also run in Node for tools and tests (see 0003).
- Expo upgrades ship breaking changes once or twice a year. Versions of React
  Native and its native libraries are pinned per SDK and must be upgraded
  together (see 0014).
- Features that need native code outside Expo Go, such as in-app purchases,
  require a custom development build (see 0015).
