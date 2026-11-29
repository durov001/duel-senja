// Deterministic screenshot staging for DUEL SENJA — three frozen frames
// of real game state, rendered by the game's own renderer:
//   1-cover.jpg   the finishing KO: Raka's heavy lands on Bayu's jaw,
//                 Bayu at 0 HP, timer 00, pips 2-0, one K.O. ribbon.
//   2-punish.jpg  the real whiff-punish: Raka's heavy whiffed and locked
//                 in recovery, Bayu back in with a jab — PUNISH.
//   3-victory.jpg the match result: RAKA WINS 2-0, Bayu down, rematch.
// Staging sets the same fields a real fight would set; nothing is drawn
// by hand outside the game's render code.

import { GROUND_Y } from './config.js';
import { resetFighterForRound } from './fighters.js';

/** Place the fighters for the cover: Raka foreground bottom-left, Bayu
 *  midground top-right, the heavy fist touching Bayu's jaw. */
function stageCover(game) {
  const p1 = game.p1;
  const p2 = game.p2;
  resetFighterForRound(p1, 470, 1);
  resetFighterForRound(p2, 660, -1);
  p1.x = 470;
  p1.y = GROUND_Y;
  p2.x = 660;
  p2.y = GROUND_Y - 50;
  // Fighters fill 35-45% of the frame: Raka 357px, Bayu 295px tall.
  p1.renderScale = 1.7;
  p2.renderScale = 1.55;
  p1.hp = 80;
  p2.hp = 0;
  p1.meter = 100;
  p2.meter = 40;
  p1.roundsWon = 2;
  p2.roundsWon = 0;
  p1.state = 'attack';
  p1.move = 'heavy';
  p1.moveTime = 16; // first active tick: the fist is fully extended
  p1.stateTime = 16;
  p2.state = 'hit';
  p2.stateTime = 2;
  // Ghost afterimages: Raka drove in from the left.
  p1.positionHistory = [
    { x: 350, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 12, facing: 1 },
    { x: 390, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 14, facing: 1 },
    { x: 430, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 15, facing: 1 },
    { x: 450, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 460, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 465, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 468, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
    { x: 470, y: GROUND_Y, state: 'attack', move: 'heavy', moveTime: 16, facing: 1 },
  ];
  game.timerTicks = 0;
  game.round = 2; // Raka takes round 2 and the match 2-0: no round 3 exists.
  game.phase = 'shot';
  game.shotName = 'cover';
  game.eventText = { text: 'K.O.!', ticks: 9999, color: '#ffd54f' };
  game.shotBanner = 'RAKA WINS';
  // The impact: a big 3-layer spark where the fist meets Bayu's chest.
  game.particles.spawnHitSpark(655, 390, true);
  game.particles.spawnDamageNumber(730, 330, '10', '#ffd54f');
  game.particles.spawnDust(470, GROUND_Y, 6);
}

/** Place the fighters for the whiff-punish: Raka's heavy missed and is
 *  locked in its 24-tick recovery; Bayu stepped back in with a jab. */
function stagePunish(game) {
  const p1 = game.p1;
  const p2 = game.p2;
  resetFighterForRound(p1, 560, 1);
  resetFighterForRound(p2, 680, -1);
  p1.x = 560;
  p1.y = GROUND_Y;
  p2.x = 680;
  p2.y = GROUND_Y;
  p1.renderScale = 1.2;
  p2.renderScale = 1.2;
  p1.hp = 70;
  p2.hp = 90;
  p1.meter = 55;
  p2.meter = 30;
  p1.roundsWon = 1;
  p2.roundsWon = 0;
  // Raka: heavy startup 14 + active 5 = 19; moveTime 22 is deep in the
  // 24-tick recovery — the whiff is real and punishable.
  p1.state = 'attack';
  p1.move = 'heavy';
  p1.moveTime = 22;
  p1.stateTime = 22;
  // Bayu: jab startup 5, active 3 — moveTime 6 is the connecting tick.
  p2.state = 'attack';
  p2.move = 'jab';
  p2.moveTime = 6;
  p2.stateTime = 6;
  p2.combo = 1;
  // Dust trail behind Bayu: he backstepped, then came back in.
  p2.positionHistory = [
    { x: 800, y: GROUND_Y, state: 'dash', move: null, moveTime: 0, facing: -1 },
    { x: 760, y: GROUND_Y, state: 'dash', move: null, moveTime: 0, facing: -1 },
    { x: 730, y: GROUND_Y, state: 'idle', move: null, moveTime: 0, facing: -1 },
    { x: 710, y: GROUND_Y, state: 'walk', move: null, moveTime: 0, facing: -1 },
    { x: 695, y: GROUND_Y, state: 'walk', move: null, moveTime: 0, facing: -1 },
    { x: 685, y: GROUND_Y, state: 'attack', move: 'jab', moveTime: 4, facing: -1 },
    { x: 680, y: GROUND_Y, state: 'attack', move: 'jab', moveTime: 5, facing: -1 },
    { x: 680, y: GROUND_Y, state: 'attack', move: 'jab', moveTime: 6, facing: -1 },
  ];
  game.timerTicks = 32 * 60;
  game.round = 2;
  game.phase = 'shot';
  game.shotName = 'punish';
  game.eventText = { text: 'PUNISH!', ticks: 9999, color: '#ff9e57' };
  game.shotBanner = null;
  game.particles.spawnHitSpark(600, 470, false);
  game.particles.spawnDamageNumber(500, 380, '4', '#ffd54f');
  game.particles.spawnDust(780, GROUND_Y, 8);
}

/** Place the fighters for the match result: Raka's victory pose, Bayu
 *  down, the result and the rematch prompt. */
function stageVictory(game) {
  const p1 = game.p1;
  const p2 = game.p2;
  resetFighterForRound(p1, 520, 1);
  resetFighterForRound(p2, 820, -1);
  p1.x = 520;
  p1.y = GROUND_Y;
  p2.x = 820;
  p2.y = GROUND_Y;
  p1.renderScale = 1.25;
  p2.renderScale = 1.25;
  p1.hp = 55;
  p2.hp = 0;
  p1.meter = 60;
  p2.meter = 10;
  p1.roundsWon = 2;
  p2.roundsWon = 0;
  p1.state = 'victory';
  p1.stateTime = 30;
  p2.state = 'ko';
  p2.stateTime = 60;
  game.timerTicks = 0;
  game.round = 2; // the match ended in round 2 (2-0): no round 3 exists.
  game.phase = 'matchEnd';
  game.matchWinner = p1;
  game.shotName = 'victory';
  game.eventText = null;
  game.shotBanner = null;
  game.particles.spawnHitSpark(820, 560, true);
  game.particles.spawnDust(820, GROUND_Y, 8);
}

/** Stage one of the three shots. Unknown names fall back to the cover. */
export function stageShot(game, name) {
  game.particles.clear();
  game.projectiles.length = 0;
  game.hitstop = 0;
  game.shake = 0;
  if (name === 'punish') stagePunish(game);
  else if (name === 'victory') stageVictory(game);
  else stageCover(game);
}
