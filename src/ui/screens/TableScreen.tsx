import { useCallback, useEffect, useState } from 'react';
import { BALANCE } from '../../core/content/balance';
import { READ_CARDS } from '../../core/content/cards';
import { isLive, pot } from '../../core/table/engine';
import { cardName } from '../../core/cards';
import {
  JACK_SEAT,
  nameOf,
  dealOn,
  jackAct,
  jackHandLabel,
  jackLegal,
  jackShow,
  nextHand,
  playCard,
  setPrediction,
  stepSitter,
} from '../../core/table/session';
import type { Choice } from '../../core/sitters/policy';
import { speedMs, useStore } from '../../state/store';
import { CardSlot, PlayingCard } from '../art/Cards';
import { Fog, Grain, Vignette } from '../components/Atmosphere';
import { ChipStacks } from '../components/BlankJack';
import { useNewEvents } from '../hooks';
import { ActionBar } from '../table/ActionBar';
import { presetSizes } from '../table/sizing';
import { DevPanel } from '../table/DevPanel';
import { Dossier } from '../table/Dossier';
import { ItemsHud, MirrorHud, ScoreHud } from '../table/Hud';
import { JACK_DEALER, fanPositions, placeCenter, spotFor } from '../table/layout';
import { CallPops, CardToast, PayoutOverlay, TableOver, VicePicker } from '../table/Overlays';
import { ReadHand } from '../table/ReadHand';
import { CallWidget, PlaceCard, ShowdownCards, SitterArt, Tells } from '../table/Seat';
import { TutorialTip } from '../table/Tutorial';
import { fmt } from '../text';
import './table.css';

const PREDICT_KEYS: Record<string, Choice> = { '1': 'fold', '2': 'call', '3': 'raise' };

