/**
 * Mobile generation, top-down so every bar balances by construction.
 *
 * For a bar carrying total weight W with coprime arms (a, b):
 *   left = W * b / (a + b), right = W * a / (a + b)
 * so left * a === right * b. We only pick arm pairs where (a + b) divides W,
 * and recurse until each leaf gets a single weight within the level's range.
 */

import type { MobileNode } from './model';
import type { LevelParams } from './params';
import type { Rng } from './rng';

type Draft =
  | { readonly kind: 'leaf'; readonly weight: number }
  | {
      readonly kind: 'bar';
      readonly armL: number;
      readonly armR: number;
      readonly left: Draft;
      readonly right: Draft;
    };

export interface GeneratedMobile {
  readonly root: MobileNode;
  readonly leafCount: number;
  /** Intended weight per leaf id. */
  readonly solution: readonly number[];
}

const MAX_ATTEMPTS = 500;
const BUILD_BUDGET = 2000;
const CANDIDATES_PER_BAR = 3;

function gcd(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

/** All coprime (armL, armR) pairs with arms in 1..maxArm. */
export function armPairs(maxArm: number): Array<readonly [number, number]> {
  const pairs: Array<readonly [number, number]> = [];
  for (let a = 1; a <= maxArm; a++) {
    for (let b = 1; b <= maxArm; b++) {
      if (gcd(a, b) === 1) pairs.push([a, b]);
    }
  }
  return pairs;
}

/** How many leaves may go on the left: keeps trees bushy rather than long chains. */
function splitRange(leaves: number): [number, number] {
  const lo = Math.max(1, Math.floor((leaves * 3) / 10));
  return [lo, leaves - lo];
}

interface BuildContext {
  readonly params: LevelParams;
  readonly pairs: ReadonlyArray<readonly [number, number]>;
  readonly rng: Rng;
  budget: number;
}

function buildDraft(total: number, leaves: number, ctx: BuildContext): Draft | null {
  if (--ctx.budget < 0) return null;
  const { maxWeight } = ctx.params;

  if (leaves === 1) {
    return total >= 1 && total <= maxWeight ? { kind: 'leaf', weight: total } : null;
  }

  const candidates: Array<[number, number, number, number, number]> = [];
  const [lo, hi] = splitRange(leaves);
  for (let l = lo; l <= hi; l++) {
    const r = leaves - l;
    for (const [a, b] of ctx.pairs) {
      const s = a + b;
      if (total % s !== 0) continue;
      const unit = total / s;
      const left = unit * b;
      const right = unit * a;
      if (left < l || left > l * maxWeight || right < r || right > r * maxWeight) continue;
      candidates.push([l, a, b, left, right]);
    }
  }
  ctx.rng.shuffle(candidates);

  for (const [l, a, b, left, right] of candidates.slice(0, CANDIDATES_PER_BAR)) {
    const leftDraft = buildDraft(left, l, ctx);
    if (!leftDraft) continue;
    const rightDraft = buildDraft(right, leaves - l, ctx);
    if (!rightDraft) continue;
    return { kind: 'bar', armL: a, armR: b, left: leftDraft, right: rightDraft };
  }
  return null;
}

function draftWeights(draft: Draft, out: number[]): number[] {
  if (draft.kind === 'leaf') out.push(draft.weight);
  else {
    draftWeights(draft.left, out);
    draftWeights(draft.right, out);
  }
  return out;
}

/** Assigns depth-first leaf ids and bar ids. */
function finalize(draft: Draft): MobileNode {
  let nextLeaf = 0;
  let nextBar = 0;
  const walk = (d: Draft): MobileNode => {
    if (d.kind === 'leaf') return { kind: 'leaf', id: nextLeaf++ };
    const id = nextBar++;
    const left = walk(d.left);
    const right = walk(d.right);
    return { kind: 'bar', id, armL: d.armL, armR: d.armR, left, right };
  };
  return walk(draft);
}

export function generateMobile(params: LevelParams, rng: Rng): GeneratedMobile {
  const { leafCount, maxWeight, maxArm } = params;
  const pairs = armPairs(maxArm);
  const minTotal = leafCount * 2;
  const maxTotal = Math.max(minTotal, Math.floor((leafCount * maxWeight * 7) / 10));

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const total = rng.int(minTotal, maxTotal);
    const ctx: BuildContext = { params, pairs, rng, budget: BUILD_BUDGET };
    const draft = buildDraft(total, leafCount, ctx);
    if (!draft) continue;

    const solution = draftWeights(draft, []);
    // Every weight identical is a non-puzzle.
    if (solution.every((w) => w === solution[0])) continue;

    return { root: finalize(draft), leafCount, solution };
  }
  throw new Error(`Could not generate a mobile for ${JSON.stringify(params)}`);
}
