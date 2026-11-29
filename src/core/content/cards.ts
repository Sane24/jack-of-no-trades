// Dual-use cards: every card is a playing card (rank, suit) and an ability.

export type CardType = 'read' | 'trick' | 'skill' | 'gift';
export type CardTarget = 'sitter' | 'self' | 'all';
export type CardIcon =
  | 'eye'
  | 'stare'
  | 'talk'
  | 'needle'
  | 'mask'
  | 'speech'
  | 'flame'
  | 'ante'
  | 'lens'
  | 'ear'
  | 'mirror'
  | 'chain'
  | 'anchor'
  | 'halo'
  | 'dice'
  | 'door'
  | 'eyes'
  | 'reframe'
  | 'raise'
  | 'fool'
  | 'tea'
  | 'fan';

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  type: CardType;
  target: CardTarget;
  text: string; // short line for the card face
  long: string; // full rules text for tooltips
  icon: CardIcon;
  echo?: boolean; // fires its ability when scored in a Hand
  vice?: boolean; // asks Jack to name a Vice (Provoke)
}

export const CARD_DEFS: Record<string, CardDef> = {
  coldRead: {
    id: 'coldRead',
    name: 'Cold Read',
    cost: 1,
    type: 'read',
    target: 'sitter',
    text: 'Reveal a letter.',
    long: 'Reveal a random unrevealed letter of their mask. All known: +1 Insight.',
    icon: 'eye',
  },
  stareDown: {
    id: 'stareDown',
    name: 'Stare Down',
    cost: 1,
    type: 'read',
    target: 'sitter',
    text: 'Their tell is honest.',
    long: 'Their tell this turn is guaranteed honest.',
    icon: 'stare',
  },
  smallTalk: {
    id: 'smallTalk',
    name: 'Small Talk',
    cost: 1,
    type: 'read',
    target: 'all',
    text: 'Everyone shows a trait tell.',
    long: 'Every sitter shows a trait tell now.',
    icon: 'talk',
  },
  needle: {
    id: 'needle',
    name: 'Needle',
    cost: 1,
    type: 'skill',
    target: 'sitter',
    text: 'Deal 6 Pressure.',
    long: 'Deal 6 Pressure. Insight does not apply.',
    icon: 'needle',
  },
  pokerFace: {
    id: 'pokerFace',
    name: 'Poker Face',
    cost: 1,
    type: 'skill',
    target: 'self',
    text: 'Gain 6 Guard.',
    long: 'Gain 6 Guard. Guard absorbs Strain and clears at the start of your turn.',
    icon: 'mask',
  },
  barnum: {
    id: 'barnum',
    name: 'Barnum Statement',
    cost: 1,
    type: 'read',
    target: 'sitter',
    text: 'If F: +2 Insight.',
    long: 'If they are F: +2 Insight and F is revealed. If T: T is revealed.',
    icon: 'speech',
  },
  provoke: {
    id: 'provoke',
    name: 'Provoke',
    cost: 2,
    type: 'read',
    target: 'sitter',
    text: 'Name their Vice.',
    long: 'Name a Vice. Right: they tilt and the Vice is revealed. Wrong: they gain 8 Guard.',
    icon: 'flame',
    vice: true,
  },
  anteUp: {
    id: 'anteUp',
    name: 'Ante Up',
    cost: 0,
    type: 'skill',
    target: 'self',
    text: 'Double Insight. Take 4.',
    long: 'Your Hand this turn uses double Insight. Take 4 Strain.',
    icon: 'ante',
  },
  deepRead: {
    id: 'deepRead',
    name: 'Deep Read',
    cost: 2,
    type: 'read',
    target: 'sitter',
    text: 'Reveal two letters.',
    long: 'Reveal two unrevealed letters of their mask.',
    icon: 'lens',
  },
  eavesdrop: {
    id: 'eavesdrop',
    name: 'Eavesdrop',
    cost: 1,
    type: 'read',
    target: 'sitter',
    text: 'Narrow their Vice to 3.',
    long: 'Narrow their Vice to 3 candidates. The true one stays in.',
    icon: 'ear',
  },
  mirrorThem: {
    id: 'mirrorThem',
    name: 'Mirror Them',
    cost: 1,
    type: 'read',
    target: 'sitter',
    text: 'Copy their last move.',
    long: 'Copy their last intent. PRESS deals its Strain to them, GUARD gives you that Guard.',
    icon: 'mirror',
  },
  sunkCost: {
    id: 'sunkCost',
    name: 'Sunk Cost',
    cost: 1,
    type: 'trick',
    target: 'sitter',
    text: "They can't GUARD next turn.",
    long: "They can't choose GUARD on their next turn.",
    icon: 'chain',
  },
  anchoring: {
    id: 'anchoring',
    name: 'Anchoring',
    cost: 1,
    type: 'trick',
    target: 'sitter',
    text: 'Next PRESS capped at 3.',
    long: 'Their next PRESS deals at most 3 Strain.',
    icon: 'anchor',
  },
  haloEffect: {
    id: 'haloEffect',
    name: 'Halo Effect',
    cost: 1,
    type: 'trick',
    target: 'all',
    text: "F sitters won't call Liar.",
    long: "F sitters can't call Liar on you this turn.",
    icon: 'halo',
  },
  gamblersFallacy: {
    id: 'gamblersFallacy',
    name: "Gambler's Fallacy",
    cost: 1,
    type: 'trick',
    target: 'sitter',
    text: 'They repeat their move.',
    long: 'They repeat their last intent next turn.',
    icon: 'dice',
  },
  footInDoor: {
    id: 'footInDoor',
    name: 'Foot in the Door',
    cost: 1,
    type: 'trick',
    target: 'sitter',
    text: 'GUARD now, PRESS next.',
    long: 'If they GUARD this turn, they must PRESS next turn.',
    icon: 'door',
  },
  confirmationBias: {
    id: 'confirmationBias',
    name: 'Confirmation Bias',
    cost: 0,
    type: 'trick',
    target: 'self',
    text: 'Next right call: +2.',
    long: 'Your next right call gives +2 Insight instead of +1.',
    icon: 'eyes',
  },
  reframe: {
    id: 'reframe',
    name: 'Reframe',
    cost: 1,
    type: 'skill',
    target: 'self',
    text: 'Guard into Insight.',
    long: 'Turn your Guard into Insight: 1 Insight per 6 Guard.',
    icon: 'reframe',
  },
  raise: {
    id: 'raise',
    name: 'Raise',
    cost: 0,
    type: 'skill',
    target: 'self',
    text: 'Double it all.',
    long: 'This turn, double all Pressure you deal and all Strain you take.',
    icon: 'raise',
  },
  echoOfTheFool: {
    id: 'echoOfTheFool',
    name: 'Echo of the Fool',
    cost: 2,
    type: 'skill',
    target: 'sitter',
    text: 'Echo: reveal a letter.',
    long: 'Reveal a letter of the target. Echo: also fires when scored in a Hand.',
    icon: 'fool',
    echo: true,
  },
  cupOfTea: {
    id: 'cupOfTea',
    name: 'Cup of Tea',
    cost: 0,
    type: 'gift',
    target: 'self',
    text: 'Heal 4. Discard it: she tilts.',
    long: 'Heal 4 Self. Her gift: cast it or commit it. If it is discarded unplayed, she tilts.',
    icon: 'tea',
  },
  callingCard: {
    id: 'callingCard',
    name: 'Calling Card',
    cost: 0,
    type: 'gift',
    target: 'self',
    text: '+1 Nerve. Discard it: she tilts.',
    long: 'Gain 1 Nerve this turn. Her gift: cast it or commit it. If it is discarded unplayed, she tilts.',
    icon: 'fan',
  },
};

