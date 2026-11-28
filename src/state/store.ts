import { create } from 'zustand';

const SETTINGS_KEY = 'jnt.settings';
const OLD_V1_SAVE = 'jnt.save';

export type Screen = 'title';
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
  settings: boolean;
}

interface Store {
  screen: Screen;
  ui: UiState;
  settings: Settings;
  setUi: (patch: Partial<UiState>) => void;
  setSettings: (patch: Partial<Settings>) => void;
}

export const useStore = create<Store>((set, get) => ({
  screen: 'title',
  ui: { settings: false },
  settings: loadSettings(),
  setUi: (patch) => set({ ui: { ...get().ui, ...patch } }),
  setSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    writeStorage(SETTINGS_KEY, JSON.stringify(settings));
    set({ settings });
  },
}));

export function speedMs(ms: number, speed: AnimSpeed): number {
  if (speed === 0) return 0;
  return ms / speed;
}
