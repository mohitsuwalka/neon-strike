const NS_AUDIO = {
  ctx: null,
  musicTimer: null,
  musicStep: 0,
  musicActive: false,

  getSettings() {
    return NS_STORAGE.getSettings();
  },

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  playTone(freq, endFreq, duration, type, vol, gainBoost = 1) {
    const s = this.getSettings();
    if (s.muted || s.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    const peak = Math.min(0.4, vol * s.sfxVolume * gainBoost);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  },

  playNoise(duration, vol, filterFreq = 800) {
    const s = this.getSettings();
    if (s.muted || s.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);

    const gain = ctx.createGain();
    const peak = Math.min(0.35, vol * s.sfxVolume);
    gain.gain.setValueAtTime(peak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  },

  laser(combo = 0) {
    this.weaponFire('pulse', combo);
  },

  weaponFire(weaponId = 'pulse', combo = 0) {
    const pitchBoost = Math.min(combo, 30) * 5;
    if (weaponId === 'triple') {
      this.playTone(540 + pitchBoost, 220, 0.085, 'triangle', 0.14);
      this.playTone(720 + pitchBoost, 310, 0.06, 'sine', 0.09);
    } else if (weaponId === 'rapid') {
      this.playTone(840 + pitchBoost, 360, 0.048, 'square', 0.08);
    } else if (weaponId === 'plasma') {
      this.playTone(260 + pitchBoost * 0.5, 85, 0.18, 'sawtooth', 0.17);
      this.playTone(520, 170, 0.14, 'sine', 0.11);
    } else if (weaponId === 'missile') {
      this.playNoise(0.14, 0.16, 1400);
      this.playTone(320, 140, 0.16, 'triangle', 0.13);
    } else {
      // Pulse Blaster (default)
      this.playTone(620 + pitchBoost, 210, 0.075, 'triangle', 0.15);
      this.playTone(1180 + pitchBoost, 520, 0.04, 'sine', 0.06);
    }
  },

  impact(heavy = false) {
    this.playTone(heavy ? 180 : 340, heavy ? 70 : 140, heavy ? 0.09 : 0.045, 'triangle', heavy ? 0.1 : 0.055);
  },

  critical() {
    this.playTone(587, 880, 0.14, 'sine', 0.18);
    setTimeout(() => this.playTone(880, 1174, 0.18, 'triangle', 0.12), 55);
  },

  destroy(isHeavy = false) {
    this.playNoise(isHeavy ? 0.34 : 0.18, isHeavy ? 0.28 : 0.18, isHeavy ? 520 : 950);
    this.playTone(isHeavy ? 140 : 210, 46, isHeavy ? 0.32 : 0.16, 'sawtooth', isHeavy ? 0.15 : 0.1);
  },

  bossAppear() {
    this.playTone(98, 65, 0.65, 'sawtooth', 0.16);
    this.playTone(146, 98, 0.72, 'triangle', 0.12);
  },

  powerup() {
    this.playTone(440, 660, 0.12, 'sine', 0.15);
    setTimeout(() => this.playTone(660, 880, 0.14, 'sine', 0.14), 70);
  },

  miss() {
    this.playTone(160, 110, 0.08, 'square', 0.08);
  },

  damage() {
    this.playNoise(0.26, 0.26, 400);
    this.playTone(190, 58, 0.26, 'sawtooth', 0.18);
  },

  uiHover() {
    this.playTone(760, 820, 0.035, 'sine', 0.04);
  },

  uiClick() {
    this.playTone(520, 680, 0.06, 'triangle', 0.09);
  },

  gameOver() {
    this.playTone(261, 196, 0.36, 'triangle', 0.16);
    setTimeout(() => this.playTone(196, 130, 0.55, 'sine', 0.16), 210);
  },

  startMusic() {
    if (this.musicActive) return;
    this.musicActive = true;
    const notes = [110, 130.81, 146.83, 130.81, 98, 110, 123.47, 110];
    this.musicTimer = setInterval(() => {
      const s = this.getSettings();
      if (s.muted || s.musicVolume <= 0) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const freq = notes[this.musicStep % notes.length];
      this.musicStep++;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);

      const peak = Math.min(0.14, 0.12 * s.musicVolume);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    }, 1650);
  },

  stopMusic() {
    this.musicActive = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
};
