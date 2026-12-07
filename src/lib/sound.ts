/**
 * Interface sounds synthesised with the Web Audio API (no audio files, all designed here) for the AWS
 * Builder identity: clean, precise and modern. FM plucks and bells, short digital ticks, filtered air
 * and soft sub thumps, each placed a little left or right in stereo, through a small room and a
 * compressor. Every pitched sound uses D minor, the key of the background music, so they sit together.
 * Sounds only play after the visitor has interacted with the page (browser autoplay rules) and while
 * sound is on. The on/off choice is remembered in localStorage (`sbg-sound`); on by default.
 */
export const SOUND_EVENT = "sbg:sound";
/** Fired once the AudioContext is actually running (after the first accepted gesture) */
export const AUDIO_READY_EVENT = "sbg:audio-ready";
const STORAGE_KEY = "sbg-sound";

type Tone = {
  f: number;
  /** Glide to this frequency over the note */
  to?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  at?: number;
  attack?: number;
  /** Low-pass cutoff */
  lp?: number;
  /** Send to the room reverb (0..1) */
  wet?: number;
  /** Stereo position -1..1 */
  pan?: number;
  /** FM: modulator at f x ratio, starting at `index` x f deviation and decaying over `decay` seconds */
  fm?: { ratio: number; index: number; decay?: number };
  /** Small detune in cents */
  detune?: number;
};
type Noise = {
  dur: number;
  from: number;
  to?: number;
  type?: BiquadFilterType;
  q?: number;
  gain?: number;
  at?: number;
  attack?: number;
  wet?: number;
  pan?: number;
  /** Pan sweep target over the burst */
  panTo?: number;
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let room: ConvolverNode | null = null;
let noiseBuf: AudioBuffer | null = null;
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
  // Which events count as a gesture differs by browser: a touch `pointerdown` does not on phones (only
  // `touchend`/`click` do) and Safari wants `click`/`touchend`/`keydown`. Listen to all of them and
  // keep resuming until the context really runs; a context created on a non-gesture stays suspended.
  const events = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
  const unlock = () => {
    unlocked = true;
    if (!enabled) return;
    const ac = audio();
    if (!ac) return;
    // iOS only wakes Web Audio when something actually plays inside the gesture: a 1-sample silent buffer
    const src = ac.createBufferSource();
    src.buffer = ac.createBuffer(1, 1, ac.sampleRate);
    src.connect(ac.destination);
    src.start();
    void ac.resume().then(() => {
      if (ac.state !== "running") return;
      events.forEach((e) => window.removeEventListener(e, unlock, true));
      window.dispatchEvent(new Event(AUDIO_READY_EVENT));
      if (deferred && performance.now() - deferred.at < DEFER_MS) deferred.fn();
      deferred = null;
    });
  };
  events.forEach((e) => window.addEventListener(e, unlock, { capture: true, passive: true }));

  // Silence everything when the page is hidden or left (tab switch, app link opened on a phone,
  // page kept in the back/forward cache) and pick up again when it is shown
  const pause = () => {
    if (ctx && ctx.state === "running") void ctx.suspend();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else if (ctx && ctx.state === "suspended" && unlocked && enabled) void ctx.resume();
  });
  window.addEventListener("pagehide", pause);
}
boot();

function audio() {
  if (!unlocked) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // Master: gain > gentle compressor > speakers, so stacked sounds never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.15;
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(comp).connect(ctx.destination);
    // Small room: a generated 0.9s decaying stereo impulse
    const len = Math.floor(ctx.sampleRate * 0.9);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
    }
    room = ctx.createConvolver();
    room.buffer = ir;
    const roomOut = ctx.createGain();
    roomOut.gain.value = 0.5;
    room.connect(roomOut).connect(master);
    // Two seconds of white noise, reused by every noise sound
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = noiseBuf.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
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

/** The shared graph for other audio modules (background music); null until audio may play */
export function audioGraph() {
  const ac = ready();
  if (!ac || !master || !noiseBuf) return null;
  return { ac, master, room, noiseBuf };
}

/** True once the AudioContext is running */
export const audioRunning = () => !!ctx && ctx.state === "running";

function ready() {
  boot();
  if (!enabled) return null;
  const ac = audio();
  return ac && master ? ac : null;
}

