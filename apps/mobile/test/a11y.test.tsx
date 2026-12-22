/**
 * Accessibility of the board: per-hook targets for screen readers and UI
 * tests, and bar state badges that don't rely on colour alone.
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import { HookTargets, hookLabel, type HookTarget } from '../src/features/game/HookTargets';
import { stateBadge } from '../src/features/game/layout';

const targets: HookTarget[] = [
  { leaf: 0, x: 50, y: 100, weight: null, given: false },
  { leaf: 1, x: 150, y: 100, weight: 4, given: false },
  { leaf: 2, x: 250, y: 100, weight: 3, given: true },
];

describe('hook labels', () => {
  it('names each hook, its position and its weight', () => {
    expect(hookLabel(targets[0]!, 3)).toBe('Hook 1 of 3, empty');
    expect(hookLabel(targets[1]!, 3)).toBe('Hook 2 of 3, holds 4');
    expect(hookLabel(targets[2]!, 3)).toBe('Hook 3 of 3, holds 3, fixed');
  });
});

describe('hook targets', () => {
  it('exposes one accessible button per hook, centred on it', async () => {
    await render(<HookTargets targets={targets} size={44} onActivate={() => {}} />);
    expect(screen.getAllByRole('button')).toHaveLength(3);
    const first = screen.getByLabelText('Hook 1 of 3, empty');
    expect(first).toHaveStyle({ left: 28, top: 78, width: 44, height: 44 });
  });

  it('lets touches pass through to the drawn board', async () => {
    await render(<HookTargets targets={targets} size={44} onActivate={() => {}} />);
    const layer = screen.getByTestId('hook-target-0').parent;
    expect(layer?.props.pointerEvents).toBe('none');
  });

  it('activates a hook from a screen reader, but never a fixed one', async () => {
    const onActivate = jest.fn();
    await render(<HookTargets targets={targets} size={44} onActivate={onActivate} />);
    const activate = { nativeEvent: { actionName: 'activate' } };
    await fireEvent(screen.getByTestId('hook-target-1'), 'accessibilityAction', activate);
    await fireEvent(screen.getByTestId('hook-target-2'), 'accessibilityAction', activate);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onActivate).toHaveBeenCalledWith(1);
    expect(screen.getByTestId('hook-target-2')).toBeDisabled();
  });
});

describe('bar state badges', () => {
  it('uses a check for balanced, a cross for unbalanced, nothing while incomplete', () => {
    expect(stateBadge('balanced').mode).toBe('polygon');
    expect(stateBadge('balanced').mark).toHaveLength(3);
    expect(stateBadge('unbalanced').mode).toBe('lines');
    expect(stateBadge('unbalanced').mark).toHaveLength(4);
    expect(stateBadge('incomplete').mode).toBeNull();
  });
});
