// Tiny sounds made with the Web Audio API — no audio files, no network. Everything is
// guarded: if audio is unavailable the game simply stays silent.
export function createSound() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      return null;
    }
    return context;
  }

  function note(frequency, at, duration, volume) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0, ac.currentTime + at);
      gain.gain.linearRampToValueAtTime(volume, ac.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(ac.currentTime + at);
      osc.stop(ac.currentTime + at + duration + 0.05);
    } catch {
      // Silence is always an acceptable fallback.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    click() {
      note(660, 0, 0.08, 0.08);
    },
    pickup() {
      note(523, 0, 0.12, 0.12);
      note(784, 0.09, 0.16, 0.12);
    },
    trade() {
      note(784, 0, 0.1, 0.1);
      note(988, 0.08, 0.1, 0.1);
      note(1175, 0.16, 0.18, 0.1);
    },
    win() {
      // The first bars of "The Winter Melody", as the music box plays it.
      const melody = [523, 587, 659, 784, 659, 587, 523, 392, 440, 523, 587, 659, 784, 1047];
      melody.forEach((freq, i) => note(freq, i * 0.22, 0.3, 0.12));
    },
  };
}
