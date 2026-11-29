import { useState } from 'react';
import { INTENTS, type Intent } from '../../core/content/balance';
import { sitterDef } from '../../core/content/sitters';
import { INTENT_WORD, VICE_MOVES } from '../../core/content/tells';
import type { GameEvent, GameState } from '../../core/game';
import { axisView, revealedCount } from '../../core/reads';
import {
  activeFoes,
  canPredict,
  clockmakerCycle,
  isTilted,
  leanAt,
  knownGroupSuit,
  oddsFor,
  setPrediction,
} from '../../core/battle/battle';
import { GROUP_NAMES } from '../../core/battle/pressure';
import type { Battle, Foe } from '../../core/battle/types';
import { intentPolicy } from '../../core/sitters/intent';
import { AXES, POLE_WORDS, ROMAN, VICE_NAMES, typeCode } from '../../core/sitters/profile';
import { SUIT_COLORS, SUIT_NAMES } from '../../core/cards/playing';
import { useStore } from '../../state/store';
import { LockIcon, ShieldIcon } from '../art/Icons';
import { SitterFigure } from '../art/Sitters';
import { useNewEvents } from '../hooks';
import { pct, personalize } from '../text';
import type { Spot } from './layout';
import { handTargetId } from './targets';

interface SeatProps {
  g: GameState;
  b: Battle;
  f: Foe;
  spot: Spot;
  onPick: (id: string) => void;
}

export function SitterArt({ f, spot, onPick }: SeatProps) {
  const def = sitterDef(f.id);
  return (
    <button
      type="button"
      className={`figure ${f.status !== 'active' ? 'gone' : ''}`}
      style={{ left: spot.fig[0], top: spot.fig[1] }}
      onClick={() => onPick(f.id)}
      aria-label={`${def.name}. Open dossier`}
      tabIndex={-1}
    >
      <SitterFigure id={f.id} label={`${def.name}, ${def.look.toLowerCase()}, ${def.prop}`} />
    </button>
  );
}

