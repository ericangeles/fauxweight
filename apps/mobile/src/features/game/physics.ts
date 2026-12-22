/**
 * Which way each bar should lean, and whether it is finished.
 * Pure functions over the engine's model; the board animates toward these.
 */

import { barSpans, subtreeWeight, type BarNode, type MobileNode, type Weights } from '@fauxweight/engine';
import { MAX_TILT } from './layout';

export type BarState = 'incomplete' | 'balanced' | 'unbalanced';

function bars(root: MobileNode): BarNode[] {
  const out: BarNode[] = [];
  const walk = (n: MobileNode): void => {
    if (n.kind === 'leaf') return;
    out.push(n);
    walk(n.left);
    walk(n.right);
  };
  walk(root);
  return out;
}

/**
 * Target angle per bar id. Proportional to how lopsided the torques are, so a
 * nearly balanced bar barely leans and an empty side tips fully.
 */
export function targetAngles(root: MobileNode, weights: Weights): number[] {
  const all = bars(root);
  const angles = new Array<number>(all.length).fill(0);
  for (const bar of all) {
    const tL = subtreeWeight(bar.left, weights) * bar.armL;
    const tR = subtreeWeight(bar.right, weights) * bar.armR;
    const total = tL + tR;
    angles[bar.id] = total === 0 ? 0 : (MAX_TILT * (tR - tL)) / total;
  }
  return angles;
}

/** Per bar id: balanced only once every hook below it holds a weight. */
export function barStates(root: MobileNode, weights: Weights): BarState[] {
  const states = new Array<BarState>(barSpans(root).length).fill('incomplete');
  for (const span of barSpans(root)) {
    let full = true;
    let left = 0;
    let right = 0;
    for (let i = span.lo; i < span.hi; i++) {
      const w = weights[i];
      if (w == null) full = false;
      else if (i < span.mid) left += w;
      else right += w;
    }
    if (!full) continue;
    states[span.id] = left * span.armL === right * span.armR ? 'balanced' : 'unbalanced';
  }
  return states;
}
