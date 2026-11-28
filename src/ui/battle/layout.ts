export type Pt = readonly [number, number];

export interface Spot {
  fig: Pt;
  place: Pt;
  widget: Pt;
  tell: { x: number; y: number; w: number };
  sd: Pt; // showdown cards
  dealer: Pt;
}

const LEFT: Spot = {
  fig: [250, 178],
  place: [236, 384],
  widget: [236, 110],
  tell: { x: 36, y: 196, w: 196 },
  sd: [292, 292],
  dealer: [476, 470],
};

const CENTER: Spot = {
  fig: [700, 96],
  place: [686, 290],
  widget: [686, 30],
  tell: { x: 930, y: 136, w: 196 },
  sd: [742, 196],
  dealer: [926, 316],
};

const RIGHT: Spot = {
  fig: [1150, 178],
  place: [1136, 384],
  widget: [1136, 110],
  tell: { x: 1382, y: 196, w: 196 },
  sd: [1192, 292],
  dealer: [1094, 470],
};

export const JACK_DEALER: Pt = [930, 700];

// sitter seats are numbered 1..n clockwise from Jack, so seat 1 sits on the left
export function spotFor(seat: number, sitters: number): Spot {
  if (sitters <= 2) return seat === 1 ? LEFT : RIGHT;
  return [LEFT, CENTER, RIGHT][seat - 1] ?? RIGHT;
}

export function placeCenter(spot: Spot): Pt {
  return [spot.place[0] + 114, spot.place[1] + 38];
}

export interface CardPos {
  x: number;
  y: number;
  rot: number;
}

// fan the hand around x = 1360
export function fanPositions(n: number): CardPos[] {
  const step = 72;
  const mid = (n - 1) / 2;
  return Array.from({ length: n }, (_, i) => {
    const k = i - mid;
    return { x: 1324 + k * step, y: 676 + Math.abs(k) * 8, rot: k * 5 };
  });
}
