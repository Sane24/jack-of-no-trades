# Decisions

- Node 22 from nvm is used for dev; system Node 18 is too old for Vite 8. `.nvmrc` pins 22.
- `DEV.md` holds the commands and folder map so later sessions start fast.
- Fonts are self-hosted through @fontsource packages so the build works offline.
- Core state is plain JSON objects (RNG included) so saves are a straight JSON dump.
- A separate `tsconfig.core.json` with no DOM lib keeps `src/core` portable to Node, Tauri or Electron.
- The 10,000-hand random-bot engine sim lives in `src/core/table/engine.test.ts` so it runs with every `npm test`.
