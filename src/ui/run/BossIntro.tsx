import { BALANCE } from '../../core/content/balance';
import type { GameState } from '../../core/game';
import { beginBoss } from '../../core/run/map';
import { AXES } from '../../core/sitters/profile';
import { useStore } from '../../state/store';
import { RunBackdrop, RunBar } from './RunBar';

// X Outcome (design/Boss.html)
export function BossIntro({ g }: { g: GameState }) {
  const act = useStore((s) => s.act);
  const boss = g.run.boss;
  return (
    <div className="run-screen">
      <RunBackdrop />
      <RunBar g={g} />
      <div
        className="stop-body"
        style={{ top: 90, gap: 60, alignItems: 'center', justifyContent: 'center' }}
      >
        <img
          className="tarot"
          src="tarot/m02.jpg"
          alt="The High Priestess, 1909 tarot"
          style={{ width: 330, height: 560, flex: 'none' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: 680 }}>
          <div>
            <div className="run-kicker">SPREAD I · OUTCOME · ARCANA II</div>
            <h1 className="run-title" style={{ fontSize: 76 }}>
              The High Priestess
            </h1>
            <p className="run-sub">Madame Solenne, who reads you back.</p>
          </div>
          <div className="boss-rule">
            <h4>The Veil</h4>
            <p>
              She shows no tells at all. You read her only from what she plays. She cannot be
              Understood behind the Veil.
            </p>
            <h4 style={{ marginTop: 12 }}>At half: She Reads You Back</h4>
            <p>
              She changes 2 letters of her mask, her tells come back, and she probes every other
              turn to Expose your cards. Her Vice never changes.
            </p>
          </div>
          <div className="boss-stats">
            <span>
              <span className="hud-label">COMPOSURE</span>
              <b>{BALANCE.tiers.boss.composure[0]}</b>
            </span>
            <span>
              <span className="hud-label">HER MASK</span>
              <span className="letter-tiles">
                {AXES.map((a, i) => (
                  <span
                    key={a}
                    className={`letter-tile ${boss.studied.includes(a) ? 'known' : ''}`}
                  >
                    {boss.studied.includes(a) ? boss.mask[i] : '?'}
                  </span>
                ))}
              </span>
            </span>
            <span>
              <span className="hud-label">VICE</span>
              <b>?</b>
            </span>
          </div>
          {boss.hint && <p className="stop-note">{boss.hint}</p>}
          <p className="run-sub" style={{ fontStyle: 'normal' }}>
            Understand her and take her Trade, <b>INFJ The Oracle</b>, and her Keepsake,{' '}
            <b>Solenne's Veil</b>. Break her for a Keepsake and coin.
          </p>
          <div className="stop-actions">
            <button type="button" className="btn btn-primary" onClick={() => act(beginBoss)}>
              Take your seat
            </button>
          </div>
          <span className="stop-note" style={{ fontSize: 14 }}>
            Tarot art by Pamela Colman Smith, 1909, public domain.
          </span>
        </div>
      </div>
    </div>
  );
}
