// DUEL SENJA — boot + fixed-step loop + phase machine. The game runs at
// 60 ticks a second; rendering is every animation frame. Phases: menu,
// intro, fight, roundEnd, matchEnd, paused, shot (a frozen staged frame
// for screenshots). `window.__duel` exposes the state for play-testing;
// `window.__shotReady` fires after two paints in shot mode.

import { FPS, HELP_KEY, ROUND_SECONDS, ROUNDS_TO_WIN } from './config.js';
import { canAct, createFighter, endBlock, resetFighterForRound, startBlock, startDash, startMove, tryBackstep, updateFighter } from './fighters.js';
import { checkRoundEnd, resolveMeleeHits, updateProjectiles } from './combat.js';
import { decideCpuMove } from './ai.js';
import { createInput } from './input.js';
import { makeParticleSystem } from './particles.js';
import { makeRandom } from './random.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { playClickSound, playDashSound, playJumpSound, playRoundSound, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

/** Build a fresh game object. */
function createGame(seedValue) {
  return {
    seed: seedValue,
    random: makeRandom(seedValue),
    p1: createFighter('raka', 440, 1),
    p2: createFighter('bayu', 840, -1),
    phase: 'menu',
    phaseTime: 0,
    round: 1,
    timerTicks: ROUND_SECONDS * FPS,
    projectiles: [],
    particles: makeParticleSystem(),
    hitstop: 0,
    shake: 0,
    eventText: null,
    tick: 0,
    mode: '2p',
    roundWinner: null,
    roundEndReason: null,
    matchWinner: null,
    shotName: null,
    shotBanner: null,
    helpVisible: false,
    menuButtons: [
      { id: '2p', label: '2 PLAYERS', x: 430, y: 560, w: 190, h: 44 },
      { id: 'cpu', label: 'VS CPU', x: 660, y: 560, w: 190, h: 44 },
    ],
    rematchButtons: [
      { id: 'rematch', label: 'REMATCH', x: 545, y: 300, w: 190, h: 44 },
    ],
  };
}

const game = createGame(seed);
const input = createInput();
input.attach(canvas);

/** Start a match: reset pips, positions, timer, phase. */
function startMatch(mode) {
  game.mode = mode;
  game.round = 1;
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.matchWinner = null;
  game.roundWinner = null;
  game.projectiles.length = 0;
  game.particles.clear();
  game.eventText = null;
  game.shotBanner = null;
  resetFighterForRound(game.p1, 440, 1);
  resetFighterForRound(game.p2, 840, -1);
  game.timerTicks = ROUND_SECONDS * FPS;
  game.phase = 'intro';
  game.phaseTime = 0;
  playClickSound();
}

/** Start the next round after a round ends (or replay it after a draw). */
function startNextRound() {
  if (game.roundWinner && game.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
    game.matchWinner = game.roundWinner;
    game.phase = 'matchEnd';
    game.phaseTime = 0;
    return;
  }
  if (game.roundWinner) game.round += 1;
  game.projectiles.length = 0;
  game.eventText = null;
  resetFighterForRound(game.p1, 440, 1);
  resetFighterForRound(game.p2, 840, -1);
  game.timerTicks = ROUND_SECONDS * FPS;
  game.phase = 'intro';
  game.phaseTime = 0;
}

/** Feed one player's intent into their fighter for this tick. */
function applyPlayerIntent(fighter, opponent, intent, playerId) {
  if (fighter.state === 'ko' || fighter.state === 'victory') return;
  // Double-tap: forward dashes; backward is Bayu's backstep.
  const pending = input.takePendingDash(playerId);
  if (pending) {
    const toward = opponent.x >= fighter.x ? 1 : -1;
    if (pending.direction === -toward) {
      if (!tryBackstep(fighter)) startDash(fighter, pending.direction);
      else playDashSound();
    } else if (startDash(fighter, pending.direction)) {
      playDashSound();
    }
  }
  // Guard: the block key, held. The rising edge opens the parry window.
  if (intent.block) startBlock(fighter);
  else endBlock(fighter);
  if (!canAct(fighter)) return;
  if (intent.jab && startMove(fighter, 'jab')) return;
  if (intent.heavy && startMove(fighter, 'heavy')) return;
  if (intent.special && startMove(fighter, 'special')) {
    if (fighter.defId === 'bayu') playDashSound();
    return;
  }
  if (intent.jump && fighter.onGround) {
    fighter.state = 'jump';
    fighter.stateTime = 0;
    fighter.vy = fighter.def.jumpVelocity;
    fighter.vx = intent.move * fighter.def.walkSpeed * 0.8;
    fighter.onGround = false;
    fighter.blocking = false;
    game.particles.spawnDust(fighter.x, fighter.y, 4);
    playJumpSound();
    return;
  }
  if (intent.move !== 0) {
    fighter.state = 'walk';
    fighter.vx = intent.move * fighter.def.walkSpeed;
  } else if (fighter.state === 'walk') {
    fighter.state = 'idle';
    fighter.stateTime = 0;
    fighter.vx = 0;
  }
}

