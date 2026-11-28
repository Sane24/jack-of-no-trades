import { BALANCE } from './content/balance';
import { READ_CARDS } from './content/cards';
import { equity } from './equity';
import type { GameState } from './game';
import { revealedCount } from './reads';
import { type Rng, makeRng } from './rng';
import { bucketOf, type Choice } from './sitters/policy';
import { canAct, isLive, liveCount } from './table/engine';
import {
  JACK_SEAT,
  dealOn,
  jackAct,
  jackLegal,
  jackShow,
  nextHand,
  oddsFor,
  playCard,
  setPrediction,
  stepSitter,
  table,
} from './table/session';

export type BotStyle = 'reader' | 'baseline';

export interface Bot {
  style: BotStyle;
  rng: Rng;
}

export function makeBot(style: BotStyle, seed: number): Bot {
  return { style, rng: makeRng(seed ^ 0x5eed) };
}

function jackBucket(g: GameState, bot: Bot) {
  const t = table(g);
  const h = t.hand!;
  const live = liveCount(h);
  const eq = equity(h.seats[JACK_SEAT].hole, h.board, live - 1, 200, bot.rng);
  return bucketOf(eq, live);
}

function callIt(g: GameState, bot: Bot): void {
  const t = table(g);
  const h = t.hand!;
  if (bot.style === 'reader') {
    // play Read cards on the sitter with the fewest revealed letters
    let guard = 0;
    while (guard++ < 10) {
      const idx = t.readHand.findIndex(
        (id) => READ_CARDS[id].cost <= t.nerve && ['coldRead', 'deepRead', 'barnum'].includes(id),
      );
      if (idx < 0) break;
      const targets = t.sitters
        .filter((s) => !h.seats[s.seat].out && revealedCount(s.dossier) < 4)
        .sort((a, b) => revealedCount(a.dossier) - revealedCount(b.dossier));
      if (!targets.length) break;
      if (playCard(g, idx, targets[0].id)) break;
    }
    for (const s of t.sitters) {
      if (!canAct(h.seats[s.seat])) continue;
      const odds = oddsFor(g, s.id);
      if (!odds.probs) continue;
      const p = odds.probs;
      const best: Choice =
        p.fold >= p.call && p.fold >= p.raise ? 'fold' : p.raise > p.call ? 'raise' : 'call';
      setPrediction(g, s.id, best);
    }
  }
  dealOn(g);
}

function jackMove(g: GameState, bot: Bot): void {
  const lg = jackLegal(g);
  const t = table(g);
  const h = t.hand!;
  const bucket = jackBucket(g, bot);
  if (bucket === 'WEAK' && lg.canFold) return jackAct(g, { kind: 'fold' });
  if (bucket === 'STRONG' && lg.canRaise) {
    const potNow = h.seats.reduce((a, s) => a + s.committed, 0);
    return jackAct(g, { kind: 'raise', to: h.currentBet + Math.round(potNow * 0.75) });
  }
  jackAct(g, lg.canCheck ? { kind: 'check' } : { kind: 'call' });
}

// advances the game by one decision; returns false when the table is over
export function botStep(g: GameState, bot: Bot): boolean {
  const t = table(g);
  switch (t.phase) {
    case 'callit':
      callIt(g, bot);
      return true;
    case 'betting':
      stepSitter(g);
      return true;
    case 'jack':
      jackMove(g, bot);
      return true;
    case 'showdown':
      jackShow(g);
      return true;
    case 'handover':
      nextHand(g, t.quotaReached);
      return true;
    case 'over':
      return false;
  }
}

export function playTable(g: GameState, bot: Bot, maxSteps = 5000): void {
  let n = 0;
  while (botStep(g, bot)) if (++n > maxSteps) throw new Error('table never ended');
}

export function jackIsLive(g: GameState): boolean {
  const h = table(g).hand;
  return !!h && isLive(h.seats[JACK_SEAT]);
}

export const BOT_RAISE_FRACTION = BALANCE.sizing.normal;
