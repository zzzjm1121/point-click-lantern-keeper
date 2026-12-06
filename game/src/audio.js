// Every sound is synthesised with WebAudio oscillators — no audio files, no network.
// The context is created lazily on the first real gesture, so a silent page load stays silent.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gainValue, when) {
    const ctx = ensure();
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    const start = ctx.currentTime + (when || 0);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  return {
    /** The first user gesture wakes the context; call it from a pointer or key handler. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.08);
    },
    pickup() {
      tone(523, 0.12, 'sine', 0.1);
      tone(784, 0.16, 'sine', 0.1, 0.09);
    },
    solve() {
      tone(392, 0.14, 'triangle', 0.1);
      tone(523, 0.14, 'triangle', 0.1, 0.11);
      tone(659, 0.22, 'triangle', 0.1, 0.22);
    },
    win() {
      tone(523, 0.5, 'sine', 0.09);
      tone(659, 0.5, 'sine', 0.09, 0.12);
      tone(784, 0.7, 'sine', 0.09, 0.24);
      tone(1047, 0.9, 'sine', 0.07, 0.36);
    },
    denied() {
      tone(196, 0.16, 'sawtooth', 0.05);
    },
  };
}
