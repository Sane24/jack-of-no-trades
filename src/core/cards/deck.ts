import type { CardSpec } from '../content/cards';
import { type Rng, shuffle } from '../rng';
import type { CardInst, Piles } from '../battle/types';

export function makePiles(
  specs: readonly CardSpec[],
  rng: Rng,
  firstUid = 1,
): { piles: Piles; nextUid: number } {
  let uid = firstUid;
  const draw: CardInst[] = specs.map((s) => ({ ...s, uid: uid++ }));
  shuffle(rng, draw);
  return { piles: { draw, hand: [], discard: [], exhaust: [] }, nextUid: uid };
}

// draws up to n cards, never past the hand limit; reshuffles the discard when the draw pile runs out
export function drawCards(p: Piles, n: number, limit: number, rng: Rng): CardInst[] {
  const drawn: CardInst[] = [];
  for (let i = 0; i < n && p.hand.length < limit; i++) {
    if (p.draw.length === 0) {
      if (p.discard.length === 0) break;
      p.draw = shuffle(rng, p.discard);
      p.discard = [];
    }
    const c = p.draw.pop()!;
    p.hand.push(c);
    drawn.push(c);
  }
  return drawn;
}

export function findInHand(p: Piles, uid: number): CardInst | undefined {
  return p.hand.find((c) => c.uid === uid);
}

function takeFromHand(p: Piles, uid: number): CardInst {
  const i = p.hand.findIndex((c) => c.uid === uid);
  if (i < 0) throw new Error(`card ${uid} not in hand`);
  return p.hand.splice(i, 1)[0];
}

// a card leaves play: gifts are one-time, everything else goes to the discard
function retire(p: Piles, c: CardInst): void {
  c.exposed = false;
  if (c.gift) p.exhaust.push(c);
  else p.discard.push(c);
}

export function castFromHand(p: Piles, uid: number): CardInst {
  const c = takeFromHand(p, uid);
  retire(p, c);
  return c;
}

// cards committed to a Hand or Claim leave the hand together
export function playFromHand(p: Piles, uids: readonly number[]): CardInst[] {
  const cards = uids.map((u) => takeFromHand(p, u));
  for (const c of cards) retire(p, c);
  return cards;
}

// end of turn: whatever is left in hand is discarded (returned so callers can check gifts)
export function discardHand(p: Piles): CardInst[] {
  const left = p.hand;
  p.hand = [];
  for (const c of left) retire(p, c);
  return left;
}

export function addToHand(p: Piles, card: CardInst, limit: number): boolean {
  if (p.hand.length >= limit) return false;
  p.hand.push(card);
  return true;
}
