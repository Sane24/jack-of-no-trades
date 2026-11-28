import { BlankJack, ChipStacks, Diamond } from '../components/BlankJack';
import { Candle, Drapes, Fog, Grain, Vignette } from '../components/Atmosphere';
import './title.css';

interface Props {
  continueLabel: string | null;
  onBegin: () => void;
  onContinue: () => void;
  onSettings: () => void;
}

export function TitleScreen({ continueLabel, onBegin, onContinue, onSettings }: Props) {
  return (
    <div className="title-screen">
      <div aria-hidden="true" className="title-beam" />
      <div aria-hidden="true" className="glow title-halo" />
      <Drapes />
      <Fog
        banks={[
          { x: -220, y: 560, w: 1000, h: 260, a: 0.22, dur: 24 },
          { x: 640, y: 600, w: 1100, h: 240, a: 0.18, dur: 31, reverse: true },
          { x: 240, y: 380, w: 900, h: 220, a: 0.1, dur: 38 },
        ]}
      />
      <div aria-hidden="true" className="title-felt" />
      <div aria-hidden="true" className="title-card-shadow" />
      <Candle x={246} y={628} w={24} h={122} speed={2.4} />
      <Candle x={292} y={672} w={20} h={78} speed={3.1} />
      <Candle x={1430} y={648} w={22} h={100} speed={2.7} />
      <ChipStacks x={1270} y={700} />

      <BlankJack className="float title-jack" />

      <div className="title-block">
        <p className="title-kicker">A roguelite of reading people</p>
        <h1 className="title-jack-word">Jack</h1>
        <div className="title-sub">
          <span className="title-rule" />
          <Diamond />
          <span className="title-of">of no trades</span>
          <Diamond />
          <span className="title-rule" />
        </div>
        <p className="title-tag">Read them. Become them. Don't get caught.</p>
      </div>

      <nav aria-label="Main menu" className="title-menu">
        <button type="button" className="title-item title-item-main" onClick={onBegin}>
          <Diamond size={14} color="#63D2BE" />
          <span>Begin the Night</span>
        </button>
        <button
          type="button"
          className="title-item"
          onClick={onContinue}
          disabled={!continueLabel}
          aria-disabled={!continueLabel}
        >
          <span>Continue</span>
          {continueLabel && <span className="title-item-note">{continueLabel}</span>}
        </button>
        <button type="button" className="title-item" onClick={onSettings}>
          Settings
        </button>
      </nav>

      <p className="title-credit">Tarot art by Pamela Colman Smith, 1909, public domain.</p>

      <Vignette strength={0.6} />
      <Grain opacity={0.3} />
    </div>
  );
}