export function PlaceCard({ g, b, f, spot, onPick }: SeatProps) {
  const ui = useStore((s) => s.ui);
  const def = sitterDef(f.id);
  const d = f.dossier;
  const known = revealedCount(d);
  const group = knownGroupSuit(f);
  const [hit, setHit] = useState(0);
  useNewEvents(g.events, (e) => {
    if (e.type === 'score' && b.lastScore?.targetId === f.id) setHit((x) => x + 1);
  });

  let seal;
  if (isTilted(f)) {
    seal = (
      <span
        className="vice-seal tilted"
        data-tip={`Tilted by ${VICE_NAMES[f.profile.vice]}: ${VICE_MOVES[f.profile.vice].text}`}
      >
        TILTED
      </span>
    );
  } else if (d.viceRevealed) {
    seal = (
      <span
        className="vice-seal known"
        data-tip={`Core Vice ${ROMAN[d.viceRevealed]}: ${VICE_NAMES[d.viceRevealed]}`}
      >
        {ROMAN[d.viceRevealed]}
      </span>
    );
  } else {
    seal = (
      <span
        className="vice-seal unknown"
        data-tip="Core Vice unknown. Vice hints and tilts narrow it down."
      >
        ?
      </span>
    );
  }

  const comp = Math.max(0, f.composure);
  const targetable = !!ui.targeting && f.status === 'active';
  const table = activeFoes(b).length > 1;
  const isTarget = table && b.committed.length > 0 && handTargetId(b, ui) === f.id;

  return (
    <>
      <button
        type="button"
        className={`place ${ui.focus === f.id ? 'focused' : ''} ${targetable ? 'targetable' : ''} ${isTarget ? 'target' : ''} ${f.status !== 'active' ? 'done' : ''}`}
        style={{ left: spot.place[0], top: spot.place[1] }}
        onClick={() => onPick(f.id)}
        onFocus={() => useStore.getState().setUi({ focus: f.id })}
        onPointerEnter={() => useStore.getState().setUi({ hoverFoe: f.id })}
        onPointerLeave={() => useStore.getState().setUi({ hoverFoe: null })}
        aria-label={`${def.name}. Mask ${known} of 4 known. Composure ${comp} of ${f.maxComposure}.${f.guard ? ` Guard ${f.guard}.` : ''}${isTilted(f) ? ' Tilted.' : ''} ${ui.targeting ? 'Cast on this sitter.' : table && b.committed.length ? 'Aim your Hand here.' : 'Open dossier.'}`}
      >
        <span className="place-top">
          <span className="place-name">{def.short}</span>
          <span className="place-badges">
            {isTarget && <span className="target-chip">TARGET</span>}
            {d.viceFromAlmanac && <span className="almanac-tag">FROM ALMANAC</span>}
            {seal}
          </span>
        </span>
        <span className="tiles">
          {AXES.map((a) => {
            const v = axisView(d, a, leanAt(g));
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
                  data-tip={`Leaning ${POLE_WORDS[v.letter]} (${v.letter}). Not confirmed.`}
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
          {group !== null ? (
            <span
              className="group-chip"
              style={{ background: SUIT_COLORS[group] }}
              data-tip={`Hands mostly in ${SUIT_NAMES[group]} resonate with ${def.short}: x1.5 Pressure.`}
            >
              {GROUP_NAMES[group]} · {SUIT_NAMES[group].toUpperCase()}
            </span>
          ) : (
            <span className="tiles-note">MASK {known}/4</span>
          )}
        </span>
        <span key={hit} className={`comp-row ${hit ? 'bar-hit' : ''}`}>
          <span
            className="comp-bar"
            data-tip="Composure. Break it to win. Or Understand them for the better ending."
          >
            <span style={{ width: `${(comp / f.maxComposure) * 100}%` }} />
          </span>
          <span>
            {comp}/{f.maxComposure}
          </span>
          {f.guard > 0 && (
            <span
              className="guard-badge"
              data-tip={`Guard ${f.guard}: absorbs Pressure first.${f.fx.guardIgnore ? ` Your next Hand ignores ${f.fx.guardIgnore} of it.` : ''}`}
            >
              <ShieldIcon />
              {f.guard}
            </span>
          )}
          {f.status === 'broken' && <span className="status-chip broken">BROKEN</span>}
          {f.status === 'understood' && <span className="status-chip understood">UNDERSTOOD</span>}
          {f.status === 'active' && f.read && (
            <span
              className="status-chip read"
              data-tip="Read: calls on them give +2 and the odds use their true mask."
            >
              READ
            </span>
          )}
        </span>
      </button>
      {ui.revealAll && <DevTruth b={b} f={f} spot={spot} />}
    </>
  );
}

function DevTruth({ f, spot }: { b: Battle; f: Foe; spot: Spot }) {
  const last = f.history.at(-1) ?? null;
  const w = intentPolicy(f.profile, {
    last,
    cycleNext: f.cycle[f.cycleIdx % 3],
    hurtLastTurn: f.hurtLastTurn,
    composureFrac: f.composure / f.maxComposure,
    suspicion: f.suspicion,
  });
  return (
    <div className="dev-truth" style={{ left: spot.place[0], top: spot.place[1] - 40 }}>
      {typeCode(f.profile)} {ROMAN[f.profile.vice]} · now{' '}
      {f.viceMove ? 'VICE' : INTENT_WORD[f.intent]} · P{pct(w.press)} G{pct(w.guard)} R
      {pct(w.probe)}
      <br />
      cycle {f.cycle.map((c) => INTENT_WORD[c][1]).join('')} · tell{' '}
      {f.tell ? (f.tell.honest ? 'honest' : 'LIE') : '-'}
    </div>
  );
}

function actOrder(b: Battle, f: Foe): string {
  const order = activeFoes(b).findIndex((x) => x.id === f.id);
  const he = sitterDef(f.id).pronoun === 'he' ? 'HE' : 'SHE';
  if (activeFoes(b).length <= 1) return 'AFTER YOU';
  return order === 0 ? `${he} ACTS FIRST` : `${he} ACTS SECOND`;
}

export function CallWidget({ g, b, f, spot }: SeatProps) {
  const act = useStore((s) => s.act);
  const def = sitterDef(f.id);
  const odds = oddsFor(g, f.id);
  const predicted = b.predictions[f.id];
  const resolved = f.dossier.calls.filter((c) => c.turn === b.turn).at(-1);
  const can = canPredict(b, f);

  let right: React.ReactNode = actOrder(b, f);
  let rightCls = '';
  if (f.status !== 'active') right = f.status === 'broken' ? 'BROKEN' : 'UNDERSTOOD';
  else if (f.viceMove) {
    right = 'TILTED';
    rightCls = 'risk';
  } else if (clockmakerCycle(g, f) && !f.intentSeen) {
    right = (
      <span
        className="cycle-hint"
        data-tip="INTJ The Clockmaker: you've seen this J cycle twice. This is its next step."
      >
        CYCLE: {INTENT_WORD[f.cycle[f.cycleIdx % 3]]}
      </span>
    );
  } else if (f.intentSeen) {
    right =
      `${INTENT_WORD[f.intent]} ${f.intent === 'press' ? f.pressValue : f.intent === 'guard' ? f.guardValue : ''}`.trim();
    rightCls = 'live';
  }

  const gated = can && !odds;
  const best = odds ? INTENTS.reduce((a, x) => (odds[x] > odds[a] ? x : a)) : null;
  const pick = (i: Intent) =>
    act((gg) => setPrediction(gg, f.id, gg.battle!.predictions[f.id] === i ? null : i));

  let body;
  if (f.status !== 'active') {
    body = (
      <div className="cw-status">
        {f.status === 'broken'
          ? 'SHE LEFT THE TABLE'.replace('SHE', def.pronoun === 'he' ? 'HE' : 'SHE')
          : 'AT PEACE'}
      </div>
    );
  } else if (f.viceMove) {
    const mv = VICE_MOVES[f.profile.vice];
    body = (
      <div className="cw-status tilt" data-tip="Vice moves can't be predicted, only provoked.">
        {mv.name.toUpperCase()}: {mv.text.toUpperCase()}
      </div>
    );
  } else {
    body = (
      <div className="pills">
        {INTENTS.map((i) => {
          let cls = '';
          if (resolved && resolved.predicted === i) cls = resolved.right ? 'right' : 'wrong';
          else if (predicted === i) cls = 'picked';
          else if (best === i) cls = 'likely';
          const value =
            resolved && resolved.predicted === i
              ? resolved.right
                ? `+${resolved.delta}`
                : `${resolved.delta || 'MISS'}`
              : odds
                ? pct(odds[i])
                : '?';
          return (
            <button
              key={i}
              type="button"
              className={`pill ${cls}`}
              disabled={!can}
              aria-pressed={predicted === i}
              aria-label={`Predict ${def.short} will ${INTENT_WORD[i]}${odds ? `, ${pct(odds[i])} likely` : ''}`}
              data-tip={
                i === 'press'
                  ? 'PRESS: they Strain you. Called right: Strain halved.'
                  : i === 'guard'
                    ? 'GUARD: they gain Guard. Called right: your next Hand ignores it.'
                    : 'PROBE: they read you. Called right: they get nothing and you see their next move.'
              }
              onClick={() => pick(i)}
            >
              <span className="pl">{INTENT_WORD[i]}</span>
              <span className="pv">{value}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className="call-widget"
      style={{ left: spot.widget[0], top: spot.widget[1] }}
      role="group"
      aria-label={`Your call on ${def.short}`}
    >
      <div className="cw-head">
        {gated ? (
          <span
            className="cw-gate"
            data-tip="Know 2 of their letters (or Read them) to see the odds. You can still call blind."
          >
            <LockIcon /> Read more to see odds
          </span>
        ) : (
          <span>YOUR CALL</span>
        )}
        <span className={rightCls}>{right}</span>
      </div>
      {body}
    </div>
  );
}

const KIND: Record<string, { text: string; cls: string }> = {
  intent: { text: 'TELL', cls: '' },
  silent: { text: 'TELL', cls: '' },
  trait: { text: 'TRAIT', cls: 'trait' },
  vice: { text: 'VICE HINT', cls: 'vice' },
  tilt: { text: 'TILTED', cls: 'tilt' },
};

export function Tells({ g, f, spot }: Omit<SeatProps, 'onPick' | 'b'>) {
  let turnStart = 0;
  for (const e of g.events) if (e.type === 'turn') turnStart = e.id;
  const mine = g.events.filter(
    (e): e is Extract<GameEvent, { type: 'tell' }> =>
      e.id >= turnStart && e.type === 'tell' && e.foeId === f.id,
  );
  if (!mine.length || f.status !== 'active') return null;
  // keep the latest intent tell first, then up to two others
  const intent = [...mine]
    .reverse()
    .find((e) => e.kind === 'intent' || e.kind === 'silent' || e.kind === 'tilt');
  const rest = mine.filter((e) => e !== intent).slice(-2);
  const shown = [intent, ...rest].filter(Boolean) as Extract<GameEvent, { type: 'tell' }>[];
  return (
    <div
      className="tell-stack"
      style={{ left: spot.tell[0], top: spot.tell[1] }}
      aria-live="polite"
    >
      {shown.map((e) => {
        const k = KIND[e.kind] ?? KIND.intent;
        const notary = g.run.trades.includes('ISTJ');
        return (
          <div key={e.id} className="tell">
            <span className={`tell-kind ${k.cls}`}>{k.text}</span>
            <span className="tell-line">{personalize(e.line, f.id)}</span>
            <span className="tell-note">
              {e.note}
              {notary && e.honest !== undefined && (
                <span
                  className={`tell-truth ${e.honest ? 'honest' : 'false'}`}
                  data-tip="ISTJ The Notary marks every tell."
                >
                  {e.honest ? 'HONEST' : 'FALSE'}
                </span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
