import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { battle, lockRead, startBattle } from '../battle/battle';
import { playBattle } from '../battle/bot';
import { newGame } from '../game';
import { finishBattle, pickReward } from './rewards';
import { deserialize, serialize } from './save';

function tutorial(seed: number) {
  const g = newGame(seed);
  startBattle(g, { kind: 'duel', name: 'IV Past', foes: ['penhallow'], tutorial: true });
  return g;
}

describe('rewards', () => {
  it('Understand pays 6 coin, her Trade and 1 Understanding; the card pick adds to the deck', () => {
    const g = tutorial(3);
    lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F', jp: 'J' }, 2);
    finishBattle(g);
    expect(g.reward).toMatchObject({
      coin: BALANCE.rewards.understandCoin,
      trade: 'ISFJ',
      understanding: 1,
    });
    expect(g.run.trades).toEqual(['ISFJ']);
    expect(g.reward!.cards.length).toBe(3);
    const size = g.run.deck.length;
    pickReward(g, 0);
    expect(g.run.deck.length).toBe(size + 1);
    pickReward(g, 1);
    expect(g.run.deck.length).toBe(size + 1);
  });

  it('Break pays 12 coin and no Trade', () => {
    const g = tutorial(4);
    playBattle(g, 'brawler');
    expect(battle(g).phase).toBe('won');
    finishBattle(g);
    expect(g.reward).toMatchObject({ coin: BALANCE.rewards.breakCoin, trade: null });
  });
});

describe('save', () => {
  it('a run mid-battle survives a save and load round trip', () => {
    const g = tutorial(5);
    playBattle(g, 'reader', 2);
    const text = serialize(g, 0);
    const back = deserialize(text)!;
    expect(back).toEqual(g);
    // and keeps playing the same way
    playBattle(g, 'reader');
    playBattle(back, 'reader');
    expect(JSON.stringify(back)).toBe(JSON.stringify(g));
  });

  it('old or broken saves are ignored', () => {
    expect(deserialize(null)).toBeNull();
    expect(deserialize('{nope')).toBeNull();
    expect(deserialize(JSON.stringify({ version: 1, game: {} }))).toBeNull();
  });
});
