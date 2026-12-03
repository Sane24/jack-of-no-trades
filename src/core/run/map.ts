// Spread I: the starter pick, the Celtic Cross map, and moving between stops.

import { BALANCE, type Tier } from '../content/balance';
import { ROSTER_IDS, sitterDef } from '../content/sitters';
import { mergeMods, startBattle } from '../battle/battle';
import { type GameState, newGame } from '../game';
import { shuffle } from '../rng';
import { randomProfile, typeCode } from '../sitters/profile';
import { canMoveOn } from './rewards';
import { stockCartomancer, stockPawnshop } from './shop';
import { rollEvent } from './stops';
import type { MapNode, NodeKind } from './types';

const T = BALANCE;

// the four starter Trades, shown on the four 1909 Pages (Swords, Cups, Coins, Wands)
export const STARTER_TRADES = ['INTJ', 'ENFP', 'ISTJ', 'ISTP'] as const;
export const STARTER_FREE: readonly string[] = ['INTJ', 'ISTP'];
export const STARTER_PAGES: Record<string, string> = {
  INTJ: 's11',
  ENFP: 'c11',
  ISTJ: 'p11',
  ISTP: 'w11',
};

interface Slot {
  id: string;
  position: string;
  kind: NodeKind;
  step: number;
}

export const SPREAD: readonly Slot[] = [
  { id: 'IV', position: 'Past', kind: 'duel', step: 0 },
  { id: 'I+II', position: 'Present', kind: 'table', step: 1 },
  { id: 'V', position: 'Crown', kind: 'cartomancer', step: 2 },
  { id: 'III', position: 'Root', kind: 'elite', step: 2 },
  { id: 'VI', position: 'Near Future', kind: 'rest', step: 3 },
  { id: 'VII', position: 'Self', kind: 'table', step: 4 },
  { id: 'VIII', position: 'House', kind: 'pawnshop', step: 5 },
  { id: 'IX', position: 'Hopes and Fears', kind: 'event', step: 5 },
  { id: 'X', position: 'Outcome', kind: 'boss', step: 6 },
];

export const LAST_STEP = 6;

const SEATS: Partial<Record<NodeKind, number>> = { duel: 1, table: 2, elite: 1 };

export interface RunOptions {
  runNumber?: number;
  unlockedStarters?: string[];
}

// a fresh run: sitters for every battle are drawn now, without repeats
export function startRun(seed: number, opts: RunOptions = {}): GameState {
  const g = newGame(seed, opts.runNumber ?? 1);
  const tutorial = g.run.runNumber === 1;
  const pool = shuffle(
    g.rng.run,
    ROSTER_IDS.filter((id) => !(tutorial && id === 'penhallow')),
  );
  const nodes: MapNode[] = SPREAD.map((s) => {
    const n = SEATS[s.kind] ?? 0;
    const foes =
      s.id === 'IV' && tutorial
        ? ['penhallow']
        : s.kind === 'boss'
          ? ['solenne']
          : pool.splice(0, n);
    return { ...s, foes };
  });
  g.run.map = { nodes, step: 0, path: [] };
  g.run.boss = {
    id: 'solenne',
    mask: typeCode(randomProfile(g.rng.run)),
    studied: [],
    known: false,
    hint: null,
  };
  const unlocked = opts.unlockedStarters ?? [];
  g.stop = {
    at: 'starter',
    options: STARTER_TRADES.filter((c) => STARTER_FREE.includes(c) || unlocked.includes(c)),
  };
  return g;
}

export function pickStarter(g: GameState, code: string): boolean {
  if (g.stop.at !== 'starter' || !g.stop.options.includes(code)) return false;
  g.run.trades = [code];
  g.stop = { at: 'map' };
  return true;
}

export function nodeById(g: GameState, id: string): MapNode | undefined {
  return g.run.map.nodes.find((n) => n.id === id);
}

export function availableNodes(g: GameState): MapNode[] {
  if (g.stop.at !== 'map') return [];
  return g.run.map.nodes.filter((n) => n.step === g.run.map.step);
}

export function isTutorialNode(g: GameState, n: MapNode): boolean {
  return n.id === 'IV' && g.run.runNumber === 1;
}

