import { useEffect, useState } from 'react';
import { sitterDef } from '../../core/content/sitters';
import {
  JACK_SEAT,
  type TableState,
  dealOn,
  jackAct,
  jackLegal,
  jackShow,
  nextHand,
  sitterAtSeat,
  tableShouldEnd,
} from '../../core/table/session';
import type { GameState } from '../../core/game';
import { useStore } from '../../state/store';
import { fmt } from '../text';
import { presetSizes } from './sizing';

export function ActionBar({ g, t }: { g: GameState; t: TableState }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const h = t.hand;
  const [size, setSize] = useState<number | null>(null);

  useEffect(() => {
    setSize(null);
  }, [t.phase, h?.currentBet, h?.street]);

  if (!h) return null;
  const jack = h.seats[JACK_SEAT];

  if (t.phase === 'callit') {
    const anyPred = Object.keys(t.predictions).length;
    return (
      <div className="action-bar">
        <span className="action-hint">
          {jack.folded
            ? 'You folded. Keep reading: calls still build Insight.'
            : anyPred
              ? `${anyPred} call${anyPred > 1 ? 's' : ''} set. Deal on when ready.`
              : 'Call their moves, play Read cards, then deal on.'}
        </span>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => act(dealOn)}
            data-tip="Start the betting (Space)"
          >
            Deal on
          </button>
        </div>
      </div>
    );
  }

  if (t.phase === 'betting') {
    const s = sitterAtSeat(t, h.toAct);
    return (
      <div className="action-bar">
        <span className="action-hint">{s ? `${sitterDef(s.id).short} is deciding...` : '...'}</span>
      </div>
    );
  }

  if (t.phase === 'jack') {
    const lg = jackLegal(g);
    const sizes = presetSizes(g);
    const raiseTo = Math.max(lg.minTo, Math.min(lg.maxTo, size ?? ui.raiseTo ?? sizes.half));
    const word = h.currentBet === 0 ? 'Bet' : 'Raise to';
    return (
      <div className="action-bar">
        {lg.canRaise && (
          <div className="size-row" role="group" aria-label="Bet size">
            {(
              [
                ['1/2 POT', sizes.half],
                ['POT', sizes.pot],
                ['ALL-IN', sizes.all],
              ] as const
            ).map(([label, v]) => (
              <button
                key={label}
                type="button"
                className={`size-chip ${raiseTo === v ? 'on' : ''}`}
                onClick={() => {
                  setSize(v);
                  setUi({ raiseTo: v });
                }}
              >
                {label}
              </button>
            ))}
            <input
              type="range"
              min={lg.minTo}
              max={lg.maxTo}
              step={h.bb}
              value={raiseTo}
              aria-label="Raise amount"
              onChange={(e) => {
                setSize(Number(e.target.value));
                setUi({ raiseTo: Number(e.target.value) });
              }}
            />
          </div>
        )}
        <div className="action-row">
          {lg.canFold && (
            <button
              type="button"
              className="btn"
              onClick={() => act((gg) => jackAct(gg, { kind: 'fold' }))}
              data-tip="Fold (F). Insight is kept."
            >
              Fold
            </button>
          )}
          {lg.canCheck ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => act((gg) => jackAct(gg, { kind: 'check' }))}
              data-tip="Check (C)"
            >
              Check
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => act((gg) => jackAct(gg, { kind: 'call' }))}
              data-tip="Call (C)"
            >
              {lg.toCall >= jack.stack ? `All-in ${fmt(lg.toCall)}` : `Call ${fmt(lg.toCall)}`}
            </button>
          )}
          {lg.canRaise && (
            <button
              type="button"
              className="btn btn-gilt"
              onClick={() => act((gg) => jackAct(gg, { kind: 'raise', to: raiseTo }))}
              data-tip="Bet or raise (R)"
            >
              {raiseTo >= lg.maxTo ? `All-in ${fmt(raiseTo)}` : `${word} ${fmt(raiseTo)}`}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (t.phase === 'showdown') {
    return (
      <div className="action-bar">
        <span className="action-hint">Showdown. Show your hand.</span>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => act(jackShow)}
            data-tip="Show your cards (Space)"
          >
            Show
          </button>
        </div>
      </div>
    );
  }

  if (t.phase === 'handover') {
    const ending = tableShouldEnd(t);
    return (
      <div className="action-bar">
        <div className="action-row">
          {t.quotaReached && !ending && (
            <button
              type="button"
              className="btn btn-teal"
              onClick={() => act((gg) => nextHand(gg, true))}
              data-tip="Quota met. Cash out and leave."
            >
              Leave the table
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => act((gg) => nextHand(gg))}
            data-tip="Space"
          >
            {ending ? 'End the table' : t.quotaReached ? 'Keep playing' : 'Next hand'}
          </button>
        </div>
      </div>
    );
  }

  return null;
}
