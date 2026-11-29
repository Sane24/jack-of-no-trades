import { BALANCE, INTENTS, type Intent } from '../content/balance';
import type { Knowledge } from '../reads';
import { type IntentCtx, type IntentProbs, intentPolicy } from './intent';
import { AXES, POLES, allTypes } from './profile';

// what Jack can see about the sitter's state when guessing
export type OddsCtx = Omit<IntentCtx, 'cycleNext'> & {
  history: readonly Intent[];
  cycleKnown?: Intent | null; // The Clockmaker: the real next step of a J cycle
};

// a J sitter repeats its 3-step cycle, so the best guess is what they did three turns ago
export function guessCycle(history: readonly Intent[]): Intent | null {
  return history.length >= 3 ? history[history.length - 3] : null;
}

// policy averaged over every mask Jack can't rule out (unknown axes 50/50)
export function averagedIntent(k: Knowledge, ctx: OddsCtx): IntentProbs {
  const acc: IntentProbs = { press: 0, guard: 0, probe: 0 };
  const cycleNext = ctx.cycleKnown ?? guessCycle(ctx.history);
  for (const t of allTypes()) {
    let w = 1;
    for (const a of AXES) w *= t[a] === POLES[a][0] ? k.axisP[a] : 1 - k.axisP[a];
    if (w <= 0) continue;
    const p = intentPolicy(t, { ...ctx, cycleNext });
    for (const i of INTENTS) acc[i] += w * p[i];
  }
  return acc;
}

export interface SeenTell {
  says: Intent | null;
  confirmed: boolean;
}

// how often Jack should expect this sitter's intent tells to be honest
export function expectedHonesty(k: Knowledge): number {
  const pS = k.axisP.sn;
  return pS * BALANCE.tells.intentHonestS + (1 - pS) * BALANCE.tells.intentHonestN;
}

// Bayes update with this turn's tell
export function withTell(prior: IntentProbs, tell: SeenTell | null, honesty: number): IntentProbs {
  if (!tell || !tell.says) return prior;
  const h = tell.confirmed ? 1 : honesty;
  const post: IntentProbs = { press: 0, guard: 0, probe: 0 };
  let t = 0;
  for (const i of INTENTS) {
    post[i] = prior[i] * (i === tell.says ? h : (1 - h) / 2);
    t += post[i];
  }
  if (t <= 0) return prior;
  for (const i of INTENTS) post[i] /= t;
  return post;
}

export function intentOdds(k: Knowledge, ctx: OddsCtx, tell: SeenTell | null): IntentProbs {
  return withTell(averagedIntent(k, ctx), tell, expectedHonesty(k));
}