export function TableScreen() {
  const g = useStore((s) => s.game)!;
  const ui = useStore((s) => s.ui);
  const settings = useStore((s) => s.settings);
  const act = useStore((s) => s.act);
  const setUi = useStore((s) => s.setUi);
  const toTitle = useStore((s) => s.toTitle);
  const newRun = useStore((s) => s.newRun);
  const [shake, setShake] = useState(0);
  const t = g.table!;
  const h = t.hand!;
  const n = t.sitters.length;

  // sitters act on their own with a short pause between actions
  useEffect(() => {
    if (t.phase !== 'betting' || ui.dossier) return;
    const id = window.setTimeout(
      () => act(stepSitter),
      speedMs(BALANCE.timing.sitterAction, settings.speed),
    );
    return () => window.clearTimeout(id);
  }, [g, t.phase, ui.dossier, settings.speed, act]);

  useNewEvents((e) => {
    if (e.type === 'shard' && e.delta < 0 && !settings.reducedMotion) setShake((x) => x + 1);
  });

  const onPick = useCallback(
    (sitterId: string) => {
      const st = useStore.getState();
      const tt = st.game!.table!;
      if (st.ui.targeting) {
        const idx = st.ui.targeting.cardIndex;
        const id = tt.readHand[idx];
        if (id === 'provoke') {
          setUi({ provoke: { cardIndex: idx, sitterId }, targeting: null });
          return;
        }
        act((gg) => void playCard(gg, idx, sitterId));
        setUi({ targeting: null });
        return;
      }
      setUi({ dossier: sitterId, focus: sitterId });
    },
    [act, setUi],
  );

  const onPlay = (index: number) => {
    const def = READ_CARDS[t.readHand[index]];
    if (!def) return;
    if (def.target === 'sitter') {
      setUi({
        targeting: ui.targeting?.cardIndex === index ? null : { cardIndex: index },
        provoke: null,
      });
      return;
    }
    act((gg) => void playCard(gg, index));
    setUi({ targeting: null });
  };

  // keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState();
      const gg = st.game;
      const tt = gg?.table;
      if (!gg || !tt || !tt.hand) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT') return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === '`' || e.code === 'Backquote') {
        setUi({ dev: !st.ui.dev });
        return;
      }
      if (st.ui.dossier || st.ui.settings) return;
      if (key === 'Escape') {
        setUi({ targeting: null, provoke: null, dev: false });
        return;
      }
      if (tt.phase === 'over') return;
      const live = tt.sitters.filter((s) => !tt.hand!.seats[s.seat].out);
      if (key === 'Tab') {
        e.preventDefault();
        const i = live.findIndex((s) => s.id === st.ui.focus);
        const next = live[(i + (e.shiftKey ? live.length - 1 : 1)) % live.length];
        setUi({ focus: next?.id ?? null });
        return;
      }
      if (PREDICT_KEYS[key] && st.ui.focus && tt.phase === 'callit') {
        const c = PREDICT_KEYS[key];
        const id = st.ui.focus;
        act((x) => setPrediction(x, id, x.table!.predictions[id] === c ? null : c));
        return;
      }
      if (key === 'd' && st.ui.focus) {
        setUi({ dossier: st.ui.focus });
        return;
      }
      if (tt.phase === 'jack' && (key === 'f' || key === 'c' || key === 'r')) {
        const lg = jackLegal(gg);
        if (key === 'f' && lg.canFold) act((x) => jackAct(x, { kind: 'fold' }));
        if (key === 'c') act((x) => jackAct(x, lg.canCheck ? { kind: 'check' } : { kind: 'call' }));
        if (key === 'r' && lg.canRaise) {
          const to = st.ui.raiseTo ?? presetSizes(gg).half;
          act((x) => jackAct(x, { kind: 'raise', to }));
        }
        return;
      }
      if (key === ' ') {
        e.preventDefault();
        if (tt.phase === 'callit') act(dealOn);
        else if (tt.phase === 'showdown') act(jackShow);
        else if (tt.phase === 'handover') act((x) => nextHand(x));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, setUi]);

  const jack = h.seats[JACK_SEAT];
  const potNow = t.phase === 'handover' || t.phase === 'over' ? (t.summary?.potTotal ?? 0) : pot(h);
  const sum = t.summary;
  const showResult = (t.phase === 'handover' || t.phase === 'over') && sum;

  let label = jack.folded ? 'YOU FOLDED · KEEP READING' : `YOUR HAND · ${jackHandLabel(t)}`;
  let resultCls = '';
  if (showResult && sum) {
    const winners = sum.winners.map(nameOf);
    const winRow = sum.rows.find((r) => r.won > 0 && r.id !== 'jack');
    if (sum.jackNet > 0) {
      label = `YOU TAKE ${fmt(sum.rows[0].won)}${sum.showdown ? ` WITH ${sum.rows[0].handName}` : ''}`;
      resultCls = 'win';
    } else if (winRow) {
      label = `${winners.join(' AND ')} ${winners.length > 1 ? 'SPLIT' : 'TAKES'} ${fmt(sum.potTotal)}${sum.showdown ? ` WITH ${winRow.handName}` : ''}`;
      resultCls = sum.jackLive ? 'lose' : '';
    }
  }

  // targeting arc from the armed card to the hovered sitter
  let aim = null;
  if (ui.targeting) {
    const targetId = ui.hoverSitter ?? ui.focus;
    const s = t.sitters.find((x) => x.id === targetId);
    const pos = fanPositions(t.readHand.length)[ui.targeting.cardIndex];
    if (s && pos) {
      const [x2, y2] = placeCenter(spotFor(s.seat, n));
      const x1 = pos.x + 58;
      const y1 = pos.y - 30;
      aim = (
        <svg className="aim" width="1600" height="900" viewBox="0 0 1600 900" aria-hidden="true">
          <defs>
            <marker
              id="aim-head"
              orient="auto"
              markerWidth="6"
              markerHeight="6"
              refX="3"
              refY="3"
              overflow="visible"
            >
              <path d="M0 0 L6 3 L0 6 Z" fill="#63D2BE" />
            </marker>
          </defs>
          <path
            d={`M${x1} ${y1} C ${x1 - 30} ${y1 - 140}, ${x2 + (x1 - x2) * 0.3} ${y2 + 60}, ${x2} ${y2 + 40}`}
            fill="none"
            stroke="#63D2BE"
            strokeWidth="2.5"
            strokeDasharray="8 8"
            markerEnd="url(#aim-head)"
          />
        </svg>
      );
    }
  }

  const dealerPos = h.button === JACK_SEAT ? JACK_DEALER : spotFor(h.button, n).dealer;

  return (
    <div className={`table-screen ${shake ? 'shake' : ''}`} key={shake}>
      <div className="table-glow" aria-hidden="true" />
      {t.sitters.map((s) => (
        <SitterArt key={s.id} g={g} t={t} s={s} spot={spotFor(s.seat, n)} onPick={onPick} />
      ))}
      <div className="felt" aria-hidden="true" />
      <div className="felt-line" aria-hidden="true" />
      <svg
        aria-hidden="true"
        width="420"
        height="240"
        viewBox="0 0 420 240"
        style={{ position: 'absolute', left: 590, top: 420, opacity: 0.09, pointerEvents: 'none' }}
        fill="none"
        stroke="#EBD493"
        strokeWidth="2"
      >
        <path d="M210 6 L414 120 L210 234 L6 120 Z" />
        <path d="M110 120 C 150 66, 270 66, 310 120 C 270 174, 150 174, 110 120 Z" />
        <circle cx="210" cy="120" r="24" />
        <circle cx="210" cy="120" r="8" fill="#EBD493" />
      </svg>
      {settings.atmosphere && (
        <Fog
          banks={[
            { x: -200, y: 620, w: 900, h: 240, a: 0.12, dur: 30 },
            { x: 900, y: 640, w: 900, h: 220, a: 0.1, dur: 36, reverse: true },
          ]}
        />
      )}

      {t.sitters.map((s) => {
        const spot = spotFor(s.seat, n);
        return (
          <div key={s.id}>
            <PlaceCard g={g} t={t} s={s} spot={spot} onPick={onPick} />
            <CallWidget g={g} t={t} s={s} spot={spot} onPick={onPick} />
            <Tells g={g} t={t} s={s} spot={spot} />
            <ShowdownCards t={t} s={s} spot={spot} />
          </div>
        );
      })}

      <div
        className="dealer-btn"
        style={{ left: dealerPos[0], top: dealerPos[1] }}
        aria-label="Dealer button"
        role="img"
      >
        D
      </div>

      {potNow > 0 && <ChipStacks x={728} y={360} scale={0.85} />}
      <div className="pot-label" role="status">
        POT {fmt(potNow)}
      </div>

      <div className="board" role="group" aria-label="Community cards">
        {Array.from({ length: 5 }, (_, i) => {
          const c = h.board[i];
          return c === undefined ? (
            <CardSlot key={`slot${i}`} />
          ) : (
            <PlayingCard key={c} card={c} className="deal-in" />
          );
        })}
      </div>

      <div className="hand-label" role="status">
        <span className={showResult ? `result ${resultCls}` : ''}>{label}</span>
      </div>
      <div className="jack-cards" role="group" aria-label="Your cards">
        {jack.hole.map((c, i) => (
          <PlayingCard
            key={c}
            card={c}
            width={100}
            label={`Your card: ${cardName(c)}`}
            highlight={isLive(jack)}
            dim={jack.folded}
            className="deal-in"
            style={{
              position: 'absolute',
              left: i * 116,
              top: 0,
              transform: `rotate(${i ? 6 : -7}deg)`,
              filter:
                'drop-shadow(0 10px 16px rgba(0,0,0,0.6)) drop-shadow(0 0 10px rgba(201,162,78,0.35))',
            }}
          />
        ))}
      </div>
      {jack.bet > 0 && t.phase !== 'handover' && t.phase !== 'over' && (
        <div className="jack-bet">YOUR BET {fmt(jack.bet)}</div>
      )}
      <CardToast />

      <ScoreHud t={t} />
      <ItemsHud g={g} />
      <MirrorHud g={g} t={t} />
      <ReadHand t={t} onPlay={onPlay} />
      <ActionBar g={g} t={t} />
      {aim}
      <CallPops t={t} />

      <button
        type="button"
        className="icon-btn"
        style={{ left: 262, top: 832 }}
        onClick={() => setUi({ settings: true })}
      >
        SETTINGS
      </button>
      <button
        type="button"
        className="icon-btn"
        style={{ left: 382, top: 832 }}
        onClick={toTitle}
        data-tip="Back to the title. Your run is saved."
      >
        SALON
      </button>

      {ui.provoke && (
        <VicePicker
          t={t}
          sitterId={ui.provoke.sitterId}
          onCancel={() => setUi({ provoke: null })}
          onPick={(v) => {
            const p = ui.provoke!;
            act((gg) => void playCard(gg, p.cardIndex, p.sitterId, v));
            setUi({ provoke: null });
          }}
        />
      )}

      <TutorialTip g={g} t={t} />
      <PayoutOverlay t={t} />
      {ui.dossier && (
        <Dossier t={t} sitterId={ui.dossier} onClose={() => setUi({ dossier: null })} />
      )}
      {ui.dev && <DevPanel g={g} />}
      <TableOver g={g} t={t} onTitle={toTitle} onAgain={() => newRun()} />

      <Vignette strength={0.5} />
      {settings.atmosphere && <Grain opacity={0.22} />}
    </div>
  );
}
