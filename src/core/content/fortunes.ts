// The Cartomancer's reading: Past is a buff for the next battle, Present a twist,
// Future always shows the boss. Cards are Major Arcana (never II, the boss's card).

import type { BattleMods } from '../battle/types';

export interface Fortune {
  id: string;
  card: string; // public/tarot/<card>.jpg
  numeral: string;
  name: string;
  slot: 'past' | 'present';
  line: string; // what the card says about Jack
  effect: string; // what it does, in plain words
  mods: Partial<BattleMods>;
}

export const FORTUNES: readonly Fortune[] = [
  {
    id: 'hanged',
    card: 'm12',
    numeral: 'XII',
    name: 'The Hanged Man',
    slot: 'past',
    line: 'You waited when you should have pushed.',
    effect: 'Next battle: your first Read card is free.',
    mods: { freeRead: true },
  },
  {
    id: 'chariot',
    card: 'm07',
    numeral: 'VII',
    name: 'The Chariot',
    slot: 'past',
    line: 'You came in at a run and never sat down.',
    effect: 'Next battle: +1 Nerve on turn 1.',
    mods: { nerveTurn1: 1 },
  },
  {
    id: 'hermit',
    card: 'm09',
    numeral: 'IX',
    name: 'The Hermit',
    slot: 'past',
    line: 'You listened from the doorway first.',
    effect: 'Next battle: one letter of each sitter starts revealed.',
    mods: { revealEach: 1 },
  },
  {
    id: 'sun',
    card: 'm19',
    numeral: 'XIX',
    name: 'The Sun',
    slot: 'past',
    line: 'Someone was glad to see you once.',
    effect: 'Next battle: start at Insight 3.',
    mods: { insightStart: 3 },
  },
  {
    id: 'wheel',
    card: 'm10',
    numeral: 'X',
    name: 'Wheel of Fortune',
    slot: 'present',
    line: 'Luck turns at the next table.',
    effect: 'Next battle: draw 2 extra cards on turn 1. Sitters press 2 harder.',
    mods: { drawTurn1: 2, foePress: 2 },
  },
  {
    id: 'strength',
    card: 'm08',
    numeral: 'VIII',
    name: 'Strength',
    slot: 'present',
    line: 'Someone there is stronger than they look.',
    effect: 'Next battle: your Hands deal 25% more. Sitters start with 10 Guard.',
    mods: { handMult: 1.25, foeGuardStart: 10 },
  },
  {
    id: 'temperance',
    card: 'm14',
    numeral: 'XIV',
    name: 'Temperance',
    slot: 'present',
    line: 'Nobody at the next table says much.',
    effect: 'Next battle: half the trait tells, but every intent tell is honest.',
    mods: { tellMult: 0.5, honestTells: true },
  },
  {
    id: 'tower',
    card: 'm16',
    numeral: 'XVI',
    name: 'The Tower',
    slot: 'present',
    line: 'Something gives way when you lean on it.',
    effect: 'Next battle: right calls give +1 Insight more. Wrong calls cost 1 more.',
    mods: { rightBonus: 1, wrongExtra: 1 },
  },
];

export function fortune(id: string): Fortune {
  const f = FORTUNES.find((x) => x.id === id);
  if (!f) throw new Error(`unknown fortune ${id}`);
  return f;
}

// cards the Future can be drawn from (not II, and not the reading's own cards)
export const FUTURE_CARDS = ['m04', 'm05', 'm06', 'm11', 'm13', 'm15', 'm18', 'm20', 'm21'];

export const FUTURE_LINE = 'Someone at the end shows you nothing.';

// one hint about Solenne's core (Envy, IV)
export const BOSS_HINTS: readonly string[] = [
  'She counts the chips in front of other people more than her own.',
  'She praises a good hand, and her smile goes thin.',
  'She asks who taught you to read, and does not like the answer.',
];
