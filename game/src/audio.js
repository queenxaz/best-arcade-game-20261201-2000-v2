// WebAudio synth: all SFX + a small sequenced music loop. No external assets.
let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = null;
let step = 0;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.16;
  musicGain.connect(master);
  startMusic();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  shoot() { tone(880 + Math.random() * 120, 0.07, 'square', 0.08, 320); },
  enemyHit() { tone(220, 0.05, 'sawtooth', 0.06, 140); },
  explosion(big = false) {
    noise(big ? 0.5 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1400);
    tone(big ? 120 : 160, big ? 0.4 : 0.2, 'sine', 0.35, 40);
  },
  pickup() { tone(660, 0.08, 'sine', 0.14, 990); tone(990, 0.1, 'sine', 0.1, 1320, 0.05); },
  nearMiss() { tone(1400, 0.06, 'sine', 0.1, 1900); },
  playerHit() { noise(0.3, 0.4, 700); tone(200, 0.3, 'sawtooth', 0.25, 60); },
  coreHit() { tone(110, 0.35, 'sawtooth', 0.3, 55); tone(440, 0.18, 'square', 0.14, 330, 0.02); },
  waveClear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, f, i * 0.09)); },
  upgrade() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.15, f, i * 0.06)); },
  bossWarn() { tone(98, 0.5, 'sawtooth', 0.3, 65); tone(147, 0.5, 'sawtooth', 0.22, 98, 0.15); },
  gameOver() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, f * 0.9, i * 0.16)); },
  dash() { noise(0.12, 0.18, 2400); },
};

// Simple 16-step loop: driving bass + sparse lead, A minor.
const BASS = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 58.3, 0, 73.4, 0];
const LEAD = [220, 0, 0, 261.6, 0, 0, 329.6, 0, 0, 0, 392, 0, 329.6, 0, 261.6, 0];
function startMusic() {
  if (musicTimer) return;
  const stepDur = 60 / 116 / 2; // 116 BPM, 8th notes
  musicTimer = setInterval(() => {
    if (!ctx || muted) return;
    const b = BASS[step % 16];
    if (b) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = b;
      g.gain.setValueAtTime(0.5, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 1.8);
      o.connect(g).connect(musicGain); o.start(); o.stop(ctx.currentTime + stepDur * 2);
    }
    const l = LEAD[step % 16];
    if (l) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = l;
      g.gain.setValueAtTime(0.22, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 2.4);
      o.connect(g).connect(musicGain); o.start(); o.stop(ctx.currentTime + stepDur * 2.5);
    }
    if (step % 4 === 2) { // hat tick
      const t0 = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.03);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g = ctx.createGain(); g.gain.value = 0.12;
      src.connect(f).connect(g).connect(musicGain); src.start(t0);
    }
    step = (step + 1) % 16;
  }, stepDur * 1000);
}
