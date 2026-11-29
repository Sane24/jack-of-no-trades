import { CARDS_NEEDED, handBase, readHand } from '../../core/cards/hands';
import { CATEGORY_NAMES } from '../../core/cards/evaluator';
import { sitterDef } from '../../core/content/sitters';
import {
  activeFoes,
  canBurnMoon,
  challengeChance,
  hasKeepsake,
  committedCards,
  endTurn,
  foeById,
  placeClaim,
  playHand,
  resolveLiar,
} from '../../core/battle/battle';
import { isTruthfulClaim } from '../../core/battle/claims';
import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { useStore } from '../../state/store';
import { PlayingCard } from '../art/Cards';
import { BattleCard } from './BattleCard';
import { handTargetId } from './targets';
import { CARD_DEFS } from '../../core/content/cards';
import { pct } from '../text';

export function Buttons({ b }: { b: Battle }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const mine = b.phase === 'player';
  const hasCards = b.committed.length > 0;
  const target = handTargetId(b, ui);
  const mustAim = activeFoes(b).length > 1 && hasCards;
  return (
    <div className="bt-buttons">
      <button
        type="button"
        className="btn btn-primary"
        disabled={!mine || !hasCards || b.turnFx.handPlayed}
        onClick={() => act((g) => playHand(g, target))}
        data-tip={`Play your committed cards as a poker Hand (P). Spends your Insight.${mustAim ? ` Aimed at ${sitterDef(target!).short}: click another place card to switch.` : ''}`}
      >
        Play Hand
      </button>
      <button
        type="button"
        className="btn btn-risky"
        disabled={!mine || !hasCards || b.turnFx.handPlayed}
        onClick={() => setUi({ claimPicker: true })}
        data-tip="Place your committed cards face down and declare a hand. They may call Liar."
      >
        Claim
      </button>
      <button
        type="button"
        className="btn"
        disabled={!mine}
        onClick={() => act(endTurn)}
        data-tip="End your turn (E). Cards left in hand are discarded, then the sitters act."
      >
        End Turn
      </button>
    </div>
  );
}

export function Piles({ g, b }: { g: GameState; b: Battle }) {
  const setUi = useStore((s) => s.setUi);
  const top = b.piles.draw.at(-1);
  return (
    <>
      {hasKeepsake(g, 'markedDeck') && top && (
        <div
          className="marked-top"
          data-tip={`Marked Deck: your next draw is the ${CARD_DEFS[top.def].name}.`}
        >
          NEXT <PlayingCard card={(top.rank - 2) * 4 + top.suit} width={34} />{' '}
          {CARD_DEFS[top.def].name.toUpperCase()}
        </div>
      )}
      <button
        type="button"
        className="deck-btn"
        onClick={() => setUi({ pileView: 'deck' })}
        data-tip="Every card in your deck for this run."
      >
        DECK {g.run.deck.length}
      </button>
      <div className="piles">
        <button
          type="button"
          className="pile"
          onClick={() => setUi({ pileView: 'draw' })}
          aria-label={`Draw pile, ${b.piles.draw.length} cards`}
        >
          {b.piles.draw.length ? <span className="back" /> : <span className="empty" />}
          DRAW {b.piles.draw.length}
        </button>
        <button
          type="button"
          className="pile"
          onClick={() => setUi({ pileView: 'discard' })}
          aria-label={`Discard pile, ${b.piles.discard.length} cards`}
        >
          <span className="empty" />
          DISCARD {b.piles.discard.length}
        </button>
      </div>
    </>
  );
}

