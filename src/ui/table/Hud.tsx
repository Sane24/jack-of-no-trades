import { useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import type { GameState } from '../../core/game';
import { isLive } from '../../core/table/engine';
import { JACK_SEAT, type TableState } from '../../core/table/session';
import { Mirror } from '../art/Mirror';
import { useNewEvents } from '../hooks';
import { fmt } from '../text';

export function ScoreHud({ t }: { t: TableState }) {
  const h = t.hand;
  const jack = h?.seats[JACK_SEAT];
  const pot = h ? h.seats.reduce((a, s) => a + s.committed, 0) : 0;
  const stakes = jack && isLive(jack) ? pot - jack.committed : 0;
  const [bump, setBump] = useState(0);
  useNewEvents((e) => {
    if (e.type === 'call' || e.type === 'insight') setBump((b) => b + 1);
  });
  const progress = Math.min(1, t.score / t.spec.quota);
  return (
    <div className="hud-score" role="status" aria-label="Score">
      <div className="hud-row">
        <span>
          NIGHT I · {t.spec.name.toUpperCase()} · HAND {Math.max(1, t.handNo)}/{t.spec.hands}
        </span>
        <span data-tip="Reach the quota to clear this table.">QUOTA {fmt(t.spec.quota)}</span>
      </div>
      <div className="plaques">
        <span
          className="plaque stakes"
          data-tip="Stakes: what you would net if you won the pot right now."
        >
          <span className="pk">STAKES</span>
          <span className="pn">{fmt(stakes)}</span>
        </span>
        <span className="times">×</span>
        <span
          key={bump}
          className={`plaque insight ${bump ? 'bump' : ''}`}
          data-tip="Insight: +1 for each right call, -1 for each wrong one. It carries over until you win a pot."
        >
          <span className="pk">INSIGHT</span>
          <span className="pn">{t.insight}</span>
        </span>
        <span className="eq">= {fmt(stakes * t.insight)}</span>
      </div>
      <div
        className={`progress ${t.quotaReached ? 'done' : ''}`}
        aria-label={`Score ${t.score} of ${t.spec.quota}`}
      >
        <div style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="hud-row">
        <span>SCORE {fmt(t.score)}</span>
        <span style={{ color: t.quotaReached ? 'var(--insight)' : undefined }}>
          {t.quotaReached ? 'QUOTA MET' : `${fmt(Math.max(0, t.spec.quota - t.score))} TO GO`}
        </span>
      </div>
    </div>
  );
}

export function ItemsHud({ g }: { g: GameState }) {
  return (
    <div className="hud-right">
      <div className="slot-group">
        <span className="hud-label">Trades worn</span>
        <div className="slots">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="slot-empty"
              data-tip="Lock a correct read on a sitter to take their Trade."
            >
              {g.run.trades[i] ?? 'EMPTY'}
            </div>
          ))}
        </div>
      </div>
      <div className="slot-group">
        <span className="hud-label">Arcana</span>
        <div className="slots">
          {[0, 1].map((i) => (
            <div key={i} className="slot-empty arcana" data-tip="One-use Major Arcana go here.">
              {g.run.arcana[i] ? '' : '·'}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MirrorHud({ g, t }: { g: GameState; t: TableState }) {
  const jack = t.hand?.seats[JACK_SEAT];
  return (
    <div className="hud-mirror">
      <span data-tip="Your mirror. Lose all six shards and Jack loses himself.">
        <Mirror shards={g.run.shards} max={BALANCE.mirror.max} />
      </span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 4 }}>
        <div className="stat">
          <span className="hud-label">Mirror</span>
          <span className="sv" style={{ fontSize: 26 }}>
            {g.run.shards}/{BALANCE.mirror.max}
          </span>
        </div>
        <div className="stat">
          <span className="hud-label">Stack</span>
          <span className="sv" style={{ fontSize: 20, color: 'var(--gilt-light)' }}>
            {fmt(jack ? jack.stack : t.stacks[JACK_SEAT])}
          </span>
        </div>
      </div>
    </div>
  );
}
