/**
 * Decorative mobile for the Home screen: a real, balanced level drawn with the
 * game's own renderer, drifting gently. Not interactive.
 */

import { generateLevel } from '@fauxweight/engine';
import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { computeLayout } from '../game/layout';
import { MobileScene, useMobileFonts, useMobileMotion } from '../game/MobileDrawing';
import type { BarState } from '../game/physics';

/** A six-hook level with varied arm ratios, shown in its solved state. */
const SHOWCASE_LEVEL = 39;
const MAX_SCALE = 1.25;

export function MobileArt({ width, height }: { readonly width: number; readonly height: number }) {
  const puzzle = useMemo(() => generateLevel(SHOWCASE_LEVEL), []);
  const layout = useMemo(() => computeLayout(puzzle.root, { width, height }), [puzzle, width, height]);
  const fonts = useMobileFonts();
  const flat = useMemo(() => layout.nodes.filter((n) => n.kind === 'bar').map(() => 0), [layout]);
  const states = useMemo(() => flat.map((): BarState => 'incomplete'), [flat]);
  const given = useMemo(() => puzzle.givens.map(() => false), [puzzle]);
  const { angles, scene } = useMobileMotion(layout, flat, true);

  const scale = Math.min(width / layout.width, height / layout.height, MAX_SCALE);
  const offsetX = (width - layout.width * scale) / 2;
  const offsetY = Math.max(0, (height - layout.height * scale) / 2);

  return (
    <Canvas
      style={{ width, height }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ translateX: offsetX }, { translateY: offsetY }, { scale }]}>
        <MobileScene
          layout={layout}
          scene={scene}
          angles={angles}
          weights={puzzle.solution}
          given={given}
          states={states}
          fonts={fonts}
        />
      </Group>
    </Canvas>
  );
}
