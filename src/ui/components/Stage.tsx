import { useEffect, useState, type ReactNode } from 'react';

const W = 1600;
const H = 900;

function fitScale(): number {
  return Math.min(window.innerWidth / W, window.innerHeight / H);
}

export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  const [scale, setScale] = useState(fitScale);

  useEffect(() => {
    const onResize = () => setScale(fitScale());
    window.addEventListener('resize', onResize);
    // focus and scrollIntoView can scroll clipped containers; keep the stage pinned
    const pin = (e: Event) => {
      const el = e.target as HTMLElement;
      const pinned =
        el?.id === 'stage' || el?.id === 'root' || el?.classList?.contains('stage-outer');
      if (pinned && (el.scrollLeft || el.scrollTop)) {
        el.scrollLeft = 0;
        el.scrollTop = 0;
      }
    };
    document.addEventListener('scroll', pin, true);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('scroll', pin, true);
    };
  }, []);

  const left = (window.innerWidth - W * scale) / 2;
  const top = (window.innerHeight - H * scale) / 2;

  return (
    <div className="stage-outer">
      <div
        id="stage"
        className={`stage ${className ?? ''}`}
        style={{ transform: `translate(${left}px, ${top}px) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
