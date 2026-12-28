// London Phone Snatcher: the game played on top of the city. A run lasts five minutes: ride past people who hold a phone, take it, and get the bag to a fence before the police get to you.
// This file is the referee. The numbers are in rules.js, the words in copy.js, the display in hud.js. main.js calls drive(), update(), frame() and backdrop() once a step; nothing else in the city knows this game exists.
import { clamp, damp, project, angleTo } from '../data.js';
import { region } from '../region.js';
import { PIECES } from '../pieces.js';
import { RUN_SECONDS, LET_OFF, REACH, PAY, ALERT_ODDS, HEAT, POLICE, SPOTTER, DROP, SPILL_LOSES, STRUGGLE, FIGHT, LEVEL, hardness, level, at } from './rules.js';
import { SHOUTS, KEPT, KNOCKED, SPOTTED, TUG, SQUARE, TAUNTS, LEVELS, SAY, ENDS, RANKS, PATCHES, RIDERS, TIPS } from './copy.js';
import { inReach, about, handset, state, doing, who, take, startle, witnesses, alarm, holds } from './marks.js';
import { Heat } from './heat.js';
import { Drops } from './drops.js';
import { Hud, money } from './hud.js';
import { Music } from './music.js';
import { Sfx } from './sfx.js';
import { Double } from './double.js';
import { Struggle } from './struggle.js';
import './snatch.css';

const KEY = 'london-phone-snatcher', TIMES = ['morning', 'noon', 'golden', 'night'], TIME_NAMES = { morning: 'Morning', noon: 'Midday', golden: 'Golden hour', night: 'Night' }, QUALITY = ['auto', 'low', 'medium', 'high'], MUSIC = ['on', 'own', 'off'];
const pickFrom = (L, r) => L[Math.floor(r * L.length) % L.length];
/** The patches that can be played: one that lies in a piece of map (src/pieces.js) is offered only once that piece is part of the build. */
const HERE = PATCHES.filter(p => !p.piece || PIECES.some(q => q.id === p.piece));
const KEYS = '<ul class="keys">' + [['Space', 'Snatch, and Pull or Shove in a struggle'], ['E', 'Snatch'], ['W', 'Pedal'], ['A D', 'Steer. Dodge left and right, in a fight'], ['S', 'Brake, then roll back. Block, in a fight'], ['Shift', 'Boost, while the battery lasts'], ['X', 'Hop'], ['C', 'Skid'], ['B', 'Bell'], ['Q', 'Look behind'], ['V', 'Change view'], ['R', 'Back to the street'], ['T', 'Next time of day'], ['H', 'Hide the display'], ['Esc', 'Pause']].map(([k, t]) => `<li>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}${t}</li>`).join('') + '</ul><p style="margin-top:18px">Arrow keys work too. On a touchscreen the bike pedals by itself: slide a thumb anywhere to steer, and use the buttons on the right.</p>';

