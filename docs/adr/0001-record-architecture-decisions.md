# 0001. Record architecture decisions

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

Fauxweight is built by one developer with help from an AI assistant, across
many short sessions. Reasons for choices are easy to lose: why a library was
picked, why a simpler option was rejected, or why a rule such as "released
levels never change" exists. Without a record, later changes risk undoing a
decision without knowing what it protected.

## Decision

Keep Architecture Decision Records in `docs/adr/`, one Markdown file per
decision, numbered in order. Each record states its context, the decision,
the alternatives considered and the consequences.

Records 0002 to 0015 were written together on December 23, 2026, to capture
decisions made during the first weeks of development. Their dates are the
date of writing; the decisions themselves are older.

## Alternatives considered

- **Comments in code only.** Good for local details, but decisions that span
  several files, such as versioning or the dependency policy, have no single
  home in the code.
- **The game design document.** It describes what the game does, not why the
  implementation is built a certain way. Mixing the two would make both
  harder to read.

## Consequences

- New contributors, and future sessions, can see why the system looks the way
  it does.
- Each significant change needs a short new record. This is a small, ongoing
  cost.
