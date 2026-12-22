/**
 * Turns a mobile tree into drawing coordinates.
 *
 * computeLayout runs once per level on the JS thread and fixes everything that
 * does not move: arm lengths in pixels, string lengths, canvas size.
 * computeScene runs every frame on the UI thread and places each node given the
 * current bar angles. Strings always hang straight down, like a real mobile.
 *
 * Layout packs subtrees by their outlines ("contours"): each bar may lengthen
 * one child's string so that child hangs lower and tucks under its sibling.
 * That trades spare vertical space for width, which a portrait phone lacks.
 * Arm lengths stay drawn to scale within each bar, and clearances include room
 * for the bars to tilt.
 *
 * Coordinates are in "layout units"; the board scales them to fit the screen.
 */

import type { MobileNode } from '@fauxweight/engine';

export const DISC_R = 17;
export const STRING = 26;
export const MAX_TILT = (10 * Math.PI) / 180;
const GAP_X = 8;
const GAP_Y = 6;
const MIN_UNIT = 12;
const DROP_STEP = 2 * DISC_R + GAP_Y + 4;
const MAX_DROP_STEPS = 5;
const PAD = 12;
const LABEL_SPACE = 16;
/** Half the size of a pivot's state badge, plus a little room (see stateBadge). */
const BADGE_HALF_WIDTH = 8;

export interface LayoutNode {
  readonly kind: 'bar' | 'leaf';
  /** Bar id or leaf id from the engine. */
  readonly id: number;
  /** Index of the parent in `nodes`, or -1 for the root. */
  readonly parent: number;
  /** Signed distance along the parent bar from its pivot (negative = left). */
  readonly dx: number;
  /** Length of the string from the parent bar (or ceiling) to this node. */
  readonly string: number;
  /** Arm lengths in layout units (bars only). */
  readonly armL: number;
  readonly armR: number;
  /** Arm lengths as the puzzle states them (bars only). */
  readonly armLUnits: number;
  readonly armRUnits: number;
}

export interface BoardLayout {
  /** Parents always come before their children. */
  readonly nodes: readonly LayoutNode[];
  readonly barCount: number;
  readonly leafCount: number;
  /** Where the root string is tied to the ceiling. */
  readonly rootX: number;
  readonly topY: number;
  readonly width: number;
  readonly height: number;
}

/** Target drawing area, used to choose between narrower and shorter packings. */
export interface FitTarget {
  readonly width: number;
  readonly height: number;
}

const DEFAULT_TARGET: FitTarget = { width: 360, height: 520 };

/** An axis-aligned box, relative to a node's pivot (y grows downward). */
interface Box {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

interface Packed {
  readonly contour: readonly Box[];
  readonly armL: number;
  readonly armR: number;
  readonly dropL: number;
  readonly dropR: number;
}

function shift(boxes: readonly Box[], dx: number, dy: number, grow: number): Box[] {
  return boxes.map((b) => ({ top: b.top + dy - grow, bottom: b.bottom + dy + grow, left: b.left + dx, right: b.right + dx }));
}

/** Child outline including its string, relative to where it is tied on (top of string). */
function hung(contour: readonly Box[], string: number): Box[] {
  return [{ top: 0, bottom: string, left: -1, right: 1 }, ...shift(contour, 0, string, 0)];
}

/** Smallest horizontal distance between attach points so R clears L. */
function separation(left: readonly Box[], right: readonly Box[], marginY: number): number {
  let d = 0;
  for (const l of left) {
    for (const r of right) {
      if (l.top < r.bottom + marginY && r.top < l.bottom + marginY) {
        d = Math.max(d, l.right - r.left + GAP_X);
      }
    }
  }
  return d;
}

function extent(boxes: readonly Box[]) {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const b of boxes) {
    left = Math.min(left, b.left);
    right = Math.max(right, b.right);
    top = Math.min(top, b.top);
    bottom = Math.max(bottom, b.bottom);
  }
  return { left, right, top, bottom };
}

