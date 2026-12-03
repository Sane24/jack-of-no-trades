import { BALANCE, INTENTS, type Intent, type Tier } from '../content/balance';
import { ARCANA } from '../content/arcana';
import { CARD_DEFS, GIFT_CARDS } from '../content/cards';
import { sitterDef } from '../content/sitters';
import { VICE_MOVES, INTENT_WORD } from '../content/tells';
import {
  addToHand,
  castFromHand,
  discardHand,
  drawCards,
  findInHand,
  makePiles,
  playFromHand,
} from '../cards/deck';
import { handBase } from '../cards/hands';
import { SUIT_NAMES, rankWord } from '../cards/playing';
import { type GameState, emit } from '../game';
import {
  type LockGuess,
  addEvidence,
  judgeLock,
  knowledgeFromProfile,
  knowledgeOf,
  newDossier,
  poleNote,
  reveal,
  revealVice,
  revealedCount,
  unrevealed,
} from '../reads';
import { chance, int, pick, shuffle } from '../rng';
import { type IntentProbs, intentPolicy, rollCycle, sampleIntent } from '../sitters/intent';
import { liarChance } from '../sitters/liar';
import { intentOdds } from '../sitters/odds';
import {
  AXES,
  type Axis,
  type Letter,
  POLES,
  ROMAN,
  VICE_NAMES,
  parseProfile,
  randomProfile,
} from '../sitters/profile';
import {
  honestTell,
  rollIntentTell,
  rollTrait,
  rollViceHint,
  traitTellChance,
} from '../sitters/tells';
import { isImpossibleClaim, isTruthfulClaim, claimPressure, liarOutcome } from './claims';
import { applyPressure, computePressure, temperamentSuit, type PressureCalc } from './pressure';
import type { Battle, BattleMods, CardInst, Foe, PendingClaim, ScoreView, TurnFx } from './types';

const T = BALANCE;

// ---- access

export function battle(g: GameState): Battle {
  if (!g.battle) throw new Error('no battle');
  return g.battle;
}

export function foeById(b: Battle, id: string): Foe {
  const f = b.foes.find((x) => x.id === id);
  if (!f) throw new Error(`no foe ${id}`);
  return f;
}

export function activeFoes(b: Battle): Foe[] {
  return b.foes.filter((f) => f.status === 'active');
}

export function isTilted(f: Foe): boolean {
  return f.tiltLeft > 0;
}

function freshTurnFx(): TurnFx {
  return {
    anteUp: false,
    raise: false,
    castCount: 0,
    insightGained: 0,
    handPlayed: false,
    haloEffect: false,
    skipped: false,
  };
}

export function hasTrade(g: GameState, code: string): boolean {
  return g.run.trades.includes(code);
}

export function hasKeepsake(g: GameState, id: string): boolean {
  return g.run.keepsakes.includes(id);
}

// a Trade, Keepsake or Arcana doing something the player should see
function itemNote(g: GameState, name: string, text: string): void {
  emit(g, { type: 'item', name, text });
}

// ---- setup

export const NO_MODS: BattleMods = {
  freeRead: false,
  nerveTurn1: 0,
  drawTurn1: 0,
  revealEach: 0,
  insightStart: 0,
  jackGuard: 0,
  foePress: 0,
  foeGuardValue: 0,
  foeGuardStart: 0,
  foeComposure: 1,
  handMult: 1,
  tellMult: 1,
  honestTells: false,
  rightBonus: 0,
  wrongExtra: 0,
};

const MULT_MODS = new Set(['foeComposure', 'handMult', 'tellMult']);

// stack modifiers: multipliers multiply, flags or, numbers add (insightStart keeps the higher)
export function mergeMods(...list: (Partial<BattleMods> | null | undefined)[]): BattleMods {
  const out: Record<string, number | boolean> = { ...NO_MODS };
  for (const m of list) {
    if (!m) continue;
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === 'boolean') out[k] = (out[k] as boolean) || v;
      else if (MULT_MODS.has(k)) out[k] = (out[k] as number) * v;
      else if (k === 'insightStart') out[k] = Math.max(out[k] as number, v);
      else out[k] = (out[k] as number) + v;
    }
  }
  return out as unknown as BattleMods;
}

export interface BattleSetup {
  kind: Tier;
  name: string;
  foes: string[];
  tutorial?: boolean;
  knownVices?: string[]; // sitters whose core the Almanac already knows
  mods?: Partial<BattleMods>;
  bossMask?: string; // the boss's starting mask, rolled at run start
  studied?: Axis[]; // boss letters Jack studied at the Rest
}

function rollRange(g: GameState, r: readonly [number, number]): number {
  return r[0] + int(g.rng.run, r[1] - r[0] + 1);
}

function makeFoe(g: GameState, id: string, seat: number, setup: BattleSetup): Foe {
  const def = sitterDef(id);
  const tut = setup.tutorial && def.tutorialMask;
  const isBoss = setup.kind === 'boss';
  const mask = tut ? def.tutorialMask! : isBoss && setup.bossMask ? setup.bossMask : null;
  const profile = mask
    ? parseProfile(mask, def.vice)
    : { ...randomProfile(g.rng.run), vice: def.vice };
  const tier = T.tiers[setup.kind];
  const mods = mergeMods(setup.mods);
  const composure = Math.round(
    (tut ? T.tutorial.composure : rollRange(g, tier.composure)) * mods.foeComposure,
  );
  const dossier = newDossier();
  if (setup.knownVices?.includes(id)) {
    revealVice(dossier, def.vice);
    dossier.viceFromAlmanac = true;
  }
  if (isBoss) for (const a of setup.studied ?? []) reveal(dossier, profile, a);
  return {
    id,
    seat,
    tier: setup.kind,
    profile,
    composure,
    maxComposure: composure,
    guard: tier.startGuard + mods.foeGuardStart,
    pressValue: (tut ? T.tutorial.press : rollRange(g, tier.press)) + mods.foePress,
    guardValue: (tut ? T.tutorial.guard : rollRange(g, tier.guard)) + mods.foeGuardValue,
    suspicion: 0,
    intent: 'guard',
    viceMove: false,
    intentSeen: false,
    history: [],
    cycle: rollCycle(g.rng.run),
    cycleIdx: 0,
    tell: null,
    tiltLeft: 0,
    shutDownSkip: false,
    status: 'active',
    read: false,
    hurtLastTurn: false,
    hurtThisTurn: false,
    dossier,
    fx: {
      noGuard: false,
      pressCap: 0,
      repeat: false,
      footInDoor: false,
      mustPress: false,
      guardIgnore: 0,
      seeNext: false,
    },
    giftGiven: false,
    boss: isBoss ? { phase: 1, phase2Turns: 0, rerolled: [] } : null,
  };
}

