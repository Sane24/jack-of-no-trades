export type Pt = readonly [number, number];

export interface Spot {
  fig: Pt;
  place: Pt;
  widget: Pt;
  tell: Pt;
}

// a duel puts the sitter in the middle; a table of two uses the Flow04 seats
const DUEL: Spot = { fig: [700, 150], place: [660, 336], widget: [660, 66], tell: [950, 176] };
const LEFT: Spot = { fig: [370, 150], place: [330, 362], widget: [330, 66], tell: [40, 176] };
const RIGHT: Spot = { fig: [1030, 150], place: [990, 362], widget: [990, 66], tell: [1296, 200] };

export function spotFor(seat: number, foes: number): Spot {
  if (foes <= 1) return DUEL;
  return seat === 1 ? LEFT : RIGHT;
}

export interface CardPos {
  x: number;
  y: number;
  rot: number;
}

// fan the hand between the hint box and the buttons
export function fanPositions(n: number): CardPos[] {
  if (n === 0) return [];
  const center = 846;
  const step = n > 1 ? Math.min(118, 520 / (n - 1)) : 0;
  const mid = (n - 1) / 2;
  return Array.from({ length: n }, (_, i) => {
    const k = i - mid;
    const spread = n > 1 ? k / mid : 0;
    return {
      x: Math.round(center - 62 + k * step),
      y: Math.round(704 + Math.abs(spread) * 10),
      rot: Math.round(spread * 8),
    };
  });
}
