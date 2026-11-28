import { CARD_DEFS } from '../content/cards';
import { TRIPS } from '../cards/evaluator';
import type { GameState } from '../game';
import { revealedCount } from '../reads';
import { mostLikely } from '../sitters/intent';
import { computePressure } from './pressure';
import {
  activeFoes,
  battle,
  castCard,
  commitCard,
  endTurn,
  knownGroupSuit,
  lockRead,
  oddsFor,
  playHand,
  resolveLiar,
  setPrediction,
  stepFoe,
} from './battle';
import type { CardInst, Foe } from './types';

export type BotStyle = 'reader' | 'brawler';

const READ_CARDS = ['coldRead', 'deepRead', 'barnum', 'echoOfTheFool'];

// best Hand from the cards in hand against a target, by Pressure
export function bestHand(
  cards: CardInst[],
  insight: number,
  groupSuit: number | null,
): { uids: number[]; total: number; category: number } {
  let best = { uids: [] as number[], total: -1, category: 0 };
  const n = cards.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let bits = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) bits++;
    if (bits > 5) continue;
    const pick = cards.filter((_, i) => mask & (1 << i));
    const calc = computePressure({ cards: pick, insight, groupSuit });
    if (calc.total > best.total)
      best = { uids: pick.map((c) => c.uid), total: calc.total, category: calc.category };
  }
  return best;
}

function weakestRead(foes: Foe[]): Foe | undefined {
  return [...foes].sort((a, b) => revealedCount(a.dossier) - revealedCount(b.dossier))[0];
}

function readerTurn(g: GameState): void {
  const b = battle(g);
  // read the sitter we know least about
  for (let guard = 0; guard < 6; guard++) {
    const target = weakestRead(activeFoes(b));
    if (!target || revealedCount(target.dossier) >= 4) break;
    const card = b.piles.hand.find(
      (c) => READ_CARDS.includes(c.def) && CARD_DEFS[c.def].cost <= b.nerve,
    );
    if (!card || castCard(g, card.uid, target.id)) break;
  }
  // lock what we're sure of
  for (const f of activeFoes(b)) {
    const known = revealedCount(f.dossier);
    if (b.lockedThisTurn || b.nerve < 1) break;
    if (known === 4 && f.dossier.viceRevealed) lockRead(g, f.id, {}, f.dossier.viceRevealed);
    else if (known >= 3 && !f.read) lockRead(g, f.id, {}, 0);
  }
  if (b.phase !== 'player') return;
  // call it when the odds show
  for (const f of activeFoes(b)) {
    const odds = oddsFor(g, f.id);
    if (odds) setPrediction(g, f.id, mostLikely(odds));
  }
  // cheap guard
  const pf = b.piles.hand.find((c) => c.def === 'pokerFace' && b.nerve >= 1);
  if (pf) castCard(g, pf.uid);
  if (b.phase !== 'player') return;
  // strike when Insight is built up or the hand is strong
  const target = activeFoes(b).sort((x, y) => x.composure - y.composure)[0];
  if (!target) return;
  const hb = bestHand(b.piles.hand, b.insight, knownGroupSuit(target));
  if (hb.uids.length && (b.insight >= 3 || hb.category >= TRIPS || hb.total >= target.composure)) {
    for (const u of hb.uids) commitCard(g, u);
    playHand(g, target.id);
  }
}

function brawlerTurn(g: GameState): void {
  const b = battle(g);
  const target = activeFoes(b).sort((x, y) => x.composure - y.composure)[0];
  if (!target) return;
  const hb = bestHand(b.piles.hand, b.insight, null);
  for (const u of hb.uids) commitCard(g, u);
  playHand(g, target.id);
}

// plays one full turn (Jack's turn plus the sitters); returns false once the battle is over
export function botTurn(g: GameState, style: BotStyle): boolean {
  const b = battle(g);
  if (b.phase === 'won' || b.phase === 'lost') return false;
  if (b.phase === 'player') {
    if (style === 'reader') readerTurn(g);
    else brawlerTurn(g);
  }
  if (b.phase === 'liar') resolveLiar(g, 'show');
  if (b.phase === 'player') endTurn(g);
  while (b.phase === 'foes' && stepFoe(g)) {
    /* sitters act */
  }
  return b.phase === 'player';
}

export function playBattle(g: GameState, style: BotStyle, maxTurns = 60): void {
  let n = 0;
  while (botTurn(g, style) && ++n < maxTurns) {
    /* keep playing */
  }
}
