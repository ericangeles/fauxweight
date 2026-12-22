# 0005. Deterministic, integer-only randomness

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Level 312 must be the same puzzle for every player, on every device, forever.
Players compare levels with friends, and saved progress refers to levels by
number only. JavaScript engines (Hermes on phones, V8 in Node) do not
guarantee identical floating-point results for functions like `Math.log`, and
`Math.random` cannot be seeded at all.

## Decision

- **Seeds:** a level's seed is a hash of `fauxweight:v<version>:level:<n>`,
  using FNV-1a followed by the MurmurHash3 finalizer.
- **Generator:** sfc32, a small fast generator that uses only 32-bit integer
  operations (`Math.imul`, `| 0`, `>>> 0`). Ranges use rejection sampling to
  avoid bias.
- **Difficulty schedule:** integer level thresholds, not logarithms.
- **Rule:** `Math.random` is banned in the engine. A test fails the build if it
  appears in engine source code.

## Alternatives considered

- **PCG32.** Excellent quality, but it needs 64-bit integers, which JavaScript
  only offers through slow BigInt arithmetic.
- **Mulberry32.** Simple, but a 32-bit state is weaker than sfc32's 128 bits.
- **Logarithmic difficulty curves.** Smoother on paper, but floating-point
  differences at threshold boundaries could change a level's parameters
  between engines.

## Consequences

- Any level can be rebuilt from its number alone. The app saves only the level
  number and the player's placements, never the puzzle.
- Golden tests can fingerprint levels (see 0006).
- Integer thresholds make difficulty rise in steps rather than a smooth curve.
  Breather levels every fifth level soften this.
