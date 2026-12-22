/** Which levels the golden snapshot covers. Shared by the test and the update script. */
export const GOLDEN_RANGE_END = 300;
export const GOLDEN_SPOT_LEVELS = [500, 1000, 2500, 5000, 10000] as const;

export function goldenLevels(): number[] {
  const levels: number[] = [];
  for (let n = 1; n <= GOLDEN_RANGE_END; n++) levels.push(n);
  return [...levels, ...GOLDEN_SPOT_LEVELS];
}

export function goldenPath(version: number): URL {
  return new URL(`../test/golden/v${version}.json`, import.meta.url);
}
