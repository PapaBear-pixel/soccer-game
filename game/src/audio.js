// audio.js — all sound is synthesised with WebAudio; the game loads no audio files.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.crowdGain = null;
    this.crowdLevel = 0;
  }

  /** Call from a user gesture; safe to call any time, it just no-ops until then. */
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        this.startCrowdBed();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // Sound is decoration; a failure here must never break the game.
    }
  }

  /** A low looping crowd murmur whose volume follows the excitement level. */
  startCrowdBed() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish noise
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.015;
    src.connect(filter).connect(this.crowdGain).connect(this.master);
    src.start();
  }

  setCrowd(level) {
    this.crowdLevel = level;
    if (this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(0.015 + level * 0.09, this.ctx.currentTime, 0.4);
    }
  }

  blip(freq, dur, type, vol, slideTo = null) {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* ignore */ }
  }

  kick(power = 1) {
    this.blip(150 + 60 * power, 0.09, 'sine', 0.5, 70);
  }

  pass() {
    this.blip(320, 0.07, 'triangle', 0.22, 210);
  }

  whistle(times = 1) {
    if (!this.ctx) return;
    for (let i = 0; i < times; i++) {
      setTimeout(() => this.blip(2350, 0.28, 'square', 0.08, 2100), i * 340);
    }
  }

  /** A rising cheer: filtered noise swell plus a little horn. */
  cheer() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const len = this.ctx.sampleRate * 1.4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(700, t);
      filter.frequency.exponentialRampToValueAtTime(1600, t + 0.5);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      src.connect(filter).connect(g).connect(this.master);
      src.start(t);
      this.blip(392, 0.5, 'sawtooth', 0.1, 523);
      this.blip(523, 0.5, 'sawtooth', 0.08, 659);
    } catch { /* ignore */ }
  }
}
