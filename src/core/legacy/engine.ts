import type { Card } from '../cards/playing';
import { evaluate } from '../cards/evaluator';

export type Street = 'preflop' | 'flop' | 'turn' | 'river';
export const STREETS: Street[] = ['preflop', 'flop', 'turn', 'river'];

export interface Seat {
  id: string;
  stack: number;
  hole: Card[];
  folded: boolean;
  allIn: boolean;
  out: boolean; // busted, no longer at the table
  bet: number; // this street
  committed: number; // this hand
  acted: number; // value of hand.reopen when this seat last acted this street, -1 if not yet
  startStack: number;
}

export type ActionKind = 'fold' | 'check' | 'call' | 'bet' | 'raise';

export interface ActionRecord {
  seat: number;
  street: Street;
  kind: ActionKind;
  to: number; // seat's total bet this street after acting
  paid: number; // chips put in by this action
  allIn: boolean;
  fullRaise: boolean;
}

export type Move =
  { kind: 'fold' } | { kind: 'check' } | { kind: 'call' } | { kind: 'raise'; to: number };

export interface Hand {
  seats: Seat[];
  button: number;
  sb: number;
  bb: number;
  street: Street;
  deck: Card[];
  board: Card[];
  currentBet: number;
  minRaise: number;
  reopen: number;
  toAct: number; // -1 when the betting round is over
  lastAggressor: number;
  sbSeat: number;
  bbSeat: number;
  actions: ActionRecord[];
}

export interface Legal {
  canFold: boolean;
  canCheck: boolean;
  canCall: boolean;
  toCall: number; // chips needed to call (capped at stack)
  canRaise: boolean;
  minTo: number; // smallest legal raise-to (all-in may be smaller)
  maxTo: number; // all-in
}

export function isLive(s: Seat): boolean {
  return !s.out && !s.folded;
}

export function canAct(s: Seat): boolean {
  return !s.out && !s.folded && !s.allIn;
}

export function nextSeat(seats: Seat[], from: number, pred: (s: Seat) => boolean): number {
  for (let k = 1; k <= seats.length; k++) {
    const i = (from + k) % seats.length;
    if (pred(seats[i])) return i;
  }
  return -1;
}

export function pot(hand: Hand): number {
  let p = 0;
  for (const s of hand.seats) p += s.committed;
  return p;
}

export function liveCount(hand: Hand): number {
  return hand.seats.filter(isLive).length;
}

function put(s: Seat, amount: number): number {
  const paid = Math.min(amount, s.stack);
  s.stack -= paid;
  s.bet += paid;
  s.committed += paid;
  if (s.stack === 0) s.allIn = true;
  return paid;
}

export interface SeatInit {
  id: string;
  stack: number;
}

// Sets up a hand: deals hole cards and posts blinds. `deck` is consumed from the end.
export function newHand(
  init: SeatInit[],
  button: number,
  sb: number,
  bb: number,
  deck: Card[],
): Hand {
  const seats: Seat[] = init.map((s) => ({
    id: s.id,
    stack: s.stack,
    hole: [],
    folded: false,
    allIn: false,
    out: s.stack <= 0,
    bet: 0,
    committed: 0,
    acted: -1,
    startStack: s.stack,
  }));
  const active = seats.filter((s) => !s.out).length;
  if (active < 2) throw new Error('need two players to deal');
  if (seats[button].out) throw new Error('button seat is out');

  const hand: Hand = {
    seats,
    button,
    sb,
    bb,
    street: 'preflop',
    deck,
    board: [],
    currentBet: 0,
    minRaise: bb,
    reopen: 0,
    toAct: -1,
    lastAggressor: -1,
    sbSeat: -1,
    bbSeat: -1,
    actions: [],
  };

  const inPlay = (s: Seat) => !s.out;
  const sbSeat = active === 2 ? button : nextSeat(seats, button, inPlay);
  const bbSeat = nextSeat(seats, sbSeat, inPlay);
  hand.sbSeat = sbSeat;
  hand.bbSeat = bbSeat;

  for (let round = 0; round < 2; round++) {
    let i = sbSeat;
    for (let k = 0; k < active; k++) {
      seats[i].hole.push(draw(hand));
      i = nextSeat(seats, i, inPlay);
    }
  }

  put(seats[sbSeat], sb);
  put(seats[bbSeat], bb);
  hand.currentBet = Math.max(seats[sbSeat].bet, seats[bbSeat].bet, bb);
  hand.toAct = firstToAct(hand, nextSeat(seats, bbSeat, inPlay));
  if (roundComplete(hand)) hand.toAct = -1;
  return hand;
}

