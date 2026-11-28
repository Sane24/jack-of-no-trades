import { sitterDef } from '../core/content/sitters';
import type { ActionKind } from '../core/table/engine';

export function fmt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

// turn a generic tell line ("laughs at their own joke") into one about this sitter
export function personalize(line: string, sitterId: string): string {
  const he = sitterDef(sitterId).pronoun === 'he';
  return line
    .replace(/\btheir\b/g, he ? 'his' : 'her')
    .replace(/\bthey\b/g, he ? 'he' : 'she')
    .replace(/\bthemselves\b/g, he ? 'himself' : 'herself');
}

export function actionWord(kind: ActionKind, to: number, allIn: boolean): string {
  if (allIn && kind !== 'fold' && kind !== 'check') return `ALL-IN ${fmt(to)}`;
  switch (kind) {
    case 'fold':
      return 'FOLDED';
    case 'check':
      return 'CHECKED';
    case 'call':
      return `CALLED ${fmt(to)}`;
    case 'bet':
      return `BET ${fmt(to)}`;
    case 'raise':
      return `RAISED TO ${fmt(to)}`;
  }
}

export const STREET_LABEL: Record<string, string> = {
  preflop: 'PREFLOP',
  flop: 'FLOP',
  turn: 'TURN',
  river: 'RIVER',
};

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}
