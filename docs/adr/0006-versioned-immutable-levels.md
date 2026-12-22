# 0006. Versioned generator and immutable released levels

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Levels are generated from code, so any change to the generator, however
small, can silently change every level. A player stuck on level 312 could
update the app and find a different level 312. Over-the-air updates make this
easier to do by accident, because JavaScript changes reach players without a
store release.

## Decision

- A level is identified by **(generator version, level number)**. The current
  version is 1.
- **Once a version is released, its output never changes.** Improvements ship
  as a new version, and the old version keeps working for players who started
  on it.
- **Golden tests** store a fingerprint of every level from 1 to 300, plus
  levels 500, 1,000, 2,500, 5,000 and 10,000. The test suite fails if any
  fingerprint changes.
- The update script refuses to overwrite an existing snapshot unless it is run
  with `--force`, which is only allowed before a version is released.

## Alternatives considered

- **No versioning; accept that levels change.** Breaks saved progress and
  sharing, and makes difficulty tuning feel arbitrary to players.
- **Store every generated level.** Removes the problem but contradicts 0004.

## Consequences

- Version 1 has not been released, so its snapshot was regenerated twice:
  after the rename to Fauxweight and after adding fake weights. From the first
  public release, this is no longer allowed.
- Supporting several generator versions at once will add code over time. The
  engine already rejects unknown versions.
- The app does not yet record which version a player started on. That must be
  added before version 2 exists.
