// Combat resolution for DUEL SENJA — hitboxes, block + chip, the perfect
// parry, counter-hits, the real whiff-punish, combos that only chain while
// the defender is still in hitstun, meter, projectiles and the round end.
// One tick of fighting runs through resolveCombatTick; nothing here draws.

import { BLOCKSTUN_TICKS, HITSTOP_PARRY, PARRY_METER_BONUS, VIEW_WIDTH } from './config.js';
import { fighterAttackBox, fighterHurtbox } from './fighters.js';
import { playBlockSound, playFireballSound, playHitSound, playKnockoutSound, playParrySound } from './audio.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Meter gain, capped at 100. No comeback multiplier: meter is earned. */
function gainMeter(fighter, amount) {
  fighter.meter = Math.min(100, fighter.meter + amount);
}

/** Where a hit lands on the defender: the front of their body. */
function impactPoint(defender, attacker) {
  const box = fighterHurtbox(defender);
  return {
    x: attacker.facing > 0 ? box.x + 6 : box.x + box.w - 6,
    y: box.y + box.h * 0.42,
  };
}

/** What kind of opening a hit lands in: the defender is in a move's
 *  startup (counter), in a move's recovery after whiffing (punish), or
 *  in no opening at all. A defender who has already recovered, or who is
 *  blocking, is never a punish. */
export function hitOpeningType(defender) {
  if (defender.state !== 'attack' || !defender.move) return 'none';
  const data = defender.def.moves[defender.move];
  if (defender.moveTime < data.startup) return 'counter';
  if (defender.moveTime >= data.startup + data.active) return 'punish';
  return 'none';
}

/** Resolve a whiff-punish: the defender swung, missed, and is still locked
 *  in recovery when the hit lands. 1.25x damage, a longer freeze and a
 *  PUNISH popup — the one matchup interaction this game is built on:
 *  Bayu backsteps out of Raka's heavy, then steps in while Raka is still
 *  recovering from the whiff. */
export function resolveWhiffPunish(game, attacker, defender, moveData) {
  const damage = Math.round(moveData.damage * 1.25);
  const point = impactPoint(defender, attacker);
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.hitstun = moveData.hitstun + 4;
  defender.vx = attacker.facing * moveData.knockback;
  defender.move = null;
  defender.blocking = false;
  registerComboHit(game, attacker, defender);
  gainMeter(attacker, moveData.meterGain);
  gainMeter(defender, 5);
  game.hitstop = moveData.hitstop + 2;
  game.shake = 5;
  game.particles.spawnHitSpark(point.x, point.y, true);
  game.particles.spawnDamageNumber(point.x, point.y - 26, String(damage), '#ff9e57');
  game.particles.spawnEventText(attacker.x, attacker.y - attacker.def.height * attacker.def.scale - 30, 'PUNISH!', '#ff9e57', 30);
  playHitSound(true);
  return 'punish';
}

/** A combo only chains while the defender is still in hitstun from the
 *  previous hit — real hitstun continuity, not a 60-frame window that
 *  counts blocked or answered hits. One hit per attack is enforced by
 *  attackHasHit in the caller. */
function registerComboHit(game, attacker, defender) {
  if (defender.state === 'hit' && defender.hitstun > 0) attacker.combo += 1;
  else attacker.combo = 1;
}

