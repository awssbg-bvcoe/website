/**
 * Background music: "Build Signal", an original track composed for the AWS Builder look and
 * synthesised live with Web Audio (no files). Modern minimal electronic at 120 BPM in D minor over
 * i-VI-III-VII (Dm, Bb, F, C): a round kick, swung closed hats, a clap on 2 and 4, a warm sine sub
 * that pumps under every kick (sidechain-style duck), an FM pluck arpeggio, a wide detuned pad with a
 * slow filter, and a sparse FM bell hook.
 *
 * Form (32 bars, about 64s, then loops): intro (8: pad and filtered arp, hats from bar 3, kick from
 * bar 5) > groove (8: full beat, sub, arp) > breakdown (4: no drums, filter down, pad + hook) > build
 * (4: noise riser, clap roll speeding up, filter opening) > drop (8: everything, hook an octave up,
 * open hats). A lookahead scheduler queues notes 120ms ahead.
 *
 * Plays only while sound is on (the one speaker button switches effects and music together); like
 * every sound it starts only after the visitor's first press (the Press start screen on the home page).
 */
import { AUDIO_READY_EVENT, audioGraph, audioRunning, SOUND_EVENT, soundOn } from "@/lib/sound";

const BPM = 120;
const STEP = 60 / BPM / 4; // a sixteenth note (0.125s)
const SWING = STEP * 0.18; // late offbeat sixteenths
const LEVEL = 0.07;
const BARS = 32;

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

// i-VI-III-VII in D minor: bass root (MIDI) and chord tones for the pad and arp
const PROG = [
  { root: 38, chord: [62, 65, 69, 72, 76] }, // Dm9
  { root: 34, chord: [58, 62, 65, 69, 74] }, // Bbmaj7
  { root: 41, chord: [60, 65, 69, 72, 77] }, // F
  { root: 36, chord: [60, 64, 67, 72, 74] }, // Cadd9
];
// Arp shape per bar (indexes into the chord tones)
const ARP = [0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 2, 1, 3, 2, 4];
// The hook: 4 bars of [step, MIDI, length in steps], D minor, written for this track
const HOOK: [number, number, number][][] = [
  [[0, 81, 6], [6, 79, 2], [8, 77, 4], [12, 76, 4]],
  [[0, 74, 8], [10, 77, 2], [12, 79, 4]],
  [[0, 81, 4], [4, 84, 4], [8, 81, 4], [12, 79, 4]],
  [[0, 76, 10], [12, 74, 4]],
];

type Graph = NonNullable<ReturnType<typeof audioGraph>>;
let g: Graph | null = null;
let bus: GainNode | null = null; // whole music level
let synth: GainNode | null = null; // pad, sub, arp, hook: ducked on every kick
let tone: BiquadFilterNode | null = null; // section filter on the synth bus
let drums: GainNode | null = null;
let timer: number | null = null;
let next = 0;
let step = 0;

function section(bar: number) {
  if (bar < 8) return "intro";
  if (bar < 16) return "groove";
  if (bar < 20) return "breakdown";
  if (bar < 24) return "build";
  return "drop";
}

type Voice = { f: number; t: number; dur: number; gain: number; type?: OscillatorType; fm?: [number, number, number]; detune?: number; pan?: number; attack?: number; dest: AudioNode };
function voice({ f, t, dur, gain, type = "sine", fm, detune, pan, attack = 0.005, dest }: Voice) {
  if (!g) return;
  const { ac } = g;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (detune) o.detune.value = detune;
  const nodes: OscillatorNode[] = [o];
  if (fm) {
    const [ratio, index, decay] = fm;
    const m = ac.createOscillator();
    m.frequency.setValueAtTime(f * ratio, t);
    const d = ac.createGain();
    d.gain.setValueAtTime(f * index, t);
    d.gain.exponentialRampToValueAtTime(Math.max(1, f * index * 0.03), t + decay);
    m.connect(d).connect(o.frequency);
    nodes.push(m);
  }
  const a = ac.createGain();
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(gain, t + attack);
  a.gain.setValueAtTime(gain, t + Math.max(attack, dur * 0.5));
  a.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
  let head: AudioNode = o.connect(a);
  if (pan && typeof ac.createStereoPanner === "function") {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    head = head.connect(p);
  }
  head.connect(dest);
  nodes.forEach((n) => {
    n.start(t);
    n.stop(t + dur + 0.05);
  });
}

