/**
 * Functional tests: render the real screens and router, tap like a player,
 * and check what appears.
 *
 * The Skia board cannot draw in Jest, so it is replaced by a stand-in with one
 * button per hook. It receives the same props and calls the same callback as
 * the real board. The real board's layout, hit-testing and tilt are covered by
 * game.test.ts.
 */

import { generateLevel } from '@fauxweight/engine';
import { act, fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { renderRouter } from 'expo-router/testing-library';
import { useGame } from '../src/features/game/store';
import { layoutBoard, readSave, resetApp, seedSave, solveThroughUi } from './helpers';

jest.mock('../src/features/game/Board', () => {
  const { Pressable, Text, View } = require('react-native');
  return {
    Board: ({ puzzle, weights, onHookPress }: any) => (
      <View testID="board">
        {puzzle.givens.map((_: unknown, leaf: number) => (
          <Pressable key={leaf} testID={`hook-${leaf}`} onPress={() => onHookPress(leaf)}>
            <Text>{weights[leaf] == null ? 'empty' : `holds ${weights[leaf]}`}</Text>
          </Pressable>
        ))}
      </View>
    ),
  };
});

const APP = './src/app';

async function openPlay(level: number) {
  await seedSave({ level, highest: level, placements: [] });
  await renderRouter(APP, { initialUrl: '/play' });
  await layoutBoard();
}

beforeEach(async () => {
  await resetApp();
  jest.clearAllMocks();
});

describe('Home screen', () => {
  it('greets a new player with the name, the rule and a Start button', async () => {
    await renderRouter(APP);
    expect(await screen.findByText('Start')).toBeOnTheScreen();
    expect(screen.getByText('Fauxweight')).toBeOnTheScreen();
    expect(screen.getByText('Balance every bar. Spot the fakes.')).toBeOnTheScreen();
    // The fake weight is decoration: on screen, but skipped by screen readers.
    expect(screen.getByText('fits nowhere', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('fits nowhere')).toBeNull();
    expect(screen.queryByText(/Furthest/)).toBeNull();
  });

  it('offers to continue at the furthest level, even after a replay', async () => {
    await seedSave({ level: 5, highest: 9, placements: [] });
    await renderRouter(APP);
    expect(await screen.findByText('Continue · Level 9')).toBeOnTheScreen();
    expect(screen.getByText(/Furthest: level 9/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Continue · Level 9'));
    expect(await screen.findByText('Level 9')).toBeOnTheScreen();
  });

  it('opens the current level', async () => {
    await renderRouter(APP);
    await fireEvent.press(await screen.findByText('Start'));
    expect(await screen.findByText('Level 1')).toBeOnTheScreen();
    expect(screen).toHavePathname('/play');
  });
});

describe('Levels and replay', () => {
  it('has no Levels link until a level is finished', async () => {
    await renderRouter(APP);
    await screen.findByText('Start');
    expect(screen.queryByText('Levels')).toBeNull();
  });

  it('shows every level reached, finished ones and the next one, and nothing beyond', async () => {
    await seedSave({ level: 4, highest: 4, placements: [] });
    await renderRouter(APP);
    await fireEvent.press(await screen.findByText('Levels'));
    expect(await screen.findByText('3 finished. Tap one to play it again.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Level 1, finished')).toBeOnTheScreen();
    expect(screen.getByLabelText('Level 3, finished')).toBeOnTheScreen();
    expect(screen.getByLabelText('Level 4, next, in progress')).toBeOnTheScreen();
    expect(screen.queryByTestId('level-5')).toBeNull();
  });

  it('replays a finished level from an empty board, marked as a replay', async () => {
    await seedSave({ level: 4, highest: 4, placements: [] });
    await renderRouter(APP, { initialUrl: '/levels' });
    await fireEvent.press(await screen.findByTestId('level-2'));
    expect(await screen.findByText('Level 2')).toBeOnTheScreen();
    expect(screen.getByText('REPLAY')).toBeOnTheScreen();
    await layoutBoard();
    expect(screen.getByTestId('hook-0')).toHaveTextContent('empty');
  });

  it('keeps the unfinished board at the furthest level while replaying', async () => {
    await seedSave({ level: 3, highest: 3, placements: [1, null, null] });
    const p3 = generateLevel(3);
    await renderRouter(APP, { initialUrl: '/levels' });
    await fireEvent.press(await screen.findByTestId('level-1'));
    await screen.findByText('Level 1');
    await layoutBoard();
    await solveThroughUi(generateLevel(1));
    expect(await screen.findByText('Balanced')).toBeOnTheScreen();
    expect(screen.getByText('Back to levels')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Continue · Level 3'));
    expect(await screen.findByText('Level 3')).toBeOnTheScreen();
    expect(screen.queryByText('REPLAY')).toBeNull();
    await layoutBoard();
    expect(screen.getByTestId('hook-0')).toHaveTextContent(`holds ${p3.tray[1]}`);
    expect(useGame.getState().highest).toBe(3);
  });

  it('goes back to the grid after a replay', async () => {
    await seedSave({ level: 3, highest: 3, placements: [] });
    await renderRouter(APP, { initialUrl: '/levels' });
    await fireEvent.press(await screen.findByTestId('level-1'));
    await screen.findByText('Level 1');
    await layoutBoard();
    await solveThroughUi(generateLevel(1));
    await fireEvent.press(await screen.findByText('Back to levels'));
    expect(await screen.findByText('2 finished. Tap one to play it again.')).toBeOnTheScreen();
  });

  it('opens far into the grid without an invalid scroll position', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warned = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await seedSave({ level: 33, highest: 33, placements: [] });
    await renderRouter(APP, { initialUrl: '/levels' });
    expect(await screen.findByTestId('level-33')).toBeOnTheScreen();
    const messages = [...logged.mock.calls, ...warned.mock.calls].map((c) => String(c[0]));
    expect(messages.filter((m) => m.includes('initialScrollIndex'))).toEqual([]);
    logged.mockRestore();
    warned.mockRestore();
  });

  it('in development, can show and open levels not reached yet', async () => {
    await seedSave({ level: 2, highest: 2, placements: [] });
    await renderRouter(APP, { initialUrl: '/levels' });
    expect(await screen.findByTestId('level-2')).toBeOnTheScreen();
    expect(screen.queryByTestId('level-3')).toBeNull();
    await fireEvent(screen.getByLabelText('Show levels not reached'), 'valueChange', true);
    await fireEvent.press(await screen.findByTestId('level-6'));
    expect(await screen.findByText('Level 6')).toBeOnTheScreen();
    expect(screen.getByText('DEV PREVIEW')).toBeOnTheScreen();

    // The skipped levels are not finished, and Continue still means level 2.
    expect(useGame.getState().highest).toBe(2);
    await fireEvent.press(screen.getByLabelText('Back'));
    expect(await screen.findByText('1 finished. Tap one to play it again.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Level 3, not reached')).toBeOnTheScreen();
  });
});

describe('Play screen', () => {
  it('shows one tray chip per weight and the opening hint', async () => {
    await openPlay(1);
    const p = generateLevel(1);
    expect(screen.getAllByTestId('tray-chip')).toHaveLength(p.tray.length);
    expect(screen.getByText('Pick a weight, then tap a hook.')).toBeOnTheScreen();
  });

  it('picks up a weight, hangs it, and dims it in the tray', async () => {
    await openPlay(1);
    const p = generateLevel(1);
    const chip = () => screen.getAllByTestId('tray-chip')[0]!;

    await fireEvent.press(chip());
    expect(chip()).toBeSelected();
    expect(screen.getByText('Now tap a hook.')).toBeOnTheScreen();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');

    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(screen.getByTestId('hook-0')).toHaveTextContent(`holds ${p.tray[0]}`);
    expect(chip()).toBeDisabled();
    expect(screen.getByText('Pick a weight, then tap a hook.')).toBeOnTheScreen();
  });

  it('gives a stronger tap for hanging, a soft one for taking back, and none for empty hooks', async () => {
    await openPlay(3);
    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    await fireEvent.press(screen.getAllByTestId('tray-chip')[0]!);
    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith('medium');
    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(Haptics.impactAsync).toHaveBeenLastCalledWith('soft');
  });

  it('warns once when the board fills up wrong', async () => {
    await openPlay(1);
    const p = generateLevel(1);
    await solveThroughUi({ ...p, solution: [...p.solution].reverse() });
    expect(Haptics.notificationAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('warning');
  });

  it('does not buzz for a full board restored when the app reopens', async () => {
    const p = generateLevel(1);
    await seedSave({ level: 1, highest: 1, placements: [1, 0] });
    await renderRouter(APP, { initialUrl: '/play' });
    await layoutBoard();
    expect(p.tray[1]).not.toBe(p.solution[0]);
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('takes a weight back when its hook is tapped', async () => {
    await openPlay(1);
    await fireEvent.press(screen.getAllByTestId('tray-chip')[0]!);
    await fireEvent.press(screen.getByTestId('hook-0'));
    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(screen.getByTestId('hook-0')).toHaveTextContent('empty');
    expect(screen.getAllByTestId('tray-chip')[0]).toBeEnabled();
  });

  it('undoes and resets moves', async () => {
    // Level 3 has three hooks, so two placements can never finish it
    // (a solved level disables Undo and Reset).
    await openPlay(3);
    const chips = () => screen.getAllByTestId('tray-chip');
    await fireEvent.press(chips()[0]!);
    await fireEvent.press(screen.getByTestId('hook-0'));
    await fireEvent.press(chips()[1]!);
    await fireEvent.press(screen.getByTestId('hook-1'));

    await fireEvent.press(screen.getByText('Undo'));
    expect(screen.getByTestId('hook-1')).toHaveTextContent('empty');
    expect(screen.getByTestId('hook-0')).not.toHaveTextContent('empty');

    await fireEvent.press(screen.getByText('Reset'));
    expect(screen.getByTestId('hook-0')).toHaveTextContent('empty');
    expect(chips().every((c) => !c.props.accessibilityState?.disabled)).toBe(true);
  });

  it('does not declare a wrong arrangement solved', async () => {
    await openPlay(1);
    const p = generateLevel(1);
    // Hang the solution reversed; level 1 has distinct weights, so this is wrong.
    expect(p.solution[0]).not.toBe(p.solution[1]);
    const reversed = { ...p, solution: [...p.solution].reverse() };
    await solveThroughUi(reversed);
    expect(screen.queryByText('Balanced')).toBeNull();
  });

  it('solves a level, celebrates, and moves on', async () => {
    await openPlay(1);
    await solveThroughUi(generateLevel(1));

    expect(await screen.findByText('Balanced')).toBeOnTheScreen();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(screen.queryAllByTestId('tray-chip')).toHaveLength(0);

    await fireEvent.press(screen.getByText('Next level'));
    expect(await screen.findByText('Level 2')).toBeOnTheScreen();
    await act(async () => {});
    expect(await readSave()).toMatchObject({ level: 2, highest: 2 });
  });

  it('tells the player how many weights are fake, and reveals them when solved', async () => {
    const p = generateLevel(8);
    expect(p.decoys).toHaveLength(1);
    await openPlay(8);
    expect(screen.getByText(/1 weight is fake\./)).toBeOnTheScreen();

    await solveThroughUi(p);
    expect(await screen.findByText('Balanced')).toBeOnTheScreen();
    expect(screen.getByText(`You found the fake: ${p.decoys[0]}`)).toBeOnTheScreen();
  });

  it('coaches level 1 and updates as the player moves', async () => {
    await openPlay(1);
    expect(screen.getByTestId('coach')).toHaveTextContent(/how long each arm is/);
    await fireEvent.press(screen.getAllByTestId('tray-chip')[0]!);
    await fireEvent.press(screen.getByTestId('hook-0'));
    expect(screen.getByTestId('coach')).toHaveTextContent(/tips toward the heavier side/);
  });

  it('shows the winning equation when a tutorial level is solved', async () => {
    await openPlay(1);
    await solveThroughUi(generateLevel(1));
    expect(await screen.findByText('Balanced')).toBeOnTheScreen();
    expect(screen.getByText('2 × 2 = 4 × 1. Both sides match.')).toBeOnTheScreen();
  });

  it('introduces fakes on level 8', async () => {
    await openPlay(8);
    expect(screen.getByTestId('coach')).toHaveTextContent(/one weight in the tray is fake/);
  });

  it('stops coaching after the tutorial', async () => {
    await openPlay(4);
    expect(screen.queryByTestId('coach')).toBeNull();
  });

  it('says nothing about fakes before level 8', async () => {
    await openPlay(7);
    expect(screen.queryByText(/fake/)).toBeNull();
  });

  it('resumes a board in progress after the app is reopened', async () => {
    await seedSave({ level: 3, highest: 3, placements: [1, null, null] });
    await renderRouter(APP, { initialUrl: '/play' });
    await layoutBoard();
    const p = generateLevel(3);
    expect(screen.getByText('Level 3')).toBeOnTheScreen();
    expect(screen.getByTestId('hook-0')).toHaveTextContent(`holds ${p.tray[1]}`);
    expect(screen.getAllByTestId('tray-chip')[1]).toBeDisabled();
  });

  it('goes back home and keeps progress', async () => {
    await renderRouter(APP);
    await fireEvent.press(await screen.findByText('Start'));
    await screen.findByText('Level 1');
    await layoutBoard();
    await fireEvent.press(screen.getAllByTestId('tray-chip')[0]!);
    await fireEvent.press(screen.getByTestId('hook-0'));

    await fireEvent.press(screen.getByLabelText('Back'));
    expect(await screen.findByText('Start')).toBeOnTheScreen();
    expect(useGame.getState().placements[0]).toBe(0);
  });
});
