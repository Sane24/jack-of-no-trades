// Prints one hand: every sitter's tells, decisions and the odds widget values.
// npm run debug:hand -- --seed 7
import { BALANCE } from '../src/core/content/balance';
import { newGame, type GameEvent } from '../src/core/game';
import { cardName } from '../src/core/cards';
import { makeBot, botStep } from '../src/core/bots';
import { typeCode, VICE_NAMES } from '../src/core/sitters/profile';
import {
  nameOf,
  oddsFor,
  setupTable,
  sitterAtSeat,
  sitterProbs,
  table,
} from '../src/core/table/session';
import type { Probs } from '../src/core/sitters/policy';

const seedArg = process.argv.indexOf('--seed');
const seed = seedArg > 0 ? Number(process.argv[seedArg + 1]) : 7;
const pct = (p: Probs) =>
  `fold ${(p.fold * 100).toFixed(0)}% call ${(p.call * 100).toFixed(0)}% raise ${(p.raise * 100).toFixed(0)}%`;

const g = newGame(seed);
setupTable(g, BALANCE.tables.t2, ['ashgrove', 'penhallow', 'vane']);
const t = table(g);
console.log(`seed ${seed}, ${t.spec.name}, blinds ${t.spec.blinds.join('/')}`);
for (const s of t.sitters) {
  console.log(
    `  seat ${s.seat} ${nameOf(s.id)}: ${typeCode(s.profile)}, Vice ${s.profile.vice} ${VICE_NAMES[s.profile.vice]}`,
  );
}
const jack = t.hand!.seats[0].hole.map(cardName).join(', ');
console.log(`Jack holds ${jack}\n`);

let seen = 0;
const flush = () => {
  for (const e of g.events) {
    if (e.id <= seen) continue;
    seen = e.id;
    console.log('  ' + describeEvent(e));
  }
};

function describeEvent(e: GameEvent): string {
  switch (e.type) {
    case 'street':
      return `--- ${e.street.toUpperCase()} --- board: ${t.hand!.board.map(cardName).join(', ') || 'none'}`;
    case 'tell':
      return `TELL ${nameOf(e.sitterId)}: "${e.line}" (${e.note})`;
    case 'action':
      return `${nameOf(e.who)} ${e.kind}${e.kind === 'fold' || e.kind === 'check' ? '' : ' to ' + e.to}${e.allIn ? ' (all-in)' : ''}`;
    case 'call':
      return `CALL on ${nameOf(e.sitterId)}: predicted ${e.predicted}, did ${e.actual}, ${e.right ? 'right' : 'wrong'} (${e.delta >= 0 ? '+' : ''}${e.delta})`;
    case 'tilt':
      return `TILT ${nameOf(e.sitterId)} (Vice ${e.vice})`;
    case 'payout':
      return `PAYOUT stakes ${e.stakes} x insight ${e.insight} = ${e.total}`;
    case 'card':
      return `CARD ${e.cardId}: ${e.text}`;
    default:
      return `${e.type}`;
  }
}

const bot = makeBot('reader', seed);
flush();
while (t.handNo === 1 && t.phase !== 'handover' && t.phase !== 'over') {
  if (t.phase === 'callit') {
    console.log('  [call it]');
    for (const s of t.sitters) {
      const o = oddsFor(g, s.id);
      if (!o.canPredict) continue;
      console.log(
        `    ${nameOf(s.id)} widget: ${o.probs ? pct(o.probs) : 'Read more to see odds'}` +
          ` | posterior W${s.posterior.WEAK.toFixed(2)} M${s.posterior.MEDIUM.toFixed(2)} S${s.posterior.STRONG.toFixed(2)}`,
      );
    }
  }
  if (t.phase === 'betting') {
    const s = sitterAtSeat(t, t.hand!.toAct)!;
    console.log(
      `    ${nameOf(s.id)} true odds: ${pct(sitterProbs(g, s))}, strength ${s.strength?.bucket} (${s.strength?.equity.toFixed(2)})`,
    );
  }
  botStep(g, bot);
  flush();
}
const sum = t.summary;
if (sum) {
  console.log('\nshowdown:', sum.showdown);
  for (const r of sum.rows) {
    console.log(
      `  ${nameOf(r.id)}: ${r.hole.map(cardName).join(', ')}${r.folded ? ' (folded)' : ' ' + r.handName} won ${r.won}`,
    );
  }
  console.log(
    `Jack net ${sum.jackNet}, payout ${sum.payout}, insight now ${t.insight}, score ${t.score}`,
  );
}
