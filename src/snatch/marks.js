// London Phone Snatcher: who can be snatched from, what they hold, and whether they are looking.
// The people are the crowd of src/people.js; nothing here moves them, it only reads them and, on a grab, empties a hand.
import { hash } from '../data.js';
import { HANDSETS, DOING, WHO } from './copy.js';
import { REACH } from './rules.js';

const TOTAL = HANDSETS.reduce((n, h) => n + h.common, 0), HELD = ['phone', 'phoneL'];

/** Has this person a phone in the hand, and are they there to be reached at all? */
export const holds = p => !p.down && !p.gone && !p.guest && !p.from && !p.due && p.has.some(h => HELD.includes(h));

/** The handset in this hand: the same person always has the same one. */
export function handset(p) { let q = hash(p.n, 701) * TOTAL; for (const h of HANDSETS) if ((q -= h.common) < 0) return h; return HANDSETS[0]; }

/** 'down' head in the phone, 'call' phone at the ear, 'sit' on a bench with it, 'up' looking about. Only 'up' can see the bike coming. */
export function state(p, people) {
  if (people.t > p.heed && people.t < p.stop) return 'up'; // heard a bell or a shout
  if (p.R === 'call' || p.L === 'call') return 'call';
  if ((p.nod || 0) <= .2) return 'up';
  return p.sit ? 'sit' : 'down';
}

/** Words for the target card. */
export const doing = (p, s) => { const L = DOING[s]; return L[Math.floor(hash(p.n, 9) * L.length)]; };
export const who = p => WHO[p.id] || 'Londoner';

/** Where a mark stands, seen from the saddle: f metres ahead, s metres to the right. */
function seen(p, B, fwd) { const rx = p.x - B.x, rz = p.z - B.z; return { f: rx * fwd[0] + rz * fwd[1], s: rx * -fwd[1] + rz * fwd[0] }; }

/** The mark an arm would reach now, or null. B: the bike's place, fwd: the way it points, v: its speed. */
export function inReach(people, B, fwd, v) {
  const ahead = REACH.ahead + Math.abs(v) * REACH.lead; let best = null, bs = 1e9;
  for (const p of people.p) {
    if (Math.abs(p.x - B.x) > 9 || Math.abs(p.z - B.z) > 9 || !holds(p)) continue;
    const { f, s } = seen(p, B, fwd); if (f < -REACH.back || f > ahead || Math.abs(s) > REACH.side) continue;
    const score = Math.abs(s) + Math.max(0, f) * .3; if (score < bs) { bs = score; best = { p, f, s }; } // the nearest to the hand
  }
  return best;
}

/** The marks worth pointing out, nearest first: [{ p, d, f, s }]. */
export function about(people, B, fwd, range, most) {
  const L = []; for (const p of people.p) { const d = Math.hypot(p.x - B.x, p.z - B.z); if (d < range && holds(p)) L.push({ p, d, ...seen(p, B, fwd) }); }
  return L.sort((a, b) => a.d - b.d).slice(0, most);
}

/** The phone leaves the hand. The owner looks after the bike for a few seconds. */
export function take(p, people) {
  p.has = p.has.filter(h => !HELD.includes(h));
  for (const k of ['L', 'R']) if (p[k] === 'phone' || p[k] === 'call') { p[k] = p.sit ? 'lap' : null; if (p.s0) p.s0[k] = p[k]; }
  startle(p, people, 3.5 + hash(p.n, 77) * 2);
}

/** They look up, at the bike, for so many seconds. */
export function startle(p, people, sec) { p.heed = people.t; p.stop = Math.max(p.stop || 0, people.t + sec); }

/** How many people near were looking up when it happened. */
export function witnesses(people, x, z, range, but) {
  let n = 0; for (const p of people.p) { if (p === but || p.down || p.gone) continue; if (Math.hypot(p.x - x, p.z - z) < range && (p.nod || 0) <= .2 && !p.sit) n++; } return n;
}

/** Everybody near hears the shout and looks round. */
export function alarm(people, x, z, range) { for (const p of people.p) { const d = Math.hypot(p.x - x, p.z - z); if (d < range && !p.down) startle(p, people, 1.5 + d * .05); } }
