# 0009. Draw with Skia and animate on the UI thread

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The board is a hanging mobile whose bars sway and settle as weights are added.
Animating it through React state would re-render on every frame and stutter
whenever the JavaScript thread is busy.

## Decision

- **Drawing:** `@shopify/react-native-skia` (2.14) draws the mobile on a GPU
  canvas: bars, strings, unit marks, labels and weights.
- **Motion:** `react-native-reanimated` (4.7) shared values hold each bar's
  angle. A frame callback runs a damped spring on the UI thread toward a
  target angle proportional to how uneven the torques are, capped at 10
  degrees. React only re-renders when a weight is placed or removed.
- **Shared renderer:** `MobileDrawing.tsx` is used by both the playable board
  and the decorative mobile on the Home screen, which adds a gentle idle sway.
- **Layout:** computed once per level, in pure functions. Strings always hang
  straight down. Subtrees are packed by outline, and a child may hang lower to
  tuck under its sibling, trading spare height for width on a portrait screen.
  Arm lengths stay to scale within each bar.

## Alternatives considered

- **React Native views and SVG.** Fine for static shapes, but animating many
  connected parts each frame is slower and more complex.
- **A physics engine.** Unnecessary: the motion is cosmetic, and a simple
  spring is deterministic and cheap.
- **Reanimated's built-in springs per bar.** The number of bars varies by
  level, and one frame callback over an array is simpler than a variable
  number of animated values.

## Consequences

- Smooth swaying even when the JavaScript thread is busy.
- Skia cannot draw in Jest, so screen tests replace the board with a stand-in
  (see 0013).
- The frame callback keeps running after bars settle, though it exits early.
  Pausing it when idle is a known, small battery improvement.
- In levels 3,000 to 10,000, about 1 in 300 levels draws weights slightly
  smaller than ideal on a 360-point-wide phone. A test guarantees weights
  never fall below a 10-point radius on sampled levels.
