/**
 * The Home screen's example puzzle. Hand-made rather than taken from the
 * level sequence, so it never spoils a real level.
 *
 *              [2 : 3]
 *             /       \
 *        [1 : 2]     [3 : 1]
 *        /    \       /    \
 *       4      2     1      3        fake: 5
 *
 * Every bar balances: 4 × 1 = 2 × 2, 1 × 3 = 3 × 1, and the top bar carries
 * 6 × 2 = 4 × 3. The 5 fits on no hook.
 */

import type { MobileNode } from '@fauxweight/engine';

export const SHOWCASE_ROOT: MobileNode = {
  kind: 'bar',
  id: 0,
  armL: 2,
  armR: 3,
  left: {
    kind: 'bar',
    id: 1,
    armL: 1,
    armR: 2,
    left: { kind: 'leaf', id: 0 },
    right: { kind: 'leaf', id: 1 },
  },
  right: {
    kind: 'bar',
    id: 2,
    armL: 3,
    armR: 1,
    left: { kind: 'leaf', id: 2 },
    right: { kind: 'leaf', id: 3 },
  },
};

export const SHOWCASE_WEIGHTS: readonly number[] = [4, 2, 1, 3];
export const SHOWCASE_FAKE = 5;
