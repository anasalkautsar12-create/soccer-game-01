// Senja Cup — synthesized sound effects.
// One job: every sound is built with WebAudio oscillators and noise, so the
// game ships no audio files at all. Sounds only start after a user gesture,
// which is also what browsers require.
export function createAudio() {
  let context = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ freq, freqEnd, duration, type = 'sine', gain = 0.2, when = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t0 + duration);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise({ duration, gain = 0.25, when = 0, lowpass = 1200 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(t0);
    cheerNodes.push(source);
  }

  return {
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
    kick(power = 0.5) {
      tone({ freq: 160 + power * 60, freqEnd: 55, duration: 0.12, type: 'triangle', gain: 0.3 });
      noise({ duration: 0.06, gain: 0.1, lowpass: 900 });
    },
    pass() {
      tone({ freq: 320, freqEnd: 210, duration: 0.08, type: 'sine', gain: 0.16 });
    },
    bounce() {
      tone({ freq: 120, freqEnd: 70, duration: 0.07, type: 'sine', gain: 0.1 });
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i += 1) {
        tone({ freq: 2350, duration: 0.28, type: 'square', gain: 0.07, when: i * 0.38 });
        tone({ freq: 2480, duration: 0.28, type: 'square', gain: 0.05, when: i * 0.38 });
      }
    },
    goalCheer() {
      noise({ duration: 1.6, gain: 0.3, lowpass: 1600 });
      tone({ freq: 523, duration: 0.16, type: 'triangle', gain: 0.14, when: 0.05 });
      tone({ freq: 659, duration: 0.16, type: 'triangle', gain: 0.14, when: 0.2 });
      tone({ freq: 784, duration: 0.3, type: 'triangle', gain: 0.16, when: 0.35 });
    },
    click() {
      tone({ freq: 660, duration: 0.05, type: 'sine', gain: 0.12 });
    },
  };
}