export function startBattle(g: GameState, setup: BattleSetup): void {
  const foes = setup.foes.map((id, i) => makeFoe(g, id, i + 1, setup));
  const { piles, nextUid } = makePiles(g.run.deck, g.rng.deck);
  g.battle = {
    kind: setup.kind,
    tutorial: !!setup.tutorial,
    name: setup.name,
    foes,
    turn: 0,
    phase: 'player',
    insight: T.insight.start,
    nerve: 0,
    guard: 0,
    piles,
    nextUid,
    committed: [],
    predictions: {},
    turnFx: freshTurnFx(),
    confirmation: false,
    idleTurns: 0,
    lockedThisTurn: false,
    actQueue: [],
    claim: null,
    lastScore: null,
    results: [],
    stats: {
      handsPlayed: 0,
      bestHand: 0,
      bestHandLabel: '',
      rightCalls: 0,
      wrongCalls: 0,
      pressureDealt: 0,
      strainTaken: 0,
      liesCaught: 0,
    },
    exposeNext: 0,
    once: { barrister: false, magistrate: false, veil: false, monocle: false, freeRead: false },
    mods: mergeMods(setup.mods),
  };
  g.run.stats.battles++;
  for (const id of setup.foes) if (!g.run.met.includes(id)) g.run.met.push(id);
  const b = g.battle;
  if (hasKeepsake(g, 'penny')) b.insight = T.keepsakes.pennyInsight;
  if (b.mods.insightStart) b.insight = Math.max(b.insight, b.mods.insightStart);
  if (hasTrade(g, 'ESFJ')) {
    for (const f of b.foes) revealRandom(g, f);
    itemNote(g, 'ESFJ The Innkeeper', 'One letter of each sitter, on the house.');
  }
  for (let i = 0; i < b.mods.revealEach; i++) for (const f of b.foes) revealRandom(g, f);
  startTurn(g);
  b.guard += b.mods.jackGuard;
}

// ---- shared effects

function gainInsight(g: GameState, n: number, reason: string): void {
  const b = battle(g);
  if (n <= 0) return;
  b.insight += n;
  b.turnFx.insightGained += n;
  emit(g, { type: 'insight', value: b.insight, delta: n, reason });
  if (b.turnFx.insightGained >= T.tilt.envyInsight) {
    for (const f of activeFoes(b)) if (f.profile.vice === 4) tilt(g, f);
  }
}

function loseInsight(g: GameState, n: number, reason: string): void {
  const b = battle(g);
  const before = b.insight;
  b.insight = Math.max(T.insight.min, b.insight - n);
  if (b.insight !== before)
    emit(g, { type: 'insight', value: b.insight, delta: b.insight - before, reason });
}

function spendInsight(g: GameState): void {
  battle(g).insight = T.insight.start;
}

export function strainJack(
  g: GameState,
  amount: number,
  reason: string,
  ignoreGuard = false,
): number {
  const b = battle(g);
  let n = amount;
  if (b.turnFx.raise) n *= T.cards.raiseMult;
  if (!ignoreGuard) {
    const absorbed = Math.min(b.guard, n);
    b.guard -= absorbed;
    n -= absorbed;
  }
  if (n > 0) {
    g.run.self = Math.max(0, g.run.self - n);
    b.stats.strainTaken += n;
    g.run.stats.selfLost[reason] = (g.run.stats.selfLost[reason] ?? 0) + n;
  }
  emit(g, { type: 'strain', amount: n, reason });
  checkEnd(g);
  return n;
}

export function heal(g: GameState, n: number): void {
  const before = g.run.self;
  g.run.self = Math.min(g.run.maxSelf, g.run.self + n);
  if (g.run.self > before) emit(g, { type: 'heal', amount: g.run.self - before });
}

function viceIntent(g: GameState, f: Foe): Intent {
  switch (f.profile.vice) {
    case 1:
    case 2:
    case 8:
      return 'press';
    case 4:
      return 'probe';
    case 7:
      return INTENTS[int(g.rng.fx, 3)];
    default:
      return 'guard';
  }
}

export function tilt(g: GameState, f: Foe): void {
  const b = battle(g);
  if (f.status !== 'active') return;
  const was = isTilted(f);
  f.tiltLeft = Math.max(f.tiltLeft, T.tilt.turns);
  if (was) return;
  f.dossier.viceW[f.profile.vice] += T.tells.tiltViceWeight;
  f.dossier.tells.push({
    turn: b.turn,
    kind: 'tilt',
    line: `${VICE_MOVES[f.profile.vice].name}: ${VICE_MOVES[f.profile.vice].text}`,
    note: 'tilted',
    suggests: `${ROMAN[f.profile.vice]}?`,
    vice: f.profile.vice,
  });
  emit(g, { type: 'tilt', foeId: f.id, vice: f.profile.vice });
  if (hasTrade(g, 'INFP')) gainInsight(g, T.trades.poetInsight, 'INFP The Poet');
  // tilting during Jack's turn changes what they do at the end of it
  if (b.phase === 'player' && f.profile.vice !== 3) {
    f.viceMove = true;
    f.intent = viceIntent(g, f);
    f.shutDownSkip = f.profile.vice === 9;
    delete b.predictions[f.id];
  }
}

// at half Composure the boss changes 2 letters of her mask and starts reading Jack back
function checkBossPhase(g: GameState, f: Foe): void {
  const B = T.boss;
  if (!f.boss || f.boss.phase !== 1 || f.composure <= 0) return;
  if (f.composure > f.maxComposure * B.phase2At) return;
  const axes = shuffle(g.rng.run, [...AXES]).slice(0, B.rerollLetters);
  for (const a of axes) {
    (f.profile as unknown as Record<Axis, Letter>)[a] = pick(g.rng.run, POLES[a]);
    delete f.dossier.revealed[a];
    f.dossier.ev[a] = [0, 0];
  }
  f.boss = { phase: 2, phase2Turns: 0, rerolled: axes };
  f.read = false;
  emit(g, { type: 'phase', foeId: f.id, axes });
}

function checkBroken(g: GameState, f: Foe): void {
  const b = battle(g);
  checkBossPhase(g, f);
  if (f.status === 'active' && f.composure <= 0) {
    f.status = 'broken';
    b.results.push({ id: f.id, how: 'broken' });
    g.run.stats.broken++;
    emit(g, { type: 'broken', foeId: f.id });
  }
}

function checkEnd(g: GameState): void {
  const b = battle(g);
  if (b.phase === 'won' || b.phase === 'lost') return;
  if (g.run.self <= 0) b.phase = 'lost';
  else if (activeFoes(b).length === 0) b.phase = 'won';
}

function pressureOnFoe(
  g: GameState,
  f: Foe,
  amount: number,
  ignoreGuard: number,
  byHand: boolean,
): number {
  const guardBefore = f.guard;
  const { dealt } = applyPressure(f, amount, ignoreGuard);
  if (dealt > 0) f.hurtThisTurn = true;
  battle(g).stats.pressureDealt += dealt;
  if (guardBefore > 0 && f.guard === 0) {
    if (f.profile.vice === 5) tilt(g, f);
    if (byHand && f.profile.vice === 3) tilt(g, f);
  }
  // Hands and Claims check the break after their score is recorded, so the UI shows the hit first
  if (!byHand) checkBroken(g, f);
  return dealt;
}

