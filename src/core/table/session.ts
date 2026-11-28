import { BALANCE, type Bucket, type TableSpec } from '../content/balance';
import { READ_CARDS } from '../content/cards';
import { TUTORIAL_PROFILES, sitterDef } from '../content/sitters';
import { TILT_LINES } from '../content/tells';
import { type Card } from '../cards';
import { equity } from '../equity';
import { describeCards } from '../evaluator';
import { type GameState, emit, loseShards } from '../game';
import {
  type CallLog,
  type Dossier,
  type TellLog,
  addEvidence,
  knowledgeOf,
  newDossier,
  poleNote,
  reveal,
  revealVice,
  revealedCount,
  unrevealed,
} from '../reads';
import { chance, int, pick, shuffle } from '../rng';
import { insightAfterCall, insightAfterShowdownLoss, payout } from '../scoring';
import {
  type Knowledge,
  type Posterior,
  averagedPolicy,
  knowledgeFromProfile,
  mix,
  priorPosterior,
  updateOnAction,
  updateOnSignature,
  type CtxBase,
} from '../sitters/odds';
import {
  type Choice,
  type PolicyCtx,
  type Probs,
  bucketOf,
  policy,
  raiseTo,
  sample,
} from '../sitters/policy';
import { type Profile, ROMAN, VICE_NAMES, parseProfile, randomProfile } from '../sitters/profile';
import { rollSignature, rollTrait, rollViceHint, traitTellChance } from '../sitters/tells';
import {
  type ActionRecord,
  type Hand,
  type Move,
  type Street,
  act,
  canAct,
  endRound,
  isLive,
  legal,
  liveCount,
  newHand,
  pot,
  settle,
} from './engine';

export const JACK = 'jack';
export const JACK_SEAT = 0;

export type Phase = 'callit' | 'betting' | 'jack' | 'showdown' | 'handover' | 'over';

export interface SitterFx {
  sunkCost: boolean;
  anchoring: boolean;
  gamblersFallacy: boolean;
}

export interface SitterState {
  id: string;
  seat: number;
  profile: Profile;
  dossier: Dossier;
  tiltUntil: number;
  suspicion: number;
  rapport: boolean;
  locked: boolean;
  lockTriedHand: number;
  foldStreak: number;
  silenced: boolean;
  toldThisHand: boolean;
  viceHintDone: boolean;
  raisedThisHand: boolean;
  lostLastHand: boolean;
  strength: { street: Street; equity: number; bucket: Bucket } | null;
  posterior: Posterior;
  fx: SitterFx;
}

export interface RevealRow {
  seat: number;
  id: string;
  hole: Card[];
  handName: string;
  won: number;
  folded: boolean;
}

export interface HandSummary {
  handNo: number;
  board: Card[];
  rows: RevealRow[];
  showdown: boolean;
  jackLive: boolean;
  jackNet: number;
  stakes: number;
  insightUsed: number;
  payout: number;
  insightAfter: number;
  lostShowdown: boolean;
  winners: string[];
  potTotal: number;
}

export interface TableStats {
  right: number;
  wrong: number;
  tilts: number;
  payouts: number[];
}

export interface TableState {
  spec: TableSpec;
  sitters: SitterState[];
  seatIds: string[];
  stacks: number[];
  button: number;
  handNo: number;
  hand: Hand | null;
  phase: Phase;
  score: number;
  insight: number;
  nerve: number;
  readHand: string[];
  drawPile: string[];
  discard: string[];
  predictions: Record<string, Choice>;
  firstActed: Record<string, boolean>;
  jackRaises: number;
  pokerFace: boolean;
  bigRaise: boolean;
  quotaReached: boolean;
  summary: HandSummary | null;
  result: 'cleared' | 'failed' | null;
  stats: TableStats;
}

export function table(g: GameState): TableState {
  if (!g.table) throw new Error('no table');
  return g.table;
}

