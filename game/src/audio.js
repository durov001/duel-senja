// Synthesized sound effects for DUEL SENJA — every sound is built with the
// Web Audio API, no audio files, no network. The context is created lazily
// on the first user gesture (browsers block autoplay); in screenshot mode it
// simply stays silent.

let audioContext = null;
let muted = false;

/** Create (or reuse) the audio context. Safe to call before any gesture. */
function ensureAudioContext() {
  if (audioContext) return audioContext;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

/** Unlock audio on a real user gesture (key or click). */
export function unlockAudio() {
  const ctx = ensureAudioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** Toggle mute. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** One short synthesized tone burst: frequency slide + gain envelope. */
function playTone({ type = 'square', from = 440, to = 220, duration = 0.08, volume = 0.16, delay = 0 }) {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Audio is decoration; a failure must never break the fight.
  }
}

/** Filtered noise burst (whoosh / impact texture). */
function playNoise({ duration = 0.1, volume = 0.2, frequency = 1200, delay = 0 }) {
  if (muted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  } catch {
    // Audio is decoration; a failure must never break the fight.
  }
}

/** A punch landing: low thock + noise snap. */
export function playHitSound(heavy) {
  playTone({ type: 'square', from: heavy ? 180 : 260, to: 70, duration: heavy ? 0.14 : 0.09, volume: 0.22 });
  playNoise({ duration: 0.06, volume: 0.18, frequency: 900 });
}

/** A blocked hit: bright metallic tick. */
export function playBlockSound() {
  playTone({ type: 'triangle', from: 880, to: 660, duration: 0.06, volume: 0.12 });
  playNoise({ duration: 0.05, volume: 0.08, frequency: 3200 });
}

/** A perfect parry: high chime + shimmer. */
export function playParrySound() {
  playTone({ type: 'sine', from: 1320, to: 1760, duration: 0.16, volume: 0.18 });
  playTone({ type: 'sine', from: 1760, to: 2640, duration: 0.2, volume: 0.1, delay: 0.05 });
}

/** A fireball leaving the fist: rising whoosh. */
export function playFireballSound() {
  playNoise({ duration: 0.28, volume: 0.14, frequency: 700 });
  playTone({ type: 'sawtooth', from: 220, to: 520, duration: 0.22, volume: 0.06 });
}

/** A dash: short airy whoosh. */
export function playDashSound() {
  playNoise({ duration: 0.16, volume: 0.12, frequency: 1800 });
}

/** A jump: quick upward blip. */
export function playJumpSound() {
  playTone({ type: 'sine', from: 300, to: 560, duration: 0.09, volume: 0.08 });
}

/** Round start: two-note fight horn. */
export function playRoundSound() {
  playTone({ type: 'square', from: 392, to: 392, duration: 0.1, volume: 0.14 });
  playTone({ type: 'square', from: 523, to: 523, duration: 0.18, volume: 0.16, delay: 0.12 });
}

/** A knockout: deep boom + falling tone. */
export function playKnockoutSound() {
  playTone({ type: 'sine', from: 160, to: 40, duration: 0.5, volume: 0.3 });
  playNoise({ duration: 0.4, volume: 0.22, frequency: 300 });
}

/** A menu click. */
export function playClickSound() {
  playTone({ type: 'square', from: 700, to: 900, duration: 0.05, volume: 0.08 });
}
