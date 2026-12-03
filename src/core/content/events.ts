// Story events at IX Hopes and Fears. One is picked at random; each also writes a page.

export interface EventChoice {
  id: string;
  label: string;
  hint: string; // what it costs or gives
}

export interface EventDef {
  id: string;
  title: string;
  numeral: string;
  card: string; // Major used as the event's art
  page: string; // page id it writes (the Almanac arrives in M6)
}

export const EVENTS: Record<string, EventDef> = {
  watch: {
    id: 'watch',
    title: "The Widow's Watch",
    numeral: 'XX',
    card: 'm20',
    page: 'penhallow-3',
  },
  sharp: {
    id: 'sharp',
    title: "The Card Sharp's Lesson",
    numeral: 'I',
    card: 'm01',
    page: 'salon-sharp',
  },
  mirror: {
    id: 'mirror',
    title: 'The Mirror in the Hall',
    numeral: 'XVIII',
    card: 'm18',
    page: 'salon-mirror',
  },
  portrait: {
    id: 'portrait',
    title: 'An Unfinished Portrait',
    numeral: 'III',
    card: 'm03',
    page: 'fenn-3',
  },
};

export const EVENT_IDS = Object.keys(EVENTS);

export const EVENT_TEXT = {
  watchGift:
    'Mrs. Penhallow is waiting by the cloakroom. She presses a pocket watch into your hand. "It was his. It kept better time than he did. Take it, dear. Somebody ought to need it."',
  watchStranger:
    'A man in a wet coat stops you in the corridor. He holds out a pocket watch, still warm. "Keep it for me tonight. Do not open it." He will not say who he is running from.',
  sharp:
    'An old dealer is shuffling alone at the end of the bar. "You hold too many cards you never use," he says. "Give me one. Or I can show you a trick, if you can stand to learn it."',
  mirror:
    'A long mirror hangs in the hall, and the glass is the wrong way round: it shows the room, but not you. Something in it is waiting to be looked at.',
  portrait:
    'Miss Fenn has left a canvas on the easel. It is someone you sat with tonight, nearly finished. Only the eyes are missing. "Tell me what eats at them," she says, "and I will know how to paint the eyes."',
};
