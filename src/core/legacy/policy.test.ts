import { describe, expect, it } from 'vitest';
import type { Bucket } from './balanceV1';
import { makeRng, next, pick } from '../rng';
import { liarChance } from './liarV1';
import { averagedPolicy, mix, priorPosterior, updateOnAction, updateOnSignature } from './odds';
import { type PolicyCtx, bucketOf, entropy, policy, sample } from './policy';
import { parseProfile } from '../sitters/profile';

const BUCKETS: Bucket[] = ['WEAK', 'MEDIUM', 'STRONG'];

function randomCtx(r: ReturnType<typeof makeRng>): PolicyCtx {
  return {
    bucket: pick(r, BUCKETS),
    equity: next(r),
    facingBet: next(r) < 0.6,
    potOdds: next(r) * 0.5,
    canRaise: true,
    rapport: next(r) < 0.2,
    jackRaises: Math.floor(next(r) * 3),
    jackBetting: next(r) < 0.3,
    jackInHand: true,
    suspicion: 0,
    tilted: false,
  };
}

describe('policy', () => {
  it('probabilities sum to 1 and fold is 0 when not facing a bet', () => {
    const r = makeRng(1);
    for (let i = 0; i < 500; i++) {
      const ctx = randomCtx(r);
      const p = policy(parseProfile('ENTP', 3), ctx);
      expect(p.fold + p.call + p.raise).toBeCloseTo(1, 9);
      if (!ctx.facingBet) expect(p.fold).toBe(0);
    }
  });

  it('is deterministic with a fixed seed', () => {
    const run = () => {
      const r = makeRng(42);
      const out: string[] = [];
      for (let i = 0; i < 200; i++)
        out.push(sample(r, policy(parseProfile('ISFJ', 2), randomCtx(r))));
      return out.join(',');
    };
    expect(run()).toBe(run());
  });

  it('J sitters are more predictable than P sitters over 1,000 spots', () => {
    const r = makeRng(7);
    let hJ = 0;
    let hP = 0;
    for (let i = 0; i < 1000; i++) {
      const ctx = randomCtx(r);
      hJ += entropy(policy(parseProfile('ESTJ', 1), ctx));
      hP += entropy(policy(parseProfile('ESTP', 1), ctx));
    }
    expect(hJ).toBeLessThan(hP);
  });

  it('tilted Excess sitters raise at least 80% of the time', () => {
    const r = makeRng(8);
    let raises = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) {
      const ctx = { ...randomCtx(r), tilted: true };
      if (sample(r, policy(parseProfile('ISFJ', 8), ctx)) === 'raise') raises++;
    }
    expect(raises / n).toBeGreaterThanOrEqual(0.8);
  });

  it('tilt overrides follow the vice table', () => {
    const ctx: PolicyCtx = {
      ...randomCtx(makeRng(9)),
      facingBet: true,
      bucket: 'MEDIUM',
      tilted: true,
    };
    expect(policy(parseProfile('INFP', 6), ctx).fold).toBeCloseTo(0.85);
    expect(policy(parseProfile('INFP', 5), ctx).fold).toBe(0);
    expect(policy(parseProfile('INFP', 9), ctx).raise).toBe(0);
    expect(policy(parseProfile('INFP', 2), ctx).call).toBeGreaterThanOrEqual(0.9);
  });

  it('E raises more than I, N bluffs more than S when weak', () => {
    const ctx: PolicyCtx = {
      ...randomCtx(makeRng(10)),
      bucket: 'WEAK',
      facingBet: true,
      tilted: false,
    };
    expect(policy(parseProfile('ESTP', 1), ctx).raise).toBeGreaterThan(
      policy(parseProfile('ISTP', 1), ctx).raise,
    );
    expect(policy(parseProfile('INTP', 1), ctx).raise).toBeGreaterThan(
      policy(parseProfile('ISTP', 1), ctx).raise,
    );
  });

  it('cannot raise means no raise and no fold means no fold', () => {
    const ctx: PolicyCtx = {
      ...randomCtx(makeRng(11)),
      facingBet: true,
      canRaise: false,
      noFold: true,
    };
    const p = policy(parseProfile('ENTP', 8), ctx);
    expect(p.raise).toBe(0);
    expect(p.fold).toBe(0);
    expect(p.call).toBeCloseTo(1);
  });

  it('buckets equity against the fair share', () => {
    expect(bucketOf(0.3, 2)).toBe('WEAK');
    expect(bucketOf(0.5, 2)).toBe('MEDIUM');
    expect(bucketOf(0.8, 2)).toBe('STRONG');
    expect(bucketOf(0.6, 3)).toBe('STRONG');
  });
});

describe('liar decision', () => {
  it('follows the formula and clamps', () => {
    const base = { suspicion: 0, tilted: false, impossible: false, mult: 1, blocked: false };
    expect(liarChance(parseProfile('ISTJ', 2), base)).toBeCloseTo(0.3 + 0.15 + 0.1 + 0.05);
    expect(liarChance(parseProfile('ENFP', 2), base)).toBeCloseTo(0.2);
    expect(liarChance(parseProfile('ISTJ', 1), { ...base, suspicion: 9 })).toBe(0.95);
    expect(liarChance(parseProfile('ENFP', 2), { ...base, impossible: true })).toBe(0.95);
    expect(liarChance(parseProfile('ENFP', 2), { ...base, blocked: true })).toBe(0);
  });
});

describe('player odds', () => {
  const ctx = { ...randomCtx(makeRng(12)), facingBet: true, tilted: false };
  const known = { axisP: { ei: 1, sn: 1, tf: 0, jp: 1 }, viceW: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1] };

  it('averaged policy matches the true profile when everything is known', () => {
    const avg = averagedPolicy(known, ctx, 2);
    const truth = policy(parseProfile('ESFJ', 1), { ...ctx, bucket: 'STRONG', equity: 0.95 });
    expect(avg.STRONG.raise).toBeCloseTo(truth.raise, 6);
  });

  it('a raise moves the posterior toward STRONG', () => {
    const avg = averagedPolicy(known, ctx, 2);
    const post = updateOnAction(priorPosterior(), avg, 'raise');
    expect(post.STRONG).toBeGreaterThan(priorPosterior().STRONG);
    const p = mix(post, avg);
    expect(p.fold + p.call + p.raise).toBeCloseTo(1);
  });

  it('a signature tell from a known S sitter means STRONG', () => {
    const post = updateOnSignature(priorPosterior(), 0);
    expect(post.STRONG).toBeCloseTo(1);
  });
});
