// Pure WebAudio synthesizer: gobble, footsteps, jump whoosh, slide, pickup chimes,
// golden feather arpeggio, close-call ding, oven sizzle, farmer shout, shield
// break, caught horn, win fanfare, hide rustle, spotted sting, and mute toggle.
import { createRandom } from './random.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.34;
        master.connect(ctx.destination);
        const len = Math.floor(ctx.sampleRate * 0.6);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        const rng = createRandom(0x501d5);
        for (let i = 0; i < len; i += 1) data[i] = rng() * 2 - 1;
      } catch {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(type, f0, f1, dur, vol, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(filterType, f0, f1, q, dur, vol, delay = 0) {
    const c = ensure();
    if (!c || !noiseBuf) return;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  function gobble() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const flt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.34);
    lfo.frequency.value = 28;
    lfoGain.gain.value = 115;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    flt.type = 'bandpass';
    flt.frequency.value = 950;
    flt.Q.value = 2.8;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(flt);
    flt.connect(g);
    g.connect(master);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.38);
    lfo.stop(t + 0.38);
  }

  function footstep() {
    noise('lowpass', 360, 140, 1, 0.04, 0.09);
    tone('triangle', 105, 58, 0.035, 0.06);
  }

  function jump() {
    tone('sine', 240, 560, 0.14, 0.22);
    noise('bandpass', 420, 1600, 1.8, 0.14, 0.16);
  }

  function slide() {
    noise('bandpass', 960, 260, 1.4, 0.18, 0.2);
  }

  function burst() {
    tone('sawtooth', 260, 620, 0.22, 0.16);
    noise('bandpass', 600, 2200, 1.2, 0.22, 0.18);
    gobble();
  }

  function pickup(kind) {
    if (kind === 'wishbone') {
      tone('triangle', 784, 784, 0.12, 0.24, 0);
      tone('triangle', 988, 988, 0.12, 0.24, 0.06);
      tone('triangle', 1175, 1175, 0.16, 0.25, 0.12);
      tone('sine', 1568, 1568, 0.26, 0.24, 0.18);
    } else if (kind === 'feather') {
      tone('sine', 659, 659, 0.1, 0.2, 0);
      tone('sine', 831, 831, 0.11, 0.2, 0.055);
      tone('sine', 988, 988, 0.15, 0.22, 0.11);
    } else {
      tone('triangle', 880, 920, 0.09, 0.24, 0);
      tone('triangle', 1318, 1340, 0.14, 0.24, 0.065);
    }
  }

  function goldenFeather() {
    const arp = [659.25, 880, 1174.66, 1567.98, 2093];
    for (let i = 0; i < arp.length; i += 1) {
      tone('triangle', arp[i], arp[i], i === 4 ? 0.34 : 0.11, 0.24, i * 0.055);
    }
  }

  function closeCall() {
    tone('sine', 1046.5, 1318.5, 0.09, 0.22, 0);
    tone('triangle', 1567.98, 1760, 0.16, 0.24, 0.065);
  }

  function sizzle() {
    noise('highpass', 3000, 4800, 0.9, 0.28, 0.22);
    noise('bandpass', 2200, 1400, 3, 0.16, 0.14, 0.07);
  }

  function hideRustle() {
    noise('bandpass', 1400, 500, 1.2, 0.22, 0.24);
    noise('bandpass', 900, 300, 1.0, 0.18, 0.16, 0.08);
  }

  function spottedSting() {
    tone('square', 880, 880, 0.09, 0.2, 0);
    tone('square', 622, 622, 0.09, 0.2, 0.09);
    tone('square', 466, 440, 0.22, 0.22, 0.18);
  }

  function shieldBreak() {
    tone('sine', 1200, 600, 0.18, 0.24, 0);
    tone('triangle', 900, 420, 0.22, 0.2, 0.05);
  }

  function farmerShout() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const flt = c.createBiquadFilter();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.linearRampToValueAtTime(225, t + 0.07);
    osc.frequency.exponentialRampToValueAtTime(118, t + 0.3);
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(780, t);
    flt.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(flt);
    flt.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.34);
    tone('square', 110, 48, 0.15, 0.2);
  }

  function winFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (let i = 0; i < notes.length; i += 1) {
      tone('triangle', notes[i], notes[i], i === 4 ? 0.45 : 0.15, 0.25, i * 0.1);
    }
    gobble();
  }

  function caught() {
    farmerShout();
    tone('sawtooth', 311, 293, 0.2, 0.18, 0.12);
    tone('sawtooth', 277, 261, 0.22, 0.18, 0.34);
    tone('sawtooth', 246, 175, 0.42, 0.2, 0.58);
  }

  function toggleMute() {
    muted = !muted;
    if (master && ctx) master.gain.value = muted ? 0 : 0.34;
    return muted;
  }

  return {
    unlock: ensure,
    gobble,
    footstep,
    jump,
    slide,
    burst,
    pickup,
    goldenFeather,
    closeCall,
    sizzle,
    shieldBreak,
    farmerShout,
    hideRustle,
    spottedSting,
    winFanfare,
    caught,
    toggleMute,
    isMuted: () => muted,
  };
}
