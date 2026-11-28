// Prints a 6-turn duel: tells, true intents, odds widget values, calls and outcomes.
// npm run debug:duel -- --seed 7 --foe vane
import { botTurn } from '../src/core/battle/bot';
import { battle, oddsFor, startBattle } from '../src/core/battle/battle';
import { sitterDef } from '../src/core/content/sitters';
import { INTENT_WORD } from '../src/core/content/tells';
import { type GameEvent, newGame } from '../src/core/game';
import { revealedCount } from '../src/core/reads';
import { ROMAN, VICE_NAMES, typeCode } from '../src/core/sitters/profile';

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
}

const seed = Number(arg('seed', '7'));
const foeId = arg('foe', 'penhallow');
const turns = Number(arg('turns', '6'));
const style = arg('bot', 'reader') as 'reader' | 'brawler';
const pct = (x: number) => `${Math.round(x * 100)}%`;
const name = (id: string) => sitterDef(id).short;

const g = newGame(seed);
startBattle(g, {
  kind: 'duel',
  name: 'Debug duel',
  foes: [foeId],
  tutorial: foeId === 'penhallow',
});
const b = battle(g);
const f0 = b.foes[0];
console.log(
  `seed ${seed} · ${name(foeId)} · mask ${typeCode(f0.profile)} · core ${ROMAN[f0.profile.vice]} ${VICE_NAMES[f0.profile.vice]} · composure ${f0.composure} · PRESS ${f0.pressValue} GUARD ${f0.guardValue} · cycle ${f0.cycle.join('>')}`,
);

let seen = 0;
function describe(e: GameEvent): string | null {
  switch (e.type) {
    case 'tell':
      return `  tell  ${name(e.foeId)} ${e.line} (${e.note})`;
    case 'cast':
      return `  cast  ${e.cardId}: ${e.text}`;
    case 'call':
      return `  call  ${INTENT_WORD[e.predicted]} vs ${INTENT_WORD[e.actual]}: ${e.right ? 'right' : 'wrong'} (${e.delta >= 0 ? '+' : ''}${e.delta} Insight)`;
    case 'act':
      return `  acts  ${e.text}`;
    case 'score': {
      const s = b.lastScore!;
      return `  hand  ${s.label}: (${s.base} + ${s.rankSum}) x ${s.insight} x ${s.resonance}${s.mult !== 1 ? ` x ${s.mult}` : ''} = ${s.total}, ${s.dealt} past Guard`;
    }
    case 'tilt':
      return `  TILT  ${name(e.foeId)}, Vice ${ROMAN[e.vice]}`;
    case 'lock':
      return `  lock  ${e.result}`;
    case 'understood':
      return `  UNDERSTOOD ${name(e.foeId)}`;
    case 'broken':
      return `  BROKEN ${name(e.foeId)}`;
    case 'gift':
      return `  gift  ${name(e.foeId)} slips you a card`;
    case 'exposed':
      return `  expo  ${e.text}`;
    case 'liar':
      return `  liar  ${e.outcome}`;
    default:
      return null;
  }
}

function flush() {
  for (const e of g.events) {
    if (e.id <= seen) continue;
    seen = e.id;
    if (e.type === 'turn') {
      console.log(
        `\nTURN ${e.turn} · Self ${g.run.self} · Insight ${b.insight} · hand ${b.piles.hand.map((c) => `${c.rank}${'SCOW'[c.suit]}`).join(' ')}`,
      );
      continue;
    }
    const line = describe(e);
    if (line) console.log(line);
  }
}

for (let t = 0; t < turns; t++) {
  flush();
  for (const f of b.foes.filter((x) => x.status === 'active')) {
    const odds = oddsFor(g, f.id);
    console.log(
      `  ${name(f.id)}: really ${f.viceMove ? 'VICE MOVE' : INTENT_WORD[f.intent]} · composure ${f.composure}/${f.maxComposure} guard ${f.guard} · read ${revealedCount(f.dossier)}/4 · odds ${odds ? `PRESS ${pct(odds.press)} GUARD ${pct(odds.guard)} PROBE ${pct(odds.probe)}` : 'read more to see odds'}`,
    );
  }
  const going = botTurn(g, style);
  flush();
  if (!going) break;
}
console.log(
  `\nend: ${b.phase} · turn ${b.turn} · Self ${g.run.self} · results ${JSON.stringify(b.results)}`,
);
