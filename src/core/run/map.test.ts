import { describe, expect, it } from 'vitest';
import { BALANCE } from '../content/balance';
import { CARD_DEFS } from '../content/cards';
import { baseCost, battle, castCard, endTurn, foeById, lockRead, runFoes } from '../battle/battle';
import { playBattle } from '../battle/bot';
import type { GameState } from '../game';
import { AXES } from '../sitters/profile';
import { finishBattle, pickReward, swapTrade } from './rewards';
import {
  availableNodes,
  beginBoss,
  enterNode,
  leaveBattle,
  leaveStop,
  pickStarter,
  runSummary,
  startRun,
} from './map';
import { buyCard, buyTrade, drawReading, removeCard, sellTrade } from './shop';
import { chooseEvent, eventOptions, restHeal, restStudy, restUpgrade } from './stops';
import { deserialize, serialize } from './save';

function begun(seed: number, runNumber = 1): GameState {
  const g = startRun(seed, { runNumber });
  pickStarter(g, 'INTJ');
  return g;
}

// win the current battle on the spot and move back to the map
function winNow(g: GameState): void {
  const b = battle(g);
  for (const f of b.foes) {
    f.status = 'broken';
    b.results.push({ id: f.id, how: 'broken' });
  }
  b.phase = 'won';
  finishBattle(g);
  pickReward(g, null);
  swapTrade(g, null);
  leaveBattle(g);
}

function toStep(g: GameState, step: number, pickId?: string): void {
  while (g.run.map.step < step) {
    const n = availableNodes(g)[0];
    enterNode(g, n.id);
    if (g.battle) winNow(g);
    else {
      if (g.stop.at === 'event') chooseEvent(g, eventOptions(g)[0].id, 0);
      leaveStop(g);
    }
  }
  if (pickId) enterNode(g, pickId);
}

describe('starting a run', () => {
  it('offers the two open starter Trades and locks the others', () => {
    const g = startRun(1);
    expect(g.stop).toEqual({ at: 'starter', options: ['INTJ', 'ISTP'] });
    expect(pickStarter(g, 'ENFP')).toBe(false);
    expect(pickStarter(g, 'ISTP')).toBe(true);
    expect(g.run.trades).toEqual(['ISTP']);
    expect(g.stop.at).toBe('map');
  });

  it('lays out the Spread with Penhallow at IV on run 1 and no repeated sitters', () => {
    const g = begun(2);
    expect(g.run.map.nodes.map((n) => n.id)).toEqual([
      'IV',
      'I+II',
      'V',
      'III',
      'VI',
      'VII',
      'VIII',
      'IX',
      'X',
    ]);
    const foes = g.run.map.nodes.flatMap((n) => n.foes);
    expect(foes[0]).toBe('penhallow');
    expect(new Set(foes).size).toBe(foes.length);
    expect(foes.at(-1)).toBe('solenne');
    enterNode(g, 'IV');
    expect(battle(g).tutorial).toBe(true);
  });

  it('from run 2, IV is a normal duel with any roster sitter', () => {
    const g = begun(2, 2);
    enterNode(g, 'IV');
    expect(battle(g).tutorial).toBe(false);
  });
});

describe('the map', () => {
  it('only opens the cards at the current step, and a fork closes the other card', () => {
    const g = begun(3);
    expect(enterNode(g, 'X')).toBe(false);
    toStep(g, 2);
    expect(availableNodes(g).map((n) => n.id)).toEqual(['V', 'III']);
    enterNode(g, 'III');
    expect(battle(g).kind).toBe('elite');
    winNow(g);
    expect(g.run.map.step).toBe(3);
    expect(g.run.map.path).toEqual(['IV', 'I+II', 'III']);
    expect(g.run.keepsakes.length).toBe(1);
  });

  it('VII seats two tougher sitters', () => {
    const g = begun(4);
    toStep(g, 4, 'VII');
    const b = battle(g);
    expect(b.foes.length).toBe(2);
    for (const f of b.foes) {
      expect(f.maxComposure).toBeGreaterThanOrEqual(
        Math.round(BALANCE.tiers.table.composure[0] * BALANCE.map.lateTable.foeComposure),
      );
    }
  });

  it('a run saved on the map loads back the same and plays on the same', () => {
    const g = begun(5);
    toStep(g, 3);
    const back = deserialize(serialize(g, 0))!;
    expect(back).toEqual(g);
    toStep(g, 5);
    toStep(back, 5);
    expect(JSON.stringify(back)).toBe(JSON.stringify(g));
  });
});

