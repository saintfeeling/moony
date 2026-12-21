// Soft UI sounds, made on the fly with Web Audio (no sound files). Each theme has its own voice.
let ctx = null, master = null;
const audio = () => {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination); }
  return ctx;
};

// One note: a wave with a quick attack and an exponential fade.
function tone(t, { f, f2, type = "sine", dur = 0.25, vol = 0.2, delay = 0, q }) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), at = t + delay;
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur * 0.8);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let out = o;
  if (q) { const fl = c.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = q; o.connect(fl); out = fl; }
  out.connect(g); g.connect(master); o.start(at); o.stop(at + dur + 0.05);
}
// A short burst of filtered noise: crackles, taps and swishes.
function noise(t, { dur = 0.06, vol = 0.15, freq = 2000, type = "bandpass", delay = 0 }) {
  const c = audio(), n = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; fl.type = type; fl.frequency.value = freq; g.gain.value = vol;
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t + delay);
}

const crackle = (t, k = 5) => { for (let i = 0; i < k; i++) noise(t, { dur: 0.02 + Math.random() * 0.03, vol: 0.12 + Math.random() * 0.12, freq: 1500 + Math.random() * 3500, delay: i * 0.035 + Math.random() * 0.02 }); };
const notes = (t, fs, o) => fs.forEach((f, i) => tone(t, { ...o, f, delay: i * (o.step ?? 0.08) }));

// Each voice: tap (buttons and pages), toggle (switches and picks), start (Moony opens).
const VOICES = {
  chime: { tap: (t) => tone(t, { f: 1760, dur: 0.18, vol: 0.06 }), toggle: (t) => notes(t, [1319, 1976], { dur: 0.3, vol: 0.07 }), start: (t) => notes(t, [1047, 1319, 1568, 2093], { dur: 0.9, vol: 0.07, step: 0.11 }) },
  click: { tap: (t) => noise(t, { dur: 0.025, vol: 0.18, freq: 3200 }), toggle: (t) => { noise(t, { dur: 0.03, vol: 0.2, freq: 2400 }); noise(t, { dur: 0.03, vol: 0.14, freq: 3600, delay: 0.06 }); }, start: (t) => notes(t, [523, 784], { type: "triangle", dur: 0.5, vol: 0.08, step: 0.12 }) },
  pluck: { tap: (t) => tone(t, { f: 880, type: "triangle", dur: 0.16, vol: 0.07 }), toggle: (t) => notes(t, [988, 1319], { type: "triangle", dur: 0.25, vol: 0.07 }), start: (t) => notes(t, [659, 784, 988, 1175, 1319], { type: "triangle", dur: 0.7, vol: 0.06, step: 0.09 }) },
  crackle: { tap: (t) => crackle(t, 2), toggle: (t) => { crackle(t, 4); tone(t, { f: 220, dur: 0.3, vol: 0.06, q: 600 }); }, start: (t) => { crackle(t, 12); tone(t, { f: 196, f2: 262, dur: 1, vol: 0.06, q: 800 }); } },
  bubble: { tap: (t) => tone(t, { f: 500, f2: 1100, dur: 0.12, vol: 0.08 }), toggle: (t) => { tone(t, { f: 400, f2: 900, dur: 0.12, vol: 0.08 }); tone(t, { f: 600, f2: 1300, dur: 0.1, vol: 0.07, delay: 0.09 }); }, start: (t) => [0, 0.12, 0.2, 0.34].forEach((d, i) => tone(t, { f: 350 + i * 120, f2: 900 + i * 200, dur: 0.14, vol: 0.07, delay: d })) },
  wood: { tap: (t) => noise(t, { dur: 0.04, vol: 0.22, freq: 900 }), toggle: (t) => { noise(t, { dur: 0.05, vol: 0.22, freq: 700 }); noise(t, { dur: 0.05, vol: 0.18, freq: 1100, delay: 0.08 }); }, start: (t) => notes(t, [392, 523, 659], { type: "triangle", dur: 0.6, vol: 0.07, step: 0.13, q: 1800 }) },
  glass: { tap: (t) => { tone(t, { f: 1568, dur: 0.22, vol: 0.05 }); tone(t, { f: 2349, dur: 0.18, vol: 0.025 }); }, toggle: (t) => notes(t, [1175, 1760], { dur: 0.35, vol: 0.06 }), start: (t) => notes(t, [784, 1175, 1568, 2349], { dur: 1.1, vol: 0.05, step: 0.14 }) },
  coin: { tap: (t) => tone(t, { f: 1319, type: "square", dur: 0.08, vol: 0.025, q: 4000 }), toggle: (t) => notes(t, [988, 1319], { type: "square", dur: 0.14, vol: 0.03, step: 0.07, q: 4000 }), start: (t) => notes(t, [784, 988, 1319, 1568], { type: "square", dur: 0.3, vol: 0.03, step: 0.08, q: 3500 }) },
  thump: { tap: (t) => tone(t, { f: 160, f2: 90, dur: 0.12, vol: 0.18 }), toggle: (t) => { tone(t, { f: 180, f2: 90, dur: 0.14, vol: 0.18 }); noise(t, { dur: 0.03, vol: 0.1, freq: 2500, delay: 0.01 }); }, start: (t) => notes(t, [110, 165, 220], { type: "triangle", dur: 0.7, vol: 0.12, step: 0.16, q: 900 }) },
  bells: { tap: (t) => { tone(t, { f: 2093, dur: 0.2, vol: 0.05 }); tone(t, { f: 2637, dur: 0.15, vol: 0.03 }); }, toggle: (t) => notes(t, [1568, 2093], { dur: 0.3, vol: 0.06, step: 0.06 }), start: (t) => [1319, 1319, 1319, 0, 1319, 1319, 1319].forEach((f, i) => f && tone(t, { f, dur: 0.35, vol: 0.06, delay: i * 0.13 })) },
  spooky: { tap: (t) => tone(t, { f: 330, f2: 300, type: "sawtooth", dur: 0.18, vol: 0.04, q: 900 }), toggle: (t) => { tone(t, { f: 220, f2: 196, type: "sawtooth", dur: 0.4, vol: 0.05, q: 700 }); tone(t, { f: 233, f2: 207, type: "sawtooth", dur: 0.4, vol: 0.04, q: 700 }); }, start: (t) => notes(t, [220, 262, 311, 294], { type: "sawtooth", dur: 0.7, vol: 0.05, step: 0.18, q: 800 }) },
  sparkle: { tap: (t) => tone(t, { f: 2349, dur: 0.12, vol: 0.04 }), toggle: (t) => notes(t, [1760, 2349, 2794], { dur: 0.2, vol: 0.04, step: 0.05 }), start: (t) => notes(t, [1047, 1568, 2093, 2637, 3136], { dur: 0.5, vol: 0.04, step: 0.06 }) },
};
export const SOUND_VOICES = Object.keys(VOICES);

// Ask App to play a sound with the user's voice and volume (it stays silent when UI sounds are off).
export const sfx = (kind) => window.dispatchEvent(new CustomEvent("moony:sfx", { detail: kind }));

export function playSound(voice, kind, volume = 0.6) {
  try {
    const c = audio(), v = VOICES[voice] || VOICES.chime;
    if (c.state === "suspended") c.resume();
    master.gain.value = volume;
    v[kind]?.(c.currentTime + 0.01);
    return c.state === "running";
  } catch { return false; } // no audio device: stay silent
}