/** Route a voice through an optional stereo position to the master (dry) and the room (wet) */
function out(ac: AudioContext, node: AudioNode, wet = 0, pan = 0, panTo?: number, t = 0, dur = 0) {
  let head: AudioNode = node;
  if ((pan || panTo !== undefined) && typeof ac.createStereoPanner === "function") {
    const p = ac.createStereoPanner();
    p.pan.setValueAtTime(pan, t);
    if (panTo !== undefined) p.pan.linearRampToValueAtTime(panTo, t + dur);
    head = node.connect(p);
  }
  head.connect(master!);
  if (wet > 0 && room) {
    const send = ac.createGain();
    send.gain.value = wet;
    head.connect(send).connect(room);
  }
}

function tone(...notes: Tone[]) {
  const ac = ready();
  if (!ac) return;
  const now = ac.currentTime + 0.005;
  for (const n of notes) {
    const t = now + (n.at ?? 0);
    const attack = n.attack ?? 0.003;
    const osc = ac.createOscillator();
    osc.type = n.type ?? "sine";
    osc.frequency.setValueAtTime(n.f, t);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t + n.dur);
    if (n.detune) osc.detune.value = n.detune;
    const nodes: OscillatorNode[] = [osc];
    if (n.fm) {
      // Two-operator FM: a decaying modulation index gives the bright attack of a pluck or bell
      const mod = ac.createOscillator();
      mod.frequency.setValueAtTime(n.f * n.fm.ratio, t);
      if (n.to) mod.frequency.exponentialRampToValueAtTime(n.to * n.fm.ratio, t + n.dur);
      const depth = ac.createGain();
      depth.gain.setValueAtTime(n.f * n.fm.index, t);
      depth.gain.exponentialRampToValueAtTime(Math.max(1, n.f * n.fm.index * 0.02), t + (n.fm.decay ?? n.dur * 0.5));
      mod.connect(depth).connect(osc.frequency);
      nodes.push(mod);
    }
    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(n.gain ?? 0.3, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, n.dur));
    let head: AudioNode = osc;
    if (n.lp) {
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = n.lp;
      head = osc.connect(lp);
    }
    head.connect(amp);
    out(ac, amp, n.wet, n.pan ?? 0, undefined, t, n.dur);
    nodes.forEach((o) => {
      o.start(t);
      o.stop(t + n.dur + 0.05);
    });
  }
}

function noise(...bursts: Noise[]) {
  const ac = ready();
  if (!ac || !noiseBuf) return;
  const now = ac.currentTime + 0.005;
  for (const b of bursts) {
    const t = now + (b.at ?? 0);
    const attack = b.attack ?? 0.002;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    // Start somewhere random in the buffer so repeats never sound identical
    const offset = Math.random() * 0.5;
    const filter = ac.createBiquadFilter();
    filter.type = b.type ?? "bandpass";
    filter.Q.value = b.q ?? 1;
    filter.frequency.setValueAtTime(b.from, t);
    if (b.to) filter.frequency.exponentialRampToValueAtTime(b.to, t + b.dur);
    const amp = ac.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(b.gain ?? 0.2, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, b.dur));
    src.connect(filter).connect(amp);
    out(ac, amp, b.wet, b.pan ?? 0, b.panTo, t, b.dur);
    src.start(t, offset, b.dur + 0.05);
  }
}

// D natural minor over three octaves (D4 up), the key of the background music
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
const D_MINOR = [62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84, 86, 88, 89, 91, 93].map(midi);
/** Scale degree k (0 = D4), wrapping into the scale */
const deg = (k: number) => D_MINOR[((k % D_MINOR.length) + D_MINOR.length) % D_MINOR.length];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const side = () => rand(-0.45, 0.45);

/** Plays now if sound can start, otherwise once on the first gesture within a few seconds */
function intro(fn: () => void) {
  boot();
  if (unlocked) fn();
  else deferred = { fn, at: performance.now() };
}

/** A soft round sub hit with a short transient */
function thump(at = 0, f = 95, gain = 0.32, dur = 0.22) {
  tone({ f, to: f * 0.55, dur, gain, at, attack: 0.002 });
  noise({ dur: 0.012, from: 2200, q: 1.2, gain: gain * 0.35, at });
}

let lastHover = 0;
let lastTick = 0;

