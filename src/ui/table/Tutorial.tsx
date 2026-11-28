import type { GameState } from '../../core/game';
import { revealedCount } from '../../core/reads';
import type { TableState } from '../../core/table/session';
import { useStore } from '../../state/store';

interface TipDef {
  id: string;
  title: string;
  text: string;
  x: number;
  y: number;
  when: (g: GameState, t: TableState) => boolean;
}

const TIPS: TipDef[] = [
  {
    id: 'predict',
    title: 'Call it',
    text: 'Before each street, guess what each sitter does next: Fold, Call or Raise. A right call is +1 Insight. A wrong one costs 1. You can also leave it blank.',
    x: 480,
    y: 120,
    when: (_g, t) => t.phase === 'callit',
  },
  {
    id: 'tells',
    title: 'Tells',
    text: 'Sitters leak tells about their type. Most are honest, about one in five lie. Two on the same side mark a lean on their place card.',
    x: 40,
    y: 496,
    when: (g) => g.events.some((e) => e.type === 'tell'),
  },
  {
    id: 'reads',
    title: 'Read cards',
    text: 'Read cards cost Nerve. Click one, then click a sitter. Cold Read reveals a letter for sure. Know two letters and the odds appear.',
    x: 880,
    y: 560,
    when: (_g, t) => t.phase === 'callit' && t.readHand.length > 0,
  },
  {
    id: 'dossier',
    title: 'The Dossier',
    text: 'Click a place card (or press D) to open the Dossier: every tell, the evidence on each letter, their likely Vice and your past calls.',
    x: 40,
    y: 496,
    when: (_g, t) =>
      t.sitters.some((s) => revealedCount(s.dossier) > 0 || s.dossier.tells.length >= 2),
  },
  {
    id: 'insight',
    title: 'Insight',
    text: 'Insight multiplies your winnings. It carries over between hands until you win a pot. Folding keeps it, so fold weak hands and keep reading.',
    x: 40,
    y: 160,
    when: (g) => g.events.some((e) => e.type === 'call' && e.right),
  },
  {
    id: 'payout',
    title: 'Payout',
    text: 'You score Stakes × Insight, then Insight drops back to 1. Reach the quota before the hands run out.',
    x: 40,
    y: 160,
    when: (_g, t) => t.phase === 'handover' && !!t.summary && t.summary.payout > 0,
  },
];

export function TutorialTip({ g, t }: { g: GameState; t: TableState }) {
  const settings = useStore((s) => s.settings);
  const ui = useStore((s) => s.ui);
  const seeTip = useStore((s) => s.seeTip);
  const setSettings = useStore((s) => s.setSettings);
  if (!settings.tutorial || ui.dossier || ui.dev || t.phase === 'over') return null;
  const tip = TIPS.find((x) => !settings.seenTips.includes(x.id) && x.when(g, t));
  if (!tip) return null;
  return (
    <div
      className="tip"
      style={{ left: tip.x, top: tip.y }}
      role="note"
      aria-label={`Tip: ${tip.title}`}
    >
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
