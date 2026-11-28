import { BALANCE } from './content/balance';
import { STARTING_DECK } from './content/cards';
import { type Rng, fork } from './rng';
import type { Choice } from './sitters/policy';
import type { ActionKind, Street } from './table/engine';
import type { TableState } from './table/session';

export const SAVE_VERSION = 1;

export interface Rngs {
  deal: Rng;
  ai: Rng;
  tells: Rng;
  equity: Rng;
  cards: Rng;
  run: Rng;
}

export interface RunStats {
  handsPlayed: number;
  rightCalls: number;
  wrongCalls: number;
  bestPayout: number;
  payouts: number;
  insightAtPayout: number[];
  shardsLost: Record<string, number>;
  tablesCleared: number;
  tablesFailed: number;
}

export interface RunState {
  shards: number;
  coin: number;
  deck: string[];
  trades: string[];
  arcana: string[];
  keepsakes: string[];
  node: string;
  stats: RunStats;
}

export type GameEvent = { id: number } & (
  | { type: 'deal'; hand: number }
  | { type: 'street'; street: Street }
  | { type: 'tell'; sitterId: string; kind: string; line: string; note: string }
  | { type: 'action'; seat: number; who: string; kind: ActionKind; to: number; allIn: boolean }
  | {
      type: 'call';
      sitterId: string;
      predicted: Choice;
      actual: Choice;
      right: boolean;
      delta: number;
    }
  | { type: 'tilt'; sitterId: string; vice: number }
  | { type: 'reveal'; sitterId: string; what: string }
  | { type: 'card'; cardId: string; targetId?: string; text: string }
  | { type: 'payout'; stakes: number; insight: number; total: number }
  | { type: 'insight'; value: number; delta: number; reason: string }
  | { type: 'shard'; delta: number; reason: string }
  | { type: 'quota' }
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
  table: TableState | null;
  eventId: number;
  events: GameEvent[];
}

export function newRngs(seed: number): Rngs {
  return {
    deal: fork(seed, 'deal'),
    ai: fork(seed, 'ai'),
    tells: fork(seed, 'tells'),
    equity: fork(seed, 'equity'),
    cards: fork(seed, 'cards'),
    run: fork(seed, 'run'),
  };
}

export function newGame(seed: number): GameState {
  return {
    version: SAVE_VERSION,
    seed: seed >>> 0,
    rng: newRngs(seed >>> 0),
    run: {
      shards: BALANCE.mirror.max,
      coin: 0,
      deck: [...STARTING_DECK],
      trades: [],
      arcana: [],
      keepsakes: [],
      node: 'past',
      stats: {
        handsPlayed: 0,
        rightCalls: 0,
        wrongCalls: 0,
        bestPayout: 0,
        payouts: 0,
        insightAtPayout: [],
        shardsLost: {},
        tablesCleared: 0,
        tablesFailed: 0,
      },
    },
    table: null,
    eventId: 0,
    events: [],
  };
}

const MAX_EVENTS = 120;

export function emit(g: GameState, e: GameEventInput): void {
  g.eventId++;
  g.events.push({ ...e, id: g.eventId } as GameEvent);
  if (g.events.length > MAX_EVENTS) g.events.splice(0, g.events.length - MAX_EVENTS);
}

export function loseShards(g: GameState, n: number, reason: string): void {
  if (n <= 0) return;
  const lost = Math.min(n, g.run.shards);
  g.run.shards -= lost;
  g.run.stats.shardsLost[reason] = (g.run.stats.shardsLost[reason] ?? 0) + lost;
  emit(g, { type: 'shard', delta: -lost, reason });
}

export function mendShards(g: GameState, n: number, reason: string): void {
  const gained = Math.min(n, BALANCE.mirror.max - g.run.shards);
  if (gained <= 0) return;
  g.run.shards += gained;
  emit(g, { type: 'shard', delta: gained, reason });
}
