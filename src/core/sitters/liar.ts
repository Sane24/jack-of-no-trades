import { BALANCE } from '../content/balance';
import type { Profile } from './profile';

export interface LiarCtx {
  suspicion: number;
  impossible: boolean;
  claimBase: number; // base Pressure of the declared hand
  mult: number; // product of card and Trade modifiers (Poker Face, Painter, Preacher)
  blocked: boolean; // e.g. Halo Effect on an F sitter
}

// chance a sitter whose hand is below the claim calls Liar
export function liarChance(p: Profile, ctx: LiarCtx): number {
  const L = BALANCE.liar;
  if (ctx.blocked) return 0;
  if (ctx.impossible) return L.impossible;
  let x = L.base;
  if (p.tf === 'T') x += L.thinker;
  else x += L.feeler;
  if (p.sn === 'S') x += L.senser;
  if (p.jp === 'J') x += L.judger;
  x += L.perSuspicion * ctx.suspicion;
  if (p.vice === 1) x += L.wrath;
  if (ctx.claimBase >= L.bigClaimBase) x += L.bigClaim;
  x *= ctx.mult;
  return Math.max(L.min, Math.min(L.max, x));
}
