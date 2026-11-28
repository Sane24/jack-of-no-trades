import { useEffect, useState } from 'react';

interface Tip {
  text: string;
  x: number;
  y: number;
  below: boolean;
}

function stageRect(): DOMRect | null {
  return document.getElementById('stage')?.getBoundingClientRect() ?? null;
}

// Any element with data-tip="..." shows a tooltip on hover or keyboard focus.
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    const show = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.('[data-tip]') as HTMLElement | null;
      const stage = stageRect();
      if (!el || !stage) {
        setTip(null);
        return;
      }
      const text = el.getAttribute('data-tip');
      if (!text) return setTip(null);
      const r = el.getBoundingClientRect();
      const scale = stage.width / 1600;
      const cx = (r.left + r.width / 2 - stage.left) / scale;
      const top = (r.top - stage.top) / scale;
      const bottom = (r.bottom - stage.top) / scale;
      const below = top < 140;
      setTip({ text, x: cx, y: below ? bottom + 10 : top - 10, below });
    };
    const over = (e: Event) => show(e.target);
    const out = (e: PointerEvent) => {
      const to = e.relatedTarget as HTMLElement | null;
      if (!to?.closest?.('[data-tip]')) setTip(null);
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusin', over);
    const blur = () => setTip(null);
    document.addEventListener('focusout', blur);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('focusin', over);
      document.removeEventListener('focusout', blur);
    };
  }, []);

  if (!tip) return null;
  const left = Math.max(12, Math.min(1600 - 312, tip.x - 150));
  return (
    <div
      className="tooltip"
      role="tooltip"
      style={{
        left,
        top: tip.below ? tip.y : undefined,
        bottom: tip.below ? undefined : 900 - tip.y,
      }}
    >
      {tip.text}
    </div>
  );
}
