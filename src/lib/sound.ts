/**
 * Interface sounds synthesised with the Web Audio API (no audio files, all designed here). The set is
 * soft and tactile: glassy ticks, felt clicks, airy swooshes and warm chords, through a light room
 * reverb and a compressor. Sounds only play after the visitor has interacted with the page (browser
 * autoplay rules) and while sound is on. The on/off choice is remembered in localStorage
 * (`sbg-sound`); on by default.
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
  /** Low-pass cutoff (softens square/triangle/saw) */
  lp?: number;
  /** Send to the room reverb (0..1) */
  wet?: number;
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

/** Route a voice to the master (dry) and the room (wet) */
function out(ac: AudioContext, node: AudioNode, wet = 0) {
  node.connect(master!);
  if (wet > 0 && room) {
    const send = ac.createGain();
    send.gain.value = wet;
    node.connect(send).connect(room);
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
    out(ac, amp, n.wet);
    osc.start(t);
    osc.stop(t + n.dur + 0.05);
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
    out(ac, amp, b.wet);
    src.start(t, offset, b.dur + 0.05);
  }
}

// A pentatonic set (D major pentatonic, two octaves), so pitched sounds always sit together
const NOTES = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 1975.53];
// C major pentatonic, the scale of the original 8-bit set (kept for the core team pickup)
const CHIP_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Plays now if sound can start, otherwise once on the first gesture within a few seconds */
function intro(fn: () => void) {
  boot();
  if (unlocked) fn();
  else deferred = { fn, at: performance.now() };
}

let lastHover = 0;