export class Snatch {
  /** g: what main.js hands over: { A, ui, bike, streets, traffic, sound, scene, camera, spill, jar, K, root, few, still(on), mode(), flying() } */
  constructor(g) {
    this.g = g; this.state = 'off'; let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {} this.saved = Object.assign({ best: {}, runs: 0, total: 0, phones: 0, music: 'on', patch: HERE[0].id, rider: RIDERS[0].id }, s);
    this.heat = new Heat(g.traffic, g.few); this.drops = new Drops(g.scene, g.streets); this.music = new Music(g.sound); this.sfx = new Sfx(g.sound); this.audio(); this.double = new Double(g.bike, g.prepare); this.double.set(this.rider);
    this.hud = new Hud(g.root, {
      wake: () => g.sound.start(), start: id => this.start(id), again: () => this.start(this.patch.id), menu: () => this.title(), free: () => this.free(), pause: () => g.A.pause(), grab: () => g.A.key('snatch'), hop: () => g.A.key('hop'), view: () => g.A.key('view'), hold: (k, v) => g.A.hold(k, v), fight: k => { if (this.state === 'run' && g.mode() === 'ride') this.struggle.press(k); },
      music: () => { this.saved.music = MUSIC[(MUSIC.indexOf(this.saved.music) + 1) % 3]; this.save(); this.audio(); return this.saved.music; },
      quality: () => { const u = g.ui.saved, k = QUALITY[(QUALITY.indexOf(u.quality) + 1) % 4]; u.quality = k; g.A.quality(k); g.ui.save(); return k; },
      time: () => { const u = g.ui.saved, k = TIMES[(TIMES.indexOf(u.time) + 1) % 4]; u.time = k; g.A.weather(); return TIME_NAMES[k]; },
      credits: () => this.credits(), rider: id => { this.saved.rider = id; this.save(); this.double.set(this.rider); },
    });
    this.struggle = new Struggle(g, this.rulings(), () => this.rnd()); this.tune = { LEVEL, REACH, PAY, HEAT, POLICE, SPOTTER, STRUGGLE, FIGHT }; /* the numbers, for whoever wants to try others from the console: LDN.snatch.tune */ /* the numbers of rules.js, to read or change from the console (LDN.snatch.tune) and in tests */ this.wrap(); this.reset(); this.seed = (Date.now() % 2147483646) + 1;
  }
  /** What the game makes of a struggle (struggle.js): the words, the sounds, and who ends up with what. */
  rulings() {
    const g = this.g, over = p => [p.x, p.y + 2.1, p.z], say = (L, p) => this.hud.pop(pickFrom(L, this.rnd()), 'say', over(p), g.camera), k = () => this.struggle.k; // how hard this one is: the further into the run, the more a lost fight costs
    return {
      tap: k => { this.sfx.tug(k); this.buzz(12); g.jar.hit(.05, 0, g.bike.fwd()); },
      won: c => { this.lift(c, STRUGGLE.bonus); this.hud.pop(SAY.won, 'clean'); },
      kept: c => this.held(c),
      pulled: c => { this.chain = 0; this.heat.add(HEAT.held + c.seen); alarm(g.traffic.people, c.p.x, c.p.z, 14); say(SQUARE, c.p); this.hud.note(...SAY.pulled, 2800); this.sfx.spill(); this.buzz(150); },
      swing: () => this.sfx.swing(),
      parried: b => { this.hud.pop(b === 'block' ? SAY.blocked : SAY.dodged, 'clean'); b === 'block' ? this.sfx.block() : this.sfx.whiff(); this.buzz(20); },
      struck: () => { const w = this.rob(Math.round(at(FIGHT.hitPhones, k())), at(FIGHT.hitCash, k())); this.hud.pop(SAY.ouch, 'bad'); this.hud.note(SAY.struck, w, 2600); this.sfx.hit(); this.buzz(160); },
      beaten: p => { const w = this.rob(99, at(FIGHT.beatenCash, k()), true); this.hud.pop(SAY.ouch, 'bad'); this.hud.note(SAY.beaten, w, 4200); say(TAUNTS, p); this.sfx.hit(); this.sfx.kept(); this.buzz(320); },
      free: how => { if (how === 'shoved') { this.heat.add(at(FIGHT.heat, this.hard)); this.hud.pop(SAY.free, 'clean'); this.hud.note(...SAY.shoved, 2200); this.sfx.shove(); this.buzz(40); } else if (how === 'backed') this.hud.note(...SAY.backed, 2200); }, // broken up by anything else: nothing to say
    };
  }
  /** A fight lost: the n best phones go, and a share of the cash when there were none to take (or as well, if `too`). Returns the words for it. */
  rob(n, share, too) {
    const L = [...this.bag].sort((a, b) => b.value - a.value).slice(0, n); for (const b of L) { this.bag.splice(this.bag.indexOf(b), 1); this.lost += b.value; } const cut = !L.length || too ? Math.floor(this.cash * share / 5) * 5 : 0; this.cash -= cut; this.lost += cut; this.fights++;
    const what = [L.length > 1 ? (this.bag.length ? `${L.length} phones` : `the bag, ${L.length} phones`) : L.length ? `the ${L[0].name}` : '', cut ? money(cut) : ''].filter(Boolean); return what.length ? `They took ${what.join(' and ')}.` : SAY.nothing;
  }
  /** main.js asks, each step, how fast the world should run: a struggle is in slow motion. real: seconds on the wall. */
  slow(real) { this.real = real; return this.state === 'run' ? this.struggle.pace : 1; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch {} }
  /** Who rides: one of RIDERS in copy.js. */
  get rider() { return RIDERS.find(r => r.id === this.saved.rider) || RIDERS[0]; }
  /** Once a picture, whatever the game is doing: whoever stands in for the city's rider is bent to her pose (double.js). */
  dress() { this.double.update(); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** A run is being set up, played or counted down: the city's own games keep out of the way. */
  get busy() { return this.state === 'brief' || this.state === 'count' || this.state === 'run'; }
  /** The game is on the glass at all, as opposed to a free ride. */
  get on() { return this.state !== 'off'; }
  get worth() { let n = 0; for (const b of this.bag) n += b.value; return n; }
  get tracked() { return this.bag.some(b => b.tracked); }
  reset() { this.nth = (this.nth || 0) + 1; /* which run this is: what one run set going must not speak in the next */ this.t = RUN_SECONDS; this.cash = 0; this.bag = []; this.chain = 0; this.chainT = 0; this.bestChain = 0; this.taken = 0; this.banks = 0; this.lost = 0; this.cool = 0; this.battery = 1; this.rest = 0; this.reach = 0; this.side = 1; this.wasOff = false; this.afoot = 0; this.told = ''; this.said30 = false; this.n = 0; this.beeped = false; this.spent = false; this.boost = 1; this.fence = null; this.shut = false; this.fights = 0; this.lastKnock = 1e9; this.struggle.stop(); this.heat.reset(); }
  /** Music as chosen. 'own' leaves the speaker to the player's own music app: no soundtrack, and where the browser lets a page say so, the effects are mixed in with it instead of stopping it. */
  audio() { const m = this.saved.music; try { if (navigator.audioSession) navigator.audioSession.type = m === 'own' ? 'ambient' : 'auto'; } catch {} this.music.set(m !== 'on' || this.state === 'off' ? 'off' : this.busy ? 'run' : 'title'); }
  /** The city's own notices stay off the glass during a run, and its menu gains this game's rows. */
  wrap() {
    const ui = this.g.ui, toast = ui.toast.bind(ui), hint = ui.hint.bind(ui), open = ui.open.bind(ui); ui.toast = (...a) => { if (!this.on) toast(...a); }; ui.hint = (h, ms) => hint(this.on ? '' : h, ms);
    ui.open = tab => { open(tab); const p = ui.panel, sec = p.querySelector('section'), nav = p.querySelector('nav'); if (!sec) return; if (this.on) for (const b of [...nav.children]) if (/^(Jobs|Fox|Album|Bike)$/.test(b.textContent)) b.remove();
      if (ui.tab === 'keys' && this.on) sec.innerHTML = KEYS; if (ui.tab !== 'ride') return; const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<span>Phone Snatcher</span>'; const add = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; row.append(b); };
      if (this.busy) { add('Restart the run', () => { this.g.A.resume(); this.start(this.patch.id); }); add('End the run', () => { this.g.A.resume(); this.end('quit'); }); } else add('Back to the title', () => { this.g.A.resume(); this.title(); }); sec.prepend(row); };
  }
  // ---- before a run
  title() {
    const g = this.g; this.state = 'title'; this.heat.standDown(); this.drops.hide(); g.root.classList.add('snatch'); g.still(true); g.ui.riding(false); this.hud.run(false); this.hud.over(false); this.hud.count(''); this.hud.title(true, this.saved, { quality: g.ui.saved.quality, patches: HERE }); this.audio(); this.pose = null;
  }
  credits() { const g = this.g; this.hud.title(false); g.still(false); g.A.pause('about'); const back = g.A.resume; g.A.resume = () => { g.A.resume = back; back(); this.title(); }; }
  /** Out of the game and into the plain city: docks, jobs and the rest. */
  free() { const g = this.g; this.struggle.stop(); this.state = 'off'; this.hud.title(false); this.hud.run(false); this.hud.over(false); g.root.classList.remove('snatch'); this.audio(); const p = g.bike.pos; g.A.land(p.x, p.z); }
  /** On a phone: at the edge of what is built. Said now and then, not every frame. */
  rim() { if (this.state !== 'run') return; const t = performance.now(); if (t < (this.rimAt || 0)) return; this.rimAt = t + 9000; this.hud.note('Edge of your patch', 'Turn back in. The fences are closer to the middle.', 2600); }
  async start(id) { self.LPS_AT?.('the start of a ride');
    if (region.on) { const W = HERE.find(p => p.id === id) || HERE[0]; if (W.id !== region.id) { // a phone holds one part of London at a time: fetch the other one, then start there
      this.saved.patch = W.id; this.save(); try { sessionStorage.setItem('lps-go', W.id); } catch {} this.hud.title(false); this.hud.note('Loading ' + W.name, 'One moment. Your phone holds one part of London at a time.', 30000); setTimeout(() => location.reload(), 400); return new Promise(() => {}); } }
    const g = this.g, P = this.patch = HERE.find(p => p.id === id) || HERE[0], [x, z] = project(P.at[0], P.at[1]); this.saved.patch = P.id; this.save(); this.reset(); this.state = 'brief'; g.root.classList.add('snatch'); this.hud.title(false); this.hud.over(false); this.hud.run(false); this.hud.count(''); this.audio();
    if (P.piece) this.hud.note('Unfolding ' + P.name, 'One moment.', 9000); g.still(true); await g.A.land(x, z, P.at[2]); if (this.state !== 'brief') return;
    if (g.mode() !== 'ride') { this.hud.note('That part of London would not load', 'Check the connection and try again.', 5000); return this.title(); }
    if (g.bike.view !== 1) g.bike.setView(1); this.drops.survey(); this.hud.noteEl.classList.add('off'); this.hud.set(this.figures());
  }
  /** How far into the run it is, 0 easy to 1 very hard, and the level that is, 1 to 5: every phone taken makes the street angrier and the police keener (LEVEL in rules.js). */
  get hard() { return hardness(this.taken); }
  get lvl() { return level(this.taken); }
  /** Heat pays: what the next phone is worth on top, as a share. */
  get premium() { return PAY.heat * this.heat.whole; }
  figures() { return { cash: this.cash, bag: this.bag.length, worth: this.worth, tracked: this.tracked, t: this.t, heat: this.heat.whole, bonus: Math.round(this.premium * 100), level: this.lvl, battery: this.battery }; }
  // ---- once a step
  /** Adjusts what the rider's hands and feet do: I is the game's input, K the keys held. */
  drive(I, dt, K) {
    if (!this.on || this.state === 'title') return; if (this.state === 'brief' || this.state === 'count' || this.state === 'over') { I.go = false; I.steer = 0; I.sprint = false; I.hop = false; I.brake = this.state !== 'brief'; I.grip = 1; I.brakeHeld = 0; return; }
    const touch = this.hud.touch; if (touch) { I.steer = clamp(I.steer + this.hud.steer, -1, 1); if (!I.brake) I.go = true; } // on a phone the bike pedals by itself: thumbs are for steering and snatching
    this.struggle.drive(I, K); // in a struggle the hands are full, and the keys are its buttons
    const held = !!K.sprint; if (!held) this.spent = false; // a flat battery wants the button let go before it gives anything again
    if (held && I.go && !this.spent && this.battery > 0) { I.sprint = true; this.rest = 0; if ((this.battery -= dt / 5.5) <= 0) { this.battery = 0; this.spent = true; } } else { I.sprint = false; this.rest += dt; if (this.rest > .8) this.battery = Math.min(1, this.battery + dt / 13); }
    this.boost = I.sprint ? 1.1 : 1;
  }
  /** The rules of a run. flying: the camera is still on its way down. off: the rider has come off the bike ('fall', 'foot', 'mount' or null). */
  update(dt, clock, flying, off) {
    const g = this.g, B = g.bike.pos, hud = this.hud; this.music.chase(this.state !== 'run' ? 0 : this.heat.collar > .35 ? 2 : this.heat.hunted || this.heat.spotter ? 1 : 0);
    if (this.state === 'brief') { if (!flying) { this.state = 'count'; this.n = 3.4; hud.run(true); g.ui.riding(true); this.audio(); } return; }
    if (this.state === 'count') { const a = Math.ceil(this.n - .4); this.n -= dt; const b = Math.ceil(this.n - .4); if (b !== a || !this.beeped) { this.beeped = true; if (b > 0) { hud.count(b); this.sfx.beep(false); } } if (this.n <= .4) { this.state = 'run'; this.beeped = false; hud.count(SAY.go); this.sfx.beep(true); setTimeout(() => hud.count(''), 700); } return; }
    if (this.state !== 'run') return;
    this.t -= dt; if (this.t <= 30 && !this.said30) { this.said30 = true; hud.note(SAY.last, this.bag.length ? 'Get the bag to a fence.' : '', 2600); } if (this.t <= 10 && Math.ceil(this.t) !== Math.ceil(this.t + dt)) this.sfx.tick(); if (this.t <= 0) return this.end('time');
    this.cool = Math.max(0, this.cool - dt); this.reach = Math.max(0, this.reach - dt); g.bike.grab = this.reach > 0 ? this.side * Math.sin(Math.min(1, this.reach / .42) * Math.PI) : 0; if (this.chain && (this.chainT -= dt) <= 0) this.chain = 0;
    // the struggle, on its own clock: the world is slowed, a thumb is not
    const S = this.struggle; S.update(this.real || dt, dt, off); if (S.on === 'tug') this.reach = .21; /* the arm stays out */ if (this.state !== 'run') return;
    // off the bike: the best phone is gone, and the rider gets back on unasked. Pulled off in a struggle, it is the fight that settles what is lost.
    if (off && !this.wasOff && S.fight) this.chain = 0; else if (off && !this.wasOff) { this.chain = 0; this.sfx.spill(); const L = [...this.bag].sort((a, b) => b.value - a.value).slice(0, SPILL_LOSES); for (const b of L) { this.bag.splice(this.bag.indexOf(b), 1); this.lost += b.value; } hud.note(...(L.length ? [SAY.spill[0], `${L[0].name} is gone.`] : SAY.spillEmpty)); this.buzz(120); } this.wasOff = !!off; this.afoot = off === 'foot' && !S.on ? this.afoot + dt : 0; if (this.afoot > .9) { this.afoot = 0; g.A.key('recover'); }
    // the police
    for (const news of this.heat.update(dt, B, { carrying: this.bag.length, tracked: this.tracked, afoot: !!off && !S.fight /* a fight is trouble enough */, hard: this.hard })) {
      if (news === 'nicked') { if (RUN_SECONDS - this.t >= LET_OFF.seconds) return this.end('nicked'); this.letOff(); break; } if (news === 'pursuit') { hud.note(...SAY.pursuit, 3600); this.sfx.alert(); this.buzz(60); } else if (news === 'patrol') { hud.note(...SAY.patrol); this.sfx.alert(); } else if (news === 'lost') { hud.note(...SAY.lost, 1800); this.sfx.lost(); }
      else if (news === 'spotter') { hud.note(...SAY.spotter, 3600); this.sfx.alert(); } else if (news === 'filmed') { hud.note(...SAY.filmed, 3200); this.sfx.kept(); this.buzz(80); } else if (news === 'shook') { hud.note(...SAY.shook, 1800); this.sfx.lost(); }
      else if (news === 'shout') { const v = this.heat.spotter, P = g.traffic.people; if (v) { alarm(P, v.x, v.z, SPOTTER.shoutRange); hud.pop(pickFrom(SPOTTED, this.rnd()), 'say', [v.x, 2.3, v.z], g.camera); this.sfx.shout(); } }
    }
    // the fence
    const film = this.heat.spotNear < POLICE.fenceShy * .6, shut = film || this.heat.near < POLICE.fenceShy, F = this.fence = this.drops.update(dt, B.x, B.z, true, shut); this.shut = shut;
    if (F && F.d < DROP.radius) { const fast = Math.abs(g.bike.v) > DROP.slow, why = !this.bag.length ? 'empty' : shut ? (this.heat.near < POLICE.fenceShy ? 'shy' : 'shyFilm') : fast ? 'fast' : ''; if (!why) this.bank(F); else if (this.told !== why) { this.told = why; hud.note(...SAY[why], 2200); if (why !== 'fast') this.sfx.shut(); } } else if (!F || F.d > DROP.radius + 4) this.told = '';
  }
  bank(F) { const n = this.bag.length, sum = this.worth; this.cash += sum; this.banks++; this.bag = []; this.heat.ease(HEAT.banked); this.told = 'done'; this.hud.note(`${SAY.banked}: ${money(sum)}`, `${n} ${n === 1 ? 'phone' : 'phones'} at the ${F.name.split(',')[0].toLowerCase()}.`, 3000); this.hud.pop('+' + money(sum), 'cash'); this.sfx.bank(n); this.buzz(80); }
  buzz(ms) { try { navigator.vibrate?.(ms); } catch {} }
  /** The rider reaches out. */
  grab() {
    const g = this.g, bike = g.bike, P = g.traffic.people, hud = this.hud; if (this.state !== 'run') return; if (this.struggle.on) return this.struggle.press('pull'); if (this.cool > 0 || g.spill.on) return; const B = bike.pos, fwd = bike.fwd(), m = inReach(P, B, fwd, bike.v); this.reach = .42; this.side = m ? Math.sign(m.s) || 1 : this.side;
    if (!m) { this.cool = REACH.whiff; this.sfx.whiff(); hud.pop(SAY.whiff, 'dim'); return; }
    const p = m.p, s = state(p, P), up = s === 'up', c = { p, s, h: handset(p), up, at: [p.x, p.y + 1.9, p.z], seen: Math.min(HEAT.witnesses * HEAT.witness, witnesses(P, p.x, p.z, HEAT.witnessRange, p) * HEAT.witness), speed: clamp(Math.abs(bike.v) / PAY.topSpeed, 0, 1) }; this.cool = REACH.cooldown;
    const odds = STRUGGLE.odds[s]; if (odds && this.rnd() < at(odds, this.hard) && this.struggle.start(c, this.hard, this.lvl)) { startle(p, P, 6); alarm(P, p.x, p.z, 10); hud.pop(pickFrom(TUG, this.rnd()), 'say', c.at, g.camera); this.sfx.kept(); g.jar.hit(.2, 0, fwd); this.buzz(60); return; } // they hold on: a tug of war
    if (up && this.rnd() > ALERT_ODDS) return this.held(c);
    this.lift(c);
  }
  /** They kept hold of it, and that is the end of it. c: the grab, as made in grab(). */
  held(c) { const g = this.g, P = g.traffic.people, p = c.p; this.chain = 0; this.heat.add(HEAT.held + c.seen); startle(p, P, 4); alarm(P, p.x, p.z, 12); this.hud.pop(pickFrom(KEPT, this.rnd()), 'say', c.at, g.camera); this.hud.pop(SAY.kept, 'bad'); this.sfx.kept(); g.bike.v *= .82; g.jar.hit(.16, 0, g.bike.fwd()); this.buzz(40); }
  /** The phone comes away and goes in the bag. bonus: a share on top, for one won in a struggle. Heat pays too: each level adds to it. */
  lift(c, bonus = 0) {
    const g = this.g, P = g.traffic.people, hud = this.hud, { p, h, up } = c; take(p, P); const value = Math.max(5, Math.round(h.worth * (1 + PAY.speed * c.speed) * (1 + PAY.combo * Math.min(this.chain, PAY.comboMost)) * (1 + this.premium) * (1 + bonus) / 5) * 5);
    this.bag.push({ name: h.name, worth: h.worth, value, tracked: !!h.tracked }); this.taken++; this.chain++; this.chainT = PAY.comboSeconds; this.bestChain = Math.max(this.bestChain, this.chain); this.heat.add((up || bonus ? HEAT.rough : HEAT.clean) + c.seen); alarm(P, p.x, p.z, up ? 16 : 8);
    hud.pop('+' + money(value), up ? 'rough' : 'clean', c.at, g.camera); hud.pop(pickFrom(SHOUTS, this.rnd()), 'say', [p.x, p.y + 2.25, p.z], g.camera); this.sfx.grab(this.chain - 1); g.jar.hit(.1, .012, g.bike.fwd()); this.buzz(25);
    const lv = this.lvl, risen = lv > level(this.taken - 1), run = this.nth; if (risen) { hud.note(...LEVELS[lv - 1], 3800); this.sfx.alert(); this.buzz(70); } // the level has gone up: everybody is harder from here
    if (h.tracked) { const say = () => { if (this.state === 'run' && this.nth === run) { hud.note(...SAY.tracked, 3600); this.sfx.alert(); } }; risen ? setTimeout(say, 3900) : say(); } // a tracked phone is worth knowing about: said after the level, when both come at once
  }
  /** The bike has run into somebody (src/people.js). */
  knocked(p) { if (this.state !== 'run') return; this.chain = 0; if (!(Math.abs(this.lastKnock - this.t) < HEAT.knockEvery)) { this.lastKnock = this.t; this.heat.add(HEAT.knock); } /* by the run's own clock, which a pause stops */ this.sfx.knock(); this.hud.pop(SAY.knock, 'bad'); if (p) { alarm(this.g.traffic.people, p.x, p.z, 16); this.hud.pop(pickFrom(KNOCKED, this.rnd()), 'say', [p.x, p.y + 1.6, p.z], this.g.camera); } }
  /** Nicked early in a run: the bag goes, the run does not. */
  letOff() { const n = this.bag.length; this.lost += this.worth; this.bag = []; this.chain = 0; this.struggle.stop(); this.heat.letOff(LET_OFF.calm); this.hud.note(SAY.letOff[0], n ? SAY.letOff[1] : SAY.letOff[2], 4200); this.sfx.nicked(); this.buzz(300); }
  end(why) {
    const g = this.g, half = why === 'time' ? Math.round(this.worth * PAY.unbanked) : 0, total = this.cash + half, P = this.patch, S = this.saved, was = S.best[P.id] || 0; this.struggle.stop(); this.state = 'over'; this.heat.standDown(); this.drops.hide(); g.bike.grab = 0; g.A.hold('sprint', false); g.A.hold('brake', false);
    S.runs++; S.total += total; S.phones += this.taken; if (total > was) S.best[P.id] = total; this.save(); let rank = RANKS[0], next = null; for (const r of RANKS) if (total >= r[0]) rank = r; else { next = r; break; }
    const E0 = ENDS[why] || ['Run ended', ''], E = [E0[0], `${E0[1]} ${SAY.reached(this.lvl)}`.trim()]; this.hud.run(false); g.ui.riding(false); this.audio(); why === 'nicked' ? this.sfx.nicked() : this.sfx.time(); this.buzz(why === 'nicked' ? 300 : 120);
    this.hud.over({ title: E[0], text: E[1], bad: why === 'nicked', total, rank: rank[1], next: next ? `${money(next[0] - total)} more for “${next[1]}”.` : 'There is no rank above this one.', rows: [[this.taken, this.taken === 1 ? 'phone' : 'phones'], ['×' + this.bestChain, 'best chain'], [this.banks, this.banks === 1 ? 'cash-in' : 'cash-ins'], [money(why === 'time' ? this.worth - half + this.lost : this.worth + this.lost), 'lost']], best: total > was && total > 0 ? `A new best for ${P.name}.` : was ? `Best for ${P.name}: ${money(Math.max(was, total))}.` : '', tip: pickFrom(TIPS, this.rnd()) });
  }
  /** A key means something else during a run. Returns the action, or undefined to leave it to the city. */
  key(code) { if (!this.busy) return undefined; if (this.struggle.on && code === 'KeyR') return 'none'; /* no walking away from a fight */ return code === 'Space' || code === 'KeyE' ? 'snatch' : code === 'KeyX' ? 'hop' : code === 'KeyJ' || code === 'KeyP' || code === 'KeyM' ? 'none' : undefined; }
  // ---- once a picture
  /** Markers, the card, the figures. Runs after the camera has moved. */
  frame(dt, cam) {
    if (!this.on) return; const g = this.g, hud = this.hud; if (this.state !== 'run' && this.state !== 'count') { if (this.state !== 'brief') return; hud.marks([], cam); return; }
    const bike = g.bike, B = bike.pos, fwd = bike.fwd(), P = g.traffic.people, hit = this.state === 'run' && !g.spill.on && !this.struggle.on ? inReach(P, B, fwd, bike.v) : null, L = about(P, B, fwd, 46, g.few ? 7 : 10).map(m => { const p = m.p, s = state(p, P), h = handset(p), near = m.d < 30; return { x: p.x, y: p.y + (p.sit ? 1.45 : 1.98) * (p.scale || 1), z: p.z, kind: !near ? 'far' : s === 'up' ? 'up' : 'down', hit: hit?.p === p, worth: m.d < 16 ? h.worth : 0, tracked: near && !!h.tracked }; });
    hud.marks(L, cam); if (hit) { const p = hit.p, s = state(p, P), h = handset(p); hud.card({ name: h.name, worth: h.worth, who: who(p), doing: doing(p, s), kind: s === 'up' ? 'up' : 'down', tracked: !!h.tracked }); } else hud.card(null);
    hud.set(this.figures()); hud.qte(this.state === 'run' ? this.struggle.view() : null); hud.collar(this.heat.collar, this.heat.film); hud.chain(this.chain); const F = this.fence; hud.fence(F && this.state === 'run' ? { name: F.name, d: F.d, turn: angleTo(bike.camYaw ?? bike.yaw, Math.atan2(F.x - B.x, -(F.z - B.z))), shut: !!this.shut, full: this.bag.length > 0 } : null);
  }
  /** The dial map: phones, police and the fence. c: its 2D context, in the world's metres; B: the bike. */
  dial(c, B) {
    if (!this.busy) return; const P = this.g.traffic.people, dot = (x, z, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); };
    for (const p of P.p) if (holds(p) && Math.hypot(p.x - B.pos.x, p.z - B.pos.z) < 150) dot(p.x, p.z, '#1c1f24', 4.4), dot(p.x, p.z, '#b9ff3b', 3);
    const F = this.fence; if (F) { c.strokeStyle = this.bag.length ? '#1fae2c' : '#7d8a7a'; c.lineWidth = 5; c.beginPath(); c.arc(F.x, F.z, 11, 0, 7); c.stroke(); dot(F.x, F.z, this.bag.length ? '#1fae2c' : '#7d8a7a', 5); }
    const blink = Math.floor(performance.now() / 220) % 2; for (const v of this.g.traffic.v) if (v.chase) { dot(v.x, v.z, '#fff', 10); dot(v.x, v.z, v === this.heat.spotter ? '#ff8a00' : blink ? '#1a55ff' : '#e11d2a', 7.5); }
  }
  /** The picture behind the title: a slow crane shot down the street where the bike waits. */
  backdrop(cam, dt) {
    if (this.state !== 'title') return; const b = this.g.bike, [fx, fz] = b.fwd(), t = this.pose = (this.pose ?? 0) + dt, sway = Math.sin(t * .11) * .16, h = 6.5 + Math.sin(t * .07) * 1.6, back = 15 + Math.sin(t * .05) * 3;
    cam.position.set(b.pos.x - fx * back, h, b.pos.z - fz * back); cam.rotation.set(-.2, -(b.yaw + sway), 0, 'YXZ'); if (cam.fov !== 54) { cam.fov = 54; cam.updateProjectionMatrix(); }
  }
}