export const sfx = {
  /** A tiny glassy FM ping when the pointer reaches a link or button */
  hover() {
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    const pan = side();
    tone({ f: deg(14) * 2, dur: 0.045, gain: 0.03, fm: { ratio: 3.5, index: 0.8, decay: 0.03 }, pan, wet: 0.12 });
    noise({ dur: 0.01, from: 9000, type: "highpass", gain: 0.012, pan });
  },
  /** The custom cursor changes state: barely there, precise */
  tick() {
    const now = performance.now();
    if (now - lastTick < 60) return;
    lastTick = now;
    const pan = side();
    tone({ f: 3520, dur: 0.018, gain: 0.016, pan });
    noise({ dur: 0.008, from: 10000, type: "highpass", gain: 0.01, pan });
  },
  /** Press: a digital click, a short FM pluck and a light thump */
  click() {
    const pan = side() * 0.5;
    noise({ dur: 0.01, from: 4200, q: 2.2, gain: 0.26, pan });
    tone({ f: deg(11), dur: 0.07, gain: 0.08, fm: { ratio: 2, index: 2, decay: 0.04 }, pan, wet: 0.08 });
    tone({ f: 120, to: 70, dur: 0.05, gain: 0.1 });
  },
  /** Core team member on stage: a crisp two-note FM pluck, a fifth apart, climbing with the member */
  select(i: number) {
    const a = deg(7 + (i % 7));
    const pan = (i % 2 ? 0.25 : -0.25);
    tone({ f: a, dur: 0.22, gain: 0.11, fm: { ratio: 2, index: 3, decay: 0.09 }, pan, wet: 0.22 });
    tone({ f: a * 1.5, dur: 0.38, gain: 0.1, fm: { ratio: 2, index: 2.4, decay: 0.12 }, at: 0.07, pan: -pan, wet: 0.3 });
  },
  /** A glyph tile turning over: a short crisp flick, pitched per tile */
  flip(i = 0) {
    const pan = side();
    noise({ dur: 0.016, from: 3200, q: 2, gain: 0.09, pan });
    tone({ f: deg(9 + (i % 7)), to: deg(9 + (i % 7)) * 0.94, dur: 0.07, gain: 0.05, fm: { ratio: 3, index: 1.2, decay: 0.04 }, pan, wet: 0.12 });
  },
  /** The easter egg: a cascade of FM bells up D minor over a rising air swell */
  power() {
    [0, 2, 4, 7, 9, 11, 14].forEach((k, j) =>
      tone({ f: deg(k + 7), dur: 0.5, gain: 0.05, fm: { ratio: 3.5, index: 2.5, decay: 0.2 }, at: j * 0.055, pan: -0.6 + j * 0.2, wet: 0.45 }),
    );
    tone({ f: deg(0) / 2, dur: 1.1, gain: 0.08, attack: 0.12, wet: 0.4 }, { f: deg(4) / 2, dur: 1.1, gain: 0.05, attack: 0.12, wet: 0.4 });
    noise({ dur: 0.7, from: 2500, to: 9000, type: "highpass", gain: 0.03, attack: 0.3, pan: -0.5, panTo: 0.5, wet: 0.4 });
  },
  /** A soft FM pluck per colour */
  palette(i: number) {
    const f = deg(7 + ((i * 2) % 7));
    tone({ f, dur: 0.32, gain: 0.12, fm: { ratio: 2, index: 2.2, decay: 0.1 }, pan: side(), wet: 0.28 });
  },
  /** Air drawn in as a panel opens, with a rising sine */
  open() {
    noise({ dur: 0.28, from: 600, to: 4200, q: 0.9, gain: 0.09, attack: 0.14, pan: -0.3, panTo: 0.3, wet: 0.22 });
    tone({ f: deg(4), to: deg(7), dur: 0.22, gain: 0.045, attack: 0.08, wet: 0.3 });
  },
  /** Air let out as it closes */
  close() {
    noise({ dur: 0.22, from: 3800, to: 500, q: 0.9, gain: 0.08, attack: 0.03, pan: 0.3, panTo: -0.3, wet: 0.18 });
    tone({ f: deg(7), to: deg(4), dur: 0.18, gain: 0.04, attack: 0.02, wet: 0.25 });
  },
  /** Lifting a card off the board */
  grab() {
    const pan = side();
    noise({ dur: 0.1, from: 1800, to: 4200, q: 1.1, gain: 0.08, attack: 0.03, pan });
    tone({ f: deg(4), to: deg(7), dur: 0.08, gain: 0.05, fm: { ratio: 1.5, index: 1, decay: 0.05 }, pan });
  },
  /** Setting a card down: a soft thump and a tiny click */
  drop() {
    thump(0, 110, 0.26, 0.16);
    tone({ f: deg(14), dur: 0.025, gain: 0.02, at: 0.004 });
  },
  /** A spin through the air, panning across */
  whoosh() {
    noise({ dur: 0.36, from: 600, to: 5000, q: 1.2, gain: 0.12, attack: 0.14, pan: -0.6, panTo: 0.6, wet: 0.2 });
  },
  /** Air rushing past on a fast scroll; falls going down, rises going up; strength 0..1 from scroll speed */
  swoosh(dir: 1 | -1, strength: number) {
    const s = Math.min(1, Math.max(0, strength));
    const dur = 0.34 + s * 0.24;
    const down = dir > 0;
    noise(
      { dur, from: down ? 2600 : 420, to: down ? 420 : 2600, q: 0.8, gain: 0.06 + s * 0.1, attack: dur * 0.4, pan: down ? 0.4 : -0.4, panTo: down ? -0.4 : 0.4, wet: 0.2 },
      { dur: dur * 0.8, from: down ? 7000 : 3000, to: down ? 3000 : 7000, type: "highpass", q: 0.7, gain: 0.02 + s * 0.03, attack: dur * 0.35 },
    );
  },
  /** The loading counter: a precise digital tick that climbs */
  loadTick(step: number) {
    tone({ f: deg(7 + step), dur: 0.03, gain: 0.035, fm: { ratio: 4, index: 0.6, decay: 0.02 }, pan: -0.5 + step * 0.1 });
    noise({ dur: 0.006, from: 6000, type: "highpass", gain: 0.015 });
  },
  /** The loading screen wipes away: an air rise into a wide Dm9 chord, a sub and a bell on top */
  boot() {
    intro(() => {
      noise({ dur: 0.7, from: 300, to: 6000, q: 0.7, gain: 0.07, attack: 0.5, pan: -0.4, panTo: 0.4, wet: 0.35 });
      [deg(0) / 2, deg(2) / 2, deg(4) / 2, deg(6) / 2, deg(8) / 2].forEach((f, k) => {
        tone({ f, dur: 1.6, gain: 0.05, attack: 0.3 + k * 0.03, at: 0.35, lp: 2400, type: "triangle", detune: -6, pan: -0.5 + k * 0.25, wet: 0.45 });
        tone({ f, dur: 1.6, gain: 0.04, attack: 0.3 + k * 0.03, at: 0.35, lp: 2400, type: "triangle", detune: 6, pan: 0.5 - k * 0.25, wet: 0.45 });
      });
      thump(0.35, 75, 0.3, 0.6);
      tone({ f: deg(14) * 2, dur: 0.8, gain: 0.025, fm: { ratio: 3.5, index: 2, decay: 0.3 }, at: 0.55, wet: 0.6 });
    });
  },
  /** The hero builds: a rising run of FM plucks across the stereo field, then a soft landing */
  heroIn() {
    intro(() => {
      [0, 2, 4, 7, 9, 11, 14].forEach((k, j) =>
        tone({ f: deg(k + 7), dur: 0.18, gain: 0.04, fm: { ratio: 2, index: 2, decay: 0.06 }, at: 0.05 + j * 0.07, pan: -0.6 + j * 0.2, wet: 0.35 }),
      );
      thump(0.58, 90, 0.24, 0.3);
    });
  },
  /** Warp countdown: a clean digital beep per second, climbing D minor as it nears zero */
  countTick(digit: number) {
    const k = 5 - Math.min(5, Math.max(1, digit));
    tone({ f: deg(7 + k * 2), dur: 0.11, gain: 0.07, fm: { ratio: 1, index: 0.8, decay: 0.05 }, wet: 0.25 });
    tone({ f: deg(14 + k * 2), dur: 0.05, gain: 0.02, wet: 0.25 });
  },
  /** Warp jump: a rush up, a deep impact and a wide chord */
  warpJump() {
    noise({ dur: 0.5, from: 400, to: 10000, q: 0.6, gain: 0.22, attack: 0.3, pan: -0.5, panTo: 0.5, wet: 0.35 });
    thump(0.38, 70, 0.4, 0.8);
    [0, 2, 4, 7].forEach((k, j) => tone({ f: deg(k + 7), dur: 1, gain: 0.04, fm: { ratio: 3.5, index: 1.6, decay: 0.3 }, at: 0.38, pan: -0.45 + j * 0.3, wet: 0.55 }));
  },
  /** Preview arrival: two soft bells landing */
  arrive() {
    tone({ f: deg(11), dur: 0.5, gain: 0.07, fm: { ratio: 3.5, index: 2, decay: 0.2 }, pan: -0.2, wet: 0.45 });
    tone({ f: deg(7), dur: 0.8, gain: 0.07, fm: { ratio: 3.5, index: 1.6, decay: 0.25 }, at: 0.13, pan: 0.2, wet: 0.5 });
  },
  /** Copied / saved: two quick plucks up */
  copied() {
    tone({ f: deg(11), dur: 0.1, gain: 0.09, fm: { ratio: 2, index: 2, decay: 0.05 }, pan: -0.2, wet: 0.2 });
    tone({ f: deg(14), dur: 0.26, gain: 0.09, fm: { ratio: 2, index: 2, decay: 0.08 }, at: 0.07, pan: 0.2, wet: 0.28 });
  },
  /** A title spins or decodes: a quick pluck run with air */
  spin(i = 0) {
    for (let k = 0; k < 5; k++) tone({ f: deg(7 + i + k * 2), dur: 0.06, gain: 0.035, fm: { ratio: 2, index: 1.5, decay: 0.03 }, at: k * 0.045, pan: -0.5 + k * 0.25 });
    noise({ dur: 0.24, from: 900, to: 4500, q: 1.1, gain: 0.05, attack: 0.08, pan: -0.4, panTo: 0.4 });
  },
  /** A big section transition: an upward filtered sweep that lands with a soft impact (~0.8s) */
  rise() {
    noise({ dur: 0.78, from: 280, to: 7000, q: 1.1, gain: 0.1, attack: 0.7, pan: -0.5, panTo: 0.5, wet: 0.3 });
    noise({ dur: 0.75, from: 2000, to: 12000, type: "highpass", q: 0.7, gain: 0.025, attack: 0.65 });
    tone({ f: deg(0) / 2, to: deg(7) / 2, dur: 0.78, gain: 0.04, attack: 0.5, type: "triangle", lp: 1800 });
    thump(0.78, 80, 0.26, 0.4);
    noise({ dur: 0.35, from: 6000, type: "highpass", gain: 0.03, at: 0.78, wet: 0.4 });
  },
  /** A screen-filling grid lands: a deep clean sub hit with a short airy tail */
  impact() {
    tone({ f: 68, to: 36, dur: 0.7, gain: 0.45, attack: 0.002 });
    noise({ dur: 0.02, from: 2500, q: 1, gain: 0.14 });
    noise({ dur: 0.6, from: 3500, to: 9000, type: "highpass", q: 0.6, gain: 0.04, attack: 0.01, pan: -0.3, panTo: 0.3, wet: 0.5 });
    tone({ f: deg(0), dur: 0.9, gain: 0.02, fm: { ratio: 3.5, index: 1.2, decay: 0.4 }, at: 0.02, wet: 0.6 });
  },
  /** 404 game starts: a rising D minor pluck arpeggio */
  start() {
    [7, 9, 11, 14].forEach((k, j) => tone({ f: deg(k), dur: j === 3 ? 0.35 : 0.12, gain: 0.09, fm: { ratio: 2, index: 2, decay: 0.06 }, at: j * 0.08, pan: -0.3 + j * 0.2, wet: 0.3 }));
  },
  /** A chip collected: a bright FM bell that climbs a little with the score */
  coin(n = 0) {
    const f = deg(11 + (n % 5));
    tone({ f, dur: 0.07, gain: 0.08, fm: { ratio: 3.5, index: 1.5, decay: 0.04 }, wet: 0.2 });
    tone({ f: f * 1.5, dur: 0.2, gain: 0.08, fm: { ratio: 3.5, index: 1.5, decay: 0.08 }, at: 0.05, wet: 0.28 });
  },
  /** The run is over: a clean falling minor pair over a low thump */
  fail() {
    tone(
      { f: deg(7), to: deg(0) / 2, dur: 0.7, gain: 0.08, type: "triangle", lp: 1600, attack: 0.01, detune: -8, wet: 0.3 },
      { f: deg(9), to: deg(2) / 2, dur: 0.7, gain: 0.06, type: "triangle", lp: 1600, attack: 0.01, detune: 8, wet: 0.3 },
    );
    thump(0.6, 80, 0.24, 0.3);
  },
};

