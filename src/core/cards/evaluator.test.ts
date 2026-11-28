import { describe, expect, it } from 'vitest';
import { parseCards } from './playing';
import {
  FLUSH,
  FULL_HOUSE,
  HIGH_CARD,
  PAIR,
  QUADS,
  STRAIGHT,
  STRAIGHT_FLUSH,
  TRIPS,
  TWO_PAIR,
  describe as describeHand,
  describeCards,
  evaluate,
} from './evaluator';

const ev = (s: string) => evaluate(parseCards(s));

describe('evaluator categories', () => {
  it.each([
    ['As Kd 9c 7h 3s 2d 4c', HIGH_CARD],
    ['As Ad 9c 7h 3s 2d Jc', PAIR],
    ['As Ad 9c 9h 3s 2d Jc', TWO_PAIR],
    ['As Ad Ac 9h 3s 2d Jc', TRIPS],
    ['9s Td Jc Qh Ks 2d 2c', STRAIGHT],
    ['As 9s 7s 4s 2s Kd Qc', FLUSH],
    ['As Ad Ac 9h 9s 2d Jc', FULL_HOUSE],
    ['As Ad Ac Ah 9s 2d Jc', QUADS],
    ['5h 6h 7h 8h 9h Ad Ac', STRAIGHT_FLUSH],
  ])('%s', (cards, cat) => {
    expect(ev(cards).category).toBe(cat);
  });

  it('wheel straight A-2-3-4-5 plays to the five', () => {
    const v = ev('As 2d 3c 4h 5s Kd 9c');
    expect(v.category).toBe(STRAIGHT);
    expect(v.ranks[0]).toBe(5);
    expect(ev('6s 2d 3c 4h 5s Kd 9c').score).toBeGreaterThan(v.score);
  });

  it('steel wheel is a straight flush', () => {
    const v = ev('Ah 2h 3h 4h 5h Kd 9c');
    expect(v.category).toBe(STRAIGHT_FLUSH);
    expect(v.ranks[0]).toBe(5);
  });

  it('picks the best 5 of 7', () => {
    // board makes a straight, hole cards make a flush
    expect(ev('6s 7s 5s 6d 8s 9s Kc').category).toBe(STRAIGHT_FLUSH);
    expect(ev('2s 7s 5s 6d 8s 9s Kc').category).toBe(FLUSH);
    // two trips make a full house with the higher trips on top
    const fh = ev('Ks Kd Kc 9h 9s 9d 2c');
    expect(fh.category).toBe(FULL_HOUSE);
    expect(fh.ranks).toEqual([13, 9]);
    // three pairs: best two plus best kicker
    const tp = ev('As Ad Ks Kd 2c 2h 7s');
    expect(tp.ranks).toEqual([14, 13, 7]);
  });

  it('kickers decide pairs and high cards', () => {
    expect(ev('As Ad Kc 7h 3s 2d 4c').score).toBeGreaterThan(ev('Ac Ah Qc 7d 3h 2s 4d').score);
    expect(ev('As Kd 9c 7h 6s 2d 3c').score).toBeGreaterThan(ev('Ac Kh 9d 7c 3h 2s 5d').score);
    expect(ev('As Kd 9c 7h 5s').score).toBeGreaterThan(ev('Ac Kh 9d 7c 4h').score);
  });

  it('quads kicker counts', () => {
    expect(ev('9s 9d 9c 9h As 2d 3c').score).toBeGreaterThan(ev('9s 9d 9c 9h Ks 2d 3c').score);
  });

  it('ties are exact ties', () => {
    // both play the board
    const a = ev('2c 3d As Ks Qs Js Ts');
    const b = ev('4c 5d As Ks Qs Js Ts');
    expect(a.score).toBe(b.score);
    const c = ev('Ah Kd 9c 9h 5s 5d 2c');
    const d = ev('Ac Ks 9d 9s 5c 5h 3c');
    expect(c.score).toBe(d.score);
  });

  it('category order beats any kicker', () => {
    const order = [
      'As Kd 9c 7h 3s 2d 4c',
      '2s 2d 9c 7h 3s Jd 4c',
      '2s 2d 3c 3h 9s Jd 4c',
      '2s 2d 2c 9h 3s Jd 4c',
      'As 2d 3c 4h 5s Jd 9c',
      '2s 4s 6s 8s Ts Jd Ac',
      '2s 2d 2c 3h 3s Jd 4c',
      '2s 2d 2c 2h 3s Jd 4c',
      'As 2s 3s 4s 5s Jd 9c',
    ];
    for (let i = 1; i < order.length; i++) {
      expect(ev(order[i]).score).toBeGreaterThan(ev(order[i - 1]).score);
    }
  });

  it('describes hands in plain words', () => {
    expect(describeHand(ev('Js Jd Jc 7h 3s 2d 4c'))).toBe('Three Jacks');
    expect(describeHand(ev('Qs Qd 5c 5h 3s 2d 9c'))).toBe('Two pair, Queens and Fives');
    expect(describeCards(parseCards('Js Jd'))).toBe('Pair of Jacks');
    expect(describeCards(parseCards('Ks 7d'))).toBe('King high');
  });
});
