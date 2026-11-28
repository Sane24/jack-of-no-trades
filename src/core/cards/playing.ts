import { type Rng, shuffle } from '../rng';

// A card is an int 0..51: rank = floor(c / 4) + 2 (2..14), suit = c % 4.
export type Card = number;

export const SWORDS = 0; // spades
export const CUPS = 1; // hearts
export const COINS = 2; // diamonds
export const WANDS = 3; // clubs
export type Suit = 0 | 1 | 2 | 3;

export const SUIT_NAMES = ['Swords', 'Cups', 'Coins', 'Wands'] as const;
export const SUIT_TEMPERAMENT = ['NT', 'NF', 'SJ', 'SP'] as const;
export const SUIT_COLORS = ['#8FA8C8', '#C97B84', '#C9A24E', '#D98A4A'] as const;

const RANK_LABELS = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_WORDS = [
  '',
  'Ace',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Jack',
  'Queen',
  'King',
  'Ace',
];
const RANK_PLURALS = [
  '',
  'Aces',
  'Twos',
  'Threes',
  'Fours',
  'Fives',
  'Sixes',
  'Sevens',
  'Eights',
  'Nines',
  'Tens',
  'Jacks',
  'Queens',
  'Kings',
  'Aces',
];

export function makeCard(rank: number, suit: number): Card {
  return (rank - 2) * 4 + suit;
}

export function rankOf(c: Card): number {
  return (c >> 2) + 2;
}

export function suitOf(c: Card): Suit {
  return (c & 3) as Suit;
}

export function rankLabel(rank: number): string {
  return RANK_LABELS[rank];
}

export function rankWord(rank: number): string {
  return RANK_WORDS[rank];
}

export function rankPlural(rank: number): string {
  return RANK_PLURALS[rank];
}

export function cardName(c: Card): string {
  return `${RANK_WORDS[rankOf(c)]} of ${SUIT_NAMES[suitOf(c)]}`;
}

export function fullDeck(): Card[] {
  return Array.from({ length: 52 }, (_, i) => i);
}

export function shuffledDeck(r: Rng): Card[] {
  return shuffle(r, fullDeck());
}

// test helper: "As" "Td" "7c" "Qh" (s=Swords, h=Cups, d=Coins, c=Wands)
export function parseCard(code: string): Card {
  const rc = code.slice(0, -1).toUpperCase();
  const sc = code.slice(-1).toLowerCase();
  const rank =
    rc === 'A'
      ? 14
      : rc === 'K'
        ? 13
        : rc === 'Q'
          ? 12
          : rc === 'J'
            ? 11
            : rc === 'T'
              ? 10
              : Number(rc);
  const suit = { s: SWORDS, h: CUPS, d: COINS, c: WANDS }[sc];
  if (!(rank >= 2 && rank <= 14) || suit === undefined) throw new Error(`bad card ${code}`);
  return makeCard(rank, suit);
}

export function parseCards(codes: string): Card[] {
  return codes.trim().split(/\s+/).filter(Boolean).map(parseCard);
}