function startNodeBattle(g: GameState, n: MapNode): void {
  const late = n.id === 'VII' ? T.map.lateTable : null;
  startBattle(g, {
    kind: n.kind as Tier,
    name: `${n.id} ${n.position}`,
    foes: n.foes,
    tutorial: isTutorialNode(g, n),
    mods: mergeMods(late, g.run.nextMods),
  });
  g.run.nextMods = null;
  g.stop = { at: 'battle', node: n.id };
}

export function enterNode(g: GameState, id: string): boolean {
  const n = availableNodes(g).find((x) => x.id === id);
  if (!n) return false;
  g.run.map.path.push(n.id);
  switch (n.kind) {
    case 'duel':
    case 'table':
    case 'elite':
      startNodeBattle(g, n);
      break;
    case 'boss':
      g.run.boss.known = true;
      g.stop = { at: 'bossIntro' };
      break;
    case 'cartomancer':
      g.stop = { at: 'cartomancer', shop: stockCartomancer(g), reading: null };
      break;
    case 'rest':
      g.stop = { at: 'rest', done: false, outcome: '' };
      break;
    case 'pawnshop':
      g.stop = { at: 'pawnshop', shop: stockPawnshop(g) };
      break;
    case 'event':
      g.stop = { at: 'event', event: rollEvent(g) };
      break;
  }
  return true;
}

// Boss intro: "Take your seat"
export function beginBoss(g: GameState): void {
  if (g.stop.at !== 'bossIntro') return;
  const boss = g.run.boss;
  startBattle(g, {
    kind: 'boss',
    name: 'X Outcome',
    foes: [boss.id],
    bossMask: boss.mask,
    studied: boss.studied,
    mods: g.run.nextMods ?? undefined,
  });
  g.run.nextMods = null;
  g.stop = { at: 'battle', node: 'X' };
}

function advance(g: GameState): void {
  g.run.map.step++;
  g.stop = { at: 'map' };
}

// leave a shop, the rest stop or an event
export function canLeaveStop(g: GameState): boolean {
  const s = g.stop;
  if (s.at === 'event') return s.event.resolved;
  return s.at === 'cartomancer' || s.at === 'rest' || s.at === 'pawnshop';
}

export function leaveStop(g: GameState): void {
  if (!canLeaveStop(g)) return;
  advance(g);
}

// after the reward screen: back to the map, or the end of the Spread after the boss
export function leaveBattle(g: GameState): void {
  if (g.stop.at !== 'battle' || !canMoveOn(g)) return;
  const boss = g.battle?.kind === 'boss';
  g.battle = null;
  g.reward = null;
  if (boss) {
    g.run.map.step = LAST_STEP + 1;
    g.stop = { at: 'end', won: true, where: 'X Outcome' };
  } else advance(g);
}

export interface RunSummary {
  won: boolean;
  understood: number;
  broken: number;
  trades: string[];
  bestHand: number;
  bestHandLabel: string;
  callsRight: number; // percent, 0 if no calls
  self: number;
  maxSelf: number;
  understanding: number;
  boss: { how: 'understood' | 'broken' | null; mask: string };
  where: string; // where a lost run ended
}

export function runSummary(g: GameState): RunSummary {
  const s = g.run.stats;
  const calls = s.rightCalls + s.wrongCalls;
  const b = g.battle;
  const lost = b?.phase === 'lost' || g.run.self <= 0;
  const solenne = g.run.understoodIds.includes('solenne')
    ? 'understood'
    : g.stop.at === 'end' && g.stop.won
      ? 'broken'
      : null;
  let where = '';
  if (lost && b) {
    const names = b.foes
      .filter((f) => f.status === 'active')
      .map((f) => sitterDef(f.id).short)
      .join(' and ');
    where = `${b.name}. Self hit 0 on turn ${b.turn}${names ? ` against ${names}` : ''}.`;
  }
  return {
    won: !lost && g.stop.at === 'end' && g.stop.won,
    understood: s.understood,
    broken: s.broken,
    trades: [...g.run.trades],
    bestHand: s.bestHand,
    bestHandLabel: s.bestHandLabel,
    callsRight: calls ? Math.round((s.rightCalls / calls) * 100) : 0,
    self: g.run.self,
    maxSelf: g.run.maxSelf,
    understanding: g.run.understanding,
    boss: { how: solenne, mask: g.run.boss.mask },
    where,
  };
}
