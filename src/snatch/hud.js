// London Phone Snatcher: everything on the glass. The score, the clock, the heat, markers over the heads of people with phones, the thumb controls, the title and the results.
// Built for a phone held upright first; a desk with a keyboard gets the same display without the thumb controls.
import * as THREE from 'three';
import { clamp } from '../data.js';
import { TITLE, STRAP, BYLINE, FICTION, HOW, TIPS, PATCHES, RIDERS, HEAT_WORDS, SAY, QTE } from './copy.js';

const el = (t, c, h, p) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; p?.append(e); return e; };
export const money = n => '£' + Math.round(n).toLocaleString('en-GB');
export const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const PHONE = '<svg viewBox="0 0 12 20" aria-hidden="true"><rect x="1" y="1" width="10" height="18" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="15.6" r="1.1" fill="currentColor"/></svg>';
const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10 8 8 0 4-8 8Z" fill="currentColor"/></svg>';
const MUSIC = { on: 'Music: on', own: 'Music: my own', off: 'Music: off' }, GFX = { auto: 'Graphics: auto', low: 'Graphics: low', medium: 'Graphics: medium', high: 'Graphics: high' };

export class Hud {
  /** root: the game's #ui. on: what the buttons do: { wake, start(id), again, menu, free, pause, grab, hop, view, hold(key, down), fight(button), music(), quality(), time(), credits } */
  constructor(root, on) {
    this.root = root; this.on = on; this.v = new THREE.Vector3(); this.steer = 0; this.last = {}; const L = this.el = el('div', 'sn', '', root);
    // ---- the run
    this.bar = el('div', 'sn-bar off', `<div class="sn-cash"><b>£0</b><span></span></div><div class="sn-clock"><b>3:00</b><span class="sn-fence">${ARROW}<em></em></span></div><div class="sn-heat"><div class="sn-pips">${'<i></i>'.repeat(5)}</div><em></em><span></span></div><button class="sn-pause" aria-label="Pause"><i></i><i></i></button>`, L);
    this.cashEl = this.bar.querySelector('.sn-cash b'); this.bagEl = this.bar.querySelector('.sn-cash span'); this.clockEl = this.bar.querySelector('.sn-clock b'); this.fenceEl = this.bar.querySelector('.sn-fence'); this.heatEl = this.bar.querySelector('.sn-heat'); this.bonusEl = this.heatEl.querySelector('em'); this.bar.querySelector('.sn-pause').onclick = () => on.pause();
    this.marksEl = el('div', 'sn-marks', '', L); this.pool = [];
    this.cardEl = el('div', 'sn-card off', '<b></b><span></span>', L); this.popEl = el('div', 'sn-pops', '', L); this.noteEl = el('div', 'sn-note off', '<b></b><span></span>', L); this.noteEl.setAttribute('role', 'status');
    this.collarEl = el('div', 'sn-collar off', `<div><i></i></div><span>${SAY.collar}</span>`, L); this.edge = el('div', 'sn-edge', '', L); this.countEl = el('div', 'sn-count off', '', L); this.chainEl = el('div', 'sn-chain off', '', L);
    // ---- thumbs
    const P = this.pad = el('div', 'sn-pad off', '<div class="sn-steer"><div class="sn-track"><i></i></div></div><button class="sn-b sn-snatch">Snatch</button><button class="sn-b sn-boost"><i></i><b>Boost</b></button><button class="sn-b sn-brake">Brake</button><button class="sn-b sn-hop">Hop</button><button class="sn-b sn-view">View</button>', L);
    const zone = P.firstChild, track = zone.firstChild, knob = track.firstChild; let id = null, x0 = 0;
    zone.onpointerdown = e => { on.wake(); if (id !== null) return; id = e.pointerId; x0 = e.clientX; try { zone.setPointerCapture(id); } catch {} track.style.left = e.clientX + 'px'; track.style.top = e.clientY + 'px'; track.classList.add('on'); knob.style.transform = ''; };
    zone.onpointermove = e => { if (e.pointerId !== id) return; this.steer = clamp((e.clientX - x0) / 58, -1, 1); knob.style.transform = `translateX(${(this.steer * 46).toFixed(1)}px)`; };
    zone.onpointerup = zone.onpointercancel = e => { if (e.pointerId !== id) return; id = null; this.steer = 0; track.classList.remove('on'); };
    const tap = (q, f) => { const b = P.querySelector(q); b.onpointerdown = e => { e.preventDefault(); on.wake(); b.classList.add('down'); f(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => b.classList.remove('down'); return b; }, hold = (q, k) => { const b = P.querySelector(q), up = () => { b.classList.remove('down'); on.hold(k, false); }; b.onpointerdown = e => { e.preventDefault(); on.wake(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('down'); on.hold(k, true); }; b.onpointerup = b.onpointercancel = up; return b; };
    this.snatchEl = tap('.sn-snatch', () => on.grab()); tap('.sn-hop', () => on.hop()); tap('.sn-view', () => on.view()); this.boostEl = hold('.sn-boost', 'sprint'); hold('.sn-brake', 'brake'); this.fuel = this.boostEl.firstChild;
    // ---- the struggle: a prompt in the middle of the glass, and buttons of its own under the thumbs. With a keyboard they can be clicked too, and each shows its key.
    const Q = this.qteEl = el('div', 'sn-qte off', '<b></b><strong></strong><div class="sn-q-bar"><i></i><em></em><u></u></div><div class="sn-q-time"><i></i></div><div class="sn-q-hits"></div>', L); Q.setAttribute('role', 'status'); this.q = { title: Q.children[0], say: Q.children[1], fill: Q.children[2].children[0], zone: Q.children[2].children[1], needle: Q.children[2].children[2], time: Q.children[3].firstChild, hits: Q.children[4] };
    const F = this.fpad = el('div', 'sn-fpad off', `<button class="sn-f sn-f-l" data-k="left"><kbd>A</kbd><i>◀</i><b>${QTE.dodge}</b></button><button class="sn-f sn-f-b" data-k="block"><kbd>S</kbd><i>■</i><b>${QTE.guard}</b></button><button class="sn-f sn-f-r" data-k="right"><kbd>D</kbd><i>▶</i><b>${QTE.dodge}</b></button><button class="sn-f sn-f-go" data-k="pull"><kbd>Space</kbd><b>${QTE.pull}</b></button>`, L); this.goEl = F.lastChild.lastChild;
    for (const b of F.children) { b.onpointerdown = e => { e.preventDefault(); on.wake(); b.classList.add('down'); on.fight(b.dataset.k); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => b.classList.remove('down'); b.tabIndex = -1; }
    this.keysEl = el('div', 'sn-keys off', '<kbd>Space</kbd> snatch <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ride <kbd>Shift</kbd> boost <kbd>X</kbd> hop <kbd>V</kbd> view <kbd>Esc</kbd> pause', L);
    // ---- before and after
    this.titleEl = el('div', 'sn-title off', '', L); this.overEl = el('div', 'sn-over off', '', L); this.sheet = el('div', 'sn-sheet off', '', L); this.sheet.onclick = e => { if (e.target === this.sheet) this.sheet.classList.add('off'); };
  }
  get touch() { return this.root.classList.contains('touch'); }
  text(e, s) { if (e.textContent !== s) e.textContent = s; }
  // ---- the title
  /** s: what is saved: { patch, best, music, runs }. */
  title(on, s, opts = {}) {
    const T = this.titleEl; T.classList.toggle('off', !on); if (!on) return; this.root.classList.remove('bare'); T.innerHTML = ''; const box = el('div', 'sn-box', '', T), [a, ...b] = TITLE.split(' '); el('h1', '', `<span>${a}</span>${b.join(' ')}`, box); el('p', 'sn-strap', `${STRAP}<span class="sn-by">${BYLINE}</span>`, box);
    const chips = el('div', 'sn-chips', '', box); chips.setAttribute('role', 'radiogroup'); chips.setAttribute('aria-label', 'Where to start'); const line = el('p', 'sn-line', '', box); const list = opts.patches || PATCHES; let cur = list.find(p => p.id === s.patch) || list[0];
    const pick = p => { cur = p; for (const c of chips.children) c.setAttribute('aria-checked', c.dataset.id === p.id); const best = s.best?.[p.id]; line.textContent = p.line + (best ? ` Best: ${money(best)}.` : ''); this.on.patch?.(p.id); };
    for (const p of list) { const c = el('button', '', '', chips); c.textContent = p.name; c.dataset.id = p.id; c.setAttribute('role', 'radio'); c.onclick = () => pick(p); } pick(cur);
    const play = el('div', 'sn-play', '', box), who = el('div', 'sn-who', '<span>Ride as</span>', play); who.setAttribute('role', 'radiogroup'); who.setAttribute('aria-label', 'Who you ride as'); for (const r of RIDERS) { const c = el('button', '', '', who); c.textContent = r.name; c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', r.id === (RIDERS.find(q => q.id === s.rider) || RIDERS[0]).id); c.onclick = () => { for (const o of who.querySelectorAll('button')) o.setAttribute('aria-checked', o === c); this.on.rider(r.id); }; }
    const go = el('button', 'sn-go', 'Start', play); go.onclick = () => { this.on.wake(); this.on.start(cur.id); };
    const row = el('div', 'sn-row', '', box), btn = (t, f) => { const q = el('button', '', '', row); q.textContent = t; q.onclick = () => { this.on.wake(); f(q); }; return q; };
    btn('How to play', () => this.how()); btn(MUSIC[s.music] || MUSIC.on, q => { q.textContent = MUSIC[this.on.music()]; }); btn(GFX[opts.quality] || GFX.auto, q => { q.textContent = GFX[this.on.quality()]; }); btn('Time of day', q => { q.textContent = this.on.time(); }); btn('Free ride', () => this.on.free()); btn('Credits', () => this.on.credits());
    el('p', 'sn-small', FICTION, box); if (!s.runs && !s.seen) { s.seen = 1; this.how(); } go.focus({ preventScroll: true });
  }
  how() { const S = this.sheet; S.innerHTML = ''; const c = el('div', 'sn-box', '<h2>How to play</h2>', S), u = el('ol', '', '', c); for (const [b, t] of HOW) { const li = el('li', '', '', u); el('b', '', '', li).textContent = b; li.append(t); } el('p', 'sn-small', '', c).textContent = this.touch ? 'Slide a thumb anywhere to steer. The bike pedals by itself: Brake slows it, Boost is a burst from the battery.' : 'Space or E snatches. W A S D or the arrow keys ride, Shift is a burst from the battery, X hops a kerb.'; const ul = el('ul', 'sn-tips', '', c); for (const t of TIPS) el('li', '', '', ul).textContent = t; const b = el('button', 'sn-go', 'Got it', c); b.onclick = () => S.classList.add('off'); S.classList.remove('off'); b.focus({ preventScroll: true }); }
  // ---- the run
  run(on) { for (const e of [this.bar, this.pad]) e.classList.toggle('off', !on); this.keysEl.classList.toggle('off', !on || this.touch); if (on) { clearTimeout(this.kt); this.kt = setTimeout(() => this.keysEl.classList.add('off'), 14000); } else { this.card(null); this.marks([], null); this.collar(0); this.chain(0); this.qte(null); this.noteEl.classList.add('off'); this.steer = 0; } }
  /** The figures along the top. */
  set(o) {
    const L = this.last; if (o.cash !== L.cash) { L.cash = o.cash; this.cashEl.textContent = money(o.cash); } const bag = o.bag ? `Bag ${o.bag} · ${money(o.worth)}` : 'Bag empty'; /* red while one of them is tracked */ if (bag !== L.bag) { L.bag = bag; this.bagEl.textContent = bag; this.bagEl.classList.toggle('hot', !!o.tracked); }
    const t = clock(o.t); if (t !== L.t) { L.t = t; this.clockEl.textContent = t; this.clockEl.classList.toggle('late', o.t <= 30); } if (o.heat !== L.heat) { L.heat = o.heat; this.heatEl.dataset.n = o.heat; this.heatEl.lastChild.textContent = HEAT_WORDS[o.heat]; [...this.heatEl.firstChild.children].forEach((e, i) => e.classList.toggle('on', i < o.heat)); } if (o.bonus !== L.bonus || o.level !== L.level) { L.bonus = o.bonus; L.level = o.level; this.bonusEl.textContent = SAY.level(o.level, o.bonus); this.bonusEl.dataset.n = o.level; } // the level of the run, and what heat adds to the next phone
    const f = clamp(o.battery, 0, 1); if (Math.abs(f - (L.f ?? -1)) > .01) { L.f = f; this.fuel.style.transform = `scaleY(${f.toFixed(2)})`; this.boostEl.classList.toggle('flat', f < .04); }
  }
  /** Which way and how far to the nearest fence. turn: radians clockwise from straight ahead. */
  fence(o) { const E = this.fenceEl; E.classList.toggle('off', !o); if (!o) return; E.firstChild.style.transform = `rotate(${o.turn.toFixed(2)}rad)`; E.classList.toggle('shut', !!o.shut); E.classList.toggle('full', !!o.full); this.text(E.lastChild, `Fence ${o.d < 1000 ? Math.round(o.d / 10) * 10 + ' m' : (o.d / 1000).toFixed(1) + ' km'}`); }
  /** A marker over every phone near. L: [{ x, y, z, kind: 'far' | 'down' | 'up', hit, worth, tracked }]. */
  /** Where the map and the street's name are on the glass: nothing is drawn over them. Looked up twice a second. */
  zone() { const now = performance.now(); if (now - (this.zoneT || 0) > 500) { this.zoneT = now; const e = this.whereEl ??= document.querySelector('#ui > .where'), r = e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .5 ? e.getBoundingClientRect() : null; this.zoneR = r && r.width ? r : null; } return this.zoneR; }
  /** L: the phones in sight, nearest first. Each gets a marker over its owner's head; a price only where it does not sit on a nearer one's. */
  marks(L, cam) {
    const P = this.pool, w = innerWidth, h = innerHeight, Z = this.zone(), said = []; while (P.length < L.length) { const e = el('i', 'sn-m', `${PHONE}<b></b>`, this.marksEl); e.style.display = 'none'; e.on = false; P.push(e); }
    P.forEach((e, i) => { const m = L[i]; if (!m) { if (e.on) { e.on = false; e.style.display = 'none'; } return; } const v = this.v.set(m.x, m.y, m.z).project(cam); if (v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.2) { if (e.on) { e.on = false; e.style.display = 'none'; } return; }
      const x = (v.x + 1) / 2 * w; let y = (1 - v.y) / 2 * h, bare = false; if (Z && !m.hit && x + 16 > Z.left && x - 16 < Z.right && y > Z.top && y - 52 < Z.bottom) { if (y < Z.bottom - 8) { if (e.on) { e.on = false; e.style.display = 'none'; } return; } bare = true; y = Math.max(y, Z.bottom + 31); } // a head behind the map goes unmarked; one just under it keeps its marker, lower and without a price
      if (!e.on) { e.on = true; e.style.display = ''; } const c = `sn-m ${m.kind}${m.hit ? ' hit' : ''}${m.tracked ? ' tracked' : ''}`; if (e.className !== c) e.className = c; let t = m.worth && !bare ? money(m.worth) : ''; if (t) { if (said.some(q => Math.abs(q[0] - x) < 48 && Math.abs(q[1] - y) < 24)) t = ''; else said.push([x, y]); } if (e.lastChild.textContent !== t) e.lastChild.textContent = t; e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`; });
  }
  /** What is in reach: { name, worth, who, doing, kind } or null. Also lights the Snatch button. */
  card(o) { const E = this.cardEl, k = o ? o.name + o.kind + o.doing : ''; this.snatchEl.dataset.k = o ? o.kind : ''; if (k === this.last.card) return; this.last.card = k; E.classList.toggle('off', !o); if (!o) return; E.dataset.k = o.kind; E.firstChild.textContent = `${o.name} · ${money(o.worth)}`; E.lastChild.textContent = `${o.who}. ${o.doing}.${o.tracked ? ' Tracked.' : ''}`; }
  /** Words that rise and fade: over a place in the world (at: [x, y, z] with the camera) or in the middle of the glass. */
  pop(text, kind = '', at, cam) { const e = el('b', 'sn-pop ' + kind, '', this.popEl); e.textContent = text; let x = innerWidth / 2, y = innerHeight * .42; if (at && cam) { const v = this.v.set(...at).project(cam); if (v.z < 1) { x = clamp((v.x + 1) / 2 * innerWidth, 60, innerWidth - 60); y = clamp((1 - v.y) / 2 * innerHeight, 90, innerHeight - 160); } } e.style.left = x + 'px'; e.style.top = y + 'px'; e.onanimationend = () => e.remove(); setTimeout(() => e.remove(), 1600); }
  note(b, s = '', ms = 3200) { const E = this.noteEl; E.firstChild.textContent = b; E.lastChild.textContent = s; E.classList.remove('off'); clearTimeout(this.nt); this.nt = setTimeout(() => E.classList.add('off'), ms); }
  /** How nearly caught, 0 to 1. */
  /** The meter of whoever is closing in: the police (k, 0 to 1: full means caught), or else the courier's camera (film). */
  collar(k, film = 0) { const cam = !(k > .02) && film > .02, v = cam ? film : k, on = v > .02; if (on !== this.last.col) { this.last.col = on; this.collarEl.classList.toggle('off', !on); } if (cam !== this.last.cam) { this.last.cam = cam; this.collarEl.classList.toggle('cam', cam); this.collarEl.lastChild.textContent = cam ? SAY.film : SAY.collar; } if (on) this.collarEl.firstChild.firstChild.style.transform = `scaleX(${Math.min(1, v).toFixed(3)})`; this.edge.style.opacity = on && !cam ? (.25 + k * .75).toFixed(2) : 0; }
  /**
   * The struggle and the fight. o: null, or { pad: 'tug' | 'fight', kind: 'mash' | 'time' | 'fight', title, say, want: the button to press ('pull', 'left', 'right', 'block' or ''), go: what the big button says,
   * left: time left, 0 to 1; for 'mash' k: how far, 0 to 1; for 'time' needle: 0 to 1 and zone: [from, to]; for 'fight' hits and most }.
   */
  qte(o) {
    const E = this.qteEl, F = this.fpad, q = this.q, L = this.last, on = !!o; if (on !== !!L.qte) { L.qte = on; E.classList.toggle('off', !on); F.classList.toggle('off', !on); this.el.classList.toggle('fighting', on); this.root.classList.toggle('sn-fight', on); this.zoneT = 0; if (on) this.card(null); else for (const b of F.children) b.classList.remove('down'); } if (!on) return;
    this.text(q.title, `${o.title} · ${QTE.level} ${o.lvl}`); this.text(q.say, o.say); this.text(this.goEl, o.go); if (E.dataset.k !== o.kind) E.dataset.k = o.kind; if (F.dataset.k !== o.pad) F.dataset.k = o.pad; if (F.dataset.want !== o.want) F.dataset.want = E.dataset.want = o.want;
    if (o.kind === 'mash') q.fill.style.transform = `scaleX(${clamp(o.k, 0, 1).toFixed(3)})`; else if (o.kind === 'time') { q.zone.style.left = (o.zone[0] * 100).toFixed(1) + '%'; q.zone.style.width = ((o.zone[1] - o.zone[0]) * 100).toFixed(1) + '%'; q.needle.style.left = (o.needle * 100).toFixed(1) + '%'; }
    q.time.style.transform = `scaleX(${clamp(o.left, 0, 1).toFixed(3)})`; const pips = (n, of, c) => Array.from({ length: of }, (_, i) => `<i${i < n ? ` class="${c}"` : ''}></i>`).join(''), h = o.kind === 'fight' ? `${o.hits}/${o.most}/${o.run}/${o.chain}` : ''; if (h !== L.hits) { L.hits = h; q.hits.innerHTML = h ? `<span>${QTE.hits}</span>${pips(o.hits, o.most, 'on')}` + (o.chain > 1 ? `<span class="gap">${QTE.row}</span>${pips(o.run, o.chain, 'ok')}` : '') : ''; } // the second row of dots: how many in a row have been dodged, of how many it takes
  }
  chain(n) { if (n === this.last.chain) return; this.last.chain = n; this.chainEl.classList.toggle('off', n < 2); if (n >= 2) { this.chainEl.textContent = `×${n} chain`; this.chainEl.classList.remove('bump'); void this.chainEl.offsetWidth; this.chainEl.classList.add('bump'); } }
  count(t) { const E = this.countEl; E.classList.toggle('off', !t); if (!t) return; if (E.textContent !== String(t)) { E.textContent = t; E.classList.remove('bump'); void E.offsetWidth; E.classList.add('bump'); } }
  // ---- the end
  /** o: { title, text, total, rank, next, rows: [[figure, label]], best, tip } or false. */
  over(o) {
    const E = this.overEl; E.classList.toggle('off', !o); if (!o) return; E.innerHTML = ''; const c = el('div', 'sn-box', '', E); el('h2', o.bad ? 'bad' : '', '', c).textContent = o.title; el('p', '', '', c).textContent = o.text; const tot = el('div', 'sn-total', '', c); el('div', 'sn-rank', '', c).textContent = o.rank; if (o.next) el('p', 'sn-small', '', c).textContent = o.next;
    const u = el('ul', '', '', c); for (const [n, t] of o.rows) { const li = el('li', '', '', u); el('b', '', '', li).textContent = n; li.append(t); } if (o.best) el('p', 'sn-best', '', c).textContent = o.best; el('p', 'sn-tip', '', c).textContent = o.tip;
    const a = el('button', 'sn-go', 'Again', c), r = el('div', 'sn-row', '', c), m = el('button', '', 'Change patch', r); a.onclick = () => this.on.again(); m.onclick = () => this.on.menu(); // the total counts up
    const t0 = performance.now(), up = () => { const k = clamp((performance.now() - t0) / 900, 0, 1); tot.textContent = money(o.total * (1 - (1 - k) ** 3)); if (k < 1 && tot.isConnected) requestAnimationFrame(up); }; up(); setTimeout(() => a.focus({ preventScroll: true }), 950);
  }
}
