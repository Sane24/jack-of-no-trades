import { BALANCE } from './content/balance';

export function insightAfterCall(
  insight: number,
  right: boolean,
  locked: boolean,
  bonus = 0,
): number {
  const I = BALANCE.insight;
  if (right) return insight + (locked ? I.rightLocked : I.right) + bonus;
  return Math.max(I.min, insight - I.wrong);
}

export function insightAfterShowdownLoss(insight: number): number {
  const I = BALANCE.insight;
  return Math.max(I.min, Math.floor(insight / I.showdownLossDivisor));
}

export function payout(stakes: number, insight: number): number {
  return Math.max(0, stakes) * insight;
}

// coin for clearing a table: base plus one per full 25% over quota, capped
export function clearCoin(score: number, quota: number): number {
  const R = BALANCE.rewards;
  const over = Math.max(0, score - quota) / quota;
  return R.baseCoin + Math.min(R.maxOverBonus, Math.floor(over / R.overStep));
}
