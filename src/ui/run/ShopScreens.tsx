import { useState } from 'react';
import { ARCANA } from '../../core/content/arcana';
import { BALANCE } from '../../core/content/balance';
import { FUTURE_LINE, fortune } from '../../core/content/fortunes';
import { KEEPSAKES } from '../../core/content/keepsakes';
import { TRADES } from '../../core/content/trades';
import { SUIT_COLORS } from '../../core/cards/playing';
import type { GameState } from '../../core/game';
import { leaveStop } from '../../core/run/map';
import {
  type ShopError,
  buyArcana,
  buyCard,
  buyKeepsake,
  buyTrade,
  drawReading,
  removeCard,
  removePrice,
  sellTrade,
} from '../../core/run/shop';
import { useStore } from '../../state/store';
import { BattleCard } from '../battle/BattleCard';
import { DeckPicker, Price, RunBackdrop, RunBar } from './RunBar';

const NUMERAL: Record<string, string> = {
  m04: 'IV',
  m05: 'V',
  m06: 'VI',
  m11: 'XI',
  m13: 'XIII',
  m15: 'XV',
  m18: 'XVIII',
  m20: 'XX',
  m21: 'XXI',
};

const ERR: Record<ShopError, string> = {
  stop: 'Not here.',
  coin: 'Not enough coin.',
  sold: 'Already sold.',
  full: 'Your Arcana slots are full.',
  none: 'Nothing to buy.',
  swap: 'Pick a Trade to give up.',
};

// buy with feedback: errors flash for a moment
function useShopAct() {
  const act = useStore((s) => s.act);
  const [msg, setMsg] = useState<string | null>(null);
  const run = (fn: (g: GameState) => ShopError | null) => {
    const out: { err: ShopError | null } = { err: null };
    act((g) => {
      out.err = fn(g);
    });
    setMsg(out.err ? ERR[out.err] : null);
  };
  return { run, msg };
}

function ArcanaWare({
  g,
  id,
  price,
  sold,
  onBuy,
}: {
  g: GameState;
  id: string;
  price: number;
  sold: boolean;
  onBuy: () => void;
}) {
  const a = ARCANA[id];
  const full = g.run.arcana.length >= BALANCE.arcana.slots;
  return (
    <div className={`ware ${sold ? 'sold' : ''}`}>
      <button
        type="button"
        className="ware-box"
        style={{ borderTopColor: 'var(--gilt)' }}
        disabled={sold || full || g.run.coin < price}
        onClick={onBuy}
        data-tip={full ? 'Both Arcana slots are full.' : `${a.text} One use.`}
      >
        <img className="tarot" src={`tarot/${id}.jpg`} alt={`${a.name}, 1909 tarot`} />
        <span className="name">
          {a.numeral} {a.name}
        </span>
        <span className="text">{a.text}</span>
      </button>
      {sold ? (
        <span className="hud-label">SOLD</span>
      ) : (
        <Price n={price} poor={g.run.coin < price} />
      )}
    </div>
  );
}

