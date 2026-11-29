import { ARCANA } from '../../core/content/arcana';
import { CARD_DEFS } from '../../core/content/cards';
import { KEEPSAKES } from '../../core/content/keepsakes';
import { TRADES } from '../../core/content/trades';
import { rankLabel, SUIT_COLORS, SUIT_NAMES } from '../../core/cards/playing';
import { activeFoes, playArcana } from '../../core/battle/battle';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { swapTrade } from '../../core/run/rewards';
import { useStore } from '../../state/store';
import { fanPositions, spotFor } from './layout';
import { handTargetId } from './targets';

// dashed arcs: a card waiting for a sitter (teal), and where the Hand will land at a table (gilt)
export function Aims({ b }: { b: Battle }) {
  const ui = useStore((s) => s.ui);
  const n = b.foes.length;
  const center = (id: string) => {
    const f = b.foes.find((x) => x.id === id)!;
    const s = spotFor(f.seat, n);
    return [s.place[0] + 140, s.place[1] + 44] as const;
  };
  const arcs: { d: string; color: string; key: string }[] = [];
  if (ui.targeting) {
    const hand = b.piles.hand.filter((c) => !b.committed.includes(c.uid));
    const i = hand.findIndex((c) => c.uid === ui.targeting!.uid);
    const target = ui.hoverFoe ?? ui.focus;
    const pos = fanPositions(hand.length)[i];
    if (pos && target && b.foes.some((f) => f.id === target && f.status === 'active')) {
      const [x2, y2] = center(target);
      const x1 = pos.x + 62;
      const y1 = pos.y - 20;
      arcs.push({
        key: 'card',
        color: '#63D2BE',
        d: `M${x1} ${y1} C ${x1} ${y1 - 160}, ${x2} ${y2 + 120}, ${x2} ${y2 + 48}`,
      });
    }
  }
  if (b.committed.length && activeFoes(b).length > 1 && b.phase === 'player') {
    const target = handTargetId(b, ui);
    if (target) {
      const [x2, y2] = center(target);
      const x1 = 800;
      const y1 = 540;
      arcs.push({
        key: 'hand',
        color: '#EBD493',
        d: `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${x2} ${y2 + 90}, ${x2} ${y2 + 48}`,
      });
    }
  }
  if (!arcs.length) return null;
  return (
    <svg className="aim" width="1600" height="900" viewBox="0 0 1600 900" aria-hidden="true">
      <defs>
        {arcs.map((a) => (
          <marker
            key={a.key}
            id={`aim-${a.key}`}
            orient="auto"
            markerWidth="6"
            markerHeight="6"
            refX="3"
            refY="3"
            overflow="visible"
          >
            <path d="M0 0 L6 3 L0 6 Z" fill={a.color} />
          </marker>
        ))}
      </defs>
      {arcs.map((a) => (
        <path
          key={a.key}
          d={a.d}
          fill="none"
          stroke={a.color}
          strokeWidth="2.5"
          strokeDasharray="8 8"
          markerEnd={`url(#aim-${a.key})`}
        />
      ))}
    </svg>
  );
}

export function ArcanaPopover({ b }: { b: Battle }) {
  const ui = useStore((s) => s.ui);
  const act = useStore((s) => s.act);
  const setUi = useStore((s) => s.setUi);
  const id = ui.arcanaOpen;
  if (!id) return null;
  const a = ARCANA[id];
  const usable = a.when === 'turn' && b.phase === 'player';
  const blocked = id === 'm12' && (b.turnFx.handPlayed || b.turnFx.castCount > 0);
  const use = () => {
    if (id === 'm01') {
      setUi({ arcanaOpen: null, magician: { uid: null } });
      return;
    }
    act((g) => void playArcana(g, id));
    setUi({ arcanaOpen: null });
  };
  return (
    <div
      className="overlay"
      onClick={() => setUi({ arcanaOpen: null })}
      role="dialog"
      aria-label={a.name}
    >
      <div className="arcana-pop" onClick={(e) => e.stopPropagation()}>
        <img src={`tarot/${id}.jpg`} alt={`${a.name}, 1909 tarot`} />
        <div className="arcana-body">
          <span className="hud-label">ARCANA {a.numeral} · ONE USE</span>
          <h3>{a.name}</h3>
          <p>{a.text}</p>
          {a.when === 'liar' && (
            <p className="arcana-hint">
              Use it from the Liar call, when a sitter challenges your claim.
            </p>
          )}
          {blocked && (
            <p className="arcana-hint">Only before you cast or play anything this turn.</p>
          )}
          <div className="action-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!usable || blocked}
              onClick={use}
            >
              {id === 'm01' ? 'Pick a card' : 'Use it'}
            </button>
            <button type="button" className="btn" onClick={() => setUi({ arcanaOpen: null })}>
              Keep it
            </button>
          </div>
          <span className="arcana-credit">
            Tarot art by Pamela Colman Smith, 1909, public domain.
          </span>
        </div>
      </div>
    </div>
  );
}