function takesMult(f: Foe): number {
  if (!isTilted(f)) return 1;
  if (f.profile.vice === 2) return T.tilt.prideTakes;
  if (f.profile.vice === 8) return T.tilt.excessTakes;
  return 1;
}

// ---- tells

// the boss shows nothing in phase 1
function canTell(_b: Battle, f: Foe): boolean {
  return !f.boss || f.boss.phase === 2;
}

export function tellMult(g: GameState, b: Battle): number {
  return (
    T.tiers[b.kind].tellMult * b.mods.tellMult * (hasTrade(g, 'ENFP') ? T.trades.showmanTells : 1)
  );
}

// The Cartographer shows a lean after one net tell instead of two
export function leanAt(g: GameState): number {
  return hasTrade(g, 'INTP') ? T.trades.cartographerLeanAt : T.tells.leanAt;
}

function traitTell(g: GameState, f: Foe): void {
  const b = battle(g);
  const tr = rollTrait(g.rng.tells, f.profile);
  addEvidence(f.dossier, tr.pole);
  f.dossier.tells.push({
    turn: b.turn,
    kind: 'trait',
    line: tr.line,
    note: poleNote(tr.pole),
    suggests: tr.pole,
    axis: tr.axis,
    pole: tr.pole,
    honest: tr.honest,
  });
  emit(g, {
    type: 'tell',
    foeId: f.id,
    kind: 'trait',
    line: tr.line,
    note: poleNote(tr.pole),
    honest: tr.honest,
  });
}

function intentNote(says: Intent | null, f: Foe): string {
  if (!says) return 'silent this turn';
  const s = f.dossier.revealed.sn;
  const honesty =
    s === 'S' ? ', S tells are mostly honest' : s === 'N' ? ', N tells often bluff' : '';
  return `reads as ${INTENT_WORD[says]}${honesty}`;
}

function showTells(g: GameState, f: Foe): void {
  const b = battle(g);
  if (!canTell(b, f)) {
    f.tell = null;
    return;
  }
  if (f.viceMove) {
    const mv = VICE_MOVES[f.profile.vice];
    f.tell = {
      says: null,
      honest: true,
      line: `is on tilt: ${mv.name.toLowerCase()}`,
      confirmed: false,
    };
    emit(g, { type: 'tell', foeId: f.id, kind: 'tilt', line: f.tell.line, note: mv.text });
  } else {
    const forceLie = isTilted(f) && f.profile.vice === 3;
    const showMult = hasTrade(g, 'ENFP') ? T.trades.showmanTells : 1;
    let t = rollIntentTell(g.rng.tells, f.profile, f.intent, forceLie, showMult);
    if (b.mods.honestTells && t.says && !t.honest) t = honestTell(g.rng.tells, f.intent);
    f.tell = { ...t, confirmed: false };
    const note = intentNote(t.says, f);
    f.dossier.tells.push({
      turn: b.turn,
      kind: t.says ? 'intent' : 'silent',
      line: t.line,
      note,
      suggests: t.says ? `${INTENT_WORD[t.says]}?` : 'quiet',
      intent: t.says ?? undefined,
      honest: t.honest,
    });
    emit(g, {
      type: 'tell',
      foeId: f.id,
      kind: t.says ? 'intent' : 'silent',
      line: t.line,
      note,
      honest: t.honest,
    });
  }
  if (chance(g.rng.tells, traitTellChance(f.profile, tellMult(g, b)))) traitTell(g, f);
  if (chance(g.rng.tells, Math.min(1, T.tells.viceHint * tellMult(g, b)))) {
    const vh = rollViceHint(g.rng.tells, f.profile.vice);
    f.dossier.viceW[vh.vice] += T.tells.viceHintWeight;
    const note = `hints at Vice ${ROMAN[vh.vice]}, ${VICE_NAMES[vh.vice]}`;
    f.dossier.tells.push({
      turn: b.turn,
      kind: 'vice',
      line: vh.line,
      note,
      suggests: `${ROMAN[vh.vice]}?`,
      vice: vh.vice,
      honest: vh.honest,
    });
    emit(g, { type: 'tell', foeId: f.id, kind: 'vice', line: vh.line, note, honest: vh.honest });
  }
}

// ---- turn start

function chooseIntent(g: GameState, f: Foe): void {
  const last = f.history.length ? f.history[f.history.length - 1] : null;
  if (isTilted(f) && f.profile.vice !== 3) {
    f.viceMove = true;
    f.intent = viceIntent(g, f);
    if (f.profile.vice === 9) f.shutDownSkip = !f.shutDownSkip;
  } else {
    f.viceMove = false;
    f.shutDownSkip = false;
    const bossProbe =
      f.boss?.phase === 2 && f.boss.phase2Turns % T.boss.probeEvery === 0 ? 'probe' : null;
    const forced = bossProbe ?? (f.fx.mustPress ? 'press' : f.fx.repeat && last ? last : null);
    const probs = intentPolicy(f.profile, {
      last,
      cycleNext: f.cycle[f.cycleIdx % 3],
      hurtLastTurn: f.hurtLastTurn,
      composureFrac: f.composure / f.maxComposure,
      suspicion: f.suspicion,
      noGuard: f.fx.noGuard,
      forced,
    });
    f.intent = sampleIntent(g.rng.ai, probs);
  }
  f.fx.mustPress = false;
  f.fx.repeat = false;
  f.fx.noGuard = false;
  if (f.boss?.phase === 2) f.boss.phase2Turns++;
}

export function startTurn(g: GameState): void {
  const b = battle(g);
  b.turn++;
  b.guard = 0;
  b.nerve = T.turn.nerve + (hasTrade(g, 'ESFP') ? T.trades.buskerNerve : 0);
  if (b.turn === 1) {
    if (hasKeepsake(g, 'thimble')) b.nerve += T.keepsakes.thimbleNerve;
    if (hasKeepsake(g, 'watch')) b.nerve += T.keepsakes.thimbleNerve;
    b.nerve += b.mods.nerveTurn1;
  }
  b.turnFx = freshTurnFx();
  b.lockedThisTurn = false;
  b.predictions = {};
  b.committed = [];
  b.claim = null;
  emit(g, { type: 'turn', turn: b.turn });
  const extra = b.turn === 1 ? b.mods.drawTurn1 : 0;
  drawCards(b.piles, T.turn.draw + extra, T.turn.handLimit, g.rng.deck);
  if (b.exposeNext > 0) {
    const open = b.piles.hand.filter((c) => !c.exposed && !c.gift);
    for (const c of shuffle(g.rng.fx, open).slice(0, b.exposeNext)) {
      c.exposed = true;
      emit(g, { type: 'exposed', text: `${CARD_DEFS[c.def].name} is Exposed` });
    }
    b.exposeNext = 0;
  }
  for (const f of activeFoes(b)) {
    f.hurtLastTurn = f.hurtThisTurn;
    f.hurtThisTurn = false;
    chooseIntent(g, f);
    f.intentSeen = f.fx.seeNext;
    f.fx.seeNext = false;
    showTells(g, f);
    const def = sitterDef(f.id);
    if (def.gift && !f.giftGiven && b.turn >= T.tutorial.giftTurn) {
      const spec = GIFT_CARDS[def.gift];
      const card: CardInst = { ...spec, uid: b.nextUid++, gift: f.id };
      if (addToHand(b.piles, card, T.turn.handLimit)) {
        f.giftGiven = true;
        emit(g, { type: 'gift', foeId: f.id });
      }
    }
  }
  if (hasTrade(g, 'INFJ')) {
    const unseen = activeFoes(b).filter((f) => !f.viceMove && !f.intentSeen);
    if (unseen.length) {
      const f = pick(g.rng.fx, unseen);
      f.intentSeen = true;
      itemNote(
        g,
        'INFJ The Oracle',
        `You see ${sitterDef(f.id).short}'s move: ${INTENT_WORD[f.intent]}.`,
      );
    }
  }
  b.phase = 'player';
}

