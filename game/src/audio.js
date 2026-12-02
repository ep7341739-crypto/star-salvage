// STAR SALVAGE — every sound is synthesized with WebAudio when it is
// needed. No audio files, no network, nothing to load. Sound starts on the
// first user gesture, as browsers require, and stays silent before that.
export function createAudio() {
  let ctx = null;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const length = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac) return;
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, vol, filterFreq) {
    const ac = ensure();
    if (!ac || !noiseBuffer) return;
    if (ac.state === 'suspended') void ac.resume();
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
    src.stop(ac.currentTime + dur);
  }

  return {
    // Call from the first gesture so later sounds are allowed to play.
    unlock() {
      ensure();
    },
    shoot() {
      tone(720, 0.09, 'square', 0.05, 240);
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 45;
      tone(base, 0.1, 'sine', 0.09);
      setTimeout(() => tone(base * 1.5, 0.14, 'sine', 0.09), 55);
    },
    explosion(big) {
      noise(big ? 0.5 : 0.28, big ? 0.22 : 0.13, big ? 900 : 1400);
      tone(big ? 120 : 170, 0.3, 'sawtooth', 0.08, 40);
    },
    hit() {
      noise(0.4, 0.25, 500);
      tone(90, 0.4, 'sawtooth', 0.12, 35);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 70);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.28, 'triangle', 0.1), i * 130);
      });
    },
  };
}
