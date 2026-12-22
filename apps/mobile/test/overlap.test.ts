/**
 * Nothing drawn on the board may overlap: bar badges, arm labels and weight
 * discs, checked at rest on many generated levels.
 */

import { generateLevel } from '@fauxweight/engine';
import { DISC_R, computeLayout, computeScene, discCenter, stateBadge } from '../src/features/game/layout';

interface Box {
  readonly what: string;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const LABEL_HALF_WIDTH = 4; // one digit at 11 pt
const LABEL_HEIGHT = 11;

function boxes(level: number): Box[] {
  const layout = computeLayout(generateLevel(level).root, { width: 344, height: 520 });
  const scene = computeScene(layout, layout.nodes.map(() => 0));
  const badge = stateBadge('unbalanced');
  const out: Box[] = [];
  layout.nodes.forEach((n, i) => {
    const px = scene[i * 4 + 2]!;
    const py = scene[i * 4 + 3]!;
    if (n.kind === 'leaf') {
      const c = discCenter(scene, i);
      out.push({ what: `disc ${n.id}`, left: c.x - DISC_R, right: c.x + DISC_R, top: c.y - DISC_R, bottom: c.y + DISC_R });
      return;
    }
    const by = py + badge.offset;
    out.push({ what: `badge ${n.id}`, left: px - badge.radius, right: px + badge.radius, top: by - badge.radius, bottom: by + badge.radius });
    // Labels sit above the middle of each arm, baseline 7 above the bar (see MobileDrawing).
    for (const [side, mid] of [['L', px - n.armL / 2], ['R', px + n.armR / 2]] as const) {
      out.push({ what: `label ${n.id}${side}`, left: mid - LABEL_HALF_WIDTH, right: mid + LABEL_HALF_WIDTH, top: py - 7 - LABEL_HEIGHT, bottom: py - 7 });
    }
  });
  return out;
}

function overlaps(level: number): string[] {
  const all = boxes(level);
  const found: string[] = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i]!;
      const b = all[j]!;
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
        found.push(`level ${level}: ${a.what} / ${b.what}`);
      }
    }
  }
  return found;
}

it('keeps badges, labels and weights apart on level 21', () => {
  expect(overlaps(21)).toEqual([]);
});

it('keeps badges, labels and weights apart across levels 1 to 3,000', () => {
  const found: string[] = [];
  for (let level = 1; level <= 3000; level += 7) found.push(...overlaps(level));
  expect(found).toEqual([]);
});
