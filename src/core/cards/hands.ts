import { BALANCE } from '../content/balance';
import {
  CATEGORY_NAMES,
  type Category,
  FLUSH,
  FULL_HOUSE,
  HIGH_CARD,
  PAIR,
  QUADS,
  STRAIGHT,
  STRAIGHT_FLUSH,
  TRIPS,
  TWO_PAIR,
  describe,
  evaluate,
} from './evaluator';
import { makeCard, rankPlural, rankWord } from './playing';

export interface RankSuit {
  rank: number;
  suit: number;
}

export interface HandRead {
  category: Category;
  label: string; // "Pair of Jacks"
  scoring: number[]; // indexes into the input of the cards that score
}

// cards a hand needs at minimum (used for impossible claims)
export const CARDS_NEEDED: readonly number[] = [1, 2, 4, 3, 5, 5, 5, 4, 5];

export function rankValue(rank: number): number {
  if (rank === 14) return BALANCE.hands.aceValue;
  if (rank >= 11) return BALANCE.hands.faceValue;
  return rank;
}

export function handBase(category: number): number {
  return BALANCE.hands.base[category];
}

// best poker hand among 1 to 5 cards, and which of them score
export function readHand(cards: readonly RankSuit[]): HandRead {
  if (cards.length === 0) return { category: HIGH_CARD, label: 'Nothing', scoring: [] };
  const v = evaluate(cards.map((c) => makeCard(c.rank, c.suit)));
  const idx = cards.map((_, i) => i);
  const ofRank = (r: number) => idx.filter((i) => cards[i].rank === r);
  let scoring: number[];
  switch (v.category) {
    case STRAIGHT_FLUSH:
    case FLUSH:
    case STRAIGHT:
    case FULL_HOUSE:
      scoring = idx;
      break;
    case QUADS:
      scoring = ofRank(v.ranks[0]).slice(0, 4);
      break;
    case TRIPS:
      scoring = ofRank(v.ranks[0]).slice(0, 3);
      break;
    case TWO_PAIR:
      scoring = [...ofRank(v.ranks[0]).slice(0, 2), ...ofRank(v.ranks[1]).slice(0, 2)];
      break;
    case PAIR:
      scoring = ofRank(v.ranks[0]).slice(0, 2);
      break;
    default: {
      const top = v.ranks[0];
      scoring = [idx.find((i) => cards[i].rank === top)!];
    }
  }
  return { category: v.category, label: labelFor(v.category, v.ranks), scoring };
}

function labelFor(category: Category, ranks: number[]): string {
  if (category === HIGH_CARD) return `${rankWord(ranks[0])} high`;
  if (category === PAIR) return `Pair of ${rankPlural(ranks[0])}`;
  if (category === TRIPS) return `Three ${rankPlural(ranks[0])}`;
  if (category === QUADS) return `Four ${rankPlural(ranks[0])}`;
  return describe({ category, ranks, score: 0 });
}

export function categoryName(category: number): string {
  return CATEGORY_NAMES[category];
}
