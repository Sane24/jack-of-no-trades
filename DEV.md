# Dev notes

Node 20+ (see `.nvmrc`). Install once with `npm install`.

| Command                              | What it does                                                            |
| ------------------------------------ | ----------------------------------------------------------------------- |
| `npm run dev`                        | Vite dev server at http://localhost:5173                                |
| `npm test`                           | Vitest, all core tests                                                  |
| `npm run typecheck`                  | Strict TS for the app and a DOM-free check for `src/core` and `scripts` |
| `npm run lint`                       | ESLint (core may not import React, the store or the DOM)                |
| `npm run check`                      | typecheck + lint + test                                                 |
| `npm run sim -- --runs 500 --seed 1` | Headless balance simulator                                              |
| `npm run build`                      | Production build to `dist/`                                             |

## Folder map

```
design/            approved concept art (reference only)
public/tarot/      1909 tarot scans used in game
src/core/          pure TypeScript game logic, seeded, no DOM
  rng.ts           mulberry32, plain-object state, fork per subsystem
  cards.ts         card ids, suits, deck
  evaluator.ts     best 5 of 7
  equity.ts        Monte Carlo equity
  table/           betting engine, pots, showdown
  sitters/         profiles, policy, tells, tilt, liar, player odds
  reads.ts         dossier evidence, reveals, lock
  scoring.ts       insight, payouts, quota
  run/             run state, map, rewards, save
  content/         balance.ts (every tunable number) and data tables
  game.ts          GameState, events, shard helpers
  bots.ts          reader and baseline bots (tests, dev autoplay, sim)
src/state/         zustand store wrapping the core (clone, apply, autosave)
src/ui/            React screens and components (1600x900 stage)
  screens/         Title, Table
  table/           seat, HUD, read hand, action bar, dossier, overlays, dev panel, tips
  art/             SVG cards, sitters, mirror, icons
scripts/           sim and debug scripts (run with tsx)
```

## In the browser
- Backtick opens the dev panel (seed, reveal profiles, tilt, give items, autoplay).
- Saves live in localStorage under `jnt.save`; settings under `jnt.settings`.

## Rules of the code

- Every tunable number lives in `src/core/content/balance.ts`.
- Core functions mutate a plain `GameState`; the store clones before each intent.
- Same seed and same intents give the same game.
- UI copy is short and plain, no em dashes.
- See `DECISIONS.md` for judgment calls.
