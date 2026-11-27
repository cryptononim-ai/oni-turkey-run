// Tiny WebAudio bleeps: jump, corn, hit, win and lose. No audio files, no network.
// Sound starts muted (the toggle or M turns it on); the context is created lazily on the
// first user gesture, so it never fights the browser's autoplay rules.

export function createSound() {
  let context = null;
  let enabled = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        if (!AudioContext) return null;
        context = new AudioContext();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  /** One short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, gainValue) {
    if (!enabled) return;
    const audio = ensure();
    if (audio === null) return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  return {
    get enabled() {
      return enabled;
    },
    /** Flip sound on or off; returns the new state. */
    toggle() {
      enabled = !enabled;
      if (enabled) ensure();
      return enabled;
    },
    jump() {
      tone(320, 640, 0.12, 'sine', 0.12);
    },
    corn() {
      tone(880, 1320, 0.09, 'triangle', 0.1);
    },
    golden() {
      tone(660, 990, 0.1, 'triangle', 0.12);
      setTimeout(() => tone(990, 1480, 0.12, 'triangle', 0.1), 70);
    },
    hit() {
      tone(220, 70, 0.25, 'sawtooth', 0.16);
    },
    win() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        setTimeout(() => tone(frequency, frequency, 0.16, 'triangle', 0.12), index * 110);
      });
    },
    lose() {
      [392, 330, 262, 196].forEach((frequency, index) => {
        setTimeout(() => tone(frequency, frequency * 0.9, 0.18, 'sawtooth', 0.1), index * 130);
      });
    },
  };
}
