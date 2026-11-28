import { useEffect } from 'react';
import { sitterDef } from '../../core/content/sitters';
import { VICE_TRIGGERS } from '../../core/content/tells';
import { axisView, net, revealedCount, viceOdds } from '../../core/reads';
import { AXES, type Axis, POLES, POLE_WORDS, ROMAN, VICE_NAMES } from '../../core/sitters/profile';
import { type TableState, isTilted } from '../../core/table/session';
import { BALANCE } from '../../core/content/balance';
import { LockIcon, Tick } from '../art/Icons';
import { SitterFigure } from '../art/Sitters';
import { fmt, personalize } from '../text';
import './dossier.css';

const ACT_WORD = { fold: 'folded', call: 'called', raise: 'raised' } as const;

function Meter({
  axis,
  n,
  state,
}: {
  axis: Axis;
  n: number;
  state: 'revealed' | 'leaning' | 'unknown';
  letter?: string;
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
        strokeDasharray={n === 0 && state !== 'revealed' ? '3 4' : undefined}
      />
      <path d="M100 4 V18" stroke="#8A7C62" strokeWidth="1" />
      {n === 0 && state !== 'revealed' ? (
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

// Enneagram points, IX at the top, clockwise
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
  const max = odds[top];
  const flat = max - Math.min(...ranked.map((v) => odds[v])) < 1e-6;
  const likely = new Set(
    flat && !revealed ? [] : ranked.filter((v) => odds[v] >= max * 0.6).slice(0, 3),
  );
  const label = revealed
    ? `Enneagram figure. Point ${ROMAN[revealed]}, ${VICE_NAMES[revealed]}, is the confirmed Vice.`
    : flat
      ? 'Enneagram figure. No Vice evidence yet.'
      : `Enneagram figure. Likely Vice: ${ROMAN[top]}, ${VICE_NAMES[top]}.`;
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
        const on = revealed === v || (!revealed && v === top && !flat);
        return (
          <circle
            key={v}
            cx={x}
            cy={y}
            r={on ? 7 : 5}
            fill={on ? '#9E2A2B' : '#E6D8B8'}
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

export function Dossier({
  t,
  sitterId,
  onClose,
}: {
  t: TableState;
  sitterId: string;
  onClose: () => void;
}) {
  const s = t.sitters.find((x) => x.id === sitterId)!;
  const def = sitterDef(sitterId);
  const d = s.dossier;
  const known = revealedCount(d);
  const odds = viceOdds(d);
  const ranked = Array.from({ length: 9 }, (_, i) => i + 1)
    .filter((v) => odds[v] > 0)
    .sort((x, y) => odds[y] - odds[x]);
  const flat =
    ranked.length > 1 && Math.abs(odds[ranked[0]] - odds[ranked[ranked.length - 1]]) < 1e-6;
  const topVice = d.viceRevealed || ranked[0];
  const her = def.pronoun === 'she' ? 'her' : 'him';
  const hers = def.pronoun === 'she' ? 'her' : 'his';
  const right = d.calls.filter((c) => c.right).length;
  const earned = d.calls.reduce((a, c) => a + c.delta, 0);
  const stack = t.hand ? t.hand.seats[s.seat].stack : t.stacks[s.seat];
  const guess = AXES.map((a) => {
    const v = axisView(d, a);
    return v.state === 'unknown' ? '?' : v.letter;
  });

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
        <div className="ds-tab">CASE No. {s.seat} · NIGHT I</div>
        <button type="button" className="ds-close" onClick={onClose} aria-label="Close dossier">
          CLOSE · ESC
        </button>

        <header className="ds-head">
          <span className="ds-kicker">THE READ</span>
          <h2>{def.name}</h2>
          <span className="ds-sub">
            {def.look}. {def.prop[0].toUpperCase() + def.prop.slice(1)}. Seat {s.seat}, stack{' '}
            {fmt(stack)}.
          </span>
        </header>
        <div className="ds-stamp" aria-hidden="true">
          <span>{known} OF 4 READ</span>
          <span className="ds-stamp-sub">{s.locked ? 'LOCKED' : 'LOCK NEEDS 3'}</span>
        </div>

        <div className="ds-portrait">
          <div className="ds-oval">
            <SitterFigure id={s.id} label={`Portrait of ${def.short}`} width={260} />
          </div>
          <span className="ds-cap">
            SITTER · SEAT {s.seat}
            {isTilted(t, s) ? ' · TILTED' : ''}
          </span>
        </div>

        <section className="ds-tells" aria-label="Tells observed">
          <span className="ds-h">TELLS OBSERVED</span>
          {d.tells.length === 0 && (
            <p className="ds-empty">Nothing yet. Watch, or play a Read card.</p>
          )}
          <div className="ds-tell-grid">
            {d.tells.slice(-9).map((tl, i) => (
              <div className="ds-tell-row" key={i}>
                <span className="ds-hn">H{tl.hand}</span>
                <span>
                  {tl.kind === 'quiet' || tl.kind === 'silent'
                    ? tl.line
                    : personalize(tl.line, s.id)}
                </span>
                <span className="ds-tag">{tl.suggests}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="ds-temper" aria-label="Temperament">
          <span className="ds-h">TEMPERAMENT</span>
          <div className="ds-meters">
            {AXES.map((a) => {
              const v = axisView(d, a);
              const n = v.state === 'revealed' ? (v.letter === POLES[a][0] ? 1 : -1) : net(d, a);
              const [p, q] = POLES[a];
              return (
                <div className="ds-meter-row" key={a}>
                  <span>
                    {POLE_WORDS[p].toUpperCase()} · {p}
                  </span>
                  <Meter axis={a} n={n} state={v.state} />
                  <span className="ds-right">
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
          <p className="ds-note">
            Tells are honest about {Math.round(BALANCE.tells.truth * 100)}% of the time. Two more on
            one side shows a lean. Only a Read card reveals a letter for sure.
          </p>
        </section>

        <section className="ds-vice" aria-label="Vice">
          <Enneagram odds={odds} revealed={d.viceRevealed} />
          <div className="ds-vice-text">
            <span className="ds-h">VICE</span>
            <span className="ds-vice-name">
              {d.viceRevealed
                ? `${VICE_NAMES[d.viceRevealed]} · ${ROMAN[d.viceRevealed]}`
                : flat
                  ? 'Unknown'
                  : `Likely ${VICE_NAMES[topVice]} · ${ROMAN[topVice]}`}
            </span>
            <span className="ds-vice-desc">
              {flat && !d.viceRevealed
                ? 'Vice hints and tilts narrow this down. A correct Provoke reveals it.'
                : VICE_TRIGGERS[topVice]}
            </span>
            {!flat && (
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
                <span className="ds-hn">H{c.hand}</span>
                <span>
                  called {c.predicted.toUpperCase()}, {def.pronoun} {ACT_WORD[c.actual]}
                </span>
              </div>
            ))}
          </div>
          {d.calls.length > 0 && (
            <span className="ds-summary">
              {right} of {d.calls.length} right. Insight earned on {her}: {earned >= 0 ? '+' : ''}
              {earned}.
            </span>
          )}
        </section>

        <section className="ds-lock" aria-label="Lock the read">
          <span className="ds-h light">LOCK THE READ</span>
          <div className="ds-lock-tiles">
            {guess.map((g, i) => (
              <span key={i} className={`ds-lt ${g === '?' ? 'q' : ''}`}>
                {g}
              </span>
            ))}
            <span className="ds-lt-vice">· {d.viceRevealed ? ROMAN[d.viceRevealed] : '?'}</span>
          </div>
          <span className="ds-lock-note">
            Your best guess so far. Locking a read to take {hers} Trade comes with the next build.
          </span>
          <div className="ds-lock-actions">
            <button type="button" className="btn btn-primary" disabled>
              <LockIcon color="#1a1210" /> Lock read
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Keep watching
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
