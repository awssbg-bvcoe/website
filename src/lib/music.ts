/**
 * Background music: a quiet, generative 8-bit loop synthesised live with Web Audio (no files).
 * 84 BPM in A minor, a four-chord loop (Am, F, C, G): triangle bass, a 25% pulse arpeggio, a soft
 * kick and hat, and a sparse pentatonic pulse melody that is regenerated every two loops (one loop
 * in three has no melody, so it breathes). A lookahead scheduler queues notes 120ms ahead.
 *
 * Plays only while sound effects are on (the speaker button is the master switch) and music is on
 * (the BGM button, remembered in localStorage `sbg-music`); like every sound it starts only after
 * the visitor's first press (the Press start screen on the home page).
 */
import { AUDIO_READY_EVENT, audioGraph, audioRunning, SOUND_EVENT, soundOn } from "@/lib/sound";

export const MUSIC_EVENT = "sbg:music";
const STORAGE_KEY = "sbg-music";
const BPM = 84;
const STEP = 60 / BPM / 4; // a sixteenth note
const LEVEL = 0.16;

// Am, F, C, G (MIDI), one bar each
const PROG = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
];
const PENTA = [69, 72, 74, 76, 79, 81, 84];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

let wanted = true;
let read = false;
function readPref() {
  if (read || typeof window === "undefined") return;
  read = true;
  try {
    wanted = localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {}
}

export const musicOn = () => {
  readPref();
  return wanted;
};

export function setMusic(on: boolean) {
  readPref();
  wanted = on;
  try {
    if (on) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "off");
  } catch {}
  window.dispatchEvent(new CustomEvent(MUSIC_EVENT, { detail: on }));
  sync();
}

export function subscribeMusic(cb: () => void) {
  window.addEventListener(MUSIC_EVENT, cb);
  return () => window.removeEventListener(MUSIC_EVENT, cb);
}

type Graph = NonNullable<ReturnType<typeof audioGraph>>;
let g: Graph | null = null;
let bus: GainNode | null = null;
let pulse: PeriodicWave | null = null;
let timer: number | null = null;
let next = 0;
let step = 0;
let melody: (number | null)[] = [];

/** 25% duty pulse wave, the NES lead sound */
function pulseWave(ac: AudioContext) {
  const n = 32;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
  return ac.createPeriodicWave(real, imag);
}

function newMelody(cycle: number) {
  // One loop in three is melody-free
  if (cycle % 3 === 2) return new Array(64).fill(null);
  const out: (number | null)[] = [];
  let idx = Math.floor(Math.random() * 4);
  for (let i = 0; i < 64; i++) {
    const strong = i % 4 === 0;
    if (Math.random() < (strong ? 0.32 : 0.08)) {
      idx = Math.max(0, Math.min(PENTA.length - 1, idx + Math.floor(Math.random() * 5) - 2));
      out.push(PENTA[idx]);
    } else out.push(null);
  }
  return out;
}

function voice(f: number, t: number, dur: number, gain: number, type: OscillatorType | "pulse", lp?: number) {
  if (!g || !bus) return;
  const { ac } = g;
  const o = ac.createOscillator();
  if (type === "pulse" && pulse) o.setPeriodicWave(pulse);
  else o.type = type === "pulse" ? "square" : type;
  o.frequency.setValueAtTime(f, t);
  const a = ac.createGain();
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let head: AudioNode = o;
  if (lp) {
    const f2 = ac.createBiquadFilter();
    f2.type = "lowpass";
    f2.frequency.value = lp;
    head = o.connect(f2);
  }
  head.connect(a).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function hat(t: number, gain: number) {
  if (!g || !bus) return;
  const { ac, noiseBuf } = g;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 7000;
  const a = ac.createGain();
  a.gain.setValueAtTime(gain, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  src.connect(hp).connect(a).connect(bus);
  src.start(t, Math.random() * 1.5, 0.06);
}

function kick(t: number) {
  if (!g || !bus) return;
  const { ac } = g;
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
  const a = ac.createGain();
  a.gain.setValueAtTime(0.5, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(a).connect(bus);
  o.start(t);
  o.stop(t + 0.25);
}

function play(s: number, t: number) {
  const i = s % 16;
  const bar = Math.floor(s / 16) % 4;
  const cycle = Math.floor(s / 64);
  if (s % 128 === 0) melody = newMelody(cycle);
  const chord = PROG[bar];

  // Bass: root on the beat, a fifth pickup
  if (i % 4 === 0) voice(hz(chord[0] - 12), t, STEP * 3.2, 0.32, "triangle");
  if (i === 14) voice(hz(chord[0] - 5), t, STEP * 1.5, 0.22, "triangle");
  // Arpeggio: up through the chord, an octave up in the second half of the bar
  const arp = chord[i % 3] + (i >= 8 ? 12 : 0);
  voice(hz(arp + 12), t, STEP * 0.9, i % 4 === 0 ? 0.05 : 0.035, "pulse", 2600);
  // Drums: soft kick on 1 and the "and" of 3, a hat on the off-beats
  if (i === 0 || i === 10) kick(t);
  if (i % 4 === 2) hat(t, 0.05);
  // Melody
  const m = melody[s % 64];
  if (m != null) voice(hz(m), t, STEP * (2 + Math.floor(Math.random() * 3)), 0.07, "pulse", 3400);
}

function tick() {
  if (!g) return;
  const now = g.ac.currentTime;
  if (next < now) next = now + 0.05;
  while (next < now + 0.12) {
    play(step, next);
    next += STEP;
    step += 1;
  }
}

function start() {
  if (timer !== null) return;
  g = audioGraph();
  if (!g) return;
  const { ac, master, room } = g;
  if (!bus) {
    pulse = pulseWave(ac);
    // Warm it: low-pass the whole bus, a little of the room, and keep it well under the effects
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3800;
    bus = ac.createGain();
    bus.gain.value = 0.0001;
    bus.connect(lp).connect(master);
    if (room) {
      const send = ac.createGain();
      send.gain.value = 0.18;
      lp.connect(send).connect(room);
    }
  }
  // Fade in over a few seconds
  bus.gain.cancelScheduledValues(ac.currentTime);
  bus.gain.setTargetAtTime(LEVEL, ac.currentTime + 0.6, 1.2);
  step = 0;
  next = ac.currentTime + 0.1;
  timer = window.setInterval(tick, 25);
}

function stop() {
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  if (g && bus) bus.gain.setTargetAtTime(0.0001, g.ac.currentTime, 0.15);
}

/** Start or stop to match: sound on, music on, audio running */
function sync() {
  readPref();
  if (mounted > 0 && wanted && soundOn() && audioRunning()) start();
  else stop();
}

let mounted = 0;
/** Turn the music system on for this page; returns the cleanup. */
export function mountMusic() {
  mounted += 1;
  const onChange = () => sync();
  window.addEventListener(AUDIO_READY_EVENT, onChange);
  window.addEventListener(SOUND_EVENT, onChange);
  sync();
  return () => {
    mounted -= 1;
    window.removeEventListener(AUDIO_READY_EVENT, onChange);
    window.removeEventListener(SOUND_EVENT, onChange);
    if (mounted === 0) stop();
  };
}