export function computeLayout(root: MobileNode, target: FitTarget = DEFAULT_TARGET): BoardLayout {
  const sinMax = Math.sin(MAX_TILT);
  const packedBars = new Map<number, Packed>();

  const leafContour: Box[] = [{ top: 0, bottom: 2 * DISC_R + 2, left: -DISC_R, right: DISC_R }];

  const pack = (node: MobileNode): readonly Box[] => {
    if (node.kind === 'leaf') return leafContour;
    const lc = pack(node.left);
    const rc = pack(node.right);
    const units = node.armL + node.armR;

    let best: { packed: Packed; score: number } | null = null;
    for (let k = -MAX_DROP_STEPS; k <= MAX_DROP_STEPS; k++) {
      const dropL = k < 0 ? -k * DROP_STEP : 0;
      const dropR = k > 0 ? k * DROP_STEP : 0;
      const left = hung(lc, STRING + dropL);
      const right = hung(rc, STRING + dropR);

      // Tilting moves the two sides apart vertically by up to span * sin(max).
      let span = Math.max(units * MIN_UNIT, separation(left, right, 0));
      for (let i = 0; i < 3; i++) {
        span = Math.max(span, separation(left, right, span * sinMax + GAP_Y));
      }
      const armL = (span * node.armL) / units;
      const armR = (span * node.armR) / units;
      const lift = Math.max(armL, armR) * sinMax;
      const contour = [
        // The bar itself, its arm labels above it, and its tilt allowance.
        { top: -lift - LABEL_SPACE, bottom: lift + 3, left: -armL - 3, right: armR + 3 },
        // The pivot, which grows into a state badge once the bar is complete.
        { top: -BADGE_HALF_WIDTH, bottom: lift + BADGE_HALF_WIDTH, left: -BADGE_HALF_WIDTH, right: BADGE_HALF_WIDTH },
        ...shift(left, -armL, 0, armL * sinMax),
        ...shift(right, armR, 0, armR * sinMax),
      ];
      const e = extent(contour);
      const w = e.right - e.left;
      const h = e.bottom - e.top;
      // Prefer the packing that lets the board scale largest; break ties by area.
      const score = Math.max(w / target.width, h / target.height) + (w * h) / 1e9;
      if (!best || score < best.score) best = { packed: { contour, armL, armR, dropL, dropR }, score };
    }
    const chosen = (best as { packed: Packed }).packed;
    packedBars.set(node.id, chosen);
    return chosen.contour;
  };

  const rootContour = hung(pack(root), STRING);
  const e = extent(rootContour);

  const nodes: LayoutNode[] = [];
  let barCount = 0;
  let leafCount = 0;
  const visit = (node: MobileNode, parent: number, dx: number, string: number): void => {
    const index = nodes.length;
    if (node.kind === 'leaf') {
      leafCount++;
      nodes.push({ kind: 'leaf', id: node.id, parent, dx, string, armL: 0, armR: 0, armLUnits: 0, armRUnits: 0 });
      return;
    }
    barCount++;
    const p = packedBars.get(node.id) as Packed;
    nodes.push({
      kind: 'bar',
      id: node.id,
      parent,
      dx,
      string,
      armL: p.armL,
      armR: p.armR,
      armLUnits: node.armL,
      armRUnits: node.armR,
    });
    visit(node.left, index, -p.armL, STRING + p.dropL);
    visit(node.right, index, p.armR, STRING + p.dropR);
  };
  visit(root, -1, 0, STRING);

  const topY = PAD + LABEL_SPACE - Math.min(0, e.top);
  return {
    nodes,
    barCount,
    leafCount,
    rootX: PAD - e.left,
    topY,
    width: PAD + (e.right - e.left) + PAD,
    height: topY + e.bottom + PAD,
  };
}

/**
 * Positions for every node at the given bar angles (radians, indexed by bar id,
 * positive = clockwise = right side down).
 *
 * Returns a flat array: for node i, [attachX, attachY, pivotX, pivotY] at
 * offset i * 4. The attach point is where the string meets the parent bar; the
 * pivot is the bar's centre or the leaf's hook.
 */
