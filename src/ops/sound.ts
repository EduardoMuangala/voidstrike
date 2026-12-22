import * as THREE from 'three';

/** Every sound is synthesised: no samples to license or download. */
export class Sound {
  private ac: AudioContext | null = null;
  private dry!: GainNode;
  private wet!: ConvolverNode;
  private noise!: AudioBuffer;
  private ear = new THREE.Vector3();
  private right = new THREE.Vector3(1, 0, 0);

  start() {
    if (this.ac) { void this.ac.resume(); return; }
    const a = (this.ac = new AudioContext());
    const n = (this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)).getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // the small microphone: narrow band and hard limiting
    const lp = new BiquadFilterNode(a, { type: 'lowpass', frequency: 7200 });
    const hp = new BiquadFilterNode(a, { type: 'highpass', frequency: 95 });
    const comp = new DynamicsCompressorNode(a, { threshold: -20, ratio: 14, attack: 0.001, release: 0.22 });
    this.dry = new GainNode(a, { gain: 0.9 });
    this.dry.connect(hp).connect(lp).connect(comp).connect(a.destination);
    const ir = a.createBuffer(2, a.sampleRate * 1.3, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const t = i / a.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 6.5) * (t < 0.012 ? 0.2 : 1); }
    }
    this.wet = new ConvolverNode(a, { buffer: ir });
    this.wet.connect(new GainNode(a, { gain: 0.35 })).connect(this.dry);
    // room tone
    const hum = new AudioBufferSourceNode(a, { buffer: this.noise, loop: true });
    hum.connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: 240 })).connect(new GainNode(a, { gain: 0.05 })).connect(this.dry);
    hum.start();
    const osc = new OscillatorNode(a, { type: 'sawtooth', frequency: 100 });
    osc.connect(new BiquadFilterNode(a, { type: 'bandpass', frequency: 1200, Q: 2 })).connect(new GainNode(a, { gain: 0.004 })).connect(this.dry);
    osc.start();
  }

  listen(p: THREE.Vector3, right: THREE.Vector3) { this.ear.copy(p); this.right.copy(right); }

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

  suppressed() {
    if (!this.ac) return;
    const o = this.out(undefined, 1, 1.1);
    this.hiss(o, 0, 0.09, 1.1, 'lowpass', 3800, 500);
    this.hiss(o, 0.004, 0.17, 0.4, 'bandpass', 1500, 380);
    this.tone(o, 0, 0.10, 1.1, 165, 52);
    this.hiss(o, 0.028, 0.03, 0.5, 'bandpass', 4300, 2900, 4); // bolt
    this.hiss(o, 0.062, 0.03, 0.4, 'bandpass', 3000, 2200, 4);
  }
  shot(p: THREE.Vector3, wall: boolean) {
    if (!this.ac) return;
    const o = this.out(p, 7, 2.2, wall);
    this.hiss(o, 0, 0.05, 1.8, 'highpass', 900, 1800);
    this.hiss(o, 0.002, 0.34, 1.4, 'lowpass', 3000, 160);
    this.tone(o, 0, 0.16, 1.5, 130, 38);
  }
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
    if (!this.ac) return;
    const o = this.out(p, 2.4, (p ? 0.8 : 0.34) * loud);
    this.hiss(o, 0, 0.07, 0.7, 'lowpass', 750 + Math.random() * 250, 140);
    this.hiss(o, 0.045, 0.06, 0.20, 'bandpass', 2400, 1300);
    this.hiss(o, 0.01, 0.10, 0.10, 'highpass', 4200, 3200); // gear rattle
  }
  shell(p: THREE.Vector3) { if (this.ac) { const o = this.out(p, 1.6, 0.18); for (let i = 0; i < 3; i++) this.tone(o, i * 0.07, 0.08, 0.5 / (i + 1), 4600 + Math.random() * 900, 4300); } }
  dry_() { if (this.ac) this.hiss(this.out(undefined, 1, 0.5), 0, 0.03, 0.8, 'bandpass', 2800, 2000, 4); }
  click(at: number, f = 2200, g = 0.5) { if (this.ac) { const o = this.out(undefined, 1, g); this.hiss(o, at, 0.05, 0.9, 'bandpass', f, f * 0.6, 3); this.tone(o, at, 0.03, 0.4, 260, 120); } }
  reload() { this.click(0.35, 1900); this.click(1.25, 1500, 0.7); this.click(1.95, 2600, 0.7); this.click(2.05, 1700, 0.6); }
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
  beep() { if (this.ac) { const o = this.out(undefined, 1, 0.25); this.tone(o, 0, 0.12, 0.5, 1850, 1850, 'square'); this.tone(o, 0.18, 0.12, 0.5, 1850, 1850, 'square'); } }
}
