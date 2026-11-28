import { BALANCE } from './content/balance';
import type { Knowledge } from './sitters/odds';
import type { Choice } from './sitters/policy';
import { AXES, type Axis, type Letter, POLES, type Profile, POLE_WORDS } from './sitters/profile';
import type { Street } from './table/engine';

export type TellKind = 'trait' | 'signature' | 'vice' | 'quiet' | 'tilt' | 'silent';

export interface TellLog {
  hand: number;
  street: Street;
  kind: TellKind;
  line: string;
  note: string;
  suggests: string; // short tag for the dossier, e.g. "F" or "II?"
  axis?: Axis;
  pole?: Letter;
  vice?: number;
  honest?: boolean; // hidden from the player unless a Trade shows it
}

export interface CallLog {
  hand: number;
  street: Street;
  predicted: Choice;
  actual: Choice;
  right: boolean;
  delta: number;
}

export interface Dossier {
  ev: Record<Axis, [number, number]>; // evidence toward [first pole, second pole]
  revealed: Partial<Record<Axis, Letter>>;
  viceW: number[]; // index 1..9, evidence weight
  viceCandidates: number[]; // vices not ruled out
  viceRevealed: number; // 0 if unknown
  tells: TellLog[];
  calls: CallLog[];
}

export function newDossier(): Dossier {
  return {
    ev: { ei: [0, 0], sn: [0, 0], tf: [0, 0], jp: [0, 0] },
    revealed: {},
    viceW: Array(10).fill(0),
    viceCandidates: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    viceRevealed: 0,
    tells: [],
    calls: [],
  };
}

export function addEvidence(d: Dossier, pole: Letter, amount = 1): void {
  for (const a of AXES) {
    const i = POLES[a].indexOf(pole);
    if (i >= 0) d.ev[a][i] += amount;
  }
}

export function net(d: Dossier, axis: Axis): number {
  return d.ev[axis][0] - d.ev[axis][1];
}

export type AxisView =
  | { state: 'revealed'; letter: Letter }
  | { state: 'leaning'; letter: Letter; net: number }
  | { state: 'unknown'; net: number };

export function axisView(d: Dossier, axis: Axis, leanAt: number = BALANCE.tells.leanAt): AxisView {
  const r = d.revealed[axis];
  if (r) return { state: 'revealed', letter: r };
  const n = net(d, axis);
  if (Math.abs(n) >= leanAt)
    return { state: 'leaning', letter: POLES[axis][n > 0 ? 0 : 1], net: n };
  return { state: 'unknown', net: n };
}

export function revealedCount(d: Dossier): number {
  return AXES.filter((a) => d.revealed[a]).length;
}

export function reveal(d: Dossier, p: Profile, axis: Axis): Letter {
  const letter = p[axis] as Letter;
  d.revealed[axis] = letter;
  return letter;
}

export function unrevealed(d: Dossier): Axis[] {
  return AXES.filter((a) => !d.revealed[a]);
}

export function revealVice(d: Dossier, vice: number): void {
  d.viceRevealed = vice;
  d.viceCandidates = [vice];
}

// relative chance of each vice from what Jack has seen
export function viceOdds(d: Dossier): number[] {
  const w = Array(10).fill(0);
  if (d.viceRevealed) {
    w[d.viceRevealed] = 1;
    return w;
  }
  let t = 0;
  for (const v of d.viceCandidates) {
    w[v] = 1 + d.viceW[v];
    t += w[v];
  }
  for (let v = 1; v <= 9; v++) w[v] = t > 0 ? w[v] / t : 0;
  return w;
}

export function knowledgeOf(d: Dossier): Knowledge {
  const axisP = {} as Record<Axis, number>;
  const ratio = BALANCE.tells.truth / (1 - BALANCE.tells.truth);
  for (const a of AXES) {
    const r = d.revealed[a];
    if (r) axisP[a] = r === POLES[a][0] ? 1 : 0;
    else if (BALANCE.odds.useTellEvidence) {
      const x = ratio ** net(d, a);
      axisP[a] = x / (1 + x);
    } else axisP[a] = 0.5;
  }
  return { axisP, viceW: viceOdds(d) };
}

export function poleNote(pole: Letter): string {
  return `reads as ${POLE_WORDS[pole]}`;
}
