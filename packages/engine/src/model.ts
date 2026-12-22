/**
 * The mobile is a binary tree. Leaves are hooks that hold one weight; bars hold
 * two sub-mobiles at integer arm lengths.
 *
 * Leaf ids are 0..leafCount-1 in left-to-right (depth-first) order, so the
 * leaves under any bar form a contiguous id range. The solver relies on this.
 *
 * A bar balances when weight(left) * armL === weight(right) * armR.
 */

export interface LeafNode {
  readonly kind: 'leaf';
  readonly id: number;
}

export interface BarNode {
  readonly kind: 'bar';
  readonly id: number;
  readonly armL: number;
  readonly armR: number;
  readonly left: MobileNode;
  readonly right: MobileNode;
}

export type MobileNode = LeafNode | BarNode;

/** Weight per leaf id; null means the hook is empty. */
export type Weights = readonly (number | null)[];

/** A bar plus the leaf id ranges of its two sides: left [lo, mid), right [mid, hi). */
export interface BarSpan {
  readonly id: number;
  readonly armL: number;
  readonly armR: number;
  readonly lo: number;
  readonly mid: number;
  readonly hi: number;
}

export interface Puzzle {
  readonly generatorVersion: number;
  /** Level number, or 0 for a daily puzzle. */
  readonly level: number;
  readonly seed: number;
  readonly root: MobileNode;
  readonly leafCount: number;
  /** Pre-filled hooks, per leaf id (null = player must fill it). */
  readonly givens: Weights;
  /** Weights the player can place, ascending: one per empty hook, plus decoys. */
  readonly tray: readonly number[];
  /** Tray weights that belong on no hook, ascending. Never shown to the player. */
  readonly decoys: readonly number[];
  /** The unique solution, per leaf id. */
  readonly solution: readonly number[];
  readonly stats: PuzzleStats;
}

export interface PuzzleStats {
  /** Search nodes the solver needed. A rough difficulty proxy until the human-style grader exists. */
  readonly searchNodes: number;
  readonly givenCount: number;
  readonly decoyCount: number;
  readonly barCount: number;
  readonly depth: number;
}

export function countLeaves(node: MobileNode): number {
  return node.kind === 'leaf' ? 1 : countLeaves(node.left) + countLeaves(node.right);
}

export function depth(node: MobileNode): number {
  return node.kind === 'leaf' ? 0 : 1 + Math.max(depth(node.left), depth(node.right));
}

export function barSpans(root: MobileNode): BarSpan[] {
  const spans: BarSpan[] = [];
  // Returns [lo, hi) leaf range of the subtree.
  const walk = (node: MobileNode): [number, number] => {
    if (node.kind === 'leaf') return [node.id, node.id + 1];
    const [lo, mid] = walk(node.left);
    const [mid2, hi] = walk(node.right);
    if (mid !== mid2) throw new Error('Leaf ids are not in depth-first order');
    spans.push({ id: node.id, armL: node.armL, armR: node.armR, lo, mid, hi });
    return [lo, hi];
  };
  walk(root);
  return spans;
}

/** Total weight hanging from a node. Empty hooks count as 0. */
export function subtreeWeight(node: MobileNode, weights: Weights): number {
  if (node.kind === 'leaf') return weights[node.id] ?? 0;
  return subtreeWeight(node.left, weights) + subtreeWeight(node.right, weights);
}

/**
 * Torque difference at a bar: positive means left-heavy, negative right-heavy,
 * 0 balanced. The app maps this to the bar's tilt angle.
 */
export function torqueImbalance(bar: BarNode, weights: Weights): number {
  return subtreeWeight(bar.left, weights) * bar.armL - subtreeWeight(bar.right, weights) * bar.armR;
}

export function isSolved(root: MobileNode, weights: Weights): boolean {
  const leafCount = countLeaves(root);
  for (let i = 0; i < leafCount; i++) {
    if (weights[i] == null) return false;
  }
  const check = (node: MobileNode): boolean =>
    node.kind === 'leaf' ||
    (torqueImbalance(node, weights) === 0 && check(node.left) && check(node.right));
  return check(root);
}
