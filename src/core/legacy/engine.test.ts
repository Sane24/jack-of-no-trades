import { describe, expect, it } from 'vitest';
import { type Card, parseCards, shuffledDeck } from '../cards/playing';
import { type Rng, chance, int, makeRng, pick } from '../rng';
import {
  type Hand,
  act,
  computePots,
  endRound,
  legal,
  newHand,
  pot,
  settle,
  totalChips,
} from './engine';

// builds a deck so that pop() deals the given cards in order
function stacked(order: string): Card[] {
  const first = parseCards(order);
  const rest = shuffledDeck(makeRng(77)).filter((c) => !first.includes(c));
  return [...rest, ...first.reverse()];
}

function seats(...stacks: number[]) {
  return stacks.map((stack, i) => ({ id: `p${i}`, stack }));
}

describe('blinds and order', () => {
  it('heads up: button posts small blind and acts first preflop, last after', () => {
    const h = newHand(seats(1000, 1000), 0, 10, 20, shuffledDeck(makeRng(1)));
    expect(h.seats[0].bet).toBe(10);
    expect(h.seats[1].bet).toBe(20);
    expect(h.toAct).toBe(0);
    act(h, { kind: 'call' });
    expect(h.toAct).toBe(1); // big blind option
    act(h, { kind: 'check' });
    expect(h.toAct).toBe(-1);
    expect(endRound(h)).toBe('next');
    expect(h.board.length).toBe(3);
    expect(h.toAct).toBe(1);
  });

  it('three handed: UTG first preflop, small blind first after', () => {
    const h = newHand(seats(1000, 1000, 1000), 0, 10, 20, shuffledDeck(makeRng(2)));
    expect(h.sbSeat).toBe(1);
    expect(h.bbSeat).toBe(2);
    expect(h.toAct).toBe(0);
    act(h, { kind: 'call' });
    act(h, { kind: 'call' });
    act(h, { kind: 'check' });
    endRound(h);
    expect(h.toAct).toBe(1);
  });
});

describe('raises', () => {
  it('min-raise is the last raise size', () => {
    const h = newHand(seats(1000, 1000, 1000), 0, 10, 20, shuffledDeck(makeRng(3)));
    expect(legal(h, 0).minTo).toBe(40);
    act(h, { kind: 'raise', to: 70 }); // raise by 50
    expect(legal(h, 1).minTo).toBe(120);
    act(h, { kind: 'raise', to: 50 }); // too small, clamped up
    expect(h.seats[1].bet).toBe(120);
  });

  it('all-in for less does not reopen betting for players who already acted', () => {
    const h = newHand(seats(1000, 130, 1000), 0, 10, 20, shuffledDeck(makeRng(4)));
    act(h, { kind: 'raise', to: 100 }); // p0 raises by 80
    act(h, { kind: 'raise', to: 130 }); // p1 shoves 130: only +30, not a full raise
    expect(h.minRaise).toBe(80);
    act(h, { kind: 'call' }); // p2 calls 130
    expect(h.toAct).toBe(0);
    const lg = legal(h, 0);
    expect(lg.canRaise).toBe(false);
    expect(lg.toCall).toBe(30);
  });

  it('a full raise reopens betting', () => {
    const h = newHand(seats(1000, 1000, 1000), 0, 10, 20, shuffledDeck(makeRng(5)));
    act(h, { kind: 'call' }); // p0 limps
    act(h, { kind: 'raise', to: 60 }); // p1 raises
    act(h, { kind: 'call' });
    expect(h.toAct).toBe(0);
    expect(legal(h, 0).canRaise).toBe(true);
  });

  it('cannot raise when everyone else is all-in', () => {
    const h = newHand(seats(1000, 50), 0, 10, 20, shuffledDeck(makeRng(6)));
    act(h, { kind: 'raise', to: 200 });
    act(h, { kind: 'call' }); // p1 all in for 50
    expect(h.toAct).toBe(-1);
  });
});