describe('the Cartomancer', () => {
  it('reads for free, shapes the next battle, shows the boss, and charges to reshuffle', () => {
    const g = begun(6);
    toStep(g, 2, 'V');
    expect(g.stop.at).toBe('cartomancer');
    g.run.coin = 1;
    expect(drawReading(g)).toBeNull();
    expect(g.run.coin).toBe(1);
    expect(g.run.boss.known).toBe(true);
    expect(g.run.boss.hint).toBeTruthy();
    expect(g.run.nextMods).not.toBeNull();
    expect(drawReading(g)).toBe('coin');
    g.run.coin = 10;
    expect(drawReading(g)).toBeNull();
    expect(g.run.coin).toBe(10 - BALANCE.shop.reshufflePrice);
    leaveStop(g);
    toStep(g, 4, 'VII');
    expect(g.run.nextMods).toBeNull();
  });

  it('sells cards and Trades, asks for a swap when slots are full, and removes once', () => {
    const g = begun(7);
    toStep(g, 2, 'V');
    if (g.stop.at !== 'cartomancer') throw new Error('not at the Cartomancer');
    g.run.coin = 100;
    const deck = g.run.deck.length;
    expect(buyCard(g, 0)).toBeNull();
    expect(buyCard(g, 0)).toBe('sold');
    expect(g.run.deck.length).toBe(deck + 1);
    const code = g.stop.shop.trade!.item;
    g.run.trades = ['ENTP', 'ESTP', 'ESFP', 'ISFJ'].filter((c) => c !== code).slice(0, 3);
    expect(buyTrade(g)).toBe('swap');
    expect(buyTrade(g, g.run.trades[1])).toBeNull();
    expect(g.run.trades[1]).toBe(code);
    expect(removeCard(g, 0)).toBeNull();
    expect(removeCard(g, 0)).toBe('sold');
    expect(g.run.coin).toBeLessThan(100);
  });
});

describe('the Rest and the Pawnshop', () => {
  it('heals 30%, upgrades a card, or studies the boss', () => {
    const g = begun(8);
    toStep(g, 3, 'VI');
    g.run.self = 20;
    expect(restHeal(g)).toBe(true);
    expect(g.run.self).toBe(20 + Math.floor(60 * BALANCE.rest.healFrac));
    expect(restHeal(g)).toBe(false);

    const g2 = begun(8);
    toStep(g2, 3, 'VI');
    const i = g2.run.deck.findIndex((c) => c.def === 'provoke');
    expect(restUpgrade(g2, i)).toBe(true);
    expect(baseCost(g2.run.deck[i])).toBe(CARD_DEFS.provoke.cost - 1);

    const g3 = begun(8);
    toStep(g3, 3, 'VI');
    expect(restStudy(g3)).toBe(true);
    const axis = g3.run.boss.studied[0];
    leaveStop(g3);
    toStep(g3, 6, 'X');
    beginBoss(g3);
    const f = foeById(battle(g3), 'solenne');
    expect(f.dossier.revealed[axis]).toBe(g3.run.boss.mask[AXES.indexOf(axis)]);
  });

  it('the Pawnshop buys one Trade per visit', () => {
    const g = begun(9);
    toStep(g, 5, 'VIII');
    const coin = g.run.coin;
    expect(sellTrade(g, 'INTJ')).toBeNull();
    expect(g.run.coin).toBe(coin + BALANCE.pawn.sellTrade);
    expect(g.run.trades).not.toContain('INTJ');
    expect(sellTrade(g, 'INTJ')).toBe('sold');
  });
});

describe('story events', () => {
  it('every event resolves with each of its choices', () => {
    for (let seed = 1; seed < 40; seed++) {
      const g = begun(seed);
      toStep(g, 5, 'IX');
      if (g.stop.at !== 'event') throw new Error('no event');
      const opts = eventOptions(g);
      expect(opts.length).toBeGreaterThan(0);
      const pick = opts[opts.length - 1];
      expect(chooseEvent(g, pick.id, pick.id === 'guess' ? 1 : 0)).toBe(true);
      expect(g.stop.event.resolved).toBe(true);
      expect(g.run.self).toBeGreaterThan(0);
    }
  });

  it("the widow gives her husband's watch if you Understood her", () => {
    for (let seed = 1; seed < 60; seed++) {
      const g = begun(seed);
      g.run.understoodIds.push('penhallow');
      toStep(g, 5, 'IX');
      if (g.stop.at !== 'event' || g.stop.event.id !== 'watch') continue;
      const self = g.run.self;
      chooseEvent(g, 'take');
      expect(g.run.keepsakes).toContain('watch');
      expect(g.run.self).toBe(self);
      return;
    }
    throw new Error('no seed rolled the watch');
  });
});

