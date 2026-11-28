import { describe, expect, it } from 'vitest';
import { parseCards } from '../cards/playing';
import { equity } from './equity';
import { makeRng } from '../rng';

describe('equity', () => {
  it('aces are a big favorite heads up', () => {
    const e = equity(parseCards('As Ah'), [], 1, 3000, makeRng(1));
    expect(e).toBeGreaterThan(0.8);
    expect(e).toBeLessThan(0.89);
  });

  it('72 offsuit is an underdog', () => {
    const e = equity(parseCards('7s 2d'), [], 1, 3000, makeRng(2));
    expect(e).toBeLessThan(0.4);
  });

  it('a made nut hand on the river is 1', () => {
    const e = equity(parseCards('As Ks'), parseCards('Qs Js Ts 2d 3c'), 3, 500, makeRng(3));
    expect(e).toBe(1);
  });

  it('more opponents means less equity', () => {
    const one = equity(parseCards('Ks Qs'), [], 1, 2000, makeRng(4));
    const three = equity(parseCards('Ks Qs'), [], 3, 2000, makeRng(4));
    expect(three).toBeLessThan(one);
  });

  it('known opponent cards are respected', () => {
    // opponent holds both other aces: our aces can at best chop on a dry board
    const e = equity(parseCards('As Ah'), parseCards('2c 7d 9h Jc'), 1, 1000, makeRng(5), {
      knownOpp: [parseCards('Ad Ac')],
    });
    expect(e).toBeGreaterThan(0.4);
    expect(e).toBeLessThanOrEqual(0.6);
  });

  it('is deterministic for a seed', () => {
    const a = equity(parseCards('Ts 9s'), parseCards('8s 2d 3c'), 2, 300, makeRng(9));
    const b = equity(parseCards('Ts 9s'), parseCards('8s 2d 3c'), 2, 300, makeRng(9));
    expect(a).toBe(b);
  });
});
