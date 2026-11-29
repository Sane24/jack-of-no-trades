import { useEffect, useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { sitterDef } from '../../core/content/sitters';
import { INTENT_WORD, VICE_MOVES, VICE_TRIGGERS } from '../../core/content/tells';
import { TRADES } from '../../core/content/trades';
import { axisView, net, revealedCount, viceOdds, type LockGuess } from '../../core/reads';
import { clockmakerCycle, leanAt, lockRead } from '../../core/battle/battle';
import type { GameState } from '../../core/game';
import type { Battle, Foe } from '../../core/battle/types';
import {
  AXES,
  type Axis,
  type Letter,
  POLES,
  POLE_WORDS,
  ROMAN,
  VICE_NAMES,
  typeCode,
} from '../../core/sitters/profile';
import { useStore } from '../../state/store';
import { LockIcon, Tick } from '../art/Icons';
import { SitterFigure } from '../art/Sitters';
import { personalize } from '../text';
import './dossier.css';

function Meter({
  axis,
  n,
  state,
}: {
  axis: Axis;
  n: number;
  state: 'revealed' | 'leaning' | 'unknown';
}) {
  const [a, b] = POLES[axis];
  const clamped = Math.max(-4, Math.min(4, n));
  let x = 100 - clamped * 18;
  if (state === 'revealed') x = n > 0 ? 28 : 172;
  const label =
    state === 'revealed'
      ? `Revealed: ${POLE_WORDS[n > 0 ? a : b]}`
      : n === 0
        ? `No evidence yet on ${POLE_WORDS[a]} or ${POLE_WORDS[b]}`
        : `Evidence leans toward ${POLE_WORDS[n > 0 ? a : b]} by ${Math.abs(n)}`;
  const empty = n === 0 && state !== 'revealed';
  return (
    <svg
      role="img"
      aria-label={label}
      width="100%"
      height="22"
      viewBox="0 0 200 22"
      preserveAspectRatio="none"
    >
      <path
        d="M0 11 H200"
        stroke="#8A7C62"
        strokeWidth="2"
        strokeDasharray={empty ? '3 4' : undefined}
      />
      <path d="M100 4 V18" stroke="#8A7C62" strokeWidth="1" />
      {empty ? (
        <circle cx="100" cy="11" r="5" fill="none" stroke="#5A564F" strokeWidth="1.5" />
      ) : (
        <>
          <path
            d={`M100 11 H${x}`}
            stroke={state === 'unknown' ? '#5A564F' : '#1E1714'}
            strokeWidth="4"
            strokeDasharray={state === 'unknown' ? '4 3' : undefined}
          />
          <path
            d={`M${x} 3 L${x + 8} 11 L${x} 19 L${x - 8} 11 Z`}
            fill={state === 'revealed' ? '#1E1714' : state === 'leaning' ? '#1f7f70' : 'none'}
            stroke="#1E1714"
            strokeWidth="2"
          />
        </>
      )}
    </svg>
  );
}

const PTS: [number, number][] = [
  [0, 0],
  [176.1, 42.2],
  [208.6, 98.5],
  [197.3, 162.5],
  [147.5, 204.3],
  [82.5, 204.3],
  [32.7, 162.5],
  [21.4, 98.5],
  [53.9, 42.2],
  [115, 20],
];
const LABELS: [number, number][] = [
  [0, 0],
  [190, 26],
  [234, 104],
  [221, 182],
  [158, 230],
  [72, 230],
  [10, 182],
  [-2, 104],
  [40, 26],
  [115, 2],
];

function Enneagram({ odds, revealed }: { odds: number[]; revealed: number }) {
  const ranked = Array.from({ length: 9 }, (_, i) => i + 1).sort((x, y) => odds[y] - odds[x]);
  const top = ranked[0];
  const vals = ranked.map((v) => odds[v]).filter((v) => v > 0);
  const flat = !revealed && Math.max(...vals) - Math.min(...vals) < 1e-6;
  const likely = new Set(flat ? [] : ranked.filter((v) => odds[v] >= odds[top] * 0.6).slice(0, 3));
  const label = revealed
    ? `Enneagram figure. ${ROMAN[revealed]}, ${VICE_NAMES[revealed]}, is the confirmed core.`
    : flat
      ? 'Enneagram figure. No evidence on their core yet.'
      : `Enneagram figure. Likely core: ${ROMAN[top]}, ${VICE_NAMES[top]}.`;
  return (
    <svg role="img" aria-label={label} width="250" height="250" viewBox="-12 -12 254 254">
      <circle cx="115" cy="115" r="95" fill="none" stroke="#8A7C62" strokeWidth="1.5" />
      <path d="M197.3 162.5 L32.7 162.5 L115 20 Z" fill="none" stroke="#8A7C62" strokeWidth="1.2" />
      <path
        d="M176.1 42.2 L147.5 204.3 L208.6 98.5 L53.9 42.2 L82.5 204.3 L21.4 98.5 Z"
        fill="none"
        stroke="#8A7C62"
        strokeWidth="1.2"
      />
      {PTS.slice(1).map(([x, y], i) => {
        const v = i + 1;
        const on = revealed === v || (!revealed && !flat && v === top);
        const out = odds[v] === 0;
        return (
          <circle
            key={v}
            cx={x}
            cy={y}
            r={on ? 7 : 5}
            fill={on ? '#9E2A2B' : out ? '#cdbd99' : '#E6D8B8'}
            stroke={on ? 'none' : '#1E1714'}
            strokeWidth="1.5"
          />
        );
      })}
      {[...likely].map((v) => (
        <circle
          key={`r${v}`}
          cx={PTS[v][0]}
          cy={PTS[v][1]}
          r={v === top ? 15 : 13}
          fill="none"
          stroke="#9E2A2B"
          strokeWidth={v === top ? 2 : 1.5}
          strokeDasharray={v === top ? undefined : '3 3'}
        />
      ))}
      <g
        fontFamily="Cormorant SC, Georgia, serif"
        fontSize="15"
        fontWeight="700"
        fill="#2b221d"
        textAnchor="middle"
      >
        {LABELS.slice(1).map(([x, y], i) => (
          <text key={i} x={x} y={y}>
            {ROMAN[i + 1]}
          </text>
        ))}
      </g>
    </svg>
  );
}

function LockPanel({ b, f }: { b: Battle; f: Foe }) {
  const act = useStore((s) => s.act);
  const def = sitterDef(f.id);
  const d = f.dossier;
  const [guess, setGuess] = useState<LockGuess>({});
  const [vice, setVice] = useState(0);
  const hers = def.pronoun === 'she' ? 'her' : 'his';

  if (f.status === 'understood') {
    const t = TRADES[typeCode(f.profile)];
    return (
      <section className="ds-lock" aria-label="Understood">
        <span className="ds-h light">UNDERSTOOD</span>
        <span className="ds-lock-note">
          {typeCode(f.profile)}, {VICE_NAMES[f.profile.vice]}.{' '}
          {def.pronoun === 'she' ? 'She' : 'He'} set {hers} mask down.
        </span>
        <span className="ds-lock-note">
          Trade: <b>{t.code}</b> {t.name}. {t.text}
        </span>
      </section>
    );
  }

  const letters = AXES.map((a) => d.revealed[a] ?? guess[a] ?? null);
  const set = letters.filter(Boolean).length;
  const cycle = (a: Axis) => {
    if (d.revealed[a]) return;
    const [p, q] = POLES[a];
    const cur = guess[a];
    const nextL: Letter | undefined = !cur ? p : cur === p ? q : undefined;
    setGuess({ ...guess, [a]: nextL });
  };
  const canLock =
    b.phase === 'player' &&
    !b.lockedThisTurn &&
    b.nerve >= BALANCE.lock.nerve &&
    f.status === 'active' &&
    set >= BALANCE.lock.readLetters &&
    (!vice || set === 4);
  const reason =
    b.phase !== 'player'
      ? 'Only on your turn.'
      : b.lockedThisTurn
        ? 'You already locked this turn.'
        : b.nerve < BALANCE.lock.nerve
          ? 'Needs 1 Nerve.'
          : set < 3
            ? 'Set at least 3 letters.'
            : vice && set < 4
              ? 'Naming the Vice needs all 4 letters.'
              : '';
  const goal = vice && set === 4 ? 'Understand' : 'Read';

  return (
    <section className="ds-lock" aria-label="Lock the read">
      <span className="ds-h light">LOCK THE READ{f.read ? ' · READ' : ''}</span>
      <div className="ds-lock-tiles">
        {AXES.map((a, i) => {
          const fixed = !!d.revealed[a];
          return (
            <button
              key={a}
              type="button"
              className={`ds-lt ${letters[i] ? '' : 'q'} ${fixed ? 'fixed' : ''}`}
              onClick={() => cycle(a)}
              disabled={fixed}
              aria-label={`${POLE_WORDS[POLES[a][0]]} or ${POLE_WORDS[POLES[a][1]]}: ${letters[i] ?? 'not set'}${fixed ? ', revealed' : ''}`}
              data-tip={
                fixed
                  ? 'Revealed. Fills in on its own.'
                  : `Click to set ${POLES[a][0]}, ${POLES[a][1]} or leave it blank.`
              }
            >
              {letters[i] ?? '?'}
            </button>
          );
        })}
        <span className="ds-lt-vice">·</span>
        <select
          className="ds-vice-select"
          value={vice}
          onChange={(e) => setVice(Number(e.target.value))}
          aria-label="Their core Vice"
        >
          <option value={0}>no Vice</option>
          {d.viceCandidates.map((v) => (
            <option key={v} value={v}>
              {ROMAN[v]} {VICE_NAMES[v]}
            </option>
          ))}
        </select>
      </div>
      <span className="ds-lock-note">
        3 right letters: <b>Read</b> (calls give +2, odds go exact). All 4 plus the Vice:{' '}
        <b>Understand</b>, and the fight ends in peace. Anything wrong costs{' '}
        {BALANCE.lock.wrongStrain} Self and gives them {BALANCE.lock.wrongGuard} Guard.
      </span>
      <div className="ds-lock-actions">
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canLock}
          onClick={() => act((g) => lockRead(g, f.id, guess, vice))}
          data-tip={reason || `Lock to ${goal}. Costs 1 Nerve.`}
        >
          <LockIcon color="#1a1210" /> Lock to {goal}
        </button>
      </div>
      {reason && (
        <span className="ds-lock-note" style={{ opacity: 0.8 }}>
          {reason}
        </span>
      )}
    </section>
  );
}

