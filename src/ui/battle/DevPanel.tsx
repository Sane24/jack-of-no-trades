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
import { ARCANA } from '../../core/content/arcana';
import { KEEPSAKES } from '../../core/content/keepsakes';
import { ROSTER_IDS } from '../../core/content/sitters';
import { TRADES } from '../../core/content/trades';
import { startBattle } from '../../core/battle/battle';
import { shuffle } from '../../core/rng';
import './dev.css';

// dev only: jump straight into a battle with the current run
function startFresh(g: GameState, kind: 'table' | 'elite' | 'duel' | 'boss'): void {
  const ids = shuffle(
    g.rng.run,
    ROSTER_IDS.filter((id) => id !== 'penhallow'),
  );
  g.reward = null;
  if (kind === 'boss') {
    startBattle(g, {
      kind: 'boss',
      name: 'X Outcome',
      foes: ['solenne'],
      bossMask: g.run.boss.mask,
      studied: g.run.boss.studied,
    });
    g.stop = { at: 'battle', node: 'X' };
    return;
  }
  const foes = kind === 'table' ? ids.slice(0, 2) : ids.slice(0, 1);
  const name = kind === 'table' ? 'I+II Present' : kind === 'elite' ? 'III Root' : 'Duel';
  startBattle(g, { kind, name, foes });
  g.stop = { at: 'battle', node: 'dev' };
}

// dev only: knock every sitter down to a share of their Composure (1 = untouched, 0 = broken)
function hurtAll(g: GameState, frac: number): void {
  const b = battle(g);
  for (const f of b.foes) {
    if (f.status !== 'active') continue;
    f.composure = Math.max(frac > 0 ? 1 : 0, Math.floor(f.maxComposure * frac));
    f.guard = 0;
  }
  if (frac === 0) {
    for (const f of b.foes) {
      if (f.status !== 'active') continue;
      f.status = 'broken';
      b.results.push({ id: f.id, how: 'broken' });
      g.run.stats.broken++;
    }
    b.phase = 'won';
  }
}

export function DevPanel({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const newRun = useStore((s) => s.newRun);
  const [seedText, setSeedText] = useState(String(g.seed));
  const [cardId, setCardId] = useState('coldRead');
  const [tradeId, setTradeId] = useState('ISTP');
  const [keepId, setKeepId] = useState('monocle');
  const [arcId, setArcId] = useState('m17');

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
      <div className="dev-sub">GIVE AN ITEM</div>
      <div className="dev-row">
        <select
          value={tradeId}
          onChange={(e) => setTradeId(e.target.value)}
          aria-label="Trade to give"
        >
          {Object.values(TRADES).map((t) => (
            <option key={t.code} value={t.code}>
              {t.code} {t.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() =>
            act((gg) => {
              if (!gg.run.trades.includes(tradeId))
                gg.run.trades = [...gg.run.trades, tradeId].slice(-3);
            })
          }
        >
          Wear
        </button>
      </div>
      <div className="dev-row">
        <select
          value={keepId}
          onChange={(e) => setKeepId(e.target.value)}
          aria-label="Keepsake to give"
        >
          {Object.values(KEEPSAKES).map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() =>
            act((gg) => void (gg.run.keepsakes.includes(keepId) || gg.run.keepsakes.push(keepId)))
          }
        >
          Give
        </button>
      </div>
      <div className="dev-row">
        <select
          value={arcId}
          onChange={(e) => setArcId(e.target.value)}
          aria-label="Arcana to give"
        >
          {Object.values(ARCANA).map((a) => (
            <option key={a.id} value={a.id}>
              {a.numeral} {a.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => act((gg) => void (gg.run.arcana = [arcId, ...gg.run.arcana].slice(0, 2)))}
        >
          Give
        </button>
      </div>
      <div className="dev-sub">START A BATTLE (SAME RUN)</div>
      <div className="dev-grid">
        <button type="button" onClick={() => act((gg) => startFresh(gg, 'table'))}>
          Table of two
        </button>
        <button type="button" onClick={() => act((gg) => startFresh(gg, 'elite'))}>
          Elite duel
        </button>
        <button type="button" onClick={() => act((gg) => startFresh(gg, 'duel'))}>
          Random duel
        </button>
        <button type="button" onClick={() => act((gg) => startFresh(gg, 'boss'))}>
          Boss
        </button>
        <button type="button" onClick={() => act((gg) => hurtAll(gg, 0.51))}>
          Sitters to 51%
        </button>
        <button type="button" onClick={() => act((gg) => hurtAll(gg, 0))}>
          Win now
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
