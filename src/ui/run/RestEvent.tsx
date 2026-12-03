import { useState } from 'react';
import { EVENT_TEXT, EVENTS } from '../../core/content/events';
import { sitterDef } from '../../core/content/sitters';
import type { GameState } from '../../core/game';
import { leaveStop } from '../../core/run/map';
import {
  canUpgrade,
  chooseEvent,
  eventOptions,
  restHeal,
  restHealAmount,
  restStudy,
  restUpgrade,
  studyLeft,
  upgradeText,
} from '../../core/run/stops';
import { AXES, ROMAN, VICE_NAMES } from '../../core/sitters/profile';
import { useStore } from '../../state/store';
import { DeckPicker, RunBackdrop, RunBar } from './RunBar';

function BossTiles({ g }: { g: GameState }) {
  const b = g.run.boss;
  return (
    <span className="letter-tiles" aria-label="What you know of her starting mask">
      {AXES.map((a, i) => {
        const known = b.studied.includes(a);
        return (
          <span key={a} className={`letter-tile ${known ? 'known' : ''}`}>
            {known ? b.mask[i] : '?'}
          </span>
        );
      })}
    </span>
  );
}

// VI Near Future
export function RestScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const [sharpen, setSharpen] = useState(false);
  if (g.stop.at !== 'rest') return null;
  const { done, outcome } = g.stop;
  const heal = Math.min(restHealAmount(g), g.run.maxSelf - g.run.self);
  const canSharpen = g.run.deck.some(canUpgrade);
  const left = studyLeft(g).length;
  return (
    <div className="run-screen">
      <RunBackdrop tone="teal" />
      <div className="run-head center">
        <div className="run-kicker">VI · NEAR FUTURE</div>
        <h1 className="run-title">Rest</h1>
        <p className="run-sub">A quiet corner, away from the tables. Pick one.</p>
      </div>
      <RunBar g={g} />
      <div
        className="stop-body"
        style={{ flexDirection: 'column', alignItems: 'center', top: 210 }}
      >
        {!done ? (
          <div className="choice-row">
            <button type="button" className="choice" onClick={() => act((x) => void restHeal(x))}>
              <span className="hud-label">REST</span>
              <h4>Close your eyes</h4>
              <p>Let the noise of the room go for a while.</p>
              <span className="get">HEAL {heal} SELF (30%)</span>
            </button>
            <button
              type="button"
              className="choice"
              disabled={!canSharpen}
              onClick={() => setSharpen(true)}
            >
              <span className="hud-label">SHARPEN</span>
              <h4>Practise a card</h4>
              <p>Needle hits 3 harder. Any other card costs 1 less Nerve.</p>
              <span className="get">UPGRADE 1 CARD</span>
            </button>
            <button
              type="button"
              className="choice"
              disabled={!left}
              onClick={() => act((x) => void restStudy(x))}
            >
              <span className="hud-label">STUDY</span>
              <h4>Ask about her</h4>
              <p>Someone at the bar has sat with the boss before.</p>
              <BossTiles g={g} />
              <span className="get">REVEAL 1 LETTER OF HER STARTING MASK</span>
            </button>
          </div>
        ) : (
          <>
            <div className="outcome" role="status">
              {outcome}
            </div>
            {g.run.boss.studied.length > 0 && <BossTiles g={g} />}
            <button type="button" className="btn btn-primary" onClick={() => act(leaveStop)}>
              Back to the map
            </button>
          </>
        )}
      </div>
      {sharpen && (
        <DeckPicker
          title="Sharpen a card"
          deck={g.run.deck}
          canPick={canUpgrade}
          pickTip={(c) => (canUpgrade(c) ? `Upgrade: ${upgradeText(c)}.` : 'Cannot be sharpened.')}
          onPick={(i) => {
            act((x) => void restUpgrade(x, i));
            setSharpen(false);
          }}
          onClose={() => setSharpen(false)}
        />
      )}
    </div>
  );
}

// IX Hopes and Fears
export function EventScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const [removing, setRemoving] = useState(false);
  const [guessing, setGuessing] = useState(false);
  if (g.stop.at !== 'event') return null;
  const ev = g.stop.event;
  const def = EVENTS[ev.id];
  const subject = ev.subject ? sitterDef(ev.subject) : null;
  const text =
    ev.id === 'watch'
      ? ev.subject
        ? EVENT_TEXT.watchGift
        : EVENT_TEXT.watchStranger
      : EVENT_TEXT[ev.id as 'sharp' | 'mirror' | 'portrait'];
  const pick = (id: string) => {
    if (ev.id === 'sharp' && id === 'remove') setRemoving(true);
    else if (ev.id === 'portrait' && id === 'guess') setGuessing(true);
    else act((x) => void chooseEvent(x, id));
  };
  return (
    <div className="run-screen">
      <RunBackdrop tone="ink" />
      <div className="run-head">
        <div className="run-kicker">IX · HOPES AND FEARS</div>
        <h1 className="run-title">{def.title}</h1>
      </div>
      <RunBar g={g} />
      <div className="stop-body">
        <img
          className="tarot"
          src={`tarot/${def.card}.jpg`}
          alt={`Major Arcana ${def.numeral}, 1909 tarot`}
          style={{ width: 260, height: 430, flex: 'none' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
          {ev.id === 'portrait' && subject && (
            <span className="hud-label">THE PORTRAIT: {subject.name.toUpperCase()}</span>
          )}
          <p className="event-text">{text}</p>
          {!ev.resolved && !guessing && (
            <div className="choice-row" style={{ justifyContent: 'flex-start' }}>
              {eventOptions(g).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="choice"
                  style={{ minHeight: 150 }}
                  onClick={() => pick(o.id)}
                >
                  <h4>{o.label}</h4>
                  <span className="get">{o.hint.toUpperCase()}</span>
                </button>
              ))}
            </div>
          )}
          {!ev.resolved && guessing && subject && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 560 }}>
              <span className="hud-label">WHAT EATS AT {subject.short.toUpperCase()}?</span>
              <div className="vice-grid">
                {Array.from({ length: 9 }, (_, i) => i + 1).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => act((x) => void chooseEvent(x, 'guess', v))}
                  >
                    {ROMAN[v]}
                    <small>{VICE_NAMES[v]}</small>
                  </button>
                ))}
              </div>
              <button type="button" className="btn" onClick={() => setGuessing(false)}>
                Not yet
              </button>
            </div>
          )}
          {ev.resolved && (
            <>
              <div className="outcome" role="status" style={{ margin: 0 }}>
                {ev.outcome}
              </div>
              <div className="stop-actions">
                <button type="button" className="btn btn-primary" onClick={() => act(leaveStop)}>
                  Back to the map
                </button>
              </div>
            </>
          )}
          <span className="stop-note" style={{ marginTop: 'auto' }}>
            Tarot art by Pamela Colman Smith, 1909, public domain.
          </span>
        </div>
      </div>
      {removing && (
        <DeckPicker
          title="Give him a card"
          deck={g.run.deck}
          pickTip={() => 'He makes this card vanish from your deck.'}
          onPick={(i) => {
            act((x) => void chooseEvent(x, 'remove', i));
            setRemoving(false);
          }}
          onClose={() => setRemoving(false)}
        />
      )}
    </div>
  );
}
