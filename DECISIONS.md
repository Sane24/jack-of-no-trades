# Decisions

- Node 22 from nvm is used for dev; system Node 18 is too old for Vite 8. `.nvmrc` pins 22.
- `DEV.md` holds the commands and folder map so later sessions start fast.
- Fonts are self-hosted through @fontsource packages so the build works offline.
- Core state is plain JSON objects (RNG included) so saves are a straight JSON dump.
- A separate `tsconfig.core.json` with no DOM lib keeps `src/core` portable to Node, Tauri or Electron.
- The 10,000-hand random-bot engine sim lives in `src/core/table/engine.test.ts` so it runs with every `npm test`.
- The T trait modifier (call x1.5 / fold x1.5 by pot odds) only applies when facing a bet, so T sitters don't just check more.
- Bet sizing precedence: S or J sitters bet 0.5x pot first, then E+N at 1.0x, everyone else 0.75x. Sizes round to the big blind.
- Unknown axes in the odds widget use the tell evidence as a Bayes posterior (each net tell is 4:1, since tells are 80% honest) instead of a flat 50/50. Reading tells sharpens the odds.
- Sloth's "faces a raise of 3x or more" ignores a normal preflop open over the big blind, or every 3x open would tilt them.
- Fear's "bet at least the pot" compares the amount owed to the pot before that bet.
- Vice hints are honest 75% of the time; a natural tilt adds 3 weight to the true Vice in the dossier.
- If Jack wins a pot but nets nothing (a chop), Insight neither pays nor resets. Halving only happens when Jack loses chips at showdown.
- A table counts as cleared whenever the score is at or over quota at the end, even if Jack busts after reaching it.
- A wrong Provoke also rules that Vice out in the dossier.
