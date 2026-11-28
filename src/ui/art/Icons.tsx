import type { CardIcon } from '../../core/content/cards';

const INK = '#1E1714';
const TEAL = '#1f6e62';
const RED = '#9E2A2B';

// ability art for the middle of a dual-use card
export function CardArt({ icon, size = 38 }: { icon: CardIcon; size?: number }) {
  const s = {
    fill: 'none',
    stroke: INK,
    strokeWidth: 1.6,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  let body;
  switch (icon) {
    case 'eye':
      body = (
        <>
          <circle cx="20" cy="14" r="9" />
          <path d="M15.5 21 L12.5 36 H27.5 L24.5 21" />
          <circle cx="20" cy="14" r="2" fill={TEAL} stroke="none" />
        </>
      );
      break;
    case 'stare':
      body = (
        <>
          <path d="M4 20 C 10 10, 30 10, 36 20 C 30 30, 10 30, 4 20 Z" />
          <circle cx="20" cy="20" r="6" stroke={TEAL} />
          <circle cx="20" cy="20" r="2.2" fill={TEAL} stroke="none" />
          <path d="M8 8 L12 12 M32 8 L28 12 M20 3 V7" />
        </>
      );
      break;
    case 'talk':
      body = (
        <>
          <path d="M4 8 H24 V20 H13 L8 25 V20 H4 Z" />
          <path d="M16 24 V28 H27 L32 33 V28 H36 V16 H28" stroke={TEAL} />
        </>
      );
      break;
    case 'needle':
      body = (
        <>
          <path d="M8 34 L32 6" />
          <ellipse cx="30.5" cy="8" rx="2" ry="3.4" transform="rotate(40 30.5 8)" />
          <path d="M6 30 C 12 24, 14 30, 20 26" stroke={RED} />
        </>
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
          stroke={RED}
        />
      );
      break;
    case 'ante':
      body = (
        <>
          <ellipse cx="20" cy="28" rx="12" ry="4" />
          <path d="M8 28 V22 M32 28 V22" />
          <ellipse cx="20" cy="22" rx="12" ry="4" />
          <ellipse cx="20" cy="14" rx="9" ry="3" stroke={RED} />
          <path d="M20 4 V10" stroke={RED} />
        </>
      );
      break;
    case 'lens':
      body = (
        <>
          <circle cx="16" cy="16" r="10" />
          <path d="M23 23 L35 35" strokeWidth="3" />
          <path d="M11 16 H21 M16 11 V21" stroke={TEAL} />
        </>
      );
      break;
    case 'ear':
      body = (
        <>
          <path d="M12 16 C 12 8, 28 6, 28 17 C 28 24, 21 24, 21 30 C 21 35, 14 36, 13 31" />
          <path d="M17 17 C 17 13, 23 13, 23 17" stroke={TEAL} />
        </>
      );
      break;
    case 'mirror':
      body = (
        <>
          <ellipse cx="20" cy="16" rx="11" ry="13" />
          <path d="M20 29 V37 M15 37 H25" />
          <path d="M14 10 Q16 6 20 5" stroke={TEAL} />
        </>
      );
      break;
    case 'chain':
      body = (
        <>
          <ellipse cx="14" cy="20" rx="8" ry="5" stroke={RED} />
          <ellipse cx="26" cy="20" rx="8" ry="5" stroke={RED} />
        </>
      );
      break;
    case 'anchor':
      body = (
        <>
          <circle cx="20" cy="7" r="3" stroke={RED} />
          <path d="M20 10 V34 M12 16 H28 M8 26 C 10 32, 30 32, 32 26" stroke={RED} />
        </>
      );
      break;
    case 'halo':
      body = (
        <>
          <ellipse cx="20" cy="9" rx="10" ry="3" stroke={RED} />
          <circle cx="20" cy="23" r="8" />
        </>
      );
      break;
    case 'dice':
      body = (
        <>
          <rect x="8" y="8" width="24" height="24" rx="4" stroke={RED} />
          <circle cx="14" cy="14" r="1.8" fill={RED} stroke="none" />
          <circle cx="26" cy="26" r="1.8" fill={RED} stroke="none" />
          <circle cx="20" cy="20" r="1.8" fill={RED} stroke="none" />
        </>
      );
      break;
    case 'door':
      body = (
        <>
          <path d="M10 36 V6 H30 V36" stroke={RED} />
          <path d="M10 36 L22 32 V10 L10 6" />
          <circle cx="19" cy="21" r="1.4" fill={INK} stroke="none" />
        </>
      );
      break;
    case 'eyes':
      body = (
        <>
          <path d="M3 18 C 7 12, 15 12, 19 18 C 15 24, 7 24, 3 18 Z" />
          <path d="M21 18 C 25 12, 33 12, 37 18 C 33 24, 25 24, 21 18 Z" stroke={RED} />
          <circle cx="11" cy="18" r="2" fill={INK} stroke="none" />
          <circle cx="29" cy="18" r="2" fill={RED} stroke="none" />
        </>
      );
      break;
    case 'reframe':
      body = (
        <>
          <rect x="7" y="9" width="26" height="22" rx="2" />
          <rect x="12" y="14" width="16" height="12" stroke={TEAL} />
        </>
      );
      break;
    case 'raise':
      body = (
        <>
          <path d="M20 34 V8 M12 16 L20 8 L28 16" stroke={RED} />
          <path d="M10 34 H30" />
        </>
      );
      break;
    case 'fool':
      body = (
        <>
          <circle cx="20" cy="22" r="9" />
          <path d="M11 18 C 10 10, 16 6, 20 4 C 24 6, 30 10, 29 18" />
          <circle cx="20" cy="4" r="1.6" fill={TEAL} stroke="none" />
          <path d="M16 22 H17 M23 22 H24 M17 27 Q20 29 23 27" stroke={TEAL} />
        </>
      );
      break;
    case 'tea':
      body = (
        <>
          <path d="M6 14 H30 V24 C 30 31, 24 35, 18 35 C 12 35, 6 31, 6 24 Z" />
          <path d="M30 17 C 37 17, 37 26, 30 26" />
          <path d="M14 4 C 12 7, 16 8, 14 10 M20 4 C 18 7, 22 8, 20 10" />
        </>
      );
      break;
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

export function ShieldIcon({ color = '#B9BEC7' }: { color?: string }) {
  return (
    <svg aria-hidden="true" width="11" height="12" viewBox="0 0 12 14" fill={color}>
      <path d="M6 0 L12 2 V7 C 12 10.5, 9 13, 6 14 C 3 13, 0 10.5, 0 7 V2 Z" />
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

export function EyeMark() {
  return (
    <svg
      aria-hidden="true"
      width="12"
      height="8"
      viewBox="0 0 12 8"
      fill="none"
      stroke="#EDE3CC"
      strokeWidth="1.2"
    >
      <path d="M1 4 C 3 1, 9 1, 11 4 C 9 7, 3 7, 1 4 Z" />
      <circle cx="6" cy="4" r="1.3" fill="#EDE3CC" />
    </svg>
  );
}
