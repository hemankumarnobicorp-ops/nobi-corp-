/**
 * Procedural ambient score (Web Audio). Warm detuned pads, sparse felt-piano plucks,
 * a soft 90 BPM pulse, and per-chapter layers that crossfade in. Created only after an
 * explicit opt-in click, so it can never autoplay.
 *
 * To swap in recorded stems later (ElevenLabs, see ASSETS.md), replace `startMusic()`
 * with looping AudioBufferSourceNodes per chapter and crossfade their gains in setChapter().
 */

const BPM = 90;
const BEAT = 60 / BPM;

// D major family: Dmaj9, Bm9, Gmaj7(#11), A6sus
const CHORDS = [
  [50, 54, 57, 61, 64],
  [47, 50, 54, 57, 61],
  [43, 47, 50, 54, 61],
  [45, 50, 52, 54, 59],
];
const SCALE = [0, 2, 4, 7, 9]; // pentatonic over D

interface ChapterMix {
  transpose: number;
  cutoff: number;
  pulse: number; // 0..1
  pluck: number; // probability per eighth note
  register: number; // MIDI base for plucks
  pad: number;
}

// hero, manifesto, bizdev, branding, digital, events, interiors, orbit, offices, contact
const MIX: ChapterMix[] = [
  { transpose: 0, cutoff: 900, pulse: 0, pluck: 0.12, register: 74, pad: 0.9 },
  { transpose: 0, cutoff: 1200, pulse: 0.25, pluck: 0.16, register: 74, pad: 0.9 },
  { transpose: 2, cutoff: 1500, pulse: 0.45, pluck: 0.2, register: 74, pad: 0.8 },
  { transpose: -3, cutoff: 1300, pulse: 0.4, pluck: 0.22, register: 72, pad: 0.85 },
  { transpose: 4, cutoff: 2200, pulse: 0.6, pluck: 0.3, register: 79, pad: 0.7 },
  { transpose: -5, cutoff: 700, pulse: 0.9, pluck: 0.08, register: 62, pad: 1 }, // events: deeper, rhythmic
  { transpose: 7, cutoff: 2600, pulse: 0.15, pluck: 0.38, register: 84, pad: 0.6 }, // interiors: airy, plucked
  { transpose: 0, cutoff: 1800, pulse: 0.55, pluck: 0.25, register: 76, pad: 1 },
  { transpose: 2, cutoff: 1100, pulse: 0.2, pluck: 0.14, register: 74, pad: 0.85 },
  { transpose: 0, cutoff: 1000, pulse: 0.1, pluck: 0.12, register: 74, pad: 0.8 },
];

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private reverb!: ConvolverNode;
  private padFilter!: BiquadFilterNode;
  private padGain!: GainNode;
  private padOscs: OscillatorNode[][] = [];
  private noise!: AudioBuffer;
  private timer = 0;
  private nextBeat = 0;
  private beat = 0;
  private chord = 0;
  private mix = MIX[0];
  private on = false;

  private init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(3.2);
    const wet = ctx.createGain();
    wet.gain.value = 0.42;
    this.reverb.connect(wet).connect(this.master);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.9;
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.reverb);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.reverb);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.startMusic();
  }

  private impulse(seconds: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  private startMusic() {
    const ctx = this.ctx!;
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = this.mix.cutoff;
    this.padFilter.Q.value = 0.6;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.06;
    this.padFilter.connect(this.padGain).connect(this.musicBus);

    // Slow filter breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain).connect(this.padFilter.frequency);
    lfo.start();

    const notes = CHORDS[0];
    this.padOscs = notes.map((n, i) => {
      return [-7, 6].map((cents, j) => {
        const o = ctx.createOscillator();
        o.type = j === 0 ? "sawtooth" : "triangle";
        o.frequency.value = mtof(n);
        o.detune.value = cents + i;
        const g = ctx.createGain();
        g.gain.value = j === 0 ? 0.5 : 0.8;
        o.connect(g).connect(this.padFilter);
        o.start();
        return o;
      });
    });

    this.nextBeat = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    while (this.nextBeat < ctx.currentTime + 0.25) {
      const t = this.nextBeat;
      const eighth = this.beat % 2 === 0;
      if (eighth && this.mix.pulse > 0.01) this.kick(t, this.mix.pulse);
      if (Math.random() < this.mix.pluck) this.pluck(t);
      this.beat++;
      // New chord every 4 bars
      if (this.beat % 32 === 0) this.setChord((this.chord + 1) % CHORDS.length, t);
      this.nextBeat += BEAT / 2;
    }
  }

  private setChord(i: number, t: number) {
    this.chord = i;
    const notes = CHORDS[i];
    this.padOscs.forEach((pair, k) =>
      pair.forEach((o) => o.frequency.setTargetAtTime(mtof(notes[k] + this.mix.transpose), t, 1.2))
    );
  }

  private kick(t: number, level: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22 * level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.45);
  }

  private pluck(t: number, midi?: number, vol = 0.09) {
    const ctx = this.ctx!;
    const n =
      midi ??
      this.mix.register + this.mix.transpose + SCALE[Math.floor(Math.random() * SCALE.length)] + (Math.random() < 0.3 ? 12 : 0);
    const f = mtof(n);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    // High plucks (interiors reach ~6 kHz) would put f * 6 past Nyquist; keep it in range.
    const nyq = ctx.sampleRate / 2 - 200;
    lp.frequency.setValueAtTime(Math.min(f * 6, nyq), t);
    lp.frequency.exponentialRampToValueAtTime(Math.min(f * 1.5, nyq), t + 0.6);
    for (const [type, mul, gain] of [
      ["sine", 1, 1],
      ["triangle", 2, 0.25],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * mul;
      const og = ctx.createGain();
      og.gain.value = gain;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + 2.3);
    }
    lp.connect(g).connect(this.musicBus);
  }

  private noiseBurst(t: number, dur: number, from: number, to: number, vol: number, type: BiquadFilterType = "bandpass") {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  enable(on: boolean) {
    if (on) this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    this.on = on;
    if (on) ctx.resume();
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(on ? 0.75 : 0, t, on ? 0.8 : 0.25);
  }

  suspend(hidden: boolean) {
    if (!this.ctx || !this.on) return;
    if (hidden) this.ctx.suspend();
    else this.ctx.resume();
  }

  setChapter(i: number) {
    const m = MIX[Math.max(0, Math.min(MIX.length - 1, i))];
    this.mix = m;
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    this.padFilter.frequency.setTargetAtTime(m.cutoff, t, 1.5);
    this.padGain.gain.setTargetAtTime(0.06 * m.pad, t, 1.5);
    this.setChord(this.chord, t);
  }

  sfx(name: "tick" | "swell" | "hit" | "like" | "whoosh") {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case "tick":
        this.pluck(t, 93, 0.05);
        break;
      case "like":
        this.pluck(t, 86, 0.06);
        this.pluck(t + 0.09, 93, 0.06);
        break;
      case "swell":
        this.noiseBurst(t, 1.6, 300, 2400, 0.05);
        break;
      case "whoosh":
        this.noiseBurst(t, 0.7, 2000, 300, 0.06);
        break;
      case "hit": {
        this.kick(t, 1.4);
        this.noiseBurst(t, 0.9, 5000, 900, 0.05, "highpass");
        break;
      }
    }
  }
}
