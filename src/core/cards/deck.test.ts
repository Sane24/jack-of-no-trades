import { describe, expect, it } from 'vitest';
import { CARD_DEFS, STARTER_DECK } from '../content/cards';
import { makeRng } from '../rng';
import { addToHand, castFromHand, discardHand, drawCards, makePiles, playFromHand } from './deck';

describe('deck', () => {
  it('starter deck is 12 dual-use cards with a pair available', () => {
    expect(STARTER_DECK.length).toBe(12);
    for (const c of STARTER_DECK) {
      expect(CARD_DEFS[c.def]).toBeTruthy();
      expect(c.rank).toBeGreaterThanOrEqual(2);
      expect(c.rank).toBeLessThanOrEqual(14);
    }
    const ranks = STARTER_DECK.map((c) => c.rank);
    expect(new Set(ranks).size).toBeLessThan(ranks.length);
  });

  it('draws, respects the hand limit, and reshuffles the discard', () => {
    const r = makeRng(1);
    const { piles } = makePiles(STARTER_DECK, r);
    expect(drawCards(piles, 5, 10, r).length).toBe(5);
    expect(piles.draw.length).toBe(7);
    drawCards(piles, 5, 10, r);
    expect(piles.hand.length).toBe(10);
    expect(drawCards(piles, 5, 10, r).length).toBe(0);
    discardHand(piles);
    expect(piles.discard.length).toBe(10);
    drawCards(piles, 5, 10, r);
    expect(piles.hand.length).toBe(5);
    expect(piles.draw.length + piles.discard.length + piles.hand.length).toBe(12);
  });

  it('cast and commit both send a card to the discard', () => {
    const r = makeRng(2);
    const { piles } = makePiles(STARTER_DECK, r);
    drawCards(piles, 5, 10, r);
    const [a, b, c] = piles.hand;
    castFromHand(piles, a.uid);
    playFromHand(piles, [b.uid, c.uid]);
    expect(piles.hand.length).toBe(2);
    expect(piles.discard.map((x) => x.uid).sort()).toEqual([a.uid, b.uid, c.uid].sort());
  });

  it('gift cards are one-time: they leave play when used or discarded', () => {
    const r = makeRng(3);
    const { piles } = makePiles(STARTER_DECK, r);
    const gift = { def: 'cupOfTea', rank: 2, suit: 1, uid: 999, gift: 'penhallow' };
    expect(addToHand(piles, gift, 10)).toBe(true);
    const left = discardHand(piles);
    expect(left.some((x) => x.gift)).toBe(true);
    expect(piles.exhaust.map((x) => x.uid)).toEqual([999]);
    expect(piles.discard.some((x) => x.uid === 999)).toBe(false);
  });

  it('echo cards are marked in their definition', () => {
    expect(CARD_DEFS.echoOfTheFool.echo).toBe(true);
    expect(CARD_DEFS.needle.echo).toBeFalsy();
  });

  it('hand limit blocks extra cards', () => {
    const r = makeRng(4);
    const { piles } = makePiles(STARTER_DECK, r);
    drawCards(piles, 10, 10, r);
    expect(addToHand(piles, { def: 'cupOfTea', rank: 2, suit: 1, uid: 500 }, 10)).toBe(false);
  });
});
