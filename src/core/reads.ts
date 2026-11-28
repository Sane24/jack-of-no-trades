import { BALANCE, type Intent } from './content/balance';
import { AXES, type Axis, type Letter, POLES, type Profile, POLE_WORDS } from './sitters/profile';

export type TellKind = 'intent' | 'trait' | 'vice' | 'tilt' | 'silent' | 'note';

export interface TellLog {
  turn: number;
  kind: TellKind;
  line: string;
  note: string;
  suggests: string; // short tag for the dossier, e.g. "F", "PRESS?", "II?"
  axis?: Axis;
  pole?: Letter;
  intent?: Intent;
  vice?: number;
  honest?: boolean; // hidden from the player unless a Trade shows it
}

export interface CallLog {
  turn: number;
  predicted: Intent;
  actual: Intent;
  right: boolean;
  delta: number;
}

export interface Dossier {
  ev: Record<Axis, [number, number]>; // evidence toward [first pole, second pole]
  revealed: Partial<Record<Axis, Letter>>;
  viceW: number[]; // index 1..9, evidence weight
  viceCandidates: number[];
  viceRevealed: number; // 0 if unknown
  viceFromAlmanac: boolean;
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
    viceFromAlmanac: false,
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

// relative chance of each vice from what Jack has seen (index 1..9)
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

// What Jack can use for odds: revealed letters are certain, unknown axes are 50/50 (SPEC 6.7)
export interface Knowledge {
  axisP: Record<Axis, number>; // chance of the first pole (E, S, T, J)
}

export function knowledgeOf(d: Dossier): Knowledge {
  const axisP = {} as Record<Axis, number>;
  for (const a of AXES) {
    const r = d.revealed[a];
    axisP[a] = r ? (r === POLES[a][0] ? 1 : 0) : 0.5;
  }
  return { axisP };
}

export function knowledgeFromProfile(p: Profile): Knowledge {
  const axisP = {} as Record<Axis, number>;
  for (const a of AXES) axisP[a] = p[a] === POLES[a][0] ? 1 : 0;
  return { axisP };
}

export function poleNote(pole: Letter): string {
  return `reads as ${POLE_WORDS[pole]}`;
}

// ---- locking

export type LockGuess = Partial<Record<Axis, Letter>>;
export type LockResult = 'understood' | 'read' | 'wrong' | 'invalid';

// 4 letters + Vice all right: Understood. 3+ letters all right, no Vice: Read. Anything wrong: wrong.
export function judgeLock(p: Profile, guess: LockGuess, vice: number): LockResult {
  const set = AXES.filter((a) => guess[a]);
  if (set.length < BALANCE.lock.readLetters) return 'invalid';
  const lettersRight = set.every((a) => guess[a] === p[a]);
  if (vice) {
    if (set.length < 4) return 'invalid';
    return lettersRight && vice === p.vice ? 'understood' : 'wrong';
  }
  return lettersRight ? 'read' : 'wrong';
}
