// Jack's mirror: six wedges, one per shard
const CX = 60;
const CY = 62;
const RX = 46;
const RY = 58;

function point(angleDeg: number): [number, number] {
  const a = (angleDeg * Math.PI) / 180;
  return [CX + RX * Math.sin(a), CY - RY * Math.cos(a)];
}

const CRACKS = [
  'M72 30 L80 40 L76 48',
  'M86 58 L94 66 L90 74',
  'M70 80 L78 92 L74 100 L84 110',
  'M50 92 L44 102 L48 110',
  'M44 70 L34 76 L38 84 L26 88',
  'M40 40 L32 34 L36 26',
];

export function Mirror({
  shards,
  max = 6,
  width = 96,
}: {
  shards: number;
  max?: number;
  width?: number;
}) {
  const wedges = Array.from({ length: max }, (_, i) => {
    const a0 = (360 / max) * i;
    const a1 = (360 / max) * (i + 1);
    const [x0, y0] = point(a0);
    const [x1, y1] = point(a1);
    return {
      d: `M${CX} ${CY} L${x0.toFixed(1)} ${y0.toFixed(1)} A${RX} ${RY} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`,
      x0,
      y0,
    };
  });
  // shards break from the last wedge backwards
  const intact = (i: number) => i < shards;
  return (
    <svg
      role="img"
      aria-label={`Your mirror: ${shards} of ${max} shards intact`}
      width={width}
      height={(width * 170) / 120}
      viewBox="0 0 120 170"
      style={{ flex: 'none' }}
    >
      <defs>
        <linearGradient id="mirror-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E8EBEF" />
          <stop offset="1" stopColor="#7d838c" />
        </linearGradient>
      </defs>
      <rect x="53" y="118" width="14" height="44" rx="4" fill="#9a7a2e" />
      <circle cx="60" cy="163" r="6" fill="#C9A24E" />
      {wedges.map((w, i) => (
        <path key={i} d={w.d} fill={intact(i) ? 'url(#mirror-glass)' : '#1a1314'} />
      ))}
      {wedges.map((w, i) => (
        <path
          key={`l${i}`}
          d={`M${CX} ${CY} L${w.x0.toFixed(1)} ${w.y0.toFixed(1)}`}
          stroke="#2A2124"
          strokeWidth="1.2"
        />
      ))}
      {wedges.map((_, i) =>
        intact(i) ? null : (
          <path
            key={`c${i}`}
            d={CRACKS[i % CRACKS.length]}
            fill="none"
            stroke="#E0533F"
            strokeWidth="1.5"
          />
        ),
      )}
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="#C9A24E" strokeWidth="4" />
    </svg>
  );
}
