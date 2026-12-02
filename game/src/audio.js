// Every sound is synthesized with WebAudio: a little two-stroke engine
// that follows the player's speed, tyre scrub while drifting, countdown
// beeps, a lap chime and a finish fanfare. No audio files, no network.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    // Engine: sawtooth through a low-pass filter, pitch tracks speed.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 55;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 620;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();

    // Tyre scrub: looped filtered noise, gain follows sideways slide.
    const noiseLength = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 900;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    noise.connect(noiseFilter).connect(skidGain).connect(master);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.22, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  return {
    ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    engine(speedKmh, racing) {
      if (!ctx || !engineOsc) return;
      const target = racing ? 52 + speedKmh * 1.55 : 0;
      engineOsc.frequency.setTargetAtTime(Math.max(40, target), ctx.currentTime, 0.05);
      engineGain.gain.setTargetAtTime(racing ? 0.055 : 0, ctx.currentTime, 0.08);
    },
    skid(amount) {
      if (!ctx || !skidGain) return;
      const level = Math.min(0.16, Math.max(0, (amount - 46) / 700));
      skidGain.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    },
    countdownBeep(final) {
      tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.14);
    },
    lapChime(best) {
      tone(660, 0.16, 'triangle', 0.2);
      tone(best ? 1180 : 880, 0.24, 'triangle', 0.2, 0.12);
    },
    thud() {
      tone(74, 0.14, 'sine', 0.3);
    },
    click() {
      tone(520, 0.07, 'triangle', 0.14);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((freq, i) =>
        tone(freq, 0.34, 'triangle', 0.22, i * 0.14));
    },
  };
}
