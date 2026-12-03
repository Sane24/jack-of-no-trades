# Decisions

## v1 (hold'em build, now parked)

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
- Sitters damp their raise weight by 0.5 for each bet or raise already made on the street and stop raising after 4. Without this, raise wars ended about one hand in six as a preflop all-in. Now about 3%.
- The odds gate shows "Read more to see odds" in the widget header so the widget stays short and the sitters' hats stay visible.
- Table 1 headless check after M3 (300 seeds): reader bot clears 61%, no-reading bot 51%. Tuning toward the 90% target is M6 work.
- Claims, Lock read and Trades are not in the M3 build; the Dossier shows Jack's current best guess and a disabled Lock button.
- After Table 1 the end screen offers "Play Table 1 again" or the title; the map arrives in M5.

## v2.1 migration: keep, adapt, park
- Keep: Vite, React, TS strict scaffold, tooling, self-hosted fonts, CSS tokens, the 1600x900 stage and the title screen.
- Keep: seeded RNG (`rng.ts`) and its tests.
- Keep: playing card model, moved to `src/core/cards/playing.ts`.
- Keep: hand evaluator and its tests, moved to `src/core/cards/evaluator.ts`; counts of 5+ (duplicate cards) now score as quads.
- Keep: sitter SVGs, Blank Jack, card SVGs, mirror, fog, grain, tooltip layer, settings panel, dev panel shell.
- Keep: sitter profile (4-letter mask, Vice numbers) and the Liar decision, which gains the big-claim term from 6.6.
- Adapt: `balance.ts` rewritten with v2 numbers (Self, Nerve, hand bases, tiers, intent policy, tells, tilt, Lock, Claims).
- Adapt: `content/cards.ts` now holds dual-use cards (rank, suit, ability); v1 Read cards parked as `legacy/readCardsV1.ts`.
- Adapt: roster gets fixed cores and wounds from 6.8 (Quill III, Fenn IV, Harrow VI, Wren IX and Hale II changed from v1).
- Adapt: tells become intent tells (S 85% honest, N 60%, I speaks on 60% of turns) plus trait tells and Vice hints; v1 signature tells parked.
- Adapt: `reads.ts` keeps evidence and reveals, logs by turn, counts unknown axes 50/50 for odds (6.7) and judges Locks.
- Adapt: `game.ts` holds a run (Self 60, deck specs) and a battle instead of a table.
- Adapt: hand scoring becomes Pressure (M1); the betting HUD becomes the Flow04 battle HUD (M3). Those UI files wait in `src/ui/battle/`, out of typecheck until M3.
- Adapt: `useNewEvents` takes the event list as an argument, so UI hooks don't depend on the store shape.
- Park: betting engine, side pots, equity, table session, fold/call/raise policy, strength posterior, v1 bots and debug script, in `src/core/legacy/`. Nothing imports it; it's out of typecheck, lint and tests; frozen `*V1.ts` copies keep it readable.
- Delete: hold'em-only UI (betting action bar, bet sizing, read hand fan, table screen). Git history keeps them.
- The old v1 save key (`jnt.save`) is cleared on load; v2 uses separate run and meta keys.

## Plan against SPEC v2.1 and the Flow screens
Conflicts in the current code, in the order I'll fix them:
1. Combat is hold'em betting with a quota. Fix: battle core with dual-use cards, Cast vs Commit, Pressure, intents and counters (M1, M2).
2. Sitters pick fold/call/raise from hand strength. Fix: PRESS/GUARD/PROBE policy from mask and state, J cycles, S/N habits, tilt Vice moves (M2).
3. Insight resets on a pot win and multiplies payouts. Fix: Insight builds across turns and is spent by a Hand or Claim (M1).
4. Mirror shards are lives. Fix: Self 60 carries across the run; Strain hits Guard first (M1, M3).
5. Locking 3 letters gave a Trade. Fix: 3+ right letters = Read, 4 + Vice = Understood, wrong = 8 Strain and 10 Guard (M2, M3).
6. Claims were a showdown option. Fix: face-down cards at a target, accept or Liar, Show or Double down (M1 math, M3 overlay).
7. Table HUD (stakes plaque, betting bar, Read hand) becomes the Flow04 battle HUD; endings follow Flow06; tooltips follow Flow05 (M3).
8. "Begin the Night" goes straight to the tutorial duel until the starter pick, map and Green Room land (M5, M6).
Already matching, kept as is: RNG, evaluator, profiles, trait tells, dossier evidence and leaning, Liar formula, stage and art.


