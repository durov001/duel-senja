// Rendering for DUEL SENJA — canvas 2D, silhouette-first fighters with a
// dusk rim light and a geometric sash (the silat identity is in the pose
// and the clothing, not in text), mirrored health bars, segmented meter
// pips, move tokens, and one KO ribbon above the contact space. Nothing
// here touches game rules; it only draws the state it is given.

import { GROUND_Y, PALETTE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { fighterHurtbox } from './fighters.js';
import { drawStage } from './stage.js';

// ---- fighter poses -------------------------------------------------------

/** Joint positions for one fighter, from state + move progress. All
 *  coordinates are canvas pixels; `f` is +1/-1 facing. */
function computePose(fighter) {
  const s = fighter.def.scale * fighter.renderScale;
  const h = fighter.def.height * s;
  const x = fighter.x;
  const y = fighter.y;
  const f = fighter.facing;
  const t = fighter.stateTime;
  const bob = fighter.state === 'idle' ? Math.sin((t + fighter.x) * 0.08) * 2 : 0;
  const lean = fighter.state === 'hit' ? -28 : fighter.state === 'victory' ? 6 : 0;
  const hip = { x, y: y - h * 0.52 + bob * 0.4 };
  const shoulder = { x: x + lean * 0.4, y: y - h * 0.84 + bob };
  const head = { x: x + lean, y: y - h * 0.96 + bob };

  // Feet: idle stance is a wide silat kuda-kuda; walk swings them.
  const swing = fighter.state === 'walk' ? Math.sin(t * 0.35) * 14 * s : 0;
  let frontFoot = { x: x + f * (18 * s + swing), y };
  let backFoot = { x: x - f * (16 * s + swing), y };
  const frontKnee = { x: x + f * 10 * s, y: y - h * 0.26 };
  const backKnee = { x: x - f * 8 * s, y: y - h * 0.26 };

  // Hands: guard up by default; strikes extend the front arm.
  let frontHand = { x: x + f * 16 * s, y: y - h * 0.72 + bob };
  let backHand = { x: x - f * 6 * s, y: y - h * 0.66 + bob };
  let frontElbow = { x: x + f * 10 * s, y: y - h * 0.6 };
  let backElbow = { x: x - f * 12 * s, y: y - h * 0.56 };

  if (fighter.state === 'jump') {
    frontFoot.y = y - 26 * s;
    backFoot.y = y - 18 * s;
    frontKnee.y = y - h * 0.34;
    backKnee.y = y - h * 0.3;
  }
  if (fighter.state === 'attack' && fighter.move) {
    const data = fighter.def.moves[fighter.move];
    const progress = Math.min(1, fighter.moveTime / Math.max(1, data.startup));
    if (fighter.move === 'jab') {
      const reach = (10 + 66 * progress) * s;
      frontHand = { x: x + f * reach, y: y - h * 0.74 };
      frontElbow = { x: x + f * reach * 0.55, y: y - h * 0.68 };
    } else if (fighter.move === 'heavy') {
      const reach = (12 + 96 * progress) * s;
      frontHand = { x: x + f * reach, y: y - h * 0.7 };
      frontElbow = { x: x + f * reach * 0.55, y: y - h * 0.62 };
      shoulder.x += f * 10 * s * progress;
      head.x += f * 8 * s * progress;
    } else if (fighter.move === 'special' && fighter.defId === 'raka') {
      // Both arms thrust forward, palms open: the fireball leaves here.
      const reach = (14 + 52 * progress) * s;
      frontHand = { x: x + f * reach, y: y - h * 0.68 };
      backHand = { x: x + f * (reach - 8 * s), y: y - h * 0.76 };
      frontElbow = { x: x + f * reach * 0.5, y: y - h * 0.62 };
      backElbow = { x: x + f * reach * 0.45, y: y - h * 0.7 };
    } else if (fighter.move === 'special' && fighter.defId === 'bayu') {
      // Dash-strike: body leans hard forward, rear leg trails.
      shoulder.x += f * 16 * s;
      head.x += f * 14 * s;
      frontHand = { x: x + f * 44 * s, y: y - h * 0.62 };
      backHand = { x: x - f * 20 * s, y: y - h * 0.7 };
      backFoot = { x: x - f * 34 * s, y: y - 6 * s };
      frontFoot = { x: x + f * 26 * s, y };
    }
  }
  if (fighter.state === 'block' || fighter.state === 'blockstun') {
    // Arms crossed in front, slight crouch: the guard reads at a glance.
    frontHand = { x: x + f * 22 * s, y: y - h * 0.68 };
    backHand = { x: x + f * 20 * s, y: y - h * 0.78 };
    frontElbow = { x: x + f * 8 * s, y: y - h * 0.58 };
    backElbow = { x: x + f * 6 * s, y: y - h * 0.7 };
    shoulder.y += 4 * s;
    head.y += 4 * s;
  }
  if (fighter.state === 'hit') {
    frontHand = { x: x - f * 26 * s, y: y - h * 0.92 };
    backHand = { x: x - f * 30 * s, y: y - h * 0.62 };
  }
  if (fighter.state === 'dash') {
    shoulder.x += fighter.dashDirection * 8 * s;
    head.x += fighter.dashDirection * 8 * s;
    frontFoot = { x: x + fighter.dashDirection * 26 * s, y: y - 4 * s };
    backFoot = { x: x - fighter.dashDirection * 22 * s, y };
  }
  if (fighter.state === 'victory') {
    frontHand = { x: x + f * 8 * s, y: y - h * 1.08 };
    frontElbow = { x: x + f * 12 * s, y: y - h * 0.9 };
  }
  return { hip, shoulder, head, frontFoot, backFoot, frontKnee, backKnee, frontHand, backHand, frontElbow, backElbow, height: h, scale: s };
}

/** One limb: a dark silhouette stroke with a thin rim-light stroke on
 *  the sun side (the sun sits low on the right). */
function drawLimb(ctx, x1, y1, x2, y2, width, dark, rim) {
  // Preserve the caller's alpha (ghost afterimages draw at 0.14): the
  // rim must never reset it back to 1 mid-figure.
  const baseAlpha = ctx.globalAlpha;
  ctx.strokeStyle = dark;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(2, width * 0.28);
  ctx.globalAlpha = baseAlpha * 0.95;
  ctx.beginPath();
  ctx.moveTo(x1 + 3, y1 - 1);
  ctx.lineTo(x2 + 3, y2 - 1);
  ctx.stroke();
  ctx.globalAlpha = baseAlpha;
}

/** The geometric sash: a diagonal band shoulder-to-hip with triangles. */
function drawSash(ctx, pose, fighter) {
  const s = pose.scale;
  const accent = fighter.def.colorAccent;
  const x1 = pose.shoulder.x - fighter.facing * 6 * s;
  const y1 = pose.shoulder.y + 4 * s;
  const x2 = pose.hip.x + fighter.facing * 8 * s;
  const y2 = pose.hip.y - 2 * s;
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(5, pose.height * 0.07);
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Three small cream triangles along the band: the pattern, not text.
  ctx.fillStyle = PALETTE.cream;
  for (let i = 1; i <= 3; i++) {
    const px = x1 + (x2 - x1) * (i / 4);
    const py = y1 + (y2 - y1) * (i / 4);
    const r = Math.max(3, 5 * s);
    ctx.beginPath();
    ctx.moveTo(px, py - r);
    ctx.lineTo(px + r, py + r);
    ctx.lineTo(px - r, py + r);
    ctx.closePath();
    ctx.fill();
  }
}

/** Draw one fighter from a pose (or a stored pose for a ghost). */
function drawFighterFromPose(ctx, fighter, pose, ghostAlpha) {
  const def = fighter.def;
  const dark = def.colorDark;
  const rim = def.colorRim;
  const s = pose.scale;
  ctx.save();
  if (ghostAlpha !== undefined) ctx.globalAlpha = ghostAlpha;

  if (fighter.state === 'ko') {
    // Lying flat: head left, feet right (facing away), arms sprawled.
    const y = fighter.y - 10 * s;
    ctx.strokeStyle = dark;
    ctx.lineWidth = pose.height * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fighter.x - 46 * s, y);
    ctx.lineTo(fighter.x + 52 * s, y + 4 * s);
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(fighter.x - 56 * s, y - 4 * s, pose.height * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fighter.x - 46 * s, y - pose.height * 0.09);
    ctx.lineTo(fighter.x + 52 * s, y - pose.height * 0.09);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const limbWidth = Math.max(7, pose.height * 0.11);
  // Legs.
  drawLimb(ctx, pose.hip.x, pose.hip.y, pose.frontKnee.x, pose.frontKnee.y, limbWidth, dark, rim);
  drawLimb(ctx, pose.frontKnee.x, pose.frontKnee.y, pose.frontFoot.x, pose.frontFoot.y, limbWidth * 0.9, dark, rim);
  drawLimb(ctx, pose.hip.x, pose.hip.y, pose.backKnee.x, pose.backKnee.y, limbWidth, dark, rim);
  drawLimb(ctx, pose.backKnee.x, pose.backKnee.y, pose.backFoot.x, pose.backFoot.y, limbWidth * 0.9, dark, rim);
  // Sarong: cloth from waist to knees, so the silhouette reads as a
  // clothed fighter, not a stick figure.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(pose.hip.x - pose.height * 0.1, pose.hip.y);
  ctx.lineTo(pose.hip.x + pose.height * 0.1, pose.hip.y);
  ctx.lineTo(pose.hip.x + pose.height * 0.15, pose.hip.y + pose.height * 0.26);
  ctx.lineTo(pose.hip.x - pose.height * 0.15, pose.hip.y + pose.height * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pose.hip.x + pose.height * 0.1, pose.hip.y);
  ctx.lineTo(pose.hip.x + pose.height * 0.15, pose.hip.y + pose.height * 0.26);
  ctx.stroke();
  // Torso, with a shoulder bar for upper-body mass.
  drawLimb(ctx, pose.hip.x, pose.hip.y, pose.shoulder.x, pose.shoulder.y, limbWidth * 1.6, dark, rim);
  drawLimb(ctx, pose.shoulder.x - fighter.facing * pose.height * 0.09, pose.shoulder.y, pose.shoulder.x + fighter.facing * pose.height * 0.09, pose.shoulder.y, limbWidth * 1.1, dark, rim);
  // Sash across the torso.
  drawSash(ctx, pose, fighter);
  // Arms.
  drawLimb(ctx, pose.shoulder.x, pose.shoulder.y, pose.frontElbow.x, pose.frontElbow.y, limbWidth * 0.85, dark, rim);
  drawLimb(ctx, pose.frontElbow.x, pose.frontElbow.y, pose.frontHand.x, pose.frontHand.y, limbWidth * 0.8, dark, rim);
  drawLimb(ctx, pose.shoulder.x, pose.shoulder.y, pose.backElbow.x, pose.backElbow.y, limbWidth * 0.85, dark, rim);
  drawLimb(ctx, pose.backElbow.x, pose.backElbow.y, pose.backHand.x, pose.backHand.y, limbWidth * 0.8, dark, rim);
  // Fists in the fighter's main colour.
  ctx.fillStyle = def.colorMain;
  ctx.beginPath();
  ctx.arc(pose.frontHand.x, pose.frontHand.y, limbWidth * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pose.backHand.x, pose.backHand.y, limbWidth * 0.58, 0, Math.PI * 2);
  ctx.fill();
  // Head + headband.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(pose.head.x, pose.head.y, pose.height * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pose.head.x, pose.head.y, pose.height * 0.085, -0.6, 1.2);
  ctx.stroke();
  ctx.strokeStyle = def.colorAccent;
  ctx.lineWidth = Math.max(3, pose.height * 0.03);
  ctx.beginPath();
  ctx.moveTo(pose.head.x - pose.height * 0.08, pose.head.y - pose.height * 0.02);
  ctx.lineTo(pose.head.x + pose.height * 0.08, pose.head.y - pose.height * 0.02);
  ctx.stroke();
  // Guard shimmer: a blue arc in front while blocking.
  if (fighter.state === 'block' || fighter.state === 'blockstun') {
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pose.shoulder.x + fighter.facing * 26 * s, pose.shoulder.y + pose.height * 0.12, pose.height * 0.3, -1.2, 1.2);
    ctx.stroke();
  }
  // Fire glow on Raka's fist during heavy / special.
  if (fighter.defId === 'raka' && fighter.state === 'attack' && (fighter.move === 'heavy' || fighter.move === 'special')) {
    const glow = ctx.createRadialGradient(pose.frontHand.x, pose.frontHand.y, 2, pose.frontHand.x, pose.frontHand.y, 34 * s);
    glow.addColorStop(0, 'rgba(255, 213, 79, 0.95)');
    glow.addColorStop(0.5, 'rgba(255, 140, 66, 0.55)');
    glow.addColorStop(1, 'rgba(255, 140, 66, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pose.frontHand.x, pose.frontHand.y, 34 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw a fighter, with 3 ghost afterimages while dashing or specialing. */
function drawFighter(ctx, fighter) {
  if ((fighter.state === 'dash' || (fighter.state === 'attack' && (fighter.move === 'special' || fighter.move === 'heavy')))
    && fighter.positionHistory.length > 12) {
    for (let i = 0; i < 3; i++) {
      const past = fighter.positionHistory[fighter.positionHistory.length - 1 - (i + 1) * 4];
      if (!past) continue;
      const ghost = { ...fighter, x: past.x, y: past.y, state: past.state, move: past.move, moveTime: past.moveTime, facing: past.facing };
      drawFighterFromPose(ctx, ghost, computePose(ghost), 0.14);
    }
  }
  drawFighterFromPose(ctx, fighter, computePose(fighter));
}

/** A fireball: glowing orange orb with a trailing tail. */
function drawFireball(ctx, projectile) {
  const gradient = ctx.createRadialGradient(projectile.x, projectile.y, 2, projectile.x, projectile.y, 30);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.35, '#ffd54f');
  gradient.addColorStop(0.7, '#ff8c42');
  gradient.addColorStop(1, 'rgba(229, 57, 53, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(projectile.x, projectile.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(projectile.x, projectile.y, 9, 0, Math.PI * 2);
  ctx.fill();
}

// ---- HUD -----------------------------------------------------------------

/** One mirrored health bar: P1 drains toward the centre from the left,
 *  P2 from the right. A marker shape (triangle P1, diamond P2) names the
 *  side without colour alone. */
function drawHealthBar(ctx, fighter, x, y, w, alignLeft) {
  const fraction = Math.max(0, fighter.hp / fighter.maxHp);
  ctx.fillStyle = 'rgba(26, 18, 16, 0.85)';
  ctx.fillRect(x - 3, y - 3, w + 6, 32);
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 3, y - 3, w + 6, 32);
  const fillW = w * fraction;
  const fill = ctx.createLinearGradient(x, y, x + w, y);
  fill.addColorStop(0, '#ffd54f');
  fill.addColorStop(1, fraction < 0.3 ? '#e53935' : '#ff8c42');
  ctx.fillStyle = fill;
  if (alignLeft) ctx.fillRect(x, y, fillW, 26);
  else ctx.fillRect(x + w - fillW, y, fillW, 26);
  // Name + marker above the bar.
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = alignLeft ? 'left' : 'right';
  const nameX = alignLeft ? x : x + w;
  ctx.fillText(`${fighter.name} — ${fighter.title}`, nameX, y - 10);
  const markerX = alignLeft ? x + w + 14 : x - 14;
  const markerY = y - 18;
  ctx.fillStyle = fighter.def.colorAccent;
  ctx.beginPath();
  if (fighter.def.marker === 'triangle') {
    ctx.moveTo(markerX, markerY - 8);
    ctx.lineTo(markerX + 8, markerY + 6);
    ctx.lineTo(markerX - 8, markerY + 6);
  } else {
    ctx.moveTo(markerX, markerY - 9);
    ctx.lineTo(markerX + 8, markerY);
    ctx.lineTo(markerX, markerY + 9);
    ctx.lineTo(markerX - 8, markerY);
  }
  ctx.closePath();
  ctx.fill();
  // Round pips on their own row below the meter label: two per side,
  // filled with the fighter's accent while the round is won, dim while
  // it is not. (They used to sit directly under the health bar, where
  // the meter row painted over them — so only the ▲/◆ name markers
  // above the bar were visible and no round score could be read.)
  const pipY = y + 88;
  ctx.fillStyle = 'rgba(26, 18, 16, 0.72)';
  ctx.beginPath();
  if (alignLeft) ctx.roundRect(x - 6, pipY - 14, 64, 28, 6);
  else ctx.roundRect(x + w - 58, pipY - 14, 64, 28, 6);
  ctx.fill();
  for (let i = 0; i < 2; i++) {
    const px = alignLeft ? x + i * 28 : x + w - i * 28 - 20;
    ctx.fillStyle = i < fighter.roundsWon ? fighter.def.colorAccent : 'rgba(245, 234, 214, 0.25)';
    ctx.beginPath();
    if (fighter.def.marker === 'triangle') {
      ctx.moveTo(px + 10, pipY - 9);
      ctx.lineTo(px + 20, pipY + 9);
      ctx.lineTo(px, pipY + 9);
    } else {
      ctx.moveTo(px + 10, pipY - 10);
      ctx.lineTo(px + 20, pipY);
      ctx.lineTo(px + 10, pipY + 10);
      ctx.lineTo(px, pipY);
    }
    ctx.closePath();
    ctx.fill();
  }
}

/** Ten segmented meter pips under a health bar. */
function drawMeterPips(ctx, fighter, x, y, w) {
  const filled = Math.floor(fighter.meter / 10);
  const pipW = (w - 9 * 4) / 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < filled ? (fighter.meter >= 25 ? PALETTE.meterReady : PALETTE.meterFill) : 'rgba(245, 234, 214, 0.18)';
    ctx.fillRect(x + i * (pipW + 4), y, pipW, 12);
  }
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = fighter.meter >= 25 ? PALETTE.meterReady : PALETTE.creamDim;
  ctx.textAlign = 'left';
  ctx.fillText(fighter.meter >= 25 ? `METER ${Math.round(fighter.meter)} — SPECIAL READY` : `METER ${Math.round(fighter.meter)}`, x, y + 30);
}

/** One side's move tokens: three short lines, no paragraphs. */
function drawMoveTokens(ctx, fighter, x, y, alignLeft) {
  const def = fighter.def;
  const lines = fighter.defId === 'raka'
    ? ['RANGE  ●●●○', 'SPEED  ●●○○', 'POWER  ●●●●']
    : ['RANGE  ●●○○', 'SPEED  ●●●●', 'POWER  ●●○○'];
  ctx.fillStyle = 'rgba(26, 18, 16, 0.72)';
  ctx.fillRect(x, y, 210, 118);
  ctx.strokeStyle = 'rgba(245, 234, 214, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 210, 118);
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = def.colorAccent;
  ctx.textAlign = 'left';
  ctx.fillText(fighter.name, x + 14, y + 28);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  lines.forEach((line, i) => ctx.fillText(line, x + 14, y + 58 + i * 26));
  void alignLeft;
  void def;
}

/** The timer circle in the middle of the top bar. */
function drawTimer(ctx, seconds, round) {
  ctx.fillStyle = 'rgba(26, 18, 16, 0.85)';
  ctx.beginPath();
  ctx.arc(640, 46, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = seconds <= 10 ? '#e53935' : PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.fillText(String(seconds).padStart(2, '0'), 640, 56);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.creamDim;
  ctx.fillText(`ROUND ${round}`, 640, 96);
}

/** The bottom toolbar: both players' controls, one line each side. */
function drawToolbar(ctx, game) {
  ctx.fillStyle = 'rgba(26, 18, 16, 0.8)';
  ctx.fillRect(0, 748, VIEW_WIDTH, 52);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D GERAK · W LOMPAT · S BLOCK · F JAB · G HEAVY · H SPECIAL', 24, 780);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ GERAK · ↑ LOMPAT · ↓ BLOCK · , JAB · . HEAVY · / SPECIAL', VIEW_WIDTH - 24, 780);
  void game;
}

/** The one KO ribbon: a dark band above the contact space, never covering
 *  a head, a hand or a foot. */
function drawEventRibbon(ctx, text, color) {
  ctx.font = '900 92px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 90;
  const x = (VIEW_WIDTH - w) / 2;
  const y = 128;
  ctx.fillStyle = 'rgba(26, 18, 16, 0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 118, 10);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_WIDTH / 2, y + 88);
}

/** Combo counter, drawn next to the fighter who is landing it. */
function drawComboCounter(ctx, fighter) {
  if (fighter.combo < 2) return;
  const box = fighterHurtbox(fighter);
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(26, 18, 16, 0.85)';
  ctx.strokeText(`COMBO x${fighter.combo}`, fighter.x, box.y - 18);
  ctx.fillStyle = '#ffd54f';
  ctx.fillText(`COMBO x${fighter.combo}`, fighter.x, box.y - 18);
}

/** The HUD: health, timer, pips, meter, move tokens, toolbar. */
function drawHud(ctx, game) {
  drawHealthBar(ctx, game.p1, 48, 34, 528, true);
  drawHealthBar(ctx, game.p2, 704, 34, 528, false);
  drawMeterPips(ctx, game.p1, 48, 76, 528);
  drawMeterPips(ctx, game.p2, 704, 76, 528);
  drawTimer(ctx, Math.max(0, Math.ceil(game.timerTicks / 60)), game.round);
  if (game.phase !== 'menu' && game.phase !== 'matchEnd') {
    drawMoveTokens(ctx, game.p1, 48, 140, true);
    drawMoveTokens(ctx, game.p2, 1022, 140, false);
  }
  drawComboCounter(ctx, game.p1);
  drawComboCounter(ctx, game.p2);
  drawToolbar(ctx, game);
  if (game.eventText && game.eventText.ticks > 0) {
    drawEventRibbon(ctx, game.eventText.text, game.eventText.color);
  }
}

/** The title screen: two pendekar facing off, modes to pick. */
function drawMenu(ctx, game) {
  ctx.fillStyle = 'rgba(26, 18, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(26, 18, 16, 0.9)';
  ctx.strokeText('DUEL SENJA', 640, 168);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('DUEL SENJA', 640, 168);
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.creamDim;
  ctx.fillText('RAKA vs BAYU — dua pendekar silat · best-of-3 · 60 detik', 640, 210);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Pilih mode — klik tombol di bawah, atau tekan ENTER untuk 2 PLAYERS', 640, 620);
  drawButtons(ctx, game.menuButtons);
}

/** Clickable buttons: orange pills with dark labels. */
function drawButtons(ctx, buttons) {
  for (const button of buttons) {
    ctx.fillStyle = 'rgba(255, 140, 66, 0.95)';
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = '#1a1210';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + 27);
  }
}

