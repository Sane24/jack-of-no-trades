// VI Near Future: the Rest. IX Hopes and Fears: a story event.

import { BALANCE } from '../content/balance';
import { ARCANA, ARCANA_POOL } from '../content/arcana';
import { CARD_DEFS, type CardSpec, REWARD_POOL } from '../content/cards';
import { EVENT_IDS, EVENTS } from '../content/events';
import { sitterDef } from '../content/sitters';
import { type GameState } from '../game';
import { pick } from '../rng';
import { AXES, type Axis, VICE_NAMES } from '../sitters/profile';
import type { EventState } from './types';

const R = BALANCE.rest;
const E = BALANCE.events;

function loseSelf(g: GameState, n: number): number {
  // a story choice never ends the run on its own
  const taken = Math.min(n, g.run.self - 1);
  g.run.self -= taken;
  return taken;
}

function gainSelf(g: GameState, n: number): number {
  const got = Math.min(n, g.run.maxSelf - g.run.self);
  g.run.self += got;
  return got;
}

// ---- Rest: heal, sharpen a card, or study the boss

export function restHealAmount(g: GameState): number {
  return Math.floor(g.run.maxSelf * R.healFrac);
}

export function canUpgrade(c: CardSpec): boolean {
  return !c.upgraded && (c.def === 'needle' || CARD_DEFS[c.def].cost > 0);
}

export function upgradeText(c: CardSpec): string {
  return c.def === 'needle'
    ? `+${BALANCE.cards.needleUpgrade} Pressure`
    : `costs ${Math.max(0, CARD_DEFS[c.def].cost - R.upgradeCost)}`;
}

function restOpen(g: GameState): boolean {
  return g.stop.at === 'rest' && !g.stop.done;
}

function restDone(g: GameState, outcome: string): void {
  if (g.stop.at === 'rest') {
    g.stop.done = true;
    g.stop.outcome = outcome;
  }
}

export function restHeal(g: GameState): boolean {
  if (!restOpen(g)) return false;
  const got = gainSelf(g, restHealAmount(g));
  restDone(g, `You rest. +${got} Self.`);
  return true;
}

export function restUpgrade(g: GameState, deckIndex: number): boolean {
  const c = g.run.deck[deckIndex];
  if (!restOpen(g) || !c || !canUpgrade(c)) return false;
  const text = upgradeText(c);
  c.upgraded = true;
  restDone(g, `${CARD_DEFS[c.def].name} is sharper: ${text}.`);
  return true;
}

export function studyLeft(g: GameState): Axis[] {
  return AXES.filter((a) => !g.run.boss.studied.includes(a));
}

export function restStudy(g: GameState): boolean {
  const left = studyLeft(g);
  if (!restOpen(g) || !left.length) return false;
  const a = pick(g.rng.run, left);
  g.run.boss.studied.push(a);
  g.run.boss.known = true;
  const letter = g.run.boss.mask[AXES.indexOf(a)];
  restDone(g, `You study the boss. Her mask starts with ${letter}.`);
  return true;
}

// ---- Story events

export function rollEvent(g: GameState): EventState {
  const id = pick(g.rng.run, EVENT_IDS);
  let subject: string | null = null;
  if (id === 'watch' && g.run.understoodIds.includes('penhallow')) subject = 'penhallow';
  if (id === 'portrait') {
    const met = g.run.met.filter((s) => s !== 'fenn' && s !== 'solenne');
    subject = met.length ? pick(g.rng.run, met) : 'penhallow';
  }
  return { id, subject, resolved: false, outcome: '' };
}

export interface EventOption {
  id: string;
  label: string;
  hint: string;
}

