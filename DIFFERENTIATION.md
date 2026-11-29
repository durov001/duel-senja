# DIFFERENTIATION.md — DUEL SENJA vs house game #2 (the kit starter)

The starter is "Block Dodger", a single-player dodge-and-collect game.
DUEL SENJA shares nothing with it but the hand-in shape (canvas 2D,
static files, `main.ts` + `vendor/makefun-game.ts`). Five differences:

1. **Genre:** two-player fighting game — two fighters, best-of-3 rounds,
   timer, KO — vs dodge-and-collect (one paddle dodging falling blocks).
2. **Palette:** a dusk alun-alun (purple sky, orange sun, stone floor,
   teal vs red fighters) vs a dark screen with red blocks and gold coins.
3. **UI:** mirrored health bars, round pips, timer circle, segmented
   meter pips, move tokens vs score, lives and levels.
4. **Input:** two keyboards on one board (P1 WASD + FGH, P2 arrows +
   comma/period/slash) plus a VS CPU mode vs one-player movement only.
5. **Loop:** read the opponent — jab/heavy with different reach and
   recovery, block + chip, perfect parry, backstep into whiff-punish,
   hit-stop — vs dodging blocks and catching coins.
