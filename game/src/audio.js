// Tiny synthesized sound effects: no audio files, just WebAudio blips.
// Everything is wrapped so a blocked or missing AudioContext stays silent
// instead of breaking the game.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  unlock() {
    if (this.context) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) this.context = new Ctor();
    } catch {
      this.context = null;
    }
  }

  tone(freq, seconds, type = 'sine', volume = 0.08, when = 0) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  /** A tile joins the selection. */
  tap() {
    this.tone(520, 0.07, 'triangle', 0.05);
  }

  /** A word is accepted: a quick rising arpeggio. */
  found(multiplier) {
    const base = 440 + Math.min(multiplier, 4) * 40;
    this.tone(base, 0.09, 'triangle', 0.07);
    this.tone(base * 1.25, 0.09, 'triangle', 0.07, 0.07);
    this.tone(base * 1.5, 0.14, 'triangle', 0.07, 0.14);
  }

  /** A word is rejected: one low buzz. */
  rejected() {
    this.tone(140, 0.16, 'sawtooth', 0.05);
  }

  /** The clock runs out: a soft falling pair. */
  gameOver() {
    this.tone(392, 0.18, 'sine', 0.07);
    this.tone(262, 0.3, 'sine', 0.07, 0.16);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
