import { BALANCE, type Bucket } from '../content/balance';
import { TRAIT_TELLS, VICE_HINTS } from '../content/tells';
import { type Rng, chance, int, pick } from '../rng';
import { AXES, type Axis, type Letter, type Profile, POLES } from './profile';

export interface TraitRoll {
  axis: Axis;
  pole: Letter;
  honest: boolean;
  line: string;
}

export function traitTellChance(p: Profile, mult: number): number {
  const base = p.ei === 'E' ? BALANCE.tells.traitChanceE : BALANCE.tells.traitChanceI;
  return Math.min(1, base * mult);
}

// a trait tell that points to the true pole most of the time
export function rollTrait(r: Rng, p: Profile, forcedAxis?: Axis): TraitRoll {
  const axis = forcedAxis ?? AXES[int(r, 4)];
  const honest = chance(r, BALANCE.tells.truth);
  const truePole = p[axis] as Letter;
  const [a, b] = POLES[axis];
  const pole = honest ? truePole : truePole === a ? b : a;
  return { axis, pole, honest, line: pick(r, TRAIT_TELLS[pole]) };
}

// signature tell: S sitters only show it when strong, N sitters also fake it when weak
export function rollSignature(r: Rng, p: Profile, bucket: Bucket): { honest: boolean } | null {
  const T = BALANCE.tells;
  if (bucket === 'STRONG' && chance(r, T.signatureWhenStrong)) return { honest: true };
  if (p.sn === 'N' && bucket === 'WEAK' && chance(r, T.signatureFakeWhenWeak))
    return { honest: false };
  return null;
}

export function rollViceHint(r: Rng, p: Profile): { vice: number; honest: boolean; line: string } {
  const honest = chance(r, BALANCE.tells.viceHintTruth);
  let vice = p.vice;
  if (!honest) {
    vice = 1 + int(r, 8);
    if (vice >= p.vice) vice++;
  }
  return { vice, honest, line: VICE_HINTS[vice] };
}
