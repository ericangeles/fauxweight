/**
 * Invisible, accessible stand-ins for the hooks drawn on the Skia canvas.
 *
 * The canvas is a single picture, so screen readers and UI test tools cannot
 * see individual hooks. Each target sits over a hook's resting position and
 * describes it ("Hook 2 of 4, holds 6"). Targets ignore touches
 * (pointerEvents "none"): a finger tap passes through to the board, which hit
 * tests against the live, swaying positions. Screen readers activate a target
 * through its accessibility action instead.
 */

import { StyleSheet, View } from 'react-native';

export interface HookTarget {
  readonly leaf: number;
  /** Centre of the weight disc, in screen points within the board. */
  readonly x: number;
  readonly y: number;
  readonly weight: number | null;
  readonly given: boolean;
}

export function hookLabel(t: HookTarget, count: number): string {
  const name = `Hook ${t.leaf + 1} of ${count}`;
  if (t.weight == null) return `${name}, empty`;
  return t.given ? `${name}, holds ${t.weight}, fixed` : `${name}, holds ${t.weight}`;
}

interface Props {
  readonly targets: readonly HookTarget[];
  /** Diameter of each target, in points. */
  readonly size: number;
  readonly onActivate: (leaf: number) => void;
}

export function HookTargets({ targets, size, onActivate }: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {targets.map((t) => (
        <View
          key={t.leaf}
          testID={`hook-target-${t.leaf}`}
          accessible
          accessibilityRole="button"
          accessibilityLabel={hookLabel(t, targets.length)}
          accessibilityHint={t.given ? undefined : 'Hangs the selected weight, or takes this one back.'}
          accessibilityState={{ disabled: t.given }}
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'activate' && !t.given) onActivate(t.leaf);
          }}
          style={{ position: 'absolute', left: t.x - size / 2, top: t.y - size / 2, width: size, height: size }}
        />
      ))}
    </View>
  );
}
