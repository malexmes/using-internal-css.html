// London Phone Snatcher: the struggle. On some grabs the owner holds on, and for a moment it is a tug of war: a quick-time event, won with the Pull button.
// Lose it to somebody who can look after themselves and they pull the rider off the bike and square up: dodge or block what they throw, then shove them off. Take two and the rider is down, and it is the rider who is robbed.
// All of it gets harder with every phone taken (LEVEL in rules.js): owners hold on more often and harder, more of them fight, they throw more, faster and in twos and threes, and a lost fight costs more.
// It is slapstick. Nobody is hurt, the rider only ever dodges, blocks and shoves, and pensioners, children, parents and anybody with a pram or on a bench never fight.
// The numbers are STRUGGLE and FIGHT in rules.js, the words QTE in copy.js, the buttons Hud.qte() in hud.js.
import { clamp, angleTo } from '../data.js';
import { HOLD, GRIP } from '../people/pose.js';
import { STRUGGLE, FIGHT, at } from './rules.js';
import { QTE } from './copy.js';

// what arms do in a fight: fists up, a fist drawn back, a straight arm, two open hands (src/people/pose.js explains the numbers)
Object.assign(HOLD, { guard: { p: [-.11, .03, .23], n: [-1, .1, 0], e: [.35, -1, -.1], f: [0, 1, .2] }, windup: { p: [.06, -.08, -.04], n: [-1, 0, 0], e: [.5, -.4, -1], f: [0, .25, 1] }, jab: { p: [-.15, .03, .6], n: [0, -1, 0], e: [.7, -.7, 0], f: [0, 0, 1] }, shove: { p: [-.1, -.04, .56], n: [0, .1, 1], e: [.7, -.8, 0], f: [0, 1, .1] } });
Object.assign(GRIP, { guard: [.9, 1.3], windup: [.95, 1.35], jab: [.95, 1.35], shove: [-.15, -.1] });

const DIRS = ['left', 'right', 'block'], PHONES = ['phone', 'phoneL'];
/** Who will fight for a phone. */
export const fighter = p => !FIGHT.never.test(p.id || '') && !p.sit && p.R !== 'push' && p.L !== 'push';

export class Struggle {
  /**
   * g: what the game was given (index.js). rnd: the run's dice.
   * tell: what the game makes of it: { tap(k), won(c), kept(c), pulled(c), swing(k), parried(k, open), struck(), beaten(p), free(how) }.
   * `on` is where it has got to: 'tug', then for a fight 'come' (they walk over while the rider gets up), 'beat' (a pause), 'swing' (dodge or block now), 'open' (shove now), 'down' (the rider is on the floor again).
   * `k` is how hard this one is, 0 to 1: how far into the run the grab was made.
   */
  constructor(g, tell, rnd) { this.g = g; this.tell = tell; this.rnd = rnd; this.on = null; this.hits = 0; this.k = 0; }
  /** How fast the world runs meanwhile. */
  get pace() { const k = this.on; return k === 'tug' ? STRUGGLE.slow : k === 'swing' || k === 'open' || k === 'beat' ? FIGHT.slow : 1; }
  /** A fight, as opposed to the tug before it. */
  get fight() { return !!this.on && this.on !== 'tug'; }
  arms(p, L, R) { p.L = L; p.R = R; if (p.s0) { p.s0.L = L; p.s0.R = R; } }
  /** The crowd lets go of them, or takes them back (src/people.js: a guest is moved by somebody else). */
  guest(on) { const p = this.p; if (!p) return; p.guest = on; if (on) return; p.ox = p.x; p.oz = p.z; p.gv = p.skew = 0; if (p.mode === 'walk' && !p.lead && p.e !== undefined) p.s = this.g.streets.along(p.e, p.x, p.z); }

