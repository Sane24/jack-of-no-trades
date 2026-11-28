import { describe, expect, it } from 'vitest';
import { BALANCE, type Intent } from '../content/balance';
import { FULL_HOUSE, PAIR, TRIPS } from '../cards/evaluator';
import { newGame, type GameState } from '../game';
import { revealedCount } from '../reads';
import {
  battle,
  castCard,
  commitCard,
  endTurn,
  foeById,
  lockRead,
  oddsFor,
  placeClaim,
  playHand,
  resolveLiar,
  runFoes,
  setPrediction,
  startBattle,
} from './battle';
import { playBattle } from './bot';
import { claimPressure } from './claims';
import type { CardInst } from './types';

function duel(foe = 'penhallow', seed = 1, tutorial = foe === 'penhallow'): GameState {
  const g = newGame(seed);
  startBattle(g, { kind: 'duel', name: 'Test', foes: [foe], tutorial });
  return g;
}

let uid = 5000;
function give(g: GameState, def: string, rank = 9, suit = 0): CardInst {
  const c: CardInst = { def, rank, suit, uid: uid++ };
  battle(g).piles.hand.push(c);
  return c;
}

function clearHand(g: GameState): void {
  battle(g).piles.hand = [];
}

// take Penhallow's gift out of hand so discarding it doesn't tilt her
function dropGift(g: GameState): void {
  const p = battle(g).piles;
  p.hand = p.hand.filter((c) => !c.gift);
}

// set what the sitter will do at the end of this turn
function plan(g: GameState, id: string, intent: Intent): void {
  const f = foeById(battle(g), id);
  f.intent = intent;
  f.viceMove = false;
  f.intentSeen = false;
}

describe('tutorial duel setup', () => {
  it('Penhallow is ISFJ, Pride, tutorial Composure; Jack starts with Self 60, Insight 1, Nerve 3, 5 cards', () => {
    const g = duel();
    const b = battle(g);
    const f = b.foes[0];
    expect(f.profile).toMatchObject({ ei: 'I', sn: 'S', tf: 'F', jp: 'J', vice: 2 });
    expect(f.composure).toBe(BALANCE.tutorial.composure);
    expect(g.run.self).toBe(60);
    expect(b.insight).toBe(1);
    expect(b.nerve).toBe(3);
    expect(b.piles.hand.length).toBe(5);
  });
});

