// NEON VOID — synthesized sound effects (WebAudio only, no audio files).
// One job: every zap, pop, chime, alarm and rumble the game plays.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,

    ensure() {
      if (this.ctx) return true;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      } catch {
        return false;
      }
      return true;
    },

    resume() {
      if (this.ensure() && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
      return this.muted;
    },

    // A short oscillator blip with a pitch slide.
    blip(freqFrom, freqTo, dur, type, vol) {
      if (!this.ensure() || this.muted) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqFrom, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch {
        // Audio is decoration; a failure must never break the game.
      }
    },

    // Filtered noise burst (explosions, gate hits).
    noise(dur, vol, cutoff) {
      if (!this.ensure() || this.muted) return;
      try {
        const t = this.ctx.currentTime;
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = cutoff;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(t);
      } catch {
        // Audio is decoration; a failure must never break the game.
      }
    },

    laser() {
      this.blip(880, 180, 0.09, 'square', 0.12);
    },

    // Kill pop: pitch climbs with the combo so chains sound rewarding.
    killPop(combo) {
      const base = 320 + Math.min(combo, 8) * 70;
      this.blip(base, base * 2.2, 0.12, 'sine', 0.22);
    },

    powerChime() {
      this.blip(523, 523, 0.1, 'sine', 0.2);
      setTimeout(() => this.blip(784, 784, 0.14, 'sine', 0.2), 70);
    },

    gateAlarm() {
      this.blip(220, 110, 0.35, 'sawtooth', 0.2);
      this.noise(0.3, 0.15, 900);
    },

    explosion() {
      this.noise(0.5, 0.4, 500);
      this.blip(160, 40, 0.4, 'sawtooth', 0.25);
    },

    playerHit() {
      this.blip(300, 60, 0.3, 'sawtooth', 0.3);
      this.noise(0.25, 0.25, 1200);
    },

    waveHorn() {
      this.blip(196, 392, 0.35, 'triangle', 0.2);
    },
  };
  return audio;
}
