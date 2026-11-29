// The roster. Each sitter's core (Vice) never changes; their mask is rolled each run.

export interface SitterDef {
  id: string;
  name: string;
  short: string;
  look: string;
  prop: string;
  pronoun: 'she' | 'he';
  vice: number; // fixed core, 1..9
  wound: string; // Almanac page 1 seed
  signature: string; // one line in third person
  tutorialMask?: string;
  gift?: string; // gift card key in GIFT_CARDS (Pride sitters)
  boss?: boolean;
}

export const SITTERS: readonly SitterDef[] = [
  {
    id: 'penhallow',
    name: 'Mrs. Adelaide Penhallow',
    short: 'Mrs. Penhallow',
    look: 'Veiled widow',
    prop: 'knitting',
    pronoun: 'she',
    vice: 2,
    wound: 'Needs to be needed since the funeral.',
    signature: 'her needles stop',
    tutorialMask: 'ISFJ',
    gift: 'penhallow',
  },
  {
    id: 'vane',
    name: 'Corporal Vane',
    short: 'Corporal Vane',
    look: 'Peaked cap, epaulettes',
    prop: 'cigar',
    pronoun: 'he',
    vice: 8,
    wound: 'Never lost a fight he could start.',
    signature: 'drums two fingers on his chips',
  },
  {
    id: 'ashgrove',
    name: 'Dr. Ashgrove',
    short: 'Dr. Ashgrove',
    look: 'Top hat, monocle',
    prop: 'monocle',
    pronoun: 'he',
    vice: 5,
    wound: 'Hoards facts the way other men hoard gold.',
    signature: 'polishes his monocle',
  },
  {
    id: 'marchetti',
    name: 'Lulu Marchetti',
    short: 'Lulu Marchetti',
    look: 'Cabaret singer',
    prop: 'feather boa',
    pronoun: 'she',
    vice: 7,
    wound: "Can't stand a quiet room.",
    signature: 'hums a little tune',
  },
  {
    id: 'ostrander',
    name: 'Brother Ostrander',
    short: 'Br. Ostrander',
    look: "Monk's hood",
    prop: 'prayer beads',
    pronoun: 'he',
    vice: 1,
    wound: 'Keeps score of every sin, his own too.',
    signature: 'his beads click faster',
  },
  {
    id: 'quill',
    name: 'Mister Quill',
    short: 'Mister Quill',
    look: 'Ink-stained journalist',
    prop: 'pen',
    pronoun: 'he',
    vice: 3,
    wound: 'Writes himself into every story.',
    signature: 'taps his pen twice',
  },
  {
    id: 'fenn',
    name: 'Miss Odile Fenn',
    short: 'Miss Fenn',
    look: 'Painter',
    prop: 'charcoal on her cuffs',
    pronoun: 'she',
    vice: 4,
    wound: "Paints other people's lives.",
    signature: 'smudges her cuff',
  },
  {
    id: 'harrow',
    name: 'Captain Harrow',
    short: 'Capt. Harrow',
    look: 'Sea captain',
    prop: 'pipe',
    pronoun: 'he',
    vice: 6,
    wound: "Hasn't looked at the sea in nine years.",
    signature: 'relights his pipe',
  },
  {
    id: 'wren',
    name: 'Mr. Tobias Wren',
    short: 'Mr. Wren',
    look: 'Clerk, spectacles',
    prop: 'spectacles',
    pronoun: 'he',
    vice: 9,
    wound: 'Agrees with everyone. Owes everyone.',
    signature: 'straightens his chip stack',
  },
  {
    id: 'hale',
    name: 'Lady Corvina Hale',
    short: 'Lady Hale',
    look: 'Aristocrat',
    prop: 'lace fan',
    pronoun: 'she',
    vice: 2,
    wound: 'Was somebody once, and makes sure you know it.',
    signature: 'her fan snaps shut',
    gift: 'hale',
  },
  {
    id: 'solenne',
    name: 'Madame Solenne',
    short: 'Mme. Solenne',
    look: 'Veil, crescent crown',
    prop: 'crescent crown',
    pronoun: 'she',
    vice: 4,
    wound: 'Reads everyone. Has never been read.',
    signature: '',
    boss: true,
  },
];

export function sitterDef(id: string): SitterDef {
  const d = SITTERS.find((s) => s.id === id);
  if (!d) throw new Error(`unknown sitter ${id}`);
  return d;
}

export const ROSTER_IDS = SITTERS.filter((s) => !s.boss).map((s) => s.id);
