import type { CSSProperties } from 'react';

// the Blank Jack: a jack card whose face is an empty, cracked mirror
function JackHalf({ crack }: { crack: boolean }) {
  return (
    <>
      <text
        x="31"
        y="68"
        fontFamily="Cormorant SC, Cormorant Garamond, Georgia, serif"
        fontWeight="700"
        fontSize="44"
        fill="#6A1A24"
      >
        J
      </text>
      <path d="M42 80 L52 94 L42 108 L32 94 Z" fill="none" stroke="#6A1A24" strokeWidth="2" />
      <path d="M84 250 C 90 200, 122 186, 165 186 C 208 186, 240 200, 246 250 Z" fill="#3B0D14" />
      <path d="M165 190 V250" stroke="#C9A24E" strokeWidth="2" />
      <path d="M122 204 L165 238 L208 204" fill="none" stroke="#C9A24E" strokeWidth="1.5" />
      <circle cx="165" cy="214" r="2.5" fill="#C9A24E" />
      <circle cx="165" cy="228" r="2.5" fill="#C9A24E" />
      <path
        d="M121 194 q7.33 -12 14.67 0 q7.33 -12 14.67 0 q7.33 -12 14.67 0 q7.33 -12 14.67 0 q7.33 -12 14.67 0 q7.33 -12 14.67 0 Z"
        fill="#F3E9D1"
        stroke="#8A6A20"
        strokeWidth="1"
      />
      <path
        d="M130 112 q-7 8 0 16 q-7 8 0 16"
        fill="none"
        stroke="#2A0A10"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M200 112 q7 8 0 16 q7 8 0 16"
        fill="none"
        stroke="#2A0A10"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse
        cx="165"
        cy="140"
        rx="36"
        ry="44"
        fill="url(#bj-mirror)"
        stroke="#8A6A20"
        strokeWidth="2"
      />
      <path
        d="M146 114 Q151 102 165 99"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {crack && (
        <path
          d="M150 122 L160 137 L154 147 L172 163 L168 177"
          fill="none"
          stroke="#2A2124"
          strokeWidth="1"
          strokeOpacity="0.85"
        />
      )}
      <path d="M127 108 C 129 76, 201 76, 203 108 Z" fill="#2A0A10" />
      <path d="M124 108 H206" stroke="#C9A24E" strokeWidth="4" />
      <path
        d="M196 92 C 222 66, 236 74, 244 50 C 232 60, 214 62, 192 86 Z"
        fill="#6A1A24"
        stroke="#8A6A20"
        strokeWidth="0.75"
      />
    </>
  );
}

export function BlankJack({
  width = 330,
  className,
  style,
}: {
  width?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const height = (width * 500) / 330;
  return (
    <svg
      role="img"
      aria-label="The Blank Jack: a jack playing card whose face is an empty, cracked mirror"
      width={width}
      height={height}
      viewBox="0 0 330 500"
      className={className}
      style={style}
    >
      <defs>
        <linearGradient id="bj-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3E9D1" />
          <stop offset="1" stopColor="#D6C59E" />
        </linearGradient>
        <radialGradient id="bj-mirror" cx="0.38" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#EEF1F4" />
          <stop offset="0.5" stopColor="#A3A9B2" />
          <stop offset="1" stopColor="#4B5058" />
        </radialGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="324"
        height="494"
        rx="18"
        fill="url(#bj-paper)"
        stroke="#8A6A20"
        strokeWidth="2"
      />
      <rect
        x="16"
        y="16"
        width="298"
        height="468"
        rx="10"
        fill="none"
        stroke="#8A6A20"
        strokeWidth="1.5"
      />
      <rect
        x="22"
        y="22"
        width="286"
        height="456"
        rx="7"
        fill="none"
        stroke="#8A6A20"
        strokeWidth="0.8"
        strokeDasharray="1 3"
      />
      <rect
        x="66"
        y="40"
        width="198"
        height="420"
        rx="4"
        fill="#E9DCBC"
        stroke="#8A6A20"
        strokeWidth="1"
      />
      <g>
        <JackHalf crack />
      </g>
      <g transform="rotate(180 165 250)">
        <JackHalf crack={false} />
      </g>
      <path d="M66 250 H264" stroke="#8A6A20" strokeWidth="1" />
      <path d="M165 241 L174 250 L165 259 L156 250 Z" fill="#8A6A20" />
    </svg>
  );
}

export function ChipStacks({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={150 * scale}
      height={96 * scale}
      viewBox="0 0 150 96"
      style={{ position: 'absolute', left: x, top: y, pointerEvents: 'none' }}
    >
      <ellipse cx="44" cy="84" rx="32" ry="9" fill="#071812" />
      <rect x="12" y="44" width="64" height="40" fill="#6A1A24" />
      <path d="M12 52 H76 M12 60 H76 M12 68 H76 M12 76 H76" stroke="#3b0d14" strokeWidth="1.5" />
      <ellipse cx="44" cy="44" rx="32" ry="9" fill="#8E2A35" />
      <ellipse
        cx="44"
        cy="44"
        rx="24"
        ry="6"
        fill="none"
        stroke="#EDE3CC"
        strokeWidth="1.5"
        strokeDasharray="4 5"
      />
      <ellipse cx="104" cy="88" rx="32" ry="8" fill="#071812" />
      <rect x="72" y="62" width="64" height="26" fill="#9a7a2e" />
      <path d="M72 70 H136 M72 78 H136" stroke="#5a4418" strokeWidth="1.5" />
      <ellipse cx="104" cy="62" rx="32" ry="9" fill="#C9A24E" />
      <ellipse
        cx="104"
        cy="62"
        rx="24"
        ry="6"
        fill="none"
        stroke="#2A0A10"
        strokeWidth="1.5"
        strokeDasharray="4 5"
      />
    </svg>
  );
}

export function Diamond({ size = 12, color = '#C9A24E' }: { size?: number; color?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 12 12">
      <path d="M6 0 L12 6 L6 12 L0 6 Z" fill={color} />
    </svg>
  );
}
