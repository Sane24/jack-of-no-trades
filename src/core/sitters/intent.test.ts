import { describe, expect, it } from 'vitest';
import { INTENTS, type Intent } from '../content/balance';
import { makeRng, next } from '../rng';
import { knowledgeFromProfile, knowledgeOf, newDossier } from '../reads';
import {
  type IntentCtx,
  entropy,
  intentPolicy,
  mostLikely,
  rollCycle,
  sampleIntent,
} from './intent';
import { liarChance } from './liar';
import { averagedIntent, guessCycle, withTell } from './odds';
import { allTypes, parseProfile, type Profile } from './profile';

function ctx(
  r: ReturnType<typeof makeRng>,
  last: Intent | null,
  cycleNext: Intent | null,
): IntentCtx {
  return {
    last,
    cycleNext,
    hurtLastTurn: next(r) < 0.3,
    composureFrac: 0.2 + next(r) * 0.8,
    suspicion: 0,
  };
}

// plays a sitter for many turns, feeding back its own last action
function run(p: Profile, turns: number, seed: number) {
  const r = makeRng(seed);
  const cycle = rollCycle(r);
  const acts: Intent[] = [];
  const probs = [];
  for (let t = 0; t < turns; t++) {
    const c = ctx(r, acts.at(-1) ?? null, cycle[t % 3]);
    const pr = intentPolicy(p, c);
    probs.push(pr);
    acts.push(sampleIntent(r, pr));
  }
  return { acts, probs };
}

describe('intent policy', () => {
  it('probabilities sum to 1', () => {
    const r = makeRng(1);
    for (const t of allTypes()) {
      const p = intentPolicy({ ...t, vice: 1 }, ctx(r, 'press', 'guard'));
      expect(p.press + p.guard + p.probe).toBeCloseTo(1, 9);
    }
  });

  it('is deterministic with a fixed seed', () => {
    const a = run(parseProfile('ESTJ', 1), 200, 9).acts.join(',');
    const b = run(parseProfile('ESTJ', 1), 200, 9).acts.join(',');
    expect(a).toBe(b);
  });

  it('J masks are lower entropy than P masks over 1,000 turns', () => {
    let hj = 0;
    let hp = 0;
    for (const t of allTypes()) {
      if (t.jp === 'J')
        hj += run({ ...t, vice: 1 }, 1000, 3).probs.reduce((a, p) => a + entropy(p), 0);
      else hp += run({ ...t, vice: 1 }, 1000, 3).probs.reduce((a, p) => a + entropy(p), 0);
    }
    expect(hj).toBeLessThan(hp);
  });

  it('S masks repeat their last intent more than N masks', () => {
    const repeats = (acts: Intent[]) => acts.filter((a, i) => i > 0 && a === acts[i - 1]).length;
    const s = repeats(run(parseProfile('ISTP', 1), 3000, 4).acts);
    const n = repeats(run(parseProfile('INTP', 1), 3000, 4).acts);
    expect(s).toBeGreaterThan(n * 1.2);
  });

  it('a reader who knows the mask beats 33% by a clear margin', () => {
    let right = 0;
    let total = 0;
    for (const t of allTypes()) {
      const r = makeRng(77);
      const cycle = rollCycle(r);
      const acts: Intent[] = [];
      for (let turn = 0; turn < 300; turn++) {
        const c = ctx(r, acts.at(-1) ?? null, cycle[turn % 3]);
        const actual = sampleIntent(r, intentPolicy({ ...t, vice: 1 }, c));
        // the reader knows the mask, not the cycle: it guesses the cycle from history
        const guess = mostLikely(
          intentPolicy({ ...t, vice: 1 }, { ...c, cycleNext: guessCycle(acts) }),
        );
        if (guess === actual) right++;
        total++;
        acts.push(actual);
      }
    }
    expect(right / total).toBeGreaterThan(0.45);
  });

  it('E presses more, T probes more, Sunk Cost removes GUARD, forced intents win', () => {
    const base: IntentCtx = {
      last: null,
      cycleNext: null,
      hurtLastTurn: false,
      composureFrac: 1,
      suspicion: 0,
    };
    expect(intentPolicy(parseProfile('ESFP', 1), base).press).toBeGreaterThan(
      intentPolicy(parseProfile('ISFP', 1), base).press,
    );
    expect(intentPolicy(parseProfile('ISTP', 1), base).probe).toBeGreaterThan(
      intentPolicy(parseProfile('ISFP', 1), base).probe,
    );
    expect(intentPolicy(parseProfile('ISFJ', 1), { ...base, noGuard: true }).guard).toBe(0);
    expect(intentPolicy(parseProfile('ISFJ', 1), { ...base, forced: 'press' }).press).toBe(1);
  });

  it('cycles never repeat one intent three times', () => {
    const r = makeRng(5);
    for (let i = 0; i < 200; i++) {
      const c = rollCycle(r);
      expect(c[0] === c[1] && c[1] === c[2]).toBe(false);
    }
  });
});

describe('odds widget math', () => {
  const c = {
    last: 'guard' as Intent,
    history: [] as Intent[],
    hurtLastTurn: false,
    composureFrac: 1,
    suspicion: 0,
  };

  it('with the full mask known it matches that mask', () => {
    const p = parseProfile('ESTP', 8);
    const avg = averagedIntent(knowledgeFromProfile(p), c);
    const truth = intentPolicy(p, { ...c, cycleNext: null });
    for (const i of INTENTS) expect(avg[i]).toBeCloseTo(truth[i], 9);
  });

  it('with nothing known it averages all 16 masks and sums to 1', () => {
    const avg = averagedIntent(knowledgeOf(newDossier()), c);
    expect(avg.press + avg.guard + avg.probe).toBeCloseTo(1, 9);
  });

  it('a tell moves the odds toward what it says, fully when confirmed', () => {
    const prior = { press: 1 / 3, guard: 1 / 3, probe: 1 / 3 };
    const post = withTell(prior, { says: 'press', confirmed: false }, 0.85);
    expect(post.press).toBeCloseTo(0.85, 6);
    const sure = withTell(prior, { says: 'guard', confirmed: true }, 0.6);
    expect(sure.guard).toBe(1);
    expect(withTell(prior, { says: null, confirmed: false }, 0.85)).toEqual(prior);
  });

  it('J cycle guess is the move from three turns ago', () => {
    expect(guessCycle(['press', 'guard'])).toBeNull();
    expect(guessCycle(['press', 'guard', 'probe', 'press'])).toBe('guard');
  });
});

describe('liar decision', () => {
  const base = { suspicion: 0, impossible: false, claimBase: 10, mult: 1, blocked: false };
  it('follows the formula and clamps', () => {
    expect(liarChance(parseProfile('ISTJ', 2), base)).toBeCloseTo(0.3 + 0.15 + 0.1 + 0.05);
    expect(liarChance(parseProfile('ENFP', 2), base)).toBeCloseTo(0.2);
    expect(liarChance(parseProfile('ENFP', 2), { ...base, claimBase: 50 })).toBeCloseTo(0.3);
    expect(liarChance(parseProfile('ISTJ', 1), { ...base, suspicion: 9 })).toBe(0.95);
    expect(liarChance(parseProfile('ENFP', 2), { ...base, impossible: true })).toBe(0.95);
    expect(liarChance(parseProfile('ENFP', 2), { ...base, blocked: true })).toBe(0);
  });
});
