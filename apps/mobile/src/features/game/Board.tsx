/**
 * The hanging mobile, drawn with Skia.
 *
 * Bar angles live in a shared value and follow a damped spring on the UI
 * thread, so the mobile sways and settles without re-rendering React. React
 * only re-renders when a weight is placed or removed.
 */

import type { Puzzle } from '@fauxweight/engine';
import { Canvas, Circle, Group, Line, Text, matchFont, vec, type SkFont } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { Pressable } from 'react-native';
import {
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, fontFamily } from '../../theme';
import { DISC_R, computeLayout, computeScene, discCenter, hitLeaf, type BoardLayout } from './layout';
import { barStates, targetAngles, type BarState } from './physics';

const STIFFNESS = 90;
const DAMPING = 7;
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

  const fonts = useMemo(
    () => ({
      weight: matchFont({ fontFamily, fontSize: 15, fontWeight: 'bold' }),
      arm: matchFont({ fontFamily, fontSize: 11, fontWeight: 'normal' }),
    }),
    [],
  );

  const targets = useMemo(() => targetAngles(puzzle.root, weights), [puzzle, weights]);
  const states = useMemo(() => barStates(puzzle.root, weights), [puzzle, weights]);

  const angles = useSharedValue<number[]>(targets);
  const velocities = useSharedValue<number[]>(targets.map(() => 0));
  const targetValue = useSharedValue<number[]>(targets);

  useEffect(() => {
    targetValue.value = targets;
  }, [targets, targetValue]);

  useFrameCallback((frame) => {
    'worklet';
    const dt = Math.min((frame.timeSincePreviousFrame ?? 16) / 1000, 1 / 30);
    const a = angles.value;
    const v = velocities.value;
    const t = targetValue.value;
    let moving = false;
    for (let i = 0; i < a.length; i++) {
      if (Math.abs((t[i] ?? 0) - (a[i] ?? 0)) > 1e-4 || Math.abs(v[i] ?? 0) > 1e-4) moving = true;
    }
    if (!moving) return;
    const na = a.slice();
    const nv = v.slice();
    for (let i = 0; i < a.length; i++) {
      const acc = STIFFNESS * ((t[i] ?? 0) - (a[i] ?? 0)) - DAMPING * (v[i] ?? 0);
      nv[i] = (v[i] ?? 0) + acc * dt;
      na[i] = (a[i] ?? 0) + (nv[i] as number) * dt;
    }
    angles.value = na;
    velocities.value = nv;
  });

  const scene = useDerivedValue(() => computeScene(layout, angles.value));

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
          <Line
            p1={vec(layout.rootX - 40, layout.topY)}
            p2={vec(layout.rootX + 40, layout.topY)}
            color={colors.wood}
            strokeWidth={4}
          />
          {layout.nodes.map((node, i) => (
            <StringView key={`s${i}`} scene={scene} index={i} />
          ))}
          {layout.nodes.map((node, i) =>
            node.kind === 'bar' ? (
              <BarView
                key={`b${i}`}
                scene={scene}
                angles={angles}
                layout={layout}
                index={i}
                state={states[node.id] ?? 'incomplete'}
                font={fonts.arm}
              />
            ) : (
              <LeafView
                key={`l${i}`}
                scene={scene}
                index={i}
                weight={weights[node.id] ?? null}
                given={puzzle.givens[node.id] != null}
                font={fonts.weight}
              />
            ),
          )}
        </Group>
      </Canvas>
    </Pressable>
  );
}

interface NodeProps {
  readonly scene: SharedValue<number[]>;
  readonly index: number;
}

function StringView({ scene, index }: NodeProps) {
  const p1 = useDerivedValue(() => vec(scene.value[index * 4]!, scene.value[index * 4 + 1]!));
  const p2 = useDerivedValue(() => vec(scene.value[index * 4 + 2]!, scene.value[index * 4 + 3]!));
  return <Line p1={p1} p2={p2} color={colors.string} strokeWidth={1.5} />;
}

const BAR_COLORS: Record<BarState, string> = {
  incomplete: colors.wood,
  balanced: colors.balanced,
  unbalanced: colors.unbalanced,
};

function BarView({
  scene,
  angles,
  layout,
  index,
  state,
  font,
}: NodeProps & {
  readonly angles: SharedValue<number[]>;
  readonly layout: BoardLayout;
  readonly state: BarState;
  readonly font: SkFont;
}) {
  const node = layout.nodes[index]!;
  const labelL = String(node.armLUnits);
  const labelR = String(node.armRUnits);
  const halfL = font.measureText(labelL).width / 2;
  const halfR = font.measureText(labelR).width / 2;

  const ends = useDerivedValue(() => {
    const px = scene.value[index * 4 + 2]!;
    const py = scene.value[index * 4 + 3]!;
    const theta = angles.value[node.id] ?? 0;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return {
      px,
      py,
      lx: px - node.armL * c,
      ly: py - node.armL * s,
      rx: px + node.armR * c,
      ry: py + node.armR * s,
    };
  });
  const left = useDerivedValue(() => vec(ends.value.lx, ends.value.ly));
  const right = useDerivedValue(() => vec(ends.value.rx, ends.value.ry));
  const pivotX = useDerivedValue(() => ends.value.px);
  const pivotY = useDerivedValue(() => ends.value.py);
  const labelLX = useDerivedValue(() => (ends.value.px + ends.value.lx) / 2 - halfL);
  const labelLY = useDerivedValue(() => (ends.value.py + ends.value.ly) / 2 - 7);
  const labelRX = useDerivedValue(() => (ends.value.px + ends.value.rx) / 2 - halfR);
  const labelRY = useDerivedValue(() => (ends.value.py + ends.value.ry) / 2 - 7);

  const color = BAR_COLORS[state];
  return (
    <Group>
      <Line p1={left} p2={right} color={color} strokeWidth={5} strokeCap="round" />
      <Circle cx={pivotX} cy={pivotY} r={4} color={colors.ink} />
      <Text x={labelLX} y={labelLY} text={labelL} font={font} color={colors.muted} />
      <Text x={labelRX} y={labelRY} text={labelR} font={font} color={colors.muted} />
    </Group>
  );
}

function LeafView({
  scene,
  index,
  weight,
  given,
  font,
}: NodeProps & { readonly weight: number | null; readonly given: boolean; readonly font: SkFont }) {
  const label = weight == null ? '' : String(weight);
  const half = font.measureText(label).width / 2;
  const cx = useDerivedValue(() => discCenter(scene.value, index).x);
  const cy = useDerivedValue(() => discCenter(scene.value, index).y);
  const tx = useDerivedValue(() => cx.value - half);
  const ty = useDerivedValue(() => cy.value + 5);

  if (weight == null) {
    return <Circle cx={cx} cy={cy} r={DISC_R} color={colors.emptyRing} style="stroke" strokeWidth={2} />;
  }
  return (
    <Group>
      <Circle cx={cx} cy={cy} r={DISC_R} color={given ? colors.given : colors.placed} />
      <Text x={tx} y={ty} text={label} font={font} color={colors.white} />
    </Group>
  );
}
