import * as THREE from 'three';

/** Where a line begins, how many bytes it has, how many seconds, and its words where they are not those of the game. */
export type Cut = [number, number, number, string?];
interface Reel { data: ArrayBuffer; at: Record<string, Cut> }
export class Sound {
  private ac: AudioContext | null = null;
  private dry!: GainNode;
  private wet!: ConvolverNode;
  private noise!: AudioBuffer;
  private master!: GainNode;
  private tone_!: { hum: GainNode; osc: GainNode; rain: GainNode };
  private level = 1;
  private reels = new Map<string, Reel>();
  private crush!: WaveShaperNode;
  private duck!: GainNode;
  /** Everything but the voice that is listened to: it steps back while somebody speaks. */
  private bed!: GainNode;
  private vox!: GainNode;
  private ear = new THREE.Vector3();
  private right = new THREE.Vector3(1, 0, 0);

  start() {
    if (this.ac) { void this.ac.resume(); return; }
    // a telephone set to silent would otherwise play the whole story without a sound
    try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback'; } catch { /* another browser */ }
    const a = (this.ac = new AudioContext());
    const n = (this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)).getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // the small microphone: narrow band and hard limiting
    const lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 7200 });
    const hp = new BiquadFilterNode(a, { type: 'highpass', frequency: 95 });
    const comp = new DynamicsCompressorNode(a, { threshold: -20, ratio: 14, attack: 0.001, release: 0.22 });
    this.dry = new GainNode(a, { gain: 0.9 });
    // gunshots push everything else down for a moment, as the camera's gain control does
    this.duck = new GainNode(a, { gain: 1 });
    const clip = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; clip[i] = Math.tanh(x * 3.4) * 0.92; }
    this.crush = new WaveShaperNode(a, { curve: clip, oversample: '2x' });
    this.master = new GainNode(a, { gain: this.level });
    // whatever adds up beyond full scale is rounded off instead of cracking
    const soft = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) soft[i] = Math.tanh((i / 512 - 1) * 2.4) * 0.985;
    this.bed = new GainNode(a, { gain: 1 });
    this.vox = new GainNode(a, { gain: 0.95 });
    this.vox.connect(this.duck);
    this.dry.connect(this.bed).connect(this.duck).connect(hp).connect(lp).connect(comp).connect(this.master);
    this.master.connect(new GainNode(a, { gain: 1 / 2.4 })).connect(new WaveShaperNode(a, { curve: soft })).connect(a.destination);
    this.crush.connect(new BiquadFilterNode(a, { type: 'highpass', frequency: 60 })).connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: 8200 })).connect(this.master);
    const ir = a.createBuffer(2, a.sampleRate * 1.3, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const t = i / a.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 6.5) * (t < 0.012 ? 0.2 : 1); }
    }
    this.wet = new ConvolverNode(a, { buffer: ir });
    this.wet.connect(new GainNode(a, { gain: 0.35 })).connect(this.dry);
    // room tone, lamps and rain, faded by the place
    const loop = (f: AudioNode, gain: number) => { const s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), g = new GainNode(a, { gain }); s.connect(f).connect(g).connect(this.dry); s.start(); return g; };
    const osc = new OscillatorNode(a, { type: 'sawtooth', frequency: 100 }), og = new GainNode(a, { gain: 0.004 });
    osc.connect(new BiquadFilterNode(a, { type: 'bandpass', frequency: 1200, Q: 2 })).connect(og).connect(this.dry);
    osc.start();
    this.tone_ = { hum: loop(new BiquadFilterNode(a, { type: 'lowpass', frequency: 240 }), 0.05), osc: og, rain: loop(new BiquadFilterNode(a, { type: 'bandpass', frequency: 2100, Q: 0.35 }), 0) };
    this.ambient();
  }
  /** Everything stands still, in the middle of a word if need be, and goes on from there. */
  hold(on: boolean) { if (this.ac && this.ac.state !== 'closed') void (on ? this.ac.suspend() : this.ac.resume()); }
  volume(v: number) { this.level = v; if (this.ac) this.master.gain.value = v; }
  private place = { power: true, rain: 0, open: false };
  /** Seconds into the music, while there is some. */
  beat: number | null = null;
  wade() { if (this.ac) { const o = this.out(undefined, 1, 0.55); this.hiss(o, 0, 0.26, 0.7, 'bandpass', 700, 380, 0.8); this.hiss(o, 0.10, 0.22, 0.25, 'highpass', 2600, 1800); } }
  /** Lamps hum while there is power; rain is loud outside and dull under a roof. */
  ambient(o: Partial<{ power: boolean; rain: number; open: boolean }> = {}) {
    Object.assign(this.place, o);
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.tone_.osc.gain.setTargetAtTime(this.place.power && !this.place.open ? 0.004 : 0, t, 0.05);
    this.tone_.hum.gain.setTargetAtTime(this.place.open ? 0.018 : 0.05, t, 0.4);
    this.tone_.rain.gain.setTargetAtTime(this.place.rain, t, 0.4);
  }

  listen(p: THREE.Vector3, right: THREE.Vector3) {
    this.ear.copy(p); this.right.copy(right);
    const v = this.speech, a = this.ac, m = v?.from?.();
    if (!v || !a || !m || !v.pan) return;
    const d = m.sub(this.ear), l = d.length(), t = a.currentTime;
    v.pan.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, d.dot(this.right) / (l + 0.8))), t, 0.06);
    v.far!.gain.setTargetAtTime((v.loud * 3.4) / (3.4 + Math.max(0, l - 1)), t, 0.08);
  }

  private out(p?: THREE.Vector3, ref = 3, gain = 1, wall = false) {
    const a = this.ac!;
    const g = new GainNode(a, { gain });
    let node: AudioNode = g;
    if (p) {
      const d = p.clone().sub(this.ear), l = d.length();
      g.gain.value = (gain * ref) / (ref + l);
      node = g.connect(new StereoPannerNode(a, { pan: Math.max(-0.9, Math.min(0.9, d.dot(this.right) / (l + 0.5))) }));
      if (wall || l > 12) node = node.connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: wall ? 900 : 3500 }));
    }
    node.connect(this.dry);
    node.connect(this.wet);
    return g;
  }
  private hiss(to: AudioNode, at: number, dur: number, gain: number, type: BiquadFilterType, f0: number, f1 = f0, q = 0.8) {
    const a = this.ac!, t = a.currentTime + at;
    const s = new AudioBufferSourceNode(a, { buffer: this.noise });
    const f = new BiquadFilterNode(a, { type, Q: q, frequency: f0 });
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = new GainNode(a, { gain: 0 });
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f).connect(g).connect(to);
    s.start(t, Math.random(), dur + 0.02);
  }
  private tone(to: AudioNode, at: number, dur: number, gain: number, f0: number, f1: number, type: OscillatorType = 'sine') {
    const a = this.ac!, t = a.currentTime + at;
    const o = new OscillatorNode(a, { type, frequency: f0 });
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = new GainNode(a, { gain: 0 });
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** The player's own guns, an arm's length from the microphone. */
  gun(kind: 'carbine' | 'pistol' | 'shotgun' | 'marksman' | 'ak' | 'classica' | 'revolver') {
    const a = this.ac;
    if (!a) return;
    // a silencer that is one: a puff of air and the bolt, and nothing that carries
    if (kind === 'pistol' || kind === 'marksman') {
      const o = this.out(undefined, 1, 0.34), long = kind === 'marksman';
      this.hiss(o, 0, long ? 0.10 : 0.07, 1.1, 'bandpass', long ? 1500 : 2100, 420, 0.7); this.hiss(o, 0.004, long ? 0.20 : 0.12, 0.45, 'lowpass', 700, 120); this.tone(o, 0, 0.05, 0.30, 150, 60);
      for (const [at, f, g] of long ? [[0.20, 2600, 0.5], [0.33, 1900, 0.55], [0.46, 3100, 0.45]] : [[0.035, 3400, 0.4], [0.075, 2500, 0.35]]) this.hiss(o, at, 0.035, g, 'bandpass', f, f * 0.65, 4);
      return;
    }
    const o = this.out(undefined, 1, 1.0), hot = new GainNode(a, { gain: 1.25 }), t = a.currentTime;
    hot.connect(this.crush);
    const big = kind === 'revolver' ? 1.7 : kind === 'classica' ? 1.15 : kind === 'shotgun' || kind === 'ak' ? 1.5 : kind === 'carbine' ? 0.95 : 0.7;
    // the first instant overloads the microphone
    this.hiss(hot, 0, 0.045, 1.5 * big, 'highpass', 700, 2200);
    this.hiss(hot, 0.001, 0.11 * big + 0.03, 1.6 * big, 'lowpass', 4600, 420);
    this.tone(hot, 0, 0.13 * big + 0.04, 1.5 * big, 190, 40);
    this.tone(hot, 0.004, 0.06, 0.7 * big, 92, 38, 'triangle');
    // then the room answers
    this.hiss(hot, 0.02, 0.22 + 0.20 * big, 0.55 * big, 'lowpass', 1500, 130);
    this.tone(hot, 0.03, 0.20 + 0.14 * big, 0.45 * big, 74, 33);
    this.hiss(o, 0.012, 0.42 + 0.35 * big, 1.5 * big, 'bandpass', 1500, 210, 0.6);
    this.hiss(o, 0.05, 0.9 * big, 0.9 * big, 'lowpass', 900, 110);
    // each has a voice of its own: the heavy slide that slams home, and the long clap of the big one, with its cylinder clicking on
    if (kind === 'classica') { this.tone(hot, 0.002, 0.09, 0.9, 320, 95, 'triangle'); this.hiss(o, 0.040, 0.035, 0.8, 'bandpass', 2600, 1700, 5); this.tone(o, 0.092, 0.05, 0.35, 1450, 900, 'triangle'); this.hiss(o, 0.092, 0.03, 0.7, 'bandpass', 3600, 2400, 4); }
    if (kind === 'revolver') { this.tone(hot, 0, 0.26, 1.5, 120, 28); this.hiss(hot, 0.006, 0.20, 1.1, 'lowpass', 2600, 200); this.hiss(o, 0.16, 1.3, 0.8, 'lowpass', 700, 90); this.hiss(o, 0.15, 0.03, 0.4, 'bandpass', 2900, 2300, 6); this.hiss(o, 0.23, 0.03, 0.45, 'bandpass', 3700, 3000, 6); }
    else if (kind === 'shotgun') { this.hiss(o, 0.42, 0.06, 0.7, 'bandpass', 1900, 1100, 3); this.tone(o, 0.42, 0.05, 0.4, 300, 160); this.hiss(o, 0.60, 0.07, 0.8, 'bandpass', 2500, 1300, 3); this.tone(o, 0.60, 0.05, 0.4, 340, 180); }
    else { this.hiss(o, 0.026, 0.03, 0.55, 'bandpass', 4300, 2900, 4); this.hiss(o, 0.058, 0.03, 0.45, 'bandpass', 3000, 2200, 4); }
    const d = this.duck.gain;
    d.cancelScheduledValues(t);
    d.setValueAtTime(1, t + 0.02);
    d.linearRampToValueAtTime(1 - 0.45 * big, t + 0.05);
    d.setTargetAtTime(1, t + 0.09, 0.16 * big);
  }
  shot(p: THREE.Vector3, wall: boolean) {
    const a = this.ac;
    if (!a) return;
    const l = p.distanceTo(this.ear);
    this.again('tiro', 4, 0.85, (o) => {
      this.hiss(o, 0, 0.05, 1.9 / 4, 'highpass', 900, 1800);
      this.hiss(o, 0.002, 0.40, 1.5 / 4, 'lowpass', 3200, 150);
      this.tone(o, 0, 0.18, 1.7 / 4, 130, 34);
      this.hiss(o, 0.09, 0.7, 0.35 / 4, 'bandpass', 620, 160, 0.7);
    }, () => this.out(p, 7, 2.6 * 4, wall));
    if (l < 9 && !wall) { const h = new GainNode(a, { gain: 0.9 * (1 - l / 9) }); h.connect(this.crush); this.hiss(h, 0, 0.07, 1.6, 'lowpass', 5200, 500); this.tone(h, 0, 0.12, 1.2, 150, 42); }
  }
  /** A blast: pressure, debris, then ringing ears. */
  blast(p: THREE.Vector3, d: number) {
    const a = this.ac;
    if (!a) return;
    const k = Math.max(0.15, 1 - d / 26), o = this.out(p, 14, 2.4), hot = new GainNode(a, { gain: 1.7 * k }), t = a.currentTime;
    hot.connect(this.crush);
    this.hiss(hot, 0, 0.5, 2, 'lowpass', 2600, 60);
    this.tone(hot, 0, 0.55, 2, 95, 22);
    this.hiss(o, 0.05, 1.6, 0.9, 'lowpass', 700, 70);
    for (let i = 0; i < 12; i++) this.hiss(o, 0.18 + Math.random() * 1.1, 0.05, 0.35, 'bandpass', 1200 + Math.random() * 3200, 900, 3);
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(1 - 0.85 * k, t + 0.1);
    this.duck.gain.setTargetAtTime(1, t + 0.4, 0.7 * k);
    if (k > 0.55) this.ring(k);
  }
  /** Ears ringing after something far too loud. */
  ring(k: number) {
    const a = this.ac;
    if (!a) return;
    const t = a.currentTime, g = new GainNode(a, { gain: 0 }), o = new OscillatorNode(a, { frequency: 4150 });
    g.gain.setValueAtTime(0.05 * k, t);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 3.6);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 3.7);
  }
  /** Fibres giving way inside a trunk. */
  creak(p: THREE.Vector3, k: number) { if (this.ac) { const o = this.out(p, 14, 1.5 * k); for (let i = 0; i < 5; i++) this.hiss(o, i * 0.07 * Math.random() * 3, 0.03, 1.2, 'bandpass', 900 + Math.random() * 2400, 700, 3); this.tone(o, 0.05, 0.7, 0.35, 150 + Math.random() * 60, 85, 'sawtooth'); this.hiss(o, 0.05, 0.6, 0.35, 'bandpass', 420, 260, 5); } }
  parrots(p: THREE.Vector3, many: boolean) { if (this.ac) { const o = this.out(p, many ? 12 : 5, many ? 1 : 0.5); for (let i = 0; i < (many ? 16 : 3); i++) { const at = i * (many ? 0.14 : 0.22) + Math.random() * 0.1, f = 1500 + Math.random() * 1300; this.tone(o, at, 0.12, 0.30, f, f * (0.55 + Math.random() * 0.8), 'sawtooth'); this.hiss(o, at, 0.10, 0.25, 'bandpass', f * 1.4, f, 4); } if (many) for (let i = 0; i < 26; i++) this.hiss(o, i * 0.075, 0.05, 0.35, 'bandpass', 500 + Math.random() * 500, 300, 1.2); } }
  door(p: THREE.Vector3, opens: boolean, metal: boolean) { if (this.ac) { const o = this.out(p, 3.2, 0.55); this.click_(o, 0, metal ? 2600 : 1700); if (opens) { this.tone(o, 0.10, 0.42, metal ? 0.05 : 0.09, metal ? 620 : 340, metal ? 480 : 250, 'sawtooth'); this.hiss(o, 0.08, 0.4, 0.10, 'bandpass', 900, 600, 3); } else { this.hiss(o, 0.42, 0.13, 0.9, 'lowpass', metal ? 1500 : 700, 120); this.tone(o, 0.42, 0.12, 0.6, metal ? 190 : 110, 60); } } }
  private click_(o: AudioNode, at: number, f: number) { this.hiss(o, at, 0.04, 0.8, 'bandpass', f, f * 0.6, 4); }

  // ---- music, written here and played by nobody: a slow kizomba in A minor, eight bars that come round with changes
  private band: { bus: GainNode; lp: BiquadFilterNode; pan: StereoPannerNode; at: THREE.Vector3; next: number; step: number; t0: number; on: boolean } | null = null;
  private song: [number, number, number] | null = null;
  private songLevel = 1;
  music(at: [number, number, number] | null, level = 1) { this.song = at; this.songLevel = level; if (this.band) { this.band.bus.disconnect(); this.band.lp.disconnect(); this.band = null; this.beat = null; } }
  silence(on: boolean) { if (this.band) this.band.on = !on; }
  private play(wall: boolean) {
    const a = this.ac!, T = 60 / 100 / 4;
    if (!this.band) {
      const bus = new GainNode(a, { gain: 0 }), lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 9000 }), pan = new StereoPannerNode(a);
      bus.connect(lp).connect(pan).connect(this.dry);
      bus.connect(new GainNode(a, { gain: 0.25 })).connect(this.wet);
      this.band = { bus, lp, pan, at: new THREE.Vector3(...this.song!), next: a.currentTime + 0.1, step: 0, t0: a.currentTime + 0.1, on: true };
    }
    const b = this.band, d = b.at.clone().sub(this.ear), l = d.length(), t = a.currentTime, near = Math.max(0, 1 - l / 75);
    b.bus.gain.setTargetAtTime(b.on ? (0.55 * near * near * near + 0.05 * near) * this.songLevel : 0, t, 0.15);
    b.lp.frequency.setTargetAtTime(wall ? 420 : 1200 + 8500 * near * near, t, 0.25);
    b.pan.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, d.dot(this.right) / (l + 6))), t, 0.1);
    this.beat = b.on ? t - b.t0 : null;
    const note = (f: number, at: number, len: number, g: number, type: OscillatorType, cut = 2400) => { const o = new OscillatorNode(a, { type, frequency: f }), v = new GainNode(a, { gain: 0 }), q = new BiquadFilterNode(a, { type: 'lowpass', frequency: cut }); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + 0.012); v.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(q).connect(v).connect(b.bus); o.start(at); o.stop(at + len + 0.02); };
    const hit = (at: number, len: number, g: number, type: BiquadFilterType, f: number, q = 0.8) => { const s = new AudioBufferSourceNode(a, { buffer: this.noise }), i = new BiquadFilterNode(a, { type, frequency: f, Q: q }), v = new GainNode(a, { gain: 0 }); v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0006, at + len); s.connect(i).connect(v).connect(b.bus); s.start(at, Math.random(), len + 0.02); };
    const kick = (at: number, g: number) => { const o = new OscillatorNode(a, { frequency: 120 }), v = new GainNode(a, { gain: 0 }); o.frequency.setValueAtTime(125, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.10); v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0008, at + 0.26); o.connect(v).connect(b.bus); o.start(at); o.stop(at + 0.28); };
    while (b.next < t + 0.22) {
      const s = b.step % 16, bar = Math.floor(b.step / 16), at = b.next, part = Math.floor(bar / 8) % 4, chord = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]][bar % 4], hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
      // the push of kizomba: a steady foot under three against two
      if (s % 4 === 0) kick(at, 1.0);
      if (part !== 2 && [3, 6, 11, 14].includes(s)) hit(at, 0.10, 0.42, 'bandpass', 1900, 1.4);
      if (s === 4 || s === 12) hit(at, 0.16, 0.34, 'highpass', 1700);
      if (s % 2 === 0 || part === 3) hit(at, s % 4 === 2 ? 0.09 : 0.03, 0.12, 'highpass', 7600);
      if ([0, 3, 6, 8, 11, 14].includes(s)) note(hz(chord[0] - 24 + (s === 14 ? 7 : 0)), at, s === 0 || s === 8 ? 0.42 : 0.24, 0.62, 'triangle', 520);
      if (part && (s === 2 || s === 10)) for (const n of chord) note(hz(n), at, 0.55, 0.075, 'sawtooth', 1500);
      // a thumb piano that wanders over the chord, a little different in every round
      if (part !== 2 || bar % 2) { const r = (bar * 7 + s * 5 + part * 3) % 11; if ([0, 3, 4, 6, 7, 10, 11, 14].includes(s) && r < 8) { const n = chord[r % 4] + 12 + (r > 5 ? 12 : 0); note(hz(n), at, 0.34, 0.20, 'triangle', 4200); note(hz(n) * 2.76, at, 0.07, 0.05, 'sine', 9000); } }
      if (part === 3 && bar % 2 === 0 && s % 8 === 0) note(hz([76, 74, 72, 71][Math.floor(bar / 2) % 4] - (s ? 2 : 0)), at, 0.9, 0.10, 'sawtooth', 2100);
      b.next += T;
      b.step++;
    }
  }
  // ---- a car
  private motor: { g: GainNode; o: OscillatorNode[]; lp: BiquadFilterNode; road: GainNode; tyre: GainNode; stop: () => void } | null = null;
  /** The one car that is closest while it goes by. */
  private pass: { o: OscillatorNode; g: GainNode; road: GainNode; pan: StereoPannerNode; stop: () => void } | null = null;
  passing(p: THREE.Vector3 | null, v: number, big: boolean) {
    const a = this.ac;
    if (!a) return;
    if (!this.pass) {
      if (!p) return;
      const o = new OscillatorNode(a, { type: 'sawtooth', frequency: 60 }), s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), g = new GainNode(a, { gain: 0 }), road = new GainNode(a, { gain: 0 }), pan = new StereoPannerNode(a, { pan: 0 });
      o.connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: 330 })).connect(g).connect(pan);
      s.connect(new BiquadFilterNode(a, { type: 'bandpass', frequency: 620, Q: 0.5 })).connect(road).connect(pan);
      pan.connect(this.dry);
      o.start(); s.start();
      this.pass = { o, g, road, pan, stop: () => { o.stop(); s.stop(); pan.disconnect(); } };
    }
    const m = this.pass, t = a.currentTime;
    if (!p) { m.g.gain.setTargetAtTime(0, t, 0.3); m.road.gain.setTargetAtTime(0, t, 0.3); return; }
    const d = this.ear.distanceTo(p), k = 1 / (1 + d * d * 0.02), to = p.clone().sub(this.ear).normalize();
    m.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, to.dot(this.right))) * 0.8, t, 0.08);
    m.o.frequency.setTargetAtTime((big ? 34 : 46) + v * (big ? 3.2 : 5), t, 0.1);
    m.g.gain.setTargetAtTime(k * (big ? 0.16 : 0.10), t, 0.12);
    m.road.gain.setTargetAtTime(k * Math.min(0.22, v * 0.016), t, 0.12);
  }
  /** What flies: a jet far up, that is heard more behind than in front, and the beat of a rotor. */
  private air: { jet: GainNode; lp: BiquadFilterNode; rot: GainNode; pan: StereoPannerNode; stop: () => void } | null = null;
  jet(p: THREE.Vector3 | null, heli: THREE.Vector3 | null) {
    const a = this.ac;
    if (!a) return;
    if (!this.air) {
      if (!p && !heli) return;
      const s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true, playbackRate: 0.5 }), s2 = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true, playbackRate: 0.4 }), lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 300 }), jet = new GainNode(a, { gain: 0 }), rot = new GainNode(a, { gain: 0 }), chop = new GainNode(a, { gain: 0.35 }), beat = new OscillatorNode(a, { type: 'sine', frequency: 11.5 }), pan = new StereoPannerNode(a, { pan: 0 });
      s.connect(lp).connect(jet).connect(pan); beat.connect(new GainNode(a, { gain: 0.35 })).connect(chop.gain); s2.connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: 170 })).connect(chop).connect(rot).connect(this.dry); pan.connect(this.dry);
      s.start(); s2.start(); beat.start(); this.air = { jet, lp, rot, pan, stop: () => { s.stop(); s2.stop(); beat.stop(); pan.disconnect(); rot.disconnect(); } };
    }
    const m = this.air, t = a.currentTime, near = (v: THREE.Vector3 | null, r: number) => (v ? 1 / (1 + (this.ear.distanceToSquared(v)) / (r * r)) : 0), k = near(p, 210);
    m.jet.gain.setTargetAtTime(k * 0.26, t, 0.5); m.lp.frequency.setTargetAtTime(160 + 900 * k, t, 0.4); m.rot.gain.setTargetAtTime(near(heli, 60) * 0.5, t, 0.4);
    if (p) m.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, p.clone().sub(this.ear).normalize().dot(this.right))) * 0.7, t, 0.2);
    if (!p && !heli) { this.air = null; m.jet.gain.setTargetAtTime(0, t, 0.2); m.rot.gain.setTargetAtTime(0, t, 0.2); setTimeout(m.stop, 1200); }
  }
  engine(what: 'start' | 'run' | 'stop', rpm = 800, load = 0, speed = 0, slip = 0, p?: THREE.Vector3) {
    const a = this.ac;
    if (!a) return;
    if (what === 'stop') { const m = this.motor; if (m) { m.g.gain.setTargetAtTime(0, a.currentTime, 0.12); setTimeout(m.stop, 700); this.motor = null; } return; }
    if (!this.motor) {
      const g = new GainNode(a, { gain: 0 }), lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 500, Q: 1.1 }), sh = new WaveShaperNode(a, { curve: Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6)) });
      const o = [[1, 0.5, 'sawtooth'], [2.01, 0.28, 'square'], [0.5, 0.42, 'triangle']].map(([k, v, type]) => { const n = new OscillatorNode(a, { type: type as OscillatorType, frequency: 28 * (k as number) }); n.connect(new GainNode(a, { gain: v as number })).connect(sh); n.start(); return n; });
      sh.connect(lp).connect(g).connect(this.dry);
      const loop = (type: BiquadFilterType, f: number, q: number) => { const s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), v = new GainNode(a, { gain: 0 }); s.connect(new BiquadFilterNode(a, { type, frequency: f, Q: q })).connect(v).connect(this.dry); s.start(0, Math.random()); return { s, v }; };
      const road = loop('lowpass', 420, 0.6), tyre = loop('bandpass', 1050, 7);
      this.motor = { g, o, lp, road: road.v, tyre: tyre.v, stop: () => { for (const n of [...o, road.s, tyre.s]) n.stop(); g.disconnect(); road.v.disconnect(); tyre.v.disconnect(); } };
      // the starter turns it over
      const s = this.out(undefined, 1, 0.6);
      for (let i = 0; i < 5; i++) this.tone(s, 0.1 + i * 0.13, 0.11, 0.5, 62, 84, 'sawtooth');
      g.gain.setTargetAtTime(0.10, a.currentTime + 0.75, 0.1);
    }
    if (what === 'start') return;
    const m = this.motor, t = a.currentTime, f = rpm / 30;
    [1, 2.01, 0.5].forEach((k, i) => m.o[i].frequency.setTargetAtTime(f * k, t, 0.04));
    m.lp.frequency.setTargetAtTime(260 + rpm * 0.16 + load * 620, t, 0.06);
    m.g.gain.setTargetAtTime(0.075 + 0.075 * load, t, 0.08);
    m.road.gain.setTargetAtTime(Math.min(0.5, speed * 0.026), t, 0.1);
    m.tyre.gain.setTargetAtTime(slip * slip * 0.9, t, 0.05);
    if (p && this.song) { this.song = [p.x, p.y, p.z]; this.band?.at.copy(p); }
  }
  // ---- locks and papers
  key(n: number) { if (this.ac) { const o = this.out(undefined, 1, 0.5); this.tone(o, 0, 0.07, 0.32, 780 + n * 46, 780 + n * 46, 'square'); this.hiss(o, 0, 0.02, 0.4, 'highpass', 3000, 2400); } }
  unlock() { if (this.ac) { const o = this.out(undefined, 1, 0.9); this.tone(o, 0, 0.09, 0.3, 1250, 1250, 'square'); this.tone(o, 0.12, 0.16, 0.3, 1680, 1680, 'square'); this.hiss(o, 0.34, 0.07, 1, 'bandpass', 1500, 700, 2); this.tone(o, 0.34, 0.16, 0.6, 150, 70); this.hiss(o, 0.55, 0.12, 0.7, 'bandpass', 700, 380, 2); this.tone(o, 0.55, 0.25, 0.5, 95, 55); } }
  refuse() { if (this.ac) { const o = this.out(undefined, 1, 0.7); for (const t of [0, 0.2]) this.tone(o, t, 0.15, 0.4, 165, 150, 'sawtooth'); } }
  siren(p: THREE.Vector3, k = 1) { if (this.ac) { const o = this.out(p, 14, 0.55 * k); for (let i = 0; i < 6; i++) this.tone(o, i * 0.4, 0.36, 0.5, i % 2 ? 920 : 1240, i % 2 ? 900 : 1260, 'square'); } }
  pencil() { if (this.ac) { const o = this.out(undefined, 1, 0.35); for (let i = 0; i < 5; i++) this.hiss(o, i * 0.11 + Math.random() * 0.03, 0.08, 0.5, 'bandpass', 3600 + Math.random() * 900, 2900, 1.4); } }
  horn(p: THREE.Vector3, big: boolean) { if (this.ac) { const o = this.out(p, big ? 16 : 9, big ? 1.5 : 1.1); for (const f of big ? [185, 233, 277] : [392, 494]) this.tone(o, 0, big ? 1.1 : 0.42, 0.34, f, f, 'square'); } }
  /** Knuckles on a door, three times. */
  knock(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 5, 1.4); for (const t of [0, 0.19, 0.38]) { this.tone(o, t, 0.07, 0.6, 210, 120, 'sine'); this.hiss(o, t, 0.035, 0.7, 'bandpass', 900, 500, 1.2); } } }
  /** One round of a car that thinks it is being stolen. */
  alarm(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 12, 0.6); for (let i = 0; i < 4; i++) { this.tone(o, i * 0.44, 0.2, 0.22, 620, 1250, 'square'); this.tone(o, i * 0.44 + 0.21, 0.2, 0.22, 1250, 620, 'square'); } } }
  moo(p: THREE.Vector3) { this.voiceOf('bois', p, 30); }
  /** Steel wheels over a joint. */
  clack(p: THREE.Vector3, g = 1) { if (!this.ac) return; const o = this.out(p, 14, g); for (const t of [0, 0.13]) { this.hiss(o, t, 0.05, 1.3, 'bandpass', 900, 500, 1.4); this.tone(o, t, 0.16, 0.55, 210, 150, 'triangle'); } this.hiss(o, 0, 0.5, 0.22, 'lowpass', 420, 260, 0.6); }
  zap(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 9, 1.6); for (let i = 0; i < 9; i++) this.hiss(o, i * 0.05 + Math.random() * 0.03, 0.04, 1.5, 'bandpass', 2600 + Math.random() * 3000, 1200, 2); this.tone(o, 0, 0.55, 0.7, 101, 96, 'sawtooth'); } }

  // ---- what a place sounds like: things that never stop, each louder the closer one is
  private around: { kind: string; at: THREE.Vector3; r: number; g: GainNode; lp: BiquadFilterNode; pan: StereoPannerNode; stop: () => void; on: boolean; beat?: number; next?: number }[] = [];
  private wild = { on: false, t: 0, gain: null as GainNode | null, stop: () => {} };
  sources(list: { kind: string; at: [number, number, number]; r: number }[], wild: boolean) {
    for (const s of this.around) s.stop();
    this.around.length = 0;
    this.wild.stop();
    this.wild = { on: wild, t: 1, gain: null, stop: () => {} };
    this.pending = list;
    if (this.ac) this.build();
  }
  private pending: { kind: string; at: [number, number, number]; r: number }[] | null = null;
  private build() {
    const a = this.ac!, list = this.pending;
    if (!list) return;
    this.pending = null;
    const loop = (to: AudioNode, type: BiquadFilterType, f: number, q: number, gain: number) => { const s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), b = new BiquadFilterNode(a, { type, frequency: f, Q: q }), g = new GainNode(a, { gain }); s.connect(b).connect(g).connect(to); s.start(0, Math.random() * 2); return { s, g, b }; };
    const osc = (to: AudioNode, type: OscillatorType, f: number, gain: number) => { const o = new OscillatorNode(a, { type, frequency: f }), g = new GainNode(a, { gain }); o.connect(g).connect(to); o.start(); return { s: o, g }; };
    for (const d of list) {
      const g = new GainNode(a, { gain: 0 }), lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 9000 }), pan = new StereoPannerNode(a), run: AudioScheduledSourceNode[] = [];
      g.connect(lp).connect(pan).connect(this.dry);
      if (d.kind === 'rio') { run.push(loop(g, 'bandpass', 620, 0.5, 0.55).s, loop(g, 'bandpass', 1900, 0.7, 0.20).s); }
      else if (d.kind === 'mar') { const w = loop(g, 'lowpass', 900, 0.4, 0.5), l = osc(w.g.gain as unknown as AudioNode, 'sine', 0.11, 0.32); run.push(w.s, l.s, loop(g, 'bandpass', 3200, 0.5, 0.05).s); }
      else if (d.kind === 'gerador') { run.push(osc(g, 'sawtooth', 47, 0.30).s, osc(g, 'square', 94.5, 0.07).s, loop(g, 'bandpass', 380, 1.2, 0.30).s); }
      else if (d.kind === 'serra') { const o1 = osc(g, 'sawtooth', 236, 0.10), o2 = osc(g, 'sawtooth', 473, 0.07), n = loop(g, 'bandpass', 3400, 0.9, 0.5), v = osc(n.b.frequency as unknown as AudioNode, 'triangle', 0.23, 1300); osc(o1.s.frequency as unknown as AudioNode, 'triangle', 0.23, 26); run.push(o1.s, o2.s, n.s, v.s); }
      else if (d.kind === 'vento') { const w = loop(g, 'bandpass', 420, 0.7, 0.34), l = osc(w.g.gain as unknown as AudioNode, 'sine', 0.13, 0.20), h = loop(g, 'bandpass', 1500, 1.6, 0.07), k = osc(h.b.frequency as unknown as AudioNode, 'sine', 0.21, 420); run.push(w.s, l.s, h.s, k.s); }
      else if (d.kind === 'agua') run.push(loop(g, 'bandpass', 2600, 0.6, 0.20).s, loop(g, 'bandpass', 820, 0.8, 0.16).s);
      else if (d.kind === 'grilos') { const n = osc(g, 'sine', 4300, 0.05), m = osc(n.g.gain as unknown as AudioNode, 'square', 19, 0.045); run.push(n.s, m.s); }
      else if (d.kind === 'gente') { const w = loop(g, 'bandpass', 520, 1.1, 0.34), l = osc(w.g.gain as unknown as AudioNode, 'sine', 0.37, 0.14), q = loop(g, 'bandpass', 1350, 1.6, 0.10), m = osc(q.g.gain as unknown as AudioNode, 'sine', 0.83, 0.07); run.push(w.s, l.s, q.s, m.s); }
      else if (d.kind === 'projetor') { const w = loop(g, 'bandpass', 2300, 1.1, 0.10), l = osc(w.g.gain as unknown as AudioNode, 'square', 24, 0.10); run.push(w.s, l.s, osc(g, 'triangle', 48, 0.05).s); }
      else if (d.kind === 'chuva') run.push(loop(g, 'bandpass', 2100, 0.35, 0.40).s);
      else if (d.kind === 'fogo') run.push(loop(g, 'lowpass', 340, 0.5, 0.30).s, loop(g, 'highpass', 4200, 0.5, 0.03).s);
      this.around.push({ kind: d.kind, at: new THREE.Vector3(...d.at), r: d.r, g, lp, pan, on: true, stop: () => { for (const s of run) try { s.stop(); } catch { /* never started */ } g.disconnect(); } });
    }
    if (this.wild.on) {
      // insects: two bands that swell and fade against each other
      const g = new GainNode(a, { gain: 0.05 }), n1 = loop(g, 'bandpass', 4700, 9, 0.9), n2 = loop(g, 'bandpass', 6100, 14, 0.7), m1 = osc(n1.g.gain as unknown as AudioNode, 'sine', 17, 0.55), m2 = osc(n2.g.gain as unknown as AudioNode, 'sine', 0.17, 0.5);
      g.connect(this.dry);
      this.wild.gain = g;
      this.wild.stop = () => { for (const s of [n1.s, n2.s, m1.s, m2.s]) s.stop(); g.disconnect(); };
    }
  }
  /** Animals and ships that are heard only now and then. */
  private voiceOf(kind: string, at: THREE.Vector3, r: number) {
    if (kind === 'galo') { const o = this.out(at, r * 0.7, 0.55); for (const [t, l, a, b] of [[0, 0.13, 620, 760], [0.20, 0.13, 760, 820], [0.38, 0.62, 860, 640], [1.02, 0.34, 640, 470]]) { this.tone(o, t, l, 0.5, a, b, 'sawtooth'); this.hiss(o, t, l, 0.16, 'bandpass', a * 2.6, b * 2.4, 5); } }
    else if (kind === 'bois') { const o = this.out(at, r * 0.6, 0.7), f = 104 + Math.random() * 30; this.tone(o, 0, 1.5, 0.6, f * 0.86, f, 'sawtooth'); this.hiss(o, 0, 1.4, 0.24, 'lowpass', 420, 300, 2); }
    else if (kind === 'gaivotas') { const o = this.out(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 40, 12, (Math.random() - 0.5) * 20)), r * 0.7, 0.4); for (let i = 0; i < 4 + Math.random() * 4; i++) this.tone(o, i * 0.24, 0.17, 0.4, 1350, 880, 'sawtooth'); }
    else if (kind === 'relogio') { const o = this.out(at, r * 0.7, 0.5); this.click_(o, 0, 2300); this.tone(o, 0, 0.05, 0.10, 900, 700, 'triangle'); }
    else if (kind === 'navio') { const o = this.out(at, r, 0.8); for (const f of [98, 147.5, 196]) this.tone(o, 0, 2.6, 0.34, f, f * 0.995, 'sawtooth'); this.hiss(o, 0, 2.6, 0.12, 'lowpass', 500, 380); }
  }
  /** Stops or starts one kind, such as the saw when the power goes. */
  toggle(kind: string, on: boolean) { for (const s of this.around) if (s.kind === kind) s.on = on; }
  /** How much noise around p covers other sounds, 0..1. */
  mask(p: THREE.Vector3) { let k = 0; for (const s of this.around) if (s.on && s.kind !== 'rio') k = Math.max(k, 1 - s.at.distanceTo(p) / (s.r * 0.8)); return Math.max(0, k); }
  /** Called every frame: sets the loudness of the surroundings, and lets a bird call now and then. */
  live(dt: number, wall: (p: THREE.Vector3) => boolean) {
    if (!this.ac) return;
    if (this.song) this.play(wall(new THREE.Vector3(...this.song)));
    if (this.pending) this.build();
    const t = this.ac.currentTime;
    for (const s of this.around) {
      const d = s.at.clone().sub(this.ear), l = d.length(), k = s.on ? Math.max(0, 1 - l / s.r) : 0;
      s.g.gain.setTargetAtTime(k * k * 0.75, t, 0.12);
      if (k > 0) { s.pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, d.dot(this.right) / (l + 1.5))), t, 0.08); s.lp.frequency.setTargetAtTime((wall(s.at) ? 700 : 9000) * (0.35 + 0.65 * k), t, 0.15); }
      if (k > 0.05 && (s.next = (s.next ?? (s.kind === 'relogio' ? 0.4 : 2 + Math.random() * 9)) - dt) < 0) { s.next = s.kind === 'relogio' ? 1 : 14 + Math.random() * 26; this.voiceOf(s.kind, s.at, s.r); }
      if (s.kind === 'fogo' && k > 0.2 && Math.random() < dt * 7) this.hiss(s.g, 0, 0.02, 1.4, 'bandpass', 1500 + Math.random() * 3000, 900, 2);
    }
    if (!this.wild.on || (this.wild.t -= dt) > 0) return;
    this.wild.t = 0.7 + Math.random() * 3.4;
    const p = this.ear.clone().add(new THREE.Vector3((Math.random() - 0.5) * 50, 6 + Math.random() * 14, (Math.random() - 0.5) * 50)), o = this.out(p, 9, 0.35 + Math.random() * 0.3), kind = Math.random();
    if (kind < 0.35) { const f = 1900 + Math.random() * 1700, n = 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) this.tone(o, i * 0.13, 0.09, 0.30, f * (1 + 0.06 * i), f * (0.82 + 0.06 * i)); }
    else if (kind < 0.6) { const f = 760 + Math.random() * 420; for (let i = 0; i < 4; i++) this.tone(o, i * 0.36, 0.26, 0.34, f, f * 0.86); } // a dove far off
    else if (kind < 0.8) { const f = 3200 + Math.random() * 1500; for (let i = 0; i < 12; i++) this.tone(o, i * 0.045, 0.03, 0.18, f, f * 1.12); }
    else if (kind < 0.92) { const f = 1100 + Math.random() * 300; this.tone(o, 0, 0.55, 0.30, f, f * 1.9); this.tone(o, 0.62, 0.50, 0.26, f * 1.9, f * 1.05); }
    else for (let i = 0; i < 6; i++) this.tone(o, i * 0.24, 0.16, 0.24, 330 + i * 46, 250 + i * 40, 'triangle'); // monkeys
  }

  pin() { if (this.ac) { const o = this.out(undefined, 1, 0.5); this.tone(o, 0, 0.05, 0.4, 3300, 2700, 'triangle'); this.hiss(o, 0.05, 0.05, 0.5, 'bandpass', 3600, 2400, 5); } }
  pop(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 6, 1.6); this.hiss(o, 0, 0.09, 1.4, 'bandpass', 1400, 500, 0.8); this.hiss(o, 0.05, 3.5, 0.5, 'highpass', 2400, 3600); } }
  bang(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 12, 2.2); this.hiss(o, 0, 0.12, 2, 'highpass', 900, 3000); this.tone(o, 0, 0.12, 1.2, 240, 70); } }
  bounce(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 3, 0.7); this.tone(o, 0, 0.06, 0.5, 1250 + Math.random() * 300, 900, 'triangle'); this.hiss(o, 0, 0.05, 0.4, 'bandpass', 1900, 900, 3); } }
  rack() { this.click(0.02, 1700, 0.8); this.click(0.20, 2300, 0.8); }
  crack(p: THREE.Vector3) { if (this.ac) this.hiss(this.out(p, 2, 0.9), 0, 0.03, 1, 'highpass', 3800, 5200); }
  impact(p: THREE.Vector3, metal: boolean) {
    if (!this.ac) return;
    const o = this.out(p, 3, 0.7);
    this.hiss(o, 0, 0.07, 0.8, 'bandpass', metal ? 3200 : 1300, 500);
    if (metal) this.tone(o, 0, 0.35, 0.16, 1900 + Math.random() * 1500, 1500, 'triangle');
  }
  flesh(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 4, 0.9); this.hiss(o, 0, 0.08, 1, 'lowpass', 900, 200); this.tone(o, 0, 0.07, 0.5, 120, 60); } }
  thud(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 4, 0.9); this.hiss(o, 0, 0.2, 0.9, 'lowpass', 500, 90); this.hiss(o, 0.16, 0.16, 0.5, 'lowpass', 700, 120); this.hiss(o, 0.3, 0.05, 0.3, 'bandpass', 2600, 1400, 3); } }
  step(p?: THREE.Vector3, loud = 1) {
    if (!this.ac || (p && p.distanceTo(this.ear) > 20)) return;
    this.again('passo', 6, 0.14, (o) => {
      this.hiss(o, 0, 0.07, 0.7, 'lowpass', 750 + Math.random() * 250, 140);
      this.hiss(o, 0.045, 0.06, 0.20, 'bandpass', 2400, 1300);
      this.hiss(o, 0.01, 0.10, 0.10, 'highpass', 4200, 3200); // gear rattle
    }, () => this.out(p, 2.4, (p ? 0.8 : 0.34) * loud));
  }
  private baked = new Map<string, AudioBuffer[]>();
  /** What is heard over and over is put together only a few times, and then played like a recording: a crowd on its feet would keep a small computer busy otherwise. */
  private again(name: string, n: number, dur: number, make: (o: AudioNode) => void, to: () => AudioNode) {
    const a = this.ac!, had = this.baked.get(name);
    if (had?.length) { const s = new AudioBufferSourceNode(a, { buffer: had[Math.floor(Math.random() * had.length)] }); s.connect(to()); s.start(); return; }
    if (had) return;
    const list: AudioBuffer[] = [];
    this.baked.set(name, list);
    for (let i = 0; i < n; i++) {
      const off = new OfflineAudioContext(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
      this.ac = off as unknown as AudioContext;
      try { make(off.destination); } finally { this.ac = a; }
      void off.startRendering().then((b) => { list.push(b); }).catch(() => undefined);
    }
  }
  shell(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 1.6, 0.18); for (let i = 0; i < 3; i++) this.tone(o, i * 0.07, 0.08, 0.5 / (i + 1), 4600 + Math.random() * 900, 4300); } }
  dry_() { if (this.ac) this.hiss(this.out(undefined, 1, 0.5), 0, 0.03, 0.8, 'bandpass', 2800, 2000, 4); }
  click(at: number, f = 2200, g = 0.5) { if (this.ac) { const o = this.out(undefined, 1, g); this.hiss(o, at, 0.05, 0.9, 'bandpass', f, f * 0.6, 3); this.tone(o, at, 0.03, 0.4, 260, 120); } }
  /** Open, six empty ones out, six new ones in, shut. */
  drum(T: number) { this.click(0.08 * T, 2200, 0.8); this.click(0.20 * T, 1200, 0.6); for (let i = 0; i < 3; i++) this.click((0.29 + i * 0.03) * T, 3300 + i * 400, 0.35); this.click(0.62 * T, 1500, 0.7); this.click(0.66 * T, 2100, 0.6); this.click(0.90 * T, 1700, 0.95); this.click(0.94 * T, 2700, 0.6); }
  reload(k = 1) { this.click(0.35 * k, 1900); this.click(1.25 * k, 1500, 0.7); this.click(1.95 * k, 2600, 0.7); this.click(2.05 * k, 1700, 0.6); }
  breath(hold: boolean) { if (this.ac) this.hiss(this.out(undefined, 1, 0.35), 0, hold ? 0.45 : 0.7, 0.4, 'bandpass', hold ? 900 : 1500, hold ? 1900 : 600, 0.9); }
  /** One breath in or out. `k`: how hard it goes, `s`: how long until the next one, `hurt`: how much it hurts. */
  pant(inward: boolean, k: number, s: number, hurt: number) {
    if (!this.ac) return;
    const a = this.ac, t = a.currentTime + 0.01, dur = Math.min(s * 0.92, inward ? 0.95 : 1.15), src = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), top = 0.03 + 0.15 * k ** 1.3, g = new GainNode(a, { gain: 0 }), f0 = inward ? 1150 + 500 * k : 620 + 160 * k;
    // a throat and a mouth: two soft peaks that move while the air passes
    const throat = new BiquadFilterNode(a, { type: 'bandpass', Q: inward ? 1.5 : 1.1, frequency: f0 * 0.8 }), mouth = new BiquadFilterNode(a, { type: 'bandpass', Q: 1.8, frequency: f0 * 2.1 }), m = new GainNode(a, { gain: inward ? 0.55 : 0.32 }), soft = new BiquadFilterNode(a, { type: 'lowpass', frequency: inward ? 4200 : 3000 });
    throat.frequency.setValueAtTime(f0 * (inward ? 0.78 : 1.05), t); throat.frequency.linearRampToValueAtTime(f0 * (inward ? 1.12 : 0.72), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top * (inward ? 0.8 : 1), t + dur * (inward ? 0.55 : 0.22)); g.gain.linearRampToValueAtTime(top * 0.5, t + dur * 0.68); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(throat).connect(soft); src.connect(mouth).connect(m).connect(soft); soft.connect(g).connect(this.out(undefined, 1, 0.9));
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
    // what is left of the voice in it
    if (!inward && (k > 0.7 || hurt > 0.3)) { const o = new OscillatorNode(a, { type: 'sawtooth', frequency: 104 }), q = new BiquadFilterNode(a, { type: 'bandpass', frequency: 560, Q: 2.2 }), v = new GainNode(a, { gain: 0 }); o.frequency.setValueAtTime(112 + hurt * 22, t); o.frequency.linearRampToValueAtTime(88, t + dur * 0.7); v.gain.linearRampToValueAtTime(0.012 + 0.05 * hurt, t + dur * 0.16); v.gain.linearRampToValueAtTime(0, t + dur * 0.62); o.connect(q).connect(v).connect(this.out(undefined, 1, 0.9)); o.start(t); o.stop(t + dur); }
  }
  /** His heart, when there is little blood left for it to move. */
  heart(k: number) { if (this.ac) { const o = this.out(undefined, 1, 0.35 + 0.5 * k); this.tone(o, 0, 0.13, 0.9, 62, 40); this.tone(o, 0.24, 0.12, 0.6, 54, 36); } }
  /** A fist through the air, and where it lands. */
  swing(hard: boolean) { if (this.ac) { const o = this.out(undefined, 1, hard ? 0.5 : 0.34); this.hiss(o, 0, hard ? 0.18 : 0.12, 0.7, 'bandpass', 520, hard ? 1500 : 1900, 1.2); } }
  punch(p: THREE.Vector3, hard: boolean) { if (this.ac) { const o = this.out(p, 6, hard ? 1.5 : 1.0); this.hiss(o, 0, 0.07, 1.5, 'lowpass', 1500, 240); this.tone(o, 0, 0.13, 0.9, 150, 62, 'sine'); this.hiss(o, 0.012, 0.03, 0.8, 'bandpass', 2300, 1500, 1.1); if (hard) this.tone(o, 0.01, 0.2, 0.7, 96, 44, 'sine'); } }
  hit() { if (this.ac) { const o = this.out(undefined, 1, 1.2); this.hiss(o, 0, 0.12, 1.2, 'lowpass', 800, 120); this.tone(o, 0, 0.6, 0.05, 3900, 3700); } }
  radio(p: THREE.Vector3, hot: boolean) {
    if (!this.ac) return;
    const o = this.out(p, 4, 0.55);
    this.hiss(o, 0, 0.05, 0.6, 'bandpass', 2300, 2300, 2);
    const n = hot ? 7 : 4;
    // clipped speech-like bursts through a radio
    for (let i = 0; i < n; i++) { const f = (hot ? 210 : 140) * (0.85 + Math.random() * 0.4); this.tone(o, 0.07 + i * 0.105, 0.09, 0.22, f, f * 0.82, 'sawtooth'); this.hiss(o, 0.07 + i * 0.105, 0.08, 0.35, 'bandpass', 700 + Math.random() * 1500, 900, 5); }
    this.hiss(o, 0.1 + n * 0.105, 0.09, 0.5, 'bandpass', 2600, 2000, 2);
  }
  /** Loads a file with many lines in it, one packed after the other. Only what is said is ever unpacked. */
  async reel(name: string, url: string, at: Reel['at'], still: () => boolean = () => true) {
    if (this.reels.has(name)) return;
    // some have their words in this language already, and no sound yet
    const data = Object.values(at).some((q) => q[1]) ? await (await fetch(url)).arrayBuffer() : new ArrayBuffer(0);
    // somebody may have chosen another language in the meantime, and the two are never mixed
    if (still()) this.reels.set(name, { data, at });
  }
  /** For the stories: the way out past the small microphone. */
  get desk() { return this.ac ? { ac: this.ac, out: this.master } : null; }
  /** A recorded line as it lies in the file. */
  clip(who: string, text: string) {
    for (const r of this.reels.values()) { const q = r.at[`${who}|${text}`]; if (q?.[1]) return { data: r.data.slice(q[0], q[0] + q[1]), secs: q[2], words: q[3] ?? '' }; }
    return null;
  }
  /** Forgets all recordings. */
  hush() { this.cut(); this.reels.clear(); this.ready.clear(); }
  /** The one voice that is listened to. There is never a second one: whoever begins to speak takes the word from whoever had it. */
  private speech: { src: AudioBufferSourceNode; g: GainNode; far?: GainNode; pan?: StereoPannerNode; from?: () => THREE.Vector3; loud: number } | null = null;
  private word = 0;
  /** Is somebody being listened to at this moment? */
  get speaking() { return !!this.speech; }
  /** Whoever speaks falls silent, as one does who is interrupted: at once, but not with a crack. */
  cut(over = 0.09) {
    this.word++;
    const v = this.speech, a = this.ac;
    this.speech = null;
    if (!v || !a) return;
    const t = a.currentTime;
    v.g.gain.setValueAtTime(1, t); v.g.gain.linearRampToValueAtTime(0, t + over);
    try { v.src.stop(t + over + 0.02); } catch { /* it had ended */ }
    this.bed.gain.setTargetAtTime(1, t + over, 0.3);
  }
  /** A telephone that wants to be answered. */
  phone(k = 1) { if (!this.ac) return; const o = this.out(undefined, 1, 0.55 * k); for (const b of [0, 0.95]) for (let i = 0; i < 3; i++) for (const [k, f] of [[0, 1318], [0.075, 1568], [0.15, 1976]]) this.tone(o, b + i * 0.24 + k, 0.09, 0.30, f, f, 'triangle'); for (const b of [0, 0.95]) this.tone(o, b, 0.62, 0.22, 74, 72, 'sawtooth'); }
  /** It rings at the other end. */
  dial() { if (this.ac) this.tone(this.out(undefined, 1, 0.16), 0, 1.0, 0.5, 425, 425, 'sine'); }
  /** The sliding door of a taxi: it runs along its rail and bangs. */
  slide(p: THREE.Vector3, opens: boolean) { if (!this.ac) return; const o = this.out(p, 4.5, 0.9); this.hiss(o, 0, 0.5, 0.45, 'bandpass', opens ? 700 : 950, opens ? 1000 : 600, 1.4); this.hiss(o, 0.50, 0.09, opens ? 0.7 : 1.5, 'lowpass', 900, 200); this.tone(o, 0.50, 0.14, opens ? 0.35 : 0.9, 130, 62, 'triangle'); }
  /** Who says these words, when they are somebody's: a note that is said as a whole, or what stands in it between « and ». */
  spoken(note: string): { who: string; text: string; whole: boolean } | null {
    for (const [n, r] of this.reels) if (n.startsWith('conversa')) for (const key in r.at) {
      const i = key.indexOf('|'), text = key.slice(i + 1), whole = note === text;
      if (r.at[key][1] && (whole || note.includes(`«${text}»`))) return { who: key.slice(0, i), text, whole };
    }
    return null;
  }
  /** The words of a line in the language in which it is heard. */
  said(who: string[], text: string) {
    for (const r of this.reels.values()) for (const w of who) { const q = r.at[`${w}|${text}`]; if (q) return q[3] ?? text; }
    return text;
  }
  /** Listens to whoever speaks in the room, so that the lips can follow. */
  private near: AnalyserNode | null = null;
  private wave = new Float32Array(256);
  /** How loud that voice is at this moment, 0 to 1. */
  murmur() {
    if (!this.near) return 0;
    this.near.getFloatTimeDomainData(this.wave);
    let s = 0;
    for (const v of this.wave) s += v * v;
    return Math.min(1, Math.sqrt(s / this.wave.length) * 5);
  }
  /** Lines that were heard lately. */
  private ready = new Map<string, AudioBuffer>();
  /**
   * Plays a recorded line and returns how long it is, or 0 when there is none, and its words in the language that is spoken. Whoever says it is looked for by name first,
   * then by voice. In the room it comes from the speaker's mouth; over the headset it sits in the ear. `aside`: said in the street or under one's breath, and nobody falls silent for it.
   */
  line(who: string[], text: string, o: { p?: THREE.Vector3; /** Where he is while he goes on speaking. */ from?: () => THREE.Vector3; wall?: boolean; radio?: boolean; gain?: number; aside?: boolean } = {}): [number, string] {
    if (!o.aside) this.cut();
    const turn = this.word;
    for (const r of this.reels.values()) for (const w of who) {
      const key = `${w}|${text}`, q = r.at[key];
      if (!q) continue;
      const a = this.ac, is: [number, string] = [q[2], q[3] ?? text];
      if (!a || !q[1]) return is;
      const play = (buffer: AudioBuffer) => {
        // somebody else has begun in the meantime
        if (!o.aside && turn !== this.word) return;
        const src = new AudioBufferSourceNode(a, { buffer }), g = new GainNode(a, { gain: 1 }), k = o.gain ?? 1;
        src.connect(g);
        if (o.aside) { g.connect(o.radio ? this.out(undefined, 1, k * 0.95) : this.out(o.p, 3.4, k * 1.35, o.wall)); src.start(); return; }
        const v = (this.speech = { src, g, loud: k * 1.35 } as NonNullable<Sound['speech']>), wet = new GainNode(a, { gain: o.radio ? 0.12 : 0.55 });
        if (o.radio) { const near = new GainNode(a, { gain: k * 0.95 }); g.connect(near).connect(this.vox); near.connect(wet).connect(this.wet); }
        else {
          const l = o.p ? o.p.distanceTo(this.ear) : 1;
          v.far = new GainNode(a, { gain: (v.loud * 3.4) / (3.4 + Math.max(0, l - 1)) }); v.pan = new StereoPannerNode(a); v.from = o.from ?? (o.p ? () => o.p!.clone() : undefined);
          const dull = new BiquadFilterNode(a, { type: 'lowpass', frequency: o.wall ? 900 : l > 12 ? 3500 : 12000 });
          g.connect(dull).connect(v.far).connect(v.pan).connect(this.vox); v.pan.connect(wet).connect(this.wet);
          g.connect((this.near ??= new AnalyserNode(a, { fftSize: 256 })));
        }
        src.onended = () => { if (this.speech !== v) return; this.speech = null; this.bed.gain.setTargetAtTime(1, a.currentTime, 0.35); };
        this.bed.gain.setTargetAtTime(0.5, a.currentTime, 0.10);
        src.start();
      }, had = this.ready.get(key);
      if (had) play(had);
      else void a.decodeAudioData(r.data.slice(q[0], q[0] + q[1])).then((b) => { this.ready.set(key, b); if (this.ready.size > 24) this.ready.delete(this.ready.keys().next().value!); play(b); }).catch(() => undefined);
      return is;
    }
    return [0, this.said(who, text)];
  }

  /** Cloth, a boot scraping and no air. */
  choke() { if (this.ac) { const o = this.out(undefined, 1, 0.8); for (let i = 0; i < 6; i++) this.hiss(o, i * 0.27 + Math.random() * 0.1, 0.22, 0.35, 'bandpass', 900 + Math.random() * 700, 400, 1.2); this.hiss(o, 0.2, 0.5, 0.16, 'bandpass', 1700, 900, 6); this.hiss(o, 0.95, 0.6, 0.12, 'bandpass', 1500, 700, 6); } }
  cough(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 4, 0.9); for (let i = 0; i < 3; i++) { this.hiss(o, i * 0.34, 0.16, 0.8, 'bandpass', 1100, 420, 1); this.tone(o, i * 0.34, 0.12, 0.25, 190, 95, 'sawtooth'); } } }
  /** The end of a stick on the ground. */
  tap(p?: THREE.Vector3) { if (this.ac) { const o = this.out(p, 9, 0.16); this.hiss(o, 0, 0.05, 0.5, 'bandpass', 900, 500, 1.4); this.tone(o, 0, 0.06, 0.5, 210, 130, 'sine'); } }
  rustle() { if (this.ac) { const o = this.out(undefined, 1, 0.5); for (let i = 0; i < 4; i++) this.hiss(o, i * 0.13, 0.16, 0.4, 'highpass', 2600, 1700); } }
  scrape() { if (this.ac) this.hiss(this.out(undefined, 1, 0.3), 0, 0.35, 0.6, 'lowpass', 620, 260); }
  locker() { if (this.ac) { const o = this.out(undefined, 1, 0.9); this.hiss(o, 0, 0.12, 0.8, 'bandpass', 900, 500, 2); this.tone(o, 0, 0.3, 0.2, 310, 240, 'triangle'); this.hiss(o, 0.42, 0.14, 0.9, 'bandpass', 700, 300, 2); this.tone(o, 0.42, 0.35, 0.25, 220, 170, 'triangle'); } }
  power(on: boolean) { if (this.ac) { const o = this.out(undefined, 1, 1.1); this.hiss(o, 0, 0.05, 1, 'bandpass', 1500, 700, 2); this.tone(o, 0, on ? 0.5 : 1.3, 0.5, on ? 48 : 110, on ? 98 : 30, 'sawtooth'); this.tone(o, 0.02, 0.2, 0.6, 70, 40); } this.ambient({ power: on }); }
  crash(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 9, 2); this.hiss(o, 0, 0.5, 1.6, 'lowpass', 2600, 120); this.tone(o, 0, 0.5, 1.3, 90, 30); for (let i = 0; i < 6; i++) this.hiss(o, 0.05 + i * 0.09 * Math.random() * 2, 0.12, 0.6, 'bandpass', 900 + Math.random() * 2200, 500, 2); } }
  splash(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 7, 1.4); this.hiss(o, 0, 0.7, 1.2, 'bandpass', 900, 350, 0.6); this.hiss(o, 0.12, 0.9, 0.5, 'highpass', 2600, 1500); } }
  /** The handler on the radio: a tone, then a hiss of words. */
  handler(words: number) {
    if (!this.ac) return;
    const o = this.out(undefined, 1, 0.42);
    this.tone(o, 0, 0.05, 0.35, 1320, 1320, 'square');
    for (let i = 0; i < words; i++) { const f = 96 * (0.9 + Math.random() * 0.25), at = 0.12 + i * 0.16; this.tone(o, at, 0.13, 0.20, f, f * 0.9, 'square'); this.hiss(o, at, 0.12, 0.26, 'bandpass', 600 + Math.random() * 1500, 900, 6); }
    this.hiss(o, 0.14 + words * 0.16, 0.08, 0.5, 'bandpass', 2600, 2000, 2);
  }
  /** Something is done: two notes for a task, a rising figure for a whole part, and a longer one with drums for the mission. */
  feat(size: 0 | 1 | 2) {
    if (!this.ac) return;
    const o = this.out(undefined, 1, size ? 0.62 : 0.42), bell = (at: number, f: number, d: number, g: number) => { this.tone(o, at, d, g, f, f, 'triangle'); this.tone(o, at, d * 0.7, g * 0.35, f * 2, f * 2, 'sine'); this.tone(o, at, d * 0.35, g * 0.14, f * 3.01, f * 3, 'sine'); };
    if (!size) { bell(0, 784, 0.22, 0.42); bell(0.11, 1175, 0.55, 0.42); return; }
    const up = size > 1 ? [392, 523.3, 659.3, 784, 1046.5] : [523.3, 659.3, 784], gap = 0.13, end = up.length * gap;
    up.forEach((f, i) => bell(i * gap, f, 0.34, 0.40));
    for (const f of size > 1 ? [523.3, 659.3, 784, 1046.5, 1318.5] : [523.3, 784, 1046.5]) bell(end + 0.05, f, size > 1 ? 2.4 : 1.5, 0.30);
    // a skin drum under the last chord
    for (const [at, g] of size > 1 ? [[0, 0.7], [gap * 2, 0.5], [end + 0.05, 1.1], [end + 0.42, 0.5], [end + 0.62, 0.8]] : [[end + 0.05, 0.9]]) { this.tone(o, at, 0.26, g, 150, 62); this.hiss(o, at, 0.05, g * 0.35, 'bandpass', 900, 400, 1); }
  }
  tick() { if (this.ac) this.tone(this.out(undefined, 1, 0.3), 0, 0.05, 0.5, 2100, 2100, 'square'); }
  /** Coins and notes, taken or given. */
  coins(got: boolean) { if (this.ac) { const o = this.out(undefined, 1, 0.5); for (let i = 0; i < 5; i++) { const t = i * 0.055 + Math.random() * 0.02; this.tone(o, t, 0.09, 0.22, 3100 + Math.random() * 1900 + (got ? i * 160 : -i * 160), 2900 + Math.random() * 1500, 'triangle'); } this.hiss(o, 0.05, 0.2, 0.35, 'highpass', 4200, 2600); } }
  /** A window goes to pieces, and the pieces reach the floor. */
  pane(p: THREE.Vector3) {
    if (!this.ac) return;
    const o = this.out(p, 9, 1.1);
    this.hiss(o, 0, 0.05, 1.1, 'bandpass', 1900, 1200, 1.2); this.hiss(o, 0.01, 0.34, 0.9, 'highpass', 4200, 7000, 0.7);
    for (let i = 0; i < 16; i++) { const t = 0.03 + Math.random() ** 1.6 * 1.1, f = 2300 + Math.random() * 5200; this.tone(o, t, 0.05 + Math.random() * 0.12, 0.10 + 0.16 * Math.random(), f, f * 0.985, 'sine'); }
    for (let i = 0; i < 5; i++) this.hiss(o, 0.32 + Math.random() * 0.5, 0.05, 0.35, 'highpass', 5200, 6500, 1);
  }
  glass() { if (this.ac) { const o = this.out(undefined, 1, 0.4); this.tone(o, 0, 0.16, 0.3, 2350, 2300, 'sine'); this.tone(o, 0.02, 0.10, 0.2, 3910, 3850, 'sine'); this.hiss(o, 0, 0.03, 0.5, 'highpass', 5000, 3000); } }
  /** Glasses on the floor. */
  shatter() { if (this.ac) { const o = this.out(undefined, 1, 0.8); this.hiss(o, 0, 0.09, 1.1, 'highpass', 3600, 2200); this.tone(o, 0, 0.05, 0.3, 240, 120); for (let i = 0; i < 9; i++) { const t = 0.02 + i * 0.045 + Math.random() * 0.03, f = 2600 + Math.random() * 3600; this.tone(o, t, 0.10, 0.16, f, f * 0.97, 'sine'); this.hiss(o, t, 0.03, 0.35, 'highpass', 5200, 3600); } } }
  /** Wood against wood, and a breath. */
  lift() { if (this.ac) { const o = this.out(undefined, 1, 0.6); this.hiss(o, 0, 0.07, 0.8, 'lowpass', 900, 300); this.tone(o, 0, 0.07, 0.4, 170, 120, 'triangle'); this.hiss(o, 0.09, 0.16, 0.3, 'bandpass', 700, 1100, 1.5); } }
  /** Small hard wheels over a joint in the ground. */
  rattle() { if (this.ac) { const o = this.out(undefined, 1, 0.22); for (const t of [0, 0.07]) { this.hiss(o, t, 0.045, 0.7, 'bandpass', 900 + Math.random() * 500, 500, 2); this.tone(o, t, 0.05, 0.35, 130, 90, 'triangle'); } } }
  /** Somebody at a table wants something. */
  bell() { if (this.ac) { const o = this.out(undefined, 1, 0.35); this.tone(o, 0, 0.5, 0.3, 1870, 1860, 'sine'); this.tone(o, 0.13, 0.6, 0.25, 2490, 2480, 'sine'); } }
  paper() { if (this.ac) { const o = this.out(undefined, 1, 0.5); this.hiss(o, 0, 0.12, 0.5, 'highpass', 3200, 2300); this.hiss(o, 0.13, 0.18, 0.4, 'highpass', 4200, 2600); } }
  /** A lift: the motor for as long as it goes, its doors, and the bell. */
  rise(T: number, up: boolean) { if (!this.ac) return; const a = this.ac, t = a.currentTime, g = new GainNode(a, { gain: 0 }); g.connect(this.out(undefined, 1, 0.5)); g.gain.setTargetAtTime(0.5, t, 0.3); g.gain.setTargetAtTime(0, t + T - 0.9, 0.3); for (const [f, k, type] of [[46, 0.5, 'triangle'], [92.6, 0.22, 'sine'], [185, 0.05, 'sawtooth']] as [number, number, OscillatorType][]) { const o = new OscillatorNode(a, { type, frequency: f * 0.7 }), q = new GainNode(a, { gain: k }); o.frequency.setTargetAtTime(f * (up ? 1.06 : 0.96), t, 0.6); o.frequency.setTargetAtTime(f * 0.6, t + T - 1.3, 0.5); o.connect(q).connect(g); o.start(t); o.stop(t + T + 1); } const s = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true }), f = new BiquadFilterNode(a, { type: 'lowpass', frequency: 420 }); s.connect(f).connect(new GainNode(a, { gain: 0.16 })).connect(g); s.start(t); s.stop(t + T + 1); }
  glide(open: boolean) { if (this.ac) { const o = this.out(undefined, 1, 0.4); this.click_(o, 0, 900); this.hiss(o, 0.05, 1.1, 0.22, 'bandpass', open ? 500 : 800, open ? 900 : 420, 1.2); this.tone(o, 1.05, 0.10, 0.5, 95, 60, 'triangle'); } }
  ding(near: boolean) { if (this.ac && near) { const o = this.out(undefined, 1, 0.3); this.tone(o, 0, 1.1, 0.5, 1046, 1044); this.tone(o, 0, 0.7, 0.16, 2093, 2090); this.tone(o, 0.34, 1.4, 0.45, 784, 783); } }
  beep() { if (this.ac) { const o = this.out(undefined, 1, 0.25); this.tone(o, 0, 0.12, 0.5, 1850, 1850, 'square'); this.tone(o, 0.18, 0.12, 0.5, 1850, 1850, 'square'); } }
}
