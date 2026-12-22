# 0015. Free game with a one-time Supporter unlock

- **Status:** Proposed. To be built after the MVP.
- **Date:** December 23, 2026

## Context

The game's pillars rule out ads, timers, energy systems and anything that
makes puzzles frustrating in order to sell help. Direct competitors are free.
Google Play does not allow a free app to become paid later; it would have to
be republished under a new package name.

## Decision

- The app is **free to download**, and every level is free forever.
- A single, optional, one-time **Supporter** purchase (non-consumable) unlocks
  a Supporter badge, one extra colour theme and a thank-you message. Future
  extras, such as the daily puzzle archive and statistics, are added to it at
  no further cost.
- **Price:** ₱149 in the Philippines and US$2.99 as the base for other
  countries, possibly ₱99 for a two-week launch sale. Both stores' prices
  include the Philippines' 12% VAT on digital services; at a 15% store fee,
  about ₱113 per sale reaches the developer.
- **Implementation:** RevenueCat (`react-native-purchases`) handles both
  stores and receipt checks. A "Restore purchase" button is included, as both
  stores require.
- **Timing:** launch free first; add Supporter in a later update.

## Alternatives considered

- **Paid download.** Fewer installs against free competitors, especially in
  the Philippines, and it cannot be undone on Google Play.
- **Selling hints or other consumables.** Creates an incentive to make puzzles
  harder to sell help, which contradicts the design pillars.
- **Ads.** Contradict the calm, distraction-free positioning.
- **Subscriptions.** Too heavy for a small puzzle game.

## Consequences

- Purchases do not run in Expo Go, so testing them needs a custom development
  build.
- Apple Developer (US$99 per year) and Google Play developer (US$25 once)
  accounts are required before anything can be sold.
- The unlock must be checked locally and restorable on reinstall.
- Revenue per user will be low; the bet is on goodwill, reviews and word of
  mouth.
