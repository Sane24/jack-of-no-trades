import { useEffect, useRef, useState } from 'react';
import { BALANCE, type Intent } from '../../core/content/balance';
import { CARD_DEFS } from '../../core/content/cards';
import { sitterDef } from '../../core/content/sitters';
import { INTENT_WORD } from '../../core/content/tells';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { ROMAN, VICE_NAMES } from '../../core/sitters/profile';
import { speedMs, useStore } from '../../state/store';
import { useNewEvents } from '../hooks';
import { spotFor } from './layout';

interface Pop {
  id: number;
  x: number;
  y: number;
  text: string;
  cls: string;
}

function usePops(ttl: number) {
  const [pops, setPops] = useState<Pop[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const add = (p: Pop) => {
    setPops((ps) => [...ps, p]);
    timers.current.push(
      window.setTimeout(() => setPops((ps) => ps.filter((x) => x.id !== p.id)), ttl),
    );
  };
  return { pops, add };
}

// "+1" on right calls, "-1" on misses, Strain numbers by the mirror
export function Pops({ g, b }: { g: GameState; b: Battle }) {
  const { pops, add } = usePops(BALANCE.timing.pop);
  useNewEvents(g.events, (e) => {
    if (e.type === 'call') {
      const f = b.foes.find((x) => x.id === e.foeId);
      if (!f) return;
      const spot = spotFor(f.seat, b.foes.length);
      add({
        id: e.id,
        x: spot.widget[0] + 220,
        y: spot.widget[1] + 30,
        text: e.delta > 0 ? `+${e.delta}` : `${e.delta || '-0'}`,
        cls: e.right ? 'right' : 'wrong',
      });
    }
    if (e.type === 'strain' && e.amount > 0)
      add({ id: e.id, x: 150, y: 650, text: `-${e.amount}`, cls: 'strain' });
    if (e.type === 'heal') add({ id: e.id, x: 150, y: 650, text: `+${e.amount}`, cls: 'right' });
  });
  return (
    <>
      {pops.map((p) => (
        <span
          key={p.id}
          className={`pop ${p.cls}`}
          style={{ left: p.x, top: p.y }}
          aria-hidden="true"
        >
          {p.text}
        </span>
      ))}
    </>
  );
}

interface Banner {
  id: number;
  foeId: string;
  intent: Intent;
  vice: boolean;
  text: string;
}

// what each sitter just did
export function ActBanners({ g, b }: { g: GameState; b: Battle }) {
  const speed = useStore((s) => s.settings.speed);
  const [banners, setBanners] = useState<Banner[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useNewEvents(g.events, (e) => {
    if (e.type !== 'act') return;
    const bn = { id: e.id, foeId: e.foeId, intent: e.intent, vice: e.vice, text: e.text };
    setBanners((xs) => [...xs.filter((x) => x.foeId !== e.foeId), bn]);
    timers.current.push(
      window.setTimeout(
        () => setBanners((xs) => xs.filter((x) => x.id !== e.id)),
        Math.max(1400, speedMs(2600, speed)),
      ),
    );
  });
  return (
    <>
      {banners.map((bn) => {
        const f = b.foes.find((x) => x.id === bn.foeId);
        if (!f) return null;
        const spot = spotFor(f.seat, b.foes.length);
        return (
          <div
            key={bn.id}
            className={`act-banner ${bn.intent}`}
            style={{ left: spot.place[0], top: spot.place[1] - 74 }}
            role="status"
          >
            <span className="ak">{bn.vice ? 'VICE MOVE' : INTENT_WORD[bn.intent]}</span>
            {bn.text}
          </div>
        );
      })}
    </>
  );
}

// one line of feedback for casts, reveals and other moments
export function Toast({ g }: { g: GameState }) {
  const [toast, setToast] = useState<{ id: number; head: string; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = (id: number, head: string, text: string) => {
    setToast({ id, head, text });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3000);
  };
  useNewEvents(g.events, (e) => {
    if (e.type === 'cast' && e.text) show(e.id, CARD_DEFS[e.cardId]?.name ?? '', e.text);
    if (e.type === 'item') show(e.id, e.name, e.text);
    if (e.type === 'tilt')
      show(e.id, 'Tilted', `${sitterDef(e.foeId).short}'s ${VICE_NAMES[e.vice]} takes over.`);
    if (e.type === 'gift')
      show(e.id, 'Her gift', `${sitterDef(e.foeId).short} slips a card into your hand.`);
    if (e.type === 'lock')
      show(
        e.id,
        'Lock',
        e.result === 'read'
          ? `You have ${sitterDef(e.foeId).short} read. Calls on them give +2.`
          : 'Something is wrong. The mirror cracks.',
      );
    if (e.type === 'exposed') show(e.id, 'Exposed', `${e.text}. It scores half this turn.`);
    if (e.type === 'liar') {
      const msg: Record<string, string> = {
        truth: 'It was true. They take it hard.',
        lie: 'Caught. You take 10 Strain.',
        'backed off': 'They back off. +2 Insight.',
        moon: 'The Moon hides your cards. The claim stands.',
      };
      show(e.id, 'Liar', msg[e.outcome] ?? e.outcome);
    }
    if (e.type === 'claim' && e.accepted)
      show(e.id, 'Claim', `${sitterDef(e.foeId).short} lets it go.`);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!toast) return null;
  return (
    <div key={toast.id} className="toast" style={{ left: 560, top: 640 }} role="status">
      <b>{toast.head}</b>
      {toast.text}
    </div>
  );
}

export function VicePicker({
  b,
  foeId,
  onPick,
  onCancel,
}: {
  b: Battle;
  foeId: string;
  onPick: (v: number) => void;
  onCancel: () => void;
}) {
  const f = b.foes.find((x) => x.id === foeId)!;
  const spot = spotFor(f.seat, b.foes.length);
  const left = Math.min(1260, Math.max(20, spot.place[0] - 20));
  const cands = f.dossier.viceCandidates;
  return (
    <div
      className="vice-picker"
      style={{ left, top: 300 }}
      role="dialog"
      aria-label="Pick a Vice to provoke"
    >
      <h4>Provoke {sitterDef(foeId).short}: name the Vice</h4>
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

// Flow08: at half Composure the boss changes her mask
export function PhaseBanner({ g, b }: { g: GameState; b: Battle }) {
  const [shown, setShown] = useState<{ foeId: string; axes: string[] } | null>(null);
  useNewEvents(g.events, (e) => {
    if (e.type === 'phase') setShown({ foeId: e.foeId, axes: e.axes });
  });
  if (!shown) return null;
  const f = b.foes.find((x) => x.id === shown.foeId);
  if (!f) return null;
  const tiles = (['ei', 'sn', 'tf', 'jp'] as const).map((a) => ({
    a,
    letter: f.dossier.revealed[a] ?? null,
    rerolled: shown.axes.includes(a),
  }));
  return (
    <div className="overlay phase-overlay" role="dialog" aria-label="She changes her mask">
      <div className="phase-box">
        <span className="hud-label">BOSS · PHASE 2 · AT HALF COMPOSURE</span>
        <h2>She changes her mask</h2>
        <div className="phase-cols">
          <div className="phase-card done">
            <span className="hud-label">PHASE 1 · THE VEIL</span>
            <p>No tells at all. You read her only from what she plays.</p>
          </div>
          <div className="phase-card now">
            <span className="hud-label">PHASE 2 · SHE READS YOU BACK</span>
            <p>
              Re-rolls 2 letters of her mask. Probes every other turn: Exposes a card. Her tells
              come back. Some lie.
            </p>
          </div>
        </div>
        <div className="phase-tiles" aria-label="Her mask now">
          {tiles.map((t) => (
            <span
              key={t.a}
              className={`phase-tile ${t.rerolled ? 'cracked' : t.letter ? '' : 'unknown'}`}
            >
              {t.letter ?? '?'}
            </span>
          ))}
        </div>
        <p className="phase-foot">
          {f.dossier.viceRevealed
            ? `Her Vice stays ${ROMAN[f.profile.vice]}, ${VICE_NAMES[f.profile.vice]}. `
            : 'Her Vice does not change. '}
          Re-read the 2 new letters, then Lock all 4 to Understand her.
        </p>
        <button type="button" className="btn btn-primary" onClick={() => setShown(null)}>
          Read her again
        </button>
      </div>
    </div>
  );
}
