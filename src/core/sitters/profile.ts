import { type Rng, chance, int } from '../rng';

export type Axis = 'ei' | 'sn' | 'tf' | 'jp';
export const AXES: readonly Axis[] = ['ei', 'sn', 'tf', 'jp'];
export type Letter = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P';

export const POLES: Record<Axis, readonly [Letter, Letter]> = {
  ei: ['E', 'I'],
  sn: ['S', 'N'],
  tf: ['T', 'F'],
  jp: ['J', 'P'],
};

export const POLE_WORDS: Record<Letter, string> = {
  E: 'Outward',
  I: 'Inward',
  S: 'Senses',
  N: 'Intuition',
  T: 'Thinking',
  F: 'Feeling',
  J: 'Judging',
  P: 'Perceiving',
};

export const VICE_NAMES = [
  '',
  'Wrath',
  'Pride',
  'Vanity',
  'Envy',
  'Avarice',
  'Fear',
  'Gluttony',
  'Excess',
  'Sloth',
] as const;

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;

export interface Profile {
  ei: 'E' | 'I';
  sn: 'S' | 'N';
  tf: 'T' | 'F';
  jp: 'J' | 'P';
  vice: number; // 1..9
}

export function typeCode(p: Profile): string {
  return p.ei + p.sn + p.tf + p.jp;
}

export function parseProfile(code: string, vice: number): Profile {
  const [ei, sn, tf, jp] = code.toUpperCase().split('');
  return { ei, sn, tf, jp, vice } as Profile;
}

export function letterOf(p: Profile, axis: Axis): Letter {
  return p[axis];
}

export function axisOf(letter: Letter): Axis {
  for (const a of AXES) if (POLES[a].includes(letter)) return a;
  throw new Error(`bad letter ${letter}`);
}

export function opposite(letter: Letter): Letter {
  const [a, b] = POLES[axisOf(letter)];
  return letter === a ? b : a;
}

export function viceLabel(v: number): string {
  return `${ROMAN[v]} ${VICE_NAMES[v]}`;
}

export function randomProfile(r: Rng): Profile {
  return {
    ei: chance(r, 0.5) ? 'E' : 'I',
    sn: chance(r, 0.5) ? 'S' : 'N',
    tf: chance(r, 0.5) ? 'T' : 'F',
    jp: chance(r, 0.5) ? 'J' : 'P',
    vice: 1 + int(r, 9),
  };
}

// all 16 four-letter profiles (vice left at 0)
export function allTypes(): Profile[] {
  const out: Profile[] = [];
  for (const ei of POLES.ei)
    for (const sn of POLES.sn)
      for (const tf of POLES.tf)
        for (const jp of POLES.jp) out.push({ ei, sn, tf, jp, vice: 0 } as Profile);
  return out;
}
