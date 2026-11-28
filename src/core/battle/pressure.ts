import { BALANCE } from '../content/balance';
import { type RankSuit, handBase, rankValue, readHand } from '../cards/hands';
import type { Category } from '../cards/evaluator';
import type { Profile } from '../sitters/profile';

// the suit that speaks to a temperament: NT Swords, NF Cups, SJ Coins, SP Wands
export function temperamentSuit(p: Pick<Profile, 'sn' | 'tf' | 'jp'>): number {
  if (p.sn === 'N') return p.tf === 'T' ? 0 : 1;
  return p.jp === 'J' ? 2 : 3;
}

export const GROUP_NAMES = ['NT', 'NF', 'SJ', 'SP'] as const;

export interface ScoringCard extends RankSuit {
  exposed?: boolean;
}

export interface PressureInput {
  cards: readonly ScoringCard[];
  insight: number;
  groupSuit: number | null; // target's temperament suit, or null to leave Resonance out
  mult?: number; // Raise and similar
}

export interface PressureCalc {
  category: Category;
  label: string;
  scoring: number[];
  base: number;
  rankSum: number;
  insight: number;
  resonance: number;
  mult: number;
  total: number;
}

export function cardRankScore(c: ScoringCard): number {
  const v = rankValue(c.rank);
  return c.exposed ? Math.floor(v * BALANCE.hands.exposedRankFactor) : v;
}

// Pressure = (base + sum of scoring ranks) x Insight x Resonance
export function computePressure(input: PressureInput): PressureCalc {
  const hand = readHand(input.cards);
  const base = input.cards.length ? handBase(hand.category) : 0;
  const rankSum = hand.scoring.reduce((a, i) => a + cardRankScore(input.cards[i]), 0);
  let resonance = 1;
  if (input.groupSuit !== null && hand.scoring.length) {
    const match = hand.scoring.filter((i) => input.cards[i].suit === input.groupSuit).length;
    if (match > hand.scoring.length / 2) resonance = BALANCE.hands.resonance;
  }
  const mult = input.mult ?? 1;
  const total = Math.round((base + rankSum) * input.insight * resonance * mult);
  return {
    category: hand.category,
    label: hand.label,
    scoring: hand.scoring,
    base,
    rankSum,
    insight: input.insight,
    resonance,
    mult,
    total,
  };
}

export interface Defender {
  guard: number;
  composure: number;
}

// Pressure hits Guard first (minus any Guard it ignores), then Composure
export function applyPressure(
  d: Defender,
  amount: number,
  ignoreGuard = 0,
): { absorbed: number; dealt: number } {
  const usable = Math.max(0, d.guard - ignoreGuard);
  const absorbed = Math.min(usable, amount);
  d.guard -= absorbed;
  const dealt = amount - absorbed;
  d.composure = Math.max(0, d.composure - dealt);
  return { absorbed, dealt };
}
