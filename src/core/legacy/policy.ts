import { BALANCE, type Bucket } from './balanceV1';
import { type Rng, chance, weighted } from '../rng';
import type { Profile } from '../sitters/profile';

export type Choice = 'fold' | 'call' | 'raise';
export const CHOICES: readonly Choice[] = ['fold', 'call', 'raise'];

export interface Probs {
  fold: number;
  call: number;
  raise: number;
}

export interface PolicyCtx {
  bucket: Bucket;
  equity: number;
  facingBet: boolean;
  potOdds: number; // toCall / (pot + toCall)
  canRaise: boolean;
  rapport: boolean;
  jackRaises: number; // Jack's bets and raises this hand
  jackBetting: boolean; // the bet faced was made by Jack
  jackInHand: boolean;
  suspicion: number;
  tilted: boolean;
  noFold?: boolean; // Sunk Cost and similar effects
  forceRaise?: boolean;
  foldMult?: number; // e.g. The Admiral vs I sitters
  raisesThisStreet?: number;
}

const P = BALANCE.policy;
const TILT = BALANCE.tilt;

function normalize(p: Probs, facingBet: boolean): Probs {
  if (!facingBet) p.fold = 0;
  const t = p.fold + p.call + p.raise;
  if (t <= 0) return facingBet ? { fold: 0, call: 1, raise: 0 } : { fold: 0, call: 1, raise: 0 };
  return { fold: p.fold / t, call: p.call / t, raise: p.raise / t };
}

// pin one choice to probability `target`, scale the rest to fill the remainder
function pin(p: Probs, key: Choice, target: number, facingBet: boolean): Probs {
  const keys = CHOICES.filter((k) => k !== key && (facingBet || k !== 'fold'));
  const rest = keys.reduce((a, k) => a + p[k], 0);
  const out: Probs = { fold: 0, call: 0, raise: 0 };
  out[key] = target;
  for (const k of keys)
    out[k] = rest > 0 ? (p[k] / rest) * (1 - target) : (1 - target) / keys.length;
  return out;
}

function tiltOverride(p: Probs, vice: number, ctx: PolicyCtx): Probs {
  const f = ctx.facingBet;
  switch (vice) {
    case 1:
      return ctx.jackInHand ? pin(p, 'raise', TILT.wrathRaise, f) : p;
    case 2:
      return p.call >= TILT.prideCall ? p : pin(p, 'call', TILT.prideCall, f);
    case 3:
      return pin(p, 'raise', TILT.vanityRaise, f);
    case 4:
      return pin(p, 'raise', TILT.envyRaise, f);
    case 5:
      return normalize({ ...p, fold: 0 }, f);
    case 6:
      return f ? pin(p, 'fold', TILT.fearFold, f) : p;
    case 7:
      return f ? pin(p, 'call', TILT.gluttonyCall, f) : p;
    case 8:
      return pin(p, 'raise', TILT.excessRaise, f);
    case 9: {
      const q = pin(p, 'call', TILT.slothCall, f);
      return normalize({ ...q, raise: 0 }, f);
    }
    default:
      return p;
  }
}

// fold / call / raise probabilities for one decision
export function policy(profile: Profile, ctx: PolicyCtx): Probs {
  const base = (ctx.facingBet ? P.facing : P.open)[ctx.bucket];
  let p: Probs = { fold: base[0], call: base[1], raise: base[2] };

  if (profile.ei === 'E') p.raise *= P.eRaise;
  else {
    p.raise *= P.iRaise;
    p.call *= P.iCall;
  }

  if (profile.sn === 'S') {
    if (ctx.bucket === 'WEAK') p.raise *= P.sWeakRaise;
  } else {
    if (ctx.bucket === 'WEAK') p.raise *= P.nWeakRaise;
    if (ctx.bucket === 'MEDIUM') p.raise *= P.nMediumRaise;
  }

  if (profile.tf === 'T') {
    if (ctx.facingBet) {
      if (ctx.equity > ctx.potOdds) p.call *= P.tGoodOddsCall;
      else p.fold *= P.tBadOddsFold;
    }
  } else {
    if (ctx.rapport) p.call *= P.fRapportCall;
    if (ctx.jackRaises >= P.jackRaisesForF) p.fold *= P.fJackRaisedTwiceFold;
  }

  if (ctx.jackBetting && ctx.suspicion > 0) p.call *= 1 + P.suspicionCallPer * ctx.suspicion;
  if (ctx.foldMult && ctx.facingBet) p.fold *= ctx.foldMult;
  if (ctx.raisesThisStreet) p.raise *= P.reraiseDamp ** ctx.raisesThisStreet;

  p = normalize(p, ctx.facingBet);

  if (profile.jp === 'J') {
    p = normalize({ fold: p.fold ** 2, call: p.call ** 2, raise: p.raise ** 2 }, ctx.facingBet);
  } else {
    const n = ctx.facingBet ? 3 : 2;
    const u = P.pUniformMix;
    p = {
      fold: ctx.facingBet ? p.fold * (1 - u) + u / n : 0,
      call: p.call * (1 - u) + u / n,
      raise: p.raise * (1 - u) + u / n,
    };
  }

  if (ctx.tilted) p = tiltOverride(p, profile.vice, ctx);

  if (ctx.forceRaise && ctx.canRaise) p = { fold: 0, call: 0, raise: 1 };
  if (ctx.noFold) p = normalize({ ...p, call: p.call + p.fold, fold: 0 }, ctx.facingBet);
  if (!ctx.canRaise) p = normalize({ ...p, call: p.call + p.raise, raise: 0 }, ctx.facingBet);
  return normalize(p, ctx.facingBet);
}

export function sample(r: Rng, p: Probs): Choice {
  return CHOICES[weighted(r, [p.fold, p.call, p.raise])];
}

export function entropy(p: Probs): number {
  let h = 0;
  for (const k of CHOICES) if (p[k] > 0) h -= p[k] * Math.log2(p[k]);
  return h;
}

export function bucketOf(equity: number, activePlayers: number): Bucket {
  const fair = 1 / Math.max(1, activePlayers);
  if (equity < BALANCE.equity.weakBelow * fair) return 'WEAK';
  if (equity > BALANCE.equity.strongAbove * fair) return 'STRONG';
  return 'MEDIUM';
}

export function sizingFraction(profile: Profile): number {
  if (profile.sn === 'S' || profile.jp === 'J') return BALANCE.sizing.small;
  if (profile.ei === 'E' && profile.sn === 'N') return BALANCE.sizing.big;
  return BALANCE.sizing.normal;
}

export interface SizeInput {
  currentBet: number;
  pot: number; // all chips committed so far
  toCall: number;
  minTo: number;
  maxTo: number;
  bb: number;
}

// raise-to amount for a sitter
export function raiseTo(
  r: Rng,
  profile: Profile,
  s: SizeInput,
  tilted: boolean,
  capHalfPot = false,
): number {
  if (tilted && profile.vice === 8 && chance(r, TILT.excessAllIn)) return s.maxTo;
  let frac = sizingFraction(profile);
  if (capHalfPot) frac = Math.min(frac, 0.5);
  const raw = s.currentBet + frac * (s.pot + s.toCall);
  const rounded = Math.round(raw / s.bb) * s.bb;
  return Math.max(s.minTo, Math.min(s.maxTo, rounded));
}
