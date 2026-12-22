/**
 * The playable mobile: drawing plus tap-to-hook. React only re-renders when a
 * weight is placed or removed; swaying runs on the UI thread.
 *
 * The board fills its whole area, between the tutorial card and the tray.
 * The mobile is drawn as large as fits and centred vertically. Large levels
 * fill the area, which puts their lowest hooks right above the tray.
 */

import type { Puzzle } from '@fauxweight/engine';
import { Canvas, Group } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { HookTargets, type HookTarget } from './HookTargets';
import { DISC_R, computeLayout, computeScene, discCenter, hangToFill, hitLeaf } from './layout';
import { MobileScene, useMobileFonts, useMobileMotion } from './MobileDrawing';
import { barStates, targetAngles } from './physics';

/** Largest weight disc radius on screen, in points. */
const MAX_DISC_RADIUS = 30;
const MAX_SCALE = MAX_DISC_RADIUS / DISC_R;
/**
 * The top string may grow by at most this share of the board's height, so a
 * small mobile doesn't look stubby. Any space left over is split evenly above
 * and below, which centres the mobile.
 */
const MAX_DROP_SHARE = 0.1;

interface BoardProps {
  readonly puzzle: Puzzle;
  /** Weight per leaf id, null for an empty hook. */
  readonly weights: readonly (number | null)[];
  readonly width: number;
  readonly height: number;
  readonly onHookPress: (leaf: number) => void;
}

export function Board({ puzzle, weights, width, height, onHookPress }: BoardProps) {
  const packed = useMemo(() => computeLayout(puzzle.root, { width, height }), [puzzle, width, height]);
  const scale = Math.min(width / packed.width, height / packed.height, MAX_SCALE);
  const offsetX = (width - packed.width * scale) / 2;
  const available = height / scale;
  const drop = Math.min(available - packed.height, available * MAX_DROP_SHARE);
  const layout = useMemo(() => hangToFill(packed, packed.height + drop), [packed, drop]);
  const offsetY = Math.max(0, ((available - layout.height) * scale) / 2);

  const fonts = useMobileFonts();
  const targets = useMemo(() => targetAngles(puzzle.root, weights), [puzzle, weights]);
  const states = useMemo(() => barStates(puzzle.root, weights), [puzzle, weights]);
  const given = useMemo(() => puzzle.givens.map((g) => g != null), [puzzle]);
  const { angles, scene } = useMobileMotion(layout, targets);

  // Where each hook rests once its bars settle, in screen points.
  const targetsForA11y = useMemo((): HookTarget[] => {
    const rest = computeScene(layout, targets);
    return layout.nodes.flatMap((n, i) => {
      if (n.kind !== 'leaf') return [];
      const c = discCenter(rest, i);
      return [
        {
          leaf: n.id,
          x: offsetX + c.x * scale,
          y: offsetY + c.y * scale,
          weight: weights[n.id] ?? null,
          given: given[n.id] ?? false,
        },
      ];
    });
  }, [layout, targets, offsetX, offsetY, scale, weights, given]);

  const handlePress = (x: number, y: number) => {
    const leaf = hitLeaf(layout, scene.value, (x - offsetX) / scale, (y - offsetY) / scale);
    if (leaf != null) onHookPress(leaf);
  };

  return (
    <View style={{ width, height }}>
      <Pressable
        onPress={(e) => handlePress(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        style={{ width, height }}
        // Not one accessible element: the hook targets below describe each hook.
        accessible={false}
      >
        <Canvas style={{ width, height }} pointerEvents="none">
          <Group transform={[{ translateX: offsetX }, { translateY: offsetY }, { scale }]}>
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
      <HookTargets targets={targetsForA11y} size={Math.max(44, DISC_R * 2 * scale)} onActivate={onHookPress} />
    </View>
  );
}
