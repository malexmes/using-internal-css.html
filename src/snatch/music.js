// London Phone Snatcher: the soundtrack. An original piece, written here as lists of notes and played by oscillators: no recordings, nothing to license.
// G minor at 138 beats a minute in half time: a sliding sub bass, a clap on the three, restless hi-hats, a cold bell tune. When the police are after you a pulse and more hats come in.
const BPM = 138, STEP = 60 / BPM / 4, BARS = 8, AHEAD = .5, hz = m => 440 * 2 ** ((m - 69) / 12);

// Each bar is sixteen steps. Bass: [step, note, steps long, semitones it slides by].
const BASS = [
  [[0, 43, 5, 0], [6, 43, 2, 0], [10, 46, 5, -3]], [[0, 43, 3, 0], [3, 43, 3, 0], [8, 41, 3, 2], [12, 43, 3, 0]], [[0, 39, 6, 0], [6, 39, 3, 0], [11, 39, 4, -1]], [[0, 38, 5, 0], [7, 38, 2, 0], [10, 41, 2, 0], [13, 38, 3, 5]],
  [[0, 43, 5, 0], [6, 46, 3, 0], [10, 43, 5, 0]], [[0, 46, 4, 0], [4, 46, 2, 0], [8, 45, 3, 1], [12, 46, 3, 0]], [[0, 39, 6, 0], [8, 39, 3, 0], [12, 41, 3, 0]], [[0, 38, 4, 0], [6, 38, 2, 0], [8, 42, 3, 0], [12, 38, 4, 5]],
];
// The tune: [step, note, steps long].
const BELL = [
  [[0, 74, 3], [3, 70, 3], [6, 67, 4], [12, 69, 2], [14, 70, 2]], [[0, 67, 6], [8, 62, 4], [12, 65, 4]], [[0, 75, 3], [3, 70, 3], [6, 67, 4], [12, 70, 2], [14, 72, 2]], [[0, 69, 6], [8, 66, 4], [12, 62, 4]],
  [[0, 79, 2], [4, 77, 2], [8, 74, 6]], [[0, 77, 2], [4, 74, 2], [8, 70, 6]], [[0, 75, 2], [4, 74, 2], [8, 70, 2], [12, 67, 4]], [[0, 69, 2], [3, 72, 2], [6, 74, 2], [9, 78, 6]],
];
const CHORD = [[55, 58, 62], [55, 58, 62], [51, 55, 58], [50, 54, 57], [55, 58, 62], [58, 62, 65], [51, 55, 58], [50, 54, 57]];
// The pulse of a chase: one bar of sixteenths over each chord.
const RUNS = [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 1, 2, 1];

