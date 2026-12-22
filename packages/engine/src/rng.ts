/**
 * Deterministic randomness.
 *
 * Everything here uses 32-bit integer math only (Math.imul, |0, >>>0), so the
 * same seed produces the same sequence on Hermes, V8 and JavaScriptCore.
 * Never use Math.random() anywhere in the engine.
 */

export interface Rng {
  /** Next unsigned 32-bit integer. */
  nextU32(): number;
  /** Uniform integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  /** Uniform element of a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** Fisher-Yates shuffle, in place. Returns the same array. */
  shuffle<T>(items: T[]): T[];
}

/** FNV-1a 32-bit hash of a string's UTF-16 code units. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** MurmurHash3 finalizer: spreads the bits of a 32-bit value. */
export function mix32(value: number): number {
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** sfc32 (Small Fast Counting) generator, seeded from one 32-bit value. */
export function createRng(seed: number): Rng {
  let a = mix32(seed ^ 0x9e3779b9) | 0;
  let b = mix32(seed ^ 0x243f6a88) | 0;
  let c = mix32(seed ^ 0xb7e15162) | 0;
  let d = seed | 0;

  const nextU32 = (): number => {
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return t >>> 0;
  };

  // Discard early outputs so similar seeds diverge.
  for (let i = 0; i < 12; i++) nextU32();

  const int = (min: number, max: number): number => {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new RangeError(`Invalid range [${min}, ${max}]`);
    }
    const range = max - min + 1;
    if (range > 0x100000000) throw new RangeError('Range exceeds 2^32');
    // Rejection sampling avoids modulo bias.
    const limit = 0x100000000 - (0x100000000 % range);
    let r = nextU32();
    while (r >= limit) r = nextU32();
    return min + (r % range);
  };

  return {
    nextU32,
    int,
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new RangeError('Cannot pick from empty array');
      return items[int(0, items.length - 1)] as T;
    },
    shuffle<T>(items: T[]): T[] {
      for (let i = items.length - 1; i > 0; i--) {
        const j = int(0, i);
        const tmp = items[i] as T;
        items[i] = items[j] as T;
        items[j] = tmp;
      }
      return items;
    },
  };
}
