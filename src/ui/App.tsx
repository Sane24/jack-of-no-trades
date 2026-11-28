import type { CSSProperties } from 'react';
import { useStore } from '../state/store';
import { SettingsPanel } from './components/SettingsPanel';
import { Stage } from './components/Stage';
import { TooltipLayer } from './components/Tooltip';
import { TitleScreen } from './screens/TitleScreen';

export function App() {
  const settings = useStore((s) => s.settings);
  const showSettings = useStore((s) => s.ui.settings);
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
        <TitleScreen
          continueLabel={null}
          onBegin={() => undefined}
          onContinue={() => undefined}
          onSettings={() => setUi({ settings: true })}
        />
        {showSettings && <SettingsPanel />}
        <TooltipLayer />
      </div>
    </Stage>
  );
}
