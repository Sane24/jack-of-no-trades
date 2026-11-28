import { sitterDef } from '../../core/content/sitters';
import { axisView, revealedCount } from '../../core/reads';
import { canAct } from '../../core/table/engine';
import type { Choice } from '../../core/sitters/policy';
import { AXES, POLE_WORDS, ROMAN, VICE_NAMES, typeCode } from '../../core/sitters/profile';
import {
  type SitterState,
  type TableState,
  isTilted,
  oddsFor,
  setPrediction,
  sitterProbs,
} from '../../core/table/session';
import type { GameEvent, GameState } from '../../core/game';
import { useStore } from '../../state/store';
import { PlayingCard } from '../art/Cards';
import { LockIcon } from '../art/Icons';
import { SitterFigure } from '../art/Sitters';
import { STREET_LABEL, actionWord, fmt, pct, personalize } from '../text';
import type { Spot } from './layout';

interface SeatProps {
  g: GameState;
  t: TableState;
  s: SitterState;
  spot: Spot;
  onPick: (id: string) => void;
}

export function SitterArt({ t, s, spot, onPick }: SeatProps) {
  const def = sitterDef(s.id);
  const seat = t.hand?.seats[s.seat];
  const gone = !!seat?.out;
  return (
    <button
      type="button"
      className="figure"
      style={{ left: spot.fig[0], top: spot.fig[1] }}
      onClick={() => onPick(s.id)}
      aria-label={`${def.name}. Open dossier`}
      tabIndex={-1}
    >
      <SitterFigure
        id={s.id}
        label={`${def.name}, ${def.look.toLowerCase()}, ${def.prop}`}
        dim={gone || seat?.folded}
      />
    </button>
  );
}

