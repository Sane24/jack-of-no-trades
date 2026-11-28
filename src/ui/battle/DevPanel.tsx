import { useState } from 'react';
import { CARD_DEFS } from '../../core/content/cards';
import { sitterDef } from '../../core/content/sitters';
import { INTENT_WORD } from '../../core/content/tells';
import { battle, tilt } from '../../core/battle/battle';
import { botTurn } from '../../core/battle/bot';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { ROMAN, typeCode } from '../../core/sitters/profile';
import { useStore } from '../../state/store';
import './dev.css';

export function DevPanel({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const newRun = useStore((s) => s.newRun);
  const [seedText, setSeedText] = useState(String(g.seed));
  const [cardId, setCardId] = useState('coldRead');

  const give = () =>
    act((gg) => {
      const bb = battle(gg);
      bb.piles.hand.push({ def: cardId, rank: 9, suit: 0, uid: bb.nextUid++ });
    });

  return (
    <aside className="dev" role="dialog" aria-label="Dev panel">
      <div className="dev-head">
        <b>DEV</b>
        <button type="button" onClick={() => setUi({ dev: false })} aria-label="Close dev panel">
          ×
        </button>
      </div>
      <div className="dev-row">
        <span>SEED {g.seed}</span>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(String(g.seed)).catch(() => undefined)}
        >
          Copy
        </button>
      </div>
      <div className="dev-row">
        <input value={seedText} onChange={(e) => setSeedText(e.target.value)} aria-label="Seed" />
        <button type="button" onClick={() => newRun(Number(seedText) >>> 0)}>
          Restart
        </button>
      </div>
      <label className="dev-row">
        <input
          type="checkbox"
          checked={ui.revealAll}
          onChange={(e) => setUi({ revealAll: e.target.checked })}
        />
        Reveal masks, intents and policy weights
      </label>
      <label className="dev-row">
        <input
          type="checkbox"
          checked={ui.forceLiar}
          onChange={(e) => setUi({ forceLiar: e.target.checked })}
        />
        Sitters call Liar on every claim
      </label>
      <div className="dev-sub">SITTERS</div>
      {b.foes.map((f) => (
        <div className="dev-row" key={f.id}>
          <span>
            {sitterDef(f.id).short}: {typeCode(f.profile)} {ROMAN[f.profile.vice]} ·{' '}
            {f.viceMove ? 'VICE' : INTENT_WORD[f.intent]} · {f.composure}
          </span>
          <button
            type="button"
            onClick={() =>
              act((gg) =>
                tilt(
                  gg,
                  battle(gg).foes.find((x) => x.id === f.id)!,
                ),
              )
            }
          >
            Tilt
          </button>
        </div>
      ))}
      <div className="dev-sub">SET</div>
      <div className="dev-grid">
        <button type="button" onClick={() => act((gg) => void (battle(gg).insight += 1))}>
          +1 Insight
        </button>
        <button type="button" onClick={() => act((gg) => void (battle(gg).nerve += 1))}>
          +1 Nerve
        </button>
        <button
          type="button"
          onClick={() =>
            act((gg) => void (gg.run.self = Math.min(gg.run.maxSelf, gg.run.self + 10)))
          }
        >
          +10 Self
        </button>
        <button
          type="button"
          onClick={() => act((gg) => void (gg.run.self = Math.max(1, gg.run.self - 10)))}
        >
          -10 Self
        </button>
        <button type="button" onClick={() => act((gg) => void (gg.run.coin += 5))}>
          +5 coin
        </button>
        <button
          type="button"
          onClick={() => act((gg) => void (gg.run.arcana = ['m18', ...gg.run.arcana].slice(0, 2)))}
        >
          Give The Moon
        </button>
      </div>
      <div className="dev-sub">GIVE A CARD</div>
      <div className="dev-row">
        <select
          value={cardId}
          onChange={(e) => setCardId(e.target.value)}
          aria-label="Card to give"
        >
          {Object.values(CARD_DEFS).map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={give}>
          Give
        </button>
      </div>
      <div className="dev-sub">BOT</div>
      <div className="dev-grid">
        <button type="button" onClick={() => act((gg) => void botTurn(gg, 'reader'))}>
          Reader turn
        </button>
        <button type="button" onClick={() => act((gg) => void botTurn(gg, 'brawler'))}>
          Brawler turn
        </button>
        <button
          type="button"
          onClick={() =>
            act((gg) => {
              for (const f of battle(gg).foes) f.composure = Math.min(f.composure, 1);
            })
          }
        >
          Composure 1
        </button>
      </div>
      <div className="dev-foot">
        Phase {b.phase} · turn {b.turn} · coin {g.run.coin} · deck {g.run.deck.length}
      </div>
    </aside>
  );
}
