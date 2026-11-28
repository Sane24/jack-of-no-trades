// Jack's mirror: cracks spread as Self drops
const CRACKS = [
  'M60 62 L40 20',
  'M60 62 L96 48',
  'M60 62 L78 112',
  'M40 20 L30 30 M96 48 L104 60',
  'M78 112 L66 118 M60 62 L22 50',
  'M60 62 L44 104 L36 110',
  'M60 62 L88 22 L94 16',
  'M22 50 L16 64 M44 104 L52 116',
];

export function SelfMirror({
  self,
  max,
  width = 88,
}: {
  self: number;
  max: number;
  width?: number;
}) {
  const lost = Math.max(0, Math.min(1, 1 - self / max));
  const shown = Math.ceil(lost * CRACKS.length);
  const low = self / max < 0.5;
  return (
    <svg
      role="img"
      aria-label={`Jack's mirror: Self ${self} of ${max}`}
      width={width}
      height={(width * 170) / 120}
      viewBox="0 0 120 170"
      style={{ flex: 'none' }}
    >
      <defs>
        <linearGradient id="self-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E8EBEF" />
          <stop offset="1" stopColor="#7d838c" />
        </linearGradient>
      </defs>
      <rect x="53" y="118" width="14" height="44" rx="4" fill="#9a7a2e" />
      <circle cx="60" cy="163" r="6" fill="#C9A24E" />
      <ellipse cx="60" cy="62" rx="46" ry="58" fill={self <= 0 ? '#1a1314' : 'url(#self-glass)'} />
      {CRACKS.slice(0, shown).map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={low && i >= shown - 2 ? '#E0533F' : '#2A2124'}
          strokeWidth="1.5"
        />
      ))}
      <ellipse cx="60" cy="62" rx="46" ry="58" fill="none" stroke="#C9A24E" strokeWidth="4" />
    </svg>
  );
}
