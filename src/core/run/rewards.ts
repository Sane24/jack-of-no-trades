import { BALANCE } from '../content/balance';
import { REWARD_POOL } from '../content/cards';
import { battle } from '../battle/battle';
import { type GameState } from '../game';
import { shuffle } from '../rng';
import { typeCode } from '../sitters/profile';

// turns a won battle into its rewards (coin and Trade are applied now, the card waits for a pick)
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
  const cards = shuffle(
    g.rng.run,
    REWARD_POOL.map((c) => ({ ...c })),
  ).slice(0, R.cardChoices);
  g.run.coin += coin;
  if (trade && !g.run.trades.includes(trade) && g.run.trades.length < 3) g.run.trades.push(trade);
  g.reward = {
    coin,
    cards,
    trade,
    understood,
    broken,
    understanding: understood.length * R.understandPoints,
    picked: false,
  };
}

// pick one of the offered cards (or null to skip)
export function pickReward(g: GameState, index: number | null): void {
  const r = g.reward;
  if (!r || r.picked) return;
  if (index !== null && r.cards[index]) g.run.deck.push({ ...r.cards[index] });
  r.picked = true;
}
