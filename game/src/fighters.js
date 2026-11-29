// Fighter state for DUEL SENJA — one object per pendekar, a small state
// machine (idle / walk / jump / attack / block / hit / blockstun / dash /
// ko / victory) driven by frame data from config.js. Geometry helpers
// (hurtbox, attack box) live here so combat.js stays pure resolution.

import { BACKSTEP_COOLDOWN, BACKSTEP_SPEED, BACKSTEP_TICKS, FIGHTER_DEFS, GROUND_Y, PARRY_WINDOW_TICKS } from './config.js';

/** Build a fresh fighter from its definition, standing at x, facing dir. */
export function createFighter(defId, x, facing) {
  const def = FIGHTER_DEFS[defId];
  return {
    defId,
    def,
    name: def.name,
    title: def.title,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveTime: 0,
    attackHasHit: false,
    hp: def.maxHp,
    maxHp: def.maxHp,
    meter: 0,
    roundsWon: 0,
    combo: 0,
    blocking: false,
    parryWindow: 0,
    hitstun: 0,
    blockstun: 0,
    dashCooldown: 0,
    dashDirection: 1,
    dashSpeedCurrent: 0,
    onGround: true,
    renderScale: 1,
    positionHistory: [],
  };
}

/** Reset a fighter to the start of a round. */
export function resetFighterForRound(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.move = null;
  fighter.moveTime = 0;
  fighter.attackHasHit = false;
  fighter.hp = fighter.maxHp;
  fighter.meter = 0;
  fighter.combo = 0;
  fighter.blocking = false;
  fighter.parryWindow = 0;
  fighter.hitstun = 0;
  fighter.blockstun = 0;
  fighter.dashCooldown = 0;
  fighter.onGround = true;
  fighter.renderScale = 1;
  fighter.positionHistory.length = 0;
}

/** True when the fighter can start a new action. A move in recovery cannot
 *  be cancelled: only idle / walk / block start anything new. */
export function canAct(fighter) {
  return fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block';
}

/** The fighter's body box (hurtbox): a tall rectangle at its feet. */
export function fighterHurtbox(fighter) {
  const scale = fighter.def.scale * fighter.renderScale;
  const width = 56 * scale;
  const height = fighter.def.height * scale;
  return {
    x: fighter.x - width / 2,
    y: fighter.y - height,
    w: width,
    h: height,
  };
}

/** The active attack box, or null when no attack is in its active frames. */
export function fighterAttackBox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const data = fighter.def.moves[fighter.move];
  if (!data || data.range === undefined || fighter.moveTime < data.startup || fighter.moveTime >= data.startup + data.active) return null;
  const scale = fighter.def.scale * fighter.renderScale;
  const range = data.range * scale;
  const height = fighter.def.height * scale;
  const top = fighter.y - height * 0.78;
  if (fighter.facing > 0) {
    return { x: fighter.x + 8 * scale, y: top, w: range, h: height * 0.5 };
  }
  return { x: fighter.x - 8 * scale - range, y: top, w: range, h: height * 0.5 };
}

/** Start a move (jab / heavy / special). Returns false when it cannot start. */
export function startMove(fighter, moveName) {
  if (!canAct(fighter)) return false;
  const data = fighter.def.moves[moveName];
  if (!data) return false;
  if (moveName === 'special' && fighter.meter < data.cost) return false;
  if (moveName === 'special') fighter.meter -= data.cost;
  fighter.move = moveName;
  fighter.moveTime = 0;
  fighter.attackHasHit = false;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.blocking = false;
  return true;
}

/** Start a dash in the given direction. Returns false on cooldown. */
export function startDash(fighter, direction) {
  if (!canAct(fighter) || fighter.dashCooldown > 0 || !fighter.onGround) return false;
  fighter.state = 'dash';
  fighter.stateTime = 0;
  fighter.dashDirection = direction;
  fighter.dashSpeedCurrent = fighter.def.dashSpeed;
  fighter.dashCooldown = fighter.def.dashCooldown + fighter.def.dashTicks;
  fighter.blocking = false;
  return true;
}

/** Bayu's backstep: a short hop backwards on a double-tap away from the
 *  opponent. Real cooldown, NO invulnerability — a retreat that can itself
 *  be chased down. This is the defensive half of the whiff-punish game:
 *  backstep out of Raka's heavy, then step back in with a jab. */
