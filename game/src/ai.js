// The CPU opponent for DUEL SENJA — deliberately simple, a training
// dummy with timing, not a claimed smart AI. Every reaction tick it picks
// one thing: walk in, strike when in reach, hold guard when the player
// swings, or step back when hurt. It never reads the player's inputs.

import { AI_REACTION_TICKS } from './config.js';

/** Decide the CPU's next action. Returns an input-shaped object the main
 *  loop feeds the fighter exactly like a keyboard. */
export function decideCpuMove(cpu, opponent, random, tick) {
  const input = { move: 0, jump: false, block: false, jab: false, heavy: false, special: false, dash: false };
  if (tick % AI_REACTION_TICKS !== 0) return input;

  const distance = Math.abs(opponent.x - cpu.x);
  const direction = opponent.x > cpu.x ? 1 : -1;
  const opponentAttacking = opponent.state === 'attack';
  const opponentRecovering = opponent.state === 'attack' && opponent.move
    && opponent.moveTime >= opponent.def.moves[opponent.move].startup + opponent.def.moves[opponent.move].active;

  // Hurt and far: step back and breathe.
  if (cpu.hp < cpu.maxHp * 0.25 && random.chance(0.5)) {
    input.move = -direction;
    return input;
  }
  // The player is swinging: sometimes hold guard.
  if (opponentAttacking && distance < 220 && random.chance(0.45)) {
    input.block = true;
    input.move = -direction;
    return input;
  }
  // The player whiffed and is recovering: step in and punish with a jab.
  if (opponentRecovering && distance < 260) {
    input.move = direction;
    input.jab = true;
    return input;
  }
  // In reach: strike. Heavy when the player is far inside reach, jab up close.
  if (distance < 150) {
    if (random.chance(0.65)) input.jab = true;
    else if (random.chance(0.5)) input.heavy = true;
    else input.move = direction;
    return input;
  }
  if (distance < 300 && random.chance(0.3)) {
    input.heavy = true;
    return input;
  }
  // Otherwise walk in. Sometimes spend meter on a special from mid-range.
  if (cpu.meter >= 25 && distance > 200 && distance < 500 && random.chance(0.25)) {
    input.special = true;
    return input;
  }
  input.move = direction;
  if (random.chance(0.08)) input.jump = true;
  return input;
}
