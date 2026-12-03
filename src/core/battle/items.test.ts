import { describe, expect, it } from 'vitest';
import { BALANCE, type Intent } from '../content/balance';
import { PAIR } from '../cards/evaluator';
import { newGame, type GameState } from '../game';
import { axisView, revealedCount } from '../reads';
import { finishBattle, pickReward, swapTrade } from '../run/rewards';
import { enterNode, leaveBattle, pickStarter, startRun } from '../run/map';
import {
  battle,
  cardCost,
  castCard,
  challengeChance,
  clockmakerCycle,
  commitCard,
  endTurn,
  foeById,
  leanAt,
  lockRead,
  oddsFor,
  placeClaim,
  playHand,
  previewHand,
  resolveLiar,
  runFoes,
  setPrediction,
  startBattle,
  tellMult,
  tilt,
  playArcana,
} from './battle';
import type { CardInst } from './types';

interface Kit {
  trades?: string[];
  keepsakes?: string[];
  arcana?: string[];
  self?: number;
}

function duel(foe = 'penhallow', kit: Kit = {}, seed = 1): GameState {
  const g = newGame(seed);
  g.run.trades = kit.trades ?? [];
  g.run.keepsakes = kit.keepsakes ?? [];
  g.run.arcana = kit.arcana ?? [];
  if (kit.self) g.run.self = kit.self;
  startBattle(g, { kind: 'duel', name: 'Test', foes: [foe], tutorial: foe === 'penhallow' });
  return g;
}

let uid = 9000;
function give(g: GameState, def: string, rank = 9, suit = 0): CardInst {
  const c: CardInst = { def, rank, suit, uid: uid++ };
  battle(g).piles.hand.push(c);
  return c;
}

function plan(g: GameState, id: string, intent: Intent): void {
  const f = foeById(battle(g), id);
  f.intent = intent;
  f.viceMove = false;
  f.intentSeen = false;
}

function dropGifts(g: GameState): void {
  const p = battle(g).piles;
  p.hand = p.hand.filter((c) => !c.gift);
}

function nextTurn(g: GameState): void {
  dropGifts(g);
  endTurn(g);
  runFoes(g);
}

