// V Crown: the Cartomancer (a reading, then her wares). VIII House: the Pawnshop.

import { BALANCE } from '../content/balance';
import { ARCANA_POOL } from '../content/arcana';
import { REWARD_POOL } from '../content/cards';
import { BOSS_HINTS, FORTUNES, FUTURE_CARDS, fortune } from '../content/fortunes';
import { KEEPSAKE_POOL } from '../content/keepsakes';
import { TRADES } from '../content/trades';
import { type GameState } from '../game';
import { int, pick, shuffle } from '../rng';
import type { CartoShop, PawnStock, ShopItem } from './types';

const S = BALANCE.shop;
const P = BALANCE.pawn;

export type ShopError = 'stop' | 'coin' | 'sold' | 'full' | 'none' | 'swap';

function item<T>(x: T, price: number): ShopItem<T> {
  return { item: x, price, sold: false };
}

function freshArcana(g: GameState): string | null {
  const left = ARCANA_POOL.filter((a) => !g.run.arcana.includes(a));
  return left.length ? pick(g.rng.run, left) : null;
}

export function stockCartomancer(g: GameState): CartoShop {
  const [lo, hi] = S.cardPrice;
  const cards = shuffle(
    g.rng.run,
    REWARD_POOL.map((c) => ({ ...c })),
  )
    .slice(0, S.cards)
    .map((c) => item(c, lo + int(g.rng.run, hi - lo + 1)));
  const trades = Object.keys(TRADES).filter((c) => !g.run.trades.includes(c));
  const keeps = KEEPSAKE_POOL.filter((k) => !g.run.keepsakes.includes(k));
  const arc = freshArcana(g);
  return {
    cards,
    trade: trades.length ? item(pick(g.rng.run, trades), S.tradePrice) : null,
    keepsake: keeps.length ? item(pick(g.rng.run, keeps), S.keepsakePrice) : null,
    arcana: arc ? item(arc, S.arcanaPrice) : null,
    removed: false,
  };
}

export function stockPawnshop(g: GameState): PawnStock {
  const arc = freshArcana(g);
  return { arcana: arc ? item(arc, P.arcanaPrice) : null, sold: false, removed: false };
}

function pay<T>(g: GameState, it: ShopItem<T> | null): ShopError | null {
  if (!it) return 'none';
  if (it.sold) return 'sold';
  if (g.run.coin < it.price) return 'coin';
  return null;
}

function carto(g: GameState): CartoShop | null {
  return g.stop.at === 'cartomancer' ? g.stop.shop : null;
}

// ---- the reading

// free the first time; a reshuffle draws Past and Present again for 2 coin
export function drawReading(g: GameState): ShopError | null {
  if (g.stop.at !== 'cartomancer') return 'stop';
  const again = !!g.stop.reading;
  if (again) {
    if (g.run.coin < S.reshufflePrice) return 'coin';
    g.run.coin -= S.reshufflePrice;
  }
  const past = pick(
    g.rng.run,
    FORTUNES.filter((f) => f.slot === 'past'),
  );
  const present = pick(
    g.rng.run,
    FORTUNES.filter((f) => f.slot === 'present'),
  );
  const futureCard = g.stop.reading?.futureCard ?? pick(g.rng.run, FUTURE_CARDS);
  g.stop.reading = { past: past.id, present: present.id, futureCard };
  g.run.nextMods = { ...readingMods(past.id, present.id) };
  g.run.boss.known = true;
  g.run.boss.hint ??= pick(g.rng.run, BOSS_HINTS);
  return null;
}

function readingMods(pastId: string, presentId: string) {
  const a = fortune(pastId).mods;
  const b = fortune(presentId).mods;
  // the two slots never touch the same field, so a plain spread is enough
  return { ...a, ...b };
}

// ---- the Cartomancer's wares

export function buyCard(g: GameState, i: number): ShopError | null {
  const shop = carto(g);
  if (!shop) return 'stop';
  const it = shop.cards[i] ?? null;
  const err = pay(g, it);
  if (err) return err;
  g.run.coin -= it!.price;
  it!.sold = true;
  g.run.deck.push({ ...it!.item });
  return null;
}

// with all 3 slots full, name the Trade to give up
export function buyTrade(g: GameState, out?: string): ShopError | null {
  const shop = carto(g);
  if (!shop) return 'stop';
  const err = pay(g, shop.trade);
  if (err) return err;
  const code = shop.trade!.item;
  if (g.run.trades.length >= BALANCE.trades.slots) {
    const i = out ? g.run.trades.indexOf(out) : -1;
    if (i < 0) return 'swap';
    g.run.trades[i] = code;
  } else g.run.trades.push(code);
  g.run.coin -= shop.trade!.price;
  shop.trade!.sold = true;
  return null;
}

export function buyKeepsake(g: GameState): ShopError | null {
  const shop = carto(g);
  if (!shop) return 'stop';
  const err = pay(g, shop.keepsake);
  if (err) return err;
  g.run.coin -= shop.keepsake!.price;
  shop.keepsake!.sold = true;
  g.run.keepsakes.push(shop.keepsake!.item);
  return null;
}

// both shops sell one Arcana
export function buyArcana(g: GameState): ShopError | null {
  const s = g.stop;
  const it = s.at === 'cartomancer' ? s.shop.arcana : s.at === 'pawnshop' ? s.shop.arcana : null;
  if (s.at !== 'cartomancer' && s.at !== 'pawnshop') return 'stop';
  const err = pay(g, it);
  if (err) return err;
  if (g.run.arcana.length >= BALANCE.arcana.slots) return 'full';
  g.run.coin -= it!.price;
  it!.sold = true;
  g.run.arcana.push(it!.item);
  return null;
}

export function removePrice(g: GameState): number | null {
  if (g.stop.at === 'cartomancer') return S.removePrice;
  if (g.stop.at === 'pawnshop') return P.removePrice;
  return null;
}

// cut one card from the deck, once per visit
export function removeCard(g: GameState, deckIndex: number): ShopError | null {
  const s = g.stop;
  const price = removePrice(g);
  if (price === null || (s.at !== 'cartomancer' && s.at !== 'pawnshop')) return 'stop';
  if (s.shop.removed) return 'sold';
  if (g.run.coin < price) return 'coin';
  if (!g.run.deck[deckIndex] || g.run.deck.length <= 1) return 'none';
  g.run.deck.splice(deckIndex, 1);
  g.run.coin -= price;
  s.shop.removed = true;
  return null;
}

// ---- the Pawnshop

export function sellTrade(g: GameState, code: string): ShopError | null {
  if (g.stop.at !== 'pawnshop') return 'stop';
  if (g.stop.shop.sold) return 'sold';
  const i = g.run.trades.indexOf(code);
  if (i < 0) return 'none';
  g.run.trades.splice(i, 1);
  g.run.coin += P.sellTrade;
  g.stop.shop.sold = true;
  return null;
}