export const sfx = {
  /** Glint: a tiny glassy tick when the pointer reaches a link or button */
  hover() {
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    tone({ f: rand(2250, 2400), dur: 0.035, gain: 0.05, wet: 0.15 });
    noise({ dur: 0.012, from: 7000, type: "highpass", gain: 0.02 });
  },
  /** Tick: a felt click on press */
  click() {
    noise({ dur: 0.014, from: 3800, q: 2.5, gain: 0.32 });
    tone({ f: 1650, to: 1150, dur: 0.035, gain: 0.12, wet: 0.08 });
    tone({ f: 190, to: 120, dur: 0.04, gain: 0.12 });
  },
  /** Core team member on stage: the original 8-bit two-note pickup (square wave, a fifth up), pitch
   * climbing with the member. User preferred it to the softer redesign, so it stays chiptune. */
  select(i: number) {
    const a = CHIP_SCALE[i % CHIP_SCALE.length];
    // Old level was 0.3 into a 0.16 master; 0.09 into the 0.55 master matches it
    tone({ f: a, dur: 0.07, type: "square", gain: 0.09 }, { f: a * 1.5, dur: 0.12, type: "square", gain: 0.09, at: 0.07 });
  },
  /** Glitter: the easter egg; a shower of tiny bells over a soft swell */
  power() {
    for (let k = 0; k < 18; k++) {
      tone({ f: NOTES[4 + Math.floor(Math.random() * 6)] * 2, dur: rand(0.08, 0.2), gain: rand(0.015, 0.035), at: k * 0.028 + rand(0, 0.02), wet: 0.5 });
    }
    tone({ f: NOTES[0], dur: 0.8, gain: 0.08, attack: 0.08, wet: 0.5 }, { f: NOTES[3], dur: 0.8, gain: 0.06, attack: 0.08, wet: 0.5 });
    noise({ dur: 0.6, from: 6000, to: 9000, type: "highpass", gain: 0.03, attack: 0.1, wet: 0.4 });
  },
  /** Pick: a soft plucked note per colour */
  palette(i: number) {
    const f = NOTES[(i * 2) % NOTES.length];
    noise({ dur: 0.008, from: 5000, q: 1.5, gain: 0.12 });
    tone({ f, dur: 0.28, gain: 0.16, wet: 0.3 }, { f: f * 3, dur: 0.07, gain: 0.04, wet: 0.3 });
  },
  /** Inhale / Exhale: air drawn in as a panel opens, let out as it closes */
  open() {
    noise({ dur: 0.26, from: 500, to: 2600, type: "bandpass", q: 0.8, gain: 0.12, attack: 0.12, wet: 0.25 });
    tone({ f: 420, to: 640, dur: 0.22, gain: 0.05, attack: 0.08, wet: 0.3 });
  },
  close() {
    noise({ dur: 0.22, from: 2400, to: 450, type: "bandpass", q: 0.8, gain: 0.11, attack: 0.03, wet: 0.2 });
    tone({ f: 600, to: 400, dur: 0.18, gain: 0.05, attack: 0.02, wet: 0.25 });
  },
  /** Card slide: lifting a card off the board */
  grab() {
    noise({ dur: 0.11, from: 1800, to: 3200, q: 1.2, gain: 0.12, attack: 0.03 });
    tone({ f: 330, to: 440, dur: 0.08, gain: 0.06 });
  },
  /** Card place: set down with a soft thud */
  drop() {
    noise({ dur: 0.05, from: 900, to: 300, type: "lowpass", gain: 0.3 });
    tone({ f: 150, to: 75, dur: 0.14, gain: 0.32 }, { f: 2600, dur: 0.02, gain: 0.03, at: 0.005 });
  },
  /** Toss: a spin through the air */
  whoosh() {
    noise({ dur: 0.34, from: 700, to: 3800, q: 1.4, gain: 0.16, attack: 0.12, wet: 0.2 });
  },
  /** Swoop (down) / Ascend (up): air rushing past on a fast scroll; strength 0..1 from scroll speed */
  swoosh(dir: 1 | -1, strength: number) {
    const s = Math.min(1, Math.max(0, strength));
    const dur = 0.32 + s * 0.22;
    const down = dir > 0;
    noise(
      { dur, from: down ? 2200 : 380, to: down ? 380 : 2200, q: 0.9, gain: 0.07 + s * 0.12, attack: dur * 0.4, wet: 0.2 },
      { dur: dur * 0.8, from: down ? 5200 : 2400, to: down ? 2400 : 5200, q: 1.5, gain: 0.025 + s * 0.04, attack: dur * 0.35 },
    );
  },
  /** Murmur: the loading counter, a soft low tick that climbs */
  loadTick(step: number) {
    noise({ dur: 0.008, from: 2400 + step * 120, q: 3, gain: 0.06 });
    tone({ f: 220 * 2 ** (step / 12), dur: 0.06, gain: 0.05, lp: 1200, type: "triangle" });
  },
  /** Boot: the loading screen wipes away into a warm, opening chord */
  boot() {
    intro(() => {
      noise({ dur: 0.7, from: 300, to: 4200, q: 0.7, gain: 0.08, attack: 0.45, wet: 0.4 });
      const chord = [NOTES[0] / 2, NOTES[2] / 2, NOTES[3] / 2, NOTES[5] / 2];
      chord.forEach((f, k) =>
        tone({ f, dur: 1.4, gain: 0.07, attack: 0.25 + k * 0.03, at: 0.35, lp: 2200, type: "triangle", wet: 0.5 }),
      );
      tone({ f: NOTES[0] / 4, dur: 1.1, gain: 0.16, attack: 0.15, at: 0.35 });
      tone({ f: NOTES[8], dur: 0.5, gain: 0.03, at: 0.6, wet: 0.6 });
    });
  },
  /** Twinkle: the hero letters land as a rising run of soft plinks, then the card sets down */
  heroIn() {
    intro(() => {
      for (let k = 0; k < 9; k++) {
        tone({ f: NOTES[k] * 2, dur: 0.16, gain: 0.05, at: 0.05 + k * 0.07 + rand(0, 0.02), wet: 0.45 });
      }
      noise({ dur: 0.06, from: 800, to: 250, type: "lowpass", gain: 0.22, at: 0.6 });
      tone({ f: 120, to: 62, dur: 0.22, gain: 0.26, at: 0.6 });
    });
  },
  /** Warp countdown: a sharp radar blip per second, higher as it nears zero */
  countTick(digit: number) {
    const f = 660 * 2 ** ((5 - Math.min(5, Math.max(1, digit))) / 6);
    tone({ f, dur: 0.09, type: "square", gain: 0.06, lp: 3500, wet: 0.3 }, { f: f * 2, dur: 0.05, gain: 0.03, wet: 0.3 });
  },
  /** Warp jump: the tunnel tears open; a rush up into a bright chord and a low boom */
  warpJump() {
    noise({ dur: 0.55, from: 400, to: 9000, q: 0.6, gain: 0.3, attack: 0.3, wet: 0.4 });
    tone({ f: 80, to: 30, dur: 0.9, gain: 0.4, at: 0.35 });
    [0, 3, 5, 8].forEach((k) => tone({ f: NOTES[k], dur: 0.9, gain: 0.05, attack: 0.02, at: 0.35, wet: 0.6 }));
  },
  /** Preview arrival: a soft landing chime */
  arrive() {
    tone({ f: NOTES[5], dur: 0.4, gain: 0.08, wet: 0.5 }, { f: NOTES[3], dur: 0.6, gain: 0.08, at: 0.12, wet: 0.5 });
  },
  /** Copied / saved: two quick rising notes */
  copied() {
    tone({ f: NOTES[4], dur: 0.08, gain: 0.12, wet: 0.25 }, { f: NOTES[7], dur: 0.2, gain: 0.12, at: 0.07, wet: 0.3 });
  },
  /** A title tile spins: a stepped zip up the scale */
  spin(i = 0) {
    for (let k = 0; k < 4; k++) tone({ f: NOTES[(i + k * 2) % NOTES.length], dur: 0.05, type: "square", gain: 0.04, lp: 3000, at: k * 0.05 });
    noise({ dur: 0.22, from: 900, to: 3000, q: 1.2, gain: 0.07, attack: 0.08 });
  },
  /** Wake: the 404 game starts */
  start() {
    tone({ f: NOTES[0], dur: 0.12, gain: 0.12, wet: 0.3 }, { f: NOTES[3], dur: 0.12, gain: 0.12, at: 0.09, wet: 0.3 }, { f: NOTES[5], dur: 0.3, gain: 0.13, at: 0.18, wet: 0.4 });
  },
  /** Pip: a chip collected; climbs a little with the score */
  coin(n = 0) {
    const f = NOTES[5 + (n % 5)];
    tone({ f, dur: 0.06, gain: 0.12, wet: 0.25 }, { f: f * 1.5, dur: 0.16, gain: 0.12, at: 0.05, wet: 0.3 });
  },
  /** Groan: the run is over; a slow detuned fall */
  fail() {
    tone(
      { f: 330, to: 140, dur: 0.7, gain: 0.12, type: "sawtooth", lp: 900, attack: 0.02, wet: 0.3 },
      { f: 336, to: 138, dur: 0.7, gain: 0.1, type: "sawtooth", lp: 900, attack: 0.02, wet: 0.3 },
    );
    noise({ dur: 0.08, from: 600, to: 200, type: "lowpass", gain: 0.2, at: 0.62 });
  },
};

/**
 * Continuous warp engine for the short-link page: two detuned saws through a resonant low-pass, a
 * sub, and band-passed air, all following the warp speed. `update` is called every frame; it builds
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
    lp.Q.value = 6;
    lp.connect(out);
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    o1.type = o2.type = "sawtooth";
    o1.frequency.value = 50;
    o2.frequency.value = 50.4;
    const saws = ac.createGain();
    saws.gain.value = 0.35;
    o1.connect(saws);
    o2.connect(saws);
    saws.connect(lp);
    const sub = ac.createOscillator();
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
      const base = 42 + s * s * 150;
      v.o1.frequency.setTargetAtTime(base, t, 0.06);
      v.o2.frequency.setTargetAtTime(base * 1.008, t, 0.06);
      v.sub.frequency.setTargetAtTime(base / 2, t, 0.06);
      v.lp.frequency.setTargetAtTime(220 + s * 3200, t, 0.06);
      v.bp.frequency.setTargetAtTime(350 + s * 6500, t, 0.06);
      v.air.gain.setTargetAtTime(0.04 + s * 0.55, t, 0.06);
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
