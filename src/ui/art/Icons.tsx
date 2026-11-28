import type { CardIcon } from '../../core/content/cards';

export function ReadIcon({ icon, size = 40 }: { icon: CardIcon; size?: number }) {
  const s = {
    fill: 'none',
    stroke: '#B9BEC7',
    strokeWidth: 1.6,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  const teal = '#63D2BE';
  const red = '#E0533F';
  let body;
  switch (icon) {
    case 'eye':
      body = (
        <>
          <circle cx="20" cy="14" r="9" />
          <path d="M15.5 21 L12.5 36 H27.5 L24.5 21" />
          <path
            d="M14 14 C 16.5 10.5, 23.5 10.5, 26 14 C 23.5 17.5, 16.5 17.5, 14 14 Z"
            stroke={teal}
          />
          <circle cx="20" cy="14" r="1.8" fill={teal} stroke="none" />
        </>
      );
      break;
    case 'stare':
      body = (
        <>
          <path d="M4 20 C 10 10, 30 10, 36 20 C 30 30, 10 30, 4 20 Z" />
          <circle cx="20" cy="20" r="6" stroke={teal} />
          <circle cx="20" cy="20" r="2.2" fill={teal} stroke="none" />
          <path d="M8 8 L12 12 M32 8 L28 12 M20 3 V7" />
        </>
      );
      break;
    case 'talk':
      body = (
        <>
          <path d="M4 8 H24 V20 H13 L8 25 V20 H4 Z" />
          <path d="M16 24 V28 H27 L32 33 V28 H36 V16 H28" stroke={teal} />
        </>
      );
      break;
    case 'speech':
      body = (
        <>
          <path d="M6 8 H34 V26 H18 L10 33 V26 H6 Z" />
          <path d="M12 15 H28 M12 20 H23" />
        </>
      );
      break;
    case 'flame':
      body = (
        <path
          d="M20 4 C 26 12, 30 16, 30 24 C 30 31, 25 36, 20 36 C 15 36, 10 31, 10 24 C 10 19, 13 16, 15 13 C 16 18, 18 20, 20 20 C 20 14, 18 10, 20 4 Z"
          stroke={red}
        />
      );
      break;
    case 'mask':
      body = (
        <>
          <path d="M8 10 C 8 4, 32 4, 32 10 V20 C 32 30, 26 36, 20 36 C 14 36, 8 30, 8 20 Z" />
          <path d="M13 17 H18 M22 17 H27 M16 28 H24" />
        </>
      );
      break;
    case 'lens':
      body = (
        <>
          <circle cx="16" cy="16" r="10" />
          <path d="M23 23 L35 35" strokeWidth="3" />
          <path d="M11 16 H21 M16 11 V21" stroke={teal} />
        </>
      );
      break;
    case 'ear':
      body = (
        <>
          <path d="M12 16 C 12 8, 28 6, 28 17 C 28 24, 21 24, 21 30 C 21 35, 14 36, 13 31" />
          <path d="M17 17 C 17 13, 23 13, 23 17" stroke={teal} />
        </>
      );
      break;
    case 'chain':
      body = (
        <>
          <ellipse cx="14" cy="20" rx="8" ry="5" stroke={red} />
          <ellipse cx="26" cy="20" rx="8" ry="5" stroke={red} />
        </>
      );
      break;
    case 'anchor':
      body = (
        <>
          <circle cx="20" cy="7" r="3" stroke={red} />
          <path d="M20 10 V34 M12 16 H28 M8 26 C 10 32, 30 32, 32 26" stroke={red} />
        </>
      );
      break;
    case 'halo':
      body = (
        <>
          <ellipse cx="20" cy="9" rx="10" ry="3" stroke={red} />
          <circle cx="20" cy="23" r="8" />
        </>
      );
      break;
    case 'dice':
      body = (
        <>
          <rect x="8" y="8" width="24" height="24" rx="4" stroke={red} />
          <circle cx="14" cy="14" r="1.8" fill={red} stroke="none" />
          <circle cx="26" cy="26" r="1.8" fill={red} stroke="none" />
          <circle cx="20" cy="20" r="1.8" fill={red} stroke="none" />
        </>
      );
      break;
    case 'door':
      body = (
        <>
          <path d="M10 36 V6 H30 V36" stroke={red} />
          <path d="M10 36 L22 32 V10 L10 6" />
          <circle cx="19" cy="21" r="1.4" fill="#B9BEC7" stroke="none" />
        </>
      );
      break;
    default:
      body = (
        <>
          <path d="M17 6 C 11 6, 8 11, 9 16 L6 22 H10 V28 C 10 31, 13 32, 17 31 V35" />
          <path d="M23 6 C 29 6, 32 11, 31 16 L34 22 H30 V28 C 30 31, 27 32, 23 31 V35" />
          <path d="M20 4 V36" strokeDasharray="2 3" stroke={red} />
        </>
      );
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" {...s}>
      {body}
    </svg>
  );
}

export function LockIcon({ color = '#A4A7AE' }: { color?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="16"
      viewBox="0 0 14 16"
      fill="none"
      stroke={color}
      strokeWidth="1.5"
    >
      <rect x="1.5" y="7" width="11" height="8" rx="1.5" />
      <path d="M4 7 V4.5 C 4 1.5, 10 1.5, 10 4.5 V7" />
    </svg>
  );
}

export function Tick({ right }: { right: boolean }) {
  return right ? (
    <svg
      role="img"
      aria-label="Right"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="#2f6b45"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 11 L8 16 L17 4" />
    </svg>
  ) : (
    <svg
      role="img"
      aria-label="Wrong"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="#9E2A2B"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <path d="M4 4 L16 16 M16 4 L4 16" />
    </svg>
  );
}

export function MaskGlyph({ width = 32 }: { width?: number }) {
  return (
    <svg aria-hidden="true" width={width} height={(width * 24) / 32} viewBox="0 0 32 24">
      <path
        d="M2 6 C 2 2, 14 2, 16 6 C 18 2, 30 2, 30 6 C 30 14, 22 20, 16 16 C 10 20, 2 14, 2 6 Z"
        fill="#E9E1CF"
      />
      <ellipse cx="9.5" cy="9" rx="3.2" ry="1.8" fill="#1a1516" />
      <ellipse cx="22.5" cy="9" rx="3.2" ry="1.8" fill="#1a1516" />
    </svg>
  );
}
