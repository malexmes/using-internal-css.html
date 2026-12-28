// A flight recorder for phones. A page that the phone closes in the middle of a ride cannot say so: this writes down once a second what was going on, and the next visit reads it back.
// Nothing leaves the phone. The player sees the note and may choose to send a picture of it.
const KEY = 'lps-fly', store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };
let last = null; try { last = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {} store(null);

export class Flight {
  constructor(look) { this.look = look; this.t = 0; this.n = 0; this.at = performance.now(); this.worst = 0; this.lost = false;
    const away = () => { if (!this.lost) store(null); }; addEventListener('pagehide', away); addEventListener('visibilitychange', () => { if (document.hidden) away(); this.at = this.prev = performance.now(); this.n = 0; }); }
  /** Called with every picture while the page is in view. */
  frame() { const now = performance.now(), ms = now - (this.prev || now); this.prev = now; this.n++; if (ms > this.worst) this.worst = ms; const d = now - this.at; if (d < 1000 || document.hidden) return; const s = this.look(); if (s.on) { this.t += d / 1000; store(this.note = { t: Math.round(this.t), fps: Math.round(this.n * 1000 / d), worst: Math.round(this.worst), ...s, v: 2, when: Date.now() }); } else { store(null); this.t = 0; } this.at = now; this.n = 0; this.worst = 0; }
  /** The graphics were taken away by the phone: written down before the page starts again. */
  drop() { this.lost = true; store({ ...(this.note || { t: 0, ...this.look() }), why: 'the graphics were reset', v: 2, when: Date.now() }); }
}
/** Shows what the last ride ended with, if the phone ended it. */
export function lastFlight(root) {
  if (!last || Date.now() - last.when > 864e5) return; const e = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button'); e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 12px);z-index:99;background:#fff;color:#111;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.35;box-shadow:0 6px 30px #0008'; p.style.margin = '0 0 8px';
  p.textContent = `Last time your phone stopped the game ${last.t} seconds into the ride. A lighter version is loaded now. A screenshot of this helps to fix it: ${[last.why || 'closed by the phone', last.doing, last.patch, `${last.fps} frames a second`, `slowest ${last.worst} ms`, last.quality, `${last.taken} phones`, last.small ? 'small build' : 'full build', 'version ' + (last.v || 1)].filter(Boolean).join(', ')}.`;
  b.textContent = 'OK'; b.type = 'button'; b.style.cssText = 'font:inherit;border:0;border-radius:99px;padding:8px 20px;background:#111;color:#fff'; b.onclick = () => e.remove(); e.append(p, b); root.append(e); last = null;
}