function hand(t: TableState): Hand {
  if (!t.hand) throw new Error('no hand');
  return t.hand;
}

export function sitterById(t: TableState, id: string): SitterState {
  const s = t.sitters.find((x) => x.id === id);
  if (!s) throw new Error(`no sitter ${id}`);
  return s;
}

export function sitterAtSeat(t: TableState, seat: number): SitterState | undefined {
  return t.sitters.find((x) => x.seat === seat);
}

export function isTilted(t: TableState, s: SitterState): boolean {
  return t.handNo <= s.tiltUntil;
}

export function nameOf(id: string): string {
  return id === JACK ? 'Jack' : sitterDef(id).short;
}

// ---- setup

function profileFor(g: GameState, spec: TableSpec, id: string): Profile {
  const def = sitterDef(id);
  if (def.fixedType) return parseProfile(def.fixedType, def.fixedVice ?? 1);
  const tut = TUTORIAL_PROFILES[id];
  if (tut && spec.fixedSitters?.includes(id)) return parseProfile(tut.type, tut.vice);
  return randomProfile(g.rng.run);
}

export function setupTable(g: GameState, spec: TableSpec, sitterIds: string[]): void {
  const sitters: SitterState[] = sitterIds.map((id, i) => ({
    id,
    seat: i + 1,
    profile: profileFor(g, spec, id),
    dossier: newDossier(),
    tiltUntil: -1,
    suspicion: 0,
    rapport: false,
    locked: false,
    lockTriedHand: -1,
    foldStreak: 0,
    silenced: false,
    toldThisHand: false,
    viceHintDone: false,
    raisedThisHand: false,
    lostLastHand: false,
    strength: null,
    posterior: priorPosterior(),
    fx: { sunkCost: false, anchoring: false, gamblersFallacy: false },
  }));
  const seatIds = [JACK, ...sitterIds];
  g.table = {
    spec,
    sitters,
    seatIds,
    stacks: seatIds.map(() => BALANCE.startingStack),
    button: int(g.rng.deal, seatIds.length),
    handNo: 0,
    hand: null,
    phase: 'handover',
    score: 0,
    insight: BALANCE.insight.start,
    nerve: 0,
    readHand: [],
    drawPile: shuffle(g.rng.cards, [...g.run.deck]),
    discard: [],
    predictions: {},
    firstActed: {},
    jackRaises: 0,
    pokerFace: false,
    bigRaise: false,
    quotaReached: false,
    summary: null,
    result: null,
    stats: { right: 0, wrong: 0, tilts: 0, payouts: [] },
  };
  startHand(g);
}

function drawCards(g: GameState, n: number): void {
  const t = table(g);
  for (let i = 0; i < n; i++) {
    if (t.drawPile.length === 0) {
      t.drawPile = shuffle(g.rng.cards, t.discard);
      t.discard = [];
    }
    const c = t.drawPile.pop();
    if (c === undefined) return;
    t.readHand.push(c);
  }
}

export function startHand(g: GameState): void {
  const t = table(g);
  t.handNo++;
  g.run.stats.handsPlayed++;
  for (let k = 1; k <= t.stacks.length; k++) {
    const i = (t.button + k) % t.stacks.length;
    if (t.stacks[i] > 0) {
      t.button = i;
      break;
    }
  }
  const deck = shuffle(
    g.rng.deal,
    Array.from({ length: 52 }, (_, i) => i),
  );
  t.hand = newHand(
    t.seatIds.map((id, i) => ({ id, stack: t.stacks[i] })),
    t.button,
    t.spec.blinds[0],
    t.spec.blinds[1],
    deck,
  );
  t.jackRaises = 0;
  t.pokerFace = false;
  t.summary = null;
  for (const s of t.sitters) {
    s.silenced = false;
    s.toldThisHand = false;
    s.viceHintDone = false;
    s.raisedThisHand = false;
    s.strength = null;
    s.posterior = priorPosterior();
    s.fx = { sunkCost: false, anchoring: false, gamblersFallacy: false };
    if (
      s.profile.vice === 7 &&
      s.foldStreak >= BALANCE.tilt.gluttonyFoldStreak &&
      !t.hand.seats[s.seat].out
    ) {
      tilt(g, s);
    }
  }
  t.nerve = BALANCE.nerve.perHand;
  drawCards(g, BALANCE.nerve.drawPerHand);
  emit(g, { type: 'deal', hand: t.handNo });
  beginStreet(g);
}

