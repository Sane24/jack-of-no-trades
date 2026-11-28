import { describe, expect, it } from 'vitest';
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
} from './evaluator';
import { type RankSuit, rankValue, readHand } from './hands';
import { parseCards, rankOf, suitOf } from './playing';

const rs = (codes: string): RankSuit[] =>
  parseCards(codes).map((c) => ({ rank: rankOf(c), suit: suitOf(c) }));

describe('hands of 1 to 5 cards', () => {
  it.each([
    ['7s', HIGH_CARD, 1],
    ['7s 2d', HIGH_CARD, 1],
    ['7s 7d', PAIR, 2],
    ['7s 7d Kc', PAIR, 2],
    ['7s 7d Kc Kd', TWO_PAIR, 4],
    ['7s 7d 7c', TRIPS, 3],
    ['7s 7d 7c 2h', TRIPS, 3],
    ['3s 4d 5c 6h 7s', STRAIGHT, 5],
    ['2h 7h 9h Jh Kh', FLUSH, 5],
    ['7s 7d 7c Kh Kd', FULL_HOUSE, 5],
    ['7s 7d 7c 7h', QUADS, 4],
    ['7s 7d 7c 7h 2c', QUADS, 4],
    ['5h 6h 7h 8h 9h', STRAIGHT_FLUSH, 5],
  ])('%s', (codes, category, scoring) => {
    const h = readHand(rs(codes));
    expect(h.category).toBe(category);
    expect(h.scoring.length).toBe(scoring);
  });

  it('A-2-3-4-5 is a straight', () => {
    expect(readHand(rs('As 2d 3c 4h 5s')).category).toBe(STRAIGHT);
  });

  it('four to a straight or flush is not one', () => {
    expect(readHand(rs('3s 4d 5c 6h')).category).toBe(HIGH_CARD);
    expect(readHand(rs('2h 7h 9h Jh')).category).toBe(HIGH_CARD);
  });

  it('kickers do not score', () => {
    const cards = rs('Jw Jc 5d'.replace('w', 's'));
    const h = readHand(cards);
    expect(h.category).toBe(PAIR);
    expect(h.scoring.sort()).toEqual([0, 1]);
    expect(h.label).toBe('Pair of Jacks');
  });

  it('high card scores only the top card', () => {
    const h = readHand(rs('3s Kd 9c'));
    expect(h.scoring).toEqual([1]);
  });

  it('picks the best hand among the committed cards', () => {
    expect(readHand(rs('7s 7d Kc Kd 7h')).category).toBe(FULL_HOUSE);
  });

  it('duplicate cards can make quads', () => {
    const dup = [
      { rank: 7, suit: 0 },
      { rank: 7, suit: 0 },
      { rank: 7, suit: 1 },
      { rank: 7, suit: 2 },
      { rank: 7, suit: 3 },
    ];
    expect(readHand(dup).category).toBe(QUADS);
  });

  it('rank values: faces are 10, aces 11', () => {
    expect(rankValue(2)).toBe(2);
    expect(rankValue(10)).toBe(10);
    expect(rankValue(11)).toBe(10);
    expect(rankValue(13)).toBe(10);
    expect(rankValue(14)).toBe(11);
  });
});