function noiseHit(t: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q = 1, pan = 0, to?: number) {
  if (!g || !drums) return;
  const { ac, noiseBuf } = g;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const a = ac.createGain();
  a.gain.setValueAtTime(gain, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let head: AudioNode = src.connect(f).connect(a);
  if (pan && typeof ac.createStereoPanner === "function") {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    head = head.connect(p);
  }
  head.connect(drums);
  src.start(t, Math.random() * 1.5, dur + 0.02);
}

/** Round kick, and the sidechain-style duck on the synth bus */
function kick(t: number) {
  if (!g || !drums || !synth) return;
  const { ac } = g;
  const o = ac.createOscillator();
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  const a = ac.createGain();
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(0.75, t + 0.004);
  a.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  o.connect(a).connect(drums);
  o.start(t);
  o.stop(t + 0.34);
  noiseHit(t, 0.01, 0.12, "bandpass", 2500, 1.2);
  synth.gain.cancelScheduledValues(t);
  synth.gain.setValueAtTime(0.32, t);
  synth.gain.setTargetAtTime(1, t + 0.02, 0.09);
}

function clap(t: number, gain = 0.2) {
  // Three quick bursts then a short tail, like hands
  [0, 0.011, 0.023].forEach((d) => noiseHit(t + d, 0.02, gain, "bandpass", 1500, 1.6));
  noiseHit(t + 0.03, 0.14, gain * 0.7, "bandpass", 1300, 1.2);
}

function play(s: number, t0: number) {
  const i = s % 16;
  const bar = Math.floor(s / 16) % BARS;
  const sec = section(bar);
  const chord = PROG[bar % 4];
  // Swing: offbeat sixteenths land a little late
  const t = i % 2 ? t0 + SWING : t0;

  if (!synth || !tone) return;
  // Local copy: module-level nodes lose their narrowing across calls
  const dest = synth;

  // Section filter on the synth bus
  if (i === 0) {
    const ft =
      sec === "intro" ? 900 + (bar / 8) * 2600 : sec === "breakdown" ? 700 : sec === "build" ? 700 + ((bar - 20) / 4) * 6500 : 7500;
    tone.frequency.setTargetAtTime(ft, t, sec === "build" || sec === "intro" ? 0.8 : 0.2);
  }

  const drumsOn = sec === "groove" || sec === "drop" || (sec === "intro" && bar >= 4);
  const hatsOn = sec === "groove" || sec === "drop" || (sec === "intro" && bar >= 2) || sec === "build";

  // Kick on every beat
  if (drumsOn && i % 4 === 0) kick(t);
  // Clap on 2 and 4
  if ((sec === "groove" || sec === "drop") && (i === 4 || i === 12)) clap(t);
  // Build: clap roll, 8ths then 16ths, getting louder
  if (sec === "build" && (bar >= 22 || i % 2 === 0)) clap(t, 0.06 + (((bar - 20) * 16 + i) / 64) * 0.16);
  // Hats: crisp closed hats, offbeat 8ths accented, 16ths soft; open hat on the offbeat in the drop
  if (hatsOn) {
    const accent = i % 4 === 2;
    noiseHit(t, accent ? 0.04 : 0.025, accent ? 0.09 : 0.035, "highpass", 8500, 0.8, accent ? 0.25 : -0.25);
    if (sec === "drop" && accent && (i === 2 || i === 10)) noiseHit(t, 0.22, 0.05, "highpass", 7000, 0.7, 0.3);
  }
  // Riser across the whole build
  if (sec === "build" && bar === 20 && i === 0) noiseHit(t, STEP * 64, 0.08, "bandpass", 400, 1.4, 0, 9000);

  // Sub bass: warm sine on the root, eighths in the groove and drop (pumped by the duck), long notes in the breakdown
  const root = hz(chord.root);
  if (sec === "groove" || sec === "drop") {
    if (i % 2 === 0) voice({ f: root, t, dur: STEP * 1.8, gain: 0.34, dest });
  } else if ((sec === "breakdown" || sec === "intro") && i === 0) {
    voice({ f: root, t, dur: STEP * 15, gain: sec === "intro" ? 0.18 : 0.26, attack: 0.08, dest });
  }

  // Pad: two detuned triangles per chord tone, wide in stereo, a new chord each bar
  if (i === 0) {
    chord.chord.slice(0, 4).forEach((m, k) => {
      const pan = -0.7 + k * 0.45;
      const level = sec === "breakdown" ? 0.032 : 0.022;
      voice({ f: hz(m), t, dur: STEP * 16, gain: level, type: "triangle", detune: -8, pan, attack: 0.5, dest });
      voice({ f: hz(m), t, dur: STEP * 16, gain: level, type: "triangle", detune: 8, pan: -pan, attack: 0.5, dest });
    });
  }

  // Arp: FM plucks through the chord, every sixteenth (eighths in the intro), softer on the beat
  if (sec !== "breakdown" && (sec !== "intro" || i % 2 === 0)) {
    const m = chord.chord[ARP[i] % chord.chord.length] + 12;
    voice({ f: hz(m), t, dur: STEP * 0.9, gain: i % 4 === 0 ? 0.03 : 0.045, fm: [2, 2.6, 0.06], pan: i % 2 ? 0.35 : -0.35, dest });
  }

  // Hook: FM bells in the breakdown (as written) and the drop (an octave up, with an echo)
  if (sec === "breakdown" || sec === "drop") {
    const phrase = HOOK[bar % 4];
    for (const [at, m, len] of phrase) {
      if (at !== i) continue;
      const up = sec === "drop" ? 12 : 0;
      voice({ f: hz(m + up - 12), t, dur: STEP * len * 0.95, gain: 0.07, fm: [3.5, 2.2, 0.25], dest });
      voice({ f: hz(m + up - 12), t: t + STEP * 3, dur: STEP * len * 0.8, gain: 0.025, fm: [3.5, 1.6, 0.2], pan: 0.5, dest });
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
    // Its own compressor, so stacked voices never clip, then the whole track sits quietly under the effects
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    bus = ac.createGain();
    bus.gain.value = 0.0001;
    comp.connect(bus).connect(master);
    tone = ac.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 900;
    tone.Q.value = 0.8;
    synth = ac.createGain();
    synth.gain.value = 1;
    synth.connect(tone).connect(comp);
    drums = ac.createGain();
    drums.gain.value = 0.9;
    drums.connect(comp);
    if (room) {
      const send = ac.createGain();
      send.gain.value = 0.2;
      tone.connect(send).connect(room);
    }
  }
  // Fade in over a couple of seconds, from the top of the track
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
