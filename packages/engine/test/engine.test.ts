import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  GENERATOR_VERSION,
  MAX_LEAVES,
  armPairs,
  barSpans,
  countLeaves,
  createRng,
  generateDaily,
  generateLevel,
  isSolved,
  paramsForLevel,
  puzzleHash,
  solve,
  type MobileNode,
  type Puzzle,
} from '../src/index';
import { goldenLevels, goldenPath } from '../tools/golden';

const maxArmIn = (n: MobileNode): number =>
  n.kind === 'leaf' ? 0 : Math.max(n.armL, n.armR, maxArmIn(n.left), maxArmIn(n.right));

function assertValidPuzzle(p: Puzzle): void {
  const params = paramsForLevel(p.level === 0 ? 150 : p.level);
  expect(p.leafCount).toBe(params.leafCount);
  expect(countLeaves(p.root)).toBe(p.leafCount);
  expect(p.leafCount).toBeLessThanOrEqual(MAX_LEAVES);
  expect(maxArmIn(p.root)).toBeLessThanOrEqual(params.maxArm);
  for (const w of p.solution) {
    expect(w).toBeGreaterThanOrEqual(1);
    expect(w).toBeLessThanOrEqual(params.maxWeight);
  }

  // The intended solution balances every bar.
  expect(isSolved(p.root, p.solution)).toBe(true);

  // Givens match the solution, and the tray holds the remaining weights plus decoys.
  const expectedTray: number[] = [...p.decoys];
  p.givens.forEach((g, i) => {
    if (g == null) expectedTray.push(p.solution[i] as number);
    else expect(g).toBe(p.solution[i]);
  });
  expect([...p.tray]).toEqual(expectedTray.sort((a, b) => a - b));
  expect(p.decoys.length).toBeLessThanOrEqual(params.decoyCount);
  expect(p.stats.decoyCount).toBe(p.decoys.length);
  for (const d of p.decoys) {
    expect(d).toBeGreaterThanOrEqual(1);
    expect(d).toBeLessThanOrEqual(params.maxWeight);
  }

  // Exactly one solution, and it is the intended one.
  const result = solve(p.root, p.leafCount, p.givens, p.tray, { limit: 2 });
  expect(result.truncated).toBe(false);
  expect(result.solutions).toEqual([[...p.solution]]);
}

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 100 }, () => a.nextU32());
    const seqB = Array.from({ length: 100 }, () => b.nextU32());
    expect(seqA).toEqual(seqB);
    expect(createRng(43).nextU32()).not.toBe(seqA[0]);
  });

  it('keeps int() inside its range and covers it', () => {
    const rng = createRng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = rng.int(3, 9);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(9);
      seen.add(v);
    }
    expect(seen.size).toBe(7);
  });
});

describe('params', () => {
  it('follows the planned curve and plateaus', () => {
    expect(paramsForLevel(1).leafCount).toBe(2);
    expect(paramsForLevel(11).leafCount).toBe(4);
    expect(paramsForLevel(101).leafCount).toBe(7);
    expect(paramsForLevel(1001).leafCount).toBe(10);
    expect(paramsForLevel(100_001).leafCount).toBe(MAX_LEAVES);
    expect(paramsForLevel(100_001).maxArm).toBe(6);
  });

  it('makes every 5th level a breather', () => {
    expect(paramsForLevel(20).leafCount).toBeLessThan(paramsForLevel(21).leafCount);
    expect(paramsForLevel(1000).leafCount).toBeLessThan(paramsForLevel(1001).leafCount);
    expect(paramsForLevel(1000).decoyCount).toBeLessThan(paramsForLevel(1001).decoyCount);
  });

  it('introduces decoys after the tutorial levels', () => {
    for (let level = 1; level <= 7; level++) expect(paramsForLevel(level).decoyCount).toBe(0);
    expect(paramsForLevel(8).decoyCount).toBe(1);
    expect(paramsForLevel(41).decoyCount).toBe(2);
    expect(paramsForLevel(201).decoyCount).toBe(3);
    expect(paramsForLevel(100_001).decoyCount).toBe(3);
  });

  it('rejects invalid levels', () => {
    expect(() => paramsForLevel(0)).toThrow(RangeError);
    expect(() => paramsForLevel(1.5)).toThrow(RangeError);
  });
});

