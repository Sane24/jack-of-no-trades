# Dev notes

Node 20+ (see `.nvmrc`). Install once with `npm install`. The build follows SPEC v2.1 (deckbuilder battler).

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server at http://localhost:5173 |
| `npm test` | Vitest, all core tests |
| `npm run typecheck` | Strict TS for the app and a DOM-free check for `src/core` and `scripts` |
| `npm run lint` | ESLint (core may not import React, the store or the DOM) |
| `npm run check` | typecheck + lint + test |
| `npm run debug:duel -- --seed 7 --foe vane` | Prints a 6-turn duel: tells, intents, odds, calls, outcomes |
| `npm run sim -- --runs 500 --seed 1` | Headless balance simulator (M7) |
| `npm run build` | Production build to `dist/` |

## Folder map

```
design/              concept art; Flow01 to Flow11 are the newest (v2.1)
public/tarot/        1909 tarot scans used in game
src/core/            pure TypeScript game logic, seeded, no DOM
  rng.ts             mulberry32, plain-object state, fork per subsystem
  cards/             playing card model, 1 to 5 card hands, deck piles (draw, cast, commit, discard)
  battle/            types, turn loop (battle.ts), Pressure, Claims, bots
  sitters/           profile (mask + core), intent policy, tells, Liar decision, odds widget math
  reads.ts           dossier evidence, reveals, Lock judging
  run/               map (starter pick, Spread, stops), shop, stops (rest, events), rewards, save
  content/           balance.ts (every tunable number), cards, sitters, tells, trades, arcana, keepsakes, story
  game.ts            GameState (run + battle), events
  legacy/            parked v1 hold'em combat; not imported, not type-checked or tested
src/state/           zustand store wrapping the core (clone, apply, autosave under jnt.run)
src/ui/              React screens and components (1600x900 stage)
  screens/           Title
  run/               starter pick, map, Cartomancer, Rest, Pawnshop, events, boss intro, run end
  battle/            battle screen (Flow04), seats, hand, felt, HUD, Dossier, Liar, results (Flow06), tips (Flow05), dev panel
  art/               SVG cards, sitters, mirror, icons
scripts/             debug and sim scripts (run with tsx)
```

## In the browser
- Backtick opens the dev panel in battle (seed, reveal masks and intents, tilt, give cards, Trades, Keepsakes and Arcana, start a table, elite or the boss, sitters to 51%, win now, force Liar calls, bot turns). On the map it opens a small strip: +50 coin, skip a step, jump to the boss.
- Saves live in localStorage under `jnt.run`; settings under `jnt.settings`.

## Rules of the code
- Every tunable number lives in `src/core/content/balance.ts`.
- Core functions mutate a plain `GameState`; the store clones before each intent.
- Same seed and same intents give the same game.
- UI copy is short and plain, no em dashes.
- See `DECISIONS.md` for judgment calls.
