/**
 * Public entry points: level number or date in, puzzle out.
 *
 * A level is identified by (generatorVersion, level). Once a version ships,
 * its output must never change: the golden tests enforce this. To improve the
 * generator, add a new version and keep the old one working for existing
 * players.
 */

import { generateMobile } from './generate';
import { depth, type Puzzle, type MobileNode } from './model';
import { paramsForLevel, type LevelParams } from './params';
import { createRng, hashString, mix32 } from './rng';
import { makeUnique } from './unique';

export const GENERATOR_VERSION = 1;
export const SUPPORTED_VERSIONS: readonly number[] = [1];

/** Daily puzzles use a fixed mid-game difficulty. */
const DAILY_EQUIVALENT_LEVEL = 150;

function assertVersion(version: number): void {
  if (!SUPPORTED_VERSIONS.includes(version)) {
    throw new RangeError(`Unsupported generator version ${version}`);
  }
}

export function levelSeed(level: number, version = GENERATOR_VERSION): number {
  return mix32(hashString(`fauxweight:v${version}:level:${level}`));
}

export function dailySeed(dateKey: string, version = GENERATOR_VERSION): number {
  return mix32(hashString(`fauxweight:v${version}:daily:${dateKey}`));
}

function build(level: number, seed: number, params: LevelParams, version: number): Puzzle {
  const rng = createRng(seed);
  const mobile = generateMobile(params, rng);
  const unique = makeUnique(mobile.root, mobile.leafCount, mobile.solution, rng, {
    count: params.decoyCount,
    maxWeight: params.maxWeight,
  });
  return {
    generatorVersion: version,
    level,
    seed,
    root: mobile.root,
    leafCount: mobile.leafCount,
    givens: unique.givens,
    tray: unique.tray,
    decoys: unique.decoys,
    solution: mobile.solution,
    stats: {
      searchNodes: unique.searchNodes,
      givenCount: unique.givens.filter((g) => g != null).length,
      decoyCount: unique.decoys.length,
      barCount: mobile.leafCount - 1,
      depth: depth(mobile.root),
    },
  };
}

export function generateLevel(level: number, version = GENERATOR_VERSION): Puzzle {
  assertVersion(version);
  return build(level, levelSeed(level, version), paramsForLevel(level), version);
}

/** dateKey is a UTC calendar date, "YYYY-MM-DD". */
export function generateDaily(dateKey: string, version = GENERATOR_VERSION): Puzzle {
  assertVersion(version);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    throw new RangeError(`Daily key must be YYYY-MM-DD, got "${dateKey}"`);
  }
  return build(0, dailySeed(dateKey, version), paramsForLevel(DAILY_EQUIVALENT_LEVEL), version);
}

function serializeNode(node: MobileNode): string {
  return node.kind === 'leaf'
    ? `L${node.id}`
    : `B${node.id}(${node.armL}:${node.armR},${serializeNode(node.left)},${serializeNode(node.right)})`;
}

/** Stable fingerprint of everything the player sees. Used by golden tests. */
export function puzzleHash(p: Puzzle): string {
  const text = [
    `v${p.generatorVersion}`,
    serializeNode(p.root),
    p.givens.map((g) => (g == null ? '_' : String(g))).join(','),
    p.tray.join(','),
  ].join('|');
  return hashString(text).toString(16).padStart(8, '0');
}