function draw(hand: Hand): Card {
  const c = hand.deck.pop();
  if (c === undefined) throw new Error('deck empty');
  return c;
}

function firstToAct(hand: Hand, from: number): number {
  const s = hand.seats[from];
  if (canAct(s)) return from;
  return nextSeat(hand.seats, from, canAct);
}

export function needsAction(hand: Hand, s: Seat): boolean {
  return canAct(s) && (s.acted === -1 || s.bet < hand.currentBet);
}

export function roundComplete(hand: Hand): boolean {
  const live = hand.seats.filter(isLive);
  if (live.length <= 1) return true;
  const actors = hand.seats.filter(canAct);
  if (actors.length === 0) return true;
  if (actors.length === 1 && actors[0].bet >= hand.currentBet) return true;
  return !actors.some((s) => needsAction(hand, s));
}

export function legal(hand: Hand, i: number): Legal {
  const s = hand.seats[i];
  const owe = Math.max(0, hand.currentBet - s.bet);
  const toCall = Math.min(owe, s.stack);
  const maxTo = s.bet + s.stack;
  const others = hand.seats.some((o, j) => j !== i && canAct(o));
  const open = s.acted !== hand.reopen;
  const canRaise = canAct(s) && s.stack > owe && others && open;
  const minTo = Math.min(maxTo, hand.currentBet === 0 ? hand.bb : hand.currentBet + hand.minRaise);
  return {
    canFold: owe > 0,
    canCheck: owe === 0,
    canCall: owe > 0,
    toCall,
    canRaise,
    minTo,
    maxTo,
  };
}

// Applies a move for the seat to act. Illegal sizes are clamped; illegal kinds throw.
export function act(hand: Hand, move: Move): ActionRecord {
  const i = hand.toAct;
  if (i < 0) throw new Error('nobody to act');
  const s = hand.seats[i];
  const lg = legal(hand, i);
  let rec: ActionRecord;

  if (move.kind === 'fold') {
    if (!lg.canFold) throw new Error('cannot fold when checking is free');
    s.folded = true;
    rec = {
      seat: i,
      street: hand.street,
      kind: 'fold',
      to: s.bet,
      paid: 0,
      allIn: false,
      fullRaise: false,
    };
  } else if (move.kind === 'check') {
    if (!lg.canCheck) throw new Error('cannot check facing a bet');
    rec = {
      seat: i,
      street: hand.street,
      kind: 'check',
      to: s.bet,
      paid: 0,
      allIn: false,
      fullRaise: false,
    };
  } else if (move.kind === 'call') {
    if (!lg.canCall) throw new Error('nothing to call');
    const paid = put(s, lg.toCall);
    rec = {
      seat: i,
      street: hand.street,
      kind: 'call',
      to: s.bet,
      paid,
      allIn: s.allIn,
      fullRaise: false,
    };
  } else {
    if (!lg.canRaise) throw new Error('raise not allowed');
    const to = Math.max(lg.minTo, Math.min(lg.maxTo, Math.round(move.to)));
    const wasBet = hand.currentBet === 0;
    const paid = put(s, to - s.bet);
    const raiseBy = s.bet - hand.currentBet;
    const full = raiseBy >= hand.minRaise || (wasBet && s.bet >= hand.bb);
    if (full) {
      hand.minRaise = Math.max(raiseBy, hand.bb);
      hand.reopen++;
    }
    hand.currentBet = Math.max(hand.currentBet, s.bet);
    hand.lastAggressor = i;
    rec = {
      seat: i,
      street: hand.street,
      kind: wasBet ? 'bet' : 'raise',
      to: s.bet,
      paid,
      allIn: s.allIn,
      fullRaise: full,
    };
  }

  s.acted = hand.reopen;
  hand.actions.push(rec);
  hand.toAct = roundComplete(hand) ? -1 : nextActor(hand, i);
  return rec;
}

function nextActor(hand: Hand, from: number): number {
  return nextSeat(hand.seats, from, (s) => needsAction(hand, s));
}

export type RoundEnd = 'uncontested' | 'showdown' | 'next';

