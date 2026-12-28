# Architecture Decision Records

This folder records the significant technical decisions behind Fauxweight:
what was decided, why, which alternatives were rejected, and what each choice
costs. Each record is short and stands on its own.

## Index

| No. | Decision | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-react-native-with-expo.md) | Build the app with React Native and Expo | Accepted |
| [0003](0003-monorepo-with-pure-engine-package.md) | Monorepo with a pure TypeScript engine package | Accepted |
| [0004](0004-on-device-procedural-generation.md) | Generate every level on the device, with no backend | Accepted |
| [0005](0005-deterministic-integer-randomness.md) | Deterministic, integer-only randomness | Accepted |
| [0006](0006-versioned-immutable-levels.md) | Versioned generator and immutable released levels | Accepted |
| [0007](0007-balanced-by-construction-and-exact-solver.md) | Build mobiles balanced by construction; verify with an exact solver | Accepted |
| [0008](0008-fake-weights-as-core-mechanic.md) | Fake weights as the core mechanic | Accepted |
| [0009](0009-skia-and-reanimated-rendering.md) | Draw with Skia and animate on the UI thread | Accepted |
| [0010](0010-tap-to-place-interaction.md) | Tap to place instead of drag and drop | Accepted |
| [0011](0011-zustand-and-asyncstorage-state.md) | Zustand for state, AsyncStorage for saved progress | Accepted |
| [0012](0012-expo-router-ios-android-only.md) | Expo Router; iOS and Android only | Accepted |
| [0013](0013-testing-strategy.md) | Testing strategy | Accepted |
| [0014](0014-ci-branch-protection-and-dependency-policy.md) | CI, branch protection and dependency updates | Accepted |
| [0015](0015-free-game-with-one-time-supporter-unlock.md) | Free game with a one-time Supporter unlock | Proposed |
| [0016](0016-level-select-and-replay.md) | Level select and replay | Accepted |

## Statuses

- **Proposed**: agreed in principle, not built yet.
- **Accepted**: in effect and reflected in the code.
- **Superseded**: replaced by a later record, which it links to.

## Adding a record

1. Copy the structure of an existing record: Context, Decision, Alternatives
   considered, Consequences.
2. Give it the next number and a short, specific title.
3. Add it to the index above.
4. Never rewrite an accepted decision. To change one, write a new record and
   mark the old one **Superseded by NNNN**.
