import { generateLevel, type MobileNode, type Puzzle } from '@fauxweight/engine';
import { DISC_R, MAX_TILT, armTicks, computeLayout, hangToFill, computeScene, discCenter, hitLeaf } from '../src/features/game/layout';
import { coachMessage } from '../src/features/game/coach';
import { barStates, targetAngles } from '../src/features/game/physics';
import * as S from '../src/features/game/session';

const simple: MobileNode = {
  kind: 'bar',
  id: 0,
  armL: 1,
  armR: 2,
  left: { kind: 'leaf', id: 0 },
  right: { kind: 'leaf', id: 1 },
};

/** Places the intended solution using tray indices, the way a player would. */
function solve(p: Puzzle): S.Session {
  let s = S.newSession(p);
  const free = p.tray.map((w, i) => ({ w, i }));
  p.solution.forEach((w, leaf) => {
    if (p.givens[leaf] != null) return;
    const slot = free.findIndex((f) => f.w === w);
    const [{ i }] = free.splice(slot, 1) as [{ w: number; i: number }];
    s = S.tapHook(S.selectTray(s, i), p, leaf);
  });
  return s;
}

describe('layout', () => {
  it('keeps arm pixel lengths proportional to the puzzle arms', () => {
    const bar = computeLayout(simple).nodes[0]!;
    expect(bar.armR / bar.armL).toBeCloseTo(2);
  });

  it('lists parents before children, and fits levels on a small portrait phone', () => {
    // Board area on a 360x740pt phone after header and tray: about 344 x 520.
    const tooSmall: number[] = [];
    for (let level = 1; level <= 10_000; level += 97) {
      const layout = computeLayout(generateLevel(level).root);
      layout.nodes.forEach((n, i) => expect(n.parent).toBeLessThan(i));
      const scale = Math.min(344 / layout.width, 520 / layout.height);
      // Weight discs must stay at least 10pt in radius to read and tap.
      if (scale * DISC_R < 10) tooSmall.push(level);
    }
    expect(tooSmall).toEqual([]);
  });

  it('hangs strings straight down and finds the tapped hook', () => {
    const layout = computeLayout(simple);
    const scene = computeScene(layout, [0.1]);
    const right = discCenter(scene, 2);
    expect(scene[2 * 4]).toBe(scene[2 * 4 + 2]); // attach x === hook x
    expect(hitLeaf(layout, scene, right.x + 3, right.y - 3)).toBe(1);
    expect(hitLeaf(layout, scene, -500, -500)).toBeNull();
  });

  it('tilts the right end down for positive angles', () => {
    const layout = computeLayout(simple);
    const flat = computeScene(layout, [0]);
    const tilted = computeScene(layout, [0.2]);
    expect(discCenter(tilted, 2).y).toBeGreaterThan(discCenter(flat, 2).y);
    expect(discCenter(tilted, 1).y).toBeLessThan(discCenter(flat, 1).y);
  });
});

describe('physics', () => {
  it('leans toward the heavier torque and levels out when balanced', () => {
    expect(targetAngles(simple, [null, null])[0]).toBe(0);
    expect(targetAngles(simple, [4, null])[0]).toBeCloseTo(-MAX_TILT);
    expect(targetAngles(simple, [null, 1])[0]).toBeCloseTo(MAX_TILT);
    expect(targetAngles(simple, [2, 1])[0]).toBe(0);
  });

  it('only marks a bar balanced once all its hooks are filled', () => {
    expect(barStates(simple, [2, null])).toEqual(['incomplete']);
    expect(barStates(simple, [2, 1])).toEqual(['balanced']);
    expect(barStates(simple, [3, 1])).toEqual(['unbalanced']);
  });
});

describe('session', () => {
  const p = generateLevel(42);

  it('solves a level with decoys by placing the solution', () => {
    expect(p.decoys.length).toBeGreaterThan(0);
    const s = solve(p);
    expect(S.isComplete(p, s.placements)).toBe(true);
    expect(S.usedTray(s.placements).size).toBe(p.tray.length - p.decoys.length);
  });

  it('picks up, hangs, swaps and takes back weights', () => {
    let s = S.newSession(p);
    s = S.selectTray(s, 0);
    expect(s.selected).toBe(0);
    s = S.tapHook(s, p, 0);
    expect(s.placements[0]).toBe(0);
    expect(s.selected).toBeNull();

    // A used tray weight cannot be picked up again.
    expect(S.selectTray(s, 0)).toBe(s);

    // Hanging a different weight on the same hook frees the first one.
    s = S.tapHook(S.selectTray(s, 1), p, 0);
    expect(s.placements[0]).toBe(1);
    expect(S.usedTray(s.placements).has(0)).toBe(false);

    // Tapping a filled hook with nothing selected takes the weight back.
    s = S.tapHook(s, p, 0);
    expect(s.placements[0]).toBeNull();
  });

  it('undoes and resets', () => {
    let s = S.tapHook(S.selectTray(S.newSession(p), 2), p, 1);
    s = S.tapHook(S.selectTray(s, 3), p, 2);
    s = S.undo(s);
    expect(s.placements[2]).toBeNull();
    expect(s.placements[1]).toBe(2);
    s = S.resetSession(s, p);
    expect(s.placements.every((t) => t == null)).toBe(true);
    s = S.undo(s);
    expect(s.placements[1]).toBe(2);
  });

  it('rejects corrupt saved placements', () => {
    expect(S.sanitizePlacements(p, 'junk')).toEqual(S.emptyPlacements(p));
    expect(S.sanitizePlacements(p, [0])).toEqual(S.emptyPlacements(p));
    const dupes = p.givens.map(() => 0);
    expect(S.usedTray(S.sanitizePlacements(p, dupes)).size).toBe(1);
    const outOfRange = p.givens.map(() => 999);
    expect(S.sanitizePlacements(p, outOfRange)).toEqual(S.emptyPlacements(p));
  });
});

