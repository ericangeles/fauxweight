/**
 * Turns a balanced mobile into a puzzle with exactly one solution.
 *
 * Decoys come first. For each decoy slot we sample a few candidate weights and
 * keep the one that leaves the puzzle unique while making the solver work
 * hardest (the most plausible fake). If no candidate keeps it unique, we stop
 * adding decoys.
 *
 * Then, if the puzzle is still ambiguous:
 * 1. While the solver finds a second solution, pre-fill one hook where that
 *    alternative differs from the intended solution.
 * 2. Try removing each pre-filled hook (random order); keep the removal if the
 *    puzzle stays unique. The result is a minimal set of givens.
 */

import type { MobileNode } from './model';
import type { Rng } from './rng';
import { solve, type SolveResult } from './solve';

export interface UniquePuzzle {
  readonly givens: (number | null)[];
  /** Weights for the empty hooks plus decoys, ascending. */
  readonly tray: number[];
  /** The decoy weights, ascending. */
  readonly decoys: number[];
  readonly searchNodes: number;
}

export interface DecoyOptions {
  readonly count: number;
  readonly maxWeight: number;
  /** Candidate values tried per decoy slot. */
  readonly candidates?: number;
}

const DEFAULT_CANDIDATES = 6;

function trayFor(
  solution: readonly number[],
  givens: readonly (number | null)[],
  decoys: readonly number[],
): number[] {
  return [...solution.filter((_, i) => givens[i] == null), ...decoys].sort((a, b) => a - b);
}

function differs(a: readonly number[], b: readonly number[]): boolean {
  return a.some((v, i) => v !== b[i]);
}

export function makeUnique(
  root: MobileNode,
  leafCount: number,
  solution: readonly number[],
  rng: Rng,
  decoyOptions: DecoyOptions = { count: 0, maxWeight: 1 },
): UniquePuzzle {
  const givens: (number | null)[] = new Array<number | null>(leafCount).fill(null);
  const decoys: number[] = [];
  const check = (extra: readonly number[] = decoys): SolveResult => {
    const result = solve(root, leafCount, givens, trayFor(solution, givens, extra), { limit: 2 });
    if (result.truncated) throw new Error('Solver hit node limit during uniqueness check');
    return result;
  };

  // 1. Decoys, chosen while the puzzle has no givens.
  const tries = decoyOptions.candidates ?? DEFAULT_CANDIDATES;
  if (decoyOptions.count > 0 && check().solutions.length === 1) {
    for (let slot = 0; slot < decoyOptions.count; slot++) {
      let best: { value: number; nodes: number } | null = null;
      for (let t = 0; t < tries; t++) {
        const value = rng.int(1, decoyOptions.maxWeight);
        const result = check([...decoys, value]);
        if (result.solutions.length === 1 && (!best || result.nodes > best.nodes)) {
          best = { value, nodes: result.nodes };
        }
      }
      if (!best) break;
      decoys.push(best.value);
    }
  }

  // 2. Givens, only if the puzzle is still ambiguous.
  for (;;) {
    const result = check();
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

  // 3. Drop givens that are not needed.
  const givenIds = rng.shuffle(givens.flatMap((g, i) => (g == null ? [] : [i])));
  for (const leaf of givenIds) {
    const saved = givens[leaf] as number;
    givens[leaf] = null;
    if (check().solutions.length !== 1) givens[leaf] = saved;
  }

  const final = check();
  return {
    givens,
    tray: trayFor(solution, givens, decoys),
    decoys: [...decoys].sort((a, b) => a - b),
    searchNodes: final.nodes,
  };
}
