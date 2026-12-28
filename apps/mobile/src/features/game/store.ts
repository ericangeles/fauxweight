/**
 * App state: the level being played, the furthest level reached, and boards.
 *
 * `level` is usually the furthest level. When the player replays a finished
 * level from the Levels screen, `level` is lower and the furthest level's
 * unfinished board waits in `furthestBoard`, so a replay never loses it.
 * Persisted with AsyncStorage so closing the app never loses a move.
 * The puzzle itself is not stored; it is regenerated from the level number.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Puzzle } from '@fauxweight/engine';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as S from './session';

interface GameState {
  /** The level on the Play screen. */
  level: number;
  /** The furthest level reached: every level below it is finished. */
  highest: number;
  /** Placements for `level`; validated against the puzzle before use. */
  placements: S.Placements;
  /** The furthest level's board, kept here while a finished level is replayed. */
  furthestBoard: S.Placements;
  selected: number | null;
  history: readonly S.Placements[];

  tapTray(p: Puzzle, trayIndex: number): void;
  tapHook(p: Puzzle, leaf: number): void;
  undo(): void;
  reset(p: Puzzle): void;
  nextLevel(): void;
  /**
   * Opens a level already reached (1 to the furthest level). Finished levels
   * start with an empty board; the furthest level comes back as it was left.
   * Anything else is ignored.
   */
  playLevel(level: number): void;
  /**
   * Development only: previews any level, even one not reached yet. A preview
   * never changes the furthest level, so skipped levels stay unfinished.
   */
  devPlayLevel(level: number): void;
}

/** Whether `level` is a finished level being replayed. */
export function isReplay(s: { level: number; highest: number }): boolean {
  return s.level < s.highest;
}

/** Whether `level` is a development preview of a level not reached yet. */
export function isPreview(s: { level: number; highest: number }): boolean {
  return s.level > s.highest;
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      const session = (p: Puzzle): S.Session => {
        const { placements, selected, history } = get();
        const clean = S.sanitizePlacements(p, placements);
        return { placements: clean, selected, history };
      };
      const apply = (next: S.Session) =>
        set({ placements: next.placements, selected: next.selected, history: next.history });

      return {
        level: 1,
        highest: 1,
        placements: [],
        furthestBoard: [],
        selected: null,
        history: [],

        tapTray: (p, trayIndex) => apply(S.selectTray(session(p), trayIndex)),
        tapHook: (p, leaf) => apply(S.tapHook(session(p), p, leaf)),
        undo: () => {
          const { placements, selected, history } = get();
          apply(S.undo({ placements, selected, history }));
        },
        reset: (p) => apply(S.resetSession(session(p), p)),
        nextLevel: () => {
          const { level, highest } = get();
          if (level < highest) {
            // Finishing a replay: the next level may be the furthest, with its saved board.
            get().playLevel(level + 1);
            return;
          }
          if (level > highest) {
            // Finishing a development preview: preview the next one, progress untouched.
            get().devPlayLevel(level + 1);
            return;
          }
          set({ level: level + 1, highest: level + 1, placements: [], furthestBoard: [], selected: null, history: [] });
        },
        playLevel: (target) => {
          const { level, highest, placements, furthestBoard } = get();
          if (!Number.isInteger(target) || target < 1 || target > highest) return;
          // Leaving the furthest level: keep its board for later.
          const saved = level === highest ? placements : furthestBoard;
          set({
            level: target,
            placements: target === highest ? saved : [],
            furthestBoard: saved,
            selected: null,
            history: [],
          });
        },
        devPlayLevel: (target) => {
          if (!Number.isInteger(target) || target < 1) return;
          const { level, highest, placements, furthestBoard } = get();
          if (target <= highest) {
            get().playLevel(target);
            return;
          }
          // A preview: the furthest level and its board stay exactly as they were,
          // so the levels skipped over are not marked finished.
          const saved = level === highest ? placements : furthestBoard;
          set({ level: target, placements: [], furthestBoard: saved, selected: null, history: [] });
        },
      };
    },
    {
      name: 'fauxweight-game',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        level: s.level,
        highest: s.highest,
        placements: s.placements,
        furthestBoard: s.furthestBoard,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        const level = Number.isInteger(p.level) && (p.level as number) >= 1 ? (p.level as number) : 1;
        const highest = Number.isInteger(p.highest) ? Math.max(level, p.highest as number) : level;
        return {
          ...current,
          level,
          highest,
          placements: Array.isArray(p.placements) ? p.placements : [],
          furthestBoard: Array.isArray(p.furthestBoard) ? p.furthestBoard : [],
        };
      },
    },
  ),
);

/** True once saved progress has loaded from storage. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(useGame.persist.hasHydrated());
  useEffect(() => {
    const unsubscribe = useGame.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useGame.persist.hasHydrated());
    return unsubscribe;
  }, []);
  return hydrated;
}
