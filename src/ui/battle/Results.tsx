import { sitterDef } from '../../core/content/sitters';
import { storyPage } from '../../core/content/story';
import { TRADES } from '../../core/content/trades';
import { SUIT_COLORS } from '../../core/cards/playing';
import { pickReward } from '../../core/run/rewards';
import { leaveBattle } from '../../core/run/map';
import { KEEPSAKES } from '../../core/content/keepsakes';
import { TradeSwap } from './Items';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { VICE_NAMES, typeCode } from '../../core/sitters/profile';
import { useStore } from '../../state/store';
import { BattleCard } from './BattleCard';

function CrackedMask() {
  return (
    <svg aria-hidden="true" width="200" height="150" viewBox="0 0 64 48">
      <path
        d="M4 12 C 4 4, 28 4, 32 12 C 36 4, 60 4, 60 12 C 60 28, 44 40, 32 32 C 20 40, 4 28, 4 12 Z"
        fill="#E9E1CF"
      />
      <ellipse cx="19" cy="17" rx="6" ry="3.4" fill="#17130f" />
      <ellipse cx="45" cy="17" rx="6" ry="3.4" fill="#17130f" />
      <path d="M32 6 L29 16 L34 22 L30 30 L33 36" fill="none" stroke="#E0533F" strokeWidth="1.4" />
      <path d="M29 16 L22 22 M34 22 L42 26" fill="none" stroke="#2A2124" strokeWidth="0.9" />
    </svg>
  );
}

function SetDownMask() {
  return (
    <svg aria-hidden="true" width="220" height="150" viewBox="0 0 72 48">
      <ellipse cx="36" cy="40" rx="30" ry="5" fill="#0b1a17" />
      <path
        d="M10 30 C 10 22, 32 20, 36 26 C 40 20, 62 22, 62 30 C 60 38, 46 42, 36 38 C 26 42, 12 38, 10 30 Z"
        fill="#E9E1CF"
      />
      <ellipse cx="24" cy="30" rx="5" ry="2.4" fill="#17130f" />
      <ellipse cx="48" cy="30" rx="5" ry="2.4" fill="#17130f" />
      <path d="M36 8 C 40 14, 40 18, 36 22" fill="none" stroke="#63D2BE" strokeWidth="1.2" />
    </svg>
  );
}

export function Results({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  const r = g.reward;
  if (!r) return null;
  const understand = r.understood.length > 0;
  const id = (understand ? r.understood : r.broken)[0];
  const f = b.foes.find((x) => x.id === id)!;
  const def = sitterDef(id);
  const he = def.pronoun === 'she' ? 'She' : 'He';
  const trade = r.trade ? TRADES[r.trade] : null;
  const page = understand ? storyPage(id, 1) : undefined;

  const boss = b.kind === 'boss';
  const cardPick = !r.cards.length ? null : (
    <>
      <span className="hud-label">{r.picked ? 'CARD TAKEN' : 'PICK 1 OF 3 CARDS'}</span>
      <div className="reward-cards">
        {r.cards.map((c, i) => (
          <BattleCard
            key={i}
            card={c}
            disabled={r.picked}
            onClick={() => act((gg) => pickReward(gg, i))}
            tip="Add this card to your deck for the rest of the run."
          />
        ))}
      </div>
      {!r.picked && (
        <button type="button" className="btn" onClick={() => act((gg) => pickReward(gg, null))}>
          Skip the card
        </button>
      )}
    </>
  );

  return (
    <div
      className={`result-screen ${understand ? 'understand' : 'break'}`}
      role="dialog"
      aria-label={understand ? 'Understood' : 'Broken'}
    >
      <span className="result-pill">
        {understand
          ? `YOU UNDERSTOOD ${def.pronoun === 'she' ? 'HER' : 'HIM'}`
          : `YOU BROKE ${r.broken.length > 1 ? 'THEM' : def.pronoun === 'she' ? 'HER' : 'HIM'}`}
      </span>
      <h2 className="result-title">{understand ? 'Understand' : 'Break'}</h2>
      <p className="result-sub">
        {understand
          ? `${typeCode(f.profile)}, ${VICE_NAMES[f.profile.vice]}. ${he} sets ${def.pronoun === 'she' ? 'her' : 'his'} mask down.`
          : r.broken.length > 1
            ? 'Composure 0, both of them. They crack and leave the table.'
            : `Composure 0. ${he} cracks and leaves the table.`}
      </p>
      <div className="result-mid">
        <div className="result-art">
          {understand ? <SetDownMask /> : <CrackedMask />}
          {understand && trade && (
            <span className="trade-card" style={{ borderTopColor: SUIT_COLORS[trade.suit] }}>
              <span className="code">{trade.code}</span>
              <span className="name">{trade.name}</span>
              <span className="text">{trade.text}</span>
            </span>
          )}
        </div>
        {understand && page && (
          <div className="story-box">
            <h4>Almanac · {page.title}</h4>
            {page.text}
          </div>
        )}
      </div>
      <div className="result-chips">
        {r.understanding > 0 && (
          <span className="result-chip teal">+{r.understanding} UNDERSTANDING</span>
        )}
        <span className="result-chip gold">+{r.coin} COIN</span>
        {r.keepsake && (
          <span className="result-chip gold" data-tip={KEEPSAKES[r.keepsake].text}>
            KEEPSAKE: {KEEPSAKES[r.keepsake].name.toUpperCase()}
          </span>
        )}
        {r.tradePending && <span className="result-chip teal">SLOTS FULL: SWAP BELOW</span>}
        {r.broken.map((bid) => (
          <span key={bid} className="result-chip">
            ALMANAC: {sitterDef(bid).short.toUpperCase()}, BROKEN
          </span>
        ))}
        {understand &&
          r.understood.slice(1).map((uid) => (
            <span key={uid} className="result-chip teal">
              ALSO UNDERSTOOD: {sitterDef(uid).short.toUpperCase()}
            </span>
          ))}
      </div>
      {cardPick}
      <p className="result-foot">
        {understand
          ? `Harder. Ends in peace. You keep a piece of ${def.pronoun === 'she' ? 'her' : 'him'}.`
          : `Fast. Pays coin. ${r.broken.length > 1 ? 'They' : he} will remember it.`}
      </p>
      <TradeSwap g={g} />
      {r.picked && !r.tradePending && (
        <div className="action-row">
          <button type="button" className="btn btn-primary" onClick={() => act(leaveBattle)}>
            {boss ? 'The end of the Spread' : 'Back to the map'}
          </button>
        </div>
      )}
    </div>
  );
}
