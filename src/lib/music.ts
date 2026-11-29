/**
 * Background music: "Deploy Rush", an original 8-bit track composed for this site and synthesised
 * live with Web Audio (no files). Fast, euphoric, minor: 150 BPM in E minor over i-VI-III-VII
 * (Em, C, G, D), with 16th-note pulse arpeggios, a driving octave bass, four-on-the-floor drums and
 * its own lead hook.
 *
 * Form (32 bars, then loops): intro groove (8) > lead hook (8) > breakdown, no drums, low-passed
 * arps and a pad (4) > build with a snare roll and the filter opening (4) > climax, hook an octave
 * up with a harmony and the pad (8). A lookahead scheduler queues notes 120ms ahead.
 *
 * Plays only while sound is on (the one speaker button switches effects and music together); like
 * every sound it starts only after the visitor's first press (the Press start screen on the home page).
 */
import { AUDIO_READY_EVENT, audioGraph, audioRunning, SOUND_EVENT, soundOn } from "@/lib/sound";

const BPM = 150;
const STEP = 60 / BPM / 4; // a sixteenth note (0.1s)
const LEVEL = 0.07;
const BARS = 32;

// i-VI-III-VII in E minor: Em, C, G, D (root MIDI + triad quality)
const PROG: { root: number; minor: boolean }[] = [
  { root: 52, minor: true },
  { root: 48, minor: false },
  { root: 55, minor: false },
  { root: 50, minor: false },
];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Chord tones over two octaves: root, third, fifth, octave, tenth, twelfth */
function tones(bar: number) {
  const { root, minor } = PROG[bar % 4];
  const third = minor ? 3 : 4;
  return [root, root + third, root + 7, root + 12, root + 12 + third, root + 19];
}
// Arp shape per bar (indexes into tones): climbs, turns, climbs higher
const ARP = [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 4, 5, 4, 3];

// The hook: 8 bars of [step, MIDI note, length in steps]; E minor, written for this track
const HOOK: [number, number, number][][] = [
  [[0, 83, 3], [3, 79, 1], [4, 81, 2], [6, 83, 2], [8, 86, 4], [12, 83, 4]],
  [[0, 84, 3], [3, 83, 1], [4, 79, 2], [6, 76, 2], [8, 79, 6], [14, 81, 2]],
  [[0, 83, 3], [3, 81, 1], [4, 79, 2], [6, 81, 2], [8, 83, 4], [12, 86, 2], [14, 88, 2]],
  [[0, 86, 6], [6, 81, 2], [8, 78, 4], [12, 81, 4]],
  [[0, 83, 3], [3, 79, 1], [4, 81, 2], [6, 83, 2], [8, 88, 4], [12, 86, 4]],
  [[0, 84, 4], [4, 88, 4], [8, 86, 2], [10, 84, 2], [12, 83, 4]],
  [[0, 83, 2], [2, 86, 2], [4, 91, 4], [8, 90, 2], [10, 88, 2], [12, 86, 4]],
  [[0, 88, 8], [8, 90, 4], [12, 86, 4]],
];
// Diatonic third below a note in E minor (for the climax harmony)
const SCALE = [64, 66, 67, 69, 71, 72, 74];
function thirdBelow(m: number) {
  const pc = (((m - 64) % 12) + 12) % 12;
  const oct = Math.floor((m - 64) / 12);
  const idx = SCALE.findIndex((n) => n - 64 === pc);
  if (idx < 0) return m - 3;
  const j = idx - 2;
  return j >= 0 ? SCALE[j] + 12 * oct : SCALE[j + 7] + 12 * (oct - 1);
}

type Graph = NonNullable<ReturnType<typeof audioGraph>>;
let g: Graph | null = null;
let bus: GainNode | null = null;
let tone: BiquadFilterNode | null = null;
let pulse25: PeriodicWave | null = null;
let pulse12: PeriodicWave | null = null;
let timer: number | null = null;
let next = 0;
let step = 0;

/** Pulse wave with the given duty (0.125 and 0.25 are the classic NES timbres) */
function pulseWave(ac: AudioContext, duty: number) {
  const n = 32;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  return ac.createPeriodicWave(real, imag);
}

