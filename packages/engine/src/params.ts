/**
 * Difficulty schedule.
 *
 * Integer thresholds only (no Math.log), so every JS engine agrees on the
 * parameters for a given level. Growth is roughly logarithmic and plateaus at
 * MAX_LEAVES, which fits a portrait phone screen.
 */

export interface LevelParams {
  readonly leafCount: number;
  readonly maxArm: number;
  readonly maxWeight: number;
  /** Extra tray weights that belong on no hook. */
  readonly decoyCount: number;
}

export const MIN_LEAVES = 2;
export const MAX_LEAVES = 12;
export const MAX_DECOYS = 3;

// Each threshold the level reaches adds 1 to the base value.
const LEAF_THRESHOLDS = [3, 6, 15, 35, 80, 200, 450, 1000, 2500, 6000] as const;
const ARM_THRESHOLDS = [5, 30, 150, 800] as const;
const WEIGHT_THRESHOLDS = [4, 12, 40, 120, 400, 1500, 5000] as const;
// Levels 1-7 teach the balance rule; decoys arrive at level 8.
const DECOY_THRESHOLDS = [8, 40, 200] as const;

const BREATHER_EVERY = 5;

function stepsReached(level: number, thresholds: readonly number[]): number {
  let n = 0;
  for (const t of thresholds) if (level >= t) n++;
  return n;
}

export function paramsForLevel(level: number): LevelParams {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError(`Level must be a positive integer, got ${level}`);
  }
  let leafCount = Math.min(MAX_LEAVES, MIN_LEAVES + stepsReached(level, LEAF_THRESHOLDS));
  let decoyCount = Math.min(MAX_DECOYS, stepsReached(level, DECOY_THRESHOLDS));
  // Breather levels: a little easier, so difficulty moves in waves.
  if (level > BREATHER_EVERY && level % BREATHER_EVERY === 0) {
    leafCount -= level > 100 ? 2 : 1;
    decoyCount = Math.max(0, decoyCount - 1);
  }
  leafCount = Math.max(MIN_LEAVES, leafCount);

  return {
    leafCount,
    maxArm: 2 + stepsReached(level, ARM_THRESHOLDS),
    maxWeight: 5 + stepsReached(level, WEIGHT_THRESHOLDS),
    decoyCount,
  };
}
