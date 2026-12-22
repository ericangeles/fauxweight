# 0011. Zustand for state, AsyncStorage for saved progress

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The app needs a small amount of state: the current level, the furthest level
reached, the board in progress, the selected weight and undo history.
Progress must survive the app being closed at any moment.

## Decision

- **State:** Zustand (5.x). Game rules live in pure functions in
  `session.ts`; the store only calls them.
- **Persistence:** Zustand's `persist` middleware with AsyncStorage (2.2),
  saving after every move. Only the level, the furthest level and the
  placements are saved; the selection and undo history are not.
- **The puzzle is never saved.** It is regenerated from the level number
  (see 0005).
- **Saved data is validated on load.** Placements that do not fit the
  regenerated puzzle (wrong length, invalid or repeated tray indices, weights
  on fixed hooks) are discarded, and invalid levels fall back to level 1.

## Alternatives considered

- **MMKV.** Faster and synchronous, and it was the original plan, but it does
  not run in Expo Go. AsyncStorage is fast enough for a few hundred bytes.
- **Redux Toolkit.** Capable, but far more structure than two screens need.
- **React context only.** Workable, but persistence and selective re-renders
  would have to be written by hand.

## Consequences

- The game runs in Expo Go with no native build.
- A corrupted or hand-edited save resets safely instead of crashing.
- The store holds only one puzzle in progress. The planned daily puzzle needs
  its own saved board, so the store must be restructured first.
- Progress is stored only on the device. Cloud sync is not planned for the
  MVP.