describe('Trades', () => {
  it('INTJ Clockmaker: a J cycle shows after six moves and sharpens the odds', () => {
    const g = duel('penhallow', { trades: ['INTJ'] });
    const f = foeById(battle(g), 'penhallow');
    expect(clockmakerCycle(g, f)).toBe(false);
    f.history = [...f.cycle, ...f.cycle];
    f.cycleIdx = 6;
    f.read = true;
    expect(clockmakerCycle(g, f)).toBe(true);
    const odds = oddsFor(g, 'penhallow')!;
    expect(odds[f.cycle[0]]).toBeGreaterThan(0.75);
  });

  it('INTP Cartographer: a lean shows after one net tell', () => {
    const g = duel('penhallow', { trades: ['INTP'] });
    const f = foeById(battle(g), 'penhallow');
    f.dossier.ev.ei = [1, 0];
    expect(leanAt(g)).toBe(1);
    expect(axisView(f.dossier, 'ei', leanAt(g)).state).toBe('leaning');
    expect(axisView(f.dossier, 'ei', leanAt(duel())).state).toBe('unknown');
  });

  it('ENTJ Admiral: +25% Pressure against a sitter below half Composure', () => {
    const g = duel('penhallow', { trades: ['ENTJ'] });
    const b = battle(g);
    commitCard(g, give(g, 'needle', 9, 0).uid);
    const full = previewHand(g)!.total;
    foeById(b, 'penhallow').composure = 10;
    expect(previewHand(g)!.total).toBe(Math.round(full * BALANCE.trades.admiralMult));
  });

  it('ENTP Barrister: the first wrong call each battle costs nothing', () => {
    const g = duel('penhallow', { trades: ['ENTP'] });
    battle(g).insight = 3;
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'guard');
    nextTurn(g);
    expect(battle(g).insight).toBe(3);
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'guard');
    nextTurn(g);
    expect(battle(g).insight).toBe(2);
  });

  it("INFJ Oracle: each turn one sitter's intent is shown", () => {
    const g = duel('penhallow', { trades: ['INFJ'] });
    expect(foeById(battle(g), 'penhallow').intentSeen).toBe(true);
    expect(g.events.some((e) => e.type === 'item' && e.name.includes('Oracle'))).toBe(true);
  });

  it('INFP Poet: +1 Insight whenever a sitter tilts', () => {
    const g = duel('penhallow', { trades: ['INFP'] });
    tilt(g, foeById(battle(g), 'penhallow'));
    expect(battle(g).insight).toBe(2);
  });

  it('ENFJ Preacher: Understanding heals 10', () => {
    const g = duel('penhallow', { trades: ['ENFJ'], self: 40 });
    lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F', jp: 'J' }, 2);
    expect(g.run.self).toBe(50);
  });

  it('ENFP Showman: 50% more tells', () => {
    expect(
      tellMult(
        duel('penhallow', { trades: ['ENFP'] }),
        battle(duel('penhallow', { trades: ['ENFP'] })),
      ),
    ).toBe(1.5);
    expect(tellMult(duel(), battle(duel()))).toBe(1);
  });

  it('ISTJ Notary: tell events carry honest or false for the log', () => {
    const g = duel('vane', { trades: ['ISTJ'] });
    const tells = g.events.filter((e) => e.type === 'tell' && e.kind === 'intent');
    for (const e of tells) if (e.type === 'tell') expect(typeof e.honest).toBe('boolean');
  });

  it('ISFJ Governess: countering a PRESS heals 2', () => {
    const g = duel('penhallow', { trades: ['ISFJ'], self: 50 });
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'press');
    nextTurn(g);
    expect(g.run.self).toBe(
      50 - Math.floor(BALANCE.tutorial.press / 2) + BALANCE.trades.governessHeal,
    );
  });

  it('ESTJ Magistrate: the first caught lie each battle costs nothing', () => {
    const g = duel('penhallow', { trades: ['ESTJ'] });
    battle(g).piles.hand = [];
    commitCard(g, give(g, 'needle', 2, 0).uid);
    commitCard(g, give(g, 'needle', 9, 1).uid);
    placeClaim(g, PAIR, undefined, true);
    resolveLiar(g, 'show');
    expect(g.run.self).toBe(60);
  });

  it('ESFJ Innkeeper: each sitter starts with one letter revealed', () => {
    const g = duel('vane', { trades: ['ESFJ'] });
    expect(revealedCount(foeById(battle(g), 'vane').dossier)).toBe(1);
  });

  it('ISTP Locksmith: the first ability each turn is free', () => {
    const g = duel('penhallow', { trades: ['ISTP'] });
    const b = battle(g);
    const a = give(g, 'coldRead');
    expect(cardCost(g, a)).toBe(0);
    castCard(g, a.uid);
    expect(b.nerve).toBe(3);
    const c = give(g, 'coldRead');
    expect(cardCost(g, c)).toBe(1);
  });

  it('ISFP Painter: claims are challenged 30% less', () => {
    const plain = duel('vane');
    const painted = duel('vane', { trades: ['ISFP'] });
    const p1 = challengeChance(plain, foeById(battle(plain), 'vane'), PAIR, 2);
    const p2 = challengeChance(painted, foeById(battle(painted), 'vane'), PAIR, 2);
    expect(p2).toBeCloseTo(Math.max(BALANCE.liar.min, p1 * BALANCE.trades.painterMult));
  });

  it('ESTP Prizefighter: breaking Guard with a Hand gives +2 Insight', () => {
    const g = duel('penhallow', { trades: ['ESTP'] });
    foeById(battle(g), 'penhallow').guard = 4;
    battle(g).piles.hand = [];
    commitCard(g, give(g, 'needle', 9, 0).uid);
    playHand(g);
    expect(battle(g).insight).toBe(1 + BALANCE.trades.prizefighterInsight);
  });

  it('ESFP Busker: +1 Nerve each turn', () => {
    const g = duel('penhallow', { trades: ['ESFP'] });
    expect(battle(g).nerve).toBe(4);
    nextTurn(g);
    expect(battle(g).nerve).toBe(4);
  });
});

