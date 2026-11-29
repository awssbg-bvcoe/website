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

function boot() {
  if (read || typeof window === "undefined") return;
  read = true;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {}
  // Autoplay rules: an AudioContext may only start after a user gesture
  const unlock = () => {
    unlocked = true;
    if (enabled) audio();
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
