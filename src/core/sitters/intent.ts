import { BALANCE, INTENTS, type Intent } from '../content/balance';
import { type Rng, int, weighted } from '../rng';
import type { Profile } from './profile';

export type IntentProbs = Record<Intent, number>;

export interface IntentCtx {
  last: Intent | null;
  cycleNext: Intent | null; // J masks: this turn's cycle step (null when unknown to whoever asks)
  hurtLastTurn: boolean;
  composureFrac: number;
  suspicion: number;
  noGuard?: boolean; // Sunk Cost
  forced?: Intent | null; // Gambler's Fallacy or Foot in the Door
}

const P = BALANCE.policy;

function normalize(w: IntentProbs): IntentProbs {
  const t = w.press + w.guard + w.probe;
  if (t <= 0) return { press: 1 / 3, guard: 1 / 3, probe: 1 / 3 };
  return { press: w.press / t, guard: w.guard / t, probe: w.probe / t };
}

function uniform(allowed: readonly Intent[]): IntentProbs {
  const u = { press: 0, guard: 0, probe: 0 };
  for (const i of allowed) u[i] = 1 / allowed.length;
  return u;
}

function mix(a: IntentProbs, b: IntentProbs, k: number): IntentProbs {
  return {
    press: a.press * (1 - k) + b.press * k,
    guard: a.guard * (1 - k) + b.guard * k,
    probe: a.probe * (1 - k) + b.probe * k,
  };
}

// PRESS / GUARD / PROBE probabilities from a mask and the visible state (SPEC 6.3)
export function intentPolicy(p: Profile, ctx: IntentCtx): IntentProbs {
  if (ctx.forced) return { press: 0, guard: 0, probe: 0, [ctx.forced]: 1 } as IntentProbs;
  const allowed = ctx.noGuard ? INTENTS.filter((i) => i !== 'guard') : INTENTS;
  const w: IntentProbs = { ...P.base };

  if (p.ei === 'E') w.press *= P.ePress;
  else {
    w.guard *= P.iGuard;
    w.probe *= P.iProbe;
  }
  if (ctx.last) w[ctx.last] *= p.sn === 'S' ? P.sRepeat : P.nRepeat;
  if (p.tf === 'T') w.probe *= P.tProbe;
  else {
    if (ctx.hurtLastTurn) w.press *= P.fPressWhenHurt;
    if (ctx.composureFrac < P.fLowAt) w.guard *= P.fGuardWhenLow;
  }
  if (ctx.composureFrac < P.lowAt && p.ei !== 'E') w.guard *= P.lowGuard;
  w.probe *= 1 + P.suspicionProbe * ctx.suspicion;
  if (ctx.noGuard) w.guard = 0;

  let out = normalize(w);
  if (p.jp === 'J') {
    const step = ctx.cycleNext && allowed.includes(ctx.cycleNext) ? ctx.cycleNext : null;
    const cyc = step
      ? ({ press: 0, guard: 0, probe: 0, [step]: 1 } as IntentProbs)
      : uniform(allowed);
    out = mix(out, cyc, P.jCycle);
  } else {
    out = mix(out, uniform(allowed), P.pUniform);
  }
  return normalize(out);
}

export function sampleIntent(r: Rng, probs: IntentProbs): Intent {
  return INTENTS[weighted(r, [probs.press, probs.guard, probs.probe])];
}

// a personal 3-step cycle; never the same intent three times
export function rollCycle(r: Rng): Intent[] {
  for (;;) {
    const c = [INTENTS[int(r, 3)], INTENTS[int(r, 3)], INTENTS[int(r, 3)]];
    if (!(c[0] === c[1] && c[1] === c[2])) return c;
  }
}

export function entropy(p: IntentProbs): number {
  let h = 0;
  for (const i of INTENTS) if (p[i] > 0) h -= p[i] * Math.log2(p[i]);
  return h;
}

export function mostLikely(p: IntentProbs): Intent {
  return INTENTS.reduce((a, b) => (p[b] > p[a] ? b : a));
}
