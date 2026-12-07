// crowd-audio.js — WebAudio whistle, boot on ball, post clang and a crowd
// that roars when the ball crosses the line. Starts on the first input.
export function createCrowdAudio() {
  let ctx = null;
  let crowdGain = null;

  function ensureStarted() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
    // Looping filtered noise is the terrace murmur under everything.
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 520;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.035;
    source.connect(filter).connect(crowdGain).connect(ctx.destination);
    source.start();
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    }
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    firstInput: ensureStarted,
    kick(strength) {
      tone(96, 0.13, "sine", 0.16 * strength + 0.04, 48);
    },
    postClang() {
      tone(1240, 0.5, "triangle", 0.12, 1180);
      tone(1870, 0.32, "sine", 0.06, 1790);
    },
    whistle(blasts) {
      for (let i = 0; i < blasts; i++) {
        setTimeout(() => tone(2350, 0.22, "square", 0.035, 2280), i * 300);
      }
    },
    crowdRoar() {
      if (!ctx || !crowdGain) return;
      const now = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(now);
      crowdGain.gain.setValueAtTime(0.24, now);
      crowdGain.gain.exponentialRampToValueAtTime(0.04, now + 3.4);
      tone(392, 0.7, "triangle", 0.05);
      tone(523, 0.9, "triangle", 0.05);
      tone(659, 1.2, "triangle", 0.045);
    },
    crowdGroan() {
      tone(220, 0.8, "sawtooth", 0.025, 164);
    },
  };
}