// ---- Jack's turn: Call it

export function canPredict(b: Battle, f: Foe): boolean {
  return b.phase === 'player' && f.status === 'active' && !f.viceMove;
}

export function setPrediction(g: GameState, foeId: string, intent: Intent | null): void {
  const b = battle(g);
  const f = foeById(b, foeId);
  if (!canPredict(b, f)) return;
  if (intent === null) delete b.predictions[foeId];
  else b.predictions[foeId] = intent;
}

// odds Jack sees for a sitter's intent this turn, or null when he hasn't read enough
export function oddsFor(g: GameState, foeId: string): IntentProbs | null {
  const b = battle(g);
  const f = foeById(b, foeId);
  if (f.status !== 'active' || f.viceMove) return null;
  if (f.intentSeen) return { press: 0, guard: 0, probe: 0, [f.intent]: 1 } as IntentProbs;
  const known = f.read || revealedCount(f.dossier) >= 2;
  if (!known) return null;
  const k = f.read ? knowledgeFromProfile(f.profile) : knowledgeOf(f.dossier);
  const last = f.history.length ? f.history[f.history.length - 1] : null;
  return intentOdds(
    k,
    {
      last,
      history: f.history,
      cycleKnown: clockmakerCycle(g, f) ? f.cycle[f.cycleIdx % 3] : null,
      hurtLastTurn: f.hurtLastTurn,
      composureFrac: f.composure / f.maxComposure,
      suspicion: f.suspicion,
    },
    f.tell ? { says: f.tell.says, confirmed: f.tell.confirmed } : null,
  );
}

// The Clockmaker: a J sitter's cycle is plain once you've watched it go round twice
export function clockmakerCycle(g: GameState, f: Foe): boolean {
  return hasTrade(g, 'INTJ') && f.profile.jp === 'J' && f.history.length >= T.trades.clockmakerSeen;
}

// the target's temperament suit, if Jack knows its two letters (or has read it)
export function knownGroupSuit(f: Foe): number | null {
  if (f.read || f.status === 'understood') return temperamentSuit(f.profile);
  const d = f.dossier.revealed;
  if (d.sn === 'N' && d.tf) return d.tf === 'T' ? 0 : 1;
  if (d.sn === 'S' && d.jp) return d.jp === 'J' ? 2 : 3;
  return null;
}

// ---- Jack's turn: Cast

export type ActError =
  | 'phase'
  | 'nerve'
  | 'target'
  | 'vice'
  | 'card'
  | 'used'
  | 'size'
  | 'invalid'
  | 'locked'
  | 'skipped'
  | 'arcana';

// why a card is cheaper right now, if it is
export function freeReason(g: GameState, c?: CardInst): string | null {
  const b = g.battle;
  if (!b) return null;
  if (hasKeepsake(g, 'monocle') && !b.once.monocle) return 'Cracked Monocle';
  if (hasTrade(g, 'ISTP') && b.turnFx.castCount === 0) return 'ISTP The Locksmith';
  if (c && b.mods.freeRead && !b.once.freeRead && CARD_DEFS[c.def].type === 'read')
    return 'The reading';
  return null;
}

// printed cost after a Rest upgrade (Needle upgrades add Pressure instead)
export function baseCost(c: { def: string; upgraded?: boolean }): number {
  const cost = CARD_DEFS[c.def].cost;
  if (!c.upgraded || c.def === 'needle') return cost;
  return Math.max(0, cost - T.rest.upgradeCost);
}

export function cardCost(g: GameState, c: CardInst): number {
  return freeReason(g, c) ? 0 : baseCost(c);
}

function targetFor(b: Battle, targetId: string | undefined): Foe | null {
  if (targetId) {
    const f = b.foes.find((x) => x.id === targetId);
    return f && f.status === 'active' ? f : null;
  }
  const act = activeFoes(b);
  return act.length === 1 ? act[0] : null;
}

function revealRandom(g: GameState, f: Foe): Letter | null {
  const axes = unrevealed(f.dossier);
  if (!axes.length) return null;
  const letter = reveal(f.dossier, f.profile, pick(g.rng.fx, axes));
  emit(g, { type: 'reveal', foeId: f.id, what: letter });
  return letter;
}

export function castCard(
  g: GameState,
  uid: number,
  targetId?: string,
  vice?: number,
): ActError | null {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  if (b.turnFx.skipped) return 'skipped';
  const c = findInHand(b.piles, uid);
  if (!c || b.committed.includes(uid)) return 'card';
  const def = CARD_DEFS[c.def];
  const free = freeReason(g, c);
  const cost = cardCost(g, c);
  if (cost > b.nerve) return 'nerve';
  const f = def.target === 'sitter' ? targetFor(b, targetId) : null;
  if (def.target === 'sitter' && !f) return 'target';
  if (def.vice && !(vice && vice >= 1 && vice <= 9)) return 'vice';

  b.nerve -= cost;
  castFromHand(b.piles, uid);
  b.turnFx.castCount++;
  b.once.monocle = true;
  if (def.type === 'read') b.once.freeRead = true;
  if (free && baseCost(c) > 0) itemNote(g, free, `${def.name} cost nothing.`);
  const text = applyAbility(g, c, f, vice);
  emit(g, { type: 'cast', cardId: c.def, targetId: f?.id, text });

  if (def.type === 'trick') {
    const hit = f ? [f] : activeFoes(b);
    for (const x of hit) if (x.profile.vice === 1) tilt(g, x);
  }
  if (b.turnFx.castCount >= T.tilt.slothCasts) {
    for (const x of activeFoes(b)) if (x.profile.vice === 9) tilt(g, x);
  }
  checkEnd(g);
  return null;
}