export function PlaceCard({ g, t, s, spot, onPick }: SeatProps) {
  const ui = useStore((st) => st.ui);
  const def = sitterDef(s.id);
  const d = s.dossier;
  const seat = t.hand?.seats[s.seat];
  const gone = !!seat?.out;
  const tilted = isTilted(t, s);
  const known = revealedCount(d);
  const focused = ui.focus === s.id;
  const targetable = !!ui.targeting && !gone;

  let seal;
  if (tilted) {
    seal = (
      <span
        className="vice-seal tilted"
        data-tip={`Tilted: ${VICE_NAMES[s.profile.vice]} has taken over.`}
      >
        TILTED
      </span>
    );
  } else if (d.viceRevealed) {
    seal = (
      <span
        className="vice-seal known"
        data-tip={`Vice ${ROMAN[d.viceRevealed]}: ${VICE_NAMES[d.viceRevealed]}`}
      >
        {ROMAN[d.viceRevealed]}
      </span>
    );
  } else {
    seal = (
      <span className="vice-seal unknown" data-tip="Vice unknown. Tells and tilts narrow it down.">
        ?
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        className={`place ${focused ? 'focused' : ''} ${targetable ? 'targetable' : ''} ${gone ? 'out' : ''}`}
        style={{ left: spot.place[0], top: spot.place[1] }}
        onClick={() => onPick(s.id)}
        onFocus={() => useStore.getState().setUi({ focus: s.id })}
        onPointerEnter={() => useStore.getState().setUi({ hoverSitter: s.id })}
        onPointerLeave={() => useStore.getState().setUi({ hoverSitter: null })}
        aria-label={`${def.name}. ${known} of 4 letters read.${tilted ? ' Tilted.' : ''} ${ui.targeting ? 'Play card on this sitter.' : 'Open dossier.'}`}
      >
        <span className="place-top">
          <span className="place-name">{def.short}</span>
          {seal}
        </span>
        <span className="tiles">
          {AXES.map((a) => {
            const v = axisView(d, a);
            if (v.state === 'revealed')
              return (
                <span
                  key={a}
                  className="tile revealed"
                  data-tip={`Revealed: ${POLE_WORDS[v.letter]} (${v.letter})`}
                >
                  {v.letter}
                </span>
              );
            if (v.state === 'leaning')
              return (
                <span
                  key={a}
                  className="tile leaning"
                  data-tip={`Leaning ${POLE_WORDS[v.letter]} (${v.letter}), not confirmed`}
                >
                  {v.letter}
                </span>
              );
            return (
              <span key={a} className="tile unknown" data-tip="Unknown letter">
                ?
              </span>
            );
          })}
          <span className="tiles-note">READ {known}/4</span>
        </span>
      </button>
      <SeatStrip t={t} s={s} spot={spot} />
      {ui.revealAll && <DevTruth g={g} t={t} s={s} spot={spot} />}
    </>
  );
}

function SeatStrip({ t, s, spot }: { t: TableState; s: SitterState; spot: Spot }) {
  const h = t.hand;
  const seat = h?.seats[s.seat];
  if (!h || !seat) return null;
  const last = [...h.actions].reverse().find((a) => a.seat === s.seat && a.street === h.street);
  let act = '';
  let cls = '';
  if (seat.out) act = 'LEFT THE TABLE';
  else if (seat.folded) {
    act = 'FOLDED';
    cls = 'fold';
  } else if (last) {
    act = actionWord(last.kind, last.to, last.allIn);
    cls = last.kind === 'bet' || last.kind === 'raise' ? 'raise' : '';
  } else if (seat.bet > 0) act = `BLIND ${fmt(seat.bet)}`;
  return (
    <div className="place-strip" style={{ left: spot.place[0], top: spot.place[1] + 82 }}>
      <span className={`act ${cls}`}>{act}</span>
      <span data-tip="Chips in front of them">{seat.out ? '' : fmt(seat.stack)}</span>
    </div>
  );
}

function DevTruth({ g, t, s, spot }: { g: GameState; t: TableState; s: SitterState; spot: Spot }) {
  const live = t.hand && canAct(t.hand.seats[s.seat]);
  let odds = '';
  if (live && t.hand && t.phase !== 'over') {
    try {
      const p = sitterProbs(structuredClone(g), s);
      odds = ` f${pct(p.fold)} c${pct(p.call)} r${pct(p.raise)}`;
    } catch {
      odds = '';
    }
  }
  return (
    <div className="dev-truth" style={{ left: spot.place[0], top: spot.place[1] - 22 }}>
      {typeCode(s.profile)} {ROMAN[s.profile.vice]}{' '}
      {s.strength ? `${s.strength.bucket} ${s.strength.equity.toFixed(2)}` : ''}
      {odds}
    </div>
  );
}

const PILLS: { key: Choice; label: string }[] = [
  { key: 'fold', label: 'FOLD' },
  { key: 'call', label: 'CALL' },
  { key: 'raise', label: 'RAISE' },
];

export function CallWidget({ g, t, s, spot }: SeatProps) {
  const act = useStore((st) => st.act);
  const h = t.hand;
  if (!h) return null;
  const seat = h.seats[s.seat];
  const def = sitterDef(s.id);
  const odds = oddsFor(g, s.id);
  const predicted = t.predictions[s.id];
  const callLog = s.dossier.calls
    .filter((c) => c.hand === t.handNo && c.street === h.street)
    .at(-1);
  const toAct = (t.phase === 'betting' || t.phase === 'jack') && h.toAct === s.seat;

  const gated = t.phase === 'callit' && odds.canPredict && !odds.probs;
  let right = STREET_LABEL[h.street];
  if (seat.out) right = 'GONE';
  else if (seat.folded) right = 'FOLDED';
  else if (seat.allIn) right = 'ALL-IN';
  else if (toAct) right = 'TO ACT';
  else if (callLog) right = callLog.right ? 'RIGHT' : 'WRONG';

  const setPick = (c: Choice) =>
    act((gg) => setPrediction(gg, s.id, gg.table!.predictions[s.id] === c ? null : c));

  const row =
    (t.phase === 'handover' || t.phase === 'over') && t.summary
      ? t.summary.rows.find((r) => r.seat === s.seat)
      : null;
  let body;
  if (row && !predicted) {
    body = (
      <div className="cw-status">
        {row.won > 0 ? `WON ${fmt(row.won)}` : row.folded ? 'FOLDED' : 'LOST THE HAND'}
      </div>
    );
  } else if (seat.out || seat.folded || seat.allIn) {
    body = (
      <div className="cw-status">
        {seat.out ? 'NO LONGER PLAYING' : seat.folded ? 'OUT THIS HAND' : 'NO MORE ACTIONS'}
      </div>
    );
  } else if (t.phase === 'callit' && odds.canPredict) {
    const p = odds.probs;
    const best = p
      ? (['fold', 'call', 'raise'] as Choice[]).reduce((a, b) => (p[b] > p[a] ? b : a))
      : null;
    body = (
      <div className="pills">
        {PILLS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`pill ${predicted === key ? 'picked' : best === key ? 'likely' : ''}`}
            aria-pressed={predicted === key}
            aria-label={`Predict ${def.short} will ${label.toLowerCase()}${p ? `, ${pct(p[key])} likely` : ''}`}
            data-tip={
              key === 'fold'
                ? 'They fold.'
                : key === 'call'
                  ? 'They check or call.'
                  : 'They bet, raise or go all-in.'
            }
            onClick={() => setPick(key)}
          >
            <span className="pl">{label}</span>
            <span className="pv">{p ? pct(p[key]) : predicted === key ? 'PICKED' : '?'}</span>
          </button>
        ))}
      </div>
    );
  } else if (predicted) {
    const done = callLog && callLog.predicted === predicted;
    body = (
      <div className="pills">
        {PILLS.map(({ key, label }) => {
          let cls = '';
          if (key === predicted) cls = done ? (callLog.right ? 'right' : 'wrong') : 'picked';
          return (
            <span key={key} className={`pill ${cls}`} aria-hidden={key !== predicted}>
              <span className="pl">{label}</span>
              <span className="pv">
                {key === predicted
                  ? done
                    ? callLog.right
                      ? '+' + callLog.delta
                      : callLog.delta < 0
                        ? String(callLog.delta)
                        : 'MISS'
                    : 'CALLED'
                  : ''}
              </span>
            </span>
          );
        })}
      </div>
    );
  } else {
    body = (
      <div className="cw-status">{t.phase === 'callit' ? 'ALREADY ACTED' : 'NO CALL MADE'}</div>
    );
  }

  return (
    <div
      className={`call-widget ${t.phase === 'callit' ? 'active' : ''}`}
      style={{ left: spot.widget[0], top: spot.widget[1] }}
      role="group"
      aria-label={`Your call on ${def.short}`}
    >
      <div className="cw-head">
        {gated ? (
          <span
            className="cw-gate"
            data-tip="Read 2 of their letters to see the odds. You can still call blind."
          >
            <LockIcon /> Read more to see odds
          </span>
        ) : (
          <span>YOUR CALL</span>
        )}
        <span className={toAct ? 'live' : ''}>{right}</span>
      </div>
      {body}
    </div>
  );
}

