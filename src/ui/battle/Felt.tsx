import { useEffect, useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { CARD_DEFS } from '../../core/content/cards';
import { sitterDef } from '../../core/content/sitters';
import { SUIT_COLORS, SUIT_NAMES } from '../../core/cards/playing';
import { CATEGORY_NAMES } from '../../core/cards/evaluator';
import {
  committedCards,
  knownGroupSuit,
  previewHand,
  uncommitCard,
} from '../../core/battle/battle';
import { GROUP_NAMES } from '../../core/battle/pressure';
import type { Battle, ScoreView } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { speedMs, useStore } from '../../state/store';
import { PlayingCard } from '../art/Cards';
import { useNewEvents } from '../hooks';
import { fmt } from '../text';
import { handTargetId } from './targets';

export function CommittedTray({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const cards = committedCards(b);
  if (!cards.length || b.phase !== 'player') return null;
  const targetId = handTargetId(b, ui);
  const prev = previewHand(g, targetId);
  const scoring = new Set(prev?.scoring ?? []);
  const n = cards.length;
  const startX = 800 - (n * 90 + (n - 1) * 0) / 2;
  const target = prev ? b.foes.find((f) => f.id === prev.targetId)! : null;
  const group = target ? knownGroupSuit(target) : null;
  return (
    <>
      <span className="felt-label" style={{ top: 444 }}>
        COMMITTED · {prev ? prev.label : ''}
      </span>
      {cards.map((c, i) => {
        const kicker = !scoring.has(i);
        return (
          <button
            key={c.uid}
            type="button"
            className={`committed-card ${kicker ? 'kicker' : ''}`}
            style={{
              left: startX + i * 90,
              top: 468 + Math.abs(i - (n - 1) / 2) * 4,
              transform: `rotate(${(i - (n - 1) / 2) * 5}deg)`,
            }}
            onClick={() => act((gg) => uncommitCard(gg, c.uid))}
            aria-label={`Take back ${CARD_DEFS[c.def].name}`}
            data-tip="Click to take it back into your hand."
          >
            <PlayingCard card={(c.rank - 2) * 4 + c.suit} width={90} highlight={!kicker} />
            <span
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 8,
                textAlign: 'center',
                fontFamily: 'var(--font-mono)',
                fontSize: 9,
                color: '#8A7C62',
                letterSpacing: '0.08em',
              }}
            >
              {kicker ? 'KICKER' : CARD_DEFS[c.def].name.toUpperCase()}
              {c.exposed ? ' · HALF' : ''}
            </span>
          </button>
        );
      })}
      {prev && (
        <div className="plaques" style={{ top: 612 }} aria-live="polite">
          <span
            className="plaque base"
            data-tip="Base for the hand type plus the ranks of the scoring cards (J, Q, K are 10, A is 11)."
          >
            <span className="pk">{CATEGORY_NAMES[prev.category].toUpperCase()} + RANKS</span>
            <span className="pn">
              {prev.base} + {prev.rankSum}
            </span>
          </span>
          <span className="op">×</span>
          <span
            className="plaque ins"
            data-tip={
              b.turnFx.anteUp ? 'Insight, doubled by Ante Up.' : 'Insight. Playing this spends it.'
            }
          >
            <span className="pk">INSIGHT{b.turnFx.anteUp ? ' ×2' : ''}</span>
            <span className="pn">{prev.insight}</span>
          </span>
          <span className="op">×</span>
          {group !== null ? (
            <span
              className="plaque"
              style={{
                background: prev.resonance > 1 ? SUIT_COLORS[group] : '#3a3436',
                color: prev.resonance > 1 ? '#1a1210' : 'var(--bone-dim)',
              }}
              data-tip={`Resonance: most scoring cards in ${SUIT_NAMES[group]} hit ${sitterDef(target!.id).short} for x1.5.`}
            >
              <span className="pk">
                {SUIT_NAMES[group].toUpperCase()} VS {GROUP_NAMES[group]}
              </span>
              <span className="pn">{prev.resonance}</span>
            </span>
          ) : (
            <span
              className="plaque res"
              data-tip="Resonance is unknown until you know the two letters that set their suit."
            >
              <span className="pk">RESONANCE</span>
              <span className="pn">?</span>
            </span>
          )}
          {prev.mult !== 1 && (
            <>
              <span className="op">×</span>
              <span className="plaque res">
                <span className="pk">BONUS</span>
                <span className="pn">{prev.mult}</span>
              </span>
            </>
          )}
          <span className="op">=</span>
          <span className="total">{fmt(prev.total)}</span>
          {prev.lethal && (
            <span className="breaks">
              BREAKS {sitterDef(prev.targetId).short.split(' ').pop()!.toUpperCase()}
            </span>
          )}
        </div>
      )}
    </>
  );
}

function useCountUp(target: number, ms: number, key: number): number {
  const [v, setV] = useState(target);
  useEffect(() => {
    if (ms <= 0) {
      setV(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setV(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, key]);
  return v;
}

// the hit: plaques punch in, the total counts up, then it fades
export function ScoreAnim({ g, b }: { g: GameState; b: Battle }) {
  const speed = useStore((s) => s.settings.speed);
  const [view, setView] = useState<ScoreView | null>(null);
  useNewEvents(g.events, (e) => {
    if (e.type === 'score' && b.lastScore) setView({ ...b.lastScore });
  });
  const ms = speedMs(BALANCE.timing.scoreCount, speed);
  const shown = useCountUp(view?.total ?? 0, ms, view?.id ?? 0);
  useEffect(() => {
    if (!view) return;
    const t = window.setTimeout(() => setView(null), ms + speedMs(1200, speed) + 200);
    return () => window.clearTimeout(t);
  }, [view, ms, speed]);
  if (!view) return null;
  return (
    <div className="score-anim" role="status" aria-label={`${view.label}: ${view.total} Pressure`}>
      <span className="sa-label punch">{view.label}</span>
      <div className="plaques">
        <span className="plaque base punch">
          <span className="pk">BASE + RANKS</span>
          <span className="pn">
            {view.base} + {view.rankSum}
          </span>
        </span>
        <span className="op">×</span>
        <span className="plaque ins punch" style={{ animationDelay: '120ms' }}>
          <span className="pk">INSIGHT</span>
          <span className="pn">{view.insight}</span>
        </span>
        {view.resonance !== 1 && (
          <>
            <span className="op">×</span>
            <span
              className="plaque punch"
              style={{ background: '#D98A4A', animationDelay: '240ms' }}
            >
              <span className="pk">RESONANCE</span>
              <span className="pn">{view.resonance}</span>
            </span>
          </>
        )}
        {view.mult !== 1 && (
          <>
            <span className="op">×</span>
            <span className="plaque res punch" style={{ animationDelay: '300ms' }}>
              <span className="pk">BONUS</span>
              <span className="pn">{Math.round(view.mult * 100) / 100}</span>
            </span>
          </>
        )}
        <span className="op">=</span>
        <span className="total">{fmt(shown)}</span>
      </div>
      {view.dealt < view.total && (
        <span className="hud-label" style={{ color: 'var(--bone-dim)' }}>
          {fmt(view.total - view.dealt)} ABSORBED BY GUARD
        </span>
      )}
    </div>
  );
}
