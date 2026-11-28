// 16 Trades, one per mask. The 4-letter code is always the primary label.

export interface TradeDef {
  code: string;
  name: string;
  suit: number; // 0 Swords NT, 1 Cups NF, 2 Coins SJ, 3 Wands SP
  text: string;
}

export const TRADES: Record<string, TradeDef> = {
  INTJ: {
    code: 'INTJ',
    name: 'The Clockmaker',
    suit: 0,
    text: "A J sitter's 3-step cycle shows in its Dossier after you've seen it twice.",
  },
  INTP: {
    code: 'INTP',
    name: 'The Cartographer',
    suit: 0,
    text: 'Leaning shows at net evidence 1. Meters show exact counts.',
  },
  ENTJ: {
    code: 'ENTJ',
    name: 'The Admiral',
    suit: 0,
    text: 'Hands deal +25% Pressure to sitters below 50% Composure.',
  },
  ENTP: {
    code: 'ENTP',
    name: 'The Barrister',
    suit: 0,
    text: 'Once per battle, a wrong call costs no Insight.',
  },
  INFJ: {
    code: 'INFJ',
    name: 'The Oracle',
    suit: 1,
    text: "Each turn, see one random sitter's true intent.",
  },
  INFP: { code: 'INFP', name: 'The Poet', suit: 1, text: '+1 Insight whenever a sitter tilts.' },
  ENFJ: {
    code: 'ENFJ',
    name: 'The Preacher',
    suit: 1,
    text: 'Understanding a sitter heals 10 Self.',
  },
  ENFP: { code: 'ENFP', name: 'The Showman', suit: 1, text: 'Sitters show 50% more tells.' },
  ISTJ: {
    code: 'ISTJ',
    name: 'The Notary',
    suit: 2,
    text: 'Tells in the log are marked honest or false.',
  },
  ISFJ: { code: 'ISFJ', name: 'The Governess', suit: 2, text: 'Countering a PRESS heals 2 Self.' },
  ESTJ: {
    code: 'ESTJ',
    name: 'The Magistrate',
    suit: 2,
    text: 'Once per battle, getting caught lying costs nothing.',
  },
  ESFJ: {
    code: 'ESFJ',
    name: 'The Innkeeper',
    suit: 2,
    text: 'Each battle starts with one revealed letter per sitter.',
  },
  ISTP: {
    code: 'ISTP',
    name: 'The Locksmith',
    suit: 3,
    text: 'The first ability each turn costs 0 Nerve.',
  },
  ISFP: {
    code: 'ISFP',
    name: 'The Painter',
    suit: 3,
    text: 'Your Claims are challenged 30% less.',
  },
  ESTP: {
    code: 'ESTP',
    name: 'The Prizefighter',
    suit: 3,
    text: "Breaking a sitter's Guard with a Hand gives +2 Insight.",
  },
  ESFP: { code: 'ESFP', name: 'The Busker', suit: 3, text: '+1 Nerve each turn.' },
};
