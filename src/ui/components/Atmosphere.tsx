export function Grain({ opacity = 0.28 }: { opacity?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="layer grain"
      width="1600"
      height="900"
      style={{ left: 0, top: 0, opacity, mixBlendMode: 'soft-light' }}
    >
      <filter id="grain-filter">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.85"
          numOctaves="2"
          stitchTiles="stitch"
        />
      </filter>
      <rect width="1600" height="900" filter="url(#grain-filter)" />
    </svg>
  );
}

export function Vignette({ strength = 0.55 }: { strength?: number }) {
  return (
    <div
      aria-hidden="true"
      className="layer"
      style={{
        left: 0,
        top: 0,
        width: 1600,
        height: 900,
        background: `radial-gradient(ellipse 78% 78% at 50% 48%, rgba(0,0,0,0) 58%, rgba(0,0,0,${strength}) 100%)`,
      }}
    />
  );
}

interface FogBank {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
  dur: number;
  reverse?: boolean;
}

export function Fog({ banks }: { banks: FogBank[] }) {
  return (
    <>
      {banks.map((b, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="fog"
          style={{
            left: b.x,
            top: b.y,
            width: b.w,
            height: b.h,
            background: `radial-gradient(ellipse, rgba(142,145,152,${b.a}) 0%, rgba(142,145,152,0) 70%)`,
            filter: 'blur(20px)',
            animationDuration: `${b.dur}s`,
            animationDirection: b.reverse ? 'alternate-reverse' : 'alternate',
          }}
        />
      ))}
    </>
  );
}

// a candle with flame and halo; x,y is the top-left of the wax
export function Candle({
  x,
  y,
  w = 22,
  h = 100,
  speed = 2.6,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  speed?: number;
}) {
  const fw = Math.round(w * 0.7);
  const fh = Math.round(fw * 2.3);
  return (
    <>
      <div
        aria-hidden="true"
        className="glow"
        style={{
          left: x + w / 2 - 150,
          top: y - 150,
          width: 300,
          height: 300,
          background: 'radial-gradient(circle, rgba(242,182,90,0.28) 0%, rgba(242,182,90,0) 64%)',
          animationDuration: `${speed + 0.8}s`,
        }}
      />
      <div
        aria-hidden="true"
        className="candle-body"
        style={{ left: x, top: y, width: w, height: h }}
      />
      <div
        aria-hidden="true"
        className="layer"
        style={{ left: x + w / 2 - 1, top: y - 10, width: 2, height: 12, background: '#1a1414' }}
      />
      <div
        aria-hidden="true"
        className="flame"
        style={{
          left: x + w / 2 - fw / 2,
          top: y - 8 - fh,
          width: fw,
          height: fh,
          animationDuration: `${speed}s`,
        }}
      />
    </>
  );
}

export function Drapes() {
  const drape =
    'repeating-linear-gradient(90deg, #1d060a 0px, #3b0d14 12px, #551420 22px, #3b0d14 32px, #1d060a 44px)';
  const scallop =
    'M0 0 H1600 V40 ' +
    Array.from(
      { length: 40 },
      (_, i) => `Q${1600 - i * 40 - 20} 70 ${1600 - (i + 1) * 40} 40`,
    ).join(' ') +
    ' Z';
  const trim =
    'M1600 40 ' +
    Array.from(
      { length: 40 },
      (_, i) => `Q${1600 - i * 40 - 20} 70 ${1600 - (i + 1) * 40} 40`,
    ).join(' ');
  return (
    <>
      <div
        aria-hidden="true"
        className="layer"
        style={{
          left: 0,
          top: 0,
          width: 180,
          height: 900,
          background: drape,
          boxShadow: 'inset -70px 0 70px -20px rgba(7,5,6,0.95)',
        }}
      />
      <div
        aria-hidden="true"
        className="layer"
        style={{
          left: 1420,
          top: 0,
          width: 180,
          height: 900,
          background: drape,
          boxShadow: 'inset 70px 0 70px -20px rgba(7,5,6,0.95)',
        }}
      />
      <svg
        aria-hidden="true"
        className="layer"
        width="1600"
        height="80"
        viewBox="0 0 1600 80"
        style={{ left: 0, top: 0 }}
      >
        <path d={scallop} fill="#300a10" />
        <path d={trim} fill="none" stroke="#C9A24E" strokeWidth="2" />
        <path d="M0 12 H1600" stroke="#C9A24E" strokeWidth="1" strokeOpacity="0.5" />
      </svg>
    </>
  );
}
