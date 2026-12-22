/**
 * Drawing and motion shared by the playable board and the Home screen art.
 *
 * Bar angles live in a shared value and follow a damped spring on the UI
 * thread, so the mobile sways and settles without re-rendering React.
 */

import { Circle, Group, Line, Points, Text, matchFont, vec, type SkFont } from '@shopify/react-native-skia';
import { useEffect, useMemo } from 'react';
import { useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { colors, fontFamily } from '../../theme';
import { DISC_R, armTicks, computeScene, discCenter, stateBadge, type BoardLayout } from './layout';
import type { BarState } from './physics';

const STIFFNESS = 90;
const DAMPING = 7;
/** Idle sway: a few degrees, slow, each bar slightly out of phase. */
const IDLE_AMPLITUDE = (2.5 * Math.PI) / 180;
const IDLE_SPEED = 0.9;

export interface MobileFonts {
  readonly weight: SkFont;
  readonly arm: SkFont;
}

export function useMobileFonts(): MobileFonts {
  return useMemo(
    () => ({
      weight: matchFont({ fontFamily, fontSize: 15, fontWeight: 'bold' }),
      arm: matchFont({ fontFamily, fontSize: 11, fontWeight: 'normal' }),
    }),
    [],
  );
}

/**
 * Animates bar angles toward `targets` (radians per bar id). With `idle`, the
 * mobile also drifts gently, like one hanging in a room.
 */
export function useMobileMotion(layout: BoardLayout, targets: readonly number[], idle = false) {
  const angles = useSharedValue<number[]>([...targets]);
  const velocities = useSharedValue<number[]>(targets.map(() => 0));
  const targetValue = useSharedValue<number[]>([...targets]);

  useEffect(() => {
    targetValue.value = [...targets];
  }, [targets, targetValue]);

  useFrameCallback((frame) => {
    'worklet';
    const dt = Math.min((frame.timeSincePreviousFrame ?? 16) / 1000, 1 / 30);
    const time = frame.timeSinceFirstFrame / 1000;
    const a = angles.value;
    const v = velocities.value;
    const base = targetValue.value;
    const t = idle
      ? base.map((b, i) => b + IDLE_AMPLITUDE * Math.sin(time * IDLE_SPEED + i * 1.7))
      : base;

    if (!idle) {
      let moving = false;
      for (let i = 0; i < a.length; i++) {
        if (Math.abs((t[i] ?? 0) - (a[i] ?? 0)) > 1e-4 || Math.abs(v[i] ?? 0) > 1e-4) moving = true;
      }
      if (!moving) return;
    }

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
  return { angles, scene };
}

interface MobileSceneProps {
  readonly layout: BoardLayout;
  readonly scene: SharedValue<number[]>;
  readonly angles: SharedValue<number[]>;
  /** Weight per leaf id, null for an empty hook. */
  readonly weights: readonly (number | null)[];
  /** Per leaf id: true if the weight is fixed by the puzzle. */
  readonly given: readonly boolean[];
  /** Per bar id. */
  readonly states: readonly BarState[];
  readonly fonts: MobileFonts;
}

/** The ceiling beam, strings, bars and weights. Place inside a Skia Canvas. */
export function MobileScene({ layout, scene, angles, weights, given, states, fonts }: MobileSceneProps) {
  return (
    <Group>
      <Line
        p1={vec(layout.rootX - 40, layout.topY)}
        p2={vec(layout.rootX + 40, layout.topY)}
        color={colors.wood}
        strokeWidth={4}
      />
      {layout.nodes.map((_, i) => (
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
            given={given[node.id] ?? false}
            font={fonts.weight}
          />
        ),
      )}
    </Group>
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
  // One dot per unit of arm length, so a 3-long arm shows three steps.
  const ticks = useDerivedValue(() =>
    armTicks(ends.value, node.armLUnits, node.armRUnits).map((p) => vec(p.x, p.y)),
  );
  const left = useDerivedValue(() => vec(ends.value.lx, ends.value.ly));
  const right = useDerivedValue(() => vec(ends.value.rx, ends.value.ry));
  const pivotX = useDerivedValue(() => ends.value.px);
  const pivotY = useDerivedValue(() => ends.value.py);
  const labelLX = useDerivedValue(() => (ends.value.px + ends.value.lx) / 2 - halfL);
  const labelLY = useDerivedValue(() => (ends.value.py + ends.value.ly) / 2 - 7);
  const labelRX = useDerivedValue(() => (ends.value.px + ends.value.rx) / 2 - halfR);
  const labelRY = useDerivedValue(() => (ends.value.py + ends.value.ry) / 2 - 7);

  // A shape as well as a colour, so balanced and unbalanced bars can be told
  // apart without relying on red versus green.
  const badge = stateBadge(state);
  const badgeY = useDerivedValue(() => ends.value.py + badge.offset);
  const mark = useDerivedValue(() =>
    badge.mark.map((m) => vec(ends.value.px + m.x, ends.value.py + badge.offset + m.y)),
  );

  return (
    <Group>
      <Line p1={left} p2={right} color={BAR_COLORS[state]} strokeWidth={5} strokeCap="round" />
      <Points points={ticks} mode="points" color={colors.tick} strokeWidth={3} strokeCap="round" />
      <Text x={labelLX} y={labelLY} text={labelL} font={font} color={colors.muted} />
      <Text x={labelRX} y={labelRY} text={labelR} font={font} color={colors.muted} />
      {badge.mode == null ? (
        <Circle cx={pivotX} cy={pivotY} r={4} color={colors.ink} />
      ) : (
        // The pivot becomes the badge: no extra space needed, and it can't collide.
        <Group>
          <Circle cx={pivotX} cy={badgeY} r={badge.radius} color={BAR_COLORS[state]} />
          <Points points={mark} mode={badge.mode} color={colors.white} strokeWidth={2} strokeCap="round" />
        </Group>
      )}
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
