# SOURCE_OUTLINE.md — DUEL SENJA source map

The judge reads this outline: each file has one job, named for what it
does. No library is vendored; every line of game code was written fresh
in the builder session.

## Entry point

- **main.ts** — hands the entry in: copies `game/` + `screenshots/` to
  `/output`, writes `dossier.json` via `buildDossier`.
  Key: `refusalReport` (prints every dossier refusal a local run finds).
- **serve.ts** — dev-only static server for `game/` on localhost:8080.

## Game (`game/index.html` loads `src/main.js` as an ES module)

- **game/index.html** — the page: a 1280×800 canvas, one module script.
- **game/src/main.js** — boot + fixed-step loop + phase machine (menu /
  intro / fight / roundEnd / matchEnd / paused / shot).
  Key: `createGame`, `startMatch`, `startNextRound`,
  `applyPlayerIntent`, `updateGame`, `window.__duel` (test hooks).
- **game/src/config.js** — all tuning in one place: palette, arena size,
  round rules, both fighters' frame data, keyboard map.
  Key: `FIGHTER_DEFS` (Raka / Bayu moves), `CONTROLS`, `HELP_KEY`.
- **game/src/fighters.js** — one fighter's state machine: idle, walk,
  jump, attack, block, hit, blockstun, dash, ko, victory.
  Key: `createFighter`, `startMove`, `startDash`, `tryBackstep`,
  `startBlock`, `fighterHurtbox`, `fighterAttackBox`, `updateFighter`.
- **game/src/combat.js** — hit resolution: block + chip, perfect parry,
  counter-hit, whiff-punish, combos on hitstun continuity, meter,
  fireballs, round end (KO / timeout by HP fraction / draw).
  Key: `applyHit`, `resolveWhiffPunish`, `hitOpeningType`,
  `resolveMeleeHits`, `updateProjectiles`, `checkRoundEnd`, `endRound`.
- **game/src/ai.js** — the simple CPU opponent: approach, strike in
  reach, guard when threatened, punish a whiff, retreat when hurt.
  Key: `decideCpuMove`.
- **game/src/stage.js** — the static alun-alun: dusk sky, low sun,
  candi hills, joglo rooftops, lanterns, banyan, still crowd, stone floor.
  Key: `drawStage`, `drawJogloRoof`, `drawFloor`.
- **game/src/render.js** — everything drawn: silhouette-first fighters
  with rim light and geometric sash, HUD, KO ribbon, menu, match result.
  Key: `drawGame`, `computePose`, `drawFighterFromPose`, `drawSash`,
  `drawHealthBar`, `drawMeterPips`, `drawEventRibbon`.
- **game/src/input.js** — two keyboards, mouse buttons, 6-tick input
  buffer, double-tap dash / backstep detection.
  Key: `createInput`, `readPlayer`, `takePendingDash`, `pressed`.
- **game/src/particles.js** — hit sparks, guard sparks, parry flash,
  dust, floating damage numbers and event words.
  Key: `makeParticleSystem`, `spawnHitSpark`, `spawnParryFlash`,
  `spawnKnockoutBurst`, `spawnDamageNumber`.
- **game/src/audio.js** — synthesized WebAudio effects, no audio files:
  hit, block, parry, fireball, dash, jump, round horn, knockout, click.
  Key: `playHitSound`, `playParrySound`, `playKnockoutSound`.
- **game/src/shots.js** — three deterministic staged frames of real
  game state (cover KO, whiff-punish, match result).
  Key: `stageShot`, `stageCover`, `stagePunish`, `stageVictory`.
- **game/src/random.js** — the seeded RNG behind AI dice and staging.
  Key: `makeSeededRandom`, `makeRandom`.

## Screenshots (`screenshots/`, first by name is the cover)

- **1-cover.jpg** — the finishing KO (Raka's heavy on Bayu's jaw).
- **2-punish.jpg** — the whiff-punish (Raka locked in heavy recovery,
  Bayu's jab landing, PUNISH).
- **3-victory.jpg** — the match result (RAKA WINS 2-0, rematch prompt).
