// audio.js — tiny WebAudio synth: engine hum, pickups, hits, fanfare.

let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 70;
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 620;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch (e) { ctx = null; }
}

export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function isMuted() { return muted; }

export function engineSound(speedFrac, racing) {
  if (!ctx || muted) return;
  engineOsc.frequency.setTargetAtTime(65 + speedFrac * 165, ctx.currentTime, 0.06);
  engineGain.gain.setTargetAtTime(racing ? 0.028 + speedFrac * 0.03 : 0, ctx.currentTime, 0.1);
}

function tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  count: () => tone(440, 0.16, "square", 0.08),
  go: () => tone(880, 0.42, "square", 0.1),
  box: () => { tone(660, 0.1, "triangle", 0.1); tone(990, 0.14, "triangle", 0.1, null, 0.07); },
  item: () => tone(1180, 0.18, "triangle", 0.11, 1560),
  boost: () => tone(300, 0.4, "sawtooth", 0.07, 900),
  spin: () => tone(700, 0.5, "square", 0.07, 140),
  shield: () => tone(520, 0.25, "sine", 0.12, 780),
  lap: () => { tone(784, 0.14, "triangle", 0.11); tone(1046, 0.2, "triangle", 0.11, null, 0.12); },
  finish: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.12, null, i * 0.16)),
  click: () => tone(700, 0.06, "triangle", 0.07),
  thunder: () => { tone(160, 0.5, "square", 0.14, 45); tone(90, 0.7, "sawtooth", 0.1, 38, 0.05); },
  petal: () => { tone(880, 0.12, "sine", 0.1); tone(1174, 0.16, "sine", 0.1, null, 0.09); },
  frost: () => { tone(1560, 0.3, "sine", 0.1, 620); tone(2090, 0.22, "triangle", 0.07, 880, 0.05); },
  golden: () => [660, 880, 1100, 1320].forEach((f, i) => tone(f, 0.16, "triangle", 0.1, null, i * 0.07)),
};
