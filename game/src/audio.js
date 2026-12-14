// Tiny WebAudio synth: no audio files, everything is oscillators.
// Sound starts on the first click or key press (browser autoplay rules).
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name) {
  if (!ctx || muted) return;
  if (name === 'select') tone(660, 0.07, 'triangle', 0.08);
  else if (name === 'move') { tone(300, 0.09, 'triangle', 0.06, 380); tone(340, 0.09, 'triangle', 0.05, 420, 0.09); }
  else if (name === 'hit') { tone(180, 0.16, 'square', 0.1, 70); tone(90, 0.2, 'sine', 0.16, 45); }
  else if (name === 'crit') { tone(880, 0.18, 'square', 0.09, 220); tone(120, 0.25, 'sine', 0.18, 40, 0.03); }
  else if (name === 'miss') tone(900, 0.14, 'sine', 0.06, 1400);
  else if (name === 'heal') { tone(523, 0.16, 'sine', 0.09); tone(659, 0.16, 'sine', 0.09, null, 0.1); tone(784, 0.24, 'sine', 0.1, null, 0.2); }
  else if (name === 'death') tone(392, 0.4, 'triangle', 0.12, 98);
  else if (name === 'turn') tone(494, 0.1, 'triangle', 0.07);
  else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.14));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.16));
}
