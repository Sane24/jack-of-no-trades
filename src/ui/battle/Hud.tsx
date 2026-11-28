import { useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { TRADES } from '../../core/content/trades';
import { SUIT_COLORS } from '../../core/cards/playing';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { SelfMirror } from '../art/Mirror';
import { useNewEvents } from '../hooks';

export function TopLeft({ g, b }: { g: GameState; b: Battle }) {
  const [bump, setBump] = useState(0);
  useNewEvents(g.events, (e) => {
    if (e.type === 'insight' || e.type === 'call') setBump((x) => x + 1);
  });
  const maxNerve = Math.max(BALANCE.turn.nerve, b.nerve);
  return (
    <div className="hud-tl" role="status" aria-label="Turn, Insight and Nerve">
      <span className="hud-label">
        SPREAD I · {b.name.toUpperCase()} · TURN {b.turn}
      </span>
      <div className="hud-tl-row">
        <span
          key={bump}
          className={`insight-plaque ${bump ? 'bump' : ''}`}
          data-tip="Insight multiplies your Hands. Right calls build it across turns; a Hand or Claim spends it back to 1."
        >
          <span className="k">INSIGHT</span>
          <span className="v">{b.insight}</span>
        </span>
        <span
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          data-tip="Nerve pays for abilities. It refills to 3 each turn."
        >
          <span className="hud-label">NERVE</span>
          <svg
            role="img"
            aria-label={`Nerve ${b.nerve} of ${maxNerve}`}
            width={21 * maxNerve}
            height="16"
          >
            {Array.from({ length: maxNerve }, (_, i) =>
              i < b.nerve ? (
                <circle key={i} cx={8 + i * 21} cy="8" r="6.5" fill="#C9A24E" />
              ) : (
                <circle
                  key={i}
                  cx={8 + i * 21}
                  cy="8"
                  r="6"
                  fill="none"
                  stroke="#C9A24E"
                  strokeWidth="1.5"
                />
              ),
            )}
          </svg>
        </span>
      </div>
    </div>
  );
}

export function TopRight({ g }: { g: GameState }) {
  const trades = g.run.trades;
  return (
    <div className="hud-tr">
      <div className="hud-col">
        <span className="hud-label" style={{ fontSize: 10 }}>
          TRADES
        </span>
        {trades.length === 0 && (
          <span
            className="trade-chip empty"
            data-tip="Understand a sitter to take their Trade. Up to 3."
          >
            NONE YET
          </span>
        )}
        {trades.map((code) => {
          const t = TRADES[code];
          return (
            <span
              key={code}
              className="trade-chip"
              style={{ borderTopColor: SUIT_COLORS[t.suit] }}
              data-tip={`${code} ${t.name}: ${t.text}`}
            >
              <span className="code">{code}</span>
              <span className="name">{t.name.replace('The ', '')}</span>
            </span>
          );
        })}
      </div>
      <div className="hud-col">
        <span className="hud-label" style={{ fontSize: 10 }}>
          ARCANA
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1].map((i) => {
            const a = g.run.arcana[i];
            return a ? (
              <img
                key={i}
                className="arcana-thumb"
                src={`tarot/${a}.jpg`}
                alt={`Arcana held: ${a}`}
              />
            ) : (
              <span key={i} className="arcana-slot" data-tip="One-use Major Arcana go here." />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MirrorPanel({ g, b }: { g: GameState; b: Battle }) {
  return (
    <div className="mirror-panel">
      <span data-tip="Self: your health for the whole run. At 0 you lose yourself.">
        <SelfMirror self={g.run.self} max={g.run.maxSelf} />
      </span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 4 }}>
        <div className="stat">
          <span className="hud-label">Self</span>
          <span className="sv" style={{ fontSize: 26 }}>
            {g.run.self}/{g.run.maxSelf}
          </span>
        </div>
        <div
          className="stat"
          data-tip="Guard absorbs Strain first. It clears at the start of your turn."
        >
          <span className="hud-label">Guard</span>
          <span className="sv" style={{ fontSize: 20, color: '#B9BEC7' }}>
            {b.guard}
          </span>
        </div>
      </div>
    </div>
  );
}
