/* Shared helpers for screen and store tests. */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Puzzle } from '@fauxweight/engine';
import { fireEvent, screen } from '@testing-library/react-native';
import { useGame } from '../src/features/game/store';

export const STORAGE_KEY = 'fauxweight-game';

const initial = useGame.getInitialState();

/** Fresh store and empty storage for every test. */
export async function resetApp(): Promise<void> {
  await AsyncStorage.clear();
  useGame.setState(initial, true);
}

/**
 * Pretends the app was closed while at this state, then reopens it.
 * Call before rendering: nothing is mounted yet, so no act() is needed.
 */
export async function seedSave(state: object): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version: 1 }));
  await useGame.persist.rehydrate();
}

/** Reads what the app has written to storage. */
export async function readSave(): Promise<Record<string, unknown>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as { state: Record<string, unknown> }).state : {};
}

/** The board only renders once its area has a size, as on a phone. */
export async function layoutBoard(): Promise<void> {
  await fireEvent(screen.getByTestId('board-area'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 520 } },
  });
}

/**
 * Plays the intended solution through the UI: tap a tray chip, then a hook.
 * Tray chips are found by accessibility label; hooks by the stand-in board.
 */
export async function solveThroughUi(p: Puzzle): Promise<void> {
  const remaining = p.tray.map((weight, index) => ({ weight, index }));
  for (const [leaf, weight] of p.solution.entries()) {
    if (p.givens[leaf] != null) continue;
    const slot = remaining.findIndex((r) => r.weight === weight);
    const [{ index }] = remaining.splice(slot, 1) as [{ weight: number; index: number }];
    await fireEvent.press(screen.getAllByTestId('tray-chip')[index]!);
    await fireEvent.press(screen.getByTestId(`hook-${leaf}`));
  }
}