export function Dossier({
  g,
  b,
  foeId,
  onClose,
}: {
  g: GameState;
  b: Battle;
  foeId: string;
  onClose: () => void;
}) {
  const f = b.foes.find((x) => x.id === foeId)!;
  const def = sitterDef(foeId);
  const d = f.dossier;
  const known = revealedCount(d);
  const odds = viceOdds(d);
  const ranked = Array.from({ length: 9 }, (_, i) => i + 1)
    .filter((v) => odds[v] > 0)
    .sort((x, y) => odds[y] - odds[x]);
  const flat =
    ranked.length > 1 && Math.abs(odds[ranked[0]] - odds[ranked[ranked.length - 1]]) < 1e-6;
  const topVice = d.viceRevealed || ranked[0];
  const her = def.pronoun === 'she' ? 'her' : 'him';
  const right = d.calls.filter((c) => c.right).length;
  const earned = d.calls.reduce((a, c) => a + c.delta, 0);
  const carto = g.run.trades.includes('INTP');
  const notary = g.run.trades.includes('ISTJ');
  const cycleShown = clockmakerCycle(g, f);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div
      className="overlay dossier-bg"
      role="dialog"
      aria-modal="true"
      aria-label={`Dossier: ${def.name}`}
      onClick={onClose}
    >
      <div className="dossier" onClick={(e) => e.stopPropagation()}>
        <div className="ds-tab">CASE No. {f.seat} · SPREAD I</div>
        <button type="button" className="ds-close" onClick={onClose} aria-label="Close dossier">
          CLOSE · ESC
        </button>
        <header className="ds-head">
          <span className="ds-kicker">THE READ</span>
          <h2>{def.name}</h2>
          <span className="ds-sub">
            {def.look}. {def.prop[0].toUpperCase() + def.prop.slice(1)}. Composure {f.composure}/
            {f.maxComposure}.
          </span>
        </header>
        <div className="ds-stamp" aria-hidden="true">
          <span>{f.status === 'understood' ? 'UNDERSTOOD' : `${known} OF 4 READ`}</span>
          <span className="ds-stamp-sub">{f.read ? 'READ' : 'LOCK NEEDS 3'}</span>
        </div>

        <div className="ds-portrait">
          <div className="ds-oval">
            <SitterFigure id={f.id} label={`Portrait of ${def.short}`} width={260} />
          </div>
          <span className="ds-cap">SITTER · SEAT {f.seat}</span>
        </div>

        <section className="ds-tells" aria-label="Tells observed">
          <span className="ds-h">TELLS OBSERVED</span>
          {d.tells.length === 0 && <p className="ds-empty">Nothing yet. Watch, or cast a Read.</p>}
          <div className="ds-tell-grid">
            {d.tells.slice(-9).map((tl, i) => (
              <div className="ds-tell-row" key={i}>
                <span className="ds-hn">T{tl.turn}</span>
                <span>{personalize(tl.line, f.id)}</span>
                <span className="ds-tag">
                  {tl.suggests}
                  {notary && tl.honest !== undefined ? (tl.honest ? ' ✓' : ' ✗') : ''}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="ds-temper" aria-label="Mask">
          <span className="ds-h">MASK · CHANGES EVERY NIGHT</span>
          <div className="ds-meters">
            {AXES.map((a) => {
              const v = axisView(d, a, leanAt(g));
              const n = v.state === 'revealed' ? (v.letter === POLES[a][0] ? 1 : -1) : net(d, a);
              const [p, q] = POLES[a];
              return (
                <div className="ds-meter-row" key={a}>
                  <span>
                    {POLE_WORDS[p].toUpperCase()} · {p}
                    {carto ? ` (${d.ev[a][0]})` : ''}
                  </span>
                  <Meter axis={a} n={n} state={v.state} />
                  <span className="ds-right">
                    {carto ? `(${d.ev[a][1]}) ` : ''}
                    {q} · {POLE_WORDS[q].toUpperCase()}
                  </span>
                  <span className={`ds-chip ${v.state}`}>
                    {v.state === 'revealed'
                      ? `REVEALED · ${v.letter}`
                      : v.state === 'leaning'
                        ? `LEANING · ${v.letter}`
                        : 'UNREAD'}
                  </span>
                </div>
              );
            })}
          </div>
          {cycleShown && (
            <p className="ds-note" style={{ fontStyle: 'normal' }}>
              <b>Clockmaker:</b> a J cycle, seen twice:{' '}
              {f.cycle.map((c) => INTENT_WORD[c]).join(' > ')}. Next:{' '}
              {INTENT_WORD[f.cycle[f.cycleIdx % 3]]}.
            </p>
          )}
          <p className="ds-note">
            Trait tells are honest about {Math.round(BALANCE.tells.traitTruth * 100)}% of the time.
            Two more on one side shows a lean. Only a reveal is certain.
          </p>
        </section>

        <section className="ds-vice" aria-label="Core">
          <Enneagram odds={odds} revealed={d.viceRevealed} />
          <div className="ds-vice-text">
            <span className="ds-h">
              CORE · NEVER CHANGES{d.viceFromAlmanac ? ' · FROM ALMANAC' : ''}
            </span>
            <span className="ds-vice-name">
              {d.viceRevealed
                ? `${VICE_NAMES[d.viceRevealed]} · ${ROMAN[d.viceRevealed]}`
                : flat
                  ? 'Unknown'
                  : `Likely ${VICE_NAMES[topVice]} · ${ROMAN[topVice]}`}
            </span>
            <span className="ds-vice-desc">
              {flat && !d.viceRevealed ? (
                'Vice hints and tilts narrow this down. A right Provoke reveals it.'
              ) : (
                <>
                  <b>Trigger:</b> {VICE_TRIGGERS[topVice]} <b>Tilted:</b> {VICE_MOVES[topVice].text}
                </>
              )}
            </span>
            {!flat && !d.viceRevealed && (
              <div className="ds-bars">
                {ranked.slice(0, 3).map((v) => (
                  <div className="ds-bar-row" key={v}>
                    <span>
                      {ROMAN[v]} {VICE_NAMES[v].toUpperCase()}
                    </span>
                    <span className="ds-bar">
                      <span style={{ width: `${odds[v] * 100}%` }} />
                    </span>
                    <span>{Math.round(odds[v] * 100)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="ds-calls" aria-label="Your calls">
          <span className="ds-h">YOUR CALLS ON {her.toUpperCase()}</span>
          {d.calls.length === 0 && <p className="ds-empty">No calls yet.</p>}
          <div className="ds-call-grid">
            {d.calls.slice(-6).map((c, i) => (
              <div className="ds-call-row" key={i}>
                <Tick right={c.right} />
                <span className="ds-hn">T{c.turn}</span>
                <span>
                  called {INTENT_WORD[c.predicted]}, {def.pronoun} chose {INTENT_WORD[c.actual]}
                </span>
              </div>
            ))}
          </div>
          {d.calls.length > 0 && (
            <span className="ds-summary">
              {right} of {d.calls.length} right. Insight from {her}: {earned >= 0 ? '+' : ''}
              {earned}.
            </span>
          )}
        </section>

        <LockPanel b={b} f={f} />
      </div>
    </div>
  );
}
