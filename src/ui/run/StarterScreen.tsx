import { useState } from 'react';
import { CARD_DEFS } from '../../core/content/cards';
import { TRADES } from '../../core/content/trades';
import { SUIT_COLORS, SUIT_NAMES, rankLabel } from '../../core/cards/playing';
import type { GameState } from '../../core/game';
import { STARTER_PAGES, STARTER_TRADES, pickStarter } from '../../core/run/map';
import { BALANCE } from '../../core/content/balance';
import { useStore } from '../../state/store';
import { LockIcon } from '../art/Icons';
import { RunBackdrop } from './RunBar';

const GROUP = ['NT', 'NF', 'SJ', 'SP'];
const UNLOCK_COST = 3;

// Flow03: one starter Trade on the four 1909 Pages
export function StarterScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const toTitle = useStore((s) => s.toTitle);
  const options = g.stop.at === 'starter' ? g.stop.options : [];
  const [sel, setSel] = useState<string>(options[0] ?? 'INTJ');
  return (
    <div className="run-screen">
      <RunBackdrop />
      <div className="run-head center">
        <div className="run-kicker">NIGHT {g.run.runNumber} · BEFORE THE FIRST TABLE</div>
        <h1 className="run-title">Choose your first mask</h1>
        <p className="run-sub">
          One Trade to start the Night. The rest, you will have to take from people.
        </p>
      </div>
      <div className="starter-row" role="radiogroup" aria-label="Starter Trades">
        {STARTER_TRADES.map((code) => {
          const t = TRADES[code];
          const open = options.includes(code);
          const on = sel === code && open;
          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={on}
              className={`starter-opt ${on ? 'on' : ''} ${open ? '' : 'locked'}`}
              disabled={!open}
              onClick={() => setSel(code)}
              aria-label={`${code} ${t.name}: ${t.text}${open ? '' : ` Locked: unlock for ${UNLOCK_COST} Understanding.`}`}
            >
              <span className="starter-art">
                <img src={`tarot/${STARTER_PAGES[code]}.jpg`} alt="" />
                {on && <span className="starter-pill">SELECTED</span>}
                {!open && (
                  <span className="starter-lock">
                    <LockIcon />
                    UNLOCK · {UNLOCK_COST}
                    <small>UNDERSTANDING</small>
                  </span>
                )}
              </span>
              <span className="starter-code">{code}</span>
              <span className="starter-name">{t.name}</span>
              <span className="starter-suit" style={{ color: SUIT_COLORS[t.suit] }}>
                {SUIT_NAMES[t.suit].toUpperCase()} · {GROUP[t.suit]}
              </span>
              <span className="starter-text">{t.text}</span>
            </button>
          );
        })}
      </div>
      <div className="starter-foot">
        <div>
          <div className="hud-label" style={{ marginBottom: 6 }}>
            STARTER DECK · {g.run.deck.length} CARDS · EVERY CARD IS A PLAYING CARD AND AN ABILITY
          </div>
          <div className="mini-deck">
            {g.run.deck.map((c, i) => (
              <span
                key={i}
                className="mini-card"
                data-tip={`${CARD_DEFS[c.def].name}: ${CARD_DEFS[c.def].long}`}
              >
                <b style={{ color: c.suit === 1 || c.suit === 2 ? '#7A1E2A' : '#1E1714' }}>
                  {rankLabel(c.rank)}
                </b>
                <span>{CARD_DEFS[c.def].name.replace(' Statement', '')}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="starter-stats">
          <span>SELF {g.run.self}</span>
          <span>COIN {g.run.coin}</span>
          <span>TRADES 1/{BALANCE.trades.slots}</span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => act((x) => void pickStarter(x, sel))}
        >
          Begin the Night
        </button>
        <button type="button" className="btn" onClick={toTitle}>
          Back
        </button>
      </div>
      <p className="run-credit">Tarot art by Pamela Colman Smith, 1909, public domain.</p>
    </div>
  );
}
