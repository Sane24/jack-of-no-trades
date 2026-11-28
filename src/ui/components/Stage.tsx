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
    return () => window.removeEventListener('resize', onResize);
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
