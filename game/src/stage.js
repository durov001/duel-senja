// The arena for DUEL SENJA — Alun-Alun Senja, drawn once as layered
// silhouettes: a dusk sky, a low sun, distant candi roofs, joglo rooftops,
// hanging lanterns, a banyan tree and a still crowd. Static by design:
// the stage frames the fighters and never fights them.

import { GROUND_Y, PALETTE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

/** The dusk sky: purple up top, orange at the horizon, with the low sun. */
function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.85, PALETTE.skyLow);
  sky.addColorStop(1, '#c96a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 2);

  // Low sun, right of centre, behind where Bayu stands: both fighters
  // catch its rim light.
  const sunX = 880;
  const sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 213, 79, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 158, 87, 0.45)');
  glow.addColorStop(1, 'rgba(255, 158, 87, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
}

/** One joglo roof: a tiered trapezoid with upturned eaves. */
function drawJogloRoof(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, y);
  ctx.lineTo(x - w * 0.28, y - h * 0.55);
  ctx.lineTo(x + w * 0.28, y - h * 0.55);
  ctx.lineTo(x + w / 2 + 14, y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w * 0.3, y - h * 0.55);
  ctx.lineTo(x - w * 0.14, y - h);
  ctx.lineTo(x + w * 0.14, y - h);
  ctx.lineTo(x + w * 0.3, y - h * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 3, y - h - 12, 6, 12);
}

/** Far layer: hazy hills and candi silhouettes on the horizon. */
function drawFarLayer(ctx) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(220, 430, 460, 500);
  ctx.quadraticCurveTo(700, 560, 940, 490);
  ctx.quadraticCurveTo(1140, 440, 1280, 500);
  ctx.lineTo(1280, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Two candi spires, faint.
  ctx.fillStyle = '#3d2340';
  ctx.beginPath();
  ctx.moveTo(150, 500);
  ctx.lineTo(178, 420);
  ctx.lineTo(206, 500);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1050, 495);
  ctx.lineTo(1072, 435);
  ctx.lineTo(1094, 495);
  ctx.closePath();
  ctx.fill();
}

/** Mid layer: joglo rooftops and walls, darker than the sky, lighter
 *  than the crowd — the architecture of the alun-alun. */
function drawMidLayer(ctx) {
  ctx.fillStyle = PALETTE.hillNear;
  ctx.fillRect(0, 500, VIEW_WIDTH, GROUND_Y - 500);
  drawJogloRoof(ctx, 210, 512, 260, 90, PALETTE.roofTile);
  drawJogloRoof(ctx, 560, 520, 200, 70, '#542a40');
  drawJogloRoof(ctx, 1080, 508, 280, 96, PALETTE.roofTile);
  // Wall windows, warm lit.
  ctx.fillStyle = 'rgba(255, 190, 110, 0.75)';
  for (const wx of [150, 190, 230, 270, 1010, 1050, 1090, 1130, 1170]) {
    ctx.fillRect(wx, 540, 16, 26);
  }
  // Hanging lanterns on poles.
  for (const lx of [420, 700, 940]) {
    ctx.strokeStyle = '#2a1a20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 470);
    ctx.lineTo(lx, 520);
    ctx.stroke();
    ctx.fillStyle = '#ff9e57';
    ctx.beginPath();
    ctx.ellipse(lx, 532, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.ellipse(lx, 532, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Near layer: the banyan tree on the left and the still crowd. */
function drawNearLayer(ctx) {
  // Banyan: thick trunk, broad canopy, dark against the sky.
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.moveTo(48, GROUND_Y);
  ctx.quadraticCurveTo(60, 540, 74, 470);
  ctx.lineTo(96, 470);
  ctx.quadraticCurveTo(104, 550, 118, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(82, 440, 90, 46, 0, 0, Math.PI * 2);
  ctx.ellipse(150, 462, 64, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  // The crowd: still silhouettes along the back of the square.
  ctx.fillStyle = PALETTE.crowdDark;
  for (let i = 0; i < 26; i++) {
    const cx = 180 + i * 40 + (i % 3) * 8;
    if (cx > 560 && cx < 740) continue; // keep the centre clear for the fight
    ctx.beginPath();
    ctx.arc(cx, 606, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 12, 614, 24, 26);
  }
}

/** The stone floor: warm slabs with perspective seams and a sun glow. */
function drawFloor(ctx) {
  ctx.fillStyle = PALETTE.floorStone;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  const glow = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
  glow.addColorStop(0, 'rgba(255, 158, 87, 0.28)');
  glow.addColorStop(1, 'rgba(255, 158, 87, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 52);
  ctx.lineTo(VIEW_WIDTH, GROUND_Y + 52);
  ctx.moveTo(0, GROUND_Y + 108);
  ctx.lineTo(VIEW_WIDTH, GROUND_Y + 108);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(87, 64, 44, 0.7)';
  for (const px of [200, 420, 640, 860, 1080]) {
    ctx.beginPath();
    ctx.moveTo(px, GROUND_Y);
    ctx.lineTo(px - 40, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(245, 234, 214, 0.16)';
  ctx.fillRect(0, GROUND_Y - 3, VIEW_WIDTH, 3);
}

/** Draw the whole arena, back to front. */
export function drawStage(ctx) {
  drawSky(ctx);
  drawFarLayer(ctx);
  drawMidLayer(ctx);
  drawNearLayer(ctx);
  drawFloor(ctx);
}
