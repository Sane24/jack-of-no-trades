import { BALANCE, type Intent } from './content/balance';
import { type CardSpec, STARTER_DECK } from './content/cards';
import type { Battle } from './battle/types';
import { type Rng, fork } from './rng';
import type { BossPlan, PendingMods, RunMap, Stop } from './run/types';
import type { Axis } from './sitters/profile';

export const SAVE_VERSION = 3;

export interface Rngs {
  deck: Rng;
  ai: Rng;
  tells: Rng;
  fx: Rng;
  run: Rng;
}

export interface RunStats {
  battles: number;
  understood: number;
  broken: number;
  rightCalls: number;
  wrongCalls: number;
  bestHand: number;
  bestHandLabel: string;
  selfLost: Record<string, number>;
}

export interface RunState {
  runNumber: number;
  self: number;
  maxSelf: number;
  coin: number;
  deck: CardSpec[];
  trades: string[];
  arcana: string[];
  keepsakes: string[];
  map: RunMap;
  boss: BossPlan;
  nextMods: PendingMods; // the Cartomancer's reading, for the next battle
  met: string[]; // sitters already faced this run
  understoodIds: string[];
  understanding: number; // earned this run (banked by the meta layer)
  pages: string[]; // story and lore pages unlocked this run
  stats: RunStats;
}

export interface BattleReward {
  coin: number;
  cards: CardSpec[]; // pick 1 of these, or skip
  trade: string | null; // mask code of an Understood sitter
  understood: string[];
  broken: string[];
  understanding: number;
  picked: boolean;
  tradePending: boolean; // all slots full: Jack must swap or pass
  keepsake: string | null;
}

export type GameEvent = { id: number } & (
  | { type: 'turn'; turn: number }
  | { type: 'tell'; foeId: string; kind: string; line: string; note: string; honest?: boolean }
  | { type: 'cast'; cardId: string; targetId?: string; text: string }
  | {
      type: 'call';
      foeId: string;
      predicted: Intent;
      actual: Intent;
      right: boolean;
      delta: number;
    }
  | { type: 'act'; foeId: string; intent: Intent; vice: boolean; text: string; amount: number }
  | { type: 'score'; scoreId: number }
  | { type: 'strain'; amount: number; reason: string }
  | { type: 'heal'; amount: number }
  | { type: 'insight'; value: number; delta: number; reason: string }
  | { type: 'tilt'; foeId: string; vice: number }
  | { type: 'reveal'; foeId: string; what: string }
  | { type: 'lock'; foeId: string; result: string }
  | { type: 'claim'; foeId: string; accepted: boolean }
  | { type: 'liar'; foeId: string; outcome: string }
  | { type: 'broken'; foeId: string }
  | { type: 'understood'; foeId: string }
  | { type: 'gift'; foeId: string }
  | { type: 'exposed'; text: string }
  | { type: 'item'; name: string; text: string }
  | { type: 'phase'; foeId: string; axes: Axis[] }
  | { type: 'note'; text: string }
);

export type GameEventInput = GameEvent extends infer E
  ? E extends { id: number }
    ? Omit<E, 'id'>
    : never
  : never;

export interface GameState {
  version: number;
  seed: number;
  rng: Rngs;
  run: RunState;
  stop: Stop;
  battle: Battle | null;
  reward: BattleReward | null;
  eventId: number;
  events: GameEvent[];
}

export function newRngs(seed: number): Rngs {
  return {
    deck: fork(seed, 'deck'),
    ai: fork(seed, 'ai'),
    tells: fork(seed, 'tells'),
    fx: fork(seed, 'fx'),
    run: fork(seed, 'run'),
  };
}

export function newGame(seed: number, runNumber = 1): GameState {
  return {
    version: SAVE_VERSION,
    seed: seed >>> 0,
    rng: newRngs(seed >>> 0),
    run: {
      runNumber,
      self: BALANCE.self.start,
      maxSelf: BALANCE.self.start,
      coin: 0,
      deck: STARTER_DECK.map((c) => ({ ...c })),
      trades: [],
      arcana: [],
      keepsakes: [],
      map: { nodes: [], step: 0, path: [] },
      boss: { id: 'solenne', mask: 'INFJ', studied: [], known: false, hint: null },
      nextMods: null,
      met: [],
      understoodIds: [],
      understanding: 0,
      pages: [],
      stats: {
        battles: 0,
        understood: 0,
        broken: 0,
        rightCalls: 0,
        wrongCalls: 0,
        bestHand: 0,
        bestHandLabel: '',
        selfLost: {},
      },
    },
    stop: { at: 'map' },
    battle: null,
    reward: null,
    eventId: 0,
    events: [],
  };
}

const MAX_EVENTS = 150;

export function emit(g: GameState, e: GameEventInput): void {
  g.eventId++;
  g.events.push({ ...e, id: g.eventId } as GameEvent);
  if (g.events.length > MAX_EVENTS) g.events.splice(0, g.events.length - MAX_EVENTS);
}