function applyAbility(g: GameState, c: CardInst, f: Foe | null, vice?: number): string {
  const b = battle(g);
  const C = T.cards;
  const name = f ? sitterDef(f.id).short : '';
  switch (c.def) {
    case 'coldRead': {
      const l = revealRandom(g, f!);
      if (l) return `${name} is ${l}.`;
      gainInsight(g, 1, 'Cold Read');
      return 'Nothing left to read. +1 Insight.';
    }
    case 'echoOfTheFool': {
      const l = revealRandom(g, f!);
      return l ? `${name} is ${l}.` : 'Nothing left to read.';
    }
    case 'deepRead': {
      const got = [revealRandom(g, f!), revealRandom(g, f!)].filter(Boolean);
      return got.length ? `${name} is ${got.join(' and ')}.` : 'Nothing left to read.';
    }
    case 'stareDown': {
      if (f!.viceMove || !f!.tell) return `${name} gives you nothing.`;
      if (!f!.tell.honest || !f!.tell.says)
        f!.tell = { ...honestTell(g.rng.tells, f!.intent), confirmed: true };
      else f!.tell.confirmed = true;
      emit(g, {
        type: 'tell',
        foeId: f!.id,
        kind: 'intent',
        line: f!.tell.line,
        note: `confirmed: ${INTENT_WORD[f!.intent]}`,
      });
      return `${name}'s tell is honest this turn.`;
    }
    case 'smallTalk':
      for (const x of activeFoes(b)) traitTell(g, x);
      return 'You make small talk around the table.';
    case 'needle': {
      const amt =
        (C.needle + (c.upgraded ? C.needleUpgrade : 0)) * (b.turnFx.raise ? C.raiseMult : 1);
      const dealt = pressureOnFoe(g, f!, Math.round(amt * takesMult(f!)), 0, false);
      return `Needle: ${dealt} Pressure.`;
    }
    case 'pokerFace':
      b.guard += C.pokerFace;
      return `+${C.pokerFace} Guard.`;
    case 'barnum': {
      const x = f!;
      const letter = reveal(x.dossier, x.profile, 'tf');
      emit(g, { type: 'reveal', foeId: x.id, what: letter });
      if (x.profile.tf === 'F') {
        gainInsight(g, C.barnumInsight, 'Barnum Statement');
        return `${name} glows. F. +${C.barnumInsight} Insight.`;
      }
      return `${name} is unmoved. T.`;
    }
    case 'provoke': {
      const x = f!;
      if (vice === x.profile.vice) {
        revealVice(x.dossier, x.profile.vice);
        emit(g, { type: 'reveal', foeId: x.id, what: ROMAN[x.profile.vice] });
        tilt(g, x);
        return `${name} snaps. Vice ${ROMAN[x.profile.vice]}, ${VICE_NAMES[x.profile.vice]}.`;
      }
      x.guard += C.provokeWrongGuard;
      x.dossier.viceCandidates = x.dossier.viceCandidates.filter((v) => v !== vice);
      return `${name} shrugs it off. Not ${VICE_NAMES[vice ?? 0]}. +${C.provokeWrongGuard} Guard.`;
    }
    case 'anteUp':
      b.turnFx.anteUp = true;
      strainJack(g, C.anteUpStrain, 'Ante Up');
      return 'Your Hand this turn uses double Insight.';
    case 'eavesdrop': {
      const x = f!;
      if (x.dossier.viceRevealed) return 'You already know their Vice.';
      const others = shuffle(
        g.rng.fx,
        x.dossier.viceCandidates.filter((v) => v !== x.profile.vice),
      ).slice(0, C.eavesdropKeep - 1);
      x.dossier.viceCandidates = [x.profile.vice, ...others].sort((p, q) => p - q);
      return `${name}'s Vice is one of ${x.dossier.viceCandidates.map((v) => ROMAN[v]).join(', ')}.`;
    }
    case 'mirrorThem': {
      const x = f!;
      const last = x.history.at(-1);
      if (last === 'press') {
        const dealt = pressureOnFoe(g, x, x.pressValue, 0, false);
        return `You give it back: ${dealt} Pressure.`;
      }
      if (last === 'guard') {
        b.guard += x.guardValue;
        return `+${x.guardValue} Guard.`;
      }
      if (last === 'probe') {
        x.intentSeen = true;
        return `You read them back: ${INTENT_WORD[x.intent]} this turn.`;
      }
      return 'Nothing to copy yet.';
    }
    case 'sunkCost':
      f!.fx.noGuard = true;
      return `${name} can't GUARD next turn.`;
    case 'anchoring':
      f!.fx.pressCap = C.anchoringCap;
      return `${name}'s next PRESS is capped at ${C.anchoringCap}.`;
    case 'haloEffect':
      b.turnFx.haloEffect = true;
      return "F sitters won't call Liar this turn.";
    case 'gamblersFallacy':
      f!.fx.repeat = true;
      return `${name} will repeat their last move.`;
    case 'footInDoor':
      f!.fx.footInDoor = true;
      return `If ${name} guards, they must PRESS next.`;
    case 'confirmationBias':
      b.confirmation = true;
      return 'Your next right call gives more.';
    case 'reframe': {
      const n = Math.floor(b.guard / C.reframeGuardPerInsight);
      b.guard -= n * C.reframeGuardPerInsight;
      gainInsight(g, n, 'Reframe');
      return n ? `+${n} Insight.` : 'Not enough Guard to reframe.';
    }
    case 'raise':
      b.turnFx.raise = true;
      return 'Everything doubles this turn.';
    case 'cupOfTea':
      heal(g, C.cupOfTea);
      return `She smiles. Heal ${C.cupOfTea}.`;
    case 'callingCard':
      b.nerve += T.gifts.callingCardNerve;
      return `She nods, pleased. +${T.gifts.callingCardNerve} Nerve.`;
    default:
      return '';
  }
}

// ---- Jack's turn: Commit and strike

export function commitCard(g: GameState, uid: number): ActError | null {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  if (b.turnFx.skipped) return 'skipped';
  if (b.turnFx.handPlayed) return 'used';
  if (!findInHand(b.piles, uid) || b.committed.includes(uid)) return 'card';
  if (b.committed.length >= T.turn.maxHandCards) return 'size';
  b.committed.push(uid);
  return null;
}

export function uncommitCard(g: GameState, uid: number): void {
  const b = battle(g);
  b.committed = b.committed.filter((u) => u !== uid);
}

export function committedCards(b: Battle): CardInst[] {
  return b.committed.map((u) => findInHand(b.piles, u)!).filter(Boolean);
}

function handInsight(b: Battle): number {
  return b.insight * (b.turnFx.anteUp ? T.cards.anteUpInsightMult : 1);
}

function handMult(g: GameState, b: Battle, f: Foe): number {
  const admiral =
    hasTrade(g, 'ENTJ') && f.composure < f.maxComposure * T.trades.admiralBelow
      ? T.trades.admiralMult
      : 1;
  return (b.turnFx.raise ? T.cards.raiseMult : 1) * takesMult(f) * admiral * b.mods.handMult;
}

