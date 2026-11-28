import type { CSSProperties } from 'react';
import { useStore } from '../state/store';
import { BattleScreen } from './battle/BattleScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { Stage } from './components/Stage';
import { TooltipLayer } from './components/Tooltip';
import { TitleScreen } from './screens/TitleScreen';

export function App() {
  const screen = useStore((s) => s.screen);
  const game = useStore((s) => s.game);
  const runKey = useStore((s) => s.runKey);
  const savedLabel = useStore((s) => s.savedLabel);
  const settings = useStore((s) => s.settings);
  const showSettings = useStore((s) => s.ui.settings);
  const newRun = useStore((s) => s.newRun);
  const continueRun = useStore((s) => s.continueRun);
  const setUi = useStore((s) => s.setUi);

  const cls = [
    settings.reducedMotion ? 'reduced-motion' : '',
    settings.atmosphere ? '' : 'no-atmos',
  ].join(' ');
  return (
    <Stage className={cls}>
      <div
        style={
          { position: 'absolute', inset: 0, '--text-scale': settings.textScale } as CSSProperties
        }
      >
        {screen === 'title' && (
          <TitleScreen
            continueLabel={savedLabel}
            onBegin={() => newRun()}
            onContinue={continueRun}
            onSettings={() => setUi({ settings: true })}
          />
        )}
        {screen === 'battle' && game?.battle && <BattleScreen key={runKey} />}
        {showSettings && <SettingsPanel />}
        <TooltipLayer />
      </div>
    </Stage>
  );
}
