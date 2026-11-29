/**
 * 8-bit sound effects synthesised with the Web Audio API (no audio files). Sounds only play after the
 * visitor has interacted with the page (browser autoplay rules) and while sound is on. The on/off
 * choice is remembered in localStorage (`sbg-sound`); on by default.
 */
export const SOUND_EVENT = "sbg:sound";
const STORAGE_KEY = "sbg-sound";

type Wave = OscillatorType;
type Note = { f: number; to?: number; dur: number; type?: Wave; gain?: number; at?: number };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let unlocked = false;
let read = false;
// An intro sound that was blocked (no gesture yet): played on the first gesture if it comes soon after
let deferred: { fn: () => void; at: number } | null = null;
const DEFER_MS = 6000;

function boot() {
  if (read || typeof window === "undefined") return;
  read = true;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {}
  // Autoplay rules: an AudioContext may only start after a user gesture, unless the browser says
  // it is allowed already (Firefox exposes this; elsewhere we wait for the first gesture)
  const nav = navigator as Navigator & { getAutoplayPolicy?: (type: string) => string };
  try {
    if (nav.getAutoplayPolicy?.("audiocontext") === "allowed") unlocked = true;
  } catch {}
  const unlock = () => {
    unlocked = true;
    if (enabled) audio();
    if (deferred && performance.now() - deferred.at < DEFER_MS) deferred.fn();
    deferred = null;
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
  window.addEventListener("keydown", unlock, { once: true, capture: true });
}
boot();

function audio() {
  if (!unlocked) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export const soundOn = () => {
  boot();
  return enabled;
};

export function setSound(on: boolean) {
  boot();
  enabled = on;
  try {
    if (on) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "off");
  } catch {}
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: on }));
}

export function subscribeSound(cb: () => void) {
  window.addEventListener(SOUND_EVENT, cb);
  return () => window.removeEventListener(SOUND_EVENT, cb);
}

function play(notes: Note[]) {
  boot();
  if (!enabled) return;
  const ac = audio();
  if (!ac || !master) return;
  const now = ac.currentTime + 0.005;
  for (const n of notes) {
    const t = now + (n.at ?? 0);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = n.type ?? "square";
    osc.frequency.setValueAtTime(n.f, t);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t + n.dur);
    // Short attack, exponential decay: a clean chip blip with no click
    const g = n.gain ?? 0.5;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(g, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);
    osc.connect(amp).connect(master);
    osc.start(t);
    osc.stop(t + n.dur + 0.02);
  }
}

/** Short noise burst (whooshes, thuds) */
function noise(dur: number, from: number, to: number, gain = 0.35, at = 0) {
  boot();
  if (!enabled) return;
  const ac = audio();
  if (!ac || !master) return;
  const t = ac.currentTime + 0.005 + at;
  const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(master);
  src.start(t);
  src.stop(t + dur);
}

// C major pentatonic, so every arpeggio sounds good together
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

let lastHover = 0;

/** Plays now if sound can start, otherwise once on the first gesture within a few seconds */
function intro(fn: () => void) {
  boot();
  if (unlocked) fn();
  else deferred = { fn, at: performance.now() };
}

