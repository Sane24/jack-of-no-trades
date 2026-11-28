import { type CSSProperties, useId } from 'react';
import { type Card, cardName, rankLabel, rankOf, suitOf } from '../../core/cards/playing';

export function SuitGlyph({ suit, color }: { suit: number; color: string }) {
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: 1.2,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  switch (suit) {
    case 0:
      return (
        <g {...common}>
          <path d="M12 2 L14 14 L12 16 L10 14 Z" />
          <path d="M7 15.5 H17" />
          <path d="M12 16 V20.5" />
          <circle cx="12" cy="21.8" r="1.3" />
        </g>
      );
    case 1:
      return (
        <g {...common}>
          <path d="M6 4 H18 C 18 9.5, 15.5 12, 12 12.5 C 8.5 12, 6 9.5, 6 4 Z" />
          <path d="M12 12.5 V18" />
          <path d="M8.5 20.5 H15.5 L14.5 18 H9.5 Z" />
        </g>
      );
    case 2:
      return (
        <g {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 6.5 L13.6 10.4 L17.8 10.6 L14.5 13.2 L15.7 17.2 L12 14.9 L8.3 17.2 L9.5 13.2 L6.2 10.6 L10.4 10.4 Z" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <path d="M5 21 L18 4" />
          <circle cx="18.6" cy="3.4" r="1.6" />
          <path d="M14.5 9 C 16.5 8, 18.5 8.6, 19.5 10.2 C 17.5 10.6, 15.8 10.2, 14.5 9 Z" />
          <path d="M9.6 15.2 C 7.6 15.6, 5.8 14.8, 5 13.2 C 7 12.8, 8.6 13.6, 9.6 15.2 Z" />
        </g>
      );
  }
}

function suitInk(suit: number): string {
  return suit === 1 || suit === 2 ? '#7A1E2A' : '#1E1714';
}

interface CardProps {
  card: Card;
  width?: number;
  highlight?: boolean;
  dim?: boolean;
  style?: CSSProperties;
  className?: string;
  label?: string;
}

export function PlayingCard({
  card,
  width = 76,
  highlight,
  dim,
  style,
  className,
  label,
}: CardProps) {
  const rank = rankOf(card);
  const suit = suitOf(card);
  const ink = suitInk(suit);
  const r = rankLabel(rank);
  const fs = r.length > 1 ? 18 : 22;
  return (
    <svg
      role="img"
      aria-label={label ?? cardName(card)}
      width={width}
      height={(width * 108) / 76}
      viewBox="0 0 76 108"
      className={className}
      style={{
        filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.55))',
        opacity: dim ? 0.45 : 1,
        ...style,
      }}
    >
      <rect
        x="0.5"
        y="0.5"
        width="75"
        height="107"
        rx="7"
        fill="#EFE4CA"
        stroke={highlight ? '#C9A24E' : '#8A6A20'}
        strokeWidth={highlight ? 2 : 1}
      />
      <rect
        x="4"
        y="4"
        width="68"
        height="100"
        rx="5"
        fill="none"
        stroke="#8A6A20"
        strokeWidth="0.6"
      />
      <text
        x="9"
        y="26"
        fontFamily="Cormorant SC, Georgia, serif"
        fontWeight="700"
        fontSize={fs}
        fill={ink}
      >
        {r}
      </text>
      <text
        x="9"
        y="26"
        fontFamily="Cormorant SC, Georgia, serif"
        fontWeight="700"
        fontSize={fs}
        fill={ink}
        transform="rotate(180 38 54)"
      >
        {r}
      </text>
      <g transform="translate(18.8 34.8) scale(1.6)">
        <SuitGlyph suit={suit} color={ink} />
      </g>
    </svg>
  );
}

export function CardBack({
  width = 76,
  style,
  label,
}: {
  width?: number;
  style?: CSSProperties;
  label?: string;
}) {
  const id = `lat-${useId().replace(/:/g, '')}`;
  return (
    <svg
      role="img"
      aria-label={label ?? 'Card, face down'}
      width={width}
      height={(width * 108) / 76}
      viewBox="0 0 76 108"
      style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.55))', ...style }}
    >
      <defs>
        <pattern
          id={id}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0 H8" stroke="#5a1520" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect x="0.5" y="0.5" width="75" height="107" rx="7" fill="#3B0D14" stroke="#C9A24E" />
      <rect
        x="5"
        y="5"
        width="66"
        height="98"
        rx="4"
        fill={`url(#${id})`}
        stroke="#C9A24E"
        strokeWidth="0.8"
      />
      <path
        d="M38 16 L64 54 L38 92 L12 54 Z"
        fill="#3B0D14"
        stroke="#C9A24E"
        strokeWidth="0.8"
        strokeOpacity="0.7"
      />
      <path
        d="M24 54 C 30 45, 46 45, 52 54 C 46 63, 30 63, 24 54 Z"
        fill="none"
        stroke="#C9A24E"
        strokeWidth="1.2"
      />
      <circle cx="38" cy="54" r="4" fill="#C9A24E" />
    </svg>
  );
}

export function CardSlot({ width = 76 }: { width?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width,
        height: (width * 108) / 76,
        borderRadius: 7,
        border: '1px dashed rgba(201,162,78,0.3)',
        background: 'rgba(0,0,0,0.12)',
      }}
    />
  );
}