describe('Keepsakes', () => {
  it('Cracked Monocle: only the first ability of the battle is free', () => {
    const g = duel('penhallow', { keepsakes: ['monocle'] });
    const b = battle(g);
    castCard(g, give(g, 'coldRead').uid);
    expect(b.nerve).toBe(3);
    nextTurn(g);
    castCard(g, give(g, 'coldRead').uid);
    expect(b.nerve).toBe(2);
  });

  it("Widow's Thimble and the Widow's Watch: +1 Nerve on turn 1 only", () => {
    const g = duel('penhallow', { keepsakes: ['thimble', 'watch'] });
    expect(battle(g).nerve).toBe(5);
    nextTurn(g);
    expect(battle(g).nerve).toBe(3);
  });

  it('Lucky Penny: start each battle with Insight 2', () => {
    expect(battle(duel('penhallow', { keepsakes: ['penny'] })).insight).toBe(2);
  });

  it("Solenne's Veil: one wrong call per battle is ignored", () => {
    const g = duel('penhallow', { keepsakes: ['veil'] });
    battle(g).insight = 3;
    plan(g, 'penhallow', 'press');
    setPrediction(g, 'penhallow', 'probe');
    nextTurn(g);
    expect(battle(g).insight).toBe(3);
  });
});

describe('Arcana', () => {
  it('The Fool reveals a letter of every sitter and is used up', () => {
    const g = newGame(2);
    g.run.arcana = ['m00'];
    startBattle(g, { kind: 'table', name: 'T', foes: ['vane', 'quill'] });
    playArcana(g, 'm00');
    for (const f of battle(g).foes) expect(revealedCount(f.dossier)).toBe(1);
    expect(g.run.arcana).toEqual([]);
  });

  it('The Magician changes a card to any rank', () => {
    const g = duel('penhallow', { arcana: ['m01'] });
    const c = give(g, 'needle', 3, 0);
    playArcana(g, 'm01', { uid: c.uid, rank: 14 });
    expect(c.rank).toBe(14);
  });

  it('Wheel of Fortune discards the hand and draws 5 (a discarded gift still tilts)', () => {
    const g = duel('penhallow', { arcana: ['m10'] });
    const gift = give(g, 'cupOfTea', 2, 1);
    gift.gift = 'penhallow';
    playArcana(g, 'm10');
    expect(battle(g).piles.hand.length).toBe(5);
    expect(foeById(battle(g), 'penhallow').tiltLeft).toBeGreaterThan(0);
  });

  it('The Hanged Man shows every intent, gives +2 Insight and skips casting', () => {
    const g = duel('penhallow', { arcana: ['m12'] });
    playArcana(g, 'm12');
    const b = battle(g);
    expect(b.insight).toBe(3);
    expect(foeById(b, 'penhallow').intentSeen).toBe(true);
    expect(castCard(g, give(g, 'pokerFace').uid)).toBe('skipped');
  });

  it('The Star heals 15, up to the cap', () => {
    const g = duel('penhallow', { arcana: ['m17'], self: 30 });
    playArcana(g, 'm17');
    expect(g.run.self).toBe(45);
  });

  it("can't use an Arcana you don't hold", () => {
    expect(playArcana(duel(), 'm17')).toBe('arcana');
  });
});

