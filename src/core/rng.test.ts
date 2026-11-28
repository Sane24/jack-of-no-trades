import { describe, expect, it } from 'vitest';
import { fork, int, makeRng, next, shuffle, weighted } from './rng';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    for (let i = 0; i < 100; i++) expect(next(a)).toBe(next(b));
  });

  it('stays in [0, 1)', () => {
    const r = makeRng(7);
    for (let i = 0; i < 10000; i++) {
      const x = next(r);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('survives a JSON round trip mid-stream', () => {
    const r = makeRng(99);
    next(r);
    next(r);
    const copy = JSON.parse(JSON.stringify(r));
    expect(next(copy)).toBe(next(r));
  });

  it('forks give different streams per label', () => {
    expect(next(fork(1, 'deal'))).not.toBe(next(fork(1, 'tells')));
    expect(next(fork(1, 'deal'))).toBe(next(fork(1, 'deal')));
  });

  it('int, shuffle and weighted behave', () => {
    const r = makeRng(3);
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) counts[int(r, 3)]++;
    for (const c of counts) expect(c).toBeGreaterThan(800);
    const arr = shuffle(r, [1, 2, 3, 4, 5]);
    expect([...arr].sort()).toEqual([1, 2, 3, 4, 5]);
    let zeroHits = 0;
    for (let i = 0; i < 1000; i++) if (weighted(r, [0, 1, 0]) === 1) zeroHits++;
    expect(zeroHits).toBe(1000);
  });
});
