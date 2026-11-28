import type { GameState } from '../../core/game';
import { pot } from '../../core/table/engine';
import { jackLegal } from '../../core/table/session';

function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

export function presetSizes(g: GameState) {
  const t = g.table!;
  const h = t.hand!;
  const lg = jackLegal(g);
  const p = pot(h);
  const owe = lg.toCall;
  const clamp = (x: number) => Math.max(lg.minTo, Math.min(lg.maxTo, roundTo(x, h.bb)));
  return {
    half: clamp(h.currentBet + 0.5 * (p + owe)),
    pot: clamp(h.currentBet + (p + owe)),
    all: lg.maxTo,
  };
}
