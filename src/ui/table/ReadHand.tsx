import { READ_CARDS } from '../../core/content/cards';
import type { TableState } from '../../core/table/session';
import { useStore } from '../../state/store';
import { ReadIcon } from '../art/Icons';
import { fanPositions } from './layout';

export function ReadHand({ t, onPlay }: { t: TableState; onPlay: (index: number) => void }) {
  const ui = useStore((s) => s.ui);
  const pos = fanPositions(t.readHand.length);
  const canPlay = t.phase === 'callit';
  return (
    <>
      <div className="nerve" data-tip="Nerve pays for Read cards. You get 3 each hand.">
        <span className="hud-label">Nerve</span>
        <svg
          role="img"
          aria-label={`Nerve ${t.nerve} of ${Math.max(3, t.nerve)}`}
          width={22 * Math.max(3, t.nerve)}
          height="18"
        >
          {Array.from({ length: Math.max(3, t.nerve) }, (_, i) =>
            i < t.nerve ? (
              <circle key={i} cx={9 + i * 22} cy="9" r="7" fill="#C9A24E" />
            ) : (
              <circle
                key={i}
                cx={9 + i * 22}
                cy="9"
                r="6.5"
                fill="none"
                stroke="#C9A24E"
                strokeWidth="1.5"
              />
            ),
          )}
        </svg>
      </div>
      <div className="deck-count" data-tip="Cards left in your draw pile and discard.">
        DECK {t.drawPile.length} · USED {t.discard.length}
      </div>
      {t.readHand.map((id, i) => {
        const def = READ_CARDS[id];
        const p = pos[i];
        const armed = ui.targeting?.cardIndex === i;
        const afford = def.cost <= t.nerve;
        return (
          <button
            key={`${id}-${i}`}
            type="button"
            className={`read-card ${def.kind === 'trick' ? 'trick' : ''} ${armed ? 'armed' : ''}`}
            style={{
              left: p.x,
              top: armed ? p.y - 30 : p.y,
              transform: `rotate(${armed ? 0 : p.rot}deg)`,
            }}
            disabled={!canPlay || !afford}
            onClick={() => onPlay(i)}
            data-tip={`${def.name} (${def.cost} Nerve). ${def.text}${!afford ? ' Not enough Nerve.' : ''}`}
            aria-label={`${def.name}, costs ${def.cost} Nerve. ${def.text}`}
          >
            <span className="rc-top">
              <span className="rc-cost">{def.cost}</span>
              <span className="rc-name">{def.name.replace(' Statement', '')}</span>
            </span>
            <span className="rc-art">
              <ReadIcon icon={def.icon} />
            </span>
            <span className="rc-kind">{def.kind === 'trick' ? 'TRICK' : 'READ'}</span>
            <span className="rc-text">{def.text}</span>
          </button>
        );
      })}
    </>
  );
}