/** One fixed tick of the whole game. */
function updateGame() {
  game.tick += 1;
  input.tick = game.tick;
  game.phaseTime += 1;

  // Global keys: Enter starts, R rematches, M mutes, I helps, P pauses.
  if (input.pressed('Enter')) {
    unlockAudio();
    if (game.phase === 'menu') startMatch('2p');
    else if (game.phase === 'matchEnd') startMatch(game.mode);
  }
  if (input.pressed('KeyR') && game.phase === 'matchEnd') startMatch(game.mode);
  if (input.pressed('KeyM')) toggleMute();
  if (input.pressed(HELP_KEY)) game.helpVisible = !game.helpVisible;
  if ((input.pressed('Escape') || input.pressed('KeyP')) && (game.phase === 'fight' || game.phase === 'paused')) {
    game.phase = game.phase === 'fight' ? 'paused' : 'fight';
  }
  if (input.pressed('KeyC') && game.phase === 'menu') startMatch('cpu');

  // Mouse: menu buttons and the rematch button.
  for (const click of input.takeClicks()) {
    unlockAudio();
    const buttons = game.phase === 'menu' ? game.menuButtons : game.phase === 'matchEnd' ? game.rematchButtons : [];
    for (const button of buttons) {
      if (click.x >= button.x && click.x <= button.x + button.w && click.y >= button.y && click.y <= button.y + button.h) {
        if (button.id === '2p') startMatch('2p');
        else if (button.id === 'cpu') startMatch('cpu');
        else if (button.id === 'rematch') startMatch(game.mode);
      }
    }
  }

  switch (game.phase) {
    case 'menu': {
      updateFighter(game.p1, game.p2, null, game.tick);
      updateFighter(game.p2, game.p1, null, game.tick);
      game.particles.update();
      break;
    }
    case 'intro': {
      updateFighter(game.p1, game.p2, null, game.tick);
      updateFighter(game.p2, game.p1, null, game.tick);
      if (game.phaseTime === 45) playRoundSound();
      if (game.phaseTime >= 90) {
        game.phase = 'fight';
        game.phaseTime = 0;
      }
      break;
    }
    case 'fight': {
      if (game.hitstop > 0) {
        game.hitstop -= 1;
        game.particles.update();
        break;
      }
      const p1Intent = input.readPlayer('p1', game.p1, game.p2);
      const p2Intent = game.mode === 'cpu'
        ? decideCpuMove(game.p2, game.p1, game.random, game.tick)
        : input.readPlayer('p2', game.p2, game.p1);
      applyPlayerIntent(game.p1, game.p2, p1Intent, 'p1');
      applyPlayerIntent(game.p2, game.p1, p2Intent, 'p2');
      updateFighter(game.p1, game.p2, null, game.tick);
      updateFighter(game.p2, game.p1, null, game.tick);
      resolveMeleeHits(game);
      updateProjectiles(game);
      game.timerTicks -= 1;
      checkRoundEnd(game);
      game.particles.update();
      break;
    }
    case 'roundEnd': {
      updateFighter(game.p1, game.p2, null, game.tick);
      updateFighter(game.p2, game.p1, null, game.tick);
      game.particles.update();
      if (game.phaseTime >= 150) startNextRound();
      break;
    }
    case 'matchEnd': {
      updateFighter(game.p1, game.p2, null, game.tick);
      updateFighter(game.p2, game.p1, null, game.tick);
      game.particles.update();
      break;
    }
    case 'paused':
    case 'shot':
    default:
      break;
  }

  if (game.eventText) {
    game.eventText.ticks -= 1;
    if (game.eventText.ticks <= 0) game.eventText = null;
  }
  if (game.shake > 0) {
    game.shake *= 0.85;
    if (game.shake < 0.5) game.shake = 0;
  }
}

// ---- boot ----------------------------------------------------------------

if (shotName) {
  stageShot(game, shotName);
} else {
  game.p1.x = 520;
  game.p2.x = 760;
  game.p1.facing = 1;
  game.p2.facing = -1;
}

let lastTime = 0;
let accumulator = 0;
let paints = 0;
const STEP_MS = 1000 / FPS;

function frame(time) {
  requestAnimationFrame(frame);
  if (lastTime === 0) lastTime = time;
  const elapsed = Math.min(250, time - lastTime);
  lastTime = time;
  if (game.phase !== 'shot') {
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP_MS && steps < 5) {
      updateGame();
      accumulator -= STEP_MS;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
  }
  drawGame(ctx, game);
  paints += 1;
  if (shotName && paints >= 2 && !window.__shotReady) {
    window.__shotReady = true;
  }
}

requestAnimationFrame(frame);

// ---- test hooks: the play-test drives the game through these ------------
window.__duel = {
  game,
  startMatch,
  /** Advance the simulation N ticks synchronously (no rendering). */
  step(count) {
    for (let i = 0; i < count; i++) updateGame();
    return game;
  },
  /** Current state in one small snapshot for assertions. */
  snapshot() {
    return {
      phase: game.phase,
      round: game.round,
      timerTicks: game.timerTicks,
      p1: { hp: game.p1.hp, meter: game.p1.meter, state: game.p1.state, x: Math.round(game.p1.x), roundsWon: game.p1.roundsWon },
      p2: { hp: game.p2.hp, meter: game.p2.meter, state: game.p2.state, x: Math.round(game.p2.x), roundsWon: game.p2.roundsWon },
      projectiles: game.projectiles.length,
    };
  },
};
