import { create } from 'zustand';
import { type GameState } from '../core/game';
import { nodeById, startRun } from '../core/run/map';
import { deserialize, serialize } from '../core/run/save';
import { randomSeed } from '../core/rng';

const SETTINGS_KEY = 'jnt.settings';
const RUN_KEY = 'jnt.run';
const OLD_V1_SAVE = 'jnt.save';

export type Screen = 'title' | 'run';
export type AnimSpeed = 1 | 2 | 0; // 0 = instant

export interface Settings {
  speed: AnimSpeed;
  reducedMotion: boolean;
  textScale: number;
  atmosphere: boolean;
  tutorial: boolean;
  seenTips: string[];
}

const DEFAULT_SETTINGS: Settings = {
  speed: 1,
  reducedMotion: false,
  textScale: 1,
  atmosphere: true,
  tutorial: true,
  seenTips: [],
};

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage may be blocked; the game still runs
  }
}

function loadSettings(): Settings {
  try {
    const raw = readStorage(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// v1 hold'em saves can't load into v2
writeStorage(OLD_V1_SAVE, null);

export interface UiState {
  focus: string | null; // focused sitter id
  dossier: string | null;
  targeting: { uid: number } | null; // a card waiting for a sitter
  provoke: { uid: number; targetId: string } | null;
  claimPicker: boolean;
  handTarget: string | null;
  selected: number | null; // keyboard-selected card uid
  pileView: 'draw' | 'discard' | 'deck' | null;
  arcanaOpen: string | null;
  magician: { uid: number | null } | null; // The Magician: pick a card, then a rank
  dev: boolean;
  settings: boolean;
  revealAll: boolean;
  forceLiar: boolean; // dev: sitters call every claim
  hoverFoe: string | null;
}

const UI0: UiState = {
  focus: null,
  dossier: null,
  targeting: null,
  provoke: null,
  claimPicker: false,
  handTarget: null,
  selected: null,
  pileView: null,
  arcanaOpen: null,
  magician: null,
  dev: false,
  settings: false,
  revealAll: false,
  forceLiar: false,
  hoverFoe: null,
};

function runOver(g: GameState): boolean {
  return g.run.self <= 0 || g.battle?.phase === 'lost' || g.stop.at === 'end';
}

function saveLabel(g: GameState | null): string | null {
  if (!g || runOver(g)) return null;
  const s = g.stop;
  if (g.battle) return `SPREAD I · ${g.battle.name.toUpperCase()} · TURN ${g.battle.turn}`;
  if (s.at === 'starter') return 'SPREAD I · CHOOSING A MASK';
  if (s.at === 'map') return 'SPREAD I · THE MAP';
  if (s.at === 'bossIntro') return 'SPREAD I · X OUTCOME';
  const id = g.run.map.path[g.run.map.path.length - 1];
  const n = id ? nodeById(g, id) : undefined;
  return n ? `SPREAD I · ${n.id} ${n.position.toUpperCase()}` : 'SPREAD I';
}

function persist(g: GameState | null): void {
  if (!g || runOver(g)) {
    writeStorage(RUN_KEY, null);
    return;
  }
  writeStorage(RUN_KEY, serialize(g, Date.now()));
}

interface Store {
  screen: Screen;
  game: GameState | null;
  runKey: number;
  ui: UiState;
  settings: Settings;
  savedLabel: string | null;
  act: (fn: (g: GameState) => unknown) => void;
  newRun: (seed?: number) => void;
  continueRun: () => void;
  toTitle: () => void;
  setUi: (patch: Partial<UiState>) => void;
  setSettings: (patch: Partial<Settings>) => void;
  seeTip: (id: string) => void;
}

export const useStore = create<Store>((set, get) => ({
  screen: 'title',
  game: null,
  runKey: 0,
  ui: UI0,
  settings: loadSettings(),
  savedLabel: saveLabel(deserialize(readStorage(RUN_KEY))),

  // run a core intent on a copy, so React sees a new state and the core stays pure
  act: (fn) => {
    const g = get().game;
    if (!g) return;
    const next = structuredClone(g);
    fn(next);
    persist(next);
    set({ game: next, savedLabel: saveLabel(next) });
  },

  newRun: (seed) => {
    // the meta layer (M6) will pass the run number and unlocked starters
    const g = startRun(seed ?? randomSeed(), { runNumber: 1 });
    persist(g);
    set({ game: g, screen: 'run', ui: UI0, savedLabel: saveLabel(g), runKey: get().runKey + 1 });
  },

  continueRun: () => {
    const g = deserialize(readStorage(RUN_KEY));
    if (!g) return;
    set({ game: g, screen: 'run', ui: UI0, runKey: get().runKey + 1 });
  },

  toTitle: () => set({ screen: 'title', ui: UI0, savedLabel: saveLabel(get().game) }),

  setUi: (patch) => set({ ui: { ...get().ui, ...patch } }),

  setSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    writeStorage(SETTINGS_KEY, JSON.stringify(settings));
    set({ settings });
  },

  seeTip: (id) => {
    const s = get().settings;
    if (s.seenTips.includes(id)) return;
    get().setSettings({ seenTips: [...s.seenTips, id] });
  },
}));

export function speedMs(ms: number, speed: AnimSpeed): number {
  if (speed === 0) return 0;
  return ms / speed;
}