export function PileView({ g, b }: { g: GameState; b: Battle }) {
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  if (!ui.pileView) return null;
  const byName = (x: { def: string; rank: number }, y: { def: string; rank: number }) =>
    x.def.localeCompare(y.def) || x.rank - y.rank;
  // the draw pile is shown sorted so it doesn't give away the order
  const cards =
    ui.pileView === 'draw'
      ? [...b.piles.draw].sort(byName)
      : ui.pileView === 'deck'
        ? [...g.run.deck].sort(byName).map((c, i) => ({ ...c, uid: -1 - i }))
        : b.piles.discard;
  const title =
    ui.pileView === 'draw' ? 'Draw pile' : ui.pileView === 'deck' ? 'Your deck' : 'Discard pile';
  return (
    <div
      className="overlay"
      onClick={() => setUi({ pileView: null })}
      role="dialog"
      aria-label={`${ui.pileView} pile`}
    >
      <div className="pile-view" onClick={(e) => e.stopPropagation()}>
        <h3>
          {title} · {cards.length}
        </h3>
        {cards.length === 0 && <p style={{ color: 'var(--bone-faint)', fontSize: 18 }}>Empty.</p>}
        {cards.map((c) => (
          <BattleCard key={c.uid} card={c} disabled />
        ))}
        <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={() => setUi({ pileView: null })}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClaimPicker({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  if (!ui.claimPicker || b.phase !== 'player') return null;
  const cards = committedCards(b);
  const real = readHand(cards).category;
  const target = handTargetId(b, ui);
  const name = target ? sitterDef(target).short : '';
  const foe = b.foes.find((f) => f.id === target);
  // exact odds only once you've read them; before that it would give their mask away
  const showOdds = !!foe && (foe.read || foe.status === 'understood');
  const painter = g.run.trades.includes('ISFP');
  const choose = (cat: number) => {
    setUi({ claimPicker: false });
    act((g) => placeClaim(g, cat, target, ui.forceLiar ? true : undefined));
  };
  return (
    <div className="claim-picker" role="dialog" aria-label="Declare a hand">
      <h3>Claim a hand to {name}</h3>
      <p>
        {cards.length} card{cards.length > 1 ? 's' : ''} face down. Only you know it's really{' '}
        {CATEGORY_NAMES[real].toLowerCase()}. If they accept, it scores as declared.
        {painter ? ' ISFP The Painter: they challenge 30% less.' : ''}
        {foe && foe.suspicion
          ? ` ${name} has caught you ${foe.suspicion} time${foe.suspicion > 1 ? 's' : ''}.`
          : ''}
      </p>
      {CATEGORY_NAMES.map((label, cat) => {
        const impossible = cards.length < CARDS_NEEDED[cat];
        const truthful = isTruthfulClaim(cards, cat);
        return (
          <button
            key={label}
            type="button"
            className={`claim-option ${impossible ? 'impossible' : truthful ? 'true' : ''}`}
            onClick={() => choose(cat)}
          >
            {label}
            <small>
              BASE {handBase(cat)} ·{' '}
              {impossible ? 'IMPOSSIBLE, ALMOST ALWAYS CALLED' : truthful ? 'TRUE' : 'A BLUFF'}
              {showOdds && foe
                ? ` · CALLED ${pct(challengeChance(g, foe, cat, cards.length))}`
                : ''}
            </small>
          </button>
        );
      })}
      <button
        type="button"
        className="btn"
        style={{ gridColumn: '1 / -1' }}
        onClick={() => setUi({ claimPicker: false })}
      >
        Never mind
      </button>
    </div>
  );
}

const QUOTES = [
  'Nobody holds that, dear. Not tonight.',
  "I've watched your hands all evening. Show me.",
  'You say that a little too easily.',
];

export function LiarOverlay({ g, b }: { g: GameState; b: Battle }) {
  const act = useStore((s) => s.act);
  if (b.phase !== 'liar' || !b.claim) return null;
  const claim = b.claim;
  const f = foeById(b, claim.targetId);
  const def = sitterDef(f.id);
  const real = readHand(claim.cards);
  const truthful = real.category >= claim.declared;
  const moon = canBurnMoon(g);
  return (
    <div className="liar" role="alertdialog" aria-label={`${def.name} calls Liar`}>
      <span className="who">{def.name.toUpperCase()} CALLS</span>
      <span className="liar-word">Liar!</span>
      <span className="quote">"{QUOTES[claim.cards.length % QUOTES.length]}"</span>
      <div className="liar-claim">
        <div className="col">
          <span className="k">YOUR CLAIM</span>
          <span className="v">{CATEGORY_NAMES[claim.declared]}</span>
        </div>
        <div className="col">
          <span className="k">ONLY YOU SEE · {real.label.toUpperCase()}</span>
          <div className="liar-cards">
            {claim.cards.map((c) => (
              <PlayingCard key={c.uid} card={(c.rank - 2) * 4 + c.suit} width={64} />
            ))}
          </div>
        </div>
        <div className="col">
          <span className="k">SELF</span>
          <span className="v" style={{ color: 'var(--bone)' }}>
            {g.run.self}/{g.run.maxSelf}
          </span>
        </div>
      </div>
      <div className="liar-choices">
        <button
          type="button"
          className="liar-choice"
          onClick={() => act((x) => resolveLiar(x, 'show'))}
        >
          <span className="t">Show</span>
          <span className="c">{truthful ? 'IT IS TRUE' : 'COST · 10 STRAIN'}</span>
          <span className="d">
            {truthful
              ? 'Turn them over. They take double Pressure through their Guard and are Exposed.'
              : 'Turn them over. You take 10 Strain through your Guard. They trust you less.'}
          </span>
        </button>
        <button
          type="button"
          className="liar-choice"
          onClick={() => act((x) => resolveLiar(x, 'double'))}
        >
          <span className="t">Double down</span>
          <span className="c">{truthful ? 'RISK · NONE, IF THEY HOLD' : 'RISK · 20 STRAIN'}</span>
          <span className="d">
            Repeat the claim. They may back off: it scores and you gain +2 Insight. If they hold, a
            lie costs 20, the truth hits triple.
          </span>
        </button>
        {moon && (
          <button
            type="button"
            className="liar-choice"
            onClick={() => act((x) => resolveLiar(x, 'moon'))}
          >
            <span className="t">Burn The Moon</span>
            <span className="c">COST · ARCANA XVIII</span>
            <span className="d">The cards stay hidden. Your claim stands, once.</span>
          </button>
        )}
      </div>
    </div>
  );
}