describe('pots', () => {
  it('builds side pots for three all-ins', () => {
    const h = newHand(seats(100, 300, 600, 1000), 0, 10, 20, shuffledDeck(makeRng(7)));
    // order: p3 utg? sb=1, bb=2, first = 3
    act(h, { kind: 'raise', to: 1000 }); // p3 shoves 1000
    act(h, { kind: 'call' }); // p0 all-in 100
    act(h, { kind: 'call' }); // p1 all-in 300
    act(h, { kind: 'call' }); // p2 all-in 600
    const pots = computePots(h.seats);
    expect(pots.map((p) => p.amount)).toEqual([400, 600, 600, 400]);
    expect(pots[0].eligible).toEqual([0, 1, 2, 3]);
    expect(pots[3].eligible).toEqual([3]);
    expect(pots.reduce((a, p) => a + p.amount, 0)).toBe(pot(h));
  });

  it('short stack wins only the main pot', () => {
    // p0 gets aces, everyone else junk; board dry
    const deck = stacked('2c 3d As 4h 5c Ah 7c 8d 9h Kd Qc');
    const h = newHand(seats(100, 500, 500), 0, 10, 20, deck);
    // deal order from sb (p1): p1, p2, p0, p1, p2, p0
    expect(h.seats[0].hole.length).toBe(2);
    act(h, { kind: 'raise', to: 100 }); // p0 all-in
    act(h, { kind: 'raise', to: 500 }); // p1 all-in
    act(h, { kind: 'call' }); // p2 all-in
    expect(endRound(h)).toBe('showdown');
    const before = totalChips(h);
    const res = settle(h);
    expect(totalChips(h)).toBe(before);
    expect(res.pots[0].amount).toBe(300);
    expect(res.won[0]).toBe(300);
    expect(res.won[1]).toBe(400);
    expect(res.won[2]).toBe(400);
  });

  it('splits a tied pot and gives the odd chip left of the button', () => {
    // both play a royal on board
    const deck = stacked('2c 3d 4h 5c 6d 7h As Ks Qs Js Ts');
    const h = newHand(seats(1000, 1000, 1000), 0, 10, 20, deck);
    act(h, { kind: 'fold' }); // p0 folds
    act(h, { kind: 'raise', to: 41 }); // p1 makes an odd total
    act(h, { kind: 'call' }); // p2 calls
    endRound(h);
    while (h.street !== 'river' || h.toAct !== -1) {
      if (h.toAct === -1) endRound(h);
      else act(h, { kind: 'check' });
    }
    const res = settle(h);
    expect(res.pots[0].winners.length).toBe(2);
    expect(res.won[1] + res.won[2]).toBe(82);
    expect(res.won[1]).toBe(41);
    expect(res.won[2]).toBe(41);
  });

  it('uncontested pot goes to the last player', () => {
    const h = newHand(seats(1000, 1000, 1000), 0, 10, 20, shuffledDeck(makeRng(8)));
    act(h, { kind: 'raise', to: 60 });
    act(h, { kind: 'fold' });
    act(h, { kind: 'fold' });
    expect(endRound(h)).toBe('uncontested');
    const res = settle(h);
    expect(res.won[0]).toBe(90);
    expect(h.seats[0].stack).toBe(1030);
  });
});

function randomMove(h: Hand, r: Rng) {
  const lg = legal(h, h.toAct);
  const opts: string[] = [];
  if (lg.canFold) opts.push('fold');
  if (lg.canCheck) opts.push('check', 'check');
  if (lg.canCall) opts.push('call', 'call', 'call');
  if (lg.canRaise) opts.push('raise');
  const k = pick(r, opts);
  if (k === 'raise') {
    const to = chance(r, 0.15) ? lg.maxTo : lg.minTo + int(r, Math.max(1, lg.maxTo - lg.minTo + 1));
    return { kind: 'raise' as const, to };
  }
  return { kind: k as 'fold' | 'check' | 'call' };
}

describe('random bots', () => {
  it('10,000 hands: no errors and chips are conserved', () => {
    const r = makeRng(2024);
    let stacks = [1000, 1000, 1000, 1000];
    let button = 0;
    let hands = 0;
    let tables = 0;
    while (hands < 10000) {
      const n = 2 + int(r, 3);
      if (stacks.filter((s) => s > 0).length < 2) {
        stacks = Array.from({ length: n }, () => 200 + int(r, 1800));
        button = 0;
        tables++;
      }
      const total = stacks.reduce((a, b) => a + b, 0);
      while (stacks[button] <= 0) button = (button + 1) % stacks.length;
      const h = newHand(
        stacks.map((stack, i) => ({ id: `p${i}`, stack })),
        button,
        10,
        20,
        shuffledDeck(r),
      );
      let end: 'uncontested' | 'showdown' | 'next' = 'next';
      let guard = 0;
      while (end === 'next') {
        while (h.toAct !== -1) {
          act(h, randomMove(h, r));
          expect(totalChips(h)).toBe(total);
          if (++guard > 500) throw new Error('betting never ended');
        }
        end = endRound(h);
      }
      settle(h);
      stacks = h.seats.map((s) => s.stack);
      expect(stacks.reduce((a, b) => a + b, 0)).toBe(total);
      for (const s of stacks) expect(s).toBeGreaterThanOrEqual(0);
      button = (button + 1) % stacks.length;
      hands++;
    }
    expect(tables).toBeGreaterThan(0);
  });
});
