import { BALANCE } from '../content/balance';
import { CARDS_NEEDED, type RankSuit, handBase, readHand } from '../cards/hands';

export function isImpossibleClaim(declared: number, cardCount: number): boolean {
  return cardCount < CARDS_NEEDED[declared];
}

// a claim is true when the real hand is at least the declared one
export function isTruthfulClaim(cards: readonly RankSuit[], declared: number): boolean {
  return readHand(cards).category >= declared;
}

// an accepted claim scores as the declared hand, with 8 per card as the rank sum
export function claimPressure(
  declared: number,
  cardCount: number,
  insight: number,
  mult = 1,
): number {
  return Math.round((handBase(declared) + BALANCE.claims.perCard * cardCount) * insight * mult);
}

export interface LiarOutcome {
  jackStrain: number; // Strain to Jack, ignores Guard
  pressureMult: number; // multiplier on the claim's Pressure to the challenger, ignores Guard
  exposeChallenger: boolean;
}

// what a revealed claim does once Liar was called
export function liarOutcome(truthful: boolean, doubled: boolean): LiarOutcome {
  const C = BALANCE.claims;
  if (truthful) {
    return {
      jackStrain: 0,
      pressureMult: doubled ? C.truthMultDoubleDown : C.truthMult,
      exposeChallenger: true,
    };
  }
  return {
    jackStrain: doubled ? C.lieStrainDoubleDown : C.lieStrain,
    pressureMult: 0,
    exposeChallenger: false,
  };
}
