# 0016. Level select and replay

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Players asked to play finished levels again, and to restart from level 1.
A first attempt added a "Start over" link and a typed, developer-only level
jump. The typed jump was clunky, and limiting it to reached levels made it a
player feature in all but name.

## Decision

- A **Levels** screen, opened from "Furthest: level N · Levels" on Home, shows
  a grid of every level reached. Finished levels are filled with a check; the
  furthest level is outlined and marked "Next". Levels not reached are not
  shown, so nothing is spoiled. The grid opens near the furthest level and only
  renders tiles on screen, so it scales to thousands of levels.
- **Replays start from an empty board.** Solutions are not saved: the value of
  a level is solving it.
- **Replays never cost progress.** The store keeps the furthest level's
  unfinished board in `furthestBoard` while another level is open. Continue on
  Home always opens the furthest level with that board. Finishing a replay
  offers "Back to levels" and "Continue · Level N"; Next from a replay never
  raises the furthest level.
- **Start over and the typed jump were dropped.** Replaying level 1 does what
  Start over did.
- **Development only:** a switch on the Levels screen shows the next 100 levels
  not reached, for testing. Opening one is a **preview**, labelled "DEV
  PREVIEW": it never changes the furthest level, so the levels skipped over
  stay unfinished, and Continue still opens the real furthest level with its
  board. An earlier version counted the previewed level as reached, which
  marked every skipped level finished. The switch is inside a `__DEV__`
  branch, which production builds remove.

## Alternatives considered

- **Start over plus a typed jump.** Built and rejected as clunky, and Start
  over duplicated replaying level 1.
- **Saving each level's solution or best time.** Useful, but kept for the
  planned Supporter statistics (see 0015).
- **Showing future levels as locked tiles.** An endless grid of locks adds
  nothing and invites spoilers.

## Consequences

- Saved progress gains one field, `furthestBoard`. Older saves without it load
  with an empty one.
- The store now distinguishes the level being played from the furthest level,
  which the planned daily puzzle can build on.