describe('gift cards', () => {
  it("Lady Hale's Calling Card: +1 Nerve when cast, a tilt when discarded", () => {
    const g = duel('hale');
    nextTurn(g);
    const b = battle(g);
    // nextTurn dropped the turn-1 hand; the gift arrives at the start of turn 2
    const gift = b.piles.hand.find((c) => c.gift === 'hale')!;
    expect(gift.def).toBe('callingCard');
    castCard(g, gift.uid);
    expect(b.nerve).toBe(4);
    const h = duel('hale', {}, 2);
    endTurn(h);
    runFoes(h);
    endTurn(h);
    expect(foeById(battle(h), 'hale').tiltLeft).toBeGreaterThan(0);
  });
});

describe('tables and rewards', () => {
  it('a table of two is won when both are Broken or Understood, in any mix', () => {
    const g = newGame(3);
    startBattle(g, { kind: 'table', name: 'T', foes: ['vane', 'quill'] });
    const b = battle(g);
    expect(b.foes.length).toBe(2);
    const vane = foeById(b, 'vane');
    vane.composure = 1;
    commitCard(g, give(g, 'needle', 9, 0).uid);
    playHand(g, 'vane');
    expect(vane.status).toBe('broken');
    expect(b.phase).toBe('player');
    const q = foeById(b, 'quill').profile;
    lockRead(g, 'quill', { ei: q.ei, sn: q.sn, tf: q.tf, jp: q.jp }, q.vice);
    expect(b.phase).toBe('won');
    expect(b.results.map((r) => r.how).sort()).toEqual(['broken', 'understood']);
  });

  it('a Hand at a table needs a target', () => {
    const g = newGame(4);
    startBattle(g, { kind: 'table', name: 'T', foes: ['vane', 'quill'] });
    commitCard(g, give(g, 'needle', 9, 0).uid);
    expect(playHand(g)).toBe('target');
  });

  it('with three Trades worn, a new one waits for a swap', () => {
    const g = duel('penhallow', { trades: ['INTJ', 'ISTP', 'ENFP'] });
    lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F', jp: 'J' }, 2);
    finishBattle(g);
    expect(g.reward!.tradePending).toBe(true);
    expect(g.run.trades).toEqual(['INTJ', 'ISTP', 'ENFP']);
    swapTrade(g, 'ENFP');
    expect(g.run.trades).toEqual(['INTJ', 'ISTP', 'ISFJ']);
    expect(g.reward!.tradePending).toBe(false);
  });

  it('elites give a Keepsake', () => {
    const g = newGame(5);
    startBattle(g, { kind: 'elite', name: 'III Root', foes: ['ashgrove'] });
    const f = foeById(battle(g), 'ashgrove');
    lockRead(
      g,
      'ashgrove',
      { ei: f.profile.ei, sn: f.profile.sn, tf: f.profile.tf, jp: f.profile.jp },
      f.profile.vice,
    );
    finishBattle(g);
    expect(g.reward!.keepsake).toBeTruthy();
    expect(g.run.keepsakes.length).toBe(1);
    expect(g.reward!.coin).toBe(BALANCE.rewards.understandCoin + BALANCE.rewards.eliteCoin);
  });

  it('after the reward, the next battle is a table of two sitters not met yet', () => {
    const g = startRun(3);
    pickStarter(g, 'INTJ');
    enterNode(g, 'IV');
    lockRead(g, 'penhallow', { ei: 'I', sn: 'S', tf: 'F', jp: 'J' }, 2);
    finishBattle(g);
    leaveBattle(g);
    expect(g.battle!.kind).toBe('duel');
    pickReward(g, null);
    leaveBattle(g);
    expect(g.stop.at).toBe('map');
    enterNode(g, 'I+II');
    const b = battle(g);
    expect(b.kind).toBe('table');
    expect(b.foes.length).toBe(2);
    expect(b.foes.map((f) => f.id)).not.toContain('penhallow');
    expect(g.reward).toBeNull();
    expect(g.run.self).toBeLessThanOrEqual(60);
  });
});
