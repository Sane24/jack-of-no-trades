# Parked: v1 hold'em combat

This folder holds the v1 build where no-limit hold'em betting was the combat:
betting engine, side pots, Monte Carlo equity, fold/call/raise sitter policy,
strength posterior, the table session and its bots.

SPEC v2 replaced that combat with the deckbuilder battle in `src/core/battle/`.
Nothing outside this folder imports it, and it is left out of typecheck, lint and tests.
It is kept for the "High Table" (optional full hold'em event) listed under Later in the spec.
The `*V1.ts` files are frozen copies of the shared modules it was written against.
