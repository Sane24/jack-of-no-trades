import type { GameState } from '../../core/game';
import { runSummary } from '../../core/run/map';
import { useStore } from '../../state/store';
import { SelfMirror } from '../art/Mirror';
import { RunBackdrop } from './RunBar';

// Flow09: Spread I cleared, or you lost yourself
export function RunEnd({ g }: { g: GameState }) {
  const newRun = useStore((s) => s.newRun);
  const toTitle = useStore((s) => s.toTitle);
  const s = runSummary(g);
  const night = g.run.runNumber;
  const buttons = (
    <div className="stop-actions">
      <button type="button" className="btn" onClick={toTitle}>
        Back to the title
      </button>
      <button type="button" className="btn btn-primary" onClick={() => newRun()}>
        Begin another Night
      </button>
    </div>
  );

  if (!s.won) {
    return (
      <div
        className="run-screen"
        style={{ zIndex: 30 }}
        role="dialog"
        aria-label="You lost yourself"
      >
        <RunBackdrop />
        <div className="end-wrap">
          <div className="end-main">
            <div className="run-kicker">RUN END · NIGHT {night}</div>
            <h1 className="end-title lost">You lost yourself</h1>
            <p className="end-quote">"Again. You looked a little more like someone that time."</p>
            <div className="end-rows">
              <div className="end-row">
                <span>WHERE</span>
                <span>{s.where}</span>
              </div>
              <div className="end-row">
                <span>YOU KEEP</span>
                <span className="teal">
                  {s.understood ? `${s.understood} understood · ` : ''}
                  {g.run.pages.length ? `${g.run.pages.length} new pages · ` : ''}
                  every Vice you found
                </span>
              </div>
              <div className="end-row">
                <span>YOU LOSE</span>
                <span>Deck, coin, Trades, Arcana</span>
              </div>
              <div className="end-row">
                <span>CALLS RIGHT</span>
                <span>{s.callsRight}%</span>
              </div>
              <div className="end-row">
                <span>BEST HAND</span>
                <span>{s.bestHand ? `${s.bestHandLabel} · ${s.bestHand}` : 'none'}</span>
              </div>
            </div>
            <p className="stop-note">A loss still pays. You come back knowing more.</p>
            {buttons}
          </div>
          <div className="end-side">
            <SelfMirror self={0} max={g.run.maxSelf} width={150} />
            <div className="end-gain">
              +{s.understanding}
              <small>UNDERSTANDING</small>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="run-screen" role="dialog" aria-label="Spread I cleared">
      <RunBackdrop tone="ink" />
      <div className="end-wrap">
        <div className="end-main">
          <div className="run-kicker">RUN END · NIGHT {night}</div>
          <h1 className="end-title">Spread I cleared</h1>
          <p className="end-quote">"Two more doors. Your face is behind the last one."</p>
          <div className="end-rows">
            <div className="end-row">
              <span>SITTERS</span>
              <span>
                <span className="teal">{s.understood} understood</span> · {s.broken} broken
              </span>
            </div>
            <div className="end-row">
              <span>TRADES</span>
              <span>{s.trades.join(' · ') || 'none'}</span>
            </div>
            <div className="end-row">
              <span>BEST HAND</span>
              <span>{s.bestHand ? `${s.bestHandLabel} · ${s.bestHand}` : 'none'}</span>
            </div>
            <div className="end-row">
              <span>CALLS RIGHT</span>
              <span>{s.callsRight}%</span>
            </div>
            <div className="end-row">
              <span>SELF LEFT</span>
              <span>
                {s.self}/{s.maxSelf}
              </span>
            </div>
          </div>
          <p className="stop-note">
            Your deck, coin and Trades end here. What you learned about people stays.
          </p>
          {buttons}
        </div>
        <div className="end-side">
          <div className="end-boss">
            <img className="tarot" src="tarot/m02.jpg" alt="The High Priestess, 1909 tarot" />
            <span className={`end-stamp ${s.boss.how === 'understood' ? '' : 'broken'}`}>
              {s.boss.how === 'understood' ? 'UNDERSTOOD' : 'BROKEN'}
            </span>
          </div>
          <span className="hud-label">SOLENNE · {s.boss.mask}, ENVY</span>
          <div className="end-gain">
            +{s.understanding}
            <small>UNDERSTANDING</small>
          </div>
          <div className="teaser">
            <span className="hud-label">LOCKED</span>
            <b>Spread II · The Present</b>
            Coming soon
          </div>
        </div>
      </div>
    </div>
  );
}
