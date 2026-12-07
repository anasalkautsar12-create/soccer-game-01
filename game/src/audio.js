// Senja Cup — every sound is synthesized with WebAudio, so the game ships
// no audio files and makes no network request. Sound starts only after the
// player presses a key or clicks, which is what browsers require.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, kind, gainValue, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = kind;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
      gain.gain.setValueAtTime(gainValue, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + seconds + 0.02);
    } catch {
      // Headless browsers may refuse audio; the game plays on silently.
    }
  }

  function noise(seconds, gainValue, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const length = Math.floor(ac.sampleRate * seconds);
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ac.createBufferSource();
      source.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ac.createGain();
      gain.gain.value = gainValue;
      source.connect(filter).connect(gain).connect(ac.destination);
      source.start();
    } catch {
      // Silent is fine.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (muted) {
        for (const n of cheerNodes) {
          try { n.stop(); } catch { /* already stopped */ }
        }
        cheerNodes = [];
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power) {
      noise(0.09, 0.25 + power * 0.3, 300 + power * 500);
      tone(150 - power * 60, 0.1, 'sine', 0.35, 60);
    },
    pass() {
      tone(420, 0.07, 'triangle', 0.16, 300);
    },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.22, 'square', 0.1);
      if (long) setTimeout(() => tone(2350, 0.5, 'square', 0.1), 750);
    },
    click() {
      tone(660, 0.06, 'triangle', 0.14, 520);
    },
    cheer() {
      noise(1.6, 0.5, 900);
      tone(520, 0.5, 'sine', 0.08, 780);
      tone(660, 0.5, 'sine', 0.06, 990);
    },
  };
}
