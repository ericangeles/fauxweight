/**
 * App state: current level, best level, and the in-progress board.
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
  level: number;
  highest: number;
  /** Placements for `level`; validated against the puzzle before use. */
  placements: S.Placements;
  selected: number | null;
  history: readonly S.Placements[];

  tapTray(p: Puzzle, trayIndex: number): void;
  tapHook(p: Puzzle, leaf: number): void;
  undo(): void;
  reset(p: Puzzle): void;
  nextLevel(): void;
  /** Back to level 1 with an empty board. The furthest level is kept as a record. */
  startOver(): void;
  /** Development only: jump straight to a level. Ignores invalid input. */
  goToLevel(level: number): void;
}

/** Highest level the developer jump accepts. */
export const MAX_JUMP_LEVEL = 1_000_000;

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
          const level = get().level + 1;
          set({ level, highest: Math.max(get().highest, level), placements: [], selected: null, history: [] });
        },
        startOver: () => set({ level: 1, placements: [], selected: null, history: [] }),
        goToLevel: (level) => {
          if (!Number.isInteger(level) || level < 1 || level > MAX_JUMP_LEVEL) return;
          set({ level, highest: Math.max(get().highest, level), placements: [], selected: null, history: [] });
        },
      };
    },
    {
      name: 'fauxweight-game',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ level: s.level, highest: s.highest, placements: s.placements }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        const level = Number.isInteger(p.level) && (p.level as number) >= 1 ? (p.level as number) : 1;
        const highest = Number.isInteger(p.highest) ? Math.max(level, p.highest as number) : level;
        return { ...current, level, highest, placements: Array.isArray(p.placements) ? p.placements : [] };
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
