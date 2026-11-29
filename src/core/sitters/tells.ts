import { BALANCE, INTENTS, type Intent } from '../content/balance';
import { INTENT_TELLS, TRAIT_TELLS, VICE_HINTS } from '../content/tells';
import { type Rng, chance, int, pick } from '../rng';
import { AXES, type Axis, type Letter, type Profile, POLES } from './profile';

const T = BALANCE.tells;

export function intentHonesty(p: Profile): number {
  return p.sn === 'S' ? T.intentHonestS : T.intentHonestN;
}

export interface IntentTell {
  says: Intent | null; // null: "says nothing"
  honest: boolean;
  line: string;
}

// one line hinting at this turn's intent; I masks sometimes say nothing
export function rollIntentTell(
  r: Rng,
  p: Profile,
  intent: Intent,
  forceLie = false,
  showMult = 1,
): IntentTell {
  if (p.ei === 'I' && !chance(r, Math.min(1, T.intentShowI * showMult))) {
    return { says: null, honest: true, line: 'says nothing' };
  }
  const honest = !forceLie && chance(r, intentHonesty(p));
  const says = honest
    ? intent
    : pick(
        r,
        INTENTS.filter((i) => i !== intent),
      );
  return { says, honest, line: pick(r, INTENT_TELLS[says]) };
}

// an honest tell for the same intent (Stare Down)
export function honestTell(r: Rng, intent: Intent): IntentTell {
  return { says: intent, honest: true, line: pick(r, INTENT_TELLS[intent]) };
}

export interface TraitRoll {
  axis: Axis;
  pole: Letter;
  honest: boolean;
  line: string;
}

export function traitTellChance(p: Profile, mult: number): number {
  return Math.min(1, (p.ei === 'E' ? T.traitE : T.traitI) * mult);
}

// a trait tell that points to the true pole most of the time
export function rollTrait(r: Rng, p: Profile): TraitRoll {
  const axis = AXES[int(r, 4)];
  const honest = chance(r, T.traitTruth);
  const truePole = p[axis] as Letter;
  const [a, b] = POLES[axis];
  const pole = honest ? truePole : truePole === a ? b : a;
  return { axis, pole, honest, line: pick(r, TRAIT_TELLS[pole]) };
}

export function rollViceHint(
  r: Rng,
  vice: number,
): { vice: number; honest: boolean; line: string } {
  const honest = chance(r, T.viceHintTruth);
  let v = vice;
  if (!honest) {
    v = 1 + int(r, 8);
    if (v >= vice) v++;
  }
  return { vice: v, honest, line: VICE_HINTS[v] };
}
