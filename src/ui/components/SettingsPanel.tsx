import '../battle/battle.css';
import { useEffect } from 'react';
import { type AnimSpeed, useStore } from '../../state/store';

function Choice<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { v: T; text: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="set-row" role="radiogroup" aria-label={label}>
      <span className="set-label">{label}</span>
      <div className="set-opts">
        {options.map((o) => (
          <button
            key={String(o.v)}
            type="button"
            role="radio"
            aria-checked={value === o.v}
            className={`size-chip ${value === o.v ? 'on' : ''}`}
            onClick={() => onChange(o.v)}
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const setUi = useStore((s) => s.setUi);
  const close = () => setUi({ settings: false });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setUi({ settings: false });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [setUi]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Settings" onClick={close}>
      <div className="result-card settings" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>
        <Choice<AnimSpeed>
          label="Animation speed"
          value={settings.speed}
          options={[
            { v: 1, text: '1×' },
            { v: 2, text: '2×' },
            { v: 0, text: 'INSTANT' },
          ]}
          onChange={(speed) => setSettings({ speed })}
        />
        <Choice<boolean>
          label="Reduced motion"
          value={settings.reducedMotion}
          options={[
            { v: false, text: 'OFF' },
            { v: true, text: 'ON' },
          ]}
          onChange={(reducedMotion) => setSettings({ reducedMotion })}
        />
        <Choice<number>
          label="Text size"
          value={settings.textScale}
          options={[
            { v: 1, text: '100%' },
            { v: 1.15, text: '115%' },
            { v: 1.3, text: '130%' },
          ]}
          onChange={(textScale) => setSettings({ textScale })}
        />
        <Choice<boolean>
          label="Fog and grain"
          value={settings.atmosphere}
          options={[
            { v: true, text: 'ON' },
            { v: false, text: 'OFF' },
          ]}
          onChange={(atmosphere) => setSettings({ atmosphere })}
        />
        <Choice<boolean>
          label="Tutorial tips"
          value={settings.tutorial}
          options={[
            { v: true, text: 'ON' },
            { v: false, text: 'OFF' },
          ]}
          onChange={(tutorial) => setSettings({ tutorial })}
        />
        <div className="action-row">
          <button
            type="button"
            className="btn"
            onClick={() => setSettings({ seenTips: [], tutorial: true })}
          >
            Replay tips
          </button>
          <button type="button" className="btn btn-primary" onClick={close}>
            Done
          </button>
        </div>
        <p className="set-keys">
          Keys: Tab picks a sitter · 1 2 3 call Fold, Call, Raise · F C R act · Space continues · D
          dossier · Esc closes
        </p>
      </div>
    </div>
  );
}