export class Music {
  /** sound: src/audio.js. Nothing sounds until its speaker is open, which a browser allows only after a touch or a key. */
  constructor(sound) { this.sound = sound; this.mode = 'off'; this.heat = 0; this.vol = .5; this.at = 0; this.step = 0; this.timer = null; }
  /** 'title' bells and pad, 'run' the whole band, 'off' silence. */
  set(mode) { if (mode === this.mode) return; this.mode = mode; if (mode === 'off') this.fade(0, .4); else { this.fade(this.vol, mode === 'title' ? 1.5 : .3); this.pump(); } if (mode === 'off') { clearInterval(this.timer); this.timer = null; } else if (!this.timer) this.timer = setInterval(() => this.pump(), 35); }
  /** 0 calm, 1 chased, 2 nearly caught. */
  chase(k) { this.heat = k; }
  volume(v) { this.vol = v; if (this.mode !== 'off') this.fade(v, .1); }
  fade(v, sec) { if (this.out) this.out.gain.setTargetAtTime(v, this.c.currentTime, sec / 3); }
  /** The desk: made once the game's own mixer is there. */
  open() {
    const S = this.sound, c = S.c, m = S.m; if (!c || !m) return false; if (this.c === c) return true; this.c = c;
    const out = this.out = c.createGain(); out.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; out.connect(comp).connect(m.out);
    const n = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); let s = 22222; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    const k = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; k[i] = Math.tanh(x * 2.6); } this.drive = k;
    // a little room for the bell: two short echoes
    const dl = c.createDelay(.6), fb = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = STEP * 3; fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 2400; dl.connect(lp).connect(fb).connect(dl); lp.connect(out); this.echo = dl;
    this.at = 0; if (this.mode !== 'off') this.fade(this.vol, .6); return true;
  }
  /** Writes the next half second of music into the speaker's diary. That far ahead, a picture that takes a while to draw does not make the band stumble. */
  pump() {
    if (this.mode === 'off' || !this.open()) return; const c = this.c; if (c.state !== 'running') return; const now = c.currentTime;
    if (!this.at) this.at = now + .08; else if (this.at < now + .03) { const n = Math.ceil((now + .05 - this.at) / STEP); this.at += n * STEP; this.step = (this.step + n) % (BARS * 16); } // fell behind (a hidden tab, a slow phone): leave those notes out and come back in on time
    while (this.at < now + AHEAD) { this.play(this.step, this.at); this.at += STEP; this.step = (this.step + 1) % (BARS * 16); }
  }
  play(n, t) {
    const bar = n >> 4, s = n & 15, run = this.mode === 'run', hot = run ? this.heat : 0, round = this.round = s === 0 && bar === 0 ? (this.round || 0) + 1 : this.round || 0;
    if (s === 0) this.pad(CHORD[bar], t, STEP * 16, run ? .028 : .04);
    if (!run || round % 4 !== 3 || bar > 3) for (const [a, m, l] of BELL[bar]) if (a === s) this.bell(m, t, l * STEP, run ? .075 : .06); // every fourth time round the tune rests for four bars
    if (!run) { if (s === 0 && bar % 2 === 0) this.sub(CHORD[bar][0] - 12, t, STEP * 10, 0, .2); return; }
    for (const [a, m, l, g] of BASS[bar]) if (a === s) { this.sub(m, t, l * STEP, g, .34); if (s !== 8) this.kick(t, .5); }
    if (s === 8) this.clap(t, .3); if (s === 15 && (bar === 3 || bar === 7)) this.clap(t, .12);
    if (hot >= 1 && bar === 7 && s >= 12) this.clap(t, .1 + (s - 12) * .05);
    // hats: eighths, sixteenths when chased, and a roll to end some bars
    const roll = (bar === 1 && s >= 14) || (bar === 5 && s >= 12) || (bar === 3 && s >= 13);
    if (roll) { const k = bar === 3 ? 3 : 2; for (let i = 0; i < k; i++) this.hat(t + i * STEP / k, .05 + i * .012, .03); }
    else if (s % 2 === 0 || hot >= 1) this.hat(t, s % 4 === 0 ? .07 : .045, .035);
    if (s === 6 && (bar === 2 || bar === 6)) this.hat(t, .06, .22);
    if (hot >= 1) this.stab(CHORD[bar][RUNS[s]] + 12, t, hot >= 2 ? .05 : .034, hot >= 2 ? 2600 : 1500);
  }
  env(g, t, v, a, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  /** The sub bass: a sine pushed into a soft clip so that small speakers hear it too, with a slide. */
  sub(m, t, len, glide, v) { const c = this.c, o = c.createOscillator(), g = c.createGain(), w = c.createWaveShaper(), f = hz(m); w.curve = this.drive; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); if (glide) { o.frequency.setValueAtTime(f, t + len * .45); o.frequency.exponentialRampToValueAtTime(hz(m + glide), t + len * .95); } this.env(g, t, v, .006, len + .25); o.connect(w).connect(g).connect(this.out); o.start(t); o.stop(t + len + .4); }
  kick(t, v) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); this.env(g, t, v, .002, .16); o.connect(g).connect(this.out); o.start(t); o.stop(t + .25); }
  burst(t, v, len, type, f, q = 1) { const c = this.c, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; this.env(g, t, v, .001, len); n.connect(b).connect(g).connect(this.out); n.start(t, (t * 7.13) % .7, len + .1); }
  clap(t, v) { for (const d of [0, .011, .024]) this.burst(t + d, v * (d ? .6 : 1), d === .024 ? .17 : .03, 'bandpass', 1500, .9); const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(170, t + .08); this.env(g, t, v * .5, .001, .1); o.connect(g).connect(this.out); o.start(t); o.stop(t + .15); }
  hat(t, v, len) { this.burst(t, v, len, 'highpass', 7800); }
  /** The bell: one oscillator ringing another, a clear strike that dies away into its echo. */
  bell(m, t, len, v) { const c = this.c, o = c.createOscillator(), k = c.createOscillator(), kg = c.createGain(), g = c.createGain(), f = hz(m); o.frequency.value = f; k.frequency.value = f * 3.01; kg.gain.setValueAtTime(f * 2.2, t); kg.gain.exponentialRampToValueAtTime(f * .2, t + .3); k.connect(kg).connect(o.frequency); this.env(g, t, v, .003, Math.max(.5, len * 1.6)); o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(t); k.start(t); o.stop(t + len * 1.6 + .7); k.stop(t + len * 1.6 + .7); }
  pad(notes, t, len, v) { const c = this.c, lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(950, t + len * .5); lp.frequency.linearRampToValueAtTime(500, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .3); g.gain.setValueAtTime(v, t + len - .25); g.gain.linearRampToValueAtTime(0, t + len + .1); lp.connect(g).connect(this.out); for (const m of notes) for (const d of [-6, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + len + .15); } }
  stab(m, t, v, cut) { const c = this.c, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'square'; o.frequency.value = hz(m); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 3; this.env(g, t, v, .002, STEP * .8); o.connect(lp).connect(g).connect(this.out); o.start(t); o.stop(t + STEP + .05); }
}
