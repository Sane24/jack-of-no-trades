import { BALANCE } from '../content/balance';
import { REWARD_POOL } from '../content/cards';
import { KEEPSAKE_POOL } from '../content/keepsakes';
import { battle } from '../battle/battle';
import { type GameState } from '../game';
import { pick, shuffle } from '../rng';
import { typeCode } from '../sitters/profile';

// the boss always gives The Oracle and her Veil when Understood
export const BOSS_TRADE = 'INFJ';
export const BOSS_KEEPSAKE = 'veil';

function randomKeepsake(g: GameState): string | null {
  const left = KEEPSAKE_POOL.filter((k) => !g.run.keepsakes.includes(k));
  if (!left.length) return null;
  const k = pick(g.rng.run, left);
  g.run.keepsakes.push(k);
  return k;
}

// turns a won battle into its rewards (coin, Trade and Keepsake now; the card waits for a pick)
export function finishBattle(g: GameState): void {
  const b = battle(g);
  if (b.phase !== 'won' || g.reward) return;
  const R = BALANCE.rewards;
  const understood = b.results.filter((r) => r.how === 'understood').map((r) => r.id);
  const broken = b.results.filter((r) => r.how === 'broken').map((r) => r.id);
  const boss = b.kind === 'boss';
  let coin = broken.length * R.breakCoin + understood.length * R.understandCoin;
  if (b.kind === 'elite') coin += R.eliteCoin;
  if (boss && broken.length) coin += R.bossCoin;
  const firstUnderstood = understood[0] ? b.foes.find((f) => f.id === understood[0]) : null;
  const trade = !firstUnderstood ? null : boss ? BOSS_TRADE : typeCode(firstUnderstood.profile);
  const owned = !!trade && g.run.trades.includes(trade);
  const full = g.run.trades.length >= BALANCE.trades.slots;
  // the boss ends the Spread, so no card pick after her
  const cards = boss
    ? []
    : shuffle(
        g.rng.run,
        REWARD_POOL.map((c) => ({ ...c })),
      ).slice(0, R.cardChoices);
  let keepsake: string | null = null;
  if (b.kind === 'elite' || (boss && broken.length)) keepsake = randomKeepsake(g);
  if (boss && understood.length && !g.run.keepsakes.includes(BOSS_KEEPSAKE)) {
    keepsake = BOSS_KEEPSAKE;
    g.run.keepsakes.push(BOSS_KEEPSAKE);
  }
  let understanding = understood.length * R.understandPoints;
  if (boss) {
    understanding += R.bossBeaten + (understood.length ? R.bossUnderstood : 0);
    g.run.boss.mask = typeCode(b.foes[0].profile); // her mask at the end, after phase 2
  }
  g.run.coin += coin;
  g.run.understanding += understanding;
  for (const id of understood) if (!g.run.understoodIds.includes(id)) g.run.understoodIds.push(id);
  if (trade && !owned && !full) g.run.trades.push(trade);
  g.reward = {
    coin,
    cards,
    trade,
    understood,
    broken,
    understanding,
    picked: boss,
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
