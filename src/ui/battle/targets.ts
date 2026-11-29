import { activeFoes } from '../../core/battle/battle';
import type { Battle } from '../../core/battle/types';
import type { UiState } from '../../state/store';

// the sitter a Hand or Claim goes to: the chosen one if still in play, else the first one left
export function handTargetId(b: Battle, ui: UiState): string | undefined {
  const act = activeFoes(b);
  return act.find((f) => f.id === ui.handTarget)?.id ?? act[0]?.id;
}

// once-per-battle Trades show when they've been spent
export function tradeSpent(code: string, b: Battle | null): boolean {
  if (!b) return false;
  return (code === 'ENTP' && b.once.barrister) || (code === 'ESTJ' && b.once.magistrate);
}
