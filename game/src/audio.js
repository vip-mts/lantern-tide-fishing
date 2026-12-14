// Every sound in Lantern Tide is synthesised in the browser: water, casts,
// bites and the small brass bell of a landed fish. No audio files, no network.

let context = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.5;
  master.connect(context.destination);
  startWaterBed();
  return context;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (!context || muted) return;
  const at = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), at + seconds);
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(gain, at + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(amp).connect(master);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
}

function noiseBurst(seconds, { gain = 0.1, lowpass = 1200, delay = 0 } = {}) {
  if (!context || muted) return;
  const at = context.currentTime + delay;
  const frames = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = context.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(master);
  source.start(at);
}

// A quiet loop of filtered noise, breathing slowly, stands in for the lake.
function startWaterBed() {
  const frames = context.sampleRate * 3;
  const buffer = context.createBuffer(1, frames, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i += 1) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const amp = context.createGain();
  amp.gain.value = 0.05;
  const lfo = context.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = context.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(amp.gain);
  source.connect(filter).connect(amp).connect(master);
  source.start();
  lfo.start();
}

export const sounds = {
  cast() { noiseBurst(0.35, { gain: 0.05, lowpass: 2400 }); tone(620, 0.3, { type: 'sine', gain: 0.03, slideTo: 240 }); },
  plop() { tone(340, 0.16, { gain: 0.1, slideTo: 90 }); noiseBurst(0.12, { gain: 0.05, lowpass: 900 }); },
  nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.05 }); },
  bite() { tone(1175, 0.12, { type: 'triangle', gain: 0.1 }); tone(1568, 0.18, { type: 'triangle', gain: 0.1, delay: 0.09 }); noiseBurst(0.2, { gain: 0.08, lowpass: 1600 }); },
  reelTick() { tone(1900 + Math.random() * 300, 0.03, { type: 'square', gain: 0.012 }); },
  splash() { noiseBurst(0.4, { gain: 0.12, lowpass: 1100 }); },
  landed(rarity) {
    const base = { common: 523, uncommon: 587, rare: 659, epic: 784, legendary: 880 }[rarity] || 523;
    [0, 4, 7, 12].forEach((step, i) => tone(base * Math.pow(2, step / 12), 0.5, { type: 'triangle', gain: 0.09, delay: i * 0.11 }));
    noiseBurst(0.5, { gain: 0.07, lowpass: 1300 });
  },
  snapped() { tone(1500, 0.2, { type: 'sawtooth', gain: 0.06, slideTo: 300 }); noiseBurst(0.25, { gain: 0.08, lowpass: 2000 }); },
  coin() { tone(1568, 0.09, { type: 'square', gain: 0.04 }); tone(2093, 0.22, { type: 'square', gain: 0.04, delay: 0.07 }); },
  buy() { sounds.coin(); tone(1047, 0.3, { type: 'triangle', gain: 0.07, delay: 0.14 }); },
  goal() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.08, delay: i * 0.1 })); },
};