export function tryBackstep(fighter) {
  if (fighter.defId !== 'bayu') return false;
  if (!canAct(fighter) || fighter.dashCooldown > 0 || !fighter.onGround) return false;
  fighter.state = 'dash';
  fighter.stateTime = 0;
  fighter.dashDirection = -fighter.facing;
  fighter.dashSpeedCurrent = BACKSTEP_SPEED;
  fighter.dashCooldown = BACKSTEP_COOLDOWN + BACKSTEP_TICKS;
  fighter.blocking = false;
  return true;
}

/** Enter block. Called on the block key's rising edge — that edge is also
 *  the parry window: a hit landing within 4 ticks is a perfect parry. */
export function startBlock(fighter) {
  if (!canAct(fighter)) return false;
  if (!fighter.blocking) fighter.parryWindow = PARRY_WINDOW_TICKS;
  fighter.state = 'block';
  fighter.stateTime = 0;
  fighter.blocking = true;
  return true;
}

/** Leave block (key released). */
export function endBlock(fighter) {
  if (fighter.state === 'block') {
    fighter.state = 'idle';
    fighter.stateTime = 0;
    fighter.blocking = false;
  }
}

/** Advance one fighter one tick: movement, gravity, state timers, facing. */
export function updateFighter(fighter, opponent, input, tick) {
  fighter.stateTime += 1;
  if (fighter.move) fighter.moveTime += 1;
  if (fighter.parryWindow > 0) fighter.parryWindow -= 1;
  if (fighter.dashCooldown > 0) fighter.dashCooldown -= 1;

  // Face the opponent whenever free to turn.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  switch (fighter.state) {
    case 'walk': {
      fighter.x += fighter.vx;
      break;
    }
    case 'jump': {
      fighter.vy += 0.8;
      fighter.y += fighter.vy;
      fighter.x += fighter.vx;
      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        fighter.onGround = true;
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
      break;
    }
    case 'attack': {
      const data = fighter.def.moves[fighter.move];
      if (data) {
        // Bayu's special is a dash-strike: he crosses the screen mid-move.
        if (fighter.move === 'special' && fighter.defId === 'bayu') {
          if (fighter.moveTime >= data.startup && fighter.moveTime < data.startup + data.active) {
            fighter.x += fighter.facing * data.dashSpeed;
          }
        }
        if (fighter.moveTime >= data.startup + data.active + data.recovery) {
          fighter.move = null;
          fighter.state = 'idle';
          fighter.stateTime = 0;
        }
      }
      break;
    }
    case 'dash': {
      fighter.x += fighter.dashDirection * fighter.dashSpeedCurrent;
      if (fighter.stateTime >= fighter.def.dashTicks) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
      }
      break;
    }
    case 'hit': {
      fighter.hitstun -= 1;
      fighter.x += fighter.vx;
      fighter.vx *= 0.85;
      if (fighter.hitstun <= 0) {
        fighter.state = 'idle';
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
      break;
    }
    case 'blockstun': {
      fighter.blockstun -= 1;
      fighter.x += fighter.vx;
      fighter.vx *= 0.85;
      if (fighter.blockstun <= 0) {
        fighter.state = 'block';
        fighter.stateTime = 0;
        fighter.vx = 0;
      }
      break;
    }
    case 'ko':
    case 'victory':
    case 'idle':
    case 'block':
    default:
      break;
  }

  // Stay inside the arena and never overlap the opponent's body.
  const halfWidth = 34 * fighter.def.scale * fighter.renderScale;
  fighter.x = Math.max(70 + halfWidth, Math.min(1280 - 70 - halfWidth, fighter.x));
  const gap = 52 * fighter.def.scale;
  if (Math.abs(fighter.x - opponent.x) < gap && fighter.state !== 'ko' && opponent.state !== 'ko') {
    fighter.x = opponent.x + (fighter.x >= opponent.x ? gap : -gap);
  }

  // Remember recent positions: the render draws 3 ghost afterimages from
  // this trail while a special or dash is running.
  fighter.positionHistory.push({ x: fighter.x, y: fighter.y, state: fighter.state, move: fighter.move, moveTime: fighter.moveTime, facing: fighter.facing });
  if (fighter.positionHistory.length > 14) fighter.positionHistory.shift();
}