/**
 * Continuous warp engine for the short-link page: a smooth modern hyperdrive (a detuned triangle and
 * a quiet saw through a resonant low-pass that sweeps open, a sine sub, and band-passed noise wind),
 * all following the warp speed. `update` is called every frame; it builds
 * the voice the first time sound is allowed (so a tap mid-warp starts it mid-flight) and goes quiet
 * while sound is off.
 */
export function createWarpEngine() {
  type Voice = { ac: AudioContext; out: GainNode; lp: BiquadFilterNode; bp: BiquadFilterNode; air: GainNode; o1: OscillatorNode; o2: OscillatorNode; sub: OscillatorNode; src: AudioBufferSourceNode };
  let v: Voice | null = null;
  let stopped = false;

  const build = (): Voice | null => {
    const ac = ready();
    if (!ac || !noiseBuf || !master) return null;
    const out = ac.createGain();
    out.gain.value = 0.0001;
    out.connect(master);
    if (room) {
      const send = ac.createGain();
      send.gain.value = 0.25;
      out.connect(send).connect(room);
    }
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 300;
    lp.Q.value = 3.5;
    lp.connect(out);
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    o1.type = "triangle";
    o2.type = "sawtooth";
    o1.frequency.value = 50;
    o2.frequency.value = 50.3;
    const saws = ac.createGain();
    saws.gain.value = 0.22;
    o1.connect(saws);
    o2.connect(saws);
    saws.connect(lp);
    const sub = ac.createOscillator();
    sub.type = "sine";
    sub.frequency.value = 25;
    const subGain = ac.createGain();
    subGain.gain.value = 0.6;
    sub.connect(subGain).connect(out);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 0.8;
    bp.frequency.value = 500;
    const air = ac.createGain();
    air.gain.value = 0.05;
    src.connect(bp).connect(air).connect(out);
    [o1, o2, sub, src].forEach((n) => n.start());
    return { ac, out, lp, bp, air, o1, o2, sub, src };
  };

  return {
    /** speed: 0..1 warp intensity; running: false while held (idle hum) */
    update(speed: number, running: boolean) {
      if (stopped) return;
      if (!v) {
        if (!soundOn() || !unlocked) return;
        v = build();
        if (!v) return;
      }
      const t = v.ac.currentTime;
      const s = Math.min(1, Math.max(0, speed));
      // Pitch, filter and wind rise together; D in the low register (73.4Hz) at full speed
      const base = 36.7 + s * s * 110;
      v.o1.frequency.setTargetAtTime(base, t, 0.06);
      v.o2.frequency.setTargetAtTime(base * 1.008, t, 0.06);
      v.sub.frequency.setTargetAtTime(base / 2, t, 0.06);
      v.lp.frequency.setTargetAtTime(180 + s * 2600, t, 0.06);
      v.bp.frequency.setTargetAtTime(350 + s * 6500, t, 0.06);
      v.air.gain.setTargetAtTime(0.03 + s * 0.45, t, 0.06);
      const level = soundOn() ? (running ? 0.06 + s * 0.22 : 0.035) : 0.0001;
      v.out.gain.setTargetAtTime(level, t, 0.08);
    },
    /** Fade out (or cut) and free the voice; update() rebuilds it after a restart() */
    stop(fade = 0.25) {
      stopped = true;
      if (!v) return;
      const { ac, out, o1, o2, sub, src } = v;
      out.gain.setTargetAtTime(0.0001, ac.currentTime, fade / 3);
      const end = ac.currentTime + fade + 0.1;
      [o1, o2, sub, src].forEach((n) => n.stop(end));
      v = null;
    },
    restart() {
      stopped = false;
    },
  };
}