// V Crown (design/Fortune.html)
export function CartomancerScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const { run, msg } = useShopAct();
  const [removing, setRemoving] = useState(false);
  const [swap, setSwap] = useState(false);
  if (g.stop.at !== 'cartomancer') return null;
  const { shop, reading } = g.stop;
  const S = BALANCE.shop;
  const coin = g.run.coin;
  const slotsFull = g.run.trades.length >= BALANCE.trades.slots;

  const past = reading ? fortune(reading.past) : null;
  const present = reading ? fortune(reading.present) : null;

  return (
    <div className="run-screen">
      <RunBackdrop tone="ink" />
      <div className="run-head">
        <div className="run-kicker">V · CROWN</div>
        <h1 className="run-title">The Cartomancer</h1>
        <p className="run-sub">A reading for Jack. Then, her wares.</p>
      </div>
      <RunBar g={g} />
      <div className="stop-body">
        <section
          aria-label="The reading"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <span className="hud-label">THE READING · PAST, PRESENT, FUTURE</span>
          <div className="reading">
            {past && present && reading ? (
              <>
                {[past, present].map((f) => (
                  <div key={f.id} className="fortune">
                    <img
                      className="tarot"
                      src={`tarot/${f.card}.jpg`}
                      alt={`${f.name}, 1909 tarot`}
                    />
                    <span className="hud-label">
                      {f.slot.toUpperCase()} · {f.numeral}
                    </span>
                    <span className="line">{f.line}</span>
                    <span className="effect">{f.effect}</span>
                  </div>
                ))}
                <div className="fortune">
                  <img
                    className="tarot"
                    src={`tarot/${reading.futureCard}.jpg`}
                    alt="The Future card, 1909 tarot"
                  />
                  <span className="hud-label">FUTURE · {NUMERAL[reading.futureCard] ?? ''}</span>
                  <span className="line">{FUTURE_LINE}</span>
                  <span className="effect boss">Boss revealed: II, The High Priestess.</span>
                  {g.run.boss.hint && (
                    <span className="line" style={{ fontSize: 16 }}>
                      {g.run.boss.hint}
                    </span>
                  )}
                </div>
              </>
            ) : (
              [0, 1, 2].map((i) => <div key={i} className="fortune-back" aria-hidden="true" />)
            )}
          </div>
          <div className="stop-actions">
            {!reading ? (
              <button type="button" className="btn btn-primary" onClick={() => run(drawReading)}>
                Turn the cards (free)
              </button>
            ) : (
              <button
                type="button"
                className="btn"
                disabled={coin < S.reshufflePrice}
                onClick={() => run(drawReading)}
              >
                Reshuffle the reading · {S.reshufflePrice}
              </button>
            )}
          </div>
          <span className="stop-note">
            Past and Present shape your next battle. The Future always shows the boss.
          </span>
        </section>

        <section className="wares" aria-label="Her wares">
          <span className="hud-label">HER WARES</span>
          <div className="wares-row run-cards" style={{ justifyContent: 'flex-start' }}>
            {shop.cards.map((it, i) => (
              <div key={i} className={`ware ${it.sold ? 'sold' : ''}`}>
                <BattleCard
                  card={it.item}
                  disabled={it.sold || coin < it.price}
                  onClick={() => run((x) => buyCard(x, i))}
                />
                {it.sold ? (
                  <span className="hud-label">SOLD</span>
                ) : (
                  <Price n={it.price} poor={coin < it.price} />
                )}
              </div>
            ))}
          </div>
          <div className="wares-row">
            {shop.trade && (
              <div className={`ware ${shop.trade.sold ? 'sold' : ''}`}>
                <button
                  type="button"
                  className="ware-box"
                  style={{ borderTopColor: SUIT_COLORS[TRADES[shop.trade.item].suit] }}
                  disabled={shop.trade.sold || coin < shop.trade.price}
                  onClick={() => (slotsFull ? setSwap(true) : run((x) => buyTrade(x)))}
                >
                  <span className="code">{shop.trade.item}</span>
                  <span className="name">{TRADES[shop.trade.item].name}</span>
                  <span className="text">{TRADES[shop.trade.item].text}</span>
                </button>
                {shop.trade.sold ? (
                  <span className="hud-label">SOLD</span>
                ) : (
                  <Price n={shop.trade.price} poor={coin < shop.trade.price} />
                )}
              </div>
            )}
            {shop.keepsake && (
              <div className={`ware ${shop.keepsake.sold ? 'sold' : ''}`}>
                <button
                  type="button"
                  className="ware-box"
                  disabled={shop.keepsake.sold || coin < shop.keepsake.price}
                  onClick={() => run(buyKeepsake)}
                >
                  <span className="keepsake">{KEEPSAKES[shop.keepsake.item].glyph}</span>
                  <span className="name">{KEEPSAKES[shop.keepsake.item].name}</span>
                  <span className="text">Keepsake. {KEEPSAKES[shop.keepsake.item].text}</span>
                </button>
                {shop.keepsake.sold ? (
                  <span className="hud-label">SOLD</span>
                ) : (
                  <Price n={shop.keepsake.price} poor={coin < shop.keepsake.price} />
                )}
              </div>
            )}
            {shop.arcana && (
              <ArcanaWare
                g={g}
                id={shop.arcana.item}
                price={shop.arcana.price}
                sold={shop.arcana.sold}
                onBuy={() => run(buyArcana)}
              />
            )}
          </div>
          {swap && shop.trade && !shop.trade.sold && (
            <div className="trade-swap" role="group" aria-label="Swap a Trade">
              <span className="hud-label">
                ALL 3 SLOTS ARE FULL. TAKE {shop.trade.item} IN PLACE OF:
              </span>
              <div className="action-row">
                {g.run.trades.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className="btn"
                    onClick={() => {
                      run((x) => buyTrade(x, code));
                      setSwap(false);
                    }}
                  >
                    {code} {TRADES[code].name.replace('The ', '')}
                  </button>
                ))}
                <button type="button" className="btn btn-gilt" onClick={() => setSwap(false)}>
                  Keep mine
                </button>
              </div>
            </div>
          )}
          <div className="stop-actions" style={{ marginTop: 'auto' }}>
            <button
              type="button"
              className="btn"
              disabled={shop.removed || coin < (removePrice(g) ?? 0)}
              onClick={() => setRemoving(true)}
            >
              {shop.removed ? 'Card removed' : `Remove a card · ${S.removePrice}`}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => act(leaveStop)}>
              Leave the tent
            </button>
            {msg && <span className="stop-flash">{msg}</span>}
          </div>
          <span className="stop-note">
            Readings are scouting. What she shows comes true this Spread.
          </span>
        </section>
      </div>
      {removing && (
        <DeckPicker
          title={`Remove a card · ${S.removePrice} coin`}
          deck={g.run.deck}
          onPick={(i) => {
            run((x) => removeCard(x, i));
            setRemoving(false);
          }}
          pickTip={() => 'Remove this card from your deck.'}
          onClose={() => setRemoving(false)}
        />
      )}
    </div>
  );
}

