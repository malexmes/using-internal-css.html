// London Phone Snatcher: the small sounds of a run, made in code and sent to the game's own mixer (src/sound/mixer.js).
export class Sfx {
  constructor(sound) { this.sound = sound; }
  get ok() { const S = this.sound; return !!(S.c && S.m && S.c.state === 'running'); }
  tone(f, f2, len, v, type = 'sine', at = 0) { if (!this.ok) return; const c = this.sound.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(this.sound.m.ui); o.start(t); o.stop(t + len + .05); }
  hiss(len, v, f, at = 0, type = 'bandpass') { if (!this.ok) return; const c = this.sound.c, t = c.currentTime + at; this.n ||= (() => { const b = c.createBuffer(1, c.sampleRate / 2, c.sampleRate), d = b.getChannelData(0); let s = 4321; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } return b; })(); const n = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.n; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f * 2.4, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(q).connect(g).connect(this.sound.m.ui); n.start(t, 0, len + .05); }
  /** A hand closes on a phone; `chain` grabs in a row lift the note. */
  grab(chain = 0) { const k = 2 ** (Math.min(chain, 8) / 12); this.hiss(.09, .09, 1800); this.tone(520 * k, 1560 * k, .09, .07, 'triangle'); this.tone(1318 * k, 1318 * k, .22, .05, 'sine', .07); this.tone(1976 * k, 1976 * k, .3, .045, 'sine', .13); }
  kept() { this.tone(210, 120, .2, .09, 'sawtooth'); this.tone(160, 90, .22, .07, 'square', .05); }
  whiff() { this.hiss(.16, .06, 700); }
  knock() { this.tone(140, 60, .2, .12, 'triangle'); }
  /** The first notes of a siren, as a warning. */
  /** The courier shouts. */
  shout() { this.tone(430, 560, .08, .08, 'sawtooth'); this.tone(560, 380, .17, .08, 'sawtooth', .09); }
  alert() { for (let i = 0; i < 2; i++) { this.tone(660, 990, .16, .06, 'square', i * .34); this.tone(990, 660, .16, .06, 'square', i * .34 + .17); } }
  lost() { this.tone(660, 440, .25, .05, 'triangle'); this.tone(440, 330, .35, .05, 'triangle', .2); }
  /** The till. */
  bank(n = 3) { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, .5, .06, 'triangle', i * .07)); for (let i = 0; i < Math.min(n, 8); i++) this.tone(2637, 2637, .07, .03, 'square', .34 + i * .06); this.hiss(.3, .03, 5200, .3, 'highpass'); }
  shut() { this.tone(196, 185, .18, .08, 'square'); this.tone(196, 185, .18, .08, 'square', .22); }
  nicked() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * .97, .34, .09, 'sawtooth', i * .2)); this.tone(70, 40, .7, .16, 'sine', .8); }
  beep(high) { this.tone(high ? 1320 : 660, high ? 1320 : 660, high ? .5 : .14, .08, 'square'); }
  tick() { this.tone(1760, 1760, .04, .035, 'square'); }
  time() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, .3, .06, 'triangle', i * .11)); }
  spill() { this.hiss(.4, .07, 400); this.tone(300, 80, .4, .07, 'sawtooth'); }
  /** The struggle: a tug on the phone, higher as it comes away (k: 0 to 1). Then a fist through the air, a forearm in its way, one that lands, and a shove. */
  tug(k = 0) { this.tone(190 + k * 260, 160 + k * 260, .07, .08, 'square'); this.hiss(.05, .05, 900); }
  swing() { this.hiss(.24, .07, 480); }
  block() { this.tone(150, 110, .09, .1, 'square'); this.hiss(.06, .08, 1400); }
  hit() { this.tone(120, 45, .22, .16, 'sine'); this.hiss(.1, .12, 300, 0, 'lowpass'); this.tone(700, 240, .25, .04, 'sawtooth', .05); }
  shove() { this.hiss(.2, .09, 600); this.tone(260, 520, .16, .07, 'triangle', .03); }
}
