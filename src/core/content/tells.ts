import type { Intent } from './balance';
import type { Letter } from '../sitters/profile';

// Generic lines that fit anyone. "their/they" are swapped for the sitter's pronoun in the UI.

export const INTENT_TELLS: Record<Intent, readonly string[]> = {
  press: [
    'leans in across the table',
    'taps a chip, impatient',
    'smiles a little too wide',
    'pushes their chair closer',
    'stops pretending to be polite',
  ],
  guard: [
    'stacks chips into a little wall',
    'folds their arms',
    'sits back in the chair',
    'pulls their cards in close',
    'goes quiet and careful',
  ],
  probe: [
    'watches your hands, not your face',
    "asks a question that isn't small talk",
    'goes very still',
    'tilts their head, studying you',
    'lets a silence hang to see what you do',
  ],
};

export const TRAIT_TELLS: Record<Letter, readonly string[]> = {
  E: ['talks through the whole turn', 'laughs at their own joke', 'asks how your night is going'],
  I: ["hasn't said a word", 'keeps their eyes on the cards', 'answers with a nod'],
  S: [
    'stacks chips in neat towers by color',
    'says the exact numbers out loud',
    "notices the dealer's hands",
  ],
  N: ['stares past the table', 'says the cards feel lucky tonight', 'turns the hand into a story'],
  T: ['counts under their breath', 'checks the math before acting', 'shrugs off a bad loss'],
  F: ['apologizes before acting', 'winces when someone else loses', 'compliments your play'],
  J: ["acts the instant it's their turn", 'does the same thing, same way', 'checks a pocket watch'],
  P: ['changes their mind halfway', 'doodles on a napkin', 'does something odd and uneven'],
};

export const VICE_HINTS: readonly string[] = [
  '',
  'glares at a misdeal',
  'offers you a cup of tea',
  'fixes their hair in the window',
  'watches whoever is winning',
  'counts their chips twice',
  'flinches at a sudden noise',
  'orders another round, then another',
  'slams a chip down hard',
  'asks if we can just call it a draw',
];

export const VICE_MOVES: readonly { name: string; text: string }[] = [
  { name: '', text: '' },
  { name: 'Lash out', text: 'Strain twice their PRESS. Drops all Guard.' },
  { name: 'Prove it', text: 'PRESS every turn. Takes +50% Pressure.' },
  { name: 'Save face', text: 'Their tells lie this turn.' },
  { name: 'Covet', text: 'Steals 2 Insight.' },
  { name: 'Hoard', text: 'GUARD twice over every turn. Never PRESS.' },
  { name: 'Panic', text: 'GUARD, and lose 5% Composure each turn.' },
  { name: 'Binge', text: 'A random move at double value.' },
  { name: 'Escalate', text: 'PRESS twice over. Takes +25% Pressure.' },
  { name: 'Shut down', text: 'Skips every other turn.' },
];

export const VICE_TRIGGERS: readonly string[] = [
  '',
  'You get caught lying, or play a Trick on them.',
  'You let their gift card go to the discard.',
  'A Hand breaks their Guard.',
  'You gain 3 or more Insight in one turn.',
  'They lose all their Guard.',
  'You deal 50 or more Pressure in one Hand.',
  'You play no Hand for 2 turns.',
  'You counter their PRESS.',
  'You cast 3 or more abilities in one turn.',
];

export const INTENT_WORD: Record<Intent, string> = {
  press: 'PRESS',
  guard: 'GUARD',
  probe: 'PROBE',
};