// ---- tells

function logTell(g: GameState, s: SitterState, tell: Omit<TellLog, 'hand' | 'street'>): void {
  const t = table(g);
  const full: TellLog = { ...tell, hand: t.handNo, street: hand(t).street };
  s.dossier.tells.push(full);
  if (tell.kind !== 'quiet' && tell.kind !== 'silent') s.toldThisHand = true;
  if (tell.kind === 'trait' && tell.pole) addEvidence(s.dossier, tell.pole);
  if (tell.kind === 'quiet') addEvidence(s.dossier, 'I');
  emit(g, { type: 'tell', sitterId: s.id, kind: tell.kind, line: tell.line, note: tell.note });
}

function traitTell(g: GameState, s: SitterState): void {
  const tr = rollTrait(g.rng.tells, s.profile);
  logTell(g, s, {
    kind: 'trait',
    line: tr.line,
    note: poleNote(tr.pole),
    suggests: tr.pole,
    axis: tr.axis,
    pole: tr.pole,
    honest: tr.honest,
  });
}

function signatureTell(g: GameState, s: SitterState, honest: boolean): void {
  const def = sitterDef(s.id);
  const k = knowledgeFor(s);
  s.posterior = updateOnSignature(s.posterior, 1 - k.axisP.sn);
  logTell(g, s, {
    kind: 'signature',
    line: def.signature,
    note: 'signature tell: S types only do it when strong',
    suggests: 'strong?',
    honest,
  });
}

export function canTell(g: GameState, s: SitterState): boolean {
  const t = table(g);
  if (s.silenced) return false;
  if (sitterDef(s.id).boss && t.spec.id === 'boss') return false;
  return !hand(t).seats[s.seat].out;
}

function rollTells(g: GameState, s: SitterState): void {
  const t = table(g);
  if (!canTell(g, s)) return;
  const r = g.rng.tells;
  if (chance(r, traitTellChance(s.profile, t.spec.tellMult))) traitTell(g, s);
  if (s.strength && sitterDef(s.id).signature) {
    const sig = rollSignature(r, s.profile, s.strength.bucket);
    if (sig) signatureTell(g, s, sig.honest);
  }
  if (!s.viceHintDone && chance(r, BALANCE.tells.viceHintChance)) {
    s.viceHintDone = true;
    const vh = rollViceHint(r, s.profile);
    s.dossier.viceW[vh.vice] += BALANCE.tells.viceHintWeight;
    logTell(g, s, {
      kind: 'vice',
      line: vh.line,
      note: `hints at Vice ${ROMAN[vh.vice]}, ${VICE_NAMES[vh.vice]}`,
      suggests: `${ROMAN[vh.vice]}?`,
      vice: vh.vice,
      honest: vh.honest,
    });
  }
}

// ---- tilt

export function tilt(g: GameState, s: SitterState): void {
  const t = table(g);
  const was = isTilted(t, s);
  s.tiltUntil = Math.max(s.tiltUntil, t.handNo + BALANCE.tilt.extraHands);
  if (was) return;
  t.stats.tilts++;
  s.dossier.viceW[s.profile.vice] += BALANCE.tells.tiltViceWeight;
  emit(g, { type: 'tilt', sitterId: s.id, vice: s.profile.vice });
  const h = t.hand;
  s.dossier.tells.push({
    hand: t.handNo,
    street: h ? h.street : 'preflop',
    kind: 'tilt',
    line: TILT_LINES[s.profile.vice],
    note: 'tilted',
    suggests: `${ROMAN[s.profile.vice]}?`,
    vice: s.profile.vice,
  });
}