## v2 build
- Resonance uses the target's true mask. The preview shows it only once Jack knows the two letters; before that it reads "× ?" and a resonant Hand lands harder than shown.
- Exposed cards score half their rank, rounded down, not half the whole Hand.
- Only scoring cards count toward the rank sum: a pair scores its two cards, high card scores its top card, kickers never score.
- Claims get no Resonance, since the cards are face down.
- Gift cards are one-time: cast, committed or discarded, they leave play for the battle.
- A Claim is true when the real hand is at least the declared category.
- Predictions can be set or changed any time during Jack's turn; they lock in at End Turn.
- PROBE steals 1 Insight when Jack has 2 or more; at 1 it Exposes one card of his next draw.
- A sitter's Guard lasts until their next action; Jack's Guard clears at the start of his turn.
- Vice moves can't be predicted: tilting mid-turn turns that turn's action into the Vice move and clears the call. Vanity is the exception: it acts normally but its tells lie.
- Sloth's shut down skips its first tilted turn and guards on the other.
- Confirmation Bias adds +1 to the next right call (+2 on a normal sitter, +3 on a Read one).
- A sitter Exposed by a true claim shows Jack its next intent for sure.
- A Hand or Claim spends Insight even when the claim is caught.
- Fear tilts every Fear sitter at the table when any Hand deals 50+; being caught lying tilts every Wrath sitter.
- The odds widget guesses a J sitter's cycle from its move three turns ago.
- Mirror Them on a PROBE shows the sitter's intent this turn.
- Lock fills in revealed letters automatically; under 3 letters it is refused without spending Nerve.
- Hands and Claims record their score before the break is checked, so the hit animates before "Broken".
- Impossible claims use the 0.95 call chance from 6.6 (section 5.5 says "always"); 1 in 20 still slips through.
- Picking or skipping the reward card ends the M3 slice and clears the run save; the map takes over in M5.
- Tutorial Penhallow has 120 Composure (top of the duel range). At 90 both bots broke her in 3 to 4 turns, before reading could matter.
- M3 tutorial duel, 400 seeds: reader bot wins 100% in 4.5 turns (loses 4.8 Self), brawler wins 100% in 5.3 turns (loses 16.2 Self). Neither bot Understands yet; tuning toward the 30% Understand target is M7.
- The screen shake toggles a class instead of remounting the battle screen, so banners, pops and the score count-up survive a hit.
- Commit has three ways in: drag the card up, shift-click it, or the hover tab above it (keyboard: number key then H).
- Penhallow's place card sits higher in a duel (y 336) so the committed cards and the preview plaques fit under it on the felt.
- The reward screen is a stub for M3: Flow06 layout, coin and Trade applied, card pick works, then back to the title.

## M4: tables and items
- Lady Hale's gift is the Calling Card (King of Coins, cost 0): +1 Nerve. Discarded unplayed, her Pride tilts her, same as Penhallow's tea.
- Until the map lands in M5, the reward screen offers "Next: a table of two" with sitters not met this run, so tables and items can be played now.
- At a table, while cards are committed, clicking a place card aims the Hand there (TARGET chip, gilt arc). Clicking the sitter's figure always opens the Dossier.
- The Hanged Man can only be used before casting or playing anything that turn. Calls are still allowed, and every intent is shown.
- Wheel of Fortune discards the hand the same way End Turn does, so a gift still in hand counts as discarded.
- The Magistrate skips the Strain of a caught lie; suspicion still rises and Wrath sitters still tilt.
- The Barrister and Solenne's Veil only skip the Insight loss; the call still counts as wrong in the stats. The Barrister is used first.
- The Clockmaker shows a J sitter's cycle after 6 of its moves: in the Dossier, as "CYCLE: X" in the call widget, and in the odds.
- The Cartographer shows leans at net 1 and puts the evidence counts next to each pole in the Dossier.
- The Notary marks floating tells HONEST or FALSE and adds a check or cross in the Dossier log.
- The claim picker shows exact Liar odds only for Read or Understood sitters, since the formula would give the mask away; the Painter shows as a line of text.
- Free casts (Locksmith, Cracked Monocle) show as a teal 0 in the card's cost circle.
- With three Trades worn, a new one waits on the reward screen: swap one out or keep yours.
- Elites give one of four Keepsakes (Monocle, Thimble, Penny, Marked Deck); the Veil and the Watch come from the boss and the Widow's Watch event.

## M5: the run
- Every battle's sitters are drawn when the run starts, without repeats; the map shows who sits at a card once it is open. The boss's starting mask is rolled then too, so the Rest can study it.
- The fork cards are both open at their step; taking one closes the other for the run.
- VII Self has 25% more Composure and +1 PRESS and GUARD ("two tougher sitters").
- The 8 fortunes are 4 Past buffs and 4 Present twists; the Future is a third card from the other Majors that always reveals the boss and one hint about her Vice. A reshuffle redraws Past and Present only.
- Fortune effects wait in the run and apply to the next battle node (the boss counts), then clear.
- Shop and Pawnshop card removal is once per visit; the Pawnshop buys one Trade per visit.
- A Trade bought with all slots full asks which one to give up, like the reward screen.
- Rest upgrades: Needle +3 Pressure, every other card with a cost of 1 or more costs 1 less. Zero-cost cards cannot be sharpened. Upgraded cards show a "+".
- Story choices never take Self below 1, so an event cannot end the run.
- Every event writes its page to the run (for the Almanac in M6), except walking past the mirror and leaving the portrait.
- The portrait asks for the Vice of a sitter met this run (not Fenn or Solenne). With both Arcana slots full, a right guess pays 8 coin.
- Solenne's phase 2 re-rolls 2 random axes (a letter can come back the same), clears what Jack knew of them, and drops her Read status. Her PROBE always Exposes a card in phase 2.
- A full, correct Lock on Solenne in phase 1 counts as a Read, with a note to bring her to half first.
- The boss gives no card pick. Understanding her gives INFJ The Oracle and Solenne's Veil; breaking her gives a pool Keepsake and 20 extra coin. Beating her is +3 Understanding, Understanding her +3 more.
- Understanding earned this run is shown on the run end; the meta layer (M6) banks it.
- Run end buttons go to the title or a new Night until the Green Room arrives in M6.
- Saves moved to version 3 (map and stop state); older saves are ignored.
