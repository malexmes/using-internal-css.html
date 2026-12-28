// London Phone Snatcher: how wanted the rider is, and who comes after them.
// Both kinds of pursuer are ordinary traffic (src/traffic.js) with `chase` set: they keep to the road, take the shortest way a car may drive, and run the lights.
//   Police cars: once one is near, the collar closes. When it is shut the run is over.
//   The spotter: a delivery rider on a moped with a camera on his helmet. He cannot arrest anybody. He shouts, so that everybody near looks up from their phone, and if he stays close for long enough the rider is on camera and the heat jumps.
import { clamp, lerp } from '../data.js';
import { HEAT, POLICE, SPOTTER, at } from './rules.js';

export class Heat {
  /** traffic: src/traffic.js. few: fewer cars, for a phone. */
  constructor(traffic, few) { this.traffic = traffic; this.few = few; const kind = id => traffic.types.findIndex(t => t.id === id); this.kind = kind('police_car'); this.moped = kind('delivery_moped'); this.reset(); }
  reset() { this.calm = 0; this.hard = 0; this.level = 0; this.since = 99; this.collar = 0; this.near = 1e9; this.tick = 0; this.hunted = false; this.met = new WeakSet(); this.spotter = null; this.film = 0; this.spotNear = 1e9; this.spotFar = 0; this.spotRest = 0; this.shoutT = 0; this.standDown(); }
  /** The whole level, 0 to 5. */
  get whole() { return Math.min(HEAT.most, Math.floor(this.level + 1e-6)); }
  /** What the police are like now: every whole level of heat makes them faster, keener and quicker to make an arrest (POLICE in rules.js). */
  get force() { const n = this.whole, P = POLICE, k = this.hard; return { speed: P.speed[n] + at(P.faster, k), accel: P.accel[n], near: P.near[n] + at(P.wider, k), quick: P.quick[n] * at(P.keener, k), spawnNear: P.spawnNear[n] - at(P.nearer, k), cars: P.cars[n] + (P.cars[n] ? Math.round(at(P.more, k)) : 0) }; }
  /** Heat is never below this: the further into a run, the less the police forget (and a tracked phone keeps it up too). */
  floor(tracked) { return Math.max(at(HEAT.floor, this.hard), tracked ? HEAT.trackedFloor : 0); }
  /** Cashing in takes the heat down, as far as it will go. */
  ease(n, tracked) { this.level = Math.max(Math.min(this.level, this.floor(tracked)), this.level - n); }
  /** The police cars in pursuit. */
  get chasing() { return this.traffic.v.filter(v => v.chase && !v.gone && v !== this.spotter); }
  /** A crime, and how much it is worth. The further into a run, the more of it is seen. */
  add(n) { this.level = clamp(this.level + n * at(HEAT.seen, this.hard), 0, HEAT.most); this.since = 0; }
  /** Let go with a warning: everybody stands down, and for `calm` seconds nobody new is sent. */
  letOff(calm) { this.level = 0; this.since = 0; this.hunted = false; this.calm = calm; this.spotRest = calm; this.standDown(); }
  /** Every pursuer becomes ordinary traffic again. */
  standDown() { for (const v of this.traffic.v) if (v.chase) this.release(v); this.spotter = null; this.film = 0; this.collar = 0; }
  send(v, R, siren) { v.chase = R.speed; v.kick = R.accel; v.state.siren = siren ? 1 : 0; v.think = 0; v.stuck = 0; if (v.way.length > 1) { v.way.length = 1; v.turns.length = 2; } v.end = 0; return v; }
  release(v) { v.chase = 0; v.state.siren = 0; }
  /** Somebody for the job: the nearest of that kind not yet in pursuit, or a new one from round the corner. */
  find(kind, B, near) { if (kind < 0) return null; const T = this.traffic, d = v => Math.hypot(v.x - B.x, v.z - B.z), free = T.v.filter(v => v.t === kind && !v.chase && !v.loose && !v.gone && d(v) > 30 && d(v) < 240).sort((a, b) => d(a) - d(b))[0]; return free || T.spawnCar(B.x, B.z, near, kind) || null; }
  /**
   * One step. B: the bike's place. carrying: phones in the bag. tracked: one of them tells its owner where it is. afoot: the rider is off the bike. hard: how far into the run it is, 0 to 1 (rules.js: hardness).
   * Returns what happened, in order: 'patrol', 'pursuit', 'lost', 'nicked', and for the spotter 'spotter', 'shout', 'filmed', 'shook'.
   */
  update(dt, B, { carrying = 0, tracked = false, afoot = false, hard = 0 } = {}) {
    this.hard = hard; this.level = Math.max(this.level, at(HEAT.floor, hard)); const T = this.traffic, d = v => Math.hypot(v.x - B.x, v.z - B.z), news = [], F = this.force, rest = at(SPOTTER.rest, hard);
    this.since += dt; if (tracked) this.level = Math.min(HEAT.most, this.level + HEAT.tracked * dt);
    if (this.calm > 0) { this.calm -= dt; this.collar = 0; this.near = this.spotNear = 1e9; return news; }
    const chasing = this.chasing; let near = 1e9; for (const v of chasing) near = Math.min(near, d(v)); this.near = near;
    // the spotter
    let sp = this.spotter; if (sp && (sp.gone || !sp.chase || sp.loose)) sp = this.spotter = null;
    if (sp) {
      const ds = this.spotNear = d(sp);
      if (ds < SPOTTER.shoutRange && (this.shoutT -= dt) <= 0) { this.shoutT = SPOTTER.shoutEvery; news.push('shout'); }
      if (ds < SPOTTER.filmRange) this.film += dt / at(SPOTTER.filmSeconds, hard); else this.film = Math.max(0, this.film - dt * .2);
      this.spotFar = ds > SPOTTER.loseRange ? this.spotFar + dt : 0;
      if (this.film >= 1) { this.add(SPOTTER.heat); this.dismiss(rest); news.push('filmed'); } else if (this.spotFar > SPOTTER.loseSeconds) { this.dismiss(rest * .6); news.push('shook'); }
    } else { this.spotNear = 1e9; this.film = Math.max(0, this.film - dt * .5); }
    if (this.since > HEAT.grace && near > HEAT.coolRange && this.spotNear > HEAT.coolRange) this.level = Math.max(Math.min(this.level, this.floor(tracked)), this.level - HEAT.cool / at(HEAT.slower, hard) * dt);
    // the collar
    if (near < F.near) this.collar += dt / lerp(POLICE.catchSlow, POLICE.catchFast, 1 - near / F.near) * F.quick * (afoot ? POLICE.afoot : 1);
    else if (afoot && near < POLICE.afootRange) this.collar += dt / POLICE.catchSlow * F.quick * POLICE.afoot;
    else this.collar = Math.max(0, this.collar - POLICE.drain * dt);
    if (this.collar >= 1) { this.collar = 1; news.push('nicked'); return news; }
    // twice a second: who is sent, who is called off
    if ((this.tick -= dt) > 0) return news; this.tick = .5;
    for (const v of T.v) if (v.chase) { v.stuck = v.v < .4 && d(v) > 30 ? (v.stuck || 0) + .5 : 0; if (v.stuck > 9) { this.release(v); if (v === this.spotter) this.spotter = null; } } // boxed in somewhere: somebody else takes over
    if (this.spotter && this.level < .15) this.dismiss(rest * .5); // nothing left to film
    if (!this.spotter && (this.spotRest -= .5) <= 0 && this.level >= SPOTTER.from) { const v = this.find(this.moped, B, SPOTTER.spawnNear); if (v) { this.spotter = this.send(v, SPOTTER, false); this.spotFar = 0; this.shoutT = 1; news.push('spotter'); } }
    if (this.kind < 0) return news; const cars = T.v.filter(v => v.t === this.kind && !v.loose && !v.gone), want = Math.min(F.cars, this.few ? POLICE.phoneMost : 9), now = this.chasing; for (const v of now) { v.chase = F.speed; v.kick = F.accel; } // those already after the rider drive as hard as the heat is now
    if (carrying && this.level < 2) for (const v of cars) if (!v.chase && !this.met.has(v) && d(v) < at(HEAT.patrolRange, hard)) { this.met.add(v); this.add(HEAT.patrol); news.push('patrol'); break; }
    if (now.length < want) { const v = this.find(this.kind, B, F.spawnNear); if (v) this.send(v, F, true); } else if (now.length > want) this.release(now.sort((a, b) => d(b) - d(a))[0]);
    const hunted = this.chasing.length > 0; if (hunted && !this.hunted) news.push('pursuit'); else if (!hunted && this.hunted) { news.push('lost'); this.collar = 0; } this.hunted = hunted;
    return news;
  }
  /** The spotter gives up, for `rest` seconds. */
  dismiss(rest) { if (this.spotter) this.release(this.spotter); this.spotter = null; this.film = 0; this.spotFar = 0; this.spotRest = rest; }
}