// live preview for the Hand tray (Resonance only when Jack knows their group)
export function previewHand(
  g: GameState,
  targetId?: string,
): (PressureCalc & { lethal: boolean; targetId: string }) | null {
  const b = battle(g);
  const f = targetFor(b, targetId);
  const cards = committedCards(b);
  if (!f || !cards.length) return null;
  const calc = computePressure({
    cards,
    insight: handInsight(b),
    groupSuit: knownGroupSuit(f),
    mult: handMult(g, b, f),
  });
  const guard = Math.max(0, f.guard - f.fx.guardIgnore);
  return { ...calc, lethal: calc.total - guard >= f.composure, targetId: f.id };
}

function recordScore(g: GameState, view: Omit<ScoreView, 'id'>): void {
  const b = battle(g);
  b.lastScore = { ...view, id: g.eventId + 1 };
  emit(g, { type: 'score', scoreId: b.lastScore.id });
  b.stats.handsPlayed++;
  if (view.total > b.stats.bestHand) {
    b.stats.bestHand = view.total;
    b.stats.bestHandLabel = view.label;
  }
  if (view.total > g.run.stats.bestHand) {
    g.run.stats.bestHand = view.total;
    g.run.stats.bestHandLabel = view.label;
  }
  if (view.total >= T.tilt.fearPressure) {
    for (const x of activeFoes(b)) if (x.profile.vice === 6) tilt(g, x);
  }
}

export function playHand(g: GameState, targetId?: string): ActError | null {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  if (b.turnFx.skipped) return 'skipped';
  if (b.turnFx.handPlayed) return 'used';
  const f = targetFor(b, targetId);
  if (!f) return 'target';
  const cards = committedCards(b);
  if (!cards.length) return 'size';

  const calc = computePressure({
    cards,
    insight: handInsight(b),
    groupSuit: temperamentSuit(f.profile),
    mult: handMult(g, b, f),
  });
  playFromHand(b.piles, b.committed);
  b.committed = [];
  b.turnFx.handPlayed = true;
  const ignore = f.fx.guardIgnore;
  f.fx.guardIgnore = 0;
  const guardBefore = f.guard;
  const dealt = pressureOnFoe(g, f, calc.total, ignore, true);
  recordScore(g, {
    targetId: f.id,
    label: calc.label,
    base: calc.base,
    rankSum: calc.rankSum,
    insight: calc.insight,
    resonance: calc.resonance,
    mult: calc.mult,
    total: calc.total,
    dealt,
    claim: false,
  });
  checkBroken(g, f);
  spendInsight(g);
  if (hasTrade(g, 'ESTP') && guardBefore > 0 && f.guard === 0)
    gainInsight(g, T.trades.prizefighterInsight, 'ESTP The Prizefighter');
  for (const i of calc.scoring) {
    const c = cards[i];
    if (CARD_DEFS[c.def].echo && f.status === 'active') applyAbility(g, c, f);
  }
  checkEnd(g);
  return null;
}

// ---- Claims

export function placeClaim(
  g: GameState,
  declared: number,
  targetId?: string,
  forceCall?: boolean,
): ActError | null {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  if (b.turnFx.skipped) return 'skipped';
  if (b.turnFx.handPlayed) return 'used';
  const f = targetFor(b, targetId);
  if (!f) return 'target';
  const cards = committedCards(b);
  if (!cards.length) return 'size';
  playFromHand(b.piles, b.committed);
  b.committed = [];
  b.turnFx.handPlayed = true;
  const claim: PendingClaim = { targetId: f.id, cards, declared, doubled: false };
  b.claim = claim;
  const p = challengeChance(g, f, declared, cards.length);
  const called = forceCall ?? chance(g.rng.ai, p);
  emit(g, { type: 'claim', foeId: f.id, accepted: !called });
  if (called) b.phase = 'liar';
  else acceptClaim(g);
  return null;
}

// how likely a sitter is to call Liar on this claim
export function challengeChance(g: GameState, f: Foe, declared: number, count: number): number {
  const b = battle(g);
  return liarChance(f.profile, {
    suspicion: f.suspicion,
    impossible: isImpossibleClaim(declared, count),
    claimBase: handBase(declared),
    mult: claimMult(g),
    blocked: b.turnFx.haloEffect && f.profile.tf === 'F',
  });
}

function claimMult(g: GameState): number {
  return hasTrade(g, 'ISFP') ? T.trades.painterMult : 1;
}

function claimAmount(g: GameState, b: Battle, claim: PendingClaim, f: Foe): number {
  return claimPressure(claim.declared, claim.cards.length, handInsight(b), handMult(g, b, f));
}

function claimLabel(claim: PendingClaim): string {
  return `Claim: ${CATEGORY_LABEL[claim.declared]}`;
}

const CATEGORY_LABEL = [
  'High card',
  'Pair',
  'Two pair',
  'Three of a kind',
  'Straight',
  'Flush',
  'Full house',
  'Four of a kind',
  'Straight flush',
];

function acceptClaim(g: GameState, bonusInsight = 0): void {
  const b = battle(g);
  const claim = b.claim!;
  const f = foeById(b, claim.targetId);
  const total = claimAmount(g, b, claim, f);
  const dealt = pressureOnFoe(g, f, total, 0, true);
  recordScore(g, {
    targetId: f.id,
    label: claimLabel(claim),
    base: handBase(claim.declared),
    rankSum: T.claims.perCard * claim.cards.length,
    insight: handInsight(b),
    resonance: 1,
    mult: handMult(g, b, f),
    total,
    dealt,
    claim: true,
  });
  checkBroken(g, f);
  spendInsight(g);
  if (bonusInsight) gainInsight(g, bonusInsight, 'They backed off');
  b.claim = null;
  b.phase = 'player';
  checkEnd(g);
}

export type LiarChoice = 'show' | 'double' | 'moon';

export function canBurnMoon(g: GameState): boolean {
  return g.run.arcana.includes('m18');
}

