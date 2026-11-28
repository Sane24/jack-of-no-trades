export interface SitterDef {
  id: string;
  name: string;
  short: string; // for place cards
  look: string;
  prop: string;
  signature: string; // a line in third person, e.g. "her needles stop"
  pronoun: 'she' | 'he';
  fixedType?: string;
  fixedVice?: number;
  boss?: boolean;
}

export const SITTERS: readonly SitterDef[] = [
  {
    id: 'penhallow',
    name: 'Mrs. Adelaide Penhallow',
    short: 'Mrs. Penhallow',
    look: 'Veiled widow',
    prop: 'knitting',
    signature: 'her needles stop',
    pronoun: 'she',
  },
  {
    id: 'vane',
    name: 'Corporal Vane',
    short: 'Corporal Vane',
    look: 'Peaked cap, epaulettes',
    prop: 'cigar',
    signature: 'drums two fingers on his chips',
    pronoun: 'he',
  },
  {
    id: 'ashgrove',
    name: 'Dr. Ashgrove',
    short: 'Dr. Ashgrove',
    look: 'Top hat, monocle',
    prop: 'monocle',
    signature: 'polishes his monocle',
    pronoun: 'he',
  },
  {
    id: 'marchetti',
    name: 'Lulu Marchetti',
    short: 'Lulu Marchetti',
    look: 'Cabaret singer',
    prop: 'feather boa',
    signature: 'hums a little tune',
    pronoun: 'she',
  },
  {
    id: 'ostrander',
    name: 'Brother Ostrander',
    short: 'Br. Ostrander',
    look: "Monk's hood",
    prop: 'prayer beads',
    signature: 'his beads click faster',
    pronoun: 'he',
  },
  {
    id: 'quill',
    name: 'Mister Quill',
    short: 'Mister Quill',
    look: 'Ink-stained journalist',
    prop: 'pen',
    signature: 'taps his pen twice',
    pronoun: 'he',
  },
  {
    id: 'fenn',
    name: 'Miss Odile Fenn',
    short: 'Miss Fenn',
    look: 'Painter',
    prop: 'charcoal on her cuffs',
    signature: 'smudges her cuff',
    pronoun: 'she',
  },
  {
    id: 'harrow',
    name: 'Captain Harrow',
    short: 'Capt. Harrow',
    look: 'Sea captain',
    prop: 'pipe',
    signature: 'relights his pipe',
    pronoun: 'he',
  },
  {
    id: 'wren',
    name: 'Mr. Tobias Wren',
    short: 'Mr. Wren',
    look: 'Clerk, spectacles',
    prop: 'spectacles',
    signature: 'straightens his chip stack',
    pronoun: 'he',
  },
  {
    id: 'hale',
    name: 'Lady Corvina Hale',
    short: 'Lady Hale',
    look: 'Aristocrat',
    prop: 'lace fan',
    signature: 'her fan snaps shut',
    pronoun: 'she',
  },
  {
    id: 'solenne',
    name: 'Madame Solenne',
    short: 'Mme. Solenne',
    look: 'Veil, crescent crown',
    prop: 'crescent crown',
    signature: '',
    pronoun: 'she',
    fixedType: 'INFJ',
    fixedVice: 4,
    boss: true,
  },
];

// Table 1 tutorial profiles
export const TUTORIAL_PROFILES: Record<string, { type: string; vice: number }> = {
  penhallow: { type: 'ISFJ', vice: 2 },
  vane: { type: 'ESTP', vice: 8 },
};

export function sitterDef(id: string): SitterDef {
  const d = SITTERS.find((s) => s.id === id);
  if (!d) throw new Error(`unknown sitter ${id}`);
  return d;
}

export const REGULAR_SITTERS = SITTERS.filter((s) => !s.boss).map((s) => s.id);
