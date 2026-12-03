import { useCallback, useEffect, useRef, useState } from 'react';
import { BALANCE, type Intent } from '../../core/content/balance';
import { CARD_DEFS } from '../../core/content/cards';
import {
  activeFoes,
  castCard,
  cardCost,
  commitCard,
  endTurn,
  playHand,
  setPrediction,
  stepFoe,
} from '../../core/battle/battle';
import { finishBattle } from '../../core/run/rewards';
import { speedMs, useStore } from '../../state/store';
import { Fog, Grain, Vignette } from '../components/Atmosphere';
import { useNewEvents } from '../hooks';
import { ClaimPicker, Buttons, LiarOverlay, PileView, Piles } from './Controls';
import { DevPanel } from './DevPanel';
import { Dossier } from './Dossier';
import { CommittedTray, ScoreAnim } from './Felt';
import { Hand, HintBox } from './Hand';
import { MirrorPanel, TopLeft, TopRight } from './Hud';
import { spotFor } from './layout';
import { ActBanners, Pops, Toast, VicePicker } from './Overlays';
import { Results } from './Results';
import { RunEnd } from '../run/RunEnd';
import { PhaseBanner } from './Overlays';
import { CallWidget, PlaceCard, SitterArt, Tells } from './Seat';
import { TutorialTip } from './Tutorial';
import { Aims, ArcanaPopover, MagicianPicker } from './Items';
import './battle.css';

const CALL_KEYS: Record<string, Intent> = { '1': 'press', '2': 'guard', '3': 'probe' };
const CARD_KEYS = ['4', '5', '6', '7', '8', '9', '0'];

