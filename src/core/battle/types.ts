import type { Intent, Tier } from '../content/balance';
import type { CardSpec } from '../content/cards';
import type { Dossier } from '../reads';
import type { Axis, Profile } from '../sitters/profile';

export interface CardInst extends CardSpec {
  uid: number;
  exposed?: boolean; // scores half (Exposed by a PROBE)
  gift?: string; // sitter id that slipped it in
}

export interface Piles {
  draw: CardInst[];
  hand: CardInst[];
  discard: CardInst[];
  exhaust: CardInst[];
}

export interface FoeTell {
  says: Intent | null; // null: says nothing
  honest: boolean;
  line: string;
  confirmed: boolean; // Stare Down made it honest
}

export interface FoeFx {
  noGuard: boolean; // Sunk Cost: can't GUARD on their next turn
  pressCap: number; // Anchoring: next PRESS capped (0 = none)
  repeat: boolean; // Gambler's Fallacy: repeat last intent next turn
  footInDoor: boolean; // if they GUARD this turn, they must PRESS next turn
  mustPress: boolean;
  guardIgnore: number; // GUARD countered: Jack's next Hand ignores this much Guard
  seeNext: boolean; // Jack sees their next intent for sure
}

export type FoeStatus = 'active' | 'broken' | 'understood';

// the boss: phase 1 hides every tell, phase 2 changes 2 letters and probes every other turn
export interface BossState {
  phase: 1 | 2;
  phase2Turns: number; // her turns since phase 2 began
  rerolled: Axis[];
}

// battle modifiers from fortunes and map positions (identity values mean no change)
export interface BattleMods {
  freeRead: boolean; // the first Read card cast is free
  nerveTurn1: number;
  drawTurn1: number;
  revealEach: number; // letters of each sitter revealed at the start
  insightStart: number; // 0 = the normal start
  jackGuard: number; // Guard for the first round of sitter actions
  foePress: number;
  foeGuardValue: number;
  foeGuardStart: number;
  foeComposure: number; // multiplier
  handMult: number;
  tellMult: number;
  honestTells: boolean; // every intent tell is honest
  rightBonus: number;
  wrongExtra: number;
}

export interface Foe {
  id: string;
  seat: number;
  tier: Tier;
  profile: Profile;
  composure: number;
  maxComposure: number;
  guard: number;
  pressValue: number;
  guardValue: number;
  suspicion: number;
  intent: Intent;
  viceMove: boolean; // acting with their Vice move this turn
  intentSeen: boolean; // Jack knows this turn's intent for sure
  history: Intent[]; // intents they actually acted on
  cycle: Intent[]; // personal 3-step cycle (used by J masks)
  cycleIdx: number;
  tell: FoeTell | null;
  tiltLeft: number;
  shutDownSkip: boolean; // Sloth: skips this turn
  status: FoeStatus;
  read: boolean; // 3+ letters locked right
  hurtLastTurn: boolean;
  hurtThisTurn: boolean;
  dossier: Dossier;
  fx: FoeFx;
  giftGiven: boolean;
  boss: BossState | null;
}

export type Phase = 'player' | 'foes' | 'liar' | 'won' | 'lost';

export interface PendingClaim {
  targetId: string;
  cards: CardInst[];
  declared: number; // evaluator category
  doubled: boolean;
}

export interface ScoreView {
  id: number;
  targetId: string;
  label: string; // "Pair of Jacks" or "Claim: Full house"
  base: number;
  rankSum: number;
  insight: number;
  resonance: number;
  mult: number; // Raise and similar
  total: number;
  dealt: number; // after Guard
  claim: boolean;
}

export interface TurnFx {
  anteUp: boolean;
  raise: boolean;
  castCount: number;
  insightGained: number;
  handPlayed: boolean;
  haloEffect: boolean;
  skipped: boolean; // The Hanged Man: no casts, Hands or Claims this turn
}

// once-per-battle effects from Trades and Keepsakes
export interface OnceUsed {
  barrister: boolean;
  magistrate: boolean;
  veil: boolean;
  monocle: boolean;
  freeRead: boolean;
}

export interface BattleStats {
  handsPlayed: number;
  bestHand: number;
  bestHandLabel: string;
  rightCalls: number;
  wrongCalls: number;
  pressureDealt: number;
  strainTaken: number;
  liesCaught: number;
}

export interface FoeResult {
  id: string;
  how: 'broken' | 'understood';
}

export interface Battle {
  kind: Tier;
  tutorial: boolean;
  name: string;
  foes: Foe[];
  turn: number;
  phase: Phase;
  insight: number;
  nerve: number;
  guard: number;
  piles: Piles;
  nextUid: number;
  committed: number[]; // uids in the Hand tray, in order
  predictions: Record<string, Intent>;
  turnFx: TurnFx;
  confirmation: boolean; // Confirmation Bias waiting for a right call
  idleTurns: number; // turns in a row without a Hand or Claim
  lockedThisTurn: boolean;
  actQueue: string[];
  claim: PendingClaim | null;
  lastScore: ScoreView | null;
  results: FoeResult[];
  stats: BattleStats;
  exposeNext: number; // cards to Expose when Jack next draws (PROBE)
  once: OnceUsed;
  mods: BattleMods;
}