// The Magician: after a card is picked from the hand, choose its new rank
export function MagicianPicker({ b }: { b: Battle }) {
  const ui = useStore((s) => s.ui);
  const act = useStore((s) => s.act);
  const setUi = useStore((s) => s.setUi);
  if (!ui.magician) return null;
  const c = ui.magician.uid !== null ? b.piles.hand.find((x) => x.uid === ui.magician!.uid) : null;
  return (
    <div className="magician" role="dialog" aria-label="The Magician">
      <span className="hud-label">THE MAGICIAN</span>
      {!c ? (
        <p>Click a card in your hand to change its rank.</p>
      ) : (
        <>
          <p>
            {CARD_DEFS[c.def].name}, {rankLabel(c.rank)} of {SUIT_NAMES[c.suit]}. Make it:
          </p>
          <div className="rank-row">
            {Array.from({ length: 13 }, (_, i) => i + 2).map((r) => (
              <button
                key={r}
                type="button"
                className={`size-chip ${r === c.rank ? 'on' : ''}`}
                style={{ color: SUIT_COLORS[c.suit] }}
                onClick={() => {
                  act((g) => void playArcana(g, 'm01', { uid: c.uid, rank: r }));
                  setUi({ magician: null });
                }}
              >
                {rankLabel(r)}
              </button>
            ))}
          </div>
        </>
      )}
      <button type="button" className="btn" onClick={() => setUi({ magician: null })}>
        Never mind
      </button>
    </div>
  );
}

export function KeepsakeRow({ g }: { g: GameState }) {
  const b = g.battle;
  if (!g.run.keepsakes.length) return null;
  return (
    <div className="keepsakes" aria-label="Keepsakes">
      {g.run.keepsakes.map((k) => {
        const def = KEEPSAKES[k];
        const spent = (k === 'veil' && b?.once.veil) || (k === 'monocle' && b?.once.monocle);
        return (
          <span
            key={k}
            className={`keepsake ${spent ? 'spent' : ''}`}
            data-tip={`${def.name}: ${def.text}${spent ? ' (used this battle)' : ''}`}
            aria-label={def.name}
          >
            {def.glyph}
          </span>
        );
      })}
    </div>
  );
}

// all three slots full: pick one to give up, or keep the ones you have
export function TradeSwap({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const r = g.reward;
  if (!r?.tradePending || !r.trade) return null;
  const incoming = TRADES[r.trade];
  return (
    <div className="trade-swap" role="group" aria-label="Swap a Trade">
      <span className="hud-label">
        ALL 3 SLOTS ARE FULL. TAKE {incoming.code} {incoming.name.toUpperCase()} IN PLACE OF:
      </span>
      <div className="action-row">
        {g.run.trades.map((code) => (
          <button
            key={code}
            type="button"
            className="btn"
            onClick={() => act((x) => swapTrade(x, code))}
            data-tip={TRADES[code].text}
          >
            {code} {TRADES[code].name.replace('The ', '')}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-gilt"
          onClick={() => act((x) => swapTrade(x, null))}
        >
          Keep mine
        </button>
      </div>
    </div>
  );
}
