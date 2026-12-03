import { useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { ARCANA } from '../../core/content/arcana';
import { KEEPSAKES } from '../../core/content/keepsakes';
import { TRADES } from '../../core/content/trades';
import type { CardSpec } from '../../core/content/cards';
import { SUIT_COLORS } from '../../core/cards/playing';
import type { GameState } from '../../core/game';
import { useStore } from '../../state/store';
import { BattleCard } from '../battle/BattleCard';
import { Grain, Vignette } from '../components/Atmosphere';
import './run.css';

// the small top bar on every run screen: Self, deck, Trades, coin
export function RunBar({ g }: { g: GameState }) {
  const [deck, setDeck] = useState(false);
  const setUi = useStore((s) => s.setUi);
  const toTitle = useStore((s) => s.toTitle);
  const r = g.run;
  return (
    <>
      <div className="run-bar" role="status" aria-label="Your run">
        <span className="rb-stat" data-tip="Self: your health for the whole run.">
          <span className="hud-label">SELF</span>
          <b className={r.self < r.maxSelf / 2 ? 'low' : ''}>
            {r.self}/{r.maxSelf}
          </b>
        </span>
        <button
          type="button"
          className="rb-stat rb-btn"
          onClick={() => setDeck(true)}
          data-tip="See your deck."
        >
          <span className="hud-label">DECK</span>
          <b>{r.deck.length}</b>
        </button>
        <span className="rb-stat">
          <span className="hud-label">
            TRADES {r.trades.length}/{BALANCE.trades.slots}
          </span>
          <span className="rb-trades">
            {r.trades.length === 0 && <span className="rb-none">none</span>}
            {r.trades.map((c) => (
              <span
                key={c}
                className="rb-trade"
                style={{ borderTopColor: SUIT_COLORS[TRADES[c].suit] }}
                data-tip={`${c} ${TRADES[c].name}: ${TRADES[c].text}`}
              >
                {c}
              </span>
            ))}
          </span>
        </span>
        {(r.arcana.length > 0 || r.keepsakes.length > 0) && (
          <span className="rb-stat">
            <span className="hud-label">ITEMS</span>
            <span className="rb-trades">
              {r.arcana.map((a) => (
                <img
                  key={a}
                  className="rb-arcana"
                  src={`tarot/${a}.jpg`}
                  alt={ARCANA[a].name}
                  data-tip={`${ARCANA[a].numeral} ${ARCANA[a].name}: ${ARCANA[a].text}`}
                />
              ))}
              {r.keepsakes.map((k) => (
                <span
                  key={k}
                  className="keepsake"
                  data-tip={`${KEEPSAKES[k].name}: ${KEEPSAKES[k].text}`}
                >
                  {KEEPSAKES[k].glyph}
                </span>
              ))}
            </span>
          </span>
        )}
        <span className="rb-stat" data-tip="Coin is spent at the shops. It is gone at run end.">
          <span className="hud-label">COIN</span>
          <b className="coin">{r.coin}</b>
        </span>
        <button
          type="button"
          className="icon-btn rb-small"
          onClick={() => setUi({ settings: true })}
        >
          SETTINGS
        </button>
        <button
          type="button"
          className="icon-btn rb-small"
          onClick={toTitle}
          data-tip="Back to the title. Your run is saved."
        >
          TITLE
        </button>
      </div>
      {deck && (
        <DeckPicker
          title={`Your deck · ${r.deck.length} cards`}
          deck={r.deck}
          onClose={() => setDeck(false)}
        />
      )}
    </>
  );
}

// the whole deck; with onPick it becomes a chooser (remove, upgrade)
export function DeckPicker({
  title,
  deck,
  onPick,
  canPick,
  pickTip,
  onClose,
}: {
  title: string;
  deck: CardSpec[];
  onPick?: (i: number) => void;
  canPick?: (c: CardSpec) => boolean;
  pickTip?: (c: CardSpec) => string;
  onClose: () => void;
}) {
  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-label={title}>
      <div className="deck-box" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div className="run-cards deck-grid">
          {deck.map((c, i) => {
            const ok = !onPick || !canPick || canPick(c);
            return (
              <BattleCard
                key={i}
                card={c}
                disabled={!!onPick && !ok}
                onClick={onPick && ok ? () => onPick(i) : undefined}
                tip={pickTip?.(c)}
              />
            );
          })}
        </div>
        <button type="button" className="btn" onClick={onClose}>
          {onPick ? 'Never mind' : 'Close'}
        </button>
      </div>
    </div>
  );
}

export function RunBackdrop({ tone = 'velvet' }: { tone?: 'velvet' | 'teal' | 'ink' }) {
  const atmos = useStore((s) => s.settings.atmosphere);
  return (
    <>
      <div className={`run-bg ${tone}`} aria-hidden="true" />
      <Vignette strength={0.5} />
      {atmos && <Grain opacity={0.2} />}
    </>
  );
}

export function Price({ n, poor }: { n: number; poor?: boolean }) {
  return <span className={`price ${poor ? 'poor' : ''}`}>{n}</span>;
}