/** The match result: winner, pips, rematch prompt. */
function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(26, 18, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const winner = game.matchWinner;
  const text = winner ? `${winner.name} WINS — ${winner.roundsWon}-${winner === game.p1 ? game.p2.roundsWon : game.p1.roundsWon}` : 'DRAW';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(26, 18, 16, 0.9)';
  ctx.strokeText(text, 640, 210);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(text, 640, 210);
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.creamDim;
  ctx.fillText('REMATCH? Tekan R atau klik REMATCH', 640, 262);
  drawButtons(ctx, game.rematchButtons);
}

/** Draw one whole frame of the game. */
export function drawGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx);
  for (const projectile of game.projectiles) drawFireball(ctx, projectile);
  // The loser lies behind the winner in the draw order.
  const order = game.p1.state === 'ko' ? [game.p1, game.p2] : [game.p2, game.p1];
  for (const fighter of order) drawFighter(ctx, fighter);
  game.particles.draw(ctx);
  ctx.restore();

  // Soft vignette: the edges fall away, the fight stays the focal point.
  const vignette = ctx.createRadialGradient(640, 400, 320, 640, 400, 760);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawHud(ctx, game);
  // A staged shot may carry one banner line under the KO ribbon.
  if (game.shotBanner) {
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(game.shotBanner, VIEW_WIDTH / 2, 300);
  }
  if (game.phase === 'paused') {
    ctx.fillStyle = 'rgba(26, 18, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, 380);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.creamDim;
    ctx.fillText('Tekan P untuk lanjut', VIEW_WIDTH / 2, 430);
  }
  if (game.helpVisible) {
    ctx.fillStyle = 'rgba(26, 18, 16, 0.92)';
    ctx.beginPath();
    ctx.roundRect(340, 180, 600, 380, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText('BANTUAN — I untuk menutup', 640, 232);
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      'P1  A/D gerak · W lompat · S block',
      '     F jab · G heavy · H special (25 meter)',
      'P2  ←/→ gerak · ↑ lompat · ↓ block',
      '     , jab · . heavy · / special (25 meter)',
      'Tap 2x ke depan = dash · Bayu: tap 2x ke',
      'belakang = backstep (tanpa kebal)',
      'Block tepat sebelum hit = PARRY (+15 meter)',
      'ENTER mulai · R rematch · P pause · M bisu',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 380, 278 + i * 34));
  }
  if (game.phase === 'menu') drawMenu(ctx, game);
  if (game.phase === 'intro') {
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(26, 18, 16, 0.9)';
    ctx.strokeText(`ROUND ${game.round}`, 640, 250);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`ROUND ${game.round}`, 640, 250);
    if (game.phaseTime > 45) {
      ctx.font = '900 110px system-ui, sans-serif';
      ctx.strokeText('FIGHT!', 640, 380);
      ctx.fillStyle = '#ffd54f';
      ctx.fillText('FIGHT!', 640, 380);
    }
  }
  if (game.phase === 'roundEnd' && game.roundWinner) {
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`${game.roundWinner.name} TAKES ROUND ${game.round}`, 640, 300);
  }
  if (game.phase === 'matchEnd') drawMatchEnd(ctx, game);
}
