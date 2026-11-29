// Tuning, palette and frame data for DUEL SENJA — every number the fight
// balances on lives here, so a balance pass touches one file only.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const GROUND_Y = 640;
export const FPS = 60;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const SPECIAL_METER_COST = 25;
export const METER_MAX = 100;
export const PARRY_WINDOW_TICKS = 4;
export const PARRY_METER_BONUS = 15;
export const BACKSTEP_TICKS = 12;
export const BACKSTEP_COOLDOWN = 50;
export const BACKSTEP_SPEED = 8;
export const HITSTOP_JAB = 4;
export const HITSTOP_HEAVY = 6;
export const HITSTOP_SPECIAL = 5;
export const HITSTOP_PARRY = 8;
export const BLOCKSTUN_TICKS = 8;

export const PALETTE = {
  skyTop: '#2a1a3a',
  skyMid: '#7a3b5e',
  skyLow: '#ff8c42',
  sunCore: '#ffd54f',
  sunGlow: '#ff9e57',
  hillFar: '#4a2b52',
  hillNear: '#33203f',
  roofTile: '#5e2f45',
  floorStone: '#3a2a1e',
  floorLine: '#57402c',
  floorGlow: '#ff9e57',
  crowdDark: '#1d1420',
  leaf: '#e8a34c',
  cream: '#f5ead6',
  creamDim: '#d8c49a',
  ink: '#1a1210',
  rakaRed: '#e53935',
  rakaOrange: '#ff8c42',
  rakaRim: '#ffb37a',
  bayuTeal: '#1b7a6e',
  bayuBlue: '#4fc3f7',
  bayuRim: '#9be8ff',
  sparkYellow: '#ffd54f',
  sparkOrange: '#ff8c42',
  guardBlue: '#6fd3ff',
  parryWhite: '#ffffff',
  hpFull: '#ffd54f',
  hpLow: '#e53935',
  meterFill: '#ffb300',
  meterReady: '#fff176',
};

// One fighter's identity: silhouette, reach, speed and damage. Raka is the
// bruiser (big, slow, long reach, heavy hits); Bayu is the rushdown fighter
// (slim, fast, short reach, dash). Frame data is in ticks at 60 fps.
export const FIGHTER_DEFS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Tinju Api',
    scale: 1.0,
    height: 210,
    maxHp: 120,
    walkSpeed: 3.2,
    jumpVelocity: -15,
    dashSpeed: 6.5,
    dashTicks: 12,
    dashCooldown: 48,
    colorMain: '#e53935',
    colorAccent: '#ff8c42',
    colorRim: '#ffb37a',
    colorDark: '#241612',
    marker: 'triangle',
    moves: {
      jab: { startup: 6, active: 4, recovery: 10, range: 95, damage: 4, knockback: 2, hitstop: 4, hitstun: 10, meterGain: 8 },
      heavy: { startup: 14, active: 5, recovery: 24, range: 140, damage: 10, knockback: 6, hitstop: 6, hitstun: 16, meterGain: 10 },
      special: { startup: 16, active: 2, recovery: 18, cost: 25, projectileSpeed: 7, damage: 12, hitstop: 5, meterGain: 0 },
    },
  },
  bayu: {
    id: 'bayu',
    name: 'BAYU',
    title: 'Tendangan Angin',
    scale: 0.88,
    height: 190,
    maxHp: 100,
    walkSpeed: 4.6,
    jumpVelocity: -16.5,
    dashSpeed: 9.5,
    dashTicks: 14,
    dashCooldown: 40,
    colorMain: '#1b7a6e',
    colorAccent: '#4fc3f7',
    colorRim: '#9be8ff',
    colorDark: '#12201e',
    marker: 'diamond',
    moves: {
      jab: { startup: 5, active: 3, recovery: 8, range: 72, damage: 3, knockback: 2, hitstop: 4, hitstun: 9, meterGain: 8 },
      heavy: { startup: 11, active: 5, recovery: 16, range: 108, damage: 7, knockback: 5, hitstop: 5, hitstun: 14, meterGain: 10 },
      special: { startup: 10, active: 14, recovery: 12, cost: 25, dashSpeed: 13, damage: 11, hitstop: 5, meterGain: 0 },
    },
  },
};

// Keyboard map. P1: WASD + FGH. P2: arrows + , . / . Enter starts,
// R rematches, Esc/P pauses, M mutes, I shows help, C toggles VS CPU
// on the menu. NOTE: help is I — H is P1 special and must stay free.
export const HELP_KEY = 'KeyI';
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', special: 'Slash' },
};

export const INPUT_BUFFER_TICKS = 6;
export const AI_REACTION_TICKS = 9;
