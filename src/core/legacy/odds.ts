import { BALANCE, type Bucket } from './balanceV1';
import { type PolicyCtx, type Probs, type Choice, policy } from './policy';
import { AXES, type Axis, type Profile, POLES, allTypes } from '../sitters/profile';

export const BUCKETS: readonly Bucket[] = ['WEAK', 'MEDIUM', 'STRONG'];
export type Posterior = Record<Bucket, number>;

// What Jack believes about one sitter
export interface Knowledge {
  axisP: Record<Axis, number>; // chance of the first pole (E, S, T, J)
  viceW: number[]; // index 1..9, relative weights
}

export function priorPosterior(): Posterior {
  return { ...BALANCE.odds.prior };
}

export function knowledgeFromProfile(p: Profile): Knowledge {
  const axisP = {} as Record<Axis, number>;
  for (const a of AXES) axisP[a] = p[a] === POLES[a][0] ? 1 : 0;
  const viceW = Array(10).fill(0);
  viceW[p.vice] = 1;
  return { axisP, viceW };
}

export type CtxBase = Omit<PolicyCtx, 'bucket' | 'equity'>;

// policy averaged over every profile Jack can't rule out, for each strength bucket
export function averagedPolicy(
  k: Knowledge,
  ctx: CtxBase,
  activePlayers: number,
): Record<Bucket, Probs> {
  const fair = 1 / Math.max(1, activePlayers);
  const out = {} as Record<Bucket, Probs>;
  const types = allTypes();
  const viceTotal = k.viceW.reduce((a, b) => a + b, 0);
  for (const b of BUCKETS) {
    const eq = Math.min(0.95, BALANCE.equity.represent[b] * fair);
    const acc: Probs = { fold: 0, call: 0, raise: 0 };
    for (const t of types) {
      let w = 1;
      for (const a of AXES) w *= t[a] === POLES[a][0] ? k.axisP[a] : 1 - k.axisP[a];
      if (w <= 0) continue;
      const full: PolicyCtx = { ...ctx, bucket: b, equity: eq };
      if (ctx.tilted && viceTotal > 0) {
        for (let v = 1; v <= 9; v++) {
          const vw = k.viceW[v] / viceTotal;
          if (vw <= 0) continue;
          const p = policy({ ...t, vice: v }, full);
          acc.fold += w * vw * p.fold;
          acc.call += w * vw * p.call;
          acc.raise += w * vw * p.raise;
        }
      } else {
        const p = policy({ ...t, vice: 0 }, { ...full, tilted: false });
        acc.fold += w * p.fold;
        acc.call += w * p.call;
        acc.raise += w * p.raise;
      }
    }
    out[b] = acc;
  }
  return out;
}

export function mix(post: Posterior, byBucket: Record<Bucket, Probs>): Probs {
  const p: Probs = { fold: 0, call: 0, raise: 0 };
  for (const b of BUCKETS) {
    p.fold += post[b] * byBucket[b].fold;
    p.call += post[b] * byBucket[b].call;
    p.raise += post[b] * byBucket[b].raise;
  }
  return p;
}

function renorm(post: Posterior): Posterior {
  const t = BUCKETS.reduce((a, b) => a + post[b], 0);
  if (t <= 0) return priorPosterior();
  return { WEAK: post.WEAK / t, MEDIUM: post.MEDIUM / t, STRONG: post.STRONG / t };
}

// Bayes update after the sitter takes an action
export function updateOnAction(
  post: Posterior,
  byBucket: Record<Bucket, Probs>,
  choice: Choice,
): Posterior {
  return renorm({
    WEAK: post.WEAK * byBucket.WEAK[choice],
    MEDIUM: post.MEDIUM * byBucket.MEDIUM[choice],
    STRONG: post.STRONG * byBucket.STRONG[choice],
  });
}

// Bayes update after Jack sees the signature tell. pN is Jack's belief the sitter is N.
export function updateOnSignature(post: Posterior, pN: number): Posterior {
  const T = BALANCE.tells;
  return renorm({
    WEAK: post.WEAK * pN * T.signatureFakeWhenWeak,
    MEDIUM: 0,
    STRONG: post.STRONG * T.signatureWhenStrong,
  });
}
