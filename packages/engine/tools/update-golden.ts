/**
 * Writes the golden hash snapshot for the current generator version.
 *
 *   pnpm golden:update           # only if the file does not exist yet
 *   pnpm golden:update --force   # overwrite: ONLY before that version ships
 *
 * Once a version has shipped, its snapshot must never change.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GENERATOR_VERSION, generateLevel, puzzleHash } from '../src/index';
import { goldenLevels, goldenPath } from './golden';

const path = fileURLToPath(goldenPath(GENERATOR_VERSION));
if (existsSync(path) && !process.argv.includes('--force')) {
  console.error(`${path} already exists. Shipped versions must not change.`);
  console.error('Bump GENERATOR_VERSION instead, or pass --force if v' + GENERATOR_VERSION + ' is unreleased.');
  process.exit(1);
}

const hashes: Record<string, string> = {};
for (const level of goldenLevels()) hashes[level] = puzzleHash(generateLevel(level));

mkdirSync(dirname(path), { recursive: true });
writeFileSync(path, JSON.stringify({ version: GENERATOR_VERSION, hashes }, null, 2) + '\n');
console.log(`Wrote ${Object.keys(hashes).length} hashes to ${path}`);