/** One hit connects. Handles parry, block, counter, punish and clean hits. */
export function applyHit(game, attacker, defender, moveName, moveData) {
  const point = impactPoint(defender, attacker);

  // A perfect parry: block pressed within 4 ticks of the hit. No damage,
  // +15 meter, an 8-frame freeze, a white flash and a PARRY popup. The
  // attacker is left open for 10 ticks.
  if (defender.blocking && defender.parryWindow > 0) {
    defender.meter = Math.min(100, defender.meter + PARRY_METER_BONUS);
    game.hitstop = HITSTOP_PARRY;
    game.shake = 5;
    game.particles.spawnParryFlash(point.x, point.y);
    game.particles.spawnEventText(defender.x, defender.y - defender.def.height * defender.def.scale - 34, 'PARRY!', '#ffffff', 34);
    playParrySound();
    attacker.state = 'hit';
    attacker.stateTime = 0;
    attacker.hitstun = 10;
    attacker.vx = 0;
    attacker.move = null;
    game.eventText = { text: 'PARRY!', ticks: 40, color: '#ffffff' };
    return 'parry';
  }

  // A held block: chip damage (10%, at least 1), 8 ticks of blockstun, a
  // blue guard spark and a BLOCK popup. No knockdown, no combo.
  if (defender.blocking && defender.facing !== attacker.facing) {
    const chip = Math.max(1, Math.round(moveData.damage * 0.1));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.blockstun = BLOCKSTUN_TICKS;
    defender.vx = attacker.facing * 1.5;
    gainMeter(defender, 4);
    game.hitstop = 2;
    game.particles.spawnGuardSpark(point.x, point.y);
    game.particles.spawnEventText(defender.x, defender.y - defender.def.height * defender.def.scale - 30, 'BLOCK!', '#6fd3ff', 24);
    playBlockSound();
    return 'block';
  }

  // A whiff-punish: the defender is locked in recovery from a missed swing.
  if (hitOpeningType(defender) === 'punish') {
    return resolveWhiffPunish(game, attacker, defender, moveData);
  }

  // A clean hit. Counter-hit when the defender is in a move's startup:
  // 1.25x damage, a longer freeze and a COUNTER popup.
  const isCounter = hitOpeningType(defender) === 'counter';
  const damage = isCounter ? Math.round(moveData.damage * 1.25) : moveData.damage;
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.hitstun = moveData.hitstun + (isCounter ? 4 : 0);
  defender.vx = attacker.facing * moveData.knockback;
  defender.move = null;
  defender.blocking = false;
  registerComboHit(game, attacker, defender);
  gainMeter(attacker, moveData.meterGain);
  gainMeter(defender, 5);

  game.hitstop = isCounter ? moveData.hitstop + 2 : moveData.hitstop;
  game.shake = moveData.damage >= 10 ? 6 : 3;
  game.particles.spawnHitSpark(point.x, point.y, moveData.damage >= 10);
  game.particles.spawnDamageNumber(point.x, point.y - 26, String(damage), isCounter ? '#ff9e57' : '#ffd54f');
  if (isCounter) {
    game.particles.spawnEventText(attacker.x, attacker.y - attacker.def.height * attacker.def.scale - 30, 'COUNTER!', '#ff9e57', 30);
  }
  playHitSound(moveData.damage >= 10);
  return isCounter ? 'counter' : 'hit';
}

/** Raka's fireball: a projectile that crosses the screen until it hits,
 *  is blocked, is parried away, or leaves the arena. */
export function spawnFireball(game, owner) {
  const box = fighterHurtbox(owner);
  game.projectiles.push({
    owner,
    x: owner.x + owner.facing * 46,
    y: box.y + box.h * 0.42,
    vx: owner.facing * 7,
    damage: 12,
    hitstop: 5,
    hitstun: 14,
    knockback: 5,
    meterGain: 0,
    radius: 16,
    life: 200,
  });
  playFireballSound();
}

/** Move projectiles one tick and resolve their hits. */
export function updateProjectiles(game) {
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const projectile = game.projectiles[i];
    projectile.life -= 1;
    projectile.x += projectile.vx;
    // A dash-strike cuts through a fireball: the projectile dies, the dash lives.
    for (const fighter of [game.p1, game.p2]) {
      if (fighter === projectile.owner) continue;
      if (fighter.state === 'attack' && fighter.move === 'special' && fighter.defId === 'bayu') {
        const box = fighterHurtbox(fighter);
        if (Math.abs(projectile.x - fighter.x) < 60 && projectile.y > box.y && projectile.y < box.y + box.h) {
          game.particles.spawnHitSpark(projectile.x, projectile.y, false);
          game.projectiles.splice(i, 1);
          projectile.life = 0;
          break;
        }
      }
    }
    if (projectile.life <= 0) continue;
    if (projectile.x < -40 || projectile.x > VIEW_WIDTH + 40) {
      game.projectiles.splice(i, 1);
      continue;
    }
    const target = projectile.owner === game.p1 ? game.p2 : game.p1;
    if (target.state === 'ko') continue;
    const box = fighterHurtbox(target);
    if (projectile.x > box.x - projectile.radius && projectile.x < box.x + box.w + projectile.radius
      && projectile.y > box.y && projectile.y < box.y + box.h) {
      applyHit(game, projectile.owner, target, 'special', {
        damage: projectile.damage, hitstop: projectile.hitstop, hitstun: projectile.hitstun,
        knockback: projectile.knockback, meterGain: 0,
      });
      game.projectiles.splice(i, 1);
    }
  }
}