// ---- streets

function computeStrength(g: GameState, s: SitterState): void {
  const t = table(g);
  const h = hand(t);
  const seat = h.seats[s.seat];
  const live = liveCount(h);
  const eq = equity(seat.hole, h.board, live - 1, BALANCE.equity.samples, g.rng.equity);
  s.strength = { street: h.street, equity: eq, bucket: bucketOf(eq, live) };
}

function beginStreet(g: GameState): void {
  const t = table(g);
  const h = hand(t);
  t.predictions = {};
  t.firstActed = {};
  t.bigRaise = false;
  emit(g, { type: 'street', street: h.street });
  for (const s of t.sitters) {
    if (!isLive(h.seats[s.seat])) continue;
    computeStrength(g, s);
    rollTells(g, s);
  }
  if (h.toAct === -1) finishRound(g);
  else t.phase = 'callit';
}

function finishRound(g: GameState): void {
  const t = table(g);
  const h = hand(t);
  const res = endRound(h);
  if (res === 'uncontested') resolveHand(g);
  else if (res === 'showdown') {
    if (isLive(h.seats[JACK_SEAT])) t.phase = 'showdown';
    else resolveHand(g);
  } else beginStreet(g);
}

function route(g: GameState): void {
  const t = table(g);
  const h = hand(t);
  if (h.toAct === -1) finishRound(g);
  else if (h.toAct === JACK_SEAT) t.phase = 'jack';
  else t.phase = 'betting';
}

// ---- call-it phase

export function canPredict(t: TableState, s: SitterState): boolean {
  const h = t.hand;
  return !!h && t.phase === 'callit' && canAct(h.seats[s.seat]) && !t.firstActed[s.id];
}

export function setPrediction(g: GameState, sitterId: string, choice: Choice | null): void {
  const t = table(g);
  const s = sitterById(t, sitterId);
  if (!canPredict(t, s)) return;
  if (choice === null) delete t.predictions[sitterId];
  else t.predictions[sitterId] = choice;
}

export function dealOn(g: GameState): void {
  const t = table(g);
  if (t.phase !== 'callit') return;
  route(g);
}

// ---- betting

function choiceOf(rec: ActionRecord): Choice {
  if (rec.kind === 'fold') return 'fold';
  if (rec.kind === 'check' || rec.kind === 'call') return 'call';
  return 'raise';
}

function afterAction(g: GameState, rec: ActionRecord, prevBet: number): void {
  const t = table(g);
  const h = hand(t);
  if (rec.kind === 'raise' && prevBet > 0) {
    const preflopOpen = rec.street === 'preflop' && prevBet <= h.bb;
    if (!preflopOpen && rec.to >= BALANCE.tilt.slothRaiseMultiple * prevBet) t.bigRaise = true;
  }
  emit(g, {
    type: 'action',
    seat: rec.seat,
    who: t.seatIds[rec.seat],
    kind: rec.kind,
    to: rec.to,
    allIn: rec.allIn,
  });
}

export function knowledgeFor(s: SitterState): Knowledge {
  return s.locked ? knowledgeFromProfile(s.profile) : knowledgeOf(s.dossier);
}

