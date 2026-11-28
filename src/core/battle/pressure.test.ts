import { describe, expect, it } from 'vitest';
import { applyPressure, computePressure, temperamentSuit } from './pressure';
import { claimPressure, isImpossibleClaim, isTruthfulClaim, liarOutcome } from './claims';
import { FULL_HOUSE, PAIR, STRAIGHT, TRIPS } from '../cards/evaluator';
import { parseProfile } from '../sitters/profile';

const W = 3;
const C = 1;
const O = 2;

describe('pressure', () => {
  it('pair of jacks with insight 3 against SP: (10 + 20) x 3 x 1.5 = 135', () => {
    const p = computePressure({
      cards: [
        { rank: 11, suit: W },
        { rank: 11, suit: W },
        { rank: 5, suit: O },
      ],
      insight: 3,
      groupSuit: temperamentSuit(parseProfile('ESTP', 8)),
    });
    expect(p.base).toBe(10);
    expect(p.rankSum).toBe(20);
    expect(p.resonance).toBe(1.5);
    expect(p.total).toBe(135);
  });

  it('spec example: pair of 7s, insight 3, resonant = 108', () => {
    const p = computePressure({
      cards: [
        { rank: 7, suit: C },
        { rank: 7, suit: C },
      ],
      insight: 3,
      groupSuit: C,
    });
    expect(p.total).toBe(108);
  });

  it('resonance needs most scoring cards in the group suit', () => {
    const mixed = computePressure({
      cards: [
        { rank: 7, suit: C },
        { rank: 7, suit: W },
      ],
      insight: 1,
      groupSuit: C,
    });
    expect(mixed.resonance).toBe(1);
    const unknown = computePressure({
      cards: [
        { rank: 7, suit: C },
        { rank: 7, suit: C },
      ],
      insight: 1,
      groupSuit: null,
    });
    expect(unknown.resonance).toBe(1);
  });

  it('exposed cards score half their rank', () => {
    const p = computePressure({
      cards: [
        { rank: 9, suit: C, exposed: true },
        { rank: 9, suit: W },
      ],
      insight: 1,
      groupSuit: null,
    });
    expect(p.rankSum).toBe(4 + 9);
  });

  it('a multiplier (Raise) applies to the total', () => {
    const p = computePressure({
      cards: [{ rank: 14, suit: C }],
      insight: 2,
      groupSuit: null,
      mult: 2,
    });
    expect(p.total).toBe((5 + 11) * 2 * 2);
  });

  it('pressure hits guard first, then composure, and can ignore guard', () => {
    const d = { guard: 10, composure: 50 };
    expect(applyPressure(d, 25)).toEqual({ absorbed: 10, dealt: 15 });
    expect(d).toEqual({ guard: 0, composure: 35 });
    const e = { guard: 10, composure: 50 };
    applyPressure(e, 8, 6);
    expect(e).toEqual({ guard: 6, composure: 46 });
    const f = { guard: 0, composure: 5 };
    applyPressure(f, 40);
    expect(f.composure).toBe(0);
  });

  it('temperament suits', () => {
    expect(temperamentSuit(parseProfile('INTJ', 1))).toBe(0);
    expect(temperamentSuit(parseProfile('ENFP', 1))).toBe(1);
    expect(temperamentSuit(parseProfile('ISFJ', 1))).toBe(2);
    expect(temperamentSuit(parseProfile('ESTP', 1))).toBe(3);
  });
});

describe('claims', () => {
  it('accepted claims score base + 8 per card, times insight', () => {
    expect(claimPressure(FULL_HOUSE, 5, 2)).toBe((50 + 40) * 2);
    expect(claimPressure(PAIR, 2, 1)).toBe(10 + 16);
  });

  it('impossible claims need more cards than placed', () => {
    expect(isImpossibleClaim(FULL_HOUSE, 3)).toBe(true);
    expect(isImpossibleClaim(TRIPS, 3)).toBe(false);
    expect(isImpossibleClaim(STRAIGHT, 4)).toBe(true);
  });

  it('a claim is true when the real hand is at least the declared one', () => {
    const trips = [
      { rank: 9, suit: 0 },
      { rank: 9, suit: 1 },
      { rank: 9, suit: 2 },
    ];
    expect(isTruthfulClaim(trips, PAIR)).toBe(true);
    expect(isTruthfulClaim(trips, TRIPS)).toBe(true);
    expect(isTruthfulClaim(trips, FULL_HOUSE)).toBe(false);
  });

  it('liar outcomes: truth hurts them, a lie hurts you, doubling raises both', () => {
    expect(liarOutcome(true, false)).toEqual({
      jackStrain: 0,
      pressureMult: 2,
      exposeChallenger: true,
    });
    expect(liarOutcome(true, true).pressureMult).toBe(3);
    expect(liarOutcome(false, false).jackStrain).toBe(10);
    expect(liarOutcome(false, true).jackStrain).toBe(20);
  });
});
