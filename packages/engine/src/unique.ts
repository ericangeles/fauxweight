/**
 * Turns a balanced mobile into a puzzle with exactly one solution.
 *
 * 1. Start with no pre-filled hooks.
 * 2. While the solver finds a second solution, pre-fill one hook where that
 *    alternative differs from the intended solution.
 * 3. Try removing each pre-filled hook (random order); keep the removal if the
 *    puzzle stays unique. The result is a minimal set of givens.
 */

import type { MobileNode } from './model';
import type { Rng } from './rng';
import { solve } from './solve';

export interface UniquePuzzle {
  readonly givens: (number | null)[];
  readonly tray: number[];
  readonly searchNodes: number;
}

function trayFor(solution: readonly number[], givens: readonly (number | null)[]): number[] {
  return solution.filter((_, i) => givens[i] == null).sort((a, b) => a - b);
}

function differs(a: readonly number[], b: readonly number[]): boolean {
  return a.some((v, i) => v !== b[i]);
}

export function makeUnique(
  root: MobileNode,
  leafCount: number,
  solution: readonly number[],
  rng: Rng,
): UniquePuzzle {
  const givens: (number | null)[] = new Array<number | null>(leafCount).fill(null);
  const check = () => solve(root, leafCount, givens, trayFor(solution, givens), { limit: 2 });

  for (;;) {
    const result = check();
    if (result.truncated) throw new Error('Solver hit node limit during uniqueness check');
    if (result.solutions.length === 0) throw new Error('Intended solution was not found');
    if (result.solutions.length === 1) break;

    const alt = result.solutions.find((s) => differs(s, solution));
    if (!alt) throw new Error('Two identical solutions reported');
    const candidates: number[] = [];
    for (let i = 0; i < leafCount; i++) {
      if (givens[i] == null && alt[i] !== solution[i]) candidates.push(i);
    }
    const leaf = rng.pick(candidates);
    givens[leaf] = solution[leaf] as number;
  }

  const givenIds = rng.shuffle(givens.flatMap((g, i) => (g == null ? [] : [i])));
  for (const leaf of givenIds) {
    const saved = givens[leaf] as number;
    givens[leaf] = null;
    if (check().solutions.length !== 1) givens[leaf] = saved;
  }

  const final = check();
  return { givens, tray: trayFor(solution, givens), searchNodes: final.nodes };
}
