import { useEffect, useRef } from 'react';
import type { GameEvent } from '../core/game';
import { useStore } from '../state/store';

// calls `fn` once for each event that arrives after mount
export function useNewEvents(fn: (e: GameEvent) => void): void {
  const events = useStore((s) => s.game?.events);
  const seen = useRef<number | null>(null);
  const cb = useRef(fn);
  useEffect(() => {
    cb.current = fn;
  });
  useEffect(() => {
    if (!events) return;
    const last = events.length ? events[events.length - 1].id : 0;
    // first render, or a new game whose ids started over
    if (seen.current === null || last < seen.current) {
      seen.current = last;
      return;
    }
    for (const e of events) if (e.id > seen.current) cb.current(e);
    seen.current = last;
  }, [events]);
}