function ctxFor(g: GameState, s: SitterState): CtxBase {
  const t = table(g);
  const h = hand(t);
  const seat = h.seats[s.seat];
  const owe = Math.max(0, h.currentBet - seat.bet);
  const lg = legal(h, s.seat);
  const potNow = pot(h);
  const raises = h.actions.filter(
    (a) => a.street === h.street && (a.kind === 'bet' || a.kind === 'raise'),
  ).length;
  return {
    facingBet: owe > 0,
    potOdds: lg.toCall / Math.max(1, potNow + lg.toCall),
    canRaise: lg.canRaise && raises < BALANCE.policy.maxRaisesPerStreet,
    raisesThisStreet: raises,
    rapport: s.rapport,
    jackRaises: t.jackRaises,
    jackBetting: h.lastAggressor === JACK_SEAT && owe > 0,
    jackInHand: isLive(h.seats[JACK_SEAT]),
    suspicion: s.suspicion,
    tilted: isTilted(t, s),
    noFold: s.fx.sunkCost,
    forceRaise: s.fx.gamblersFallacy && s.lostLastHand,
  };
}

function decisionTilts(g: GameState, s: SitterState): void {
  const t = table(g);
  const h = hand(t);
  const seat = h.seats[s.seat];
  const owe = Math.max(0, h.currentBet - seat.bet);
  const potNow = pot(h);
  const v = s.profile.vice;
  const T = BALANCE.tilt;
  if (v === 5 && seat.committed > T.avariceStackShare * seat.startStack) tilt(g, s);
  if (v === 6 && owe > 0) {
    const shover = h.lastAggressor >= 0 ? h.seats[h.lastAggressor] : null;
    if (owe >= potNow - owe || shover?.allIn) tilt(g, s);
  }
  if (v === 8 && s.raisedThisHand && h.lastAggressor !== s.seat && owe > 0) tilt(g, s);
  if (v === 9 && t.bigRaise && owe > 0) tilt(g, s);
}

// strength the sitter acts on: cached for the street
function strengthOf(g: GameState, s: SitterState): { equity: number; bucket: Bucket } {
  const h = hand(table(g));
  if (!s.strength || s.strength.street !== h.street) computeStrength(g, s);
  return s.strength!;
}

export function sitterProbs(g: GameState, s: SitterState): Probs {
  const st = strengthOf(g, s);
  const ctx: PolicyCtx = { ...ctxFor(g, s), bucket: st.bucket, equity: st.equity };
  return policy(s.profile, ctx);
}

export function stepSitter(g: GameState): void {
  const t = table(g);
  if (t.phase !== 'betting') return;
  const h = hand(t);
  const s = sitterAtSeat(t, h.toAct);
  if (!s) throw new Error('seat to act is not a sitter');

  decisionTilts(g, s);
  const base = ctxFor(g, s);
  const k = knowledgeFor(s);
  const avg = averagedPolicy(k, base, liveCount(h));
  const st = strengthOf(g, s);
  const probs = policy(s.profile, { ...base, bucket: st.bucket, equity: st.equity });
  const choice = sample(g.rng.ai, probs);

  let move: Move;
  const lg = legal(h, s.seat);
  if (choice === 'fold' && lg.canFold) move = { kind: 'fold' };
  else if (choice === 'raise' && lg.canRaise) {
    const to = raiseTo(
      g.rng.ai,
      s.profile,
      {
        currentBet: h.currentBet,
        pot: pot(h),
        toCall: lg.toCall,
        minTo: lg.minTo,
        maxTo: lg.maxTo,
        bb: h.bb,
      },
      isTilted(t, s),
      s.fx.anchoring,
    );
    move = { kind: 'raise', to };
    s.fx.anchoring = false;
    s.fx.gamblersFallacy = false;
    s.raisedThisHand = true;
  } else move = lg.canCheck ? { kind: 'check' } : { kind: 'call' };

  const prevBet = h.currentBet;
  const rec = act(h, move);
  const actual = choiceOf(rec);
  s.posterior = updateOnAction(s.posterior, avg, actual);
  afterAction(g, rec, prevBet);
  if (!t.firstActed[s.id]) {
    t.firstActed[s.id] = true;
    resolvePrediction(g, s, actual);
  }
  route(g);
}