const KIND_LABEL: Record<string, { text: string; cls: string }> = {
  trait: { text: 'TELL', cls: '' },
  signature: { text: 'SIGNATURE TELL', cls: 'sig' },
  vice: { text: 'VICE HINT', cls: 'vice' },
  quiet: { text: 'TELL', cls: '' },
  silent: { text: 'SILENCE', cls: 'tilt' },
  tilt: { text: 'TILTED', cls: 'tilt' },
};

export function Tells({ g, t, s, spot }: Omit<SeatProps, 'onPick'>) {
  // tells from the current street (or the last street after the hand ends)
  let lastStreet = 0;
  for (const e of g.events) if (e.type === 'street' || e.type === 'deal') lastStreet = e.id;
  const mine = g.events.filter(
    (e): e is Extract<GameEvent, { type: 'tell' } | { type: 'tilt' }> =>
      e.id >= lastStreet && (e.type === 'tell' || e.type === 'tilt') && e.sitterId === s.id,
  );
  const shown = mine.slice(-2);
  if (!shown.length || !t.hand) return null;
  return (
    <div
      className="tell-stack"
      style={{ left: spot.tell.x, top: spot.tell.y, width: spot.tell.w }}
      aria-live="polite"
    >
      {shown.map((e) => {
        if (e.type === 'tilt') {
          return (
            <div key={e.id} className="tell">
              <span className="tell-kind tilt">TILTED</span>
              <span className="tell-line">{sitterDef(s.id).short} is on tilt</span>
              <span className="tell-note">their Vice is driving now</span>
            </div>
          );
        }
        const k = KIND_LABEL[e.kind] ?? KIND_LABEL.trait;
        const line = e.kind === 'quiet' ? e.line : personalize(e.line, s.id);
        return (
          <div key={e.id} className="tell">
            <span className={`tell-kind ${k.cls}`}>{k.text}</span>
            <span className="tell-line">{line}</span>
            <span className="tell-note">{e.note}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ShowdownCards({ t, s, spot }: { t: TableState; s: SitterState; spot: Spot }) {
  const sum = t.summary;
  if (t.phase !== 'handover' && t.phase !== 'over') return null;
  if (!sum || !sum.showdown) return null;
  const row = sum.rows.find((r) => r.seat === s.seat);
  if (!row || row.folded) return null;
  return (
    <>
      <div className="sd-cards" style={{ left: spot.sd[0], top: spot.sd[1] }}>
        {row.hole.map((c) => (
          <PlayingCard key={c} card={c} width={52} className="deal-in" highlight={row.won > 0} />
        ))}
      </div>
      <div
        className={`sd-name ${row.won > 0 ? 'won' : ''}`}
        style={{ left: spot.sd[0] - 86, top: spot.sd[1] - 20 }}
      >
        {row.handName}
        {row.won > 0 ? ` · +${fmt(row.won)}` : ''}
      </div>
    </>
  );
}
