import { useEffect, useRef, useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { sitterDef } from '../../core/content/sitters';
import { READ_CARDS } from '../../core/content/cards';
import type { GameState } from '../../core/game';
import { ROMAN, VICE_NAMES } from '../../core/sitters/profile';
import type { TableState } from '../../core/table/session';
import { speedMs, useStore } from '../../state/store';
import { Mirror } from '../art/Mirror';
import { useNewEvents } from '../hooks';
import { fmt } from '../text';
import { spotFor } from './layout';

function useCountUp(target: number, ms: number, run: boolean): number {
  const [v, setV] = useState(ms <= 0 ? target : 0);
  useEffect(() => {
    if (!run) return;
    if (ms <= 0) {
      setV(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, run]);
  return v;
}

interface PayoutView {
  stakes: number;
  insight: number;
  total: number;
}

export function PayoutOverlay({ t }: { t: TableState }) {
  const speed = useStore((s) => s.settings.speed);
  const [p, setP] = useState<PayoutView | null>(null);
  useNewEvents((e) => {
    if (e.type === 'payout') setP({ stakes: e.stakes, insight: e.insight, total: e.total });
  });
  const ms = speedMs(BALANCE.timing.payoutCount, speed);
  const shown = useCountUp(p?.total ?? 0, ms, !!p);
  const close = () => setP(null);

  useEffect(() => {
    if (!p) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [p]);

  if (!p) return null;
  return (
    <div
      className="overlay"
      onClick={close}
      role="dialog"
      aria-label={`Payout: ${p.stakes} times ${p.insight} equals ${p.total}`}
    >
      <div className="payout">
        <span className="payout-sub">YOU TAKE THE POT</span>
        <div className="plaques">
          <span className="plaque stakes">
            <span className="pk">STAKES</span>
            <span className="pn">{fmt(p.stakes)}</span>
          </span>
          <span className="times">×</span>
          <span className="plaque insight">
            <span className="pk">INSIGHT</span>
            <span className="pn">{p.insight}</span>
          </span>
          <span className="eq">=</span>
        </div>
        <span className="total">{fmt(shown)}</span>
        <span className="payout-sub">
          SCORE {fmt(t.score)} / {fmt(t.spec.quota)} · INSIGHT RESETS TO 1
        </span>
        <span className="payout-sub" style={{ opacity: 0.7 }}>
          CLICK OR PRESS SPACE
        </span>
      </div>
    </div>
  );
}

interface Pop {
  id: number;
  x: number;
  y: number;
  text: string;
  right: boolean;
}

export function CallPops({ t }: { t: TableState }) {
  const [pops, setPops] = useState<Pop[]>([]);
  const timers = useRef<number[]>([]);
  useNewEvents((e) => {
    if (e.type !== 'call') return;
    const s = t.sitters.find((x) => x.id === e.sitterId);
    if (!s) return;
    const spot = spotFor(s.seat, t.sitters.length);
    const pop: Pop = {
      id: e.id,
      x: spot.widget[0] + 170,
      y: spot.widget[1] + 30,
      text: e.delta > 0 ? `+${e.delta}` : e.delta < 0 ? `${e.delta}` : '+0',
      right: e.right,
    };
    setPops((ps) => [...ps, pop]);
    timers.current.push(
      window.setTimeout(() => setPops((ps) => ps.filter((x) => x.id !== pop.id)), 1300),
    );
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  return (
    <>
      {pops.map((p) => (
        <span
          key={p.id}
          className={`pop ${p.right ? 'right' : 'wrong'}`}
          style={{ left: p.x, top: p.y }}
          aria-hidden="true"
        >
          {p.text}
        </span>
      ))}
    </>
  );
}

export function VicePicker({
  t,
  sitterId,
  onPick,
  onCancel,
}: {
  t: TableState;
  sitterId: string;
  onPick: (vice: number) => void;
  onCancel: () => void;
}) {
  const s = t.sitters.find((x) => x.id === sitterId)!;
  const spot = spotFor(s.seat, t.sitters.length);
  const left = Math.min(1280, Math.max(20, spot.place[0] - 36));
  const cands = s.dossier.viceCandidates;
  return (
    <div
      className="vice-picker"
      style={{ left, top: 470 }}
      role="dialog"
      aria-label="Pick a Vice to provoke"
    >
      <h4>Provoke {sitterDef(sitterId).short}: name the Vice</h4>
      {Array.from({ length: 9 }, (_, i) => i + 1).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onPick(v)}
          disabled={!cands.includes(v)}
          style={{ opacity: cands.includes(v) ? 1 : 0.35 }}
        >
          {ROMAN[v]}
          <small>{VICE_NAMES[v]}</small>
        </button>
      ))}
      <button type="button" style={{ gridColumn: '1 / -1' }} onClick={onCancel}>
        Never mind
      </button>
    </div>
  );
}

export function TableOver({
  g,
  t,
  onTitle,
  onAgain,
}: {
  g: GameState;
  t: TableState;
  onTitle: () => void;
  onAgain: () => void;
}) {
  if (t.phase !== 'over') return null;
  const cleared = t.result === 'cleared';
  const best = t.stats.payouts.length ? Math.max(...t.stats.payouts) : 0;
  return (
    <div className="overlay" role="dialog" aria-label={cleared ? 'Table cleared' : 'Table failed'}>
      <div className="result-card">
        <span className="hud-label">{t.spec.name}</span>
        <h2 className={cleared ? '' : 'fail'}>{cleared ? 'Table cleared' : 'Table failed'}</h2>
        <p style={{ margin: 0, fontSize: 22, fontStyle: 'italic', color: 'var(--bone-faint)' }}>
          {cleared
            ? 'The strangers rise and nod. You read them well enough.'
            : 'You run out of hands. The mirror cracks twice.'}
        </p>
        {!cleared && <Mirror shards={g.run.shards} width={70} />}
        <div className="result-stats">
          <span>
            SCORE <b>{fmt(t.score)}</b> / {fmt(t.spec.quota)}
          </span>
          <span>
            HANDS <b>{t.handNo}</b>
          </span>
          <span>
            RIGHT CALLS <b>{t.stats.right}</b>
          </span>
          <span>
            WRONG CALLS <b>{t.stats.wrong}</b>
          </span>
          <span>
            BEST PAYOUT <b>{fmt(best)}</b>
          </span>
          <span>
            TILTS <b>{t.stats.tilts}</b>
          </span>
          <span>
            MIRROR{' '}
            <b>
              {g.run.shards}/{BALANCE.mirror.max}
            </b>
          </span>
          <span>
            STACK <b>{fmt(t.stacks[0])}</b>
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 17, color: 'var(--muted)' }}>
          The rest of the night (map, shop, boss) arrives in the next build.
        </p>
        <div className="action-row">
          <button type="button" className="btn" onClick={onTitle}>
            Back to the salon
          </button>
          <button type="button" className="btn btn-primary" onClick={onAgain}>
            Play Table 1 again
          </button>
        </div>
      </div>
    </div>
  );
}

export function CardToast() {
  const [toast, setToast] = useState<{ id: number; name: string; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useNewEvents((e) => {
    if (e.type !== 'card' || !e.text) return;
    setToast({ id: e.id, name: READ_CARDS[e.cardId]?.name ?? '', text: e.text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!toast) return null;
  return (
    <div key={toast.id} className="card-toast" role="status">
      <b>{toast.name}</b>
      {toast.text}
    </div>
  );
}