describe('generator', () => {
  it('only uses coprime arm pairs', () => {
    expect(armPairs(2)).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
    ]);
  });

  it('numbers leaves depth-first so subtrees are contiguous', () => {
    const p = generateLevel(500);
    for (const s of barSpans(p.root)) {
      expect(s.lo).toBeLessThan(s.mid);
      expect(s.mid).toBeLessThan(s.hi);
    }
  });

  it('produces valid unique puzzles for levels 1-300', () => {
    for (let level = 1; level <= 300; level++) assertValidPuzzle(generateLevel(level));
  });

  it('produces valid unique puzzles deep into the game', () => {
    for (const level of [999, 1000, 1001, 2500, 5000, 6001, 10_000, 54_321, 1_000_000]) {
      assertValidPuzzle(generateLevel(level));
    }
  });

  it('is deterministic', () => {
    expect(generateLevel(777)).toEqual(generateLevel(777));
    expect(generateDaily('2025-01-01')).toEqual(generateDaily('2025-01-01'));
    expect(puzzleHash(generateLevel(1))).not.toBe(puzzleHash(generateLevel(2)));
  });

  it('generates daily puzzles and validates the date key', () => {
    assertValidPuzzle(generateDaily('2025-06-30'));
    expect(() => generateDaily('June 30')).toThrow(RangeError);
  });

  it('rejects unknown generator versions', () => {
    expect(() => generateLevel(1, 99)).toThrow(RangeError);
  });

  it('adds decoys on most levels once they are introduced', () => {
    let withDecoys = 0;
    let checked = 0;
    for (let level = 8; level <= 300; level++) {
      const p = generateLevel(level);
      if (paramsForLevel(level).decoyCount === 0) continue;
      checked++;
      if (p.decoys.length > 0) withDecoys++;
    }
    expect(withDecoys / checked).toBeGreaterThan(0.8);
  });

  it('never puts decoys in tutorial levels', () => {
    for (let level = 1; level <= 7; level++) expect(generateLevel(level).decoys).toEqual([]);
  });
});

describe('solver', () => {
  // Every distinct way to fill the empty hooks from the tray (leftovers unused), checked directly.
  function bruteForceSolutions(p: Puzzle): string[] {
    const open = p.givens.flatMap((g, i) => (g == null ? [i] : []));
    const found = new Set<string>();
    const weights = p.givens.map((g) => g ?? 0);
    const used = new Array<boolean>(p.tray.length).fill(false);
    const place = (k: number): void => {
      if (k === open.length) {
        if (isSolved(p.root, weights)) found.add(weights.join(','));
        return;
      }
      for (let t = 0; t < p.tray.length; t++) {
        if (used[t]) continue;
        used[t] = true;
        weights[open[k] as number] = p.tray[t] as number;
        place(k + 1);
        used[t] = false;
      }
    };
    place(0);
    return [...found];
  }

  // Ordered ways to pick k of n tray weights; keeps brute force affordable.
  const arrangements = (n: number, k: number): number => {
    let total = 1;
    for (let i = 0; i < k; i++) total *= n - i;
    return total;
  };

  it('agrees with brute force on small levels, decoys included', () => {
    let checked = 0;
    let withDecoys = 0;
    for (let level = 1; level <= 400; level++) {
      const p = generateLevel(level);
      const open = p.givens.filter((g) => g == null).length;
      if (arrangements(p.tray.length, open) > 50_000) continue;
      expect(bruteForceSolutions(p), `level ${level}`).toEqual([p.solution.join(',')]);
      checked++;
      if (p.decoys.length > 0) withDecoys++;
    }
    expect(checked).toBeGreaterThan(100);
    expect(withDecoys).toBeGreaterThan(50);
  });

  it('reports both solutions of a symmetric bar', () => {
    const root: MobileNode = {
      kind: 'bar',
      id: 0,
      armL: 1,
      armR: 1,
      left: { kind: 'leaf', id: 0 },
      right: { kind: 'leaf', id: 1 },
    };
    // 3 and 3 balance; 2 and 4 do not, in either order.
    expect(solve(root, 2, [null, null], [3, 3]).solutions).toEqual([[3, 3]]);
    expect(solve(root, 2, [null, null], [2, 4]).solutions).toEqual([]);
  });
});

describe('golden levels', () => {
  it(`matches the v${GENERATOR_VERSION} snapshot`, () => {
    const path = fileURLToPath(goldenPath(GENERATOR_VERSION));
    expect(existsSync(path), `Missing ${path}. Run: pnpm golden:update`).toBe(true);
    const { hashes } = JSON.parse(readFileSync(path, 'utf8')) as { hashes: Record<string, string> };
    const mismatches = goldenLevels().filter((level) => puzzleHash(generateLevel(level)) !== hashes[level]);
    expect(mismatches, 'Shipped levels changed. Bump GENERATOR_VERSION instead.').toEqual([]);
  });
});

describe('engine hygiene', () => {
  it('never uses Math.random', () => {
    const dir = new URL('../src/', import.meta.url);
    for (const file of readdirSync(dir)) {
      const code = readFileSync(new URL(file, dir), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*$/gm, '');
      expect(/Math\s*\.\s*random/.test(code), `${file} uses Math.random`).toBe(false);
    }
  });
});
