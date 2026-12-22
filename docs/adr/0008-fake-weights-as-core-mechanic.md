# 0008. Fake weights as the core mechanic

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The first engine built plain balance puzzles: hang every tray weight so every
bar balances. Analysis of 10,000 generated levels showed that **none** ever
needed a pre-filled hook to be unique. The reason is structural: in a tree of
bars, the arm lengths fix each hook's share of the total weight, and the
tray's sum fixes the total. Every answer follows by arithmetic.

Market research also found more than a dozen published games with this exact
rule, including Tare, suspens., Poise and Counterweight. The game needed a
real difference, and the puzzle needed real deduction.

## Decision

From level 8, the tray includes **fake weights** that belong on no hook. The
game states how many fakes exist but never which ones.

- The number of fakes grows from 1 (level 8) to 2 (level 40) to 3 (level 200).
  Breather levels have one fewer.
- For each fake, the generator samples 6 candidate weights and keeps the one
  that preserves a unique solution while making the solver work hardest, which
  is the most plausible counterfeit. If none preserves uniqueness, it stops
  adding fakes.
- The game was renamed **Fauxweight** ("faux" means fake) to put this mechanic
  in the name.

## Alternatives considered

- **Hidden weights in sealed boxes.** Also breaks pure arithmetic, but adds a
  second unknown type that is harder to teach first. Kept for a later rule set.
- **Unknown arm lengths.** Same benefit, but needs solver changes (see 0007).
- **Pre-filled hooks only.** They never become necessary (see Context).

## Consequences

- Players must reason about which weights are real (for example, divisibility
  of the total) before placing anything.
- The solver works 2 to 3 times harder than before, and generation stays under
  about 3 ms per level.
- Levels 1 to 7 teach the balance rule without fakes; the tutorial introduces
  fakes on level 8.