/** One tick of melee: each fighter's active attack box against the other. */
export function resolveMeleeHits(game) {
  for (const [attacker, defender] of [[game.p1, game.p2], [game.p2, game.p1]]) {
    if (attacker.state !== 'attack' || attacker.attackHasHit || !attacker.move) continue;
    const box = fighterAttackBox(attacker);
    if (!box) continue;
    const hurt = fighterHurtbox(defender);
    if (defender.state === 'ko') continue;
    if (!boxesOverlap(box, hurt)) continue;
    attacker.attackHasHit = true;
    const data = attacker.def.moves[attacker.move];
    applyHit(game, attacker, defender, attacker.move, data);
  }
  // Raka's fireball spawns once, at the first active tick of the swing.
  for (const fighter of [game.p1, game.p2]) {
    if (fighter.state === 'attack' && fighter.move === 'special' && fighter.defId === 'raka'
      && fighter.moveTime === fighter.def.moves.special.startup && !fighter.attackHasHit) {
      fighter.attackHasHit = true;
      spawnFireball(game, fighter);
    }
  }
}

/** End a round: award the pip, freeze the world on the KO, play the moment. */
export function endRound(game, winner, loser, reason) {
  if (game.phase !== 'fight') return;
  winner.roundsWon += 1;
  loser.state = 'ko';
  loser.stateTime = 0;
  loser.move = null;
  loser.blocking = false;
  winner.state = 'victory';
  winner.stateTime = 0;
  winner.move = null;
  game.phase = 'roundEnd';
  game.phaseTime = 0;
  game.roundEndReason = reason;
  game.roundWinner = winner;
  game.hitstop = 12;
  game.shake = 8;
  game.particles.spawnKnockoutBurst(loser.x, loser.y - 60);
  game.eventText = reason === 'time'
    ? { text: 'TIME UP!', ticks: 80, color: '#f5ead6' }
    : { text: 'K.O.!', ticks: 80, color: '#ffd54f' };
  playKnockoutSound();
}

/** Check the round end conditions: a KO, or the timer running out.
 *  Timeout compares HP as a FRACTION of each fighter's max — Raka's 120
 *  against Bayu's 100 would be unfair in absolute HP. Equal fractions
 *  are an explicit draw: nobody takes the round. */
export function checkRoundEnd(game) {
  if (game.phase !== 'fight') return;
  if (game.p1.hp <= 0 && game.p2.hp <= 0) {
    // Double KO: nobody takes the round.
    game.p1.state = 'ko';
    game.p2.state = 'ko';
    game.phase = 'roundEnd';
    game.phaseTime = 0;
    game.roundEndReason = 'double';
    game.roundWinner = null;
    game.eventText = { text: 'DOUBLE K.O.!', ticks: 80, color: '#ffd54f' };
    playKnockoutSound();
    return;
  }
  if (game.p1.hp <= 0) {
    endRound(game, game.p2, game.p1, 'ko');
    return;
  }
  if (game.p2.hp <= 0) {
    endRound(game, game.p1, game.p2, 'ko');
    return;
  }
  if (game.timerTicks <= 0) {
    const p1Fraction = game.p1.hp / game.p1.maxHp;
    const p2Fraction = game.p2.hp / game.p2.maxHp;
    if (Math.abs(p1Fraction - p2Fraction) < 1e-9) {
      game.phase = 'roundEnd';
      game.phaseTime = 0;
      game.roundEndReason = 'draw';
      game.roundWinner = null;
      game.eventText = { text: 'TIME UP — DRAW!', ticks: 80, color: '#f5ead6' };
      return;
    }
    const winner = p1Fraction > p2Fraction ? game.p1 : game.p2;
    const loser = winner === game.p1 ? game.p2 : game.p1;
    endRound(game, winner, loser, 'time');
  }
}
