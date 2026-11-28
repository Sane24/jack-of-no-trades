import type { Letter } from '../sitters/profile';

// generic trait tells; {they} lines are written to fit anyone
export const TRAIT_TELLS: Record<Letter, readonly string[]> = {
  E: [
    'talks through the whole hand',
    'laughs at their own joke',
    'asks how your night is going',
    'narrates every card as it lands',
  ],
  I: [
    "hasn't said a word in three hands",
    'keeps their eyes on their own cards',
    'answers with a nod',
    'sits very still between bets',
  ],
  S: [
    'stacks chips in neat towers by color',
    'says the exact pot size out loud',
    "watches the dealer's hands, not faces",
    'checks their cards a second time',
  ],
  N: [
    'stares past the table',
    'says the cards feel lucky tonight',
    'builds a story out of the flop',
    'talks about a hand from years ago',
  ],
  T: [
    'counts outs under their breath',
    'checks the pot before acting',
    'shrugs off a bad beat',
    'asks how many chips you have left',
  ],
  F: [
    'apologizes before betting',
    'winces when someone else loses',
    'compliments your play',
    'thanks the dealer for every card',
  ],
  J: [
    'acts the instant it is their turn',
    'bets the same size every time',
    'checks a pocket watch',
    'squares the cards before folding',
  ],
  P: [
    'changes their mind mid-bet',
    'doodles on a napkin between hands',
    'bets odd, uneven amounts',
    'wanders off topic mid-hand',
  ],
};

export const VICE_HINTS: readonly string[] = [
  '',
  'glares at the dealer over a misdeal',
  'offers you a cup of tea',
  'fixes their hair in the window',
  'watches the biggest stack all night',
  'counts their chips twice',
  'flinches when someone shoves',
  'orders another round, then another',
  'slams chips down hard',
  'asks if we can just check it down',
];

// what a tilted sitter looks like, one line per vice
export const TILT_LINES: readonly string[] = [
  '',
  'is seething and wants your chips',
  'will call anything to prove a point',
  'is putting on a show',
  'cannot stand someone else winning',
  'will not let go of a single chip',
  'is rattled and ready to run',
  'has to see every card',
  'is betting like there is no tomorrow',
  'just wants it to be over',
];

// what sets each Vice off, and what it does once tilted (dossier copy)
export const VICE_TRIGGERS: readonly string[] = [
  '',
  'Tilts when anyone at the table is called a liar. Then raises you hard.',
  'Tilts when you beat them at showdown. Then calls nearly everything.',
  'Tilts when they lose a showdown. Then bluff-raises to save face.',
  'Tilts when someone else wins a big pot. Then raises to catch up.',
  'Tilts once a third of their stack is in. Then never folds.',
  'Tilts facing a pot-sized bet or a shove. Then folds to almost anything.',
  'Tilts after folding preflop twice in a row. Then calls to see cards.',
  'Tilts when re-raised. Then raises big, sometimes all-in.',
  'Tilts facing a raise three times the bet. Then just calls, never raises.',
];
