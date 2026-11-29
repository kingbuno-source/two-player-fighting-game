/* Rooftop Rumble — sound: every effect is synthesized with WebAudio.
   No audio files, no network. The context is created on the first user
   gesture (the start button), so autoplay rules never block it. */

var Sfx = {
  ctx: null,
  master: null,

  /** Create the context on a gesture; safe to call any time. */
  ensure: function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  },

  /** A short burst of filtered noise. */
  noiseBurst: function (dur, freq, gain) {
    if (!this.ctx) return;
    var len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var data = buf.getChannelData(0);
    var i;
    for (i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = this.ctx.createBufferSource();
    src.buffer = buf;
    var filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    var g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
  },

  /** A sine tone that slides from one pitch to another. */
  toneSlide: function (from, to, dur, gain, type) {
    if (!this.ctx) return;
    var osc = this.ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), this.ctx.currentTime + dur);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  },

  /** A jab landing: crisp snap. */
  playJabHit: function () {
    this.noiseBurst(0.08, 1800, 0.5);
    this.toneSlide(220, 90, 0.09, 0.35);
  },

  /** A heavy landing: deep thud with a longer tail. */
  playHeavyHit: function () {
    this.noiseBurst(0.16, 700, 0.7);
    this.toneSlide(140, 45, 0.2, 0.6);
  },

  /** A blocked hit: short metallic tick. */
  playBlock: function () {
    this.toneSlide(900, 700, 0.05, 0.25, 'square');
    this.noiseBurst(0.04, 3200, 0.2);
  },

  /** A jump: quick rising whoosh. */
  playJump: function () {
    this.noiseBurst(0.12, 1200, 0.18);
  },

  /** A knockout: low boom plus a long noise tail. */
  playKnockout: function () {
    this.toneSlide(160, 32, 0.5, 0.8);
    this.noiseBurst(0.4, 400, 0.5);
  },

  /** The round bell: two bright strikes. */
  playBell: function () {
    this.toneSlide(880, 880, 0.35, 0.3, 'sine');
    this.toneSlide(1318, 1318, 0.3, 0.18, 'sine');
  }
};