describe('Insight and counters', () => {
  it('right calls build Insight across turns, wrong calls cost 1, a Hand spends it', () => {
    const g = duel();
    plan(g, 'penhallow', 'guard');
    setPrediction(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    expect(battle(g).insight).toBe(2);
    dropGift(g);
    plan(g, 'penhallow', 'guard');
    setPrediction(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    expect(battle(g).insight).toBe(3);
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    expect(battle(g).insight).toBe(2);
    clearHand(g);
    const c = give(g, 'needle', 7, 1);
    commitCard(g, c.uid);
    playHand(g);
    expect(battle(g).insight).toBe(1);
  });

  it('countered PRESS deals half Strain', () => {
    const g = duel();
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'press');
    endTurn(g);
    runFoes(g);
    expect(g.run.self).toBe(60 - Math.floor(BALANCE.tutorial.press / 2));
  });

  it('countered GUARD: the next Hand ignores that Guard', () => {
    const g = duel();
    plan(g, 'penhallow', 'guard');
    setPrediction(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    const f = foeById(battle(g), 'penhallow');
    expect(f.guard).toBe(BALANCE.tutorial.guard);
    clearHand(g);
    const c = give(g, 'needle', 9, 0);
    commitCard(g, c.uid);
    const before = f.composure;
    playHand(g);
    // Insight is 2 after the right call; her 6 Guard is ignored and left standing
    expect(before - f.composure).toBe((5 + 9) * 2);
    expect(f.guard).toBe(BALANCE.tutorial.guard);
  });

  it('countered PROBE: Jack sees their next intent for sure', () => {
    const g = duel();
    plan(g, 'penhallow', 'probe');
    setPrediction(g, 'penhallow', 'probe');
    endTurn(g);
    runFoes(g);
    const f = foeById(battle(g), 'penhallow');
    expect(f.intentSeen).toBe(true);
    const odds = oddsFor(g, 'penhallow')!;
    expect(odds[f.intent]).toBe(1);
  });

  it('an uncountered PROBE steals Insight, or Exposes a card when Insight is 1', () => {
    const g = duel();
    battle(g).insight = 3;
    plan(g, 'penhallow', 'probe');
    endTurn(g);
    runFoes(g);
    expect(battle(g).insight).toBe(2);
    const h = duel('penhallow', 2);
    plan(h, 'penhallow', 'probe');
    endTurn(h);
    runFoes(h);
    expect(battle(h).piles.hand.filter((c) => c.exposed).length).toBe(1);
  });

  it("Jack's Guard clears at the start of his turn", () => {
    const g = duel();
    battle(g).guard = 10;
    plan(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    expect(battle(g).guard).toBe(0);
  });
});

describe('tilt triggers and Vice moves', () => {
  it('Pride: discarding her gift card tilts her, and she Presses', () => {
    const g = duel();
    plan(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    const b = battle(g);
    expect(b.piles.hand.some((c) => c.gift === 'penhallow')).toBe(true);
    endTurn(g);
    const f = foeById(b, 'penhallow');
    expect(f.tiltLeft).toBe(BALANCE.tilt.turns);
    expect(f.viceMove).toBe(true);
    const self = g.run.self;
    runFoes(g);
    expect(g.run.self).toBe(self - f.pressValue);
  });

  it('casting the gift heals and does not tilt', () => {
    const g = duel();
    g.run.self = 50;
    plan(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    const gift = battle(g).piles.hand.find((c) => c.gift)!;
    castCard(g, gift.uid);
    expect(g.run.self).toBe(54);
    endTurn(g);
    expect(foeById(battle(g), 'penhallow').tiltLeft).toBe(0);
  });

  it('Envy: Jack gains 3+ Insight in one turn', () => {
    const g = duel('fenn');
    const b = battle(g);
    b.guard = 18;
    const c = give(g, 'reframe');
    castCard(g, c.uid);
    expect(b.insight).toBe(4);
    expect(foeById(b, 'fenn').tiltLeft).toBeGreaterThan(0);
  });

  it('Fear: a Hand of 50+ Pressure', () => {
    const g = duel('harrow');
    const b = battle(g);
    b.insight = 2;
    clearHand(g);
    commitCard(g, give(g, 'needle', 13, 0).uid);
    commitCard(g, give(g, 'needle', 13, 1).uid);
    playHand(g);
    expect(foeById(b, 'harrow').tiltLeft).toBeGreaterThan(0);
  });

  it('Sloth: 3 abilities in one turn; the shut down skips a turn', () => {
    const g = duel('wren');
    for (let i = 0; i < 3; i++) castCard(g, give(g, 'confirmationBias').uid);
    const f = foeById(battle(g), 'wren');
    expect(f.tiltLeft).toBeGreaterThan(0);
    expect(f.shutDownSkip).toBe(true);
    const self = g.run.self;
    endTurn(g);
    runFoes(g);
    expect(g.run.self).toBe(self);
  });

  it('Wrath: a Trick on them; Lash out doubles their PRESS', () => {
    const g = duel('ostrander');
    castCard(g, give(g, 'sunkCost').uid, 'ostrander');
    const f = foeById(battle(g), 'ostrander');
    expect(f.tiltLeft).toBeGreaterThan(0);
    const self = g.run.self;
    endTurn(g);
    runFoes(g);
    expect(self - g.run.self).toBe(f.pressValue * 2);
  });

  it('Vanity: a Hand breaks their Guard', () => {
    const g = duel('quill');
    const f = foeById(battle(g), 'quill');
    f.guard = 3;
    commitCard(g, give(g, 'needle', 9, 0).uid);
    playHand(g);
    expect(f.tiltLeft).toBeGreaterThan(0);
  });

  it('Avarice: losing all Guard; Hoard doubles their GUARD', () => {
    const g = duel('ashgrove');
    const f = foeById(battle(g), 'ashgrove');
    f.guard = 3;
    castCard(g, give(g, 'needle').uid, 'ashgrove');
    expect(f.tiltLeft).toBeGreaterThan(0);
    endTurn(g);
    runFoes(g);
    expect(f.guard).toBe(f.guardValue * 2);
  });

  it('Gluttony: no Hand for 2 turns', () => {
    const g = duel('marchetti');
    endTurn(g);
    runFoes(g);
    const f = foeById(battle(g), 'marchetti');
    expect(f.tiltLeft).toBe(0);
    endTurn(g);
    expect(f.tiltLeft).toBeGreaterThan(0);
  });

  it('Excess: countering their PRESS', () => {
    const g = duel('vane');
    plan(g, 'vane', 'press');
    setPrediction(g, 'vane', 'press');
    endTurn(g);
    runFoes(g);
    expect(foeById(battle(g), 'vane').tiltLeft).toBeGreaterThan(0);
  });

  it('Provoke: wrong gives 8 Guard and rules that Vice out; right tilts and reveals it', () => {
    const g = duel();
    const b = battle(g);
    b.nerve = 4;
    const f = foeById(b, 'penhallow');
    castCard(g, give(g, 'provoke').uid, 'penhallow', 5);
    expect(f.guard).toBe(BALANCE.cards.provokeWrongGuard);
    expect(f.dossier.viceCandidates.includes(5)).toBe(false);
    expect(f.tiltLeft).toBe(0);
    castCard(g, give(g, 'provoke').uid, 'penhallow', 2);
    expect(b.nerve).toBe(0);
    expect(f.tiltLeft).toBeGreaterThan(0);
    expect(f.dossier.viceRevealed).toBe(2);
  });
});

describe('Lock', () => {
  it('3 right letters make them Read: calls on them give +2', () => {
    const g = duel();
    const r = lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F' }, 0);
    expect(r).toBe('read');
    const f = foeById(battle(g), 'penhallow');
    expect(f.read).toBe(true);
    expect(revealedCount(f.dossier)).toBe(3);
    plan(g, 'penhallow', 'guard');
    setPrediction(g, 'penhallow', 'guard');
    endTurn(g);
    runFoes(g);
    expect(battle(g).insight).toBe(3);
  });

  it('4 letters and the Vice: Understood, the battle ends in peace', () => {
    const g = duel();
    expect(lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F', jp: 'J' }, 2)).toBe('understood');
    const b = battle(g);
    expect(b.phase).toBe('won');
    expect(b.results).toEqual([{ id: 'penhallow', how: 'understood' }]);
  });

  it('anything wrong: 8 Strain through Guard and they gain 10 Guard; once per turn', () => {
    const g = duel();
    const b = battle(g);
    b.guard = 20;
    expect(lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'T' }, 0)).toBe('wrong');
    expect(g.run.self).toBe(60 - BALANCE.lock.wrongStrain);
    expect(foeById(b, 'penhallow').guard).toBe(BALANCE.lock.wrongGuard);
    expect(lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F' }, 0)).toBe('locked');
  });

  it('fewer than 3 letters is not a lock', () => {
    const g = duel();
    expect(lockRead(g, 'penhallow', { ei: 'I' }, 0)).toBe('invalid');
    expect(battle(g).nerve).toBe(3);
  });
});

describe('Claims', () => {
  function claimSetup(cards: [number, number][]) {
    const g = duel();
    clearHand(g);
    for (const [rank, suit] of cards) commitCard(g, give(g, 'needle', rank, suit).uid);
    return g;
  }

  it('accepted: scores as the declared hand and spends Insight', () => {
    const g = claimSetup([
      [3, 0],
      [8, 1],
      [12, 2],
    ]);
    const b = battle(g);
    const f = foeById(b, 'penhallow');
    placeClaim(g, TRIPS, undefined, false);
    expect(f.composure).toBe(BALANCE.tutorial.composure - claimPressure(TRIPS, 3, 1));
    expect(b.insight).toBe(1);
    expect(b.phase).toBe('player');
  });

  it('Liar, Show, truth: they take double and are Exposed', () => {
    const g = claimSetup([
      [9, 0],
      [9, 1],
    ]);
    const f = foeById(battle(g), 'penhallow');
    f.guard = 10;
    placeClaim(g, PAIR, undefined, true);
    expect(battle(g).phase).toBe('liar');
    resolveLiar(g, 'show');
    expect(f.composure).toBe(BALANCE.tutorial.composure - claimPressure(PAIR, 2, 1) * 2);
    expect(f.guard).toBe(10);
    expect(f.fx.seeNext).toBe(true);
  });

  it('Liar, Show, lie: 10 Strain through Guard and suspicion rises', () => {
    const g = claimSetup([
      [2, 0],
      [9, 1],
    ]);
    const b = battle(g);
    b.guard = 30;
    placeClaim(g, FULL_HOUSE, undefined, true);
    resolveLiar(g, 'show');
    expect(g.run.self).toBe(50);
    expect(foeById(b, 'penhallow').suspicion).toBe(1);
  });

  it('Double down: backing off scores the claim and gives +2 Insight', () => {
    const g = claimSetup([
      [2, 0],
      [9, 1],
    ]);
    placeClaim(g, PAIR, undefined, true);
    resolveLiar(g, 'double', false);
    const b = battle(g);
    expect(foeById(b, 'penhallow').composure).toBe(
      BALANCE.tutorial.composure - claimPressure(PAIR, 2, 1),
    );
    expect(b.insight).toBe(1 + BALANCE.claims.backOffInsight);
  });

  it('Double down: holding on a lie costs 20, on the truth deals triple', () => {
    const g = claimSetup([
      [2, 0],
      [9, 1],
    ]);
    placeClaim(g, PAIR, undefined, true);
    resolveLiar(g, 'double', true);
    expect(g.run.self).toBe(40);
    const h = claimSetup([
      [9, 0],
      [9, 1],
    ]);
    placeClaim(h, PAIR, undefined, true);
    resolveLiar(h, 'double', true);
    expect(foeById(battle(h), 'penhallow').composure).toBe(
      BALANCE.tutorial.composure - claimPressure(PAIR, 2, 1) * 3,
    );
  });

  it('The Moon makes the claim stand and is used up', () => {
    const g = claimSetup([
      [2, 0],
      [9, 1],
    ]);
    g.run.arcana = ['m18'];
    placeClaim(g, FULL_HOUSE, undefined, true);
    resolveLiar(g, 'moon');
    expect(g.run.arcana).toEqual([]);
    expect(g.run.self).toBe(60);
    expect(foeById(battle(g), 'penhallow').composure).toBe(
      BALANCE.tutorial.composure - claimPressure(FULL_HOUSE, 2, 1),
    );
  });
});

describe('cast vs commit', () => {
  it('a committed card does not fire its ability; Echo fires when scored', () => {
    const g = duel();
    clearHand(g);
    const f = foeById(battle(g), 'penhallow');
    const read = give(g, 'coldRead', 7, 0);
    commitCard(g, read.uid);
    playHand(g);
    expect(revealedCount(f.dossier)).toBe(0);
    const h = duel();
    clearHand(h);
    const echo = give(h, 'echoOfTheFool', 9, 0);
    commitCard(h, echo.uid);
    playHand(h);
    expect(revealedCount(foeById(battle(h), 'penhallow').dossier)).toBe(1);
  });

  it('a Hand at most once per turn', () => {
    const g = duel();
    clearHand(g);
    commitCard(g, give(g, 'needle', 9, 0).uid);
    expect(playHand(g)).toBeNull();
    expect(commitCard(g, give(g, 'needle', 9, 1).uid)).toBe('used');
  });
});

describe('bots', () => {
  it('reader and brawler both finish the tutorial duel, the same way for the same seed', () => {
    for (const style of ['reader', 'brawler'] as const) {
      const a = duel('penhallow', 11);
      const b = duel('penhallow', 11);
      playBattle(a, style);
      playBattle(b, style);
      expect(['won', 'lost']).toContain(battle(a).phase);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });
});
