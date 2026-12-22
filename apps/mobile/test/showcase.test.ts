/** The Home screen example must be a correct puzzle, and must not spoil a real level. */

import { generateLevel, isSolved, solve, type MobileNode } from '@fauxweight/engine';
import { SHOWCASE_FAKE, SHOWCASE_ROOT, SHOWCASE_WEIGHTS } from '../src/features/home/showcase';

const shape = (n: MobileNode): string =>
  n.kind === 'leaf' ? 'o' : `(${n.armL}:${n.armR} ${shape(n.left)} ${shape(n.right)})`;

describe('Home showcase', () => {
  it('balances every bar', () => {
    expect(isSolved(SHOWCASE_ROOT, SHOWCASE_WEIGHTS)).toBe(true);
  });

  it('has exactly one answer, and the fake fits nowhere', () => {
    const tray = [...SHOWCASE_WEIGHTS, SHOWCASE_FAKE].sort((a, b) => a - b);
    const result = solve(SHOWCASE_ROOT, 4, [null, null, null, null], tray, { limit: 10 });
    expect(result.solutions).toEqual([[...SHOWCASE_WEIGHTS]]);
  });

  it('is not the answer to any of the first 5,000 levels', () => {
    const mine = `${shape(SHOWCASE_ROOT)} ${SHOWCASE_WEIGHTS.join(',')}`;
    for (let level = 1; level <= 5000; level++) {
      const p = generateLevel(level);
      if (p.leafCount !== 4) continue;
      expect(`${shape(p.root)} ${p.solution.join(',')}`).not.toBe(mine);
    }
  });
});
