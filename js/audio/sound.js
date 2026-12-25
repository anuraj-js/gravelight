import { CONFIG } from '../config.js';

// Every sound is made here with the Web Audio API: no audio files.
export function createSound(startVolume = 80) {
  let ctx = null;
  let master, noiseBuffer;
  let volume = Math.max(0, Math.min(100, Number(startVolume) || 0));
  let stepTimer = 0, heavyTimer = 0, growlTimer = 2;

  // Browsers only allow audio after a tap or key press
  function unlock() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume / 100;
      master.connect(ctx.destination);

      // Two seconds of random noise, reused for wind, steps and scrapes
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      startWind();
    }
    if (ctx.state !== 'running') ctx.resume();
  }

  // A gain node that fades in quickly, then fades out
  function envelope(vol, duration) {
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    gain.connect(master);
    return gain;
  }

  // A pitched sound that slides from one frequency to another
  function tone(type, from, to, duration, vol) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + duration);
    osc.connect(envelope(vol, duration));
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  // A burst of filtered noise
  function hiss(frequency, duration, vol) {
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(vol, duration));
    source.start(ctx.currentTime, Math.random());
    source.stop(ctx.currentTime + duration);
  }

  // Looping noise whose tone slowly rises and falls
  function startWind() {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 2;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const depth = ctx.createGain();
    depth.gain.value = 200;
    lfo.connect(depth).connect(filter.frequency);
    const windVolume = ctx.createGain();
    windVolume.gain.value = 0.12;
    source.connect(filter).connect(windVolume).connect(master);
    source.start();
    lfo.start();
  }

  // A buzzing tone with a fast wobble
  function growl(vol) {
    const duration = 0.9;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    const wobble = ctx.createGain();
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 24;
    const depth = ctx.createGain();
    depth.gain.value = 0.6;
    lfo.connect(depth).connect(wobble.gain);
    osc.connect(filter).connect(wobble).connect(envelope(vol, duration));
    for (const node of [osc, lfo]) {
      node.start();
      node.stop(ctx.currentTime + duration);
    }
  }

  // Called every game update, so it pauses when the game does
  function update(dt, speed, closeness, onGround) {
    if (!ctx || ctx.state !== 'running') return;

    stepTimer -= dt;
    if (stepTimer <= 0) {
      if (onGround) hiss(900, 0.07, 0.15);
      stepTimer = CONFIG.STRIDE_LENGTH / 2 / speed;   // two steps per stride
    }

    heavyTimer -= dt;
    if (heavyTimer <= 0) {
      const vol = 0.05 + closeness * closeness * 0.8;
      tone('sine', 140, 50, 0.2, vol);
      hiss(400, 0.15, vol);
      heavyTimer = 0.6 - closeness * 0.3;
    }

    growlTimer -= dt;
    if (growlTimer <= 0) {
      growl(0.08 + closeness * 0.6);
      growlTimer = 4.5 - closeness * 3 + Math.random();
    }
  }

  return {
    unlock,
    update,
    jump: () => tone('triangle', 220, 520, 0.18, 0.2),
    slide: () => { hiss(2400, 0.15, 0.2); tone('sawtooth', 500, 90, 0.3, 0.12); },
    orb: () => { tone('sine', 880, 1320, 0.25, 0.2); tone('sine', 1320, 1760, 0.35, 0.1); },
    stumble: () => { tone('square', 160, 45, 0.3, 0.3); hiss(700, 0.3, 0.5); },
    pain: () => { tone('sawtooth', 220, 80, 0.35, 0.35); hiss(900, 0.25, 0.4); },
    death: () => { tone('sawtooth', 300, 40, 1.2, 0.4); hiss(500, 1, 0.5); },
    creak: () => { tone('sawtooth', 180, 90, 0.7, 0.3); tone('square', 75, 130, 0.9, 0.15); },
    flicker: () => [0, 150, 320].forEach((ms) => setTimeout(() => tone('square', 900, 200, 0.07, 0.15), ms)),
    scareAbove: () => { tone('sawtooth', 120, 60, 0.2, 0.45); hiss(2400, 0.12, 0.55); },
    scareGround: () => { tone('square', 180, 70, 0.18, 0.45); hiss(1400, 0.15, 0.55); },
    lantern: () => [440, 554, 659].forEach((f) => tone('triangle', f, f * 1.5, 0.8, 0.15)),
    pause: () => ctx?.suspend(),
    powerup: () => { tone('sine', 660, 990, 0.2, 0.25); tone('sine', 990, 1480, 0.25, 0.15); },
    buy: () => { tone('triangle', 520, 780, 0.16, 0.2); tone('sine', 1040, 780, 0.12, 0.1); },

    // Volume is 0 to 100. Kept for the Settings slider (Stage 2).
    setVolume(v) {
      volume = Math.max(0, Math.min(100, Number(v) || 0));
      if (master) master.gain.value = volume / 100;
    },
    getVolume: () => volume,

    // Old mute API kept working so nothing breaks before Stage 2 removes the button
    toggleMute() {
      volume = volume > 0 ? 0 : 80;
      if (master) master.gain.value = volume / 100;
      return volume === 0;
    }
  };
}