describe('arm ticks', () => {
  it('marks every unit from the pivot to each end', () => {
    const ends = { px: 0, py: 0, lx: -30, ly: 0, rx: 20, ry: 0 };
    expect(armTicks(ends, 3, 2)).toEqual([
      { x: -10, y: 0 },
      { x: -20, y: 0 },
      { x: -30, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ]);
  });

  it('follows the bar when it tilts', () => {
    const ends = { px: 0, py: 0, lx: -10, ly: -5, rx: 10, ry: 5 };
    expect(armTicks(ends, 1, 2).at(-1)).toEqual({ x: 10, y: 5 });
    expect(armTicks(ends, 1, 2)[1]).toEqual({ x: 5, y: 2.5 });
  });
});

describe('coach', () => {
  const at = (level: number, weights: (number | null)[], selected = false) => {
    const puzzle = generateLevel(level);
    const solved = weights.every((w) => w != null) && weights.every((w, i) => w === puzzle.solution[i]);
    return coachMessage({ level, puzzle, weights, selected, solved });
  };

  it('only coaches the tutorial levels', () => {
    for (const level of [4, 5, 7, 9, 50]) {
      expect(at(level, generateLevel(level).givens.map(() => null))).toBeNull();
    }
  });

  it('walks level 1 from arm lengths to the balance rule', () => {
    const p = generateLevel(1);
    expect(p.root.kind === 'bar' && `${p.root.armL}:${p.root.armR}`).toBe('2:1');
    expect(at(1, [null, null])).toMatch(/how long each arm is: 2 and 1/);
    expect(at(1, [null, null], true)).toMatch(/tap one of the two hooks/);
    expect(at(1, [2, null])).toMatch(/tips toward the heavier side/);
    expect(at(1, [4, 2])).toMatch(/weight × arm length is equal/);
    expect(at(1, [2, 4])).toBe('2 × 2 = 4 × 1. Both sides match.');
  });

  it('shows the math on level 2 once both hooks are filled', () => {
    expect(at(2, [null, null])).toMatch(/heavier weight goes on the shorter arm/);
    expect(at(2, [2, 4])).toBe('Left: 2 × 1 = 2.  Right: 4 × 2 = 8. Make them match.');
    expect(at(2, [4, 2])).toBe('4 × 1 = 2 × 2. Both sides match.');
  });

  it('explains nested bars on level 3', () => {
    expect(at(3, [null, null, null])).toMatch(/carries everything hanging below it/);
    expect(at(3, [2, 4, 2])).toMatch(/^Top bar: Left: 6 × 1 = 6\.  Right: 2 × 1 = 2\./);
    expect(at(3, [2, 2, 4])).toBe('Top bar: 4 × 1 = 4 × 1. Both sides match.');
  });

  it('introduces fakes on level 8 and leaves the reveal to the solved screen', () => {
    const p = generateLevel(8);
    expect(at(8, p.givens.map(() => null))).toMatch(/one weight in the tray is fake/);
    expect(at(8, [...p.solution])).toBeNull();
    expect(at(8, [5, 4, 2, 6])).toMatch(/Maybe the fake weight is on a hook/);
  });
});

describe('hanging low for one-thumb play', () => {
  it('lengthens only the top string so the hooks sit at the bottom', () => {
    const layout = computeLayout(simple);
    const tall = hangToFill(layout, layout.height + 200);
    expect(tall.height).toBe(layout.height + 200);
    expect(tall.nodes[0]!.string).toBeCloseTo(layout.nodes[0]!.string + 200);
    expect(tall.nodes.slice(1)).toEqual(layout.nodes.slice(1));

    const before = discCenter(computeScene(layout, [0]), 1);
    const after = discCenter(computeScene(tall, [0]), 1);
    expect(after.y - before.y).toBeCloseTo(200);
    expect(after.x).toBe(before.x);
  });

  it('leaves layouts that already fill the space unchanged', () => {
    const layout = computeLayout(simple);
    expect(hangToFill(layout, layout.height)).toBe(layout);
    expect(hangToFill(layout, layout.height - 50)).toBe(layout);
  });
});
