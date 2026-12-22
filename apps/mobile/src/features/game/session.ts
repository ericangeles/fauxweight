/**
 * Game session rules as pure functions: which tray weight sits on which hook,
 * the current selection, and undo history.
 *
 * Interaction is tap-based: tap a tray weight to pick it up, tap a hook to hang
 * it (replacing whatever was there), tap a filled hook with nothing selected to
 * take its weight back.
 */

import { isSolved, type Puzzle } from '@fauxweight/engine';

/** Per leaf id: index into puzzle.tray, or null for empty or pre-filled hooks. */
export type Placements = readonly (number | null)[];

export interface Session {
  readonly placements: Placements;
  /** Tray index the player has picked up. */
  readonly selected: number | null;
  readonly history: readonly Placements[];
}

export const MAX_HISTORY = 200;

export function emptyPlacements(p: Puzzle): Placements {
  return p.givens.map(() => null);
}

export function newSession(p: Puzzle): Session {
  return { placements: emptyPlacements(p), selected: null, history: [] };
}

/**
 * Accepts placements from storage only if they fit this puzzle: right length,
 * valid tray indices, no tray weight used twice, nothing on pre-filled hooks.
 */
export function sanitizePlacements(p: Puzzle, raw: unknown): Placements {
  if (!Array.isArray(raw) || raw.length !== p.leafCount) return emptyPlacements(p);
  const seen = new Set<number>();
  return raw.map((v: unknown, i) => {
    if (p.givens[i] != null) return null;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= p.tray.length || seen.has(v)) {
      return null;
    }
    seen.add(v);
    return v;
  });
}

export function usedTray(placements: Placements): Set<number> {
  const used = new Set<number>();
  for (const t of placements) if (t != null) used.add(t);
  return used;
}

/** Weight per leaf id as the board shows it. */
export function weightsOf(p: Puzzle, placements: Placements): (number | null)[] {
  return p.givens.map((g, i) => {
    if (g != null) return g;
    const t = placements[i];
    return t == null ? null : (p.tray[t] ?? null);
  });
}

function withHistory(s: Session, placements: Placements): Session {
  const history = [...s.history, s.placements].slice(-MAX_HISTORY);
  return { placements, selected: null, history };
}

export function selectTray(s: Session, trayIndex: number): Session {
  if (usedTray(s.placements).has(trayIndex)) return s;
  return { ...s, selected: s.selected === trayIndex ? null : trayIndex };
}

export function tapHook(s: Session, p: Puzzle, leaf: number): Session {
  if (leaf < 0 || leaf >= p.leafCount || p.givens[leaf] != null) return s;
  const next = [...s.placements];
  if (s.selected != null) {
    next[leaf] = s.selected;
    return withHistory(s, next);
  }
  if (next[leaf] != null) {
    next[leaf] = null;
    return withHistory(s, next);
  }
  return s;
}

export function undo(s: Session): Session {
  const previous = s.history[s.history.length - 1];
  if (!previous) return s;
  return { placements: previous, selected: null, history: s.history.slice(0, -1) };
}

export function resetSession(s: Session, p: Puzzle): Session {
  if (s.placements.every((t) => t == null)) return { ...s, selected: null };
  return withHistory(s, emptyPlacements(p));
}

export function isComplete(p: Puzzle, placements: Placements): boolean {
  return isSolved(p.root, weightsOf(p, placements));
}
