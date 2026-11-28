import { create } from 'zustand';
import { BALANCE } from '../core/content/balance';
import { type GameState, newGame } from '../core/game';
import { deserialize, serialize } from '../core/run/save';
import { randomSeed } from '../core/rng';
import { setupTable } from '../core/table/session';

const SAVE_KEY = 'jnt.save';
const SETTINGS_KEY = 'jnt.settings';

export type Screen = 'title' | 'table';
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

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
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

export interface Targeting {
  cardIndex: number;
}

export interface UiState {
  focus: string | null; // focused sitter id
  dossier: string | null;
  targeting: Targeting | null;
  provoke: { cardIndex: number; sitterId: string } | null;
  dev: boolean;
  settings: boolean;
  revealAll: boolean;
  hoverSitter: string | null;
  raiseTo: number | null;
}

const UI0: UiState = {
  focus: null,
  dossier: null,
  targeting: null,
  provoke: null,
  dev: false,
  settings: false,
  revealAll: false,
  hoverSitter: null,
  raiseTo: null,
};

interface Store {
  screen: Screen;
  game: GameState | null;
  ui: UiState;
  settings: Settings;
  savedLabel: string | null;
  runKey: number;
  // game intents: run a core function on a copy of the state
  act: (fn: (g: GameState) => void) => void;
  newRun: (seed?: number) => void;
  continueRun: () => void;
  toTitle: () => void;
  setUi: (patch: Partial<UiState>) => void;
  setSettings: (patch: Partial<Settings>) => void;
  seeTip: (id: string) => void;
}

function saveLabel(g: GameState | null): string | null {
  if (!g || !g.table) return null;
  const t = g.table;
  if (t.phase === 'over') return null;
  return `NIGHT I · ${t.spec.name.toUpperCase()} · HAND ${t.handNo}`;
}

function persist(g: GameState | null): void {
  if (!g || (g.table && g.table.phase === 'over') || g.run.shards <= 0) {
    writeStorage(SAVE_KEY, null);
    return;
  }
  writeStorage(SAVE_KEY, serialize(g, Date.now()));
}

const initialSave = deserialize(readStorage(SAVE_KEY));

export const useStore = create<Store>((set, get) => ({
  screen: 'title',
  game: null,
  ui: UI0,
  settings: loadSettings(),
  savedLabel: saveLabel(initialSave),
  runKey: 0,

  act: (fn) => {
    const g = get().game;
    if (!g) return;
    const next = structuredClone(g);
    fn(next);
    const t = next.table;
    // autosave at the start of each hand and at hand end
    if (t && (t.phase === 'handover' || t.phase === 'callit' || t.phase === 'over')) persist(next);
    set({ game: next, savedLabel: saveLabel(next) });
  },

  newRun: (seed) => {
    const g = newGame(seed ?? randomSeed());
    setupTable(g, BALANCE.tables.t1, [...(BALANCE.tables.t1.fixedSitters ?? [])]);
    persist(g);
    set({ game: g, screen: 'table', ui: UI0, savedLabel: saveLabel(g), runKey: get().runKey + 1 });
  },

  continueRun: () => {
    const g = deserialize(readStorage(SAVE_KEY));
    if (!g) return;
    set({ game: g, screen: 'table', ui: UI0, runKey: get().runKey + 1 });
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
