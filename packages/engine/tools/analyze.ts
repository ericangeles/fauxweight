/**
 * Difficulty report for tuning the schedule.
 *
 *   pnpm analyze                 # levels 1-2000
 *   pnpm analyze 1 5000 100      # from, to, bucket size
 */

import { generateLevel } from '../src/index';

const [from = 1, to = 2000, bucket = 100] = process.argv.slice(2).map(Number);

interface Row {
  count: number;
  leaves: number[];
  givens: number;
  decoys: number;
  withGivens: number;
  nodes: number[];
  depth: number;
  ms: number[];
}

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

const rows = new Map<number, Row>();
for (let level = from; level <= to; level++) {
  const start = performance.now();
  const p = generateLevel(level);
  const ms = performance.now() - start;
  const key = Math.floor((level - 1) / bucket) * bucket + 1;
  const row = rows.get(key) ?? { count: 0, leaves: [], givens: 0, decoys: 0, withGivens: 0, nodes: [], depth: 0, ms: [] };
  row.count++;
  row.leaves.push(p.leafCount);
  row.givens += p.stats.givenCount;
  row.decoys += p.stats.decoyCount;
  if (p.stats.givenCount > 0) row.withGivens++;
  row.nodes.push(p.stats.searchNodes);
  row.depth += p.stats.depth;
  row.ms.push(ms);
  rows.set(key, row);
}

console.table(
  [...rows.entries()].map(([key, r]) => ({
    levels: `${key}-${Math.min(key + bucket - 1, to)}`,
    leaves: `${Math.min(...r.leaves)}-${Math.max(...r.leaves)}`,
    'avg decoys': (r.decoys / r.count).toFixed(1),
    'avg givens': (r.givens / r.count).toFixed(1),
    '% with givens': Math.round((100 * r.withGivens) / r.count),
    'median nodes': median(r.nodes),
    'max nodes': Math.max(...r.nodes),
    'avg depth': (r.depth / r.count).toFixed(1),
    'median ms': median(r.ms).toFixed(1),
    'max ms': Math.max(...r.ms).toFixed(1),
  })),
);
