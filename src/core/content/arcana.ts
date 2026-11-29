// One-use Major Arcana (2 slots). Art: public/tarot/<id>.jpg

export interface ArcanaDef {
  id: string; // also the image name, e.g. m18
  numeral: string;
  name: string;
  text: string;
  when: 'turn' | 'liar'; // when it can be used
}

export const ARCANA: Record<string, ArcanaDef> = {
  m00: {
    id: 'm00',
    numeral: '0',
    name: 'The Fool',
    text: 'Reveal a random letter of every sitter.',
    when: 'turn',
  },
  m01: {
    id: 'm01',
    numeral: 'I',
    name: 'The Magician',
    text: 'Change one card in hand to any rank of its suit.',
    when: 'turn',
  },
  m10: {
    id: 'm10',
    numeral: 'X',
    name: 'Wheel of Fortune',
    text: 'Discard your hand, draw 5.',
    when: 'turn',
  },
  m12: {
    id: 'm12',
    numeral: 'XII',
    name: 'The Hanged Man',
    text: 'Skip your turn: see all intents this turn and gain +2 Insight. You can still call.',
    when: 'turn',
  },
  m17: { id: 'm17', numeral: 'XVII', name: 'The Star', text: 'Heal 15 Self.', when: 'turn' },
  m18: {
    id: 'm18',
    numeral: 'XVIII',
    name: 'The Moon',
    text: 'Cancel a Liar call. Your claim stands.',
    when: 'liar',
  },
};

export const ARCANA_POOL = Object.keys(ARCANA);