function resolvePrediction(g: GameState, s: SitterState, actual: Choice): void {
  const t = table(g);
  const predicted = t.predictions[s.id];
  if (!predicted) return;
  const right = predicted === actual;
  const before = t.insight;
  t.insight = insightAfterCall(t.insight, right, s.locked);
  const delta = t.insight - before;
  const log: CallLog = { hand: t.handNo, street: hand(t).street, predicted, actual, right, delta };
  s.dossier.calls.push(log);
  if (right) {
    t.stats.right++;
    g.run.stats.rightCalls++;
  } else {
    t.stats.wrong++;
    g.run.stats.wrongCalls++;
  }
  emit(g, { type: 'call', sitterId: s.id, predicted, actual, right, delta });
}

export function jackLegal(g: GameState) {
  const t = table(g);
  return legal(hand(t), JACK_SEAT);
}

export function jackAct(g: GameState, move: Move): void {
  const t = table(g);
  if (t.phase !== 'jack') return;
  const h = hand(t);
  const prevBet = h.currentBet;
  const rec = act(h, move);
  if (rec.kind === 'bet' || rec.kind === 'raise') t.jackRaises++;
  afterAction(g, rec, prevBet);
  route(g);
}

export function jackShow(g: GameState): void {
  const t = table(g);
  if (t.phase !== 'showdown') return;
  resolveHand(g);
}

// ---- hand end

function resolveHand(g: GameState): void {
  const t = table(g);
  const h = hand(t);
  const potTotal = pot(h);
  const showdown = liveCount(h) > 1;
  const liveBefore = h.seats.map((s) => isLive(s));
  const res = settle(h);
  const jackNet = res.won[JACK_SEAT] - res.committed[JACK_SEAT];
  const jackLive = liveBefore[JACK_SEAT];
  const insightUsed = t.insight;
  let stakes = 0;
  let paid = 0;
  let lostShowdown = false;

  if (jackNet > 0) {
    stakes = jackNet;
    paid = payout(stakes, t.insight);
    t.score += paid;
    t.stats.payouts.push(paid);
    g.run.stats.payouts++;
    g.run.stats.insightAtPayout.push(t.insight);
    g.run.stats.bestPayout = Math.max(g.run.stats.bestPayout, paid);
    emit(g, { type: 'payout', stakes, insight: t.insight, total: paid });
    t.insight = BALANCE.insight.start;
  } else if (showdown && jackLive && jackNet < 0) {
    lostShowdown = true;
    const before = t.insight;
    t.insight = insightAfterShowdownLoss(t.insight);
    if (t.insight !== before)
      emit(g, {
        type: 'insight',
        value: t.insight,
        delta: t.insight - before,
        reason: 'lost showdown',
      });
  }

  const bigPot = BALANCE.tilt.envyPotBigBlinds * h.bb;
  for (const s of t.sitters) {
    const i = s.seat;
    if (h.seats[i].out) continue;
    const v = s.profile.vice;
    if (showdown && liveBefore[i] && res.won[i] === 0) {
      if (v === 3) tilt(g, s);
      if (v === 2 && res.won[JACK_SEAT] > 0) tilt(g, s);
    }
    if (v === 4 && res.won.some((w, j) => j !== i && w >= bigPot)) tilt(g, s);
    if (s.fx.sunkCost && res.won[i] < res.committed[i]) tilt(g, s);

    const foldedPre = h.actions.some(
      (a) => a.seat === i && a.kind === 'fold' && a.street === 'preflop',
    );
    s.foldStreak = foldedPre ? s.foldStreak + 1 : 0;
    s.lostLastHand = res.won[i] < res.committed[i];
    if (!s.toldThisHand && !s.silenced && canTell(g, s)) {
      logTell(g, s, {
        kind: 'quiet',
        line: 'Quiet all hand',
        note: poleNote('I'),
        suggests: 'I',
        pole: 'I',
        axis: 'ei',
      });
    }
  }

  t.stacks = h.seats.map((s) => s.stack);
  const rows: RevealRow[] = h.seats.map((s, i) => ({
    seat: i,
    id: t.seatIds[i],
    hole: [...s.hole],
    handName: describeCards([...s.hole, ...h.board]),
    won: res.won[i],
    folded: !liveBefore[i],
  }));
  const winners = rows.filter((r) => r.won > 0).map((r) => r.id);
  t.summary = {
    handNo: t.handNo,
    board: [...h.board],
    rows,
    showdown,
    jackLive,
    jackNet,
    stakes,
    insightUsed,
    payout: paid,
    insightAfter: t.insight,
    lostShowdown,
    winners,
    potTotal,
  };

  t.discard.push(...t.readHand);
  t.readHand = [];
  if (!t.quotaReached && t.score >= t.spec.quota) {
    t.quotaReached = true;
    emit(g, { type: 'quota' });
  }
  t.phase = 'handover';
}