export function eventOptions(g: GameState): EventOption[] {
  if (g.stop.at !== 'event') return [];
  const ev = g.stop.event;
  switch (ev.id) {
    case 'watch':
      return ev.subject
        ? [{ id: 'take', label: 'Take the watch', hint: 'Keepsake: +1 Nerve on turn 1' }]
        : [
            {
              id: 'take',
              label: 'Hold it overnight',
              hint: `Keepsake: +1 Nerve on turn 1. Lose ${E.watchStrain} Self`,
            },
            { id: 'refuse', label: 'Refuse', hint: 'Nothing happens' },
          ];
    case 'sharp':
      return [
        { id: 'remove', label: 'Give him a card', hint: 'Remove a card from your deck' },
        { id: 'trick', label: 'Learn the trick', hint: 'Gain a random Trick card' },
      ];
    case 'mirror':
      return [
        { id: 'look', label: 'Look into it', hint: `Lose ${E.mirrorStrain} Self. Learn something` },
        { id: 'walk', label: 'Walk past', hint: `Heal ${E.mirrorHeal} Self` },
      ];
    case 'portrait':
      return [
        { id: 'guess', label: 'Name their Vice', hint: 'Right: a free Arcana' },
        { id: 'leave', label: 'Leave her to it', hint: 'Nothing happens' },
      ];
    default:
      return [];
  }
}

// arg: a deck index (sharp/remove) or a Vice 1..9 (portrait/guess)
export function chooseEvent(g: GameState, choice: string, arg?: number): boolean {
  if (g.stop.at !== 'event') return false;
  const ev = g.stop.event;
  if (ev.resolved || !eventOptions(g).some((o) => o.id === choice)) return false;
  const page = EVENTS[ev.id].page;
  let outcome: string;
  let writes = true;
  switch (`${ev.id}:${choice}`) {
    case 'watch:take': {
      if (!g.run.keepsakes.includes('watch')) g.run.keepsakes.push('watch');
      if (ev.subject) outcome = 'You keep the watch. It ticks a little louder near her.';
      else {
        const lost = loseSelf(g, E.watchStrain);
        outcome = `You keep it. It is heavier than it looks. -${lost} Self.`;
      }
      break;
    }
    case 'watch:refuse':
      outcome = 'He looks at you a long time, then goes back out into the rain.';
      break;
    case 'sharp:remove': {
      const c = arg !== undefined ? g.run.deck[arg] : undefined;
      if (!c || g.run.deck.length <= 1) return false;
      g.run.deck.splice(arg!, 1);
      outcome = `He takes your ${CARD_DEFS[c.def].name} and makes it vanish. Lighter already.`;
      break;
    }
    case 'sharp:trick': {
      const tricks = REWARD_POOL.filter((c) => CARD_DEFS[c.def].type === 'trick');
      const c = pick(g.rng.run, tricks);
      g.run.deck.push({ ...c });
      outcome = `He shows you ${CARD_DEFS[c.def].name}. It goes in your deck.`;
      break;
    }
    case 'mirror:look': {
      const lost = loseSelf(g, E.mirrorStrain);
      outcome = `For a moment there is a face in the glass, and it is almost yours. -${lost} Self.`;
      break;
    }
    case 'mirror:walk': {
      const got = gainSelf(g, E.mirrorHeal);
      outcome = `You do not look. Your shoulders loosen. +${got} Self.`;
      writes = false;
      break;
    }
    case 'portrait:guess': {
      const vice = arg ?? 0;
      if (vice < 1 || vice > 9) return false;
      const def = sitterDef(ev.subject!);
      if (vice === def.vice) {
        const left = ARCANA_POOL.filter((a) => !g.run.arcana.includes(a));
        if (g.run.arcana.length < BALANCE.arcana.slots && left.length) {
          const a = pick(g.rng.run, left);
          g.run.arcana.push(a);
          outcome = `"Yes. ${VICE_NAMES[vice]}." She paints the eyes in. She gives you ${ARCANA[a].name}.`;
        } else {
          g.run.coin += E.portraitCoin;
          outcome = `"Yes. ${VICE_NAMES[vice]}." Your Arcana are full, so she pays you ${E.portraitCoin} coin.`;
        }
      } else {
        outcome = `"${VICE_NAMES[vice]}? No." She looks at you, not the canvas. "That is not what eats at ${def.short}."`;
      }
      break;
    }
    case 'portrait:leave':
      outcome = 'The eyes stay empty. Somebody else will finish it.';
      writes = false;
      break;
    default:
      return false;
  }
  if (writes && !g.run.pages.includes(page)) g.run.pages.push(page);
  ev.resolved = true;
  ev.outcome = outcome;
  return true;
}