// VIII House
export function PawnshopScreen({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const { run, msg } = useShopAct();
  const [removing, setRemoving] = useState(false);
  if (g.stop.at !== 'pawnshop') return null;
  const shop = g.stop.shop;
  const P = BALANCE.pawn;
  return (
    <div className="run-screen">
      <RunBackdrop tone="ink" />
      <div className="run-head">
        <div className="run-kicker">VIII · HOUSE</div>
        <h1 className="run-title">The Pawnshop</h1>
        <p className="run-sub">Everything here belonged to somebody. Some of it still does.</p>
      </div>
      <RunBar g={g} />
      <div className="stop-body" style={{ flexDirection: 'column' }}>
        <div className="wares-row" style={{ gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="hud-label">BUY AN ARCANA</span>
            {shop.arcana ? (
              <ArcanaWare
                g={g}
                id={shop.arcana.item}
                price={shop.arcana.price}
                sold={shop.arcana.sold}
                onBuy={() => run(buyArcana)}
              />
            ) : (
              <span className="stop-note">The case is empty.</span>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="hud-label">SELL A TRADE · {P.sellTrade} COIN · ONE PER VISIT</span>
            <div className="wares-row">
              {g.run.trades.length === 0 && (
                <span className="stop-note">You have no Trades to sell.</span>
              )}
              {g.run.trades.map((code) => (
                <div key={code} className="ware">
                  <button
                    type="button"
                    className="ware-box"
                    style={{ borderTopColor: SUIT_COLORS[TRADES[code].suit] }}
                    disabled={shop.sold}
                    onClick={() => run((x) => sellTrade(x, code))}
                  >
                    <span className="code">{code}</span>
                    <span className="name">{TRADES[code].name}</span>
                    <span className="text">{TRADES[code].text}</span>
                  </button>
                  <span className="price">+{P.sellTrade}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="stop-actions" style={{ marginTop: 'auto' }}>
          <button
            type="button"
            className="btn"
            disabled={shop.removed || g.run.coin < P.removePrice}
            onClick={() => setRemoving(true)}
          >
            {shop.removed ? 'Card removed' : `Remove a card · ${P.removePrice}`}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => act(leaveStop)}>
            Back to the map
          </button>
          {msg && <span className="stop-flash">{msg}</span>}
          {shop.sold && <span className="stop-note">The broker counts your coin twice.</span>}
        </div>
      </div>
      {removing && (
        <DeckPicker
          title={`Remove a card · ${P.removePrice} coin`}
          deck={g.run.deck}
          onPick={(i) => {
            run((x) => removeCard(x, i));
            setRemoving(false);
          }}
          pickTip={() => 'Remove this card from your deck.'}
          onClose={() => setRemoving(false)}
        />
      )}
    </div>
  );
}