export const sfx = {
  /** Pointer enters a link or button */
  hover() {
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    play([{ f: 1760, dur: 0.025, type: "square", gain: 0.12 }]);
  },
  /** Press on a link or button */
  click() {
    play([{ f: 620, to: 980, dur: 0.07, type: "square", gain: 0.32 }]);
  },
  /** Core team member on stage: a two-note pickup that climbs with the member */
  select(i: number) {
    const a = SCALE[i % SCALE.length];
    play([
      { f: a, dur: 0.07, type: "square", gain: 0.3 },
      { f: a * 1.5, dur: 0.12, type: "square", gain: 0.3, at: 0.07 },
    ]);
  },
  /** Easter egg or a palette pick: power-up arpeggio */
  power() {
    [0, 2, 4, 5].forEach((k, j) => play([{ f: SCALE[k], dur: 0.09, type: "square", gain: 0.3, at: j * 0.06 }]));
    play([{ f: SCALE[7], dur: 0.25, type: "triangle", gain: 0.4, at: 0.24 }]);
  },
  /** Palette swatch: a note per colour */
  palette(i: number) {
    const a = SCALE[(i * 2) % SCALE.length];
    play([
      { f: a, dur: 0.06, type: "square", gain: 0.28 },
      { f: a * 2, dur: 0.14, type: "triangle", gain: 0.35, at: 0.05 },
    ]);
  },
  /** Menu or panel opens / closes */
  open() {
    noise(0.18, 600, 4000, 0.25);
    play([{ f: 330, to: 880, dur: 0.14, type: "triangle", gain: 0.3 }]);
  },
  close() {
    noise(0.16, 4000, 600, 0.2);
    play([{ f: 880, to: 330, dur: 0.12, type: "triangle", gain: 0.28 }]);
  },
  /** Card picked up / dropped */
  grab() {
    play([{ f: 300, to: 520, dur: 0.06, type: "square", gain: 0.25 }]);
  },
  drop() {
    noise(0.08, 900, 200, 0.3);
    play([{ f: 180, to: 90, dur: 0.12, type: "triangle", gain: 0.45 }]);
  },
  /** Spin / throw */
  whoosh() {
    noise(0.28, 300, 3500, 0.3);
  },
  /** Loading screen: a soft rising blip per tenth of the counter (only when sound can already play) */
  loadTick(step: number) {
    play([{ f: 220 * 2 ** (step / 12), dur: 0.04, type: "square", gain: 0.12 }]);
  },
  /** Loading screen done: a rising sweep into a bright chord as the screen wipes away */
  boot() {
    intro(() => {
      noise(0.5, 300, 6000, 0.18);
      [0, 2, 4, 5, 7].forEach((k, j) => play([{ f: SCALE[k] / 2, dur: 0.09, type: "square", gain: 0.24, at: j * 0.055 }]));
      play([
        { f: SCALE[0], dur: 0.7, type: "triangle", gain: 0.3, at: 0.3 },
        { f: SCALE[2], dur: 0.7, type: "triangle", gain: 0.22, at: 0.3 },
        { f: SCALE[4] * 2, dur: 0.6, type: "square", gain: 0.08, at: 0.3 },
        { f: 65.41, dur: 0.5, type: "triangle", gain: 0.5, at: 0.3 },
      ]);
    });
  },
  /** Hero headline drops in: a scatter of blips as the letters land, then the card thuds down */
  heroIn() {
    intro(() => {
      for (let i = 0; i < 14; i++) {
        play([{ f: SCALE[Math.floor(Math.random() * SCALE.length)] * 2, dur: 0.035, type: "square", gain: 0.1, at: 0.05 + Math.random() * 0.8 }]);
      }
      noise(0.12, 800, 150, 0.3, 0.55);
      play([{ f: 110, to: 55, dur: 0.25, type: "triangle", gain: 0.55, at: 0.55 }]);
    });
  },
  /** Scroll: air rushing past, falling in pitch going down, rising going up; strength 0..1 from scroll speed */
  swoosh(dir: 1 | -1, strength: number) {
    const s = Math.min(1, Math.max(0, strength));
    const dur = 0.3 + s * 0.2;
    noise(dur, dir > 0 ? 2800 : 450, dir > 0 ? 450 : 2800, 0.12 + s * 0.22);
  },
  /** Packet game: chip eaten, run over, run start */
  coin(n = 0) {
    const a = SCALE[n % 5];
    play([
      { f: a * 2, dur: 0.05, type: "square", gain: 0.3 },
      { f: a * 3, dur: 0.1, type: "square", gain: 0.3, at: 0.05 },
    ]);
  },
  fail() {
    play([
      { f: 392, dur: 0.12, type: "square", gain: 0.3 },
      { f: 330, dur: 0.12, type: "square", gain: 0.3, at: 0.12 },
      { f: 262, dur: 0.12, type: "square", gain: 0.3, at: 0.24 },
      { f: 196, to: 98, dur: 0.4, type: "square", gain: 0.3, at: 0.36 },
    ]);
  },
  start() {
    [0, 2, 4, 7].forEach((k, j) => play([{ f: SCALE[k], dur: 0.08, type: "square", gain: 0.28, at: j * 0.07 }]));
  },
};
