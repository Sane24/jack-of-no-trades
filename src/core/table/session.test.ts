import { describe, expect, it } from 'vitest';
import { makeBot, botStep, playTable } from '../bots';
import { BALANCE } from '../content/balance';
import { newGame } from '../game';
import { insightAfterCall, insightAfterShowdownLoss, payout } from '../scoring';
import { setupTable, table } from './session';

function t1(seed: number) {
  const g = newGame(seed);
  setupTable(g, BALANCE.tables.t1, ['penhallow', 'vane']);
  return g;
}

describe('table session', () => {
  it('plays Table 1 to the end and conserves chips at every step', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const g = t1(seed);
      const bot = makeBot('reader', seed);
      let steps = 0;
      while (botStep(g, bot)) {
        const t = table(g);
        const h = t.hand!;
        const total = h.seats.reduce((a, s) => a + s.stack + s.committed, 0);
        expect(total).toBe(3 * BALANCE.startingStack);
        expect(t.insight).toBeGreaterThanOrEqual(1);
        if (++steps > 5000) throw new Error('stuck');
      }
      const t = table(g);
      expect(t.phase).toBe('over');
      expect(t.result === 'cleared' || t.result === 'failed').toBe(true);
    }
  });

  it('tutorial sitters have their fixed profiles', () => {
    const t = table(t1(9));
    const pen = t.sitters.find((s) => s.id === 'penhallow')!;
    const vane = t.sitters.find((s) => s.id === 'vane')!;
    expect(pen.profile).toMatchObject({ ei: 'I', sn: 'S', tf: 'F', jp: 'J', vice: 2 });
    expect(vane.profile).toMatchObject({ ei: 'E', sn: 'S', tf: 'T', jp: 'P', vice: 8 });
  });

  it('same seed and same inputs give the same game', () => {
    const a = t1(77);
    const b = t1(77);
    playTable(a, makeBot('reader', 77));
    playTable(b, makeBot('reader', 77));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('insight resets to 1 after every payout and never drops below 1', () => {
    let seen = 0;
    for (const seed of [31, 32, 33, 34]) {
      const g = t1(seed);
      const bot = makeBot('reader', seed);
      let lastHand = 0;
      while (botStep(g, bot)) {
        const t = table(g);
        const sum = t.summary;
        if (t.phase === 'handover' && sum && sum.handNo !== lastHand) {
          lastHand = sum.handNo;
          if (sum.payout > 0) {
            expect(sum.payout).toBe(sum.stakes * sum.insightUsed);
            expect(t.insight).toBe(BALANCE.insight.start);
            seen++;
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('a failed table cracks two shards', () => {
    const g = t1(5);
    table(g).spec = { ...table(g).spec, quota: 1e9 };
    playTable(g, makeBot('baseline', 5));
    expect(table(g).result).toBe('failed');
    expect(g.run.shards).toBe(BALANCE.mirror.max - BALANCE.mirror.failTable);
  });
});

describe('scoring', () => {
  it('right calls add, wrong calls subtract down to 1', () => {
    expect(insightAfterCall(1, true, false)).toBe(2);
    expect(insightAfterCall(1, true, true)).toBe(3);
    expect(insightAfterCall(3, false, false)).toBe(2);
    expect(insightAfterCall(1, false, false)).toBe(1);
  });

  it('losing a showdown halves insight, rounding down, min 1', () => {
    expect(insightAfterShowdownLoss(5)).toBe(2);
    expect(insightAfterShowdownLoss(1)).toBe(1);
  });

  it('payout is stakes times insight', () => {
    expect(payout(340, 4)).toBe(1360);
    expect(payout(-10, 4)).toBe(0);
  });
});
