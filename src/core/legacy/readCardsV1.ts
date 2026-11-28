export type CardTarget = 'sitter' | 'all' | 'self';
export type CardKind = 'read' | 'trick';
export type CardIcon =
  | 'eye'
  | 'stare'
  | 'talk'
  | 'speech'
  | 'flame'
  | 'mask'
  | 'ear'
  | 'chain'
  | 'anchor'
  | 'halo'
  | 'dice'
  | 'door'
  | 'lens'
  | 'eyes';

export interface ReadCardDef {
  id: string;
  name: string;
  cost: number;
  target: CardTarget;
  kind: CardKind;
  text: string;
  icon: CardIcon;
}

export const READ_CARDS: Record<string, ReadCardDef> = {
  coldRead: {
    id: 'coldRead',
    name: 'Cold Read',
    cost: 1,
    target: 'sitter',
    kind: 'read',
    text: 'Reveal one letter of their type. All known: +1 Insight.',
    icon: 'eye',
  },
  stareDown: {
    id: 'stareDown',
    name: 'Stare Down',
    cost: 1,
    target: 'sitter',
    kind: 'read',
    text: 'They show a tell right now.',
    icon: 'stare',
  },
  smallTalk: {
    id: 'smallTalk',
    name: 'Small Talk',
    cost: 1,
    target: 'all',
    kind: 'read',
    text: 'Talkers show a tell. The quiet ones lean Inward.',
    icon: 'talk',
  },
  barnum: {
    id: 'barnum',
    name: 'Barnum Statement',
    cost: 1,
    target: 'sitter',
    kind: 'read',
    text: 'Flatter them. Feelers give +1 Insight and warm to you. Thinkers show T.',
    icon: 'speech',
  },
  provoke: {
    id: 'provoke',
    name: 'Provoke',
    cost: 2,
    target: 'sitter',
    kind: 'read',
    text: 'Name their Vice. Right: they tilt. Wrong: they clam up this hand.',
    icon: 'flame',
  },
  pokerFace: {
    id: 'pokerFace',
    name: 'Poker Face',
    cost: 1,
    target: 'self',
    kind: 'read',
    text: 'Your claims this hand are challenged half as often.',
    icon: 'mask',
  },
  deepRead: {
    id: 'deepRead',
    name: 'Deep Read',
    cost: 2,
    target: 'sitter',
    kind: 'read',
    text: 'Reveal two letters of their type.',
    icon: 'lens',
  },
  eavesdrop: {
    id: 'eavesdrop',
    name: 'Eavesdrop',
    cost: 1,
    target: 'sitter',
    kind: 'read',
    text: 'Narrow their Vice to three.',
    icon: 'ear',
  },
  sunkCost: {
    id: 'sunkCost',
    name: 'Sunk Cost',
    cost: 2,
    target: 'sitter',
    kind: 'trick',
    text: "They can't fold this hand. If they lose it, their Vice triggers.",
    icon: 'chain',
  },
  anchoring: {
    id: 'anchoring',
    name: 'Anchoring',
    cost: 1,
    target: 'sitter',
    kind: 'trick',
    text: 'Their next bet or raise is capped at half the pot.',
    icon: 'anchor',
  },
  haloEffect: {
    id: 'haloEffect',
    name: 'Halo Effect',
    cost: 1,
    target: 'all',
    kind: 'trick',
    text: "Feelers can't call Liar on you this hand, and warm to you.",
    icon: 'halo',
  },
  gamblersFallacy: {
    id: 'gamblersFallacy',
    name: "Gambler's Fallacy",
    cost: 1,
    target: 'sitter',
    kind: 'trick',
    text: 'If they lost the last hand, their next action is a raise.',
    icon: 'dice',
  },
  footInDoor: {
    id: 'footInDoor',
    name: 'Foot in the Door',
    cost: 1,
    target: 'sitter',
    kind: 'trick',
    text: 'If they call your next bet, they call the one after too.',
    icon: 'door',
  },
  confirmationBias: {
    id: 'confirmationBias',
    name: 'Confirmation Bias',
    cost: 0,
    target: 'self',
    kind: 'trick',
    text: 'Your next right call on a sitter with 2+ known letters gives +2.',
    icon: 'eyes',
  },
};

export const STARTING_DECK: readonly string[] = [
  'coldRead',
  'coldRead',
  'stareDown',
  'stareDown',
  'smallTalk',
  'barnum',
  'provoke',
  'pokerFace',
];

export const REWARD_POOL: readonly string[] = [
  'deepRead',
  'eavesdrop',
  'sunkCost',
  'anchoring',
  'haloEffect',
  'gamblersFallacy',
  'footInDoor',
  'confirmationBias',
];