export function resolveLiar(g: GameState, choice: LiarChoice, forceHold?: boolean): void {
  const b = battle(g);
  if (b.phase !== 'liar' || !b.claim) return;
  const claim = b.claim;
  const f = foeById(b, claim.targetId);
  if (choice === 'moon' && canBurnMoon(g)) {
    g.run.arcana.splice(g.run.arcana.indexOf('m18'), 1);
    emit(g, { type: 'liar', foeId: f.id, outcome: 'moon' });
    acceptClaim(g);
    return;
  }
  if (choice === 'double' && !claim.doubled) {
    claim.doubled = true;
    const p =
      liarChance(f.profile, {
        suspicion: f.suspicion,
        impossible: isImpossibleClaim(claim.declared, claim.cards.length),
        claimBase: handBase(claim.declared),
        mult: claimMult(g),
        blocked: false,
      }) * T.claims.doubleDownChallenge;
    const holds = forceHold ?? chance(g.rng.ai, p);
    if (!holds) {
      emit(g, { type: 'liar', foeId: f.id, outcome: 'backed off' });
      acceptClaim(g, T.claims.backOffInsight);
      return;
    }
  }
  const truthful = isTruthfulClaim(claim.cards, claim.declared);
  const out = liarOutcome(truthful, claim.doubled);
  if (truthful) {
    const total = claimAmount(g, b, claim, f) * out.pressureMult;
    const dealt = pressureOnFoe(g, f, total, f.guard, true);
    f.fx.seeNext = true;
    recordScore(g, {
      targetId: f.id,
      label: `${claimLabel(claim)}, true`,
      base: handBase(claim.declared),
      rankSum: T.claims.perCard * claim.cards.length,
      insight: handInsight(b),
      resonance: 1,
      mult: handMult(g, b, f) * out.pressureMult,
      total,
      dealt,
      claim: true,
    });
    checkBroken(g, f);
    emit(g, { type: 'liar', foeId: f.id, outcome: 'truth' });
  } else {
    b.stats.liesCaught++;
    f.suspicion += T.claims.suspicionOnLie;
    emit(g, { type: 'liar', foeId: f.id, outcome: 'lie' });
    if (hasTrade(g, 'ESTJ') && !b.once.magistrate) {
      b.once.magistrate = true;
      itemNote(g, 'ESTJ The Magistrate', 'Caught, but it costs you nothing this time.');
    } else strainJack(g, out.jackStrain, 'caught lying', true);
    for (const x of activeFoes(b)) if (x.profile.vice === 1) tilt(g, x);
  }
  spendInsight(g);
  b.claim = null;
  if (b.phase === 'liar') b.phase = 'player';
  checkEnd(g);
}

// ---- Arcana (one use each)

export interface ArcanaOpts {
  uid?: number; // The Magician: which card
  rank?: number; // The Magician: its new rank
}

export function playArcana(g: GameState, id: string, opts: ArcanaOpts = {}): ActError | null {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  const at = g.run.arcana.indexOf(id);
  if (at < 0) return 'arcana';
  const name = ARCANA[id]?.name ?? id;
  switch (id) {
    case 'm00': {
      const got = activeFoes(b)
        .map((f) => revealRandom(g, f) && sitterDef(f.id).short)
        .filter(Boolean);
      itemNote(
        g,
        name,
        got.length ? `A letter of ${got.join(' and ')} turns over.` : 'Nothing left to show.',
      );
      break;
    }
    case 'm01': {
      const c = opts.uid !== undefined ? findInHand(b.piles, opts.uid) : undefined;
      if (!c || !opts.rank || opts.rank < 2 || opts.rank > 14) return 'card';
      c.rank = opts.rank;
      itemNote(
        g,
        name,
        `${CARD_DEFS[c.def].name} is now the ${rankWord(opts.rank)} of ${SUIT_NAMES[c.suit]}.`,
      );
      break;
    }
    case 'm10':
      discardWholeHand(g);
      drawCards(b.piles, T.arcana.wheelDraw, T.turn.handLimit, g.rng.deck);
      itemNote(g, name, `The wheel turns. ${T.arcana.wheelDraw} new cards.`);
      break;
    case 'm12':
      if (b.turnFx.handPlayed || b.turnFx.castCount > 0) return 'used';
      b.turnFx.skipped = true;
      for (const f of activeFoes(b)) if (!f.viceMove) f.intentSeen = true;
      gainInsight(g, T.arcana.hangedInsight, name);
      itemNote(
        g,
        name,
        'You hang back and watch. Every move is plain. No casting or Hands this turn.',
      );
      break;
    case 'm17':
      heal(g, T.arcana.starHeal);
      itemNote(g, name, `Heal ${T.arcana.starHeal} Self.`);
      break;
    default:
      return 'arcana'; // The Moon is used from the Liar call
  }
  g.run.arcana.splice(at, 1);
  checkEnd(g);
  return null;
}

// ---- Lock

export function lockRead(
  g: GameState,
  foeId: string,
  guess: LockGuess,
  vice: number,
): ActError | 'read' | 'understood' | 'wrong' {
  const b = battle(g);
  if (b.phase !== 'player') return 'phase';
  if (b.lockedThisTurn) return 'locked';
  if (b.nerve < T.lock.nerve) return 'nerve';
  const f = foeById(b, foeId);
  if (f.status !== 'active') return 'target';
  // revealed letters always fill in
  const full: LockGuess = { ...guess };
  for (const a of AXES) if (f.dossier.revealed[a]) full[a] = f.dossier.revealed[a];
  let res = judgeLock(f.profile, full, vice);
  if (res === 'invalid') return 'invalid';
  // the boss can only be Understood once she shows her second face
  if (res === 'understood' && f.boss?.phase === 1) {
    res = 'read';
    itemNote(g, sitterDef(f.id).short, 'Not behind the Veil. Bring her to half, then try again.');
  }
  b.nerve -= T.lock.nerve;
  b.lockedThisTurn = true;
  if (res === 'understood') {
    for (const a of AXES) reveal(f.dossier, f.profile, a);
    revealVice(f.dossier, f.profile.vice);
    f.status = 'understood';
    b.results.push({ id: f.id, how: 'understood' });
    g.run.stats.understood++;
    emit(g, { type: 'understood', foeId: f.id });
    if (hasTrade(g, 'ENFJ')) {
      heal(g, T.trades.preacherHeal);
      itemNote(g, 'ENFJ The Preacher', `Understanding heals you ${T.trades.preacherHeal}.`);
    }
  } else if (res === 'read') {
    f.read = true;
    for (const a of AXES) if (full[a]) reveal(f.dossier, f.profile, a);
    emit(g, { type: 'lock', foeId: f.id, result: 'read' });
  } else {
    emit(g, { type: 'lock', foeId: f.id, result: 'wrong' });
    f.guard += T.lock.wrongGuard;
    strainJack(g, T.lock.wrongStrain, 'wrong lock', true);
  }
  checkEnd(g);
  return res;
}

// ---- End turn and the sitters' actions

// a discarded gift card is an insult to a Pride sitter
function discardWholeHand(g: GameState): void {
  const b = battle(g);
  const left = discardHand(b.piles);
  b.committed = [];
  for (const c of left) {
    if (!c.gift) continue;
    const f = b.foes.find((x) => x.id === c.gift);
    if (f && f.profile.vice === 2) tilt(g, f);
  }
}

export function endTurn(g: GameState): void {
  const b = battle(g);
  if (b.phase !== 'player') return;
  discardWholeHand(g);
  b.idleTurns = b.turnFx.handPlayed ? 0 : b.idleTurns + 1;
  if (b.idleTurns >= T.tilt.gluttonyIdleTurns) {
    for (const x of activeFoes(b)) if (x.profile.vice === 7) tilt(g, x);
  }
  b.actQueue = activeFoes(b).map((f) => f.id);
  b.phase = 'foes';
}

