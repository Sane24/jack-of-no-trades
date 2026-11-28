// Every tunable number in the game lives here.

export type Bucket = 'WEAK' | 'MEDIUM' | 'STRONG';
type Triple = readonly [fold: number, call: number, raise: number];

export interface TableSpec {
  id: string;
  name: string;
  sitters: number;
  blinds: readonly [number, number];
  hands: number;
  quota: number;
  tellMult: number;
  fixedSitters?: readonly string[];
}

export const BALANCE = {
  startingStack: 1000,

  insight: {
    start: 1,
    right: 1,
    rightLocked: 2,
    wrong: 1,
    min: 1,
    showdownLossDivisor: 2,
  },

  nerve: {
    perHand: 3,
    drawPerHand: 3,
  },

  mirror: {
    max: 6,
    failTable: 2,
    caughtLie: 1,
    caughtDoubleDown: 2,
    wrongLock: 1,
  },

  equity: {
    samples: 300,
    weakBelow: 0.8, // x fair share
    strongAbove: 1.5, // x fair share
    // equity used for each bucket when Jack's odds widget averages over unknown strength
    represent: { WEAK: 0.6, MEDIUM: 1.15, STRONG: 2.0 } as Record<Bucket, number>,
  },

  policy: {
    facing: {
      WEAK: [0.65, 0.25, 0.1],
      MEDIUM: [0.2, 0.6, 0.2],
      STRONG: [0.02, 0.38, 0.6],
    } as Record<Bucket, Triple>,
    // not facing a bet: fold not allowed, "call" is a check
    open: {
      WEAK: [0, 0.8, 0.2],
      MEDIUM: [0, 0.6, 0.4],
      STRONG: [0, 0.35, 0.65],
    } as Record<Bucket, Triple>,
    eRaise: 1.4,
    iRaise: 0.7,
    iCall: 1.1,
    sWeakRaise: 0.6,
    nWeakRaise: 1.8,
    nMediumRaise: 1.3,
    tGoodOddsCall: 1.5,
    tBadOddsFold: 1.5,
    fRapportCall: 1.2,
    fJackRaisedTwiceFold: 1.3,
    jackRaisesForF: 2,
    pUniformMix: 0.25,
    suspicionCallPer: 0.1,
    // each bet or raise already made this street multiplies a sitter's raise weight by this
    reraiseDamp: 0.5,
    // sitters stop raising once a street has this many bets and raises
    maxRaisesPerStreet: 4,
  },

  sizing: {
    small: 0.5, // S or J sitters
    normal: 0.75,
    big: 1.0, // E and N sitters
  },

  tilt: {
    wrathRaise: 0.7,
    prideCall: 0.9,
    vanityRaise: 0.6,
    envyRaise: 0.7,
    fearFold: 0.85,
    gluttonyCall: 0.8,
    excessRaise: 0.85,
    excessAllIn: 0.3,
    slothCall: 0.85,
    envyPotBigBlinds: 6,
    avariceStackShare: 0.3,
    gluttonyFoldStreak: 2,
    slothRaiseMultiple: 3,
    extraHands: 1, // tilt lasts the rest of this hand and this many more
  },

  tells: {
    traitChanceE: 0.6,
    traitChanceI: 0.3,
    truth: 0.8,
    signatureWhenStrong: 0.5,
    signatureFakeWhenWeak: 0.3,
    viceHintChance: 0.15,
    viceHintTruth: 0.75,
    leanAt: 2,
    tiltViceWeight: 3,
    viceHintWeight: 1,
  },

  odds: {
    minRevealed: 2,
    prior: { WEAK: 0.45, MEDIUM: 0.35, STRONG: 0.2 } as Record<Bucket, number>,
    // how much one net tell moves the odds of a pole (likelihood ratio = truth / (1 - truth))
    useTellEvidence: true,
  },

  liar: {
    base: 0.3,
    thinker: 0.15,
    senser: 0.1,
    feeler: -0.1,
    judger: 0.05,
    perSuspicion: 0.1,
    wrath: 0.25,
    min: 0.05,
    max: 0.95,
    impossible: 0.95,
    doubleDownMult: 0.8,
    truthPenalty: 0.1,
    truthPenaltyDoubleDown: 0.2,
    truthInsight: 2,
    pokerFaceMult: 0.5,
  },

  tables: {
    t1: {
      id: 't1',
      name: 'Table 1',
      sitters: 2,
      blinds: [10, 20],
      hands: 6,
      quota: 400,
      tellMult: 1,
      fixedSitters: ['penhallow', 'vane'],
    },
    t2: {
      id: 't2',
      name: 'Table 2',
      sitters: 3,
      blinds: [15, 30],
      hands: 6,
      quota: 900,
      tellMult: 1,
    },
    elite: {
      id: 'elite',
      name: 'Elite Table',
      sitters: 3,
      blinds: [20, 40],
      hands: 6,
      quota: 1400,
      tellMult: 0.7,
    },
    t3: {
      id: 't3',
      name: 'Table 3',
      sitters: 3,
      blinds: [20, 40],
      hands: 6,
      quota: 1600,
      tellMult: 1,
    },
    boss: {
      id: 'boss',
      name: 'The High Priestess',
      sitters: 3,
      blinds: [25, 50],
      hands: 7,
      quota: 2500,
      tellMult: 1,
      fixedSitters: ['solenne'],
    },
  } as Record<string, TableSpec>,

  rewards: {
    baseCoin: 4,
    overStep: 0.25,
    maxOverBonus: 3,
  },

  // UI pacing in milliseconds at 1x speed
  timing: {
    sitterAction: 750,
    streetDeal: 450,
    showdownReveal: 900,
    payoutCount: 1400,
    tellFloat: 5200,
    insightPop: 1200,
  },
} as const;
