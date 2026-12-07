// Tiny sounds made with the Web Audio API — no audio files, no network. Everything is
// guarded: when audio is unavailable the game simply stays silent.
//
// Each effect is one or two short sine tones. The win melody is the first bars of
// "The Winter Melody", as the music box plays it.

const WIN_MELODY = [523, 587, 659, 784, 659, 587, 523, 392, 440, 523, 587, 659, 784, 1047];

export class Chimes {
  constructor() {
    this.audio = null;
  }

  ensure() {
    if (this.audio) return this.audio;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      this.audio = new Ctor();
    } catch {
      return null;
    }
    return this.audio;
  }

  tone(freq, start, length, loud) {
    const ac = this.ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const at = ac.currentTime + start;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(loud, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(at);
      osc.stop(at + length + 0.05);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  resume() {
    const ac = this.ensure();
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  }

  tick() {
    this.tone(660, 0, 0.08, 0.08);
  }

  chime() {
    this.tone(523, 0, 0.12, 0.12);
    this.tone(784, 0.09, 0.16, 0.12);
  }

  arpeggio() {
    this.tone(784, 0, 0.1, 0.1);
    this.tone(988, 0.08, 0.1, 0.1);
    this.tone(1175, 0.16, 0.18, 0.1);
  }

  melody() {
    WIN_MELODY.forEach((freq, i) => this.tone(freq, i * 0.22, 0.3, 0.12));
  }
}

export function makeChimes() {
  return new Chimes();
}
