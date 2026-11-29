// Keepsakes: passive relics, no limit.

export interface KeepsakeDef {
  id: string;
  name: string;
  text: string;
  glyph: string; // one letter for the HUD medallion
}

export const KEEPSAKES: Record<string, KeepsakeDef> = {
  monocle: {
    id: 'monocle',
    name: 'Cracked Monocle',
    text: 'Your first ability each battle costs 0.',
    glyph: 'M',
  },
  thimble: {
    id: 'thimble',
    name: "Widow's Thimble",
    text: '+1 Nerve on turn 1 of each battle.',
    glyph: 'T',
  },
  penny: {
    id: 'penny',
    name: 'Lucky Penny',
    text: 'Start each battle with Insight 2.',
    glyph: 'P',
  },
  markedDeck: {
    id: 'markedDeck',
    name: 'Marked Deck',
    text: 'See the top card of your draw pile.',
    glyph: 'D',
  },
  veil: {
    id: 'veil',
    name: "Solenne's Veil",
    text: 'Once per battle, a wrong call is ignored.',
    glyph: 'V',
  },
  watch: {
    id: 'watch',
    name: "The Widow's Watch",
    text: '+1 Nerve on turn 1 of each battle.',
    glyph: 'W',
  },
};

// what elites and shops can hand out (the Veil and the Watch come from the boss and an event)
export const KEEPSAKE_POOL = ['monocle', 'thimble', 'penny', 'markedDeck'];