export function tableShouldEnd(t: TableState): boolean {
  const jackBust = t.stacks[JACK_SEAT] <= 0;
  const sittersLeft = t.stacks.some((s, i) => i !== JACK_SEAT && s > 0);
  return jackBust || !sittersLeft || t.handNo >= t.spec.hands;
}

export function nextHand(g: GameState, leave = false): void {
  const t = table(g);
  if (t.phase !== 'handover') return;
  if ((leave && t.quotaReached) || tableShouldEnd(t)) endTable(g);
  else startHand(g);
}

function endTable(g: GameState): void {
  const t = table(g);
  const cleared = t.score >= t.spec.quota;
  t.result = cleared ? 'cleared' : 'failed';
  if (cleared) g.run.stats.tablesCleared++;
  else {
    g.run.stats.tablesFailed++;
    loseShards(g, BALANCE.mirror.failTable, 'table failed');
  }
  t.phase = 'over';
}

// ---- read cards

export type CardError = 'phase' | 'nerve' | 'target' | 'vice';

export function cardCost(g: GameState, index: number): number {
  const t = table(g);
  const def = READ_CARDS[t.readHand[index]];
  return def ? def.cost : 0;
}

export function playCard(
  g: GameState,
  index: number,
  targetId?: string,
  viceGuess?: number,
): CardError | null {
  const t = table(g);
  if (t.phase !== 'callit') return 'phase';
  const id = t.readHand[index];
  const def = READ_CARDS[id];
  if (!def) return 'target';
  const cost = cardCost(g, index);
  if (cost > t.nerve) return 'nerve';
  const h = hand(t);
  let s: SitterState | undefined;
  if (def.target === 'sitter') {
    if (!targetId) return 'target';
    s = sitterById(t, targetId);
    if (h.seats[s.seat].out) return 'target';
  }
  if (id === 'provoke' && !(viceGuess && viceGuess >= 1 && viceGuess <= 9)) return 'vice';

  t.nerve -= cost;
  t.readHand.splice(index, 1);
  t.discard.push(id);
  const text = applyCard(g, id, s, viceGuess);
  emit(g, { type: 'card', cardId: id, targetId: s?.id, text });
  return null;
}

function bumpInsight(g: GameState, n: number, reason: string): void {
  const t = table(g);
  t.insight += n;
  emit(g, { type: 'insight', value: t.insight, delta: n, reason });
}

function revealRandom(g: GameState, s: SitterState): string | null {
  const axes = unrevealed(s.dossier);
  if (axes.length === 0) return null;
  const axis = pick(g.rng.cards, axes);
  const letter = reveal(s.dossier, s.profile, axis);
  emit(g, { type: 'reveal', sitterId: s.id, what: letter });
  return letter;
}