type Wave = OscillatorType | "pulse25" | "pulse12";
function voice(f: number, t: number, dur: number, gain: number, type: Wave, opts: { lp?: number; detune?: number; attack?: number } = {}) {
  if (!g || !bus) return;
  const { ac } = g;
  const o = ac.createOscillator();
  if (type === "pulse25" && pulse25) o.setPeriodicWave(pulse25);
  else if (type === "pulse12" && pulse12) o.setPeriodicWave(pulse12);
  else o.type = type === "pulse25" || type === "pulse12" ? "square" : type;
  o.frequency.setValueAtTime(f, t);
  if (opts.detune) o.detune.value = opts.detune;
  const a = ac.createGain();
  const attack = opts.attack ?? 0.006;
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(gain, t + attack);
  a.gain.setValueAtTime(gain, t + Math.max(attack, dur * 0.6));
  a.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
  let head: AudioNode = o;
  if (opts.lp) {
    const f2 = ac.createBiquadFilter();
    f2.type = "lowpass";
    f2.frequency.value = opts.lp;
    head = o.connect(f2);
  }
  head.connect(a).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseHit(t: number, dur: number, gain: number, type: BiquadFilterType, freq: number) {
  if (!g || !bus) return;
  const { ac, noiseBuf } = g;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const a = ac.createGain();
  a.gain.setValueAtTime(gain, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(a).connect(bus);
  src.start(t, Math.random() * 1.5, dur + 0.02);
}

function kick(t: number) {
  if (!g || !bus) return;
  const { ac } = g;
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  const a = ac.createGain();
  a.gain.setValueAtTime(0.7, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(a).connect(bus);
  o.start(t);
  o.stop(t + 0.22);
}

function snare(t: number, gain = 0.28) {
  noiseHit(t, 0.12, gain, "bandpass", 1900);
  voice(190, t, 0.07, gain * 0.5, "triangle");
}

/** Section of the 32-bar form for a bar */
function section(bar: number) {
  if (bar < 8) return "intro";
  if (bar < 16) return "hook";
  if (bar < 20) return "breakdown";
  if (bar < 24) return "build";
  return "climax";
}

function play(s: number, t: number) {
  const i = s % 16;
  const bar = Math.floor(s / 16) % BARS;
  const sec = section(bar);
  const ch = tones(bar);
  const root = PROG[bar % 4].root;

  // Filter: muffled breakdown, opening through the build, open elsewhere
  if (i === 0 && tone) {
    const ft = sec === "breakdown" ? 900 : sec === "build" ? 900 + ((bar - 20) / 4) * 5600 : 6500;
    tone.frequency.setTargetAtTime(ft, t, sec === "build" ? 0.6 : 0.15);
  }

  const drums = sec !== "breakdown";
  const onBeat = i % 4 === 0;
  // Kick four on the floor; hats on the off-beats; snare on 2 and 4 once the groove is going
  if (drums && onBeat) kick(t);
  if (drums && sec !== "build" && i % 4 === 2) noiseHit(t, 0.035, 0.07, "highpass", 8000);
  if ((sec === "hook" || sec === "climax") && (i === 4 || i === 12)) snare(t);
  if (sec === "intro" && bar >= 4 && (i === 4 || i === 12)) snare(t, 0.18);
  // Build: snare roll, 8ths then 16ths, getting louder
  if (sec === "build" && (bar >= 22 || i % 2 === 0)) snare(t, 0.12 + (((bar - 20) * 16 + i) / 64) * 0.2);

  // Bass: octave-bouncing 8ths on the root (one long note per bar in the breakdown)
  if (sec === "breakdown") {
    if (i === 0) voice(hz(root - 12), t, STEP * 15, 0.3, "triangle");
  } else if (i % 2 === 0) {
    voice(hz(root - 12 + (i % 4 === 2 ? 12 : 0)), t, STEP * 1.6, 0.34, "triangle");
  }

  // Arpeggio: 16ths through the chord, ducked on the kick (pumping), a sparkle layer in the climax
  const arpGain = (onBeat && drums ? 0.022 : 0.045) * (sec === "climax" ? 1.15 : 1);
  voice(hz(ch[ARP[i]] + 12), t, STEP * 0.85, arpGain, "pulse12");
  if (sec === "climax" && i % 2 === 1) voice(hz(ch[ARP[i]] + 24), t, STEP * 0.6, 0.015, "pulse12");

  // Pad: soft detuned saws holding the chord (breakdown and climax)
  if ((sec === "breakdown" || sec === "climax") && i === 0) {
    for (const n of ch.slice(0, 3)) {
      voice(hz(n + 12), t, STEP * 16, 0.025, "sawtooth", { lp: 1600, detune: -7, attack: 0.4 });
      voice(hz(n + 12), t, STEP * 16, 0.025, "sawtooth", { lp: 1600, detune: 7, attack: 0.4 });
    }
  }

  // Lead hook: bars 8-15 as written, bars 24-31 an octave up with a harmony a third below
  if (sec === "hook" || sec === "climax") {
    const phrase = HOOK[(bar - (sec === "hook" ? 8 : 24)) % 8];
    for (const [at, note, len] of phrase) {
      if (at !== i) continue;
      const lead = sec === "climax" ? note : note - 12;
      voice(hz(lead), t, STEP * len * 0.95, 0.09, "pulse25", { lp: 5000 });
      if (sec === "climax") voice(hz(thirdBelow(note)), t, STEP * len * 0.95, 0.045, "pulse25", { lp: 4000 });
    }
  }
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
    pulse25 = pulseWave(ac, 0.25);
    pulse12 = pulseWave(ac, 0.125);
    tone = ac.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 6500;
    tone.Q.value = 0.7;
    bus = ac.createGain();
    bus.gain.value = 0.0001;
    bus.connect(tone).connect(master);
    if (room) {
      const send = ac.createGain();
      send.gain.value = 0.15;
      tone.connect(send).connect(room);
    }
  }
  // Fade in over a couple of seconds, from the top of the song
  bus.gain.cancelScheduledValues(ac.currentTime);
  bus.gain.setTargetAtTime(LEVEL, ac.currentTime + 0.4, 0.9);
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

let mounted = 0;

/** Start or stop to match: page mounted, sound on, audio running */
function sync() {
  if (mounted > 0 && soundOn() && audioRunning()) start();
  else stop();
}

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