export function computeScene(layout: BoardLayout, angles: readonly number[]): number[] {
  'worklet';
  const nodes = layout.nodes;
  const out = new Array<number>(nodes.length * 4);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    let ax: number;
    let ay: number;
    if (n.parent < 0) {
      ax = layout.rootX;
      ay = layout.topY;
    } else {
      const p = nodes[n.parent]!;
      const theta = angles[p.id] ?? 0;
      ax = out[n.parent * 4 + 2]! + n.dx * Math.cos(theta);
      ay = out[n.parent * 4 + 3]! + n.dx * Math.sin(theta);
    }
    out[i * 4] = ax;
    out[i * 4 + 1] = ay;
    out[i * 4 + 2] = ax;
    out[i * 4 + 3] = ay + n.string;
  }
  return out;
}

/** Centre of a leaf's weight disc, below its hook. */
export function discCenter(scene: readonly number[], nodeIndex: number): { x: number; y: number } {
  'worklet';
  return { x: scene[nodeIndex * 4 + 2]!, y: scene[nodeIndex * 4 + 3]! + DISC_R + 2 };
}

/** Leaf id under a point (layout units), or null. */
export function hitLeaf(layout: BoardLayout, scene: readonly number[], x: number, y: number): number | null {
  let best: number | null = null;
  let bestDist = (DISC_R * 1.6) ** 2;
  layout.nodes.forEach((n, i) => {
    if (n.kind !== 'leaf') return;
    const c = discCenter(scene, i);
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d <= bestDist) {
      bestDist = d;
      best = n.id;
    }
  });
  return best;
}

/**
 * Unit marks along a bar: for an arm of n units, points at 1/n, 2/n ... n/n of
 * the way from the pivot to the arm's end. `ends` is the bar's pivot and end
 * points at its current angle.
 */
export function armTicks(
  ends: { px: number; py: number; lx: number; ly: number; rx: number; ry: number },
  unitsL: number,
  unitsR: number,
): { x: number; y: number }[] {
  'worklet';
  const out: { x: number; y: number }[] = [];
  for (let k = 1; k <= unitsL; k++) {
    out.push({ x: ends.px + ((ends.lx - ends.px) * k) / unitsL, y: ends.py + ((ends.ly - ends.py) * k) / unitsL });
  }
  for (let k = 1; k <= unitsR; k++) {
    out.push({ x: ends.px + ((ends.rx - ends.px) * k) / unitsR, y: ends.py + ((ends.ry - ends.py) * k) / unitsR });
  }
  return out;
}

/**
 * Lengthens the string from the ceiling so the mobile hangs lower and the
 * layout is `height` tall. On a phone this puts the hooks near the bottom of
 * the board, within reach of the thumb. Layouts already that tall are returned
 * unchanged.
 */
export function hangToFill(layout: BoardLayout, height: number): BoardLayout {
  const extra = height - layout.height;
  if (!(extra > 0)) return layout;
  const nodes = layout.nodes.map((n, i) => (i === 0 ? { ...n, string: n.string + extra } : n));
  return { ...layout, nodes, height };
}

export interface StateBadge {
  /** How to join the mark's points: a connected check, or two separate strokes. */
  readonly mode: 'polygon' | 'lines' | null;
  readonly mark: readonly { x: number; y: number }[];
  readonly radius: number;
  /** Distance below the pivot to the badge centre (0: on the pivot). */
  readonly offset: number;
}

/**
 * Badge that replaces a bar's pivot dot once all its hooks are filled: a check
 * for balanced, a cross for unbalanced, nothing while incomplete. Mark points
 * are relative to the badge centre, which is the pivot.
 */
export function stateBadge(state: 'incomplete' | 'balanced' | 'unbalanced'): StateBadge {
  const base = { radius: 7, offset: 0 };
  if (state === 'balanced') {
    return { ...base, mode: 'polygon', mark: [{ x: -3.5, y: 0 }, { x: -1, y: 2.5 }, { x: 3.5, y: -2.5 }] };
  }
  if (state === 'unbalanced') {
    return {
      ...base,
      mode: 'lines',
      mark: [
        { x: -2.5, y: -2.5 },
        { x: 2.5, y: 2.5 },
        { x: 2.5, y: -2.5 },
        { x: -2.5, y: 2.5 },
      ],
    };
  }
  return { ...base, mode: null, mark: [] };
}
