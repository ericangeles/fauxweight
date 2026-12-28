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
    expect(Object.keys(saved).sort()).toEqual(['highest', 'level', 'placements']);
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

describe('start over', () => {
  it('returns to level 1 with an empty board and keeps the furthest level', async () => {
    await seedSave({ level: 9, highest: 12, placements: [0, 1] });
    useGame.getState().startOver();
    await settle();
    expect(useGame.getState()).toMatchObject({ level: 1, highest: 12, placements: [], history: [] });
    expect(await readSave()).toMatchObject({ level: 1, highest: 12, placements: [] });
  });
});

describe('developer level jump', () => {
  it('goes to any level already reached, without changing the furthest level', async () => {
    await seedSave({ level: 21, highest: 21, placements: [] });
    useGame.getState().goToLevel(5);
    expect(useGame.getState()).toMatchObject({ level: 5, highest: 21, placements: [] });
    useGame.getState().goToLevel(21);
    expect(useGame.getState()).toMatchObject({ level: 21, highest: 21 });
  });

  it('refuses levels not reached yet', async () => {
    await seedSave({ level: 4, highest: 7, placements: [] });
    useGame.getState().goToLevel(8);
    useGame.getState().goToLevel(500);
    expect(useGame.getState()).toMatchObject({ level: 4, highest: 7 });
  });

  it('ignores invalid levels', () => {
    for (const bad of [0, -3, 2.5, Number.NaN]) useGame.getState().goToLevel(bad);
    expect(useGame.getState().level).toBe(1);
  });
});