  /** The owner holds on. c: the grab: { p, s, h, up, at, seen, speed }. k: how hard, 0 to 1. lvl: the level, for the display. */
  start(c, k = 0, lvl = 1) {
    if (this.on) return false; const who = c.up ? 'up' : 'down', bike = this.g.bike; this.c = c; this.p = c.p; this.k = k; this.lvl = lvl; this.t = 0; this.held = null; this.hits = 0; this.i = 0; this.run = 0; this.pose = 0; this.word = '';
    if (this.rnd() < STRUGGLE.mashOdds) { this.kind = 'mash'; this.need = Math.round(at(STRUGGLE.taps[who], k)); this.taps = 0; this.w = at(STRUGGLE.seconds, k); } else { this.kind = 'time'; this.zone = at(STRUGGLE.zone[who], k); this.sweep = at(STRUGGLE.sweep, k); this.mid = .25 + this.rnd() * .55; this.w = this.sweep * STRUGGLE.sweeps; this.needle = 0; }
    this.on = 'tug'; this.guest(true); bike.v = Math.sign(bike.v) * Math.min(Math.abs(bike.v), STRUGGLE.drag); return true;
  }
  /** A button: 'pull' (which is also the shove), 'left', 'right' or 'block'. */
  press(k) {
    const on = this.on; if (!on || this.t < .14) return; // a thumb still coming down from the grab is not an answer
    if (on === 'tug' && k === 'pull') { if (this.kind === 'mash') { this.tell.tap(++this.taps / this.need); if (this.taps >= this.need) this.win(); } else Math.abs(this.needle - this.mid) <= this.zone / 2 ? this.win() : this.lose(); }
    else if (on === 'swing' && DIRS.includes(k)) k === this.want ? this.parry(k) : this.struck();
    else if (on === 'open' && k === 'pull') this.shove();
  }
  /** The rider's hands are full: nothing steers or pedals, and the keys held become buttons. */
  drive(I, K) {
    if (!this.on) return; I.go = I.sprint = I.hop = false; I.steer = 0; I.brake = this.on === 'tug'; I.grip = 1; I.brakeHeld = 0;
    const now = { left: !!K.left, right: !!K.right, block: !!K.brake }; if (this.held) for (const k of DIRS) if (now[k] && !this.held[k]) this.press(k); this.held = now;
  }
  /** One step. real: seconds on the wall, dt: seconds in the game, off: how the rider is off the bike, if she is (src/spill.js). */
  update(real, dt, off) {
    const k = this.on; if (!k) return; const p = this.p; this.t += real; if (this.pose > 0 && (this.pose -= real) <= 0) this.settle();
    if (k === 'tug') { if (off || p.gone || p.down) return this.stop(); if (this.kind === 'time') { const u = this.t / this.sweep % 2; this.needle = u < 1 ? u : 2 - u; } if (this.t >= this.w) this.lose(); return; }
    if (k === 'down') { if (off !== 'fall' || this.t > 9) this.finish(); return; } // up again, or back on the bike
    if (k === 'beat' && this.gone) { if (this.t >= this.w) this.after(); return; } // they are on the floor: nothing left to square up to
    if (!off || !this.g.spill.p || p.gone || p.down) return this.free('off'); // broken up by something else
    this.face(real, dt);
    if (k === 'come') { if (off === 'foot' && this.d < FIGHT.reach + .4) this.beat(.6 - .3 * this.k, () => this.swing(0)); else if (this.t > FIGHT.patience) this.free('far'); return; }
    if (off !== 'foot') return this.free('fell'); // a car got there first
    if (this.t < this.w) return; if (k === 'beat') this.after(); else if (k === 'swing') this.struck(); else if (k === 'open') { this.run = 0; this.next(); }
  }
  /** They close in, and the two face each other with the camera round to one side. */
  face(real, dt) {
    const p = this.p, sp = this.g.spill, R = sp.p; let dx = R.x - p.x, dz = R.z - p.z; const d = this.d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; this.n = [dx, dz]; // from them to the rider
    p.yaw += clamp(angleTo(p.yaw, Math.atan2(dx, -dz)), -1, 1) * Math.min(1, dt * 12); const gap = d - FIGHT.reach, s = clamp(gap * 4, -1.5, at(FIGHT.walk, this.k)) * dt; if (Math.abs(gap) > .05) { p.x += dx * s; p.z += dz * s; this.g.streets.resolve(p, .3); }
    if (sp.on === 'foot') { const a = Math.atan2(-dx, dz); R.yaw += clamp(angleTo(R.yaw, a), -1, 1) * Math.min(1, real * 10); sp.a += angleTo(sp.a, a + FIGHT.view) * (1 - Math.exp(-real * 3)); }
  }
  settle() { const sp = this.g.spill; if (this.p?.guest && this.fight) this.arms(this.p, 'guard', 'guard'); if (sp.arms) sp.arms = ['guard', 'guard']; }
  /** A pause, and what comes after it. */
  beat(sec, after) { this.on = 'beat'; this.t = 0; this.w = sec; this.after = after; }
  /** They throw one: the rider has `w` seconds to dodge the right way or block. Each is quicker than the last. */
  swing(i) { this.i = i; this.want = DIRS[Math.floor(this.rnd() * 3) % 3]; this.w = at(FIGHT.window, this.k) * FIGHT.quicker ** i; this.t = 0; this.pose = 0; this.word = ''; this.on = 'swing'; this.arms(this.p, 'guard', 'windup'); this.tell.swing(this.want); }
  next() { this.i + 1 < this.most ? this.swing(this.i + 1) : this.free('backed'); }
  /** It misses, or lands on a forearm. Enough of those in a row and there is a moment to shove; until then the next one is already on its way. */
  parry(k) {
    const sp = this.g.spill, [nx, nz] = this.n; this.arms(this.p, 'guard', 'jab'); this.pose = .3; if (k !== 'block') { const s = k === 'left' ? -1 : 1; sp.vel[0] += nz * s * FIGHT.step; sp.vel[1] -= nx * s * FIGHT.step; } // a step to her own left or right
    const open = ++this.run >= this.chain; this.tell.parried(k, open); if (open) { this.on = 'open'; this.t = 0; this.w = at(FIGHT.shove, this.k); } else { this.word = QTE.more; this.beat(.3, () => this.next()); }
  }
  /** It lands. The second one puts the rider on the floor. */
  struck() {
    const g = this.g, sp = g.spill, [nx, nz] = this.n, punch = at(FIGHT.punch, this.k); this.arms(this.p, 'guard', 'jab'); this.pose = .35; this.hits++; this.run = 0; g.jar.hit(.5, .03, [nx, nz]);
    if (this.hits < FIGHT.beaten) { sp.vel[0] += nx * punch; sp.vel[1] += nz * punch; this.word = QTE.again; this.tell.struck(); return this.beat(.75 - .35 * this.k, () => this.next()); }
    const p = this.p; this.on = 'down'; this.t = 0; sp.arms = null; sp.start({ n: [nx, nz], by: [nx * punch, nz * punch] }); this.tell.beaten(p); this.leave();
  }
  /** Two hands in the chest and they go over backwards: the rider is free. */
  shove() {
    const g = this.g, sp = g.spill, p = this.p, [nx, nz] = this.n; sp.arms = ['shove', 'shove']; sp.vel[0] -= nx * 1.6; sp.vel[1] -= nz * 1.6; this.arms(p, null, null); this.guest(false); g.traffic.people.toss(p, [-nx * FIGHT.push, 1.5, -nz * FIGHT.push]); if (!p.down) { p.x -= nx * .7; p.z -= nz * .7; } // the crowd gets them up again by itself
    this.gone = true; this.word = QTE.free; this.tell.free('shoved'); this.beat(.6, () => this.finish());
  }
  win() { const c = this.c; this.guest(false); this.finish(); this.tell.won(c); }
  /** The tug is lost. Somebody who will fight pulls the rider off, the more surely the further into the run it is; anybody else just keeps the phone. */
  lose() {
    const c = this.c, p = this.p, g = this.g, k = this.k, bike = g.bike, sp = g.spill, B = bike.pos; let nx = B.x - p.x, nz = B.z - p.z; const d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d;
    if (!fighter(p) || this.rnd() > at(STRUGGLE.fights, k) || !sp.ready || !sp.start({ n: [nx, nz], by: [-nx * FIGHT.pull, -nz * FIGHT.pull], was: Math.min(Math.abs(bike.v), 2) })) { this.guest(false); this.finish(); return this.tell.kept(c); }
    this.on = 'come'; this.t = 0; this.n = [nx, nz]; this.d = d; this.most = Math.round(at(FIGHT.swings, k)); this.chain = Math.floor(at(FIGHT.chain, k) + .1); this.run = 0;
    p.has = p.has.filter(h => !PHONES.includes(h)); this.arms(p, 'guard', 'guard'); sp.arms = ['guard', 'guard']; this.tell.pulled(c); // the phone goes in a pocket and the fists come up
  }
  /** It is over without a winner: they back off, or something else broke it up. */
  free(how) { this.leave(); this.finish(); this.tell.free(how); }
  leave() { const p = this.p; if (p?.guest) { this.arms(p, null, null); this.guest(false); } }
  finish() { const sp = this.g.spill; sp.arms = null; this.on = null; this.p = this.c = null; this.gone = false; this.pose = 0; }
  /** Called off at once and without a word: the run ended, or began again. */
  stop() { if (!this.on) return; if (this.on === 'tug') this.guest(false); else this.leave(); this.finish(); }
  /** What the display shows (Hud.qte): the words, the bar, which button is wanted and how long is left, 0 to 1. */
  view() {
    const k = this.on; if (!k) return null; const left = clamp(1 - this.t / this.w, 0, 1), lvl = this.lvl;
    if (k === 'tug') return this.kind === 'mash' ? { pad: 'tug', kind: 'mash', title: QTE.tug, lvl, say: QTE.mash, k: this.taps / this.need, left, want: 'pull', go: QTE.pull } : { pad: 'tug', kind: 'time', title: QTE.tug, lvl, say: QTE.time, needle: this.needle, zone: [this.mid - this.zone / 2, this.mid + this.zone / 2], left, want: 'pull', go: QTE.pull };
    const o = { pad: 'fight', kind: 'fight', title: QTE.fight, lvl, hits: this.hits, most: FIGHT.beaten, run: this.run, chain: this.chain, go: QTE.shove, left: 0, want: '', say: QTE.ready };
    if (k === 'come') o.say = QTE.up; else if (k === 'swing') { o.say = QTE[this.want]; o.want = this.want; o.left = left; } else if (k === 'open') { o.say = QTE.now; o.want = 'pull'; o.left = left; } else if (k === 'down') o.say = QTE.down; else if (this.word) o.say = this.word;
    return o;
  }
}
