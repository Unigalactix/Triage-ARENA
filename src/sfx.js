let ctx;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, duration, type = 'sine', gain = 0.05, delay = 0) {
  if (muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx ||= new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const start = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  } catch {
    // Audio playback is optional and ignored when blocked by browser autoplay policy.
  }
}

export function playSfx(kind) {
  if (kind === 'click') tone(520, 0.06, 'triangle', 0.03);
  else if (kind === 'step') tone(220, 0.04, 'sine', 0.015);
  else if (kind === 'alert') { tone(880, 0.11, 'square', 0.035); tone(660, 0.14, 'square', 0.03, 0.12); }
  else if (kind === 'warn') { tone(240, 0.14, 'sawtooth', 0.03); tone(180, 0.18, 'sawtooth', 0.03, 0.11); }
  else if (kind === 'success') { tone(523, 0.1, 'triangle', 0.045); tone(659, 0.12, 'triangle', 0.045, 0.09); tone(784, 0.18, 'triangle', 0.05, 0.18); }
  else if (kind === 'levelup') { tone(523, 0.1, 'triangle', 0.05); tone(659, 0.1, 'triangle', 0.05, 0.09); tone(784, 0.12, 'triangle', 0.05, 0.18); tone(1046, 0.25, 'triangle', 0.055, 0.28); }
}
