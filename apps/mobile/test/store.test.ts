/**
 * Saved progress: what is written to storage, and what comes back when the
 * app is reopened, including damaged saves.
 */

import { generateLevel } from '@fauxweight/engine';
import { useGame } from '../src/features/game/store';
import { readSave, resetApp, seedSave } from './helpers';

/** Lets the in-memory storage finish its async writes. */
const settle = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

beforeEach(resetApp);

describe('new player', () => {
  it('starts at level 1 with nothing placed', () => {
    const s = useGame.getState();
    expect(s.level).toBe(1);
    expect(s.highest).toBe(1);
    expect(s.placements).toEqual([]);
  });
});

describe('saving', () => {
  it('saves every move, so a closed app loses nothing', async () => {
    const p = generateLevel(1);
    {
      useGame.getState().tapTray(p, 0);
      useGame.getState().tapHook(p, 1);
    }
    await settle();
    const saved = await readSave();
    expect(saved.level).toBe(1);
    expect((saved.placements as unknown[])[1]).toBe(0);
  });

  it('does not save the selection or undo history', async () => {
    const p = generateLevel(1);
    {
      useGame.getState().tapTray(p, 0);
      useGame.getState().tapHook(p, 0);
      useGame.getState().tapTray(p, 1);
    }
    await settle();
    const saved = await readSave();
    expect(Object.keys(saved).sort()).toEqual(['furthestBoard', 'highest', 'level', 'placements']);
  });

  it('advances the level and the furthest level, and clears the board', async () => {
    const p = generateLevel(1);
    {
      useGame.getState().tapTray(p, 0);
      useGame.getState().tapHook(p, 0);
      useGame.getState().nextLevel();
    }
    await settle();
    expect(useGame.getState()).toMatchObject({ level: 2, highest: 2, placements: [], history: [] });
    expect(await readSave()).toMatchObject({ level: 2, highest: 2, placements: [] });
  });
});

describe('reopening the app', () => {
  it('restores the level, furthest level and board in progress', async () => {
    await seedSave({ level: 7, highest: 9, placements: [0, null, 2] });
    expect(useGame.getState()).toMatchObject({ level: 7, highest: 9, placements: [0, null, 2] });
  });

  it('starts from level 1 when the save is damaged', async () => {
    await seedSave({ level: -3, highest: 'lots', placements: 'junk' });
    expect(useGame.getState()).toMatchObject({ level: 1, highest: 1, placements: [] });
  });

  it('never reports a furthest level below the current one', async () => {
    await seedSave({ level: 12, highest: 4, placements: [] });
    expect(useGame.getState().highest).toBe(12);
  });

  it('ignores saved placements that do not fit the level', async () => {
    // Out-of-range and duplicate tray indices, as if edited by hand.
    await seedSave({ level: 1, highest: 1, placements: [99, 99] });
    const p = generateLevel(1);
    useGame.getState().tapTray(p, 0);
    expect(useGame.getState().placements).toEqual([null, null]);
  });
});

describe('replaying levels', () => {
  it('opens a finished level empty and brings the furthest board back unchanged', async () => {
    await seedSave({ level: 6, highest: 6, placements: [2, null, 0] });
    useGame.getState().playLevel(3);
    expect(useGame.getState()).toMatchObject({ level: 3, highest: 6, placements: [], furthestBoard: [2, null, 0] });
    useGame.getState().playLevel(6);
    expect(useGame.getState()).toMatchObject({ level: 6, placements: [2, null, 0] });
  });

  it('keeps the furthest board when hopping between replays', () => {
    useGame.setState({ level: 6, highest: 6, placements: [1, 0], furthestBoard: [] });
    useGame.getState().playLevel(2);
    useGame.getState().playLevel(4);
    expect(useGame.getState().furthestBoard).toEqual([1, 0]);
    useGame.getState().playLevel(6);
    expect(useGame.getState().placements).toEqual([1, 0]);
  });

  it('refuses levels not reached, and invalid input', () => {
    useGame.setState({ level: 4, highest: 4, placements: [], furthestBoard: [] });
    for (const bad of [5, 500, 0, -1, 2.5, Number.NaN]) useGame.getState().playLevel(bad);
    expect(useGame.getState().level).toBe(4);
  });

  it('after a replay, Next goes forward without raising the furthest level', () => {
    useGame.setState({ level: 4, highest: 6, placements: [], furthestBoard: [3] });
    useGame.getState().nextLevel();
    expect(useGame.getState()).toMatchObject({ level: 5, highest: 6, placements: [], furthestBoard: [3] });
    useGame.getState().nextLevel();
    expect(useGame.getState()).toMatchObject({ level: 6, highest: 6, placements: [3] });
  });

  it('saves the furthest board, so a replay survives the app closing', async () => {
    await seedSave({ level: 6, highest: 6, placements: [2, 0] });
    useGame.getState().playLevel(2);
    await settle();
    expect(await readSave()).toMatchObject({ level: 2, highest: 6, furthestBoard: [2, 0] });
  });

  it('in development, previews a level not reached without finishing the ones skipped', () => {
    useGame.setState({ level: 6, highest: 6, placements: [2, 0], furthestBoard: [] });
    useGame.getState().devPlayLevel(40);
    expect(useGame.getState()).toMatchObject({ level: 40, highest: 6, placements: [], furthestBoard: [2, 0] });

    // Solving the preview moves to the next preview, still without progress.
    useGame.getState().nextLevel();
    expect(useGame.getState()).toMatchObject({ level: 41, highest: 6 });

    // Continue brings back the real furthest level, board intact.
    useGame.getState().playLevel(6);
    expect(useGame.getState()).toMatchObject({ level: 6, highest: 6, placements: [2, 0] });
  });
});

describe('Levels grid scrolling', () => {
  // FlatList with columns counts rows: the opening row must exist in the list.
  it('opens on a row that exists, near the furthest level', () => {
    const { levelsInitialRow } = require('../src/app/levels') as typeof import('../src/app/levels');
    const rows = (highest: number) => Math.ceil(highest / 5);
    for (const highest of [1, 4, 5, 6, 11, 33, 34, 35, 999, 10_000]) {
      const row = levelsInitialRow(highest);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(rows(highest));
    }
    expect(levelsInitialRow(33)).toBe(4); // furthest level 33 is in row 6
    expect(levelsInitialRow(5)).toBe(0);
  });
});
