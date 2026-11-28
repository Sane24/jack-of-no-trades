import { useState } from 'react';
import { botStep, makeBot } from '../../core/bots';
import { READ_CARDS, REWARD_POOL, STARTING_DECK } from '../../core/content/cards';
import { sitterDef } from '../../core/content/sitters';
import { BALANCE } from '../../core/content/balance';
import type { GameState } from '../../core/game';
import { ROMAN, typeCode } from '../../core/sitters/profile';
import { tilt } from '../../core/table/session';
import { useStore } from '../../state/store';
import './dev.css';

export function DevPanel({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const newRun = useStore((s) => s.newRun);
  const [seedText, setSeedText] = useState(String(g.seed));
  const t = g.table!;

  const autoplay = (all: boolean) =>
    act((gg) => {
      const bot = makeBot('reader', gg.seed + gg.table!.handNo);
      const start = gg.table!.handNo;
      let n = 0;
      while (n++ < 3000) {
        const tt = gg.table!;
        if (tt.phase === 'over') break;
        if (!all && tt.phase === 'handover' && tt.handNo >= start) break;
        botStep(gg, bot);
      }
    });

  return (
    <aside className="dev" role="dialog" aria-label="Dev panel">
      <div className="dev-head">
        <b>DEV</b>
        <button type="button" onClick={() => setUi({ dev: false })} aria-label="Close dev panel">
          ×
        </button>
      </div>
      <div className="dev-row">
        <span>SEED {g.seed}</span>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(String(g.seed)).catch(() => undefined)}
        >
          Copy
        </button>
      </div>
      <div className="dev-row">
        <input value={seedText} onChange={(e) => setSeedText(e.target.value)} aria-label="Seed" />
        <button type="button" onClick={() => newRun(Number(seedText) >>> 0)}>
          Restart
        </button>
      </div>
      <label className="dev-row">
        <input
          type="checkbox"
          checked={ui.revealAll}
          onChange={(e) => setUi({ revealAll: e.target.checked })}
        />
        Reveal profiles, strength and true odds
      </label>
      <div className="dev-sub">SITTERS</div>
      {t.sitters.map((s) => (
        <div className="dev-row" key={s.id}>
          <span>
            {sitterDef(s.id).short}: {typeCode(s.profile)} {ROMAN[s.profile.vice]}{' '}
            {s.strength ? `${s.strength.bucket} ${s.strength.equity.toFixed(2)}` : ''}
          </span>
          <button
            type="button"
            onClick={() =>
              act((gg) => {
                const x = gg.table!.sitters.find((y) => y.id === s.id)!;
                tilt(gg, x);
              })
            }
          >
            Tilt
          </button>
        </div>
      ))}
      <div className="dev-sub">GIVE</div>
      <div className="dev-grid">
        <button
          type="button"
          onClick={() =>
            act((gg) => void (gg.run.shards = Math.min(BALANCE.mirror.max, gg.run.shards + 1)))
          }
        >
          +1 shard
        </button>
        <button
          type="button"
          onClick={() => act((gg) => void (gg.run.shards = Math.max(0, gg.run.shards - 1)))}
        >
          -1 shard
        </button>
        <button type="button" onClick={() => act((gg) => void (gg.table!.nerve += 1))}>
          +1 Nerve
        </button>
        <button type="button" onClick={() => act((gg) => void (gg.table!.insight += 1))}>
          +1 Insight
        </button>
        <button type="button" onClick={() => act((gg) => void (gg.table!.score += 100))}>
          +100 score
        </button>
        <button type="button" onClick={() => act((gg) => void (gg.run.coin += 5))}>
          +5 coin
        </button>
      </div>
      <div className="dev-sub">ADD READ CARD TO HAND</div>
      <div className="dev-grid">
        {[...new Set([...STARTING_DECK, ...REWARD_POOL])]
          .filter((id) => STARTING_DECK.includes(id))
          .map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => act((gg) => void gg.table!.readHand.push(id))}
            >
              {READ_CARDS[id].name.replace(' Statement', '')}
            </button>
          ))}
      </div>
      <div className="dev-sub">BOT</div>
      <div className="dev-grid">
        <button type="button" onClick={() => autoplay(false)}>
          Autoplay hand
        </button>
        <button type="button" onClick={() => autoplay(true)}>
          Autoplay table
        </button>
      </div>
      <div className="dev-foot">
        Phase {t.phase} · hand {t.handNo} · coin {g.run.coin}
      </div>
    </aside>
  );
}
