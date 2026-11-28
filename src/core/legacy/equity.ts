import type { Card } from '../cards/playing';
import { evaluate } from '../cards/evaluator';
import { type Rng, next } from '../rng';

export interface EquityOptions {
  // cards known to be in specific opponents' hands (e.g. Jack's revealed card under The Veil)
  knownOpp?: Card[][];
  // other cards removed from the deck
  dead?: Card[];
}

const seven: Card[] = [0, 0, 0, 0, 0, 0, 0];

// Monte Carlo share of the pot `hole` wins against `nOpp` hands (ties split).
export function equity(
  hole: readonly Card[],
  board: readonly Card[],
  nOpp: number,
  samples: number,
  rng: Rng,
  opts: EquityOptions = {},
): number {
  if (nOpp <= 0) return 1;
  const used = new Uint8Array(52);
  for (const c of hole) used[c] = 1;
  for (const c of board) used[c] = 1;
  for (const c of opts.dead ?? []) used[c] = 1;
  const known = opts.knownOpp ?? [];
  for (const h of known) for (const c of h) used[c] = 1;

  const deck: Card[] = [];
  for (let c = 0; c < 52; c++) if (!used[c]) deck.push(c);

  const boardNeed = 5 - board.length;
  const oppHands: Card[][] = Array.from({ length: nOpp }, (_, i) => [...(known[i] ?? [])]);
  const oppNeed = oppHands.reduce((n, h) => n + (2 - h.length), 0);
  const need = boardNeed + oppNeed;
  if (need > deck.length) throw new Error('not enough cards for equity');

  const fullBoard: Card[] = [...board, 0, 0, 0, 0, 0].slice(0, 5);
  const opp: Card[][] = oppHands.map((h) => [h[0] ?? 0, h[1] ?? 0]);
  let total = 0;

  for (let s = 0; s < samples; s++) {
    // partial Fisher-Yates: draw `need` cards to the tail
    let top = deck.length;
    const draw = (): Card => {
      const j = Math.floor(next(rng) * top);
      top--;
      const c = deck[j];
      deck[j] = deck[top];
      deck[top] = c;
      return c;
    };
    for (let i = 0; i < boardNeed; i++) fullBoard[board.length + i] = draw();
    for (let o = 0; o < nOpp; o++) {
      const k = oppHands[o];
      opp[o][0] = k.length > 0 ? k[0] : draw();
      opp[o][1] = k.length > 1 ? k[1] : draw();
    }

    seven[0] = hole[0];
    seven[1] = hole[1];
    for (let i = 0; i < 5; i++) seven[2 + i] = fullBoard[i];
    const mine = evaluate(seven).score;
    const best = mine;
    let ties = 0;
    let lost = false;
    for (let o = 0; o < nOpp; o++) {
      seven[0] = opp[o][0];
      seven[1] = opp[o][1];
      const sc = evaluate(seven).score;
      if (sc > best) {
        lost = true;
        break;
      }
      if (sc === best) ties++;
    }
    if (!lost) total += 1 / (ties + 1);
  }
  return total / samples;
}
