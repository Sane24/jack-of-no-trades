import type { Battle } from '../../core/battle/types';
import type { GameState } from '../../core/game';
import { revealedCount } from '../../core/reads';
import { useStore } from '../../state/store';

interface TipDef {
  id: string;
  step: string;
  title: string;
  text: string;
  x: number;
  y: number;
  when: (g: GameState, b: Battle) => boolean;
}

// in the order of design/Flow05-TurnLoop.html, then the Dossier and the two endings
const TIPS: TipDef[] = [
  {
    id: 'draw',
    step: '1 · DRAW',
    title: 'Every card has two uses',
    text: 'You draw 5 and Nerve refills to 3. Click a card to cast its ability, or drag it up to commit it to a poker Hand.',
    x: 270,
    y: 500,
    when: (_g, b) => b.phase === 'player',
  },
  {
    id: 'watch',
    step: '2 · WATCH',
    title: 'Tells',
    text: 'Each turn she shows a tell about her next move. Some lie. S types mostly tell the truth; N types bluff more.',
    x: 1230,
    y: 330,
    when: (g) => g.events.some((e) => e.type === 'tell'),
  },
  {
    id: 'callit',
    step: '3 · CALL IT',
    title: 'Predict her move',
    text: 'Pick PRESS, GUARD or PROBE. A right call is +1 Insight and counters her move. A wrong call costs 1. Know 2 of her letters and the odds appear.',
    x: 960,
    y: 66,
    when: (_g, b) => b.phase === 'player',
  },
  {
    id: 'act',
    step: '4 · ACT',
    title: 'Cast or commit',
    text: 'Casting spends Nerve: Cold Read reveals one of her letters. Committing is free: the card scores its rank and suit in your Hand.',
    x: 270,
    y: 500,
    when: (_g, b) => b.phase === 'player' && b.turn >= 1,
  },
  {
    id: 'strike',
    step: '5 · STRIKE',
    title: 'Hands spend Insight',
    text: 'One Hand or Claim per turn. Pressure = (base + ranks) × Insight. Playing resets Insight to 1, so read for a turn or two, then cash in.',
    x: 1100,
    y: 470,
    when: (_g, b) => b.committed.length > 0,
  },
  {
    id: 'theyact',
    step: '6 · THEY ACT',
    title: 'Right calls counter',
    text: 'A countered PRESS hurts half. A countered GUARD is ignored by your next Hand. A countered PROBE shows you her next move.',
    x: 960,
    y: 66,
    when: (g) => g.events.some((e) => e.type === 'act'),
  },
  {
    id: 'gift',
    step: 'HER HOOK',
    title: 'Her gift',
    text: 'Penhallow slipped you a Cup of Tea. Cast it or commit it. If it ends up discarded, her Pride tilts her.',
    x: 270,
    y: 500,
    when: (_g, b) => b.phase === 'player' && b.piles.hand.some((c) => !!c.gift),
  },
  {
    id: 'dossier',
    step: 'THE DOSSIER',
    title: 'Lock a read',
    text: 'Click her place card. Lock 3 right letters to Read her (+2 per right call). Lock all 4 plus her Vice to Understand her.',
    x: 960,
    y: 330,
    when: (_g, b) => b.foes.some((f) => revealedCount(f.dossier) >= 2),
  },
  {
    id: 'endings',
    step: 'TWO WAYS TO WIN',
    title: 'Break or Understand',
    text: 'Break her Composure for coin. Or Understand her: harder, ends in peace, and earns her Trade and her story.',
    x: 960,
    y: 330,
    when: (_g, b) => b.turn >= 3,
  },
];

export function TutorialTip({ g, b }: { g: GameState; b: Battle }) {
  const settings = useStore((s) => s.settings);
  const ui = useStore((s) => s.ui);
  const seeTip = useStore((s) => s.seeTip);
  const setSettings = useStore((s) => s.setSettings);
  if (!b.tutorial || !settings.tutorial || ui.dossier || ui.dev || ui.claimPicker) return null;
  if (b.phase === 'won' || b.phase === 'lost' || b.phase === 'liar') return null;
  const tip = TIPS.find((t) => !settings.seenTips.includes(t.id) && t.when(g, b));
  if (!tip) return null;
  return (
    <div
      className="tip"
      style={{ left: tip.x, top: tip.y }}
      role="note"
      aria-label={`Tip: ${tip.title}`}
    >
      <span className="tip-step">{tip.step}</span>
      <h3>{tip.title}</h3>
      <div>{tip.text}</div>
      <div className="tip-actions">
        <button type="button" onClick={() => setSettings({ tutorial: false })}>
          Skip tips
        </button>
        <button type="button" className="primary" onClick={() => seeTip(tip.id)}>
          Got it
        </button>
      </div>
    </div>
  );
}
