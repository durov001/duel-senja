// Input for DUEL SENJA — two keyboards on one board, mouse menu buttons,
// a 6-tick input buffer (so a press a few frames early still comes out),
// and double-tap detection: tap forward twice to dash, tap back twice
// for Bayu's backstep. Nothing here knows about fighting rules.

import { CONTROLS, INPUT_BUFFER_TICKS } from './config.js';

const DOUBLE_TAP_TICKS = 12;

/** Build the input state. Attach to window events once, read every tick. */
export function createInput() {
  const keysDown = new Set();
  // code -> tick of the last keydown edge (for the input buffer).
  const edgeTicks = new Map();
  // Per player: the last horizontal tap { code, tick } for double-tap.
  const lastTap = { p1: null, p2: null };
  // Pending double-tap dashes, read and cleared by the main loop.
  const pendingDash = { p1: null, p2: null };
  const clickQueue = [];

  function onKeyDown(event) {
    if (event.repeat) return;
    keysDown.add(event.code);
    edgeTicks.set(event.code, input.tick);
    // Double-tap left/right: dash forward, or backstep when tapping away.
    for (const player of ['p1', 'p2']) {
      const map = CONTROLS[player];
      if (event.code !== map.left && event.code !== map.right) continue;
      const previous = lastTap[player];
      if (previous && previous.code === event.code && input.tick - previous.tick <= DOUBLE_TAP_TICKS) {
        pendingDash[player] = { direction: event.code === map.right ? 1 : -1, tick: input.tick };
        lastTap[player] = null;
      } else {
        lastTap[player] = { code: event.code, tick: input.tick };
      }
    }
  }

  function onKeyUp(event) {
    keysDown.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = event.target.getBoundingClientRect();
    clickQueue.push({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  const input = {
    tick: 0,

    attach(canvas) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousedown', onMouseDown);
    },

    /** True while the key is held. */
    held(code) {
      return keysDown.has(code);
    },

    /** True when the key was pressed within the buffer window; consumes it. */
    pressed(code) {
      const at = edgeTicks.get(code);
      if (at === undefined || input.tick - at > INPUT_BUFFER_TICKS) return false;
      edgeTicks.delete(code);
      return true;
    },

    /** A double-tap dash waiting for this player, or null. Consumes it. */
    takePendingDash(player) {
      const pending = pendingDash[player];
      pendingDash[player] = null;
      return pending;
    },

    /** Queued canvas clicks in canvas pixels, drained by the main loop. */
    takeClicks() {
      return clickQueue.splice(0, clickQueue.length);
    },

    /** Read one player's full intent this tick: movement, guard, strikes.
     *  Guard is the block key ONLY (S / down-arrow): holding away walks
     *  backwards, so spacing and retreat stay possible. */
    readPlayer(player, fighter, opponent) {
      const map = CONTROLS[player];
      let move = 0;
      if (this.held(map.left)) move -= 1;
      if (this.held(map.right)) move += 1;
      return {
        move,
        jump: this.pressed(map.jump),
        block: this.held(map.block),
        jab: this.pressed(map.jab),
        heavy: this.pressed(map.heavy),
        special: this.pressed(map.special),
      };
    },

    /** Synthetic intent for tests and scripted shots: no keyboard needed. */
    makeIntent(overrides = {}) {
      return { move: 0, jump: false, block: false, jab: false, heavy: false, special: false, ...overrides };
    },
  };
  return input;
}
