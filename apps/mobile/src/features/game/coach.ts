/**
 * Tutorial coaching for the first levels: one short message that reacts to
 * what the player has done so far. Levels without coaching return null.
 *
 *   Level 1  arm lengths and tilting
 *   Level 2  heavier weights go on shorter arms; shows the math
 *   Level 3  a bar carries everything below it
 *   Level 8  fake weights
 */

import { subtreeWeight, type MobileNode, type Puzzle, type Weights } from '@fauxweight/engine';

export const TUTORIAL_LEVELS: readonly number[] = [1, 2, 3, 8];

interface CoachInput {
  readonly level: number;
  readonly puzzle: Puzzle;
  readonly weights: Weights;
  readonly selected: boolean;
  readonly solved: boolean;
}

/** "4 × 1 = 4" for one side of the top bar. */
function side(root: MobileNode, weights: Weights, which: 'left' | 'right'): { w: number; arm: number; t: number } {
  if (root.kind === 'leaf') return { w: 0, arm: 0, t: 0 };
  const w = subtreeWeight(which === 'left' ? root.left : root.right, weights);
  const arm = which === 'left' ? root.armL : root.armR;
  return { w, arm, t: w * arm };
}

function math(root: MobileNode, weights: Weights): string {
  const l = side(root, weights, 'left');
  const r = side(root, weights, 'right');
  return `Left: ${l.w} × ${l.arm} = ${l.t}.  Right: ${r.w} × ${r.arm} = ${r.t}.`;
}

function equation(root: MobileNode, weights: Weights): string {
  const l = side(root, weights, 'left');
  const r = side(root, weights, 'right');
  return `${l.w} × ${l.arm} = ${r.w} × ${r.arm}. Both sides match.`;
}

export function coachMessage({ level, puzzle, weights, selected, solved }: CoachInput): string | null {
  if (!TUTORIAL_LEVELS.includes(level)) return null;
  const root = puzzle.root;
  const placed = weights.filter((w, i) => w != null && puzzle.givens[i] == null).length;
  const full = weights.every((w) => w != null);

  if (level === 8) {
    if (solved) return null; // The solved screen reveals the fake.
    if (full) return 'Not level. Maybe the fake weight is on a hook.';
    return 'New: one weight in the tray is fake. It fits on no hook, so work out which one to leave out.';
  }

  if (solved) {
    return level === 3 ? `Top bar: ${equation(root, weights)}` : equation(root, weights);
  }

  if (level === 1) {
    if (root.kind === 'leaf') return null;
    if (full) return 'Not level. A bar balances when weight × arm length is equal on both sides. Tap a hook to take its weight back.';
    if (placed === 1) return 'The bar tips toward the heavier side. Now hang the other weight.';
    if (selected) return 'Now tap one of the two hooks.';
    return `This bar works like a seesaw. The small numbers and dots show how long each arm is: ${root.armL} and ${root.armR}.`;
  }

  if (level === 2) {
    if (full) return `${math(root, weights)} Make them match.`;
    return 'A longer arm pulls harder, so the heavier weight goes on the shorter arm.';
  }

  // Level 3
  if (full) return `Top bar: ${math(root, weights)} Make them match.`;
  return 'A bar carries everything hanging below it. Balance the lower bar first, then treat it as one weight.';
}
