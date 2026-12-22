# 0004. Generate every level on the device, with no backend

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The game has endless levels. They could be generated on a server, shipped as
a pre-built list, or generated on the phone.

## Decision

Generate each level **on the device**, on demand, from its level number. The
app makes no network calls and has no backend.

The daily puzzle (planned) works the same way, seeded from the UTC date, so
every player gets the same daily puzzle without a server.

## Alternatives considered

- **Server-side generation.** Adds hosting cost, an outage risk and a privacy
  surface, and the game would stop working offline.
- **A bundled list of pre-generated levels.** Finite by definition, and it
  makes the app larger. Generation is fast enough that storage buys nothing.

## Consequences

- Generating and verifying a level takes at most about 3 ms on a laptop for
  levels 1 to 10,000. Phones are slower, but this is still well within one
  frame. It has not yet been measured on a device.
- Cost does not grow with the number of players, and the game works fully
  offline.
- There is no server to validate scores. If leaderboards are added, a server
  can cheaply re-check submitted solutions, because levels are deterministic
  (see 0005).
- Generation runs on the JavaScript thread. If it ever becomes slow, the next
  level can be generated in advance while the player solves the current one.
