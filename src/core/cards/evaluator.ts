import { type Card, rankPlural, rankWord } from './playing';

export const HIGH_CARD = 0;
export const PAIR = 1;
export const TWO_PAIR = 2;
export const TRIPS = 3;
export const STRAIGHT = 4;
export const FLUSH = 5;
export const FULL_HOUSE = 6;
export const QUADS = 7;
export const STRAIGHT_FLUSH = 8;
export type Category = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const CATEGORY_NAMES = [
  'High card',
  'Pair',
  'Two pair',
  'Trips',
  'Straight',
  'Flush',
  'Full house',
  'Quads',
  'Straight flush',
] as const;

export interface HandValue {
  category: Category;
  // ranks that decide the hand, most important first (up to 5)
  ranks: number[];
  // single comparable number: higher wins, equal ties
  score: number;
}

const rankCount = new Int8Array(15);
const suitCount = new Int8Array(4);
const suitMask = new Int32Array(4);

function straightHigh(mask: number): number {
  let m = mask;
  if (m & (1 << 14)) m |= 1 << 1; // ace plays low
  for (let high = 14; high >= 5; high--) {
    const run = 0b11111 << (high - 4);
    if ((m & run) === run) return high;
  }
  return 0;
}

function topRanks(mask: number, n: number): number[] {
  const out: number[] = [];
  for (let r = 14; r >= 2 && out.length < n; r--) if (mask & (1 << r)) out.push(r);
  return out;
}

function makeValue(category: Category, ranks: number[]): HandValue {
  let score = category;
  for (let i = 0; i < 5; i++) score = score * 16 + (ranks[i] ?? 0);
  return { category, ranks, score };
}

// best 5-card hand from 5 to 7 cards
export function evaluate(cards: readonly Card[]): HandValue {
  rankCount.fill(0);
  suitCount.fill(0);
  suitMask.fill(0);
  let rankMask = 0;
  for (const c of cards) {
    const r = (c >> 2) + 2;
    const s = c & 3;
    rankCount[r]++;
    suitCount[s]++;
    suitMask[s] |= 1 << r;
    rankMask |= 1 << r;
  }

  let flushSuit = -1;
  for (let s = 0; s < 4; s++) if (suitCount[s] >= 5) flushSuit = s;

  if (flushSuit >= 0) {
    const sf = straightHigh(suitMask[flushSuit]);
    if (sf) return makeValue(STRAIGHT_FLUSH, [sf]);
  }

  const quads: number[] = [];
  const trips: number[] = [];
  const pairs: number[] = [];
  for (let r = 14; r >= 2; r--) {
    const n = rankCount[r];
    // duplicate cards can push a count past 4; treat extras as the same group
    if (n >= 4) quads.push(r);
    else if (n === 3) trips.push(r);
    else if (n === 2) pairs.push(r);
  }

  if (quads.length) {
    const q = quads[0];
    return makeValue(QUADS, [q, topRanks(rankMask & ~(1 << q), 1)[0]]);
  }

  if (trips.length && (trips.length > 1 || pairs.length)) {
    const t = trips[0];
    const p = Math.max(trips[1] ?? 0, pairs[0] ?? 0);
    return makeValue(FULL_HOUSE, [t, p]);
  }

  if (flushSuit >= 0) return makeValue(FLUSH, topRanks(suitMask[flushSuit], 5));

  const st = straightHigh(rankMask);
  if (st) return makeValue(STRAIGHT, [st]);

  if (trips.length) {
    const t = trips[0];
    return makeValue(TRIPS, [t, ...topRanks(rankMask & ~(1 << t), 2)]);
  }

  if (pairs.length >= 2) {
    const [a, b] = pairs;
    return makeValue(TWO_PAIR, [a, b, topRanks(rankMask & ~(1 << a) & ~(1 << b), 1)[0]]);
  }

  if (pairs.length === 1) {
    const p = pairs[0];
    return makeValue(PAIR, [p, ...topRanks(rankMask & ~(1 << p), 3)]);
  }

  return makeValue(HIGH_CARD, topRanks(rankMask, 5));
}

// plain words for the HUD, e.g. "Three Jacks"
export function describe(v: HandValue): string {
  const [a, b] = v.ranks;
  switch (v.category) {
    case HIGH_CARD:
      return `${rankWord(a)} high`;
    case PAIR:
      return `Pair of ${rankPlural(a)}`;
    case TWO_PAIR:
      return `Two pair, ${rankPlural(a)} and ${rankPlural(b)}`;
    case TRIPS:
      return `Three ${rankPlural(a)}`;
    case STRAIGHT:
      return a === 14 ? 'Straight to the Ace' : `Straight to the ${rankWord(a)}`;
    case FLUSH:
      return `Flush, ${rankWord(a)} high`;
    case FULL_HOUSE:
      return `Full house, ${rankPlural(a)} over ${rankPlural(b)}`;
    case QUADS:
      return `Four ${rankPlural(a)}`;
    case STRAIGHT_FLUSH:
      return a === 14 ? 'Royal flush' : 'Straight flush';
  }
}

// works for 2 to 7 cards (preflop: pair or high card)
export function describeCards(cards: readonly Card[]): string {
  if (cards.length >= 5) return describe(evaluate(cards));
  const ranks = cards.map((c) => (c >> 2) + 2).sort((x, y) => y - x);
  for (let i = 0; i < ranks.length - 1; i++) {
    if (ranks[i] === ranks[i + 1]) return `Pair of ${rankPlural(ranks[i])}`;
  }
  return ranks.length ? `${rankWord(ranks[0])} high` : '';
}
