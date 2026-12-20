// audio.js — every sound is synthesized in WebAudio, no assets.
// Engine hum tracks throttle, wind tracks speed, a chime marks a
// ring, a thud marks a parcel landing, thunder rolls in storms.

export function makeAudio() {
  let ctx = null, engine = null, wind = null, muted = false;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth';
      const eg = ctx.createGain(); eg.gain.value = 0.0;
      engine.connect(eg).connect(ctx.destination); engine.start();
      engine._gain = eg;
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
      const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 600;
      const wg = ctx.createGain(); wg.gain.value = 0.0;
      wind.connect(wf).connect(wg).connect(ctx.destination); wind.start();
      wind._gain = wg; wind._filter = wf;
      return true;
    } catch { return false; }
  }
  function blip(freq, dur, type, vol) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    start() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    update(plane, inStorm) {
      if (!ctx) return;
      const on = muted ? 0 : 1;
      engine.frequency.value = 55 + plane.throttle * 90 + plane.speedKt * 0.25;
      engine._gain.gain.value = on * (0.015 + plane.throttle * 0.035);
      wind._gain.gain.value = on * Math.min(0.09, plane.speedKt / 1600 + (inStorm ? 0.05 : 0));
      wind._filter.frequency.value = 400 + plane.speedKt * 5;
    },
    ring() { blip(880, 0.35, 'sine', 0.16); setTimeout(() => blip(1318, 0.4, 'sine', 0.12), 70); },
    drop() { blip(220, 0.18, 'triangle', 0.14); },
    thud() { blip(70, 0.3, 'sine', 0.3); },
    thunder() { blip(48, 0.9, 'sawtooth', 0.12); },
    stall() { blip(990, 0.12, 'square', 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.14), i * 110)); },
  };
}
