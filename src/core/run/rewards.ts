import { BALANCE } from '../content/balance';
import { REWARD_POOL } from '../content/cards';
import { KEEPSAKE_POOL } from '../content/keepsakes';
import { ROSTER_IDS } from '../content/sitters';
import { battle, startBattle } from '../battle/battle';
import { type GameState } from '../game';
import { pick, shuffle } from '../rng';
import { typeCode } from '../sitters/profile';

// turns a won battle into its rewards (coin, Trade and Keepsake now; the card waits for a pick)
export function finishBattle(g: GameState): void {
  const b = battle(g);
  if (b.phase !== 'won' || g.reward) return;
  const R = BALANCE.rewards;
  const understood = b.results.filter((r) => r.how === 'understood').map((r) => r.id);
  const broken = b.results.filter((r) => r.how === 'broken').map((r) => r.id);
  let coin = broken.length * R.breakCoin + understood.length * R.understandCoin;
  if (b.kind === 'elite') coin += R.eliteCoin;
  const firstUnderstood = understood[0] ? b.foes.find((f) => f.id === understood[0]) : null;
  const trade = firstUnderstood ? typeCode(firstUnderstood.profile) : null;
  const owned = !!trade && g.run.trades.includes(trade);
  const full = g.run.trades.length >= BALANCE.trades.slots;
  const cards = shuffle(
    g.rng.run,
    REWARD_POOL.map((c) => ({ ...c })),
  ).slice(0, R.cardChoices);
  let keepsake: string | null = null;
  if (b.kind === 'elite') {
    const left = KEEPSAKE_POOL.filter((k) => !g.run.keepsakes.includes(k));
    if (left.length) {
      keepsake = pick(g.rng.run, left);
      g.run.keepsakes.push(keepsake);
    }
  }
  g.run.coin += coin;
  if (trade && !owned && !full) g.run.trades.push(trade);
  g.reward = {
    coin,
    cards,
    trade,
    understood,
    broken,
    understanding: understood.length * R.understandPoints,
    picked: false,
    tradePending: !!trade && !owned && full,
    keepsake,
  };
}

// pick one of the offered cards (or null to skip)
export function pickReward(g: GameState, index: number | null): void {
  const r = g.reward;
  if (!r || r.picked) return;
  if (index !== null && r.cards[index]) g.run.deck.push({ ...r.cards[index] });
  r.picked = true;
}

// all three slots full: swap one Trade for the new one, or pass (null)
export function swapTrade(g: GameState, out: string | null): void {
  const r = g.reward;
  if (!r || !r.tradePending || !r.trade) return;
  if (out) {
    const i = g.run.trades.indexOf(out);
    if (i >= 0) g.run.trades[i] = r.trade;
  }
  r.tradePending = false;
}

export function canMoveOn(g: GameState): boolean {
  return !!g.reward && g.reward.picked && !g.reward.tradePending;
}

// until the map arrives (M5): the next battle is a table of two sitters Jack hasn't met
export function nextBattle(g: GameState): void {
  if (!canMoveOn(g)) return;
  const fresh = ROSTER_IDS.filter((id) => !g.run.met.includes(id));
  const pool = fresh.length >= 2 ? fresh : ROSTER_IDS.filter((id) => id !== 'penhallow');
  const two = shuffle(g.rng.run, [...pool]).slice(0, 2);
  g.reward = null;
  startBattle(g, { kind: 'table', name: 'I+II Present', foes: two });
}