export function BattleScreen() {
  const g = useStore((s) => s.game)!;
  const ui = useStore((s) => s.ui);
  const settings = useStore((s) => s.settings);
  const act = useStore((s) => s.act);
  const setUi = useStore((s) => s.setUi);
  const toTitle = useStore((s) => s.toTitle);
  const b = g.battle!;
  const [shake, setShake] = useState(false);
  const shakeTimer = useRef<number | undefined>(undefined);
  const [note, setNote] = useState<string | null>(null);
  const noteTimer = useRef<number | undefined>(undefined);

  const flash = (text: string) => {
    setNote(text);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), 1600);
  };

  // sitters act one at a time after End Turn
  useEffect(() => {
    if (b.phase !== 'foes' || ui.dossier) return;
    const t = window.setTimeout(
      () => act((x) => void stepFoe(x)),
      speedMs(BALANCE.timing.sitterAction, settings.speed),
    );
    return () => window.clearTimeout(t);
  }, [g, b.phase, ui.dossier, settings.speed, act]);

  // after the last hit lands, move to the result
  useEffect(() => {
    if (b.phase !== 'won' || g.reward) return;
    const t = window.setTimeout(
      () => act(finishBattle),
      speedMs(BALANCE.timing.scoreCount + BALANCE.timing.resultDelay + 600, settings.speed),
    );
    return () => window.clearTimeout(t);
  }, [b.phase, g.reward, settings.speed, act]);

  useNewEvents(g.events, (e) => {
    if (e.type === 'strain' && e.amount > 0 && !settings.reducedMotion) {
      // restart the shake without remounting the screen (that would drop banners and pops)
      setShake(false);
      window.clearTimeout(shakeTimer.current);
      requestAnimationFrame(() => setShake(true));
      shakeTimer.current = window.setTimeout(() => setShake(false), 450);
    }
  });

  const onCast = useCallback(
    (uid: number) => {
      const st = useStore.getState();
      const bb = st.game!.battle!;
      const c = bb.piles.hand.find((x) => x.uid === uid);
      if (!c) return;
      if (st.ui.magician) {
        setUi({ magician: { uid } });
        return;
      }
      const def = CARD_DEFS[c.def];
      if (bb.turnFx.skipped) {
        flash('The Hanged Man: no casting this turn. Call their moves and end the turn.');
        return;
      }
      if (cardCost(st.game!, c) > bb.nerve) {
        flash(`Not enough Nerve for ${def.name}. Drag it up to commit it instead.`);
        return;
      }
      if (def.target === 'sitter') {
        const foes = activeFoes(bb);
        if (foes.length > 1) {
          setUi({ targeting: { uid }, selected: null });
          return;
        }
        if (def.vice) {
          setUi({ provoke: { uid, targetId: foes[0].id }, selected: null });
          return;
        }
        act((x) => void castCard(x, uid, foes[0]?.id));
      } else act((x) => void castCard(x, uid));
      setUi({ selected: null });
    },
    [act, setUi],
  );

  const onCommit = useCallback(
    (uid: number) => {
      const bb = useStore.getState().game!.battle!;
      if (bb.turnFx.handPlayed) {
        flash('You already played a Hand this turn.');
        return;
      }
      if (bb.committed.length >= BALANCE.turn.maxHandCards) {
        flash('A Hand is at most 5 cards.');
        return;
      }
      act((x) => void commitCard(x, uid));
      setUi({ selected: null });
    },
    [act, setUi],
  );

  const onPick = useCallback(
    (foeId: string) => {
      const st = useStore.getState();
      const bb = st.game!.battle!;
      if (st.ui.targeting) {
        const uid = st.ui.targeting.uid;
        const c = bb.piles.hand.find((x) => x.uid === uid);
        if (c && CARD_DEFS[c.def].vice)
          setUi({ provoke: { uid, targetId: foeId }, targeting: null });
        else {
          act((x) => void castCard(x, uid, foeId));
          setUi({ targeting: null });
        }
        return;
      }
      // at a table, with cards committed, a place card picks who the Hand hits
      if (bb.committed.length && activeFoes(bb).length > 1) {
        setUi({ handTarget: foeId, focus: foeId });
        return;
      }
      setUi({ dossier: foeId, focus: foeId });
    },
    [act, setUi],
  );

  const onDossier = useCallback(
    (foeId: string) => setUi({ dossier: foeId, focus: foeId }),
    [setUi],
  );

  // keyboard: Tab sitters, 1-3 call, 4-0 pick a card, C cast, H commit, P play, E end turn, D dossier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState();
      const bb = st.game?.battle;
      if (!bb) return;
      if (
        (e.target as HTMLElement).tagName === 'INPUT' ||
        (e.target as HTMLElement).tagName === 'SELECT'
      )
        return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === '`' || e.code === 'Backquote') {
        setUi({ dev: !st.ui.dev });
        return;
      }
      if (st.ui.dossier || st.ui.settings || st.ui.pileView) return;
      if (key === 'Escape') {
        setUi({
          targeting: null,
          provoke: null,
          claimPicker: false,
          dev: false,
          selected: null,
          magician: null,
          arcanaOpen: null,
        });
        return;
      }
      if (bb.phase !== 'player') return;
      const foes = activeFoes(bb);
      const focus =
        st.ui.focus && foes.some((f) => f.id === st.ui.focus) ? st.ui.focus : foes[0]?.id;
      if (key === 'Tab') {
        e.preventDefault();
        const i = foes.findIndex((f) => f.id === focus);
        setUi({ focus: foes[(i + (e.shiftKey ? foes.length - 1 : 1)) % foes.length]?.id ?? null });
        return;
      }
      if (CALL_KEYS[key] && focus) {
        const intent = CALL_KEYS[key];
        act((x) =>
          setPrediction(x, focus, x.battle!.predictions[focus] === intent ? null : intent),
        );
        return;
      }
      const ci = CARD_KEYS.indexOf(key);
      if (ci >= 0) {
        const hand = bb.piles.hand.filter((c) => !bb.committed.includes(c.uid));
        const c = hand[ci];
        if (c) setUi({ selected: st.ui.selected === c.uid ? null : c.uid });
        return;
      }
      if (key === 'c' && st.ui.selected) onCast(st.ui.selected);
      else if (key === 'h' && st.ui.selected) onCommit(st.ui.selected);
      else if (key === 'p' && bb.committed.length)
        act((x) => void playHand(x, st.ui.handTarget ?? undefined));
      else if (key === 'e') act(endTurn);
      else if (key === 'd' && focus) setUi({ dossier: focus });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, setUi, onCast, onCommit]);

  const n = b.foes.length;
  const showHint = b.tutorial && settings.tutorial && b.turn <= 2 && b.phase === 'player';

  return (
    <div className={`battle-screen ${shake ? 'shake' : ''}`}>
      <div className="table-glow" aria-hidden="true" />
      {b.foes.map((f) => (
        <SitterArt key={f.id} g={g} b={b} f={f} spot={spotFor(f.seat, n)} onPick={onDossier} />
      ))}
      <div className="felt" aria-hidden="true" />
      <svg
        aria-hidden="true"
        width="420"
        height="240"
        viewBox="0 0 420 240"
        style={{ position: 'absolute', left: 590, top: 470, opacity: 0.08, pointerEvents: 'none' }}
        fill="none"
        stroke="#EBD493"
        strokeWidth="2"
      >
        <path d="M210 6 L414 120 L210 234 L6 120 Z" />
        <path d="M110 120 C 150 66, 270 66, 310 120 C 270 174, 150 174, 110 120 Z" />
        <circle cx="210" cy="120" r="24" />
      </svg>
      {settings.atmosphere && (
        <Fog
          banks={[
            { x: -200, y: 640, w: 900, h: 220, a: 0.1, dur: 30 },
            { x: 800, y: 660, w: 760, h: 200, a: 0.08, dur: 36, reverse: true },
          ]}
        />
      )}

      {b.foes.map((f) => {
        const spot = spotFor(f.seat, n);
        return (
          <div key={f.id}>
            <PlaceCard g={g} b={b} f={f} spot={spot} onPick={onPick} />
            <CallWidget g={g} b={b} f={f} spot={spot} onPick={onPick} />
            <Tells g={g} f={f} spot={spot} />
          </div>
        );
      })}

      <CommittedTray g={g} b={b} />
      <ScoreAnim g={g} b={b} />
      <TopLeft g={g} b={b} />
      <TopRight g={g} />
      <MirrorPanel g={g} b={b} />
      {showHint && <HintBox />}
      <Hand g={g} b={b} onCast={onCast} onCommit={onCommit} />
      <Buttons b={b} />
      <Piles g={g} b={b} />
      <Aims b={b} />
      <ActBanners g={g} b={b} />
      <Pops g={g} b={b} />
      <Toast g={g} />
      <PhaseBanner g={g} b={b} />
      {note && (
        <div
          className="toast"
          style={{ left: 560, top: 640, borderColor: 'var(--crimson)' }}
          role="alert"
        >
          {note}
        </div>
      )}

      <button
        type="button"
        className="icon-btn"
        style={{ left: 32, top: 636 }}
        onClick={() => setUi({ settings: true })}
      >
        SETTINGS
      </button>
      <button
        type="button"
        className="icon-btn"
        style={{ left: 150, top: 636 }}
        onClick={toTitle}
        data-tip="Back to the title. Your run is saved."
      >
        TITLE
      </button>

      {ui.provoke && (
        <VicePicker
          b={b}
          foeId={ui.provoke.targetId}
          onCancel={() => setUi({ provoke: null })}
          onPick={(v) => {
            const p = ui.provoke!;
            act((x) => void castCard(x, p.uid, p.targetId, v));
            setUi({ provoke: null });
          }}
        />
      )}
      <ClaimPicker g={g} b={b} />
      <MagicianPicker b={b} />
      <ArcanaPopover b={b} />
      <TutorialTip g={g} b={b} />
      <LiarOverlay g={g} b={b} />
      <PileView g={g} b={b} />
      {ui.dossier && (
        <Dossier g={g} b={b} foeId={ui.dossier} onClose={() => setUi({ dossier: null })} />
      )}
      {ui.dev && <DevPanel g={g} b={b} />}
      {g.reward && <Results g={g} b={b} />}
      {b.phase === 'lost' && <RunEnd g={g} />}

      <Vignette strength={0.45} />
      {settings.atmosphere && <Grain opacity={0.2} />}
    </div>
  );
}
