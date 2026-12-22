# 0010. Tap to place instead of drag and drop

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The original plan was to drag weights from the tray onto hooks. Expo SDK 58
ships version 3 of `react-native-gesture-handler`, which has a new API. Drag
and drop is also harder to use one-handed and with assistive technologies.

## Decision

- Interaction is by **tapping**: tap a tray weight to pick it up, then tap a
  hook to hang it. Tapping a filled hook with a weight selected swaps it;
  tapping it with nothing selected takes the weight back.
- The board detects taps with a `Pressable` around the canvas and finds the
  nearest hook within 1.6 disc radii. `react-native-gesture-handler` was
  removed as unused.
- Undo keeps up to 200 steps. Reset can itself be undone.

## Alternatives considered

- **Drag and drop now.** More tactile, but more code, a new gesture API and
  weaker accessibility, for the MVP.
- **Both from the start.** Doubles the interaction code before the game has
  been playtested.

## Consequences

- Simple, accessible controls, with a hint line guiding each step.
- Drag and drop remains planned as an alternative, not a replacement.
- Hooks are not yet individual accessible elements; screen readers see the
  board as one control. Invisible tap targets per hook would fix this and
  enable end-to-end tests (see 0013).
