/**
 * The playable mobile: drawing plus tap-to-hook. React only re-renders when a
 * weight is placed or removed; swaying runs on the UI thread.
 */

import type { Puzzle } from '@fauxweight/engine';
import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Pressable } from 'react-native';
import { computeLayout, hitLeaf } from './layout';
import { MobileScene, useMobileFonts, useMobileMotion } from './MobileDrawing';
import { barStates, targetAngles } from './physics';

const MAX_SCALE = 1.5;

interface BoardProps {
  readonly puzzle: Puzzle;
  /** Weight per leaf id, null for an empty hook. */
  readonly weights: readonly (number | null)[];
  readonly width: number;
  readonly maxHeight: number;
  readonly onHookPress: (leaf: number) => void;
}

export function Board({ puzzle, weights, width, maxHeight, onHookPress }: BoardProps) {
  const layout = useMemo(() => computeLayout(puzzle.root), [puzzle]);
  const scale = Math.min(width / layout.width, maxHeight / layout.height, MAX_SCALE);
  const offsetX = (width - layout.width * scale) / 2;
  const height = layout.height * scale;

  const fonts = useMobileFonts();
  const targets = useMemo(() => targetAngles(puzzle.root, weights), [puzzle, weights]);
  const states = useMemo(() => barStates(puzzle.root, weights), [puzzle, weights]);
  const given = useMemo(() => puzzle.givens.map((g) => g != null), [puzzle]);
  const { angles, scene } = useMobileMotion(layout, targets);

  const handlePress = (x: number, y: number) => {
    const leaf = hitLeaf(layout, scene.value, (x - offsetX) / scale, y / scale);
    if (leaf != null) onHookPress(leaf);
  };

  return (
    <Pressable
      onPress={(e) => handlePress(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      style={{ width, height }}
      accessibilityLabel="Mobile board. Tap a hook to hang the selected weight."
    >
      <Canvas style={{ width, height }} pointerEvents="none">
        <Group transform={[{ translateX: offsetX }, { scale }]}>
          <MobileScene
            layout={layout}
            scene={scene}
            angles={angles}
            weights={weights}
            given={given}
            states={states}
            fonts={fonts}
          />
        </Group>
      </Canvas>
    </Pressable>
  );
}
