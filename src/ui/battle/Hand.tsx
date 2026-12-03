import { useEffect, useRef, useState } from 'react';
import { CARD_DEFS } from '../../core/content/cards';
import { baseCost, cardCost } from '../../core/battle/battle';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { useStore } from '../../state/store';
import { BattleCard } from './BattleCard';
import { fanPositions } from './layout';

const DRAG_COMMIT = 60; // px upward (stage space) to commit
const CLICK_SLOP = 8;

interface Props {
  g: GameState;
  b: Battle;
  onCast: (uid: number) => void;
  onCommit: (uid: number) => void;
}

interface Drag {
  uid: number;
  startY: number;
  dy: number;
  moved: boolean;
}

function stageScale(): number {
  const el = document.getElementById('stage');
  return el ? el.getBoundingClientRect().width / 1600 : 1;
}

export function Hand({ g, b, onCast, onCommit }: Props) {
  const ui = useStore((s) => s.ui);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const handled = useRef(false);
  const cards = b.piles.hand.filter((c) => !b.committed.includes(c.uid));
  const pos = fanPositions(cards.length);
  const myTurn = b.phase === 'player';
  const dragging = drag !== null;

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dy = (e.clientY - d.startY) / stageScale();
      d.dy = dy;
      d.moved = d.moved || Math.abs(dy) > CLICK_SLOP;
      setDrag({ ...d });
    };
    const up = () => {
      const d = dragRef.current;
      dragRef.current = null;
      handled.current = true;
      setDrag(null);
      if (!d) return;
      if (d.dy < -DRAG_COMMIT) onCommit(d.uid);
      else if (!d.moved) onCast(d.uid);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [dragging, onCast, onCommit]);

  return (
    <>
      {cards.map((c, i) => {
        const p = pos[i];
        const def = CARD_DEFS[c.def];
        const cost = cardCost(g, c);
        const poor = cost > b.nerve;
        const free = cost < baseCost(c);
        const isDragged = drag?.uid === c.uid;
        const dy = isDragged ? Math.min(0, drag.dy) : 0;
        const lift = ui.selected === c.uid || ui.targeting?.uid === c.uid ? -24 : 0;
        return (
          <div
            key={c.uid}
            className="hand-slot deal-in"
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y + dy + lift,
              width: 124,
              height: 176,
              zIndex: isDragged ? 9 : undefined,
            }}
          >
            {myTurn && (
              <button
                type="button"
                className="commit-tab"
                style={{ left: 16, top: -30 }}
                onClick={() => onCommit(c.uid)}
                aria-label={`Commit ${def.name} to your Hand`}
                data-tip="Commit: use it as a playing card in your Hand. Its ability won't fire."
              >
                ↑ COMMIT
              </button>
            )}
            <BattleCard
              card={c}
              poor={poor}
              free={free}
              disabled={!myTurn}
              className={`${ui.selected === c.uid ? 'selected' : ''} ${ui.targeting?.uid === c.uid ? 'armed' : ''}`}
              style={{ left: 0, top: 0, transform: `rotate(${isDragged ? 0 : p.rot}deg)` }}
              tip={`${def.name} (${baseCost(c)} Nerve): ${def.long} Click to cast. Drag up or shift-click to commit.${poor ? ' Not enough Nerve to cast.' : ''}`}
              onPointerDown={(e) => {
                if (!myTurn || e.button !== 0) return;
                if (e.shiftKey) {
                  handled.current = true;
                  onCommit(c.uid);
                  return;
                }
                const d = { uid: c.uid, startY: e.clientY, dy: 0, moved: false };
                dragRef.current = d;
                setDrag(d);
              }}
              onClick={() => {
                // pointer clicks are handled on pointerup; this path is the keyboard
                if (handled.current) {
                  handled.current = false;
                  return;
                }
                if (myTurn) onCast(c.uid);
              }}
            />
          </div>
        );
      })}
    </>
  );
}

export function HintBox() {
  return (
    <div className="hint-box">
      <span className="hk">EVERY CARD HAS TWO USES</span>
      <span className="ht">
        <b>Click</b> to cast its ability. <b>Drag up</b> to commit it to your Hand.
      </span>
    </div>
  );
}
