// Tiny WebAudio synth — every sound is generated, no audio files.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, freq = 900, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  card() { noise(0.12, 0.06, 1800); tone(520, 0.08, 'triangle', 0.05, 240); },
  hit() { noise(0.16, 0.16, 500); tone(150, 0.18, 'sawtooth', 0.08, -80); },
  heavy() { noise(0.3, 0.2, 320); tone(90, 0.35, 'sawtooth', 0.12, -40); },
  block() { tone(340, 0.14, 'square', 0.05); tone(510, 0.18, 'square', 0.04, 0, 0.05); },
  burn() { noise(0.35, 0.08, 2400); },
  coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.16, 'square', 0.05, 0, 0.07); },
  heal() { tone(523, 0.2, 'sine', 0.07); tone(784, 0.28, 'sine', 0.07, 0, 0.1); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.09, -90); },
  turn() { tone(440, 0.1, 'triangle', 0.06); },
  select() { tone(660, 0.06, 'triangle', 0.04); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, 0, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, 0, i * 0.16)); },
  relic() { tone(880, 0.2, 'sine', 0.07); tone(1174, 0.3, 'sine', 0.07, 0, 0.1); },
};
