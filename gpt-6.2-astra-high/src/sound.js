// Entire soundtrack is synthesized locally, with no fetches or autoplay.
export class Soundtrack {
  constructor() {
    this.ctx = null;
    this.last = -1;
    this.horn = false;
  }
  async unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw Error("Web Audio недоступен");
    if (!this.ctx) {
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = 0.29;
      this.master.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = c.createBufferSource(),
        filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 590;
      const gain = c.createGain();
      gain.gain.value = 0.13;
      wind.buffer = this.noise;
      wind.loop = true;
      wind.connect(filter).connect(gain).connect(this.master);
      wind.start();
      this.wind = filter;
    }
    await this.ctx.resume();
  }
  mute() {
    this.ctx?.suspend().catch(() => {});
    this.reset();
  }
  reset() {
    this.last = -1;
    this.horn = false;
    this.beat = -1;
    this.hoof = -1;
    if (this.voices)
      for (const v of this.voices) {
        try {
          v.stop();
        } catch {}
      }
    this.voices = new Set();
  }
  pulse(hz, length, amp, type = "sine", delay = 0, endHz = hz) {
    const c = this.ctx,
      now = c.currentTime + delay,
      src = c.createOscillator(),
      gain = c.createGain();
    src.type = type;
    src.frequency.setValueAtTime(hz, now);
    src.frequency.exponentialRampToValueAtTime(endHz, now + length);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      amp,
      now + Math.min(0.045, length * 0.15),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    src.connect(gain).connect(this.master);
    src.start(now);
    src.stop(now + length + 0.02);
    this.voices ??= new Set();
    this.voices.add(src);
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      this.voices.delete(src);
    };
  }
  tick(t) {
    if (!this.ctx || this.ctx.state !== "running") return;
    if (t < this.last || Math.abs(this.last - t) > 1) this.reset();
    this.last = t;
    this.wind.frequency.value = 520 + 95 * Math.sin(t * 0.33);
    const beat = Math.floor(t * 4.4);
    if (beat !== this.beat) {
      this.beat = beat;
      this.pulse(
        beat % 4 === 0 ? 144 : 99,
        0.073,
        beat % 4 === 0 ? 0.34 : 0.24,
        "triangle",
        0,
        45,
      );
      if (beat % 2 === 0) this.pulse(530, 0.039, 0.07, "square", 0.053, 175);
    }
    if (t > 11 && t < 37 && Math.floor(t * 3.25) !== this.hoof) {
      this.hoof = Math.floor(t * 3.25);
      this.pulse(103, 0.09, 0.43, "sine", 0, 44);
      this.pulse(125, 0.065, 0.28, "triangle", 0.117, 47);
    }
    if (t >= 43.6 && t < 46 && !this.horn) {
      this.horn = true;
      for (const f of [293, 369, 439])
        this.pulse(f, 1.8, 0.115, "triangle", 0, f * 0.965);
    }
  }
}