function applyCard(
  g: GameState,
  id: string,
  s: SitterState | undefined,
  viceGuess?: number,
): string {
  const t = table(g);
  const h = hand(t);
  switch (id) {
    case 'coldRead': {
      const letter = revealRandom(g, s!);
      if (letter) return `${nameOf(s!.id)} is ${letter}.`;
      bumpInsight(g, 1, 'Cold Read');
      return 'Nothing left to read. +1 Insight.';
    }
    case 'deepRead': {
      const a = revealRandom(g, s!);
      const b = revealRandom(g, s!);
      const got = [a, b].filter(Boolean);
      return got.length ? `${nameOf(s!.id)} is ${got.join(' and ')}.` : 'Nothing left to read.';
    }
    case 'stareDown': {
      if (s!.silenced) return `${nameOf(s!.id)} gives you nothing.`;
      const st = isLive(h.seats[s!.seat]) ? strengthOf(g, s!) : null;
      const sig =
        st && sitterDef(s!.id).signature ? rollSignature(g.rng.tells, s!.profile, st.bucket) : null;
      if (sig) signatureTell(g, s!, sig.honest);
      else traitTell(g, s!);
      return `${nameOf(s!.id)} shifts under your stare.`;
    }
    case 'smallTalk': {
      for (const x of t.sitters) {
        if (h.seats[x.seat].out || x.silenced) continue;
        if (x.profile.ei === 'E') traitTell(g, x);
        else
          logTell(g, x, {
            kind: 'quiet',
            line: 'keeps out of the small talk',
            note: poleNote('I'),
            suggests: 'I',
            pole: 'I',
            axis: 'ei',
          });
      }
      return 'You make small talk around the table.';
    }
    case 'barnum': {
      const x = s!;
      const letter = reveal(x.dossier, x.profile, 'tf');
      emit(g, { type: 'reveal', sitterId: x.id, what: letter });
      if (x.profile.tf === 'F') {
        x.rapport = true;
        bumpInsight(g, 1, 'Barnum Statement');
        return `${nameOf(x.id)} warms to you. F.`;
      }
      return `${nameOf(x.id)} is unmoved. T.`;
    }
    case 'provoke': {
      const x = s!;
      if (viceGuess === x.profile.vice) {
        revealVice(x.dossier, x.profile.vice);
        emit(g, { type: 'reveal', sitterId: x.id, what: ROMAN[x.profile.vice] });
        tilt(g, x);
        return `${nameOf(x.id)} snaps. Vice ${ROMAN[x.profile.vice]}, ${VICE_NAMES[x.profile.vice]}.`;
      }
      x.silenced = true;
      x.dossier.viceCandidates = x.dossier.viceCandidates.filter((v) => v !== viceGuess);
      logTell(g, x, {
        kind: 'silent',
        line: 'goes quiet after your jab',
        note: `not Vice ${ROMAN[viceGuess ?? 0]}`,
        suggests: `not ${ROMAN[viceGuess ?? 0]}`,
      });
      return `${nameOf(x.id)} goes quiet. Not ${VICE_NAMES[viceGuess ?? 0]}.`;
    }
    case 'pokerFace':
      t.pokerFace = true;
      return 'Your face gives nothing away this hand.';
    default:
      return '';
  }
}

// ---- what Jack sees

export interface OddsView {
  canPredict: boolean;
  show: boolean;
  probs: Probs | null;
}

export function oddsFor(g: GameState, sitterId: string): OddsView {
  const t = table(g);
  const s = sitterById(t, sitterId);
  const can = canPredict(t, s);
  const show = s.locked || revealedCount(s.dossier) >= BALANCE.odds.minRevealed;
  if (!can || !show || !t.hand) return { canPredict: can, show: show && can, probs: null };
  const k = knowledgeFor(s);
  const avg = averagedPolicy(k, ctxFor(g, s), liveCount(t.hand));
  return { canPredict: can, show: true, probs: mix(s.posterior, avg) };
}

export function jackHandLabel(t: TableState): string {
  const h = t.hand;
  if (!h) return '';
  return describeCards([...h.seats[JACK_SEAT].hole, ...h.board]);
}

export function potTotal(t: TableState): number {
  return t.hand ? pot(t.hand) : 0;
}
