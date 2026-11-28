import { type GameState, SAVE_VERSION } from '../game';

export interface SaveFile {
  version: number;
  savedAt: number;
  game: GameState;
}

export function serialize(g: GameState, now: number): string {
  const file: SaveFile = { version: SAVE_VERSION, savedAt: now, game: g };
  return JSON.stringify(file);
}

// returns null for missing, corrupt or old saves
export function deserialize(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const file = JSON.parse(text) as SaveFile;
    if (file.version !== SAVE_VERSION || !file.game) return null;
    return file.game;
  } catch {
    return null;
  }
}
