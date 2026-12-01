// Emberwood v2 — WebAudio synthesized sounds only. No audio files.
window.EW = window.EW || {};
EW.audio = {
  ctx: null, master: null, muted: false, _noiseBuf: null,
  unlock: function () {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate * 0.5;
        this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this._noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* audio unavailable: stay silent */ }
  },
  _tone: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  },
  _noise: function (dur, vol, freq) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) {}
  },
  thunk: function () { this._tone(95, 0.12, 'sine', 0.5, 48); this._noise(0.07, 0.2, 700); },
  tick: function () { this._tone(880, 0.06, 'sine', 0.22, 1250); },
  thud: function () { this._tone(72, 0.18, 'sine', 0.55, 38); this._noise(0.12, 0.28, 380); },
  munch: function () { this._noise(0.12, 0.3, 1100); },
  chime: function () { const self = this; [523, 659, 784].forEach(function (f, i) { setTimeout(function () { self._tone(f, 0.35, 'sine', 0.25); }, i * 110); }); },
  growl: function () { this._tone(64, 0.5, 'sawtooth', 0.22, 42); },
  yelp: function () { this._tone(720, 0.16, 'square', 0.16, 1300); },
  crackle: function () { this._noise(0.05, 0.1, 2600); },
};