function resolvePrediction(g: GameState, f: Foe): boolean {
  const b = battle(g);
  const predicted = b.predictions[f.id];
  if (!predicted) return false;
  const right = predicted === f.intent;
  const before = b.insight;
  if (right) {
    let gain = (f.read ? T.insight.rightRead : T.insight.right) + b.mods.rightBonus;
    if (b.confirmation) {
      gain += T.cards.confirmationBonus - T.insight.right;
      b.confirmation = false;
    }
    gainInsight(g, gain, 'right call');
    b.stats.rightCalls++;
    g.run.stats.rightCalls++;
  } else {
    if (hasTrade(g, 'ENTP') && !b.once.barrister) {
      b.once.barrister = true;
      itemNote(g, 'ENTP The Barrister', 'Objection sustained: that wrong call costs nothing.');
    } else if (hasKeepsake(g, 'veil') && !b.once.veil) {
      b.once.veil = true;
      itemNote(g, "Solenne's Veil", 'The Veil hides your mistake.');
    } else loseInsight(g, T.insight.wrong + b.mods.wrongExtra, 'wrong call');
    b.stats.wrongCalls++;
    g.run.stats.wrongCalls++;
  }
  const delta = b.insight - before;
  f.dossier.calls.push({ turn: b.turn, predicted, actual: f.intent, right, delta });
  emit(g, { type: 'call', foeId: f.id, predicted, actual: f.intent, right, delta });
  return right;
}

function foeAct(g: GameState, f: Foe): void {
  const b = battle(g);
  const name = sitterDef(f.id).short;
  f.guard = 0; // Guard lasts until their next action
  if (f.viceMove && f.shutDownSkip) {
    emit(g, {
      type: 'act',
      foeId: f.id,
      intent: f.intent,
      vice: true,
      text: `${name} shuts down.`,
      amount: 0,
    });
  } else if (f.viceMove) {
    viceAct(g, f, name);
  } else {
    const right = resolvePrediction(g, f);
    if (f.intent === 'press') {
      let amt = f.pressValue;
      if (f.fx.pressCap) {
        amt = Math.min(amt, f.fx.pressCap);
        f.fx.pressCap = 0;
      }
      if (right) amt = Math.floor(amt * T.counters.pressFactor);
      const taken = strainJack(g, amt, 'press');
      if (right && hasTrade(g, 'ISFJ')) heal(g, T.trades.governessHeal);
      emit(g, {
        type: 'act',
        foeId: f.id,
        intent: 'press',
        vice: false,
        text: right
          ? `${name} presses. Countered: ${taken} Strain.`
          : `${name} presses: ${taken} Strain.`,
        amount: taken,
      });
      if (right && f.profile.vice === 8) tilt(g, f);
    } else if (f.intent === 'guard') {
      f.guard += f.guardValue;
      if (right) f.fx.guardIgnore += f.guardValue;
      emit(g, {
        type: 'act',
        foeId: f.id,
        intent: 'guard',
        vice: false,
        text: right
          ? `${name} guards. Countered: your next Hand ignores it.`
          : `${name} guards: +${f.guardValue}.`,
        amount: f.guardValue,
      });
    } else {
      let text: string;
      if (right) {
        f.fx.seeNext = true;
        text = `${name} probes and finds nothing. You'll see their next move.`;
      } else if (f.boss?.phase === 2) {
        b.exposeNext++;
        text = `${name} reads you back. One of your next cards is Exposed.`;
      } else if (b.insight >= T.probe.stealWhenInsightAtLeast) {
        loseInsight(g, T.probe.stealInsight, 'probed');
        text = `${name} probes you and takes ${T.probe.stealInsight} Insight.`;
      } else {
        b.exposeNext++;
        text = `${name} probes you. One of your next cards is Exposed.`;
      }
      emit(g, { type: 'act', foeId: f.id, intent: 'probe', vice: false, text, amount: 0 });
    }
    if (f.fx.footInDoor) {
      if (f.intent === 'guard') f.fx.mustPress = true;
      f.fx.footInDoor = false;
    }
  }
  f.history.push(f.intent);
  f.cycleIdx++;
  if (isTilted(f)) f.tiltLeft--;
  checkEnd(g);
}

function viceAct(g: GameState, f: Foe, name: string): void {
  const S = T.tilt;
  const mv = VICE_MOVES[f.profile.vice].name;
  let text = `${name}: ${mv}.`;
  let amount = 0;
  switch (f.profile.vice) {
    case 1:
      amount = strainJack(g, f.pressValue * S.wrathPressMult, 'vice');
      text = `${name} lashes out: ${amount} Strain.`;
      break;
    case 2:
      amount = strainJack(g, f.pressValue, 'vice');
      text = `${name} has to prove it: ${amount} Strain.`;
      break;
    case 4:
      loseInsight(g, S.envySteal, 'coveted');
      text = `${name} covets your Insight: -${S.envySteal}.`;
      break;
    case 5:
      amount = f.guardValue * S.avariceGuardMult;
      f.guard += amount;
      text = `${name} hoards: +${amount} Guard.`;
      break;
    case 6:
      f.guard += f.guardValue;
      amount = Math.ceil(f.maxComposure * S.fearComposureLoss);
      f.composure = Math.max(0, f.composure - amount);
      text = `${name} panics: guards, and loses ${amount} Composure.`;
      checkBroken(g, f);
      break;
    case 7: {
      const k = S.gluttonyMult;
      if (f.intent === 'press') amount = strainJack(g, f.pressValue * k, 'vice');
      else if (f.intent === 'guard') f.guard += amount = f.guardValue * k;
      else loseInsight(g, T.probe.stealInsight * k, 'binge');
      text = `${name} binges: ${INTENT_WORD[f.intent]} at double.`;
      break;
    }
    case 8:
      amount = strainJack(g, f.pressValue * S.excessPressMult, 'vice');
      text = `${name} escalates: ${amount} Strain.`;
      break;
    case 9:
      f.guard += f.guardValue;
      amount = f.guardValue;
      text = `${name} hunkers down: +${amount} Guard.`;
      break;
    default:
      break;
  }
  emit(g, { type: 'act', foeId: f.id, intent: f.intent, vice: true, text, amount });
}

// resolve the next sitter in the queue; returns false when the sitters are done
export function stepFoe(g: GameState): boolean {
  const b = battle(g);
  if (b.phase !== 'foes') return false;
  const id = b.actQueue.shift();
  if (id) {
    const f = foeById(b, id);
    if (f.status === 'active') foeAct(g, f);
  }
  const phase = b.phase as string;
  if (phase === 'lost' || phase === 'won') return false;
  if (b.actQueue.length === 0) {
    startTurn(g);
    return false;
  }
  return true;
}

export function runFoes(g: GameState): void {
  while (stepFoe(g)) {
    /* keep going */
  }
}

export function letterOptions(axis: (typeof AXES)[number]): readonly Letter[] {
  return POLES[axis];
}