export interface CardSpec {
  def: string;
  rank: number; // 2..14
  suit: number; // 0 Swords, 1 Cups, 2 Coins, 3 Wands
  upgraded?: boolean;
}

const S = 0;
const C = 1;
const O = 2; // Coins
const W = 3;

export const STARTER_DECK: readonly CardSpec[] = [
  { def: 'coldRead', rank: 7, suit: S },
  { def: 'coldRead', rank: 7, suit: C },
  { def: 'stareDown', rank: 12, suit: O },
  { def: 'stareDown', rank: 12, suit: W },
  { def: 'smallTalk', rank: 9, suit: C },
  { def: 'needle', rank: 11, suit: S },
  { def: 'needle', rank: 11, suit: W },
  { def: 'pokerFace', rank: 5, suit: O },
  { def: 'pokerFace', rank: 5, suit: S },
  { def: 'barnum', rank: 3, suit: C },
  { def: 'provoke', rank: 14, suit: W },
  { def: 'anteUp', rank: 10, suit: O },
];

// reward pool with fixed ranks and suits
export const REWARD_POOL: readonly CardSpec[] = [
  { def: 'deepRead', rank: 8, suit: S },
  { def: 'eavesdrop', rank: 6, suit: C },
  { def: 'mirrorThem', rank: 9, suit: W },
  { def: 'sunkCost', rank: 4, suit: O },
  { def: 'anchoring', rank: 8, suit: O },
  { def: 'haloEffect', rank: 13, suit: C },
  { def: 'gamblersFallacy', rank: 7, suit: W },
  { def: 'footInDoor', rank: 6, suit: S },
  { def: 'confirmationBias', rank: 2, suit: S },
  { def: 'reframe', rank: 10, suit: S },
  { def: 'raise', rank: 13, suit: W },
  { def: 'echoOfTheFool', rank: 14, suit: C },
];

export const GIFT_CARDS: Record<string, CardSpec> = {
  penhallow: { def: 'cupOfTea', rank: 2, suit: C },
  hale: { def: 'callingCard', rank: 13, suit: O },
};