// Call when toAct is -1. Deals the next street if betting goes on.
export function endRound(hand: Hand): RoundEnd {
  for (const s of hand.seats) {
    s.bet = 0;
    s.acted = -1;
  }
  hand.currentBet = 0;
  hand.minRaise = hand.bb;
  if (liveCount(hand) <= 1) return 'uncontested';
  if (hand.street === 'river') return 'showdown';

  const actors = hand.seats.filter(canAct).length;
  if (actors <= 1) {
    runOut(hand);
    return 'showdown';
  }
  dealStreet(hand);
  hand.toAct = firstToAct(
    hand,
    nextSeat(hand.seats, hand.button, (s) => !s.out),
  );
  if (roundComplete(hand)) hand.toAct = -1;
  return 'next';
}

export function dealStreet(hand: Hand): void {
  if (hand.street === 'preflop') {
    hand.board.push(draw(hand), draw(hand), draw(hand));
    hand.street = 'flop';
  } else if (hand.street === 'flop') {
    hand.board.push(draw(hand));
    hand.street = 'turn';
  } else if (hand.street === 'turn') {
    hand.board.push(draw(hand));
    hand.street = 'river';
  }
}

export function runOut(hand: Hand): void {
  while (hand.street !== 'river') dealStreet(hand);
}

export interface Pot {
  amount: number;
  eligible: number[];
}

// Main pot plus side pots from each all-in level. Folded chips go into the pots they reach.
export function computePots(seats: Seat[]): Pot[] {
  const levels = [...new Set(seats.filter(isLive).map((s) => s.committed))].sort((a, b) => a - b);
  const pots: Pot[] = [];
  let prev = 0;
  for (const level of levels) {
    let amount = 0;
    for (const s of seats) amount += Math.max(0, Math.min(s.committed, level) - prev);
    const eligible = seats.flatMap((s, i) => (isLive(s) && s.committed >= level ? [i] : []));
    if (amount > 0) pots.push({ amount, eligible });
    prev = level;
  }
  // chips committed above the top live level (only possible from folded seats)
  let extra = 0;
  for (const s of seats) extra += Math.max(0, s.committed - prev);
  if (extra > 0) {
    if (pots.length) pots[pots.length - 1].amount += extra;
    else pots.push({ amount: extra, eligible: seats.flatMap((s, i) => (isLive(s) ? [i] : [])) });
  }
  return pots;
}

export interface PotResult {
  amount: number;
  eligible: number[];
  winners: number[];
}

export interface Showdown {
  pots: PotResult[];
  won: number[]; // per seat
  scores: number[]; // per seat, -1 if not shown
  committed: number[]; // per seat, what each put in this hand
}

// Awards every pot. `scoreOf` lets callers override (e.g. a standing claim); default is the real hand.
export function settle(hand: Hand, scoreOf?: (seat: number) => number): Showdown {
  const seats = hand.seats;
  const won = seats.map(() => 0);
  const scores = seats.map(() => -1);
  const committed = seats.map((s) => s.committed);
  const live = seats.flatMap((s, i) => (isLive(s) ? [i] : []));

  if (live.length === 1) {
    const total = pot(hand);
    won[live[0]] = total;
    seats[live[0]].stack += total;
    for (const s of seats) s.committed = 0;
    return { pots: [{ amount: total, eligible: live, winners: live }], won, scores, committed };
  }

  for (const i of live) {
    scores[i] = scoreOf ? scoreOf(i) : evaluate([...seats[i].hole, ...hand.board]).score;
  }

  const pots = computePots(seats).map((p) => {
    let best = -Infinity;
    for (const i of p.eligible) best = Math.max(best, scores[i]);
    const winners = p.eligible.filter((i) => scores[i] === best);
    // odd chips go to the first winner left of the button
    const ordered: number[] = [];
    for (let k = 1; k <= seats.length; k++) {
      const i = (hand.button + k) % seats.length;
      if (winners.includes(i)) ordered.push(i);
    }
    const share = Math.floor(p.amount / ordered.length);
    let rem = p.amount - share * ordered.length;
    for (const i of ordered) {
      const amt = share + (rem > 0 ? 1 : 0);
      if (rem > 0) rem--;
      won[i] += amt;
      seats[i].stack += amt;
    }
    return { amount: p.amount, eligible: p.eligible, winners: ordered };
  });

  for (const s of seats) s.committed = 0;
  return { pots, won, scores, committed };
}

export function totalChips(hand: Hand): number {
  let t = 0;
  for (const s of hand.seats) t += s.stack + s.committed;
  return t;
}
