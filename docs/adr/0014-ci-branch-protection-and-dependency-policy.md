# 0014. CI, branch protection and dependency updates

- **Status:** Accepted
- **Date:** December 23, 2026

## Context

The repository is public on GitHub (`ericangeles/fauxweight`). Changes should
be reviewed and verified before reaching `main`. Dependencies need updates,
but Expo pins exact versions of React Native and its native libraries per SDK,
and updating one alone breaks the app. Two early Dependabot pull requests
showed both problems: they duplicated each other, and one moved the app's
TypeScript to version 7 while Expo SDK 58 expects 6.

## Decision

**Branching**
- `main` is protected: changes arrive only through pull requests, the rule
  applies to administrators too, and force pushes and deletion are blocked.
  No approvals are required, because there is one developer.
- Commits use the developer's personal email, configured for this repository
  only.

**Continuous integration** (`.github/workflows/ci.yml`), on every pull request
and push to `main`:
1. Install with the frozen lockfile.
2. Type-check both packages.
3. Run all tests.
4. Bundle the app for iOS and Android with `expo export`, which catches
   missing modules and broken configuration that tests miss.

The job **Test and typecheck** is a required check on `main`. The workflow has
read-only permissions and cancels superseded runs.

**Dependencies** (`.github/dependabot.yml`)
- Weekly npm updates, scanning **only the workspace root**. The root covers
  both packages and updates the shared lockfile; scanning package folders too
  created duplicate pull requests that could not update the lockfile.
- Minor and patch updates are grouped into one pull request for development
  tools and one for runtime libraries.
- **Excluded from version updates:** Expo, Expo modules, React, React Native,
  React Native libraries, Skia, AsyncStorage, `jest-expo` and `@types/react`.
  These move together with `npx expo install --fix` or an SDK upgrade.
- **Major versions of TypeScript, Jest and `@types/jest` are excluded,**
  because each Expo SDK chooses them. The app uses TypeScript `~6.0.3`; the
  engine stays on 7.
- Security alerts and automatic security-fix pull requests are enabled.
- GitHub Actions versions are updated weekly.

## Alternatives considered

- **No branch protection.** Fast for one developer, but nothing would stop an
  untested change from reaching `main`.
- **Let Dependabot update everything.** Produces pull requests that pass tests
  but leave the app on versions its SDK does not support.
- **Renovate instead of Dependabot.** More configurable, but Dependabot is
  built in and sufficient.

## Consequences

- Every change to `main` has passed type-checking, tests and a full app
  bundle. A run takes about 1 to 1.5 minutes.
- Expo-managed packages must be upgraded deliberately, usually once per SDK
  release.
- Some security fixes cannot be applied automatically. For example, `parse5`
  and `glob` are pinned by Jest's tooling and clear only when Jest or
  `jest-expo` updates. They affect development tools, not the shipped app.
- The public commit history shows the developer's personal email.
