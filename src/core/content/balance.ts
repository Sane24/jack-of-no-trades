// Every tunable number in the game lives here (SPEC v2.1).

export type Intent = 'press' | 'guard' | 'probe';
export type Tier = 'duel' | 'table' | 'elite' | 'boss';

export interface TierStats {
  composure: readonly [number, number];
  press: readonly [number, number];
  guard: readonly [number, number];
  startGuard: number;
  tellMult: number;
}

export const BALANCE = {
  self: { start: 60 },

  turn: {
    draw: 5,
    handLimit: 10,
    nerve: 3,
    maxHandCards: 5, // cards in one Hand or Claim
  },

  insight: {
    start: 1,
    right: 1,
    rightRead: 2, // right call on a Read sitter
    wrong: 1,
    min: 1,
  },

  hands: {
    // base Pressure by evaluator category: high card .. straight flush
    base: [5, 10, 20, 30, 40, 35, 50, 70, 100] as readonly number[],
    faceValue: 10, // J, Q, K
    aceValue: 11,
    resonance: 1.5,
    exposedRankFactor: 0.5,
  },

  claims: {
    perCard: 8,
    lieStrain: 10,
    lieStrainDoubleDown: 20,
    truthMult: 2,
    truthMultDoubleDown: 3,
    doubleDownChallenge: 0.8,
    backOffInsight: 2,
    suspicionOnLie: 1,
  },

  liar: {
    base: 0.3,
    thinker: 0.15,
    senser: 0.1,
    feeler: -0.1,
    judger: 0.05,
    perSuspicion: 0.1,
    wrath: 0.25,
    bigClaim: 0.1,
    bigClaimBase: 50,
    min: 0.05,
    max: 0.95,
    impossible: 0.95,
  },

  counters: {
    pressFactor: 0.5,
  },

  probe: {
    stealInsight: 1,
    stealWhenInsightAtLeast: 2, // otherwise PROBE exposes a card
  },

  lock: {
    nerve: 1,
    readLetters: 3,
    wrongStrain: 8,
    wrongGuard: 10,
  },

  tiers: {
    duel: { composure: [90, 120], press: [6, 8], guard: [6, 8], startGuard: 0, tellMult: 1 },
    table: { composure: [70, 90], press: [5, 7], guard: [5, 7], startGuard: 0, tellMult: 1 },
    elite: { composure: [170, 170], press: [9, 11], guard: [9, 11], startGuard: 10, tellMult: 0.7 },
    boss: { composure: [320, 320], press: [10, 10], guard: [12, 12], startGuard: 0, tellMult: 1 },
  } as Record<Tier, TierStats>,

  tutorial: {
    composure: 120,
    press: 6,
    guard: 6,
    giftTurn: 2, // Penhallow slips her gift card in at the start of this turn
  },

  policy: {
    base: { press: 0.4, guard: 0.3, probe: 0.3 } as Record<Intent, number>,
    ePress: 1.5,
    iGuard: 1.3,
    iProbe: 1.2,
    sRepeat: 1.4,
    nRepeat: 0.6,
    tProbe: 1.5,
    fPressWhenHurt: 1.3,
    fGuardWhenLow: 1.3,
    fLowAt: 0.5,
    lowAt: 0.3,
    lowGuard: 1.5,
    jCycle: 0.85,
    pUniform: 0.25,
    suspicionProbe: 0.15,
  },

  tells: {
    intentHonestS: 0.85,
    intentHonestN: 0.6,
    intentShowI: 0.6,
    traitE: 0.6,
    traitI: 0.3,
    traitTruth: 0.8,
    viceHint: 0.15,
    viceHintTruth: 0.75,
    leanAt: 2,
    viceHintWeight: 1,
    tiltViceWeight: 3,
  },

  tilt: {
    turns: 2, // tilted for this many of their own turns
    envyInsight: 3,
    fearPressure: 50,
    gluttonyIdleTurns: 2,
    slothCasts: 3,
    wrathPressMult: 2,
    prideTakes: 1.5,
    envySteal: 2,
    avariceGuardMult: 2,
    fearComposureLoss: 0.05,
    gluttonyMult: 2,
    excessPressMult: 2,
    excessTakes: 1.25,
  },

  cards: {
    needle: 6,
    needleUpgrade: 3,
    pokerFace: 6,
    provokeWrongGuard: 8,
    anteUpStrain: 4,
    anteUpInsightMult: 2,
    barnumInsight: 2,
    cupOfTea: 4,
    anchoringCap: 3,
    confirmationBonus: 2,
    reframeGuardPerInsight: 6,
    raiseMult: 2,
    eavesdropKeep: 3,
  },

  trades: {
    slots: 3,
    admiralMult: 1.25,
    admiralBelow: 0.5,
    showmanTells: 1.5,
    governessHeal: 2,
    preacherHeal: 10,
    painterMult: 0.7,
    prizefighterInsight: 2,
    buskerNerve: 1,
    poetInsight: 1,
    cartographerLeanAt: 1,
    clockmakerSeen: 6, // actions watched before a J cycle shows (twice around)
  },

  arcana: {
    slots: 2,
    starHeal: 15,
    hangedInsight: 2,
    wheelDraw: 5,
  },

  keepsakes: {
    thimbleNerve: 1,
    pennyInsight: 2,
  },

  gifts: {
    callingCardNerve: 1,
  },

  rewards: {
    breakCoin: 12,
    understandCoin: 6,
    eliteCoin: 10,
    bossCoin: 20, // on top of the Break coin
    cardChoices: 3,
    understandPoints: 1,
    bossBeaten: 3, // Understanding for beating the boss
    bossUnderstood: 3, // extra Understanding for Understanding her
  },

  map: {
    // VII Self: "two tougher sitters"
    lateTable: { foeComposure: 1.25, foePress: 1, foeGuardValue: 1 },
  },

  shop: {
    cards: 3,
    cardPrice: [5, 7] as readonly [number, number],
    tradePrice: 8,
    keepsakePrice: 8,
    arcanaPrice: 4,
    removePrice: 6,
    reshufflePrice: 2,
  },

  pawn: {
    arcanaPrice: 4,
    sellTrade: 6,
    removePrice: 5,
  },

  rest: {
    healFrac: 0.3,
    upgradeCost: 1, // non-Needle upgrades cost this much less (min 0)
  },

  events: {
    watchStrain: 8,
    mirrorStrain: 5,
    mirrorHeal: 5,
    portraitCoin: 8, // if both Arcana slots are full
  },

  boss: {
    phase2At: 0.5,
    rerollLetters: 2,
    probeEvery: 2, // phase 2: PROBE on every 2nd turn, starting with the first
  },

  // UI pacing in milliseconds at 1x speed
  timing: {
    sitterAction: 900,
    scoreCount: 1100,
    pop: 1200,
    resultDelay: 700,
  },
} as const;

export const INTENTS: readonly Intent[] = ['press', 'guard', 'probe'];
