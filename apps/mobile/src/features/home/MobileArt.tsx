/**
 * Decorative mobile for the Home screen, drawn with the game's own renderer
 * and drifting gently. It shows the game's goal in one picture: every bar
 * balanced (green, with a check), and one weight left over that fits nowhere.
 * Not interactive, and hidden from screen readers; the tagline says the same.
 */

import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { computeLayout } from '../game/layout';
import { MobileScene, useMobileFonts, useMobileMotion } from '../game/MobileDrawing';
import type { BarState } from '../game/physics';
import { SHOWCASE_ROOT, SHOWCASE_WEIGHTS } from './showcase';

const MAX_SCALE = 1.7;

/**
 * Draws within `width` x `maxHeight` and is only as tall as the drawing, so
 * the caption below can sit right under the weights.
 */
export function MobileArt({ width, maxHeight }: { readonly width: number; readonly maxHeight: number }) {
  const height = maxHeight;
  const layout = useMemo(() => computeLayout(SHOWCASE_ROOT, { width, height }), [width, height]);
  const fonts = useMobileFonts();
  const flat = useMemo(() => layout.nodes.filter((n) => n.kind === 'bar').map(() => 0), [layout]);
  const states = useMemo(() => flat.map((): BarState => 'balanced'), [flat]);
  const given = useMemo(() => SHOWCASE_WEIGHTS.map(() => false), []);
  const { angles, scene } = useMobileMotion(layout, flat, true);

  const scale = Math.min(width / layout.width, height / layout.height, MAX_SCALE);
  const offsetX = (width - layout.width * scale) / 2;
  const drawn = layout.height * scale;

  return (
    <Canvas
      style={{ width, height: drawn }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ translateX: offsetX }, { scale }]}>
        <MobileScene
          layout={layout}
          scene={scene}
          angles={angles}
          weights={SHOWCASE_WEIGHTS}
          given={given}
          states={states}
          fonts={fonts}
        />
      </Group>
    </Canvas>
  );
}
