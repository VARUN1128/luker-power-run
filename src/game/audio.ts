/**
 * Tiny Web Audio synthesizer — every sound is generated at runtime,
 * no external audio assets required.
 */
type HumNodes = { nodes: OscillatorNode[]; gain: GainNode };

class SoundFX {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private hum: HumNodes | null = null;

  /** Must be called from a user gesture (e.g. Play button). */
  unlock() {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.03);
  }

  private get live() {
    return !!this.ctx && !!this.master && !this.muted && this.ctx.state === 'running';
  }

  private tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, delay = 0, f2?: number) {
    if (!this.live) return;
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, type: BiquadFilterType, f1: number, f2: number, vol: number, q = 1, delay = 0) {
    if (!this.live || !this.noiseBuf) return;
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(f1, t);
    filt.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  collect(step: number, kind: 'bulb' | 'switch' | 'bolt') {
    const base = (kind === 'bolt' ? 660 : kind === 'switch' ? 990 : 880) * Math.pow(2, Math.min(step, 12) / 24);
    this.tone(base, 0.12, 'sine', 0.16);
    this.tone(base * 1.5, 0.16, 'triangle', 0.1, 0.045);
    if (kind === 'bolt') this.tone(base * 2, 0.18, 'square', 0.04, 0.08);
  }

  jump() {
    this.noise(0.24, 'bandpass', 500, 2600, 0.35, 1.4);
    this.tone(260, 0.16, 'sine', 0.1, 0, 560);
  }

  slide() {
    this.noise(0.38, 'bandpass', 2400, 350, 0.32, 1.2);
  }

  bump() {
    this.tone(190, 0.16, 'sine', 0.35, 0, 70);
    this.noise(0.12, 'lowpass', 900, 200, 0.25);
  }

  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.14, i * 0.06));
  }

  mystery() {
    [784, 988, 1175, 1568, 1976].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.12, i * 0.07));
    this.tone(2637, 0.4, 'triangle', 0.05, 0.38);
  }

  shieldBreak() {
    this.tone(1500, 0.28, 'square', 0.08, 0, 180);
    this.noise(0.35, 'highpass', 4000, 900, 0.3, 0.8);
    [2300, 3100, 2700].forEach((f, i) => this.tone(f, 0.12, 'sine', 0.06, 0.05 + i * 0.05));
  }

  crash() {
    this.tone(150, 0.55, 'sine', 0.6, 0, 32);
    this.noise(0.45, 'lowpass', 1200, 90, 0.55, 0.7);
    this.tone(90, 0.3, 'square', 0.08, 0.02, 40);
  }

  tunnel() {
    this.tone(110, 1.3, 'sawtooth', 0.06, 0, 46);
    this.tone(220, 0.9, 'sine', 0.05, 0.1, 92);
  }

  click() {
    this.tone(720, 0.06, 'triangle', 0.14);
  }

  milestone() {
    [659, 880, 1109, 1319].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.13, i * 0.09));
  }

  /** Looping BLDC-fan hum for the Breeze Boost. */
  startHum() {
    if (!this.ctx || !this.master) return;
    this.stopHum();
    const c = this.ctx;
    const t = c.currentTime;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.15, t + 0.4);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 650;
    f.Q.value = 4;
    const o1 = c.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 82;
    const o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 164.5;
    const lfo = c.createOscillator();
    lfo.frequency.value = 7;
    const lg = c.createGain();
    lg.gain.value = 220;
    lfo.connect(lg).connect(f.frequency);
    o1.connect(f);
    o2.connect(f);
    f.connect(g).connect(this.master);
    [o1, o2, lfo].forEach((o) => o.start(t));
    this.hum = { nodes: [o1, o2, lfo], gain: g };
  }

  stopHum() {
    if (!this.hum || !this.ctx) return;
    const t = this.ctx.currentTime;
    const { nodes, gain } = this.hum;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    nodes.forEach((n) => n.stop(t + 0.4));
    this.hum = null;
  }
}

export const audio = new SoundFX();
