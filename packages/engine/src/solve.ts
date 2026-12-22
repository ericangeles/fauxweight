/**
 * Exact solver: assigns tray weights to empty hooks so every bar balances.
 * The tray may hold more weights than there are empty hooks (decoys); the
 * leftover weights are simply not used.
 *
 * Backtracking over empty hooks in leaf order, branching on distinct tray
 * values (so equal weights don't produce duplicate solutions). After each
 * placement every bar is checked for feasibility:
 *
 *   balanced <=> left = armR * m and right = armL * m for some integer m >= 1
 *   (arms are coprime), so m must lie within the bounds implied by each
 *   side's placed weights plus the smallest/largest remaining tray weights.
 *
 * The bounds are a relaxation (both sides draw on the same remaining pool),
 * so pruning is safe: it never discards a real solution.
 */

import { barSpans, type MobileNode, type Weights } from './model';

export interface SolveOptions {
  /** Stop after this many solutions. Use 2 to test uniqueness. */
  readonly limit?: number;
  /** Safety cap on search nodes. */
  readonly maxNodes?: number;
}

export interface SolveResult {
  readonly solutions: number[][];
  readonly nodes: number;
  /** True if the search stopped at maxNodes before finishing. */
  readonly truncated: boolean;
}

export function solve(
  root: MobileNode,
  leafCount: number,
  givens: Weights,
  tray: readonly number[],
  options: SolveOptions = {},
): SolveResult {
  const limit = options.limit ?? 2;
  const maxNodes = options.maxNodes ?? 5_000_000;
  const spans = barSpans(root);

  const weights: number[] = new Array<number>(leafCount).fill(0);
  const filled: boolean[] = new Array<boolean>(leafCount).fill(false);
  const open: number[] = [];
  for (let i = 0; i < leafCount; i++) {
    const g = givens[i];
    if (g != null) {
      weights[i] = g;
      filled[i] = true;
    } else {
      open.push(i);
    }
  }
  if (tray.length < open.length) {
    throw new Error(`Tray has ${tray.length} weights but ${open.length} hooks are empty`);
  }

  // Remaining tray as distinct ascending values with counts.
  const values = [...new Set(tray)].sort((x, y) => x - y);
  const counts = values.map((v) => tray.filter((t) => t === v).length);

  const minSum = (k: number): number => {
    let sum = 0;
    for (let i = 0; i < values.length && k > 0; i++) {
      const take = Math.min(k, counts[i] as number);
      sum += take * (values[i] as number);
      k -= take;
    }
    return sum;
  };
  const maxSum = (k: number): number => {
    let sum = 0;
    for (let i = values.length - 1; i >= 0 && k > 0; i--) {
      const take = Math.min(k, counts[i] as number);
      sum += take * (values[i] as number);
      k -= take;
    }
    return sum;
  };

  const sideBounds = (lo: number, hi: number): [number, number] => {
    let sum = 0;
    let empty = 0;
    for (let i = lo; i < hi; i++) {
      if (filled[i]) sum += weights[i] as number;
      else empty++;
    }
    return [sum + minSum(empty), sum + maxSum(empty)];
  };

  const feasible = (): boolean => {
    for (const s of spans) {
      const [lMin, lMax] = sideBounds(s.lo, s.mid);
      const [rMin, rMax] = sideBounds(s.mid, s.hi);
      const mLo = Math.max(1, Math.ceil(lMin / s.armR), Math.ceil(rMin / s.armL));
      const mHi = Math.min(Math.floor(lMax / s.armR), Math.floor(rMax / s.armL));
      if (mLo > mHi) return false;
    }
    return true;
  };

  const solutions: number[][] = [];
  let nodes = 0;
  let truncated = false;

  const search = (k: number): void => {
    if (solutions.length >= limit) return;
    if (nodes >= maxNodes) {
      truncated = true;
      return;
    }
    if (k === open.length) {
      solutions.push(weights.slice());
      return;
    }
    const leaf = open[k] as number;
    for (let vi = 0; vi < values.length; vi++) {
      if (counts[vi] === 0) continue;
      counts[vi] = (counts[vi] as number) - 1;
      weights[leaf] = values[vi] as number;
      filled[leaf] = true;
      nodes++;
      if (feasible()) search(k + 1);
      filled[leaf] = false;
      weights[leaf] = 0;
      counts[vi] = (counts[vi] as number) + 1;
      if (solutions.length >= limit || truncated) return;
    }
  };

  if (feasible()) search(0);
  return { solutions, nodes, truncated };
}
