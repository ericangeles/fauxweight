# 0007. Build mobiles balanced by construction; verify with an exact solver

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Every level must have exactly one solution (design pillar: fair). Generating
random mobiles and hoping they balance would waste time and could produce
unsolvable or ambiguous puzzles.

## Decision

**Generation works top-down,** so every bar balances by construction:

1. Pick a total weight for the whole mobile.
2. At each bar, pick arm lengths *a* and *b* with no common factor such that
   *a* + *b* divides the bar's load. Give the left side
   *load × b / (a + b)* and the right side *load × a / (a + b)*.
3. Recurse until each hook has one weight within the level's range. Splits
   favour bushy trees over long chains, so mobiles fit a phone screen.

**Verification uses an exact solver:**

- Backtracking over empty hooks, branching on distinct tray values so equal
  weights do not create duplicate solutions.
- After every placement, each bar is checked for feasibility. A bar balances
  only if left = *b* × *m* and right = *a* × *m* for some whole number *m*, so
  the solver bounds *m* from each side's placed weights plus the smallest and
  largest remaining tray weights. The bound is a relaxation, so it never
  discards a real solution.
- Uniqueness is checked by asking for up to two solutions.

## Alternatives considered

- **Bottom-up generation** (pick leaf weights, then derive arm lengths). Arm
  lengths quickly exceed the screen-friendly maximum of 6, so most attempts
  would be rejected.
- **A general SAT or constraint solver library.** More powerful than needed,
  larger to ship, and harder to reason about than a solver of about 140 lines.

## Consequences

- The solver is verified against brute-force search on every small level from
  1 to 400.
- The solver relies on arm lengths being known and sharing no common factor.
  The planned "unknown arm length" rule would need solver changes.
- Search effort is used as a rough difficulty measure. It does not reflect how
  hard a puzzle feels to a person; a grader based on human reasoning
  techniques is planned.
