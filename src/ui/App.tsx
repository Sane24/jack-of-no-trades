import { useState } from 'react';
import { Stage } from './components/Stage';
import { TitleScreen } from './screens/TitleScreen';

export function App() {
  const [screen, setScreen] = useState<'title' | 'table'>('title');
  return (
    <Stage>
      {screen === 'title' && (
        <TitleScreen
          continueLabel={null}
          onBegin={() => setScreen('table')}
          onContinue={() => undefined}
          onSettings={() => undefined}
        />
      )}
    </Stage>
  );
}