describe('the boss', () => {
  function bossFight(seed: number) {
    const g = begun(seed);
    toStep(g, 6, 'X');
    expect(g.stop.at).toBe('bossIntro');
    beginBoss(g);
    return g;
  }

  it('phase 1 hides every tell and refuses Understand; phase 2 re-rolls 2 letters and probes', () => {
    const g = bossFight(10);
    const b = battle(g);
    const f = foeById(b, 'solenne');
    expect(f.maxComposure).toBe(320);
    expect(f.tell).toBeNull();
    const guess = { ei: f.profile.ei, sn: f.profile.sn, tf: f.profile.tf, jp: f.profile.jp };
    expect(lockRead(g, 'solenne', guess, 4)).toBe('read');

    // knock her to just above half, then a Needle takes her under
    f.composure = 162;
    f.guard = 0;
    b.nerve = 3;
    b.piles.hand.push({ def: 'needle', rank: 11, suit: 0, uid: b.nextUid++ });
    castCard(g, b.nextUid - 1, 'solenne');
    expect(f.boss!.phase).toBe(2);
    expect(f.boss!.rerolled.length).toBe(BALANCE.boss.rerollLetters);
    expect(f.read).toBe(false);
    for (const a of f.boss!.rerolled) expect(f.dossier.revealed[a]).toBeUndefined();
    expect(g.events.some((e) => e.type === 'phase')).toBe(true);

    endTurn(g);
    runFoes(g);
    expect(f.intent).toBe('probe');
    expect(f.tell).not.toBeNull();
  });

  it('Understanding her in phase 2 gives The Oracle, her Veil and the boss Understanding', () => {
    const g = bossFight(11);
    const b = battle(g);
    const f = foeById(b, 'solenne');
    f.composure = 100;
    f.boss = { phase: 2, phase2Turns: 1, rerolled: [] };
    const guess = { ei: f.profile.ei, sn: f.profile.sn, tf: f.profile.tf, jp: f.profile.jp };
    expect(lockRead(g, 'solenne', guess, 4)).toBe('understood');
    expect(b.phase).toBe('won');
    finishBattle(g);
    expect(g.reward).toMatchObject({ trade: 'INFJ', keepsake: 'veil', picked: true });
    expect(g.reward!.understanding).toBe(
      BALANCE.rewards.understandPoints +
        BALANCE.rewards.bossBeaten +
        BALANCE.rewards.bossUnderstood,
    );
    swapTrade(g, null);
    leaveBattle(g);
    expect(g.stop).toMatchObject({ at: 'end', won: true });
    const s = runSummary(g);
    expect(s.won).toBe(true);
    expect(s.boss.how).toBe('understood');
  });
});

describe('a whole run, played by the bot', () => {
  it('reaches the end of the Spread or a loss without getting stuck', () => {
    for (const seed of [1, 2, 3]) {
      const g = begun(seed);
      for (let guard = 0; guard < 40; guard++) {
        const s = g.stop;
        if (s.at === 'end' || g.battle?.phase === 'lost') break;
        if (g.battle) {
          playBattle(g, 'reader', 80);
          if (battle(g).phase !== 'won') break;
          finishBattle(g);
          pickReward(g, 0);
          swapTrade(g, null);
          leaveBattle(g);
        } else if (s.at === 'map') enterNode(g, availableNodes(g)[0].id);
        else if (s.at === 'bossIntro') beginBoss(g);
        else if (s.at === 'rest') {
          restHeal(g);
          leaveStop(g);
        } else if (s.at === 'event') {
          chooseEvent(g, eventOptions(g)[0].id, 1);
          leaveStop(g);
        } else leaveStop(g);
      }
      const done =
        g.stop.at === 'end' || g.battle?.phase === 'lost' || g.battle?.phase === 'player';
      expect(done).toBe(true);
    }
  });
});
