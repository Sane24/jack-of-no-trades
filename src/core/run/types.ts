import type { BattleMods } from '../battle/types';
import type { CardSpec } from '../content/cards';
import type { Axis } from '../sitters/profile';

export type NodeKind =
  'duel' | 'table' | 'elite' | 'cartomancer' | 'rest' | 'pawnshop' | 'event' | 'boss';

// one card of the Celtic Cross spread
export interface MapNode {
  id: string; // 'IV', 'I+II', 'V', ...
  position: string; // 'Past', 'Present', 'Crown', ...
  kind: NodeKind;
  step: number; // 0..6; two nodes share a step at a fork
  foes: string[]; // rolled at run start for battle nodes
}

export interface RunMap {
  nodes: MapNode[];
  step: number; // the step Jack picks next (7 = spread done)
  path: string[]; // node ids taken
}

// the boss's starting mask is rolled at run start so the Rest can study it
export interface BossPlan {
  id: string;
  mask: string;
  studied: Axis[];
  known: boolean; // the Cartomancer's Future card showed her
  hint: string | null;
}

export interface ShopItem<T> {
  item: T;
  price: number;
  sold: boolean;
}

export interface CartoShop {
  cards: ShopItem<CardSpec>[];
  trade: ShopItem<string> | null;
  keepsake: ShopItem<string> | null;
  arcana: ShopItem<string> | null;
  removed: boolean;
}

export interface Reading {
  past: string; // fortune ids
  present: string;
  futureCard: string; // the Major drawn for the Future
}

export interface PawnStock {
  arcana: ShopItem<string> | null;
  sold: boolean; // one Trade sale per visit
  removed: boolean;
}

export interface EventState {
  id: string;
  subject: string | null; // the sitter the event is about, if any
  resolved: boolean;
  outcome: string;
}

export type Stop =
  | { at: 'starter'; options: string[] }
  | { at: 'map' }
  | { at: 'battle'; node: string }
  | { at: 'bossIntro' }
  | { at: 'cartomancer'; shop: CartoShop; reading: Reading | null }
  | { at: 'rest'; done: boolean; outcome: string }
  | { at: 'pawnshop'; shop: PawnStock }
  | { at: 'event'; event: EventState }
  | { at: 'end'; won: boolean; where: string };

export type StopKind = Stop['at'];

export type PendingMods = Partial<BattleMods> | null;